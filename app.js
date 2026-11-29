const state = {
  allPackages: [],
  filteredPackages: [],
  galleryItems: [],
  journalPosts: [],
  testimonials: [],
  filters: {
    region: 'All',
    category: 'All',
    search: '',
    maxPrice: '',
    sort: 'featured',
    galleryCategory: 'All'
  },
  bookingMode: 'package'
};

const CUSTOM_BASELINES = {
  'Curated Comfort': 2200,
  'Signature Luxury': 3800,
  'Bespoke Ultra-Luxury': 5600
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(amount) {
  return `$${Number(amount || 0).toLocaleString('en-US')}`;
}

function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 3600);
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

async function loadPackages() {
  const params = new URLSearchParams();
  if (state.filters.region !== 'All') params.set('region', state.filters.region);
  if (state.filters.category !== 'All') params.set('category', state.filters.category);
  if (state.filters.search) params.set('search', state.filters.search);
  if (state.filters.maxPrice) params.set('maxPrice', state.filters.maxPrice);
  if (state.filters.sort) params.set('sort', state.filters.sort);

  const data = await fetchJson(`/api/packages?${params.toString()}`);
  state.filteredPackages = data.packages || [];
  if (state.allPackages.length === 0 && !params.toString().includes('region=')) {
    state.allPackages = state.filteredPackages;
  }
  renderPackages();
}

async function initializeData() {
  const defaultDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const travelDateInput = document.getElementById('travelDate');
  if (travelDateInput) {
    travelDateInput.min = new Date().toISOString().slice(0, 10);
    travelDateInput.value = defaultDate;
  }

  const [pkgRes, galRes, testRes, jourRes] = await Promise.all([
    fetchJson('/api/packages'),
    fetchJson('/api/gallery'),
    fetchJson('/api/testimonials'),
    fetchJson('/api/journal')
  ]);

  state.allPackages = pkgRes.packages || [];
  state.filteredPackages = state.allPackages;
  state.galleryItems = galRes.items || [];
  state.testimonials = testRes.testimonials || [];
  state.journalPosts = jourRes.posts || [];

  populateBookingPackages();
  renderPackages();
  renderGallery();
  renderTestimonials();
  renderJournal();
  updateEstimate();
}

function populateBookingPackages() {
  const select = document.getElementById('bookingPackageSelect');
  if (!select) return;
  select.innerHTML = state.allPackages
    .map((pkg) => `<option value="${pkg.id}">${escapeHtml(pkg.title)} — ${formatMoney(pkg.price_usd)} / guest (${pkg.duration_days} days)</option>`)
    .join('');
}

