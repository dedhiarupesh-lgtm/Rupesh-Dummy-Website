const express = require('express');
const crypto = require('node:crypto');
const { getDb, verifyPassword } = require('../db');
const { formatPackageRow, parseCookies, slugify } = require('../helpers');

const router = express.Router();
const SESSION_COOKIE = 'pt_admin_session';
const VALID_BOOKING_STATUSES = ['Pending', 'In Review', 'Confirmed', 'Cancelled'];

function getAuthenticatedAdmin(req) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;

  const db = getDb();
  const session = db.prepare(`
    SELECT s.token, s.expires_at, u.id, u.email, u.name, u.role
    FROM admin_sessions s
    JOIN admin_users u ON u.id = s.admin_id
    WHERE s.token = ?
  `).get(token);

  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(token);
    return null;
  }
  return session;
}

function requireAdmin(req, res, next) {
  const admin = getAuthenticatedAdmin(req);
  if (!admin) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  req.admin = admin;
  return next();
}

router.post('/login', (req, res) => {
  const db = getDb();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = db.prepare('SELECT * FROM admin_users WHERE LOWER(email) = ?').get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO admin_sessions (token, admin_id, expires_at) VALUES (?, ?, ?)').run(token, user.id, expiresAt);

  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const secureFlag = isHttps ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=86400${secureFlag}`);
  return res.json({
    admin: { id: user.id, email: user.email, name: user.name, role: user.role }
  });
});

router.post('/logout', (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  if (token) {
    getDb().prepare('DELETE FROM admin_sessions WHERE token = ?').run(token);
  }
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const secureFlag = isHttps ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secureFlag}`);
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  const admin = getAuthenticatedAdmin(req);
  if (!admin) {
    return res.status(401).json({ authenticated: false });
  }
  return res.json({
    authenticated: true,
    admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role }
  });
});

router.use(requireAdmin);

router.get('/overview', (req, res) => {
  const db = getDb();
  const totalBookings = db.prepare('SELECT COUNT(*) AS count FROM bookings').get().count;
  const pendingBookings = db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE status IN ('Pending', 'In Review')").get().count;
  const confirmedRevenue = db.prepare("SELECT COALESCE(SUM(estimated_total_usd), 0) AS total FROM bookings WHERE status = 'Confirmed'").get().total;
  const pipelineValue = db.prepare("SELECT COALESCE(SUM(estimated_total_usd), 0) AS total FROM bookings WHERE status != 'Cancelled'").get().total;
  const activePackages = db.prepare('SELECT COUNT(*) AS count FROM packages WHERE active = 1').get().count;
  const publishedJournal = db.prepare('SELECT COUNT(*) AS count FROM journal_posts WHERE published = 1').get().count;
  const pendingTestimonials = db.prepare('SELECT COUNT(*) AS count FROM testimonials WHERE approved = 0').get().count;

  res.json({
    metrics: {
      totalBookings,
      pendingBookings,
      confirmedRevenue,
      pipelineValue,
      activePackages,
      publishedJournal,
      pendingTestimonials
    }
  });
});

