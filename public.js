const express = require('express');
const crypto = require('node:crypto');
const { getDb } = require('../db');
const { formatPackageRow } = require('../helpers');

const router = express.Router();

const CUSTOM_TIER_BASELINES = {
  'Curated Comfort': 2200,
  'Signature Luxury': 3800,
  'Bespoke Ultra-Luxury': 5600
};

router.get('/health', (req, res) => {
  const db = getDb();
  const pkgCount = db.prepare('SELECT COUNT(*) AS count FROM packages WHERE active = 1').get().count;
  res.json({ ok: true, service: 'Rupesh Dummy Website API', activePackages: pkgCount });
});

router.get('/packages', (req, res) => {
  const db = getDb();
  const { region, category, search, maxPrice, sort } = req.query;

  const conditions = ['active = 1'];
  const params = [];

  if (region && region !== 'All') {
    conditions.push('region = ?');
    params.push(region);
  }
  if (category && category !== 'All') {
    conditions.push('category = ?');
    params.push(category);
  }
  if (maxPrice && Number.isFinite(Number(maxPrice)) && Number(maxPrice) > 0) {
    conditions.push('price_usd <= ?');
    params.push(Number(maxPrice));
  }
  if (search && String(search).trim()) {
    const q = `%${String(search).trim().toLowerCase()}%`;
    conditions.push('(LOWER(title) LIKE ? OR LOWER(destination) LIKE ? OR LOWER(summary) LIKE ?)');
    params.push(q, q, q);
  }

  let orderBy = 'featured DESC, rating DESC, id ASC';
  if (sort === 'price_asc') orderBy = 'price_usd ASC, id ASC';
  else if (sort === 'price_desc') orderBy = 'price_usd DESC, id ASC';
  else if (sort === 'duration_asc') orderBy = 'duration_days ASC, id ASC';

  const sql = `SELECT * FROM packages WHERE ${conditions.join(' AND ')} ORDER BY ${orderBy}`;
  const rows = db.prepare(sql).all(...params);
  res.json({ packages: rows.map(formatPackageRow) });
});

router.get('/packages/:slugOrId', (req, res) => {
  const db = getDb();
  const key = req.params.slugOrId;
  const row = /^\d+$/.test(key)
    ? db.prepare('SELECT * FROM packages WHERE id = ? AND active = 1').get(Number(key))
    : db.prepare('SELECT * FROM packages WHERE slug = ? AND active = 1').get(key);

  if (!row) {
    return res.status(404).json({ error: 'Tour package not found.' });
  }
  return res.json({ package: formatPackageRow(row) });
});