function renderPackages() {
  const grid = document.getElementById('packagesGrid');
  if (!grid) return;

  if (state.filteredPackages.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <h3 style="font-family: var(--font-serif); margin-top: 0;">No tours match those exact filters</h3>
        <p style="color: var(--ink-muted);">Try clearing your search or budget filter, or request a bespoke custom trip below.</p>
        <button type="button" class="btn btn-dark btn-sm" id="resetFiltersBtn">Reset All Filters</button>
      </div>
    `;
    document.getElementById('resetFiltersBtn')?.addEventListener('click', resetAllFilters);
    return;
  }

  const useFeaturedWide = state.filteredPackages.length % 3 === 1 && state.filteredPackages.length > 3;
  grid.innerHTML = state.filteredPackages.map((pkg, idx) => {
    const highlights = (pkg.highlights || []).slice(0, idx === 0 && useFeaturedWide ? 3 : 2);
    return `
      <article class="package-card ${idx === 0 && useFeaturedWide ? 'featured-wide' : ''}">
        <div class="package-media">
          <img src="${escapeHtml(pkg.hero_image)}" alt="${escapeHtml(pkg.title)}" />
          ${pkg.badge ? `<span class="badge-float">${escapeHtml(pkg.badge)}</span>` : ''}
          <span class="duration-float">${pkg.duration_days} Days</span>
        </div>
        <div class="package-body">
          <div class="package-meta">
            <span>${escapeHtml(pkg.region)} · ${escapeHtml(pkg.category)}</span>
            <span class="rating-pill">★ ${Number(pkg.rating).toFixed(1)} (${pkg.reviews_count})</span>
          </div>
          <h3>${escapeHtml(pkg.title)}</h3>
          <div class="package-dest">${escapeHtml(pkg.destination)}</div>
          <p class="package-summary">${escapeHtml(pkg.summary)}</p>
          <ul class="highlight-list">
            ${highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
          <div class="package-footer">
            <div class="price-block">
              <small>From per traveler</small>
              <strong>${formatMoney(pkg.price_usd)}</strong>
            </div>
            <div class="card-actions">
              <button type="button" class="btn btn-outline btn-sm" data-view-pkg="${pkg.id}">Itinerary</button>
              <button type="button" class="btn btn-primary btn-sm" data-book-pkg="${pkg.id}">Book</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function resetAllFilters() {
  state.filters = { ...state.filters, region: 'All', category: 'All', search: '', maxPrice: '', sort: 'featured' };
  document.getElementById('heroSearchInput').value = '';
  document.getElementById('heroRegionSelect').value = 'All';
  document.getElementById('heroCategorySelect').value = 'All';
  document.getElementById('maxPriceSelect').value = '';
  document.getElementById('sortSelect').value = 'featured';
  syncFilterButtons();
  loadPackages();
}

function syncFilterButtons() {
  document.querySelectorAll('#regionStrip .region-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.region === state.filters.region);
  });
  document.querySelectorAll('#categoryPills .filter-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.category === state.filters.category);
  });
}

function openPackageModal(pkgId) {
  const pkg = state.allPackages.find((p) => Number(p.id) === Number(pkgId))
    || state.filteredPackages.find((p) => Number(p.id) === Number(pkgId));
  if (!pkg) return;

  const images = (pkg.gallery_images && pkg.gallery_images.length) ? pkg.gallery_images : [pkg.hero_image];
  const itinerary = pkg.itinerary || [];
  const modalBody = document.getElementById('packageModalBody');

  modalBody.innerHTML = `
    <img id="modalHeroImg" class="modal-hero-img" src="${escapeHtml(images[0])}" alt="${escapeHtml(pkg.title)}" />
    <div class="modal-content-pad">
      ${images.length > 1 ? `
        <div class="thumb-strip">
          ${images.map((url, idx) => `<img src="${escapeHtml(url)}" alt="Photo ${idx + 1}" class="${idx === 0 ? 'active' : ''}" data-thumb-src="${escapeHtml(url)}" />`).join('')}
        </div>
      ` : ''}

      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; flex-wrap:wrap; margin-top:1.1rem;">
        <div>
          <div class="eyebrow">${escapeHtml(pkg.region)} · ${escapeHtml(pkg.category)} · ${pkg.duration_days} Days</div>
          <h2 style="font-family:var(--font-serif); font-size:2.2rem; margin:0 0 0.25rem; line-height:1.1;">${escapeHtml(pkg.title)}</h2>
          <div style="color:var(--accent); font-weight:600;">${escapeHtml(pkg.destination)}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:0.8rem; color:var(--ink-muted);">Starting from</div>
          <div style="font-family:var(--font-serif); font-size:2rem; font-weight:700;">${formatMoney(pkg.price_usd)} <span style="font-size:0.85rem; font-family:var(--font-sans); font-weight:500;">/ guest</span></div>
        </div>
      </div>

      <p style="margin:1rem 0; color:var(--ink-muted);">${escapeHtml(pkg.summary)}</p>

      <div style="margin:1.2rem 0;">
        <h4 style="margin:0 0 0.5rem;">Signature Highlights</h4>
        <ul class="highlight-list" style="margin-bottom:0;">
          ${(pkg.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
        </ul>
      </div>

      <div class="inc-exc-grid">
        <div class="inc-box">
          <h4>What’s Included</h4>
          <ul>
            ${(pkg.inclusions || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
        </div>
        <div class="inc-box">
          <h4>Not Included</h4>
          <ul>
            ${(pkg.exclusions || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; gap:1rem; margin-top:1.6rem;">
        <h3 style="font-family:var(--font-serif); font-size:1.7rem; margin:0;">Day-by-Day Itinerary (${itinerary.length} Days)</h3>
        <button type="button" class="btn btn-outline btn-sm" id="toggleAllDaysBtn">Expand All Days</button>
      </div>

      <div class="itinerary-list" id="modalItineraryList">
        ${itinerary.map((day, idx) => `
          <div class="itinerary-day ${idx === 0 ? 'open' : ''}">
            <button type="button" class="itinerary-trigger">
              <span><span class="day-badge">Day ${day.day}</span> <strong>${escapeHtml(day.title)}</strong></span>
              <span>▾</span>
            </button>
            <div class="itinerary-body">
              <p style="margin:0;">${escapeHtml(day.description)}</p>
              <div class="day-tags">
                ${day.meals ? `<span class="day-tag">Meals: ${escapeHtml(day.meals)}</span>` : ''}
                ${day.stay ? `<span class="day-tag">Stay: ${escapeHtml(day.stay)}</span>` : ''}
              </div>
            </div>
          </div>
        `).join('')}
      </div>

      <div style="margin-top:1.8rem; padding-top:1.2rem; border-top:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
        <div style="font-size:0.9rem; color:var(--ink-muted);">
          Ready to reserve dates or customize this itinerary?
        </div>
        <button type="button" class="btn btn-primary" id="modalBookThisBtn">Reserve This Package</button>
      </div>
    </div>
  `;

  modalBody.querySelectorAll('[data-thumb-src]').forEach((img) => {
    img.addEventListener('click', () => {
      document.getElementById('modalHeroImg').src = img.dataset.thumbSrc;
      modalBody.querySelectorAll('[data-thumb-src]').forEach((t) => t.classList.remove('active'));
      img.classList.add('active');
    });
  });

  modalBody.querySelectorAll('.itinerary-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      trigger.closest('.itinerary-day').classList.toggle('open');
    });
  });

  const toggleAllBtn = document.getElementById('toggleAllDaysBtn');
  toggleAllBtn?.addEventListener('click', () => {
    const days = modalBody.querySelectorAll('.itinerary-day');
    const anyClosed = Array.from(days).some((d) => !d.classList.contains('open'));
    days.forEach((d) => d.classList.toggle('open', anyClosed));
    toggleAllBtn.textContent = anyClosed ? 'Collapse All Days' : 'Expand All Days';
  });

  document.getElementById('modalBookThisBtn')?.addEventListener('click', () => {
    closeModal('packageModal');
    selectPackageForBooking(pkg.id);
  });

  openModal('packageModal');
}