router.get('/bookings', (req, res) => {
  const db = getDb();
  const { status, search } = req.query;
  const conditions = [];
  const params = [];

  if (status && status !== 'All') {
    conditions.push('status = ?');
    params.push(status);
  }
  if (search && String(search).trim()) {
    const q = `%${String(search).trim().toLowerCase()}%`;
    conditions.push('(LOWER(reference_code) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_email) LIKE ? OR LOWER(package_title) LIKE ?)');
    params.push(q, q, q, q);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db.prepare(`SELECT * FROM bookings ${where} ORDER BY id DESC`).all(...params);
  res.json({ bookings: rows });
});

router.patch('/bookings/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Booking not found.' });
  }

  const nextStatus = req.body?.status ?? existing.status;
  if (!VALID_BOOKING_STATUSES.includes(nextStatus)) {
    return res.status(400).json({ error: 'Invalid booking status.' });
  }
  const nextNotes = req.body?.admin_notes !== undefined ? String(req.body.admin_notes) : existing.admin_notes;

  db.prepare(`
    UPDATE bookings
    SET status = ?, admin_notes = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(nextStatus, nextNotes, id);

  const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
  return res.json({ booking: updated });
});

router.delete('/bookings/:id', (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM bookings WHERE id = ?').run(Number(req.params.id));
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Booking not found.' });
  }
  return res.json({ ok: true });
});

router.get('/packages', (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM packages ORDER BY featured DESC, id DESC').all();
  res.json({ packages: rows.map(formatPackageRow) });
});

function normalizePackagePayload(body) {
  const title = String(body.title || '').trim();
  const destination = String(body.destination || '').trim();
  const region = String(body.region || 'Europe').trim();
  const category = String(body.category || 'Cultural & Heritage').trim();
  const duration_days = Math.max(1, Number.parseInt(body.duration_days, 10) || 7);
  const price_usd = Math.max(100, Number.parseInt(body.price_usd, 10) || 1500);
  const rating = Math.min(5, Math.max(1, Number.parseFloat(body.rating) || 4.8));
  const reviews_count = Math.max(0, Number.parseInt(body.reviews_count, 10) || 0);
  const badge = String(body.badge || '').trim();
  const hero_image = String(body.hero_image || '').trim() || 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1400&q=80';
  const summary = String(body.summary || '').trim();

  const toList = (val) => {
    if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
    return String(val || '')
      .split(/\r?\n/)
      .map((v) => v.trim())
      .filter(Boolean);
  };

  const itinerary = Array.isArray(body.itinerary)
    ? body.itinerary
        .filter((d) => d && String(d.title || '').trim())
        .map((d, idx) => ({
          day: Number.parseInt(d.day, 10) || idx + 1,
          title: String(d.title).trim(),
          description: String(d.description || '').trim(),
          meals: String(d.meals || 'Breakfast').trim(),
          stay: String(d.stay || 'Boutique Hotel').trim()
        }))
    : [];

  const gallery = toList(body.gallery_images);
  if (gallery.length === 0) gallery.push(hero_image);

  return {
    title,
    destination,
    region,
    category,
    duration_days,
    price_usd,
    rating,
    reviews_count,
    badge,
    hero_image,
    gallery_images: gallery,
    summary,
    highlights: toList(body.highlights),
    inclusions: toList(body.inclusions),
    exclusions: toList(body.exclusions),
    itinerary,
    featured: body.featured ? 1 : 0,
    active: body.active === false ? 0 : 1
  };
}

router.post('/packages', (req, res) => {
  const db = getDb();
  const data = normalizePackagePayload(req.body || {});
  if (!data.title || !data.destination || !data.summary) {
    return res.status(400).json({ error: 'Title, destination, and summary are required.' });
  }

  let slug = slugify(req.body?.slug || data.title);
  if (db.prepare('SELECT 1 FROM packages WHERE slug = ?').get(slug)) {
    slug = `${slug}-${Date.now().toString().slice(-4)}`;
  }

  const info = db.prepare(`
    INSERT INTO packages (
      slug, title, destination, region, category, duration_days, price_usd,
      rating, reviews_count, badge, hero_image, gallery_images, summary,
      highlights, inclusions, exclusions, itinerary, featured, active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    slug,
    data.title,
    data.destination,
    data.region,
    data.category,
    data.duration_days,
    data.price_usd,
    data.rating,
    data.reviews_count,
    data.badge,
    data.hero_image,
    JSON.stringify(data.gallery_images),
    data.summary,
    JSON.stringify(data.highlights),
    JSON.stringify(data.inclusions),
    JSON.stringify(data.exclusions),
    JSON.stringify(data.itinerary),
    data.featured,
    data.active
  );

  const created = db.prepare('SELECT * FROM packages WHERE id = ?').get(info.lastInsertRowid);
  return res.status(201).json({ package: formatPackageRow(created) });
});