router.post('/bookings', (req, res) => {
  const db = getDb();
  const {
    package_id,
    custom_destination,
    customer_name,
    customer_email,
    customer_phone,
    travel_date,
    travelers_count,
    room_preference,
    budget_tier,
    special_requests
  } = req.body || {};

  const name = String(customer_name || '').trim();
  const email = String(customer_email || '').trim().toLowerCase();
  const phone = String(customer_phone || '').trim();
  const date = String(travel_date || '').trim();
  const travelers = Number.parseInt(travelers_count, 10) || 2;

  if (!name || name.length < 2) {
    return res.status(400).json({ error: 'Please provide your full name.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (!phone || phone.length < 6) {
    return res.status(400).json({ error: 'Please provide a valid phone or WhatsApp number.' });
  }
  if (!date) {
    return res.status(400).json({ error: 'Please select your preferred departure date.' });
  }
  if (travelers < 1 || travelers > 30) {
    return res.status(400).json({ error: 'Travelers count must be between 1 and 30.' });
  }

  let pkg = null;
  if (package_id) {
    pkg = db.prepare('SELECT id, title, price_usd FROM packages WHERE id = ? AND active = 1').get(Number(package_id));
    if (!pkg) {
      return res.status(404).json({ error: 'Selected package is no longer available.' });
    }
  }

  const tier = CUSTOM_TIER_BASELINES[budget_tier] ? budget_tier : 'Curated Comfort';
  const packageTitle = pkg
    ? pkg.title
    : (String(custom_destination || '').trim() || 'Bespoke Custom Holiday Inquiry');

  const estimatedTotal = pkg
    ? pkg.price_usd * travelers
    : CUSTOM_TIER_BASELINES[tier] * travelers;

  let referenceCode = '';
  for (let i = 0; i < 6; i += 1) {
    const candidate = `PT-${crypto.randomInt(100000, 999999)}`;
    const exists = db.prepare('SELECT 1 FROM bookings WHERE reference_code = ?').get(candidate);
    if (!exists) {
      referenceCode = candidate;
      break;
    }
  }
  if (!referenceCode) {
    referenceCode = `PT-${Date.now().toString().slice(-6)}`;
  }

  const info = db.prepare(`
    INSERT INTO bookings (
      reference_code, package_id, package_title, customer_name, customer_email,
      customer_phone, travel_date, travelers_count, room_preference, budget_tier,
      special_requests, estimated_total_usd, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')
  `).run(
    referenceCode,
    pkg ? pkg.id : null,
    packageTitle,
    name,
    email,
    phone,
    date,
    travelers,
    String(room_preference || 'Deluxe Double').trim(),
    tier,
    String(special_requests || '').trim(),
    estimatedTotal
  );

  const created = db.prepare('SELECT * FROM bookings WHERE id = ?').get(info.lastInsertRowid);
  return res.status(201).json({
    message: 'Booking request received! Our travel concierge will confirm within 24 hours.',
    booking: created
  });
});

router.get('/bookings/track', (req, res) => {
  const db = getDb();
  const ref = String(req.query.ref || '').trim().toUpperCase();
  const email = String(req.query.email || '').trim().toLowerCase();

  if (!ref || !email) {
    return res.status(400).json({ error: 'Please enter both your booking reference code and email address.' });
  }

  const booking = db.prepare(`
    SELECT reference_code, package_title, customer_name, customer_email,
           travel_date, travelers_count, room_preference, budget_tier,
           estimated_total_usd, status, admin_notes, created_at, updated_at
    FROM bookings
    WHERE UPPER(reference_code) = ? AND LOWER(customer_email) = ?
  `).get(ref, email);

  if (!booking) {
    return res.status(404).json({ error: 'No booking found matching that reference code and email.' });
  }

  return res.json({ booking });
});

router.get('/testimonials', (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM testimonials WHERE approved = 1 ORDER BY id DESC').all();
  res.json({ testimonials: rows });
});

router.post('/testimonials', (req, res) => {
  const db = getDb();
  const { author_name, author_location, package_title, rating, quote, travel_month } = req.body || {};

  const name = String(author_name || '').trim();
  const location = String(author_location || '').trim();
  const pkgTitle = String(package_title || 'Custom Rupesh Dummy Website Journey').trim();
  const text = String(quote || '').trim();
  const stars = Math.min(5, Math.max(1, Number.parseInt(rating, 10) || 5));
  const month = String(travel_month || 'Recent Trip').trim();

  if (!name || !location || text.length < 12) {
    return res.status(400).json({ error: 'Please include your name, city, and a brief story (at least 12 characters).' });
  }

  const parts = name.split(/\s+/).filter(Boolean);
  const initials = ((parts[0]?.[0] || 'P') + (parts[1]?.[0] || '')).toUpperCase();

  const info = db.prepare(`
    INSERT INTO testimonials (
      author_name, author_location, package_title, rating, quote,
      travel_month, avatar_initials, approved
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 0)
  `).run(name, location, pkgTitle, stars, text, month, initials);

  return res.status(201).json({
    id: info.lastInsertRowid,
    message: 'Thank you for sharing your story! It will appear once approved by our editorial team.'
  });
});

router.get('/journal', (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM journal_posts WHERE published = 1 ORDER BY published_at DESC, id DESC').all();
  res.json({ posts: rows });
});

router.get('/journal/:slug', (req, res) => {
  const db = getDb();
  const post = db.prepare('SELECT * FROM journal_posts WHERE slug = ? AND published = 1').get(req.params.slug);
  if (!post) {
    return res.status(404).json({ error: 'Journal article not found.' });
  }
  return res.json({ post });
});

router.get('/gallery', (req, res) => {
  const db = getDb();
  const category = req.query.category;
  const rows = category && category !== 'All'
    ? db.prepare('SELECT * FROM gallery_items WHERE category = ? ORDER BY sort_order ASC, id ASC').all(category)
    : db.prepare('SELECT * FROM gallery_items ORDER BY sort_order ASC, id ASC').all();
  res.json({ items: rows });
});

module.exports = router;
