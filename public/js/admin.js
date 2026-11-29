const adminState = {
  admin: null,
  activeTab: 'bookings',
  bookings: [],
  packages: [],
  journal: [],
  testimonials: []
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(val) {
  return `$${Number(val || 0).toLocaleString('en-US')}`;
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 3600);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !url.includes('/login') && !url.includes('/me')) {
      showLoginView();
    }
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
  }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
  }
}

function showLoginView() {
  document.getElementById('adminLoginView').style.display = 'grid';
  document.getElementById('adminDashboardView').style.display = 'none';
}

function showDashboardView(admin) {
  adminState.admin = admin;
  document.getElementById('adminIdentity').textContent = `${admin.name} (${admin.role})`;
  document.getElementById('adminLoginView').style.display = 'none';
  document.getElementById('adminDashboardView').style.display = 'block';
}

async function checkSession() {
  try {
    const res = await api('/api/admin/me');
    if (res.authenticated) {
      showDashboardView(res.admin);
      await loadAllAdminData();
      return;
    }
  } catch {
    // not logged in
  }
  showLoginView();
}

async function loadAllAdminData() {
  const [overviewRes, bookingsRes, pkgRes, journalRes, testRes] = await Promise.all([
    api('/api/admin/overview'),
    api('/api/admin/bookings'),
    api('/api/admin/packages'),
    api('/api/admin/journal'),
    api('/api/admin/testimonials')
  ]);

  renderKpis(overviewRes.metrics);
  adminState.bookings = bookingsRes.bookings || [];
  adminState.packages = pkgRes.packages || [];
  adminState.journal = journalRes.posts || [];
  adminState.testimonials = testRes.testimonials || [];

  renderBookingsTable();
  renderPackagesTable();
  renderJournalTable();
  renderTestimonialsTable();
}

function renderKpis(m) {
  document.getElementById('adminKpis').innerHTML = `
    <div class="kpi-card">
      <small>Total Bookings</small>
      <strong>${m.totalBookings}</strong>
      <span style="font-size:0.8rem; color:var(--ink-muted);">${m.pendingBookings} awaiting action</span>
    </div>
    <div class="kpi-card">
      <small>Confirmed Revenue</small>
      <strong>${formatMoney(m.confirmedRevenue)}</strong>
      <span style="font-size:0.8rem; color:var(--ink-muted);">${formatMoney(m.pipelineValue)} active pipeline</span>
    </div>
    <div class="kpi-card">
      <small>Active Tour Packages</small>
      <strong>${m.activePackages}</strong>
      <span style="font-size:0.8rem; color:var(--ink-muted);">Live on storefront</span>
    </div>
    <div class="kpi-card">
      <small>Journal & Reviews</small>
      <strong>${m.publishedJournal}</strong>
      <span style="font-size:0.8rem; color:var(--ink-muted);">${m.pendingTestimonials} review(s) pending approval</span>
    </div>
  `;
}

async function refreshBookings() {
  const status = document.getElementById('adminBookingStatusFilter').value;
  const search = document.getElementById('adminBookingSearch').value.trim();
  const params = new URLSearchParams();
  if (status && status !== 'All') params.set('status', status);
  if (search) params.set('search', search);

  const [ov, bk] = await Promise.all([
    api('/api/admin/overview'),
    api(`/api/admin/bookings?${params.toString()}`)
  ]);
  renderKpis(ov.metrics);
  adminState.bookings = bk.bookings || [];
  renderBookingsTable();
}

