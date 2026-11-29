const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tempDbPath = path.join(os.tmpdir(), `promenade-test-${Date.now()}.db`);
process.env.DB_PATH = tempDbPath;

const { createApp } = require('../server/index');

let server;
let baseUrl;

test.before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  for (const suffix of ['', '-wal', '-shm']) {
    const file = `${tempDbPath}${suffix}`;
    if (fs.existsSync(file)) {
      try { fs.unlinkSync(file); } catch { /* ignore on windows file lock */ }
    }
  }
});

test('Public catalog, gallery, journal, and testimonials load seeded data', async () => {
  const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
  assert.equal(health.ok, true);
  assert.ok(health.activePackages >= 6);

  const pkgsRes = await fetch(`${baseUrl}/api/packages?region=Europe`).then((r) => r.json());
  assert.ok(pkgsRes.packages.length >= 2);
  assert.ok(Array.isArray(pkgsRes.packages[0].itinerary));
  assert.ok(pkgsRes.packages[0].itinerary.length >= 5);

  const galRes = await fetch(`${baseUrl}/api/gallery`).then((r) => r.json());
  assert.ok(galRes.items.length >= 6);

  const jourRes = await fetch(`${baseUrl}/api/journal`).then((r) => r.json());
  assert.ok(jourRes.posts.length >= 3);

  const testRes = await fetch(`${baseUrl}/api/testimonials`).then((r) => r.json());
  assert.ok(testRes.testimonials.length >= 4);
});

test('Booking creation computes total, generates ref code, and supports tracking', async () => {
  const pkgs = await fetch(`${baseUrl}/api/packages`).then((r) => r.json());
  const firstPkg = pkgs.packages[0];

  const createRes = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      package_id: firstPkg.id,
      customer_name: 'Maya Patel',
      customer_email: 'maya.patel@example.com',
      customer_phone: '+1 415 555 0100',
      travel_date: '2027-07-15',
      travelers_count: 3,
      room_preference: 'Family Connecting Suite',
      special_requests: 'Vegetarian meals'
    })
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.match(created.booking.reference_code, /^PT-\d{6}$/);
  assert.equal(created.booking.estimated_total_usd, firstPkg.price_usd * 3);
  assert.equal(created.booking.status, 'Pending');

  const trackRes = await fetch(
    `${baseUrl}/api/bookings/track?ref=${encodeURIComponent(created.booking.reference_code)}&email=${encodeURIComponent('maya.patel@example.com')}`
  );
  assert.equal(trackRes.status, 200);
  const tracked = await trackRes.json();
  assert.equal(tracked.booking.customer_name, 'Maya Patel');
});

test('Admin endpoints require authentication and support full CRUD after login', async () => {
  const unauth = await fetch(`${baseUrl}/api/admin/overview`);
  assert.equal(unauth.status, 401);

  const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@promenadetales.com',
      password: 'Promenade2026!'
    })
  });
  assert.equal(loginRes.status, 200);
  const setCookie = loginRes.headers.get('set-cookie');
  assert.ok(setCookie && setCookie.includes('pt_admin_session='));
  const cookie = setCookie.split(';')[0];

  const overview = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Cookie: cookie }
  }).then((r) => r.json());
  assert.ok(overview.metrics.totalBookings >= 3);

  const newPkgRes = await fetch(`${baseUrl}/api/admin/packages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({
      title: 'Santorini Sunset & Aegean Cruise',
      destination: 'Athens & Santorini, Greece',
      region: 'Europe',
      category: 'Beach & Island',
      duration_days: 6,
      price_usd: 2950,
      summary: 'Sail past whitewashed caldera cliffs and explore ancient Athens.',
      highlights: ['Caldera sunset catamaran', 'Acropolis morning tour'],
      inclusions: ['5 nights boutique stays', 'Domestic ferry passes'],
      exclusions: ['International flights'],
      itinerary: [
        { day: 1, title: 'Athens Arrival', description: 'Plaka walk and welcome dinner.', meals: 'Dinner', stay: 'Athens Boutique' },
        { day: 2, title: 'Sail to Santorini', description: 'Morning ferry to Oia.', meals: 'Breakfast', stay: 'Oia Cliff Suites' }
      ],
      featured: true,
      active: true
    })
  });
  assert.equal(newPkgRes.status, 201);
  const createdPkg = await newPkgRes.json();
  assert.equal(createdPkg.package.itinerary.length, 2);

  const bookings = await fetch(`${baseUrl}/api/admin/bookings`, {
    headers: { Cookie: cookie }
  }).then((r) => r.json());
  const target = bookings.bookings[0];

  const patchRes = await fetch(`${baseUrl}/api/admin/bookings/${target.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ status: 'Confirmed', admin_notes: 'Flights & villa locked in.' })
  });
  assert.equal(patchRes.status, 200);
  const patched = await patchRes.json();
  assert.equal(patched.booking.status, 'Confirmed');
  assert.equal(patched.booking.admin_notes, 'Flights & villa locked in.');

  const htmlRes = await fetch(`${baseUrl}/`);
  assert.equal(htmlRes.status, 200);
  const html = await htmlRes.text();
  assert.ok(html.includes('Rupesh Dummy Website'));

  const adminHtmlRes = await fetch(`${baseUrl}/admin`);
  assert.equal(adminHtmlRes.status, 200);
  const adminHtml = await adminHtmlRes.text();
  assert.ok(adminHtml.includes('Agency Admin Portal'));

  const robotsRes = await fetch(`${baseUrl}/robots.txt`);
  assert.equal(robotsRes.status, 200);
  const robotsTxt = await robotsRes.text();
  assert.ok(robotsTxt.includes('Sitemap:'));

  const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
  assert.equal(sitemapRes.status, 200);
  const sitemapXml = await sitemapRes.text();
  assert.ok(sitemapXml.includes('<urlset'));
});
