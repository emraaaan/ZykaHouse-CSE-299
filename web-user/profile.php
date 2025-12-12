<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>ZykaHouse • Profile</title>
  <link rel="stylesheet" href="user.css"/>
</head>
<body class="profile-body">

<header class="hero">
  <div class="brand">🥗 ZykaHouse</div>
  <div></div>
  <nav class="nav-right">
    <a class="btn small" href="/web-user/dashboard.html">← Back to Dashboard</a>
    <span class="cart-pill">🛒 <span id="cart-count">0</span></span>
  </nav>

  <h2 id="welcome">Profile</h2>
  <p>Manage your personal details and security.</p>
</header>

<main class="shell">
  <section class="profile-grid">
    <!-- Personal details -->
    <div class="card profile-card">
      <h3>Personal details</h3>

      <form id="profile-form" class="stack">
        <!-- Name -->
        <div class="field-card">
          <div class="field-head">
            <label>Name</label>
            <button class="icon-btn" id="edit-name" type="button" aria-label="Edit name">✎</button>
          </div>
          <div class="field-content">
            <input id="pf-name" placeholder="Full name" required disabled />
          </div>
        </div>

        <!-- Email (read-only) -->
        <div class="field-card">
          <div class="field-head">
            <label>Email</label>
            <span class="verified">✓ Verified</span>
          </div>
          <div class="field-content">
            <input id="pf-email" placeholder="Email" disabled />
          </div>
        </div>

        <!-- Password -->
        <div class="field-card">
          <div class="field-head">
            <label>Password</label>
            <button class="icon-btn" id="edit-pass" type="button" aria-label="Edit password">✎</button>
          </div>
          <div class="field-content">
            <input type="password" id="pf-pass" placeholder="New password (min 6, optional)" disabled />
          </div>
        </div>

        <!-- Phone -->
        <div class="field-card">
          <div class="field-head">
            <label>Mobile number</label>
            <button class="icon-btn" id="edit-phone" type="button" aria-label="Edit phone">✎</button>
          </div>
          <div class="field-content">
            <input id="pf-phone" placeholder="+880…" disabled />
          </div>
        </div>

        <!-- Address -->
        <div class="field-card">
          <div class="field-head">
            <label>Address</label>
            <button class="icon-btn" id="edit-address" type="button" aria-label="Edit address">✎</button>
          </div>
          <div class="field-content">
            <input id="pf-address" placeholder="Delivery address" disabled />
          </div>
        </div>

        <p class="small" id="pf-msg"></p>

        <div class="profile-actions">
          <button class="btn pf-save" id="pf-save" type="submit" hidden>Save Changes</button>
          <button class="btn pf-cancel" id="pf-cancel" type="button" hidden>Cancel</button>
        </div>
      </form>
    </div>

    <!-- Connected accounts (static demo) -->
    <div class="card profile-card">
      <h3>Connected accounts</h3>

      <div class="connected-row">
        <div class="conn-left">
          <div class="conn-icon fb">f</div>
          <div>
            <div class="conn-title">Facebook</div>
            <div class="small">Connected</div>
          </div>
        </div>
        <button class="icon-btn" disabled>✕</button>
      </div>

      <div class="connected-row">
        <div class="conn-left">
          <div class="conn-icon gg">G</div>
          <div>
            <div class="conn-title">Google</div>
            <div class="small">Connect</div>
          </div>
        </div>
        <button class="btn small" disabled>Connect</button>
      </div>
    </div>
  </section>
</main>

<footer class="foot">© <span id="year"></span> ZykaHouse</footer>

<script>
  window.API_BASE = 'http://localhost/php-api';

  // Session
  if (!window.CURRENT_USER) {
    try { window.CURRENT_USER = JSON.parse(localStorage.getItem('CURRENT_USER')); } catch(e){}
  }
  if (!window.CURRENT_USER) location.href = '/web-auth/auth.html';
  if ((window.CURRENT_USER?.role || '').toLowerCase() === 'chef') location.href = '/web-chef/dashboard.html';

  // Page UI
  document.getElementById('year').textContent = new Date().getFullYear();
  window.USER_ID = window.CURRENT_USER?.user_id;

  // Optional cart pill
  try {
    const cart = JSON.parse(localStorage.getItem('cart')||'[]');
    document.getElementById('cart-count').textContent = cart.reduce((s,i)=>s+(i.qty||0),0);
  } catch {}
</script>

<script src="/common/auth-guard.js"></script>
<script src="profile-page.js"></script>
</body>
</html>