function selectPackageForBooking(pkgId) {
  setBookingMode('package');
  const select = document.getElementById('bookingPackageSelect');
  if (select) {
    select.value = String(pkgId);
    updateEstimate();
  }
  document.getElementById('book')?.scrollIntoView({ behavior: 'smooth' });
}

function setBookingMode(mode) {
  state.bookingMode = mode;
  document.getElementById('modePackageBtn').classList.toggle('active', mode === 'package');
  document.getElementById('modeCustomBtn').classList.toggle('active', mode === 'custom');
  document.getElementById('packageSelectGroup').style.display = mode === 'package' ? 'flex' : 'none';
  document.getElementById('customDestGroup').style.display = mode === 'custom' ? 'flex' : 'none';
  document.getElementById('budgetTierGroup').style.display = mode === 'custom' ? 'flex' : 'none';
  updateEstimate();
}

function updateEstimate() {
  const travelers = Math.max(1, Number.parseInt(document.getElementById('travelersCount')?.value, 10) || 2);
  const totalEl = document.getElementById('liveEstimateTotal');
  const noteEl = document.getElementById('liveEstimateNote');
  if (!totalEl || !noteEl) return;

  if (state.bookingMode === 'package') {
    const pkgId = Number(document.getElementById('bookingPackageSelect')?.value);
    const pkg = state.allPackages.find((p) => Number(p.id) === pkgId);
    const unit = pkg ? pkg.price_usd : 3250;
    totalEl.textContent = formatMoney(unit * travelers);
    noteEl.textContent = `${travelers} traveler(s) × ${formatMoney(unit)} (${pkg ? pkg.duration_days : 7}-day curated package)`;
  } else {
    const tier = document.getElementById('budgetTierSelect')?.value || 'Curated Comfort';
    const unit = CUSTOM_BASELINES[tier] || 2200;
    totalEl.textContent = formatMoney(unit * travelers);
    noteEl.textContent = `${travelers} traveler(s) × ${formatMoney(unit)} (${tier} baseline estimate)`;
  }
}