function renderBookingsTable() {
  const body = document.getElementById('adminBookingsBody');
  if (adminState.bookings.length === 0) {
    body.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:2rem;">No bookings match this filter.</td></tr>';
    return;
  }

  body.innerHTML = adminState.bookings.map((b) => `
    <tr data-booking-row="${b.id}">
      <td>
        <strong>${escapeHtml(b.reference_code)}</strong>
        <div style="font-size:0.78rem; color:var(--ink-muted);">${escapeHtml(String(b.created_at).slice(0, 10))}</div>
      </td>
      <td>
        <strong>${escapeHtml(b.customer_name)}</strong>
        <div style="font-size:0.8rem; color:var(--ink-muted);">${escapeHtml(b.customer_email)}<br />${escapeHtml(b.customer_phone)}</div>
      </td>
      <td>
        <strong>${escapeHtml(b.package_title)}</strong>
        <div style="font-size:0.8rem; color:var(--ink-muted);">
          ${escapeHtml(b.travel_date)} · ${b.travelers_count} guests · ${escapeHtml(b.room_preference)}
        </div>
        ${b.special_requests ? `<div style="font-size:0.78rem; margin-top:0.25rem; color:var(--accent);">Note: ${escapeHtml(b.special_requests)}</div>` : ''}
      </td>
      <td><strong>${formatMoney(b.estimated_total_usd)}</strong></td>
      <td style="min-width:220px;">
        <select class="input-control" data-bk-status="${b.id}" style="padding:0.4rem 0.6rem; margin-bottom:0.4rem;">
          ${['Pending', 'In Review', 'Confirmed', 'Cancelled'].map((s) => `<option value="${s}" ${b.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <textarea rows="2" class="input-control concierge-notes-input" data-bk-notes="${b.id}" placeholder="Concierge notes...">${escapeHtml(b.admin_notes || '')}</textarea>
      </td>
      <td>
        <div style="display:flex; flex-direction:column; gap:0.35rem;">
          <button type="button" class="btn btn-dark btn-sm" data-save-bk="${b.id}">Save</button>
          <button type="button" class="btn btn-outline btn-sm" data-del-bk="${b.id}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderPackagesTable() {
  const body = document.getElementById('adminPackagesBody');
  body.innerHTML = adminState.packages.map((p) => `
    <tr>
      <td>
        <strong>${escapeHtml(p.title)}</strong>
        <div style="font-size:0.8rem; color:var(--ink-muted);">${escapeHtml(p.destination)}</div>
      </td>
      <td>${escapeHtml(p.region)}<br /><span style="font-size:0.8rem; color:var(--ink-muted);">${escapeHtml(p.category)}</span></td>
      <td>${p.duration_days} Days<br /><strong>${formatMoney(p.price_usd)}</strong></td>
      <td>${(p.itinerary || []).length} day plan(s)</td>
      <td>
        <span class="status-pill ${p.active ? 'status-Confirmed' : 'status-Cancelled'}">${p.active ? 'Active' : 'Draft'}</span>
        ${p.featured ? '<span class="status-pill status-Pending" style="margin-left:0.25rem;">Featured</span>' : ''}
      </td>
      <td>
        <div style="display:flex; gap:0.4rem;">
          <button type="button" class="btn btn-outline btn-sm" data-edit-pkg="${p.id}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-del-pkg="${p.id}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderJournalTable() {
  const body = document.getElementById('adminJournalBody');
  body.innerHTML = adminState.journal.map((post) => `
    <tr>
      <td>
        <strong>${escapeHtml(post.title)}</strong>
        <div style="font-size:0.8rem; color:var(--ink-muted);">${escapeHtml(post.destination)}</div>
      </td>
      <td>${escapeHtml(post.category)}</td>
      <td>${escapeHtml(post.author_name)}<br /><span style="font-size:0.8rem; color:var(--ink-muted);">${escapeHtml(post.published_at)}</span></td>
      <td>
        <span class="status-pill ${post.published ? 'status-Confirmed' : 'status-Pending'}">${post.published ? 'Published' : 'Hidden'}</span>
      </td>
      <td>
        <div style="display:flex; gap:0.4rem;">
          <button type="button" class="btn btn-outline btn-sm" data-toggle-journal="${post.id}" data-next-pub="${post.published ? '0' : '1'}">${post.published ? 'Hide' : 'Publish'}</button>
          <button type="button" class="btn btn-danger btn-sm" data-del-journal="${post.id}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderTestimonialsTable() {
  const body = document.getElementById('adminTestimonialsBody');
  body.innerHTML = adminState.testimonials.map((t) => `
    <tr>
      <td><strong>${escapeHtml(t.author_name)}</strong><div style="font-size:0.8rem; color:var(--ink-muted);">${escapeHtml(t.author_location)}</div></td>
      <td>${escapeHtml(t.package_title)}<br />★ ${t.rating}/5</td>
      <td style="max-width:340px;">“${escapeHtml(t.quote)}”</td>
      <td><span class="status-pill ${t.approved ? 'status-Confirmed' : 'status-Pending'}">${t.approved ? 'Approved' : 'Pending'}</span></td>
      <td>
        <div style="display:flex; gap:0.4rem;">
          <button type="button" class="btn btn-outline btn-sm" data-toggle-test="${t.id}" data-next-app="${t.approved ? '0' : '1'}">${t.approved ? 'Unapprove' : 'Approve'}</button>
          <button type="button" class="btn btn-danger btn-sm" data-del-test="${t.id}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function addItineraryDayRow(dayData = {}) {
  const list = document.getElementById('itineraryEditorList');
  const nextDay = dayData.day || list.children.length + 1;
  const row = document.createElement('div');
  row.className = 'inc-box itinerary-edit-row';
  row.innerHTML = `
    <div style="display:grid; grid-template-columns: 80px 1fr auto; gap:0.5rem; margin-bottom:0.5rem; align-items:center;">
      <input type="number" class="input-control day-num" value="${nextDay}" min="1" placeholder="Day" />
      <input type="text" class="input-control day-title" value="${escapeHtml(dayData.title || '')}" placeholder="Day title (e.g., Arrival & Sunset Welcome)" required />
      <button type="button" class="btn btn-outline btn-sm remove-day-btn">Remove</button>
    </div>
    <textarea class="input-control day-desc" rows="2" placeholder="Activities and route details..." style="margin-bottom:0.5rem;">${escapeHtml(dayData.description || '')}</textarea>
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.5rem;">
      <input type="text" class="input-control day-meals" value="${escapeHtml(dayData.meals || 'Breakfast')}" placeholder="Meals (e.g., Breakfast, Dinner)" />
      <input type="text" class="input-control day-stay" value="${escapeHtml(dayData.stay || '')}" placeholder="Hotel / Stay" />
    </div>
  `;
  row.querySelector('.remove-day-btn').addEventListener('click', () => row.remove());
  list.appendChild(row);
}

function openPackageEditor(pkg = null) {
  document.getElementById('pkgEditId').value = pkg ? pkg.id : '';
  document.getElementById('pkgEditorTitle').textContent = pkg ? 'Edit Holiday Package' : 'Add Holiday Package';
  document.getElementById('pkgTitle').value = pkg ? pkg.title : '';
  document.getElementById('pkgDestination').value = pkg ? pkg.destination : '';
  document.getElementById('pkgRegion').value = pkg ? pkg.region : 'Europe';
  document.getElementById('pkgCategory').value = pkg ? pkg.category : 'Cultural & Heritage';
  document.getElementById('pkgBadge').value = pkg ? (pkg.badge || '') : 'New Tour';
  document.getElementById('pkgDuration').value = pkg ? pkg.duration_days : 7;
  document.getElementById('pkgPrice').value = pkg ? pkg.price_usd : 2650;
  document.getElementById('pkgHeroImage').value = pkg ? pkg.hero_image : 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80';
  document.getElementById('pkgSummary').value = pkg ? pkg.summary : '';
  document.getElementById('pkgHighlights').value = pkg ? (pkg.highlights || []).join('\n') : '';
  document.getElementById('pkgInclusions').value = pkg ? (pkg.inclusions || []).join('\n') : '';
  document.getElementById('pkgExclusions').value = pkg ? (pkg.exclusions || []).join('\n') : '';
  document.getElementById('pkgFeatured').checked = pkg ? Boolean(pkg.featured) : false;
  document.getElementById('pkgActive').checked = pkg ? Boolean(pkg.active) : true;

  const list = document.getElementById('itineraryEditorList');
  list.innerHTML = '';
  const days = (pkg && pkg.itinerary && pkg.itinerary.length) ? pkg.itinerary : [{ day: 1, title: 'Arrival & Welcome', description: '', meals: 'Dinner', stay: 'Boutique Hotel' }];
  days.forEach(addItineraryDayRow);

  openModal('packageEditorModal');
}

function wireAdminEvents() {
  document.getElementById('fillDemoBtn')?.addEventListener('click', () => {
    document.getElementById('loginEmail').value = 'admin@promenadetales.com';
    document.getElementById('loginPassword').value = 'Promenade2026!';
  });

  document.getElementById('adminLoginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({
          email: document.getElementById('loginEmail').value,
          password: document.getElementById('loginPassword').value
        })
      });
      showDashboardView(res.admin);
      await loadAllAdminData();
      showToast('Signed in to Rupesh Dummy Website Admin.');
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('adminLogoutBtn')?.addEventListener('click', async () => {
    await api('/api/admin/logout', { method: 'POST' });
    showLoginView();
    showToast('Signed out.');
  });

  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.adminTab;
      adminState.activeTab = tab;
      document.querySelectorAll('[data-admin-tab]').forEach((b) => b.classList.toggle('active', b.dataset.adminTab === tab));
      ['bookings', 'packages', 'journal', 'testimonials'].forEach((t) => {
        document.getElementById(`tab-${t}`).style.display = t === tab ? 'block' : 'none';
      });
    });
  });

  document.getElementById('adminBookingStatusFilter')?.addEventListener('change', refreshBookings);
  document.getElementById('adminBookingSearch')?.addEventListener('input', refreshBookings);

  document.getElementById('adminBookingsBody')?.addEventListener('click', async (e) => {
    const saveBtn = e.target.closest('[data-save-bk]');
    if (saveBtn) {
      const id = saveBtn.dataset.saveBk;
      const status = document.querySelector(`[data-bk-status="${id}"]`).value;
      const admin_notes = document.querySelector(`[data-bk-notes="${id}"]`).value;
      try {
        await api(`/api/admin/bookings/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status, admin_notes })
        });
        await refreshBookings();
        showToast('Booking updated.');
      } catch (err) {
        showToast(err.message);
      }
      return;
    }

    const delBtn = e.target.closest('[data-del-bk]');
    if (delBtn) {
      const id = delBtn.dataset.delBk;
      try {
        await api(`/api/admin/bookings/${id}`, { method: 'DELETE' });
        await refreshBookings();
        showToast('Booking removed.');
      } catch (err) {
        showToast(err.message);
      }
    }
  });

  document.getElementById('newPackageBtn')?.addEventListener('click', () => openPackageEditor(null));
  document.getElementById('addItineraryDayBtn')?.addEventListener('click', () => addItineraryDayRow());

  document.getElementById('adminPackagesBody')?.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('[data-edit-pkg]');
    if (editBtn) {
      const pkg = adminState.packages.find((p) => Number(p.id) === Number(editBtn.dataset.editPkg));
      if (pkg) openPackageEditor(pkg);
      return;
    }
    const delBtn = e.target.closest('[data-del-pkg]');
    if (delBtn) {
      try {
        await api(`/api/admin/packages/${delBtn.dataset.delPkg}`, { method: 'DELETE' });
        await loadAllAdminData();
        showToast('Package deleted.');
      } catch (err) {
        showToast(err.message);
      }
    }
  });

  document.getElementById('packageEditorForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('pkgEditId').value;
    const itinerary = Array.from(document.querySelectorAll('#itineraryEditorList .itinerary-edit-row')).map((row, idx) => ({
      day: Number(row.querySelector('.day-num').value) || idx + 1,
      title: row.querySelector('.day-title').value,
      description: row.querySelector('.day-desc').value,
      meals: row.querySelector('.day-meals').value,
      stay: row.querySelector('.day-stay').value
    }));

    const payload = {
      title: document.getElementById('pkgTitle').value,
      destination: document.getElementById('pkgDestination').value,
      region: document.getElementById('pkgRegion').value,
      category: document.getElementById('pkgCategory').value,
      badge: document.getElementById('pkgBadge').value,
      duration_days: Number(document.getElementById('pkgDuration').value),
      price_usd: Number(document.getElementById('pkgPrice').value),
      hero_image: document.getElementById('pkgHeroImage').value,
      summary: document.getElementById('pkgSummary').value,
      highlights: document.getElementById('pkgHighlights').value,
      inclusions: document.getElementById('pkgInclusions').value,
      exclusions: document.getElementById('pkgExclusions').value,
      itinerary,
      featured: document.getElementById('pkgFeatured').checked,
      active: document.getElementById('pkgActive').checked
    };

    try {
      if (editId) {
        await api(`/api/admin/packages/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Package updated!');
      } else {
        await api('/api/admin/packages', { method: 'POST', body: JSON.stringify(payload) });
        showToast('New holiday package published!');
      }
      closeModal('packageEditorModal');
      await loadAllAdminData();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('newJournalBtn')?.addEventListener('click', () => openModal('journalEditorModal'));

  document.getElementById('journalEditorForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/admin/journal', {
        method: 'POST',
        body: JSON.stringify({
          title: document.getElementById('jTitle').value,
          category: document.getElementById('jCategory').value,
          destination: document.getElementById('jDestination').value,
          cover_image: document.getElementById('jCover').value,
          excerpt: document.getElementById('jExcerpt').value,
          content: document.getElementById('jContent').value
        })
      });
      e.target.reset();
      closeModal('journalEditorModal');
      await loadAllAdminData();
      showToast('Journal article published!');
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('adminJournalBody')?.addEventListener('click', async (e) => {
    const toggleBtn = e.target.closest('[data-toggle-journal]');
    if (toggleBtn) {
      await api(`/api/admin/journal/${toggleBtn.dataset.toggleJournal}`, {
        method: 'PATCH',
        body: JSON.stringify({ published: toggleBtn.dataset.nextPub === '1' })
      });
      await loadAllAdminData();
      showToast('Journal visibility updated.');
      return;
    }
    const delBtn = e.target.closest('[data-del-journal]');
    if (delBtn) {
      await api(`/api/admin/journal/${delBtn.dataset.delJournal}`, { method: 'DELETE' });
      await loadAllAdminData();
      showToast('Article deleted.');
    }
  });

  document.getElementById('adminTestimonialsBody')?.addEventListener('click', async (e) => {
    const toggleBtn = e.target.closest('[data-toggle-test]');
    if (toggleBtn) {
      await api(`/api/admin/testimonials/${toggleBtn.dataset.toggleTest}`, {
        method: 'PATCH',
        body: JSON.stringify({ approved: toggleBtn.dataset.nextApp === '1' })
      });
      await loadAllAdminData();
      showToast('Review status updated.');
      return;
    }
    const delBtn = e.target.closest('[data-del-test]');
    if (delBtn) {
      await api(`/api/admin/testimonials/${delBtn.dataset.delTest}`, { method: 'DELETE' });
      await loadAllAdminData();
      showToast('Review deleted.');
    }
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
}

document.addEventListener('DOMContentLoaded', () => {
  wireAdminEvents();
  checkSession();
});
