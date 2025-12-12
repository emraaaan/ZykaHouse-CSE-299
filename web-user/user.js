/* web-user/user.js — ZykaHouse (User Dashboard) */

(() => {
  const $ = (s) => document.querySelector(s);
  const j = async (url, opts) => {
    const r = await fetch(url, opts);
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Request failed');
    return data;
  };

  /* ---------- Basics (welcome + year + cart badge) ---------- */
  function refreshWelcome() {
    try {
      if (!window.CURRENT_USER) {
        window.CURRENT_USER = JSON.parse(localStorage.getItem('CURRENT_USER') || 'null');
      }
    } catch {}
    const name = window.CURRENT_USER?.name || 'Guest';
    const w = $('#welcome');
    if (w) w.textContent = `Welcome, ${name}!`;
    const y = $('#year');
    if (y) y.textContent = new Date().getFullYear();
  }

  function refreshCartBadge() {
    let cart = [];
    try { cart = JSON.parse(localStorage.getItem('cart') || '[]'); } catch {}
    const count = cart.reduce((s, it) => s + (Number(it.qty) || 0), 0);
    const el = $('#cart-count');
    if (el) el.textContent = String(count);
  }

  /* ---------- Profile overlay (view-only → edit → save/cancel) ---------- */
  const overlay  = $('#profile-overlay');
  const openBtn  = $('#open-profile');
  const closeBtn = $('#close-profile');

  const pfForm  = $('#profile-form');
  const fName   = $('#pf-name');
  const fPhone  = $('#pf-phone');
  const fAddr   = $('#pf-address');
  const fEmail  = $('#pf-email');
  const fPass   = $('#pf-pass');
  const pfMsg   = $('#pf-msg');
  const bEdit   = $('#pf-edit');
  const bSave   = $('#pf-save');
  const bCanc   = $('#pf-cancel');

  let editing = false;

  function setDisabled(on) {
    [fName, fPhone, fAddr, fPass].forEach(el => { if (el) el.disabled = on; });
    if (fEmail) fEmail.disabled = true; // always read-only
  }
  function setButtons(viewOnly) {
    // viewOnly=true => show Edit; hide Save/Cancel
    if (bEdit) bEdit.hidden = !viewOnly;
    if (bSave) bSave.hidden =  viewOnly;
    if (bCanc) bCanc.hidden =  viewOnly;
  }
  function setMode(isEdit) {
    editing = !!isEdit;
    setDisabled(!editing);
    setButtons(!editing);
    if (!editing && fPass) fPass.value = '';
  }
  function openOverlay() { overlay?.classList.add('show'); }
  function closeOverlay() { overlay?.classList.remove('show'); setMode(false); }

  async function loadProfile() {
    pfMsg && (pfMsg.textContent = '');
    try {
      const uid = window.USER_ID;
      const d = await j(`${window.API_BASE}/user/profile.php?user_id=${uid}`);
      const p = d.profile || {};
      if (fName)  fName.value  = p.name    || '';
      if (fPhone) fPhone.value = p.phone   || '';
      if (fAddr)  fAddr.value  = p.address || '';
      if (fEmail) fEmail.value = p.email   || '';

      // sync CURRENT_USER name & welcome if changed on server
      if (p.name && window.CURRENT_USER && p.name !== window.CURRENT_USER.name) {
        window.CURRENT_USER.name = p.name;
        localStorage.setItem('CURRENT_USER', JSON.stringify(window.CURRENT_USER));
        refreshWelcome();
      }
    } catch (e) {
      pfMsg && (pfMsg.textContent = 'Failed to load profile');
    }
  }

  openBtn?.addEventListener('click', async () => { await loadProfile(); setMode(false); openOverlay(); });
  closeBtn?.addEventListener('click', closeOverlay);
  overlay?.addEventListener('click', (e) => { if (e.target === overlay) closeOverlay(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeOverlay(); });

  bEdit?.addEventListener('click', () => { setMode(true); fName?.focus(); });
  bCanc?.addEventListener('click', async () => { await loadProfile(); setMode(false); pfMsg && (pfMsg.textContent = 'Changes canceled.'); });

  pfForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!editing) { pfMsg && (pfMsg.textContent = 'Click "Edit Profile" first.'); return; }

    const payload = {
      user_id: window.USER_ID,
      name:    fName?.value.trim()  || '',
      phone:   fPhone?.value.trim() || '',
      address: fAddr?.value.trim()  || ''
    };
    const np = (fPass?.value || '').trim();
    if (np && np.length >= 6) payload.new_password = np;

    try {
      const r = await fetch(`${window.API_BASE}/user/profile.php`, {
        method: 'POST', headers: { 'Content-Type':'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Update failed');

      // Update local session & welcome immediately
      if (window.CURRENT_USER) {
        window.CURRENT_USER.name = payload.name || window.CURRENT_USER.name;
        localStorage.setItem('CURRENT_USER', JSON.stringify(window.CURRENT_USER));
      }
      refreshWelcome();
      pfMsg && (pfMsg.textContent = 'Saved!');
      setMode(false);
      if (fPass) fPass.value = '';
      await loadProfile(); // re-sync from DB
    } catch (err) {
      pfMsg && (pfMsg.textContent = err.message || 'Network error');
    }
  });

  /* ---------- Favorites (local) ---------- */
  function renderFavs() {
    const grid = $('#favs'); if (!grid) return;
    let favs = [];
    try { favs = JSON.parse(localStorage.getItem('favs') || '[]'); } catch {}
    if (!favs.length) {
      grid.innerHTML = '<div class="small">No favorites yet. Tap ❤ on a dish to save it.</div>';
      return;
    }
    grid.innerHTML = favs.map(f => `
      <div class="order">
        <strong>${f.name || 'Dish'}</strong>
        <div class="small">৳${parseInt(f.price || 0, 10)}</div>
      </div>
    `).join('');
  }

  /* ---------- Order tracking & history (safe if API not ready) ---------- */
  const badgeColor = (s) => ({
    'Placed':     '#999',
    'Confirmed':  '#357edd',
    'Preparing':  '#ff9800',
    'Delivered':  '#2e8c46',
    'Cancelled':  '#d33'
  }[s] || '#ccc');

  function badge(s) {
    return `<span class="badge" style="border:1px solid ${badgeColor(s)};border-radius:999px;padding:3px 8px">${s}</span>`;
  }

  async function loadOrders() {
    const el = $('#orders'); if (!el) return;
    el.innerHTML = '<div class="small">Loading…</div>';
    try {
      if (!window.USER_ID) {
        el.innerHTML = '<div class="small">Please log in to view orders.</div>';
        return;
      }
      const d = await j(`${window.API_BASE}/user/tracking.php?user_id=${window.USER_ID}`);
      const orders = d.orders || [];
      if (!orders.length) { el.innerHTML = '<div class="small">No active orders.</div>'; return; }
      el.innerHTML = orders.map(o => `
        <div class="order">
          <div><strong>#${o.order_id}</strong> ${badge(o.order_status || 'Placed')}</div>
          <div class="small">${o.items || 'Items loading...'}</div>
          <div class="small">Total: ৳${parseInt(o.total_amount || 0, 10)}</div>
        </div>
      `).join('');
    } catch (e) {
      console.error('Error loading orders:', e);
      el.innerHTML = '<div class="small">Tracking service unavailable. Check console for details.</div>';
    }
  }

  async function loadHistory() {
    const el = $('#history'); if (!el) return;
    el.innerHTML = '<div class="small">Loading…</div>';
    try {
      if (!window.USER_ID) {
        el.innerHTML = '<div class="small">Please log in to view history.</div>';
        return;
      }
      const d = await j(`${window.API_BASE}/user/history.php?user_id=${window.USER_ID}`);
      const h = d.history || [];
      if (!h.length) { el.innerHTML = '<div class="small">No orders yet.</div>'; return; }
      el.innerHTML = h.map(o => `
        <div class="order">
          <div><strong>#${o.order_id}</strong> ${badge(o.order_status || 'Placed')}</div>
          <div class="small">${o.items || 'Items loading...'}</div>
          <div class="small">Placed: ${o.placed_at || ''}</div>
          <div class="small">Total: ৳${parseInt(o.total_amount || 0, 10)}</div>
        </div>
      `).join('');
    } catch (e) {
      console.error('Error loading history:', e);
      el.innerHTML = '<div class="small">Could not load history. Check console for details.</div>';
    }
  }

  /* ---------- Quick Review: populate items ---------- */
  async function populateReviewItems() {
    const sel = $('#rv-item'); if (!sel) return;
    sel.innerHTML = '<option value="">Loading…</option>';
    try {
      const d = await j(`${window.API_BASE}/menu/list.php?limit=50`);
      const menu = d.menu || [];
      if (!menu.length) { sel.innerHTML = '<option value="">No dishes found</option>'; return; }
      sel.innerHTML = '<option value="">Select a dish…</option>' +
        menu.map(m => `<option value="${m.item_id}">${m.name}</option>`).join('');
    } catch {
      sel.innerHTML = '<option value="">Could not load dishes</option>';
    }
  }

  /* ---------- Quick Review: new 5-star control ---------- */
  let starRating = 0;  // 0–5
  const starsHost = $('#rv-stars');
  const starsLabel = $('#rv-stars-label');

  function renderStars(selected = 0, preview = 0) {
    if (!starsHost) return;
    starsHost.innerHTML = '';
    const activeUpTo = preview || selected;
    for (let i = 1; i <= 5; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'star' + (i <= activeUpTo ? ' filled' : '');
      if (preview && i <= preview && i > selected) btn.classList.add('preview');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(i === selected));
      btn.setAttribute('aria-label', `${i} star${i>1?'s':''}`);
      btn.innerHTML = '★';
      btn.dataset.val = String(i);

      btn.addEventListener('mouseenter', () => renderStars(starRating, i));
      btn.addEventListener('mouseleave', () => renderStars(starRating, 0));
      btn.addEventListener('click', () => {
        starRating = i;
        renderStars(starRating, 0);
        if (starsLabel) starsLabel.textContent = `You chose ${starRating} ★`;
      });
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          starRating = i;
          renderStars(starRating, 0);
          if (starsLabel) starsLabel.textContent = `You chose ${starRating} ★`;
        }
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          starRating = Math.min(5, starRating + 1);
          renderStars(starRating, 0);
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          starRating = Math.max(1, starRating - 1);
          renderStars(starRating, 0);
        }
      });

      starsHost.appendChild(btn);
    }
  }

  // Initialize stars once
  renderStars(0, 0);

  // Submit review with starRating instead of dropdown
  $('#review-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#rv-msg'); if (msg) msg.textContent = '';
    const itemId = parseInt($('#rv-item')?.value || '0', 10);
    const rating = starRating; // use the chosen stars
    const comment = ($('#rv-comment')?.value || '').trim();

    if (!itemId)  { if (msg) msg.textContent = 'Please select a dish'; return; }
    if (!rating)  { if (msg) msg.textContent = 'Please choose a star rating'; return; }

    try {
      const r = await fetch(`${window.API_BASE}/user/reviews.php`, {
        method: 'POST',
        headers: { 'Content-Type':'application/json' },
        body: JSON.stringify({ user_id: window.USER_ID, item_id: itemId, rating, comment })
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Failed');

      if (msg) msg.textContent = 'Thanks! Review submitted.';
      $('#review-form').reset();
      // Reset stars
      starRating = 0;
      renderStars(0, 0);
      if (starsLabel) starsLabel.textContent = 'Choose a rating';
    } catch (err) {
      if (msg) msg.textContent = err.message || 'Network error';
    }
  });

  /* ---------- Explore Menu CTA (optional navigation) ---------- */
  $('#open-menu')?.addEventListener('click', () => {
    document.querySelector('.promo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- Boot ---------- */
  refreshWelcome();
  refreshCartBadge();
  renderFavs();
  populateReviewItems();
  loadOrders();
  loadHistory();

  // keep cart badge in sync (in case other scripts change it)
  setInterval(refreshCartBadge, 1500);
})();