router.put('/packages/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM packages WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Package not found.' });
  }

  const data = normalizePackagePayload(req.body || {});
  if (!data.title || !data.destination || !data.summary) {
    return res.status(400).json({ error: 'Title, destination, and summary are required.' });
  }

  db.prepare(`
    UPDATE packages SET
      title = ?, destination = ?, region = ?, category = ?, duration_days = ?,
      price_usd = ?, rating = ?, reviews_count = ?, badge = ?, hero_image = ?,
      gallery_images = ?, summary = ?, highlights = ?, inclusions = ?,
      exclusions = ?, itinerary = ?, featured = ?, active = ?
    WHERE id = ?
  `).run(
    data.title,
    data.destination,
    data.region,
    data.category,
    data.duration_days,
    data.price_usd,
    data.rating,
    data.reviews_count,
    data.badge,
    data.hero_image,
    JSON.stringify(data.gallery_images),
    data.summary,
    JSON.stringify(data.highlights),
    JSON.stringify(data.inclusions),
    JSON.stringify(data.exclusions),
    JSON.stringify(data.itinerary),
    data.featured,
    data.active,
    id
  );

  const updated = db.prepare('SELECT * FROM packages WHERE id = ?').get(id);
  return res.json({ package: formatPackageRow(updated) });
});

router.delete('/packages/:id', (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM packages WHERE id = ?').run(Number(req.params.id));
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Package not found.' });
  }
  return res.json({ ok: true });
});

router.get('/journal', (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM journal_posts ORDER BY published_at DESC, id DESC').all();
  res.json({ posts: rows });
});

router.post('/journal', (req, res) => {
  const db = getDb();
  const title = String(req.body?.title || '').trim();
  const category = String(req.body?.category || 'Destination Guide').trim();
  const destination = String(req.body?.destination || '').trim();
  const read_time = String(req.body?.read_time || '4 min read').trim();
  const cover_image = String(req.body?.cover_image || '').trim() || 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80';
  const excerpt = String(req.body?.excerpt || '').trim();
  const content = String(req.body?.content || '').trim();
  const author_name = String(req.body?.author_name || req.admin.name).trim();
  const published = req.body?.published === false ? 0 : 1;

  if (!title || !destination || !excerpt || !content) {
    return res.status(400).json({ error: 'Title, destination, excerpt, and article content are required.' });
  }

  let slug = slugify(title);
  if (db.prepare('SELECT 1 FROM journal_posts WHERE slug = ?').get(slug)) {
    slug = `${slug}-${Date.now().toString().slice(-4)}`;
  }

  const publishedAt = new Date().toISOString().slice(0, 10);
  const info = db.prepare(`
    INSERT INTO journal_posts (
      slug, title, category, destination, read_time, cover_image,
      excerpt, content, author_name, published_at, published
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(slug, title, category, destination, read_time, cover_image, excerpt, content, author_name, publishedAt, published);

  const created = db.prepare('SELECT * FROM journal_posts WHERE id = ?').get(info.lastInsertRowid);
  return res.status(201).json({ post: created });
});

router.patch('/journal/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM journal_posts WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Article not found.' });

  const published = req.body?.published !== undefined ? (req.body.published ? 1 : 0) : existing.published;
  db.prepare('UPDATE journal_posts SET published = ? WHERE id = ?').run(published, id);
  const updated = db.prepare('SELECT * FROM journal_posts WHERE id = ?').get(id);
  return res.json({ post: updated });
});

router.delete('/journal/:id', (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM journal_posts WHERE id = ?').run(Number(req.params.id));
  if (info.changes === 0) return res.status(404).json({ error: 'Article not found.' });
  return res.json({ ok: true });
});

router.get('/testimonials', (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM testimonials ORDER BY id DESC').all();
  res.json({ testimonials: rows });
});

router.patch('/testimonials/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Testimonial not found.' });

  const approved = req.body?.approved !== undefined ? (req.body.approved ? 1 : 0) : existing.approved;
  db.prepare('UPDATE testimonials SET approved = ? WHERE id = ?').run(approved, id);
  const updated = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id);
  return res.json({ testimonial: updated });
});

router.delete('/testimonials/:id', (req, res) => {
  const db = getDb();
  const info = db.prepare('DELETE FROM testimonials WHERE id = ?').run(Number(req.params.id));
  if (info.changes === 0) return res.status(404).json({ error: 'Testimonial not found.' });
  return res.json({ ok: true });
});

module.exports = router;