async function handleBookingSubmit(e) {
  e.preventDefault();
  const btn = document.getElementById('submitBookingBtn');
  btn.disabled = true;
  btn.textContent = 'Submitting...';

  try {
    const payload = {
      package_id: state.bookingMode === 'package' ? Number(document.getElementById('bookingPackageSelect').value) : null,
      custom_destination: state.bookingMode === 'custom' ? document.getElementById('customDestinationInput').value : '',
      customer_name: document.getElementById('customerName').value,
      customer_email: document.getElementById('customerEmail').value,
      customer_phone: document.getElementById('customerPhone').value,
      travel_date: document.getElementById('travelDate').value,
      travelers_count: Number(document.getElementById('travelersCount').value),
      room_preference: document.getElementById('roomPreference').value,
      budget_tier: state.bookingMode === 'custom' ? document.getElementById('budgetTierSelect').value : 'Curated Comfort',
      special_requests: document.getElementById('specialRequests').value
    };

    const data = await fetchJson('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    const b = data.booking;
    const receipt = document.getElementById('bookingReceipt');
    receipt.style.display = 'block';
    receipt.innerHTML = `
      <div class="eyebrow" style="color:var(--ink);">Reservation Inquiry Confirmed</div>
      <h3 style="font-family:var(--font-serif); margin:0.2rem 0; font-size:1.75rem;">Thank you, ${escapeHtml(b.customer_name)}!</h3>
      <p style="margin:0.4rem 0; font-size:0.92rem; color:var(--ink-muted);">${escapeHtml(data.message)}</p>
      <div class="receipt-ref">${escapeHtml(b.reference_code)}</div>
      <div style="display:grid; gap:0.35rem; font-size:0.88rem; margin-top:0.6rem;">
        <div><strong>Package:</strong> ${escapeHtml(b.package_title)}</div>
        <div><strong>Departure:</strong> ${escapeHtml(b.travel_date)} · <strong>Guests:</strong> ${b.travelers_count}</div>
        <div><strong>Estimated Total:</strong> ${formatMoney(b.estimated_total_usd)} · <span class="status-pill status-${escapeHtml(b.status)}">${escapeHtml(b.status)}</span></div>
      </div>
      <div style="margin-top:1rem; display:flex; gap:0.6rem; flex-wrap:wrap;">
        <button type="button" class="btn btn-dark btn-sm" id="newInquiryBtn">Make Another Request</button>
        <button type="button" class="btn btn-outline btn-sm" id="checkStatusNowBtn">Track This Reference</button>
      </div>
    `;
    document.getElementById('bookingForm').style.display = 'none';

    document.getElementById('newInquiryBtn')?.addEventListener('click', () => {
      document.getElementById('bookingForm').reset();
      document.getElementById('bookingForm').style.display = 'grid';
      receipt.style.display = 'none';
      updateEstimate();
    });
    document.getElementById('checkStatusNowBtn')?.addEventListener('click', () => {
      document.getElementById('trackRefInput').value = b.reference_code;
      document.getElementById('trackEmailInput').value = b.customer_email;
      openModal('trackModal');
    });

    showToast(`Booking submitted! Reference: ${b.reference_code}`);
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Submit Booking Request';
  }
}

function renderGallery() {
  const grid = document.getElementById('galleryGrid');
  if (!grid) return;
  const cat = state.filters.galleryCategory;
  const items = cat === 'All'
    ? state.galleryItems
    : state.galleryItems.filter((g) => g.category === cat);

  grid.innerHTML = items.map((g) => `
    <div class="gallery-card" data-gallery-id="${g.id}">
      <img src="${escapeHtml(g.image_url)}" alt="${escapeHtml(g.title)}" />
      <div class="gallery-overlay">
        <strong>${escapeHtml(g.title)}</strong>
        <span>${escapeHtml(g.location)}</span>
      </div>
    </div>
  `).join('');
}

function openLightbox(id) {
  const item = state.galleryItems.find((g) => Number(g.id) === Number(id));
  if (!item) return;
  document.getElementById('lightboxModalBody').innerHTML = `
    <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.title)}" style="width:100%; max-height:65vh; object-fit:cover;" />
    <div style="padding:1.2rem 1.5rem;">
      <div class="eyebrow">${escapeHtml(item.category)} · ${escapeHtml(item.location)}</div>
      <h3 style="font-family:var(--font-serif); margin:0.15rem 0; font-size:1.65rem;">${escapeHtml(item.title)}</h3>
      <p style="margin:0.35rem 0 0; color:var(--ink-muted); font-size:0.92rem;">${escapeHtml(item.caption)}</p>
    </div>
  `;
  openModal('lightboxModal');
}

function renderTestimonials() {
  const grid = document.getElementById('testimonialsGrid');
  if (!grid) return;
  grid.innerHTML = state.testimonials.map((t) => {
    const stars = '★'.repeat(t.rating) + '☆'.repeat(Math.max(0, 5 - t.rating));
    return `
      <article class="testimonial-card">
        <div class="quote-stars">${stars}</div>
        <p class="testimonial-quote">“${escapeHtml(t.quote)}”</p>
        <div class="testimonial-author">
          <div class="avatar-circle">${escapeHtml(t.avatar_initials)}</div>
          <div>
            <strong>${escapeHtml(t.author_name)}</strong>
            <div style="font-size:0.8rem; color:var(--ink-muted);">
              ${escapeHtml(t.author_location)} · ${escapeHtml(t.package_title)} (${escapeHtml(t.travel_month)})
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function renderJournal() {
  const grid = document.getElementById('journalGrid');
  if (!grid) return;
  grid.innerHTML = state.journalPosts.map((post) => `
    <article class="journal-card" data-journal-slug="${escapeHtml(post.slug)}">
      <img src="${escapeHtml(post.cover_image)}" alt="${escapeHtml(post.title)}" />
      <div class="journal-body">
        <span class="journal-meta">${escapeHtml(post.category)} · ${escapeHtml(post.destination)}</span>
        <h3>${escapeHtml(post.title)}</h3>
        <p class="journal-excerpt">${escapeHtml(post.excerpt)}</p>
        <div class="journal-foot">
          <span>${escapeHtml(post.author_name)}</span>
          <span>${escapeHtml(post.read_time)}</span>
        </div>
      </div>
    </article>
  `).join('');
}

function openJournalModal(slug) {
  const post = state.journalPosts.find((p) => p.slug === slug);
  if (!post) return;
  const paragraphs = String(post.content || '').split(/\n\n+/).map((p) => `<p>${escapeHtml(p)}</p>`).join('');
  document.getElementById('journalModalBody').innerHTML = `
    <img class="modal-hero-img" src="${escapeHtml(post.cover_image)}" alt="${escapeHtml(post.title)}" />
    <div class="modal-content-pad">
      <div class="eyebrow">${escapeHtml(post.category)} · ${escapeHtml(post.destination)} · ${escapeHtml(post.read_time)}</div>
      <h2 style="font-family:var(--font-serif); font-size:2.2rem; margin:0.35rem 0 0.5rem; line-height:1.12;">${escapeHtml(post.title)}</h2>
      <div style="font-size:0.85rem; color:var(--ink-muted); margin-bottom:1.3rem;">
        By ${escapeHtml(post.author_name)} · Published ${escapeHtml(post.published_at)}
      </div>
      <div style="font-size:1rem; line-height:1.75; color:var(--ink);">${paragraphs}</div>
    </div>
  `;
  openModal('journalModal');
}

function wireEvents() {
  document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
    document.getElementById('mainNav')?.classList.toggle('open');
  });

  document.getElementById('heroSearchForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.filters.search = document.getElementById('heroSearchInput').value.trim();
    state.filters.region = document.getElementById('heroRegionSelect').value;
    state.filters.category = document.getElementById('heroCategorySelect').value;
    syncFilterButtons();
    loadPackages();
    document.getElementById('packages')?.scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('regionStrip')?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-region]');
    if (!chip) return;
    state.filters.region = chip.dataset.region;
    syncFilterButtons();
    loadPackages();
  });

  document.getElementById('categoryPills')?.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-category]');
    if (!pill) return;
    state.filters.category = pill.dataset.category;
    syncFilterButtons();
    loadPackages();
  });

  document.getElementById('maxPriceSelect')?.addEventListener('change', (e) => {
    state.filters.maxPrice = e.target.value;
    loadPackages();
  });

  document.getElementById('sortSelect')?.addEventListener('change', (e) => {
    state.filters.sort = e.target.value;
    loadPackages();
  });

  document.getElementById('packagesGrid')?.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('[data-view-pkg]');
    if (viewBtn) return openPackageModal(viewBtn.dataset.viewPkg);
    const bookBtn = e.target.closest('[data-book-pkg]');
    if (bookBtn) return selectPackageForBooking(bookBtn.dataset.bookPkg);
  });

  document.getElementById('modePackageBtn')?.addEventListener('click', () => setBookingMode('package'));
  document.getElementById('modeCustomBtn')?.addEventListener('click', () => setBookingMode('custom'));
  document.getElementById('bookingPackageSelect')?.addEventListener('change', updateEstimate);
  document.getElementById('travelersCount')?.addEventListener('input', updateEstimate);
  document.getElementById('budgetTierSelect')?.addEventListener('change', updateEstimate);
  document.getElementById('bookingForm')?.addEventListener('submit', handleBookingSubmit);

  document.getElementById('galleryPills')?.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-gallery-cat]');
    if (!pill) return;
    state.filters.galleryCategory = pill.dataset.galleryCat;
    document.querySelectorAll('#galleryPills .filter-pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.galleryCat === state.filters.galleryCategory);
    });
    renderGallery();
  });

  document.getElementById('galleryGrid')?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-gallery-id]');
    if (card) openLightbox(card.dataset.galleryId);
  });

  document.getElementById('journalGrid')?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-journal-slug]');
    if (card) openJournalModal(card.dataset.journalSlug);
  });

  document.getElementById('toggleReviewFormBtn')?.addEventListener('click', () => {
    const form = document.getElementById('reviewForm');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
  });

  document.getElementById('reviewForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await fetchJson('/api/testimonials', {
        method: 'POST',
        body: JSON.stringify({
          author_name: document.getElementById('revName').value,
          author_location: document.getElementById('revLocation').value,
          package_title: document.getElementById('revPackage').value,
          rating: Number(document.getElementById('revRating').value),
          quote: document.getElementById('revQuote').value,
          travel_month: 'Recent Trip'
        })
      });
      e.target.reset();
      e.target.style.display = 'none';
      showToast(res.message);
    } catch (err) {
      showToast(err.message);
    }
  });

  const openTrack = (e) => {
    if (e) e.preventDefault();
    openModal('trackModal');
  };
  document.getElementById('openTrackModalBtn')?.addEventListener('click', openTrack);
  document.getElementById('footerTrackLink')?.addEventListener('click', openTrack);

  document.getElementById('trackForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ref = document.getElementById('trackRefInput').value.trim();
    const email = document.getElementById('trackEmailInput').value.trim();
    const box = document.getElementById('trackResult');
    box.innerHTML = '<p>Checking reservation...</p>';
    try {
      const data = await fetchJson(`/api/bookings/track?ref=${encodeURIComponent(ref)}&email=${encodeURIComponent(email)}`);
      const b = data.booking;
      box.innerHTML = `
        <div class="receipt-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
            <strong>${escapeHtml(b.reference_code)}</strong>
            <span class="status-pill status-${escapeHtml(b.status)}">${escapeHtml(b.status)}</span>
          </div>
          <p style="margin:0.5rem 0 0.25rem;"><strong>${escapeHtml(b.package_title)}</strong></p>
          <div style="font-size:0.86rem; color:var(--ink-muted);">
            Traveler: ${escapeHtml(b.customer_name)} · ${b.travelers_count} guests<br />
            Departure: ${escapeHtml(b.travel_date)} · Est. Total: ${formatMoney(b.estimated_total_usd)}
          </div>
          ${b.admin_notes ? `<div style="margin-top:0.7rem; padding-top:0.6rem; border-top:1px solid var(--border); font-size:0.85rem;"><strong>Concierge Note:</strong> ${escapeHtml(b.admin_notes)}</div>` : ''}
        </div>
      `;
    } catch (err) {
      box.innerHTML = `<p style="color:#b9382c; font-weight:600;">${escapeHtml(err.message)}</p>`;
    }
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  wireEvents();
  initializeData().catch((err) => {
    console.error(err);
    showToast('Unable to load tour catalog. Please refresh.');
  });
});
