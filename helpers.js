function safeJsonParse(value, fallback = []) {
  if (Array.isArray(value) || (value && typeof value === 'object')) return value;
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function formatPackageRow(row) {
  if (!row) return null;
  return {
    ...row,
    featured: Boolean(row.featured),
    active: Boolean(row.active),
    gallery_images: safeJsonParse(row.gallery_images, []),
    highlights: safeJsonParse(row.highlights, []),
    inclusions: safeJsonParse(row.inclusions, []),
    exclusions: safeJsonParse(row.exclusions, []),
    itinerary: safeJsonParse(row.itinerary, [])
  };
}

function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

module.exports = {
  safeJsonParse,
  formatPackageRow,
  slugify,
  parseCookies
};
