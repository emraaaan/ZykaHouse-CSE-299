const $ = s => document.querySelector(s);

/* -------- Tabs: Login / Signup -------- */
const loginTab   = $("#tab-login");
const signupTab  = $("#tab-signup");
const loginForm  = $("#login-form");
const signupForm = $("#signup-form");

function showLogin() {
  loginTab?.classList.add("active");
  signupTab?.classList.remove("active");
  if (loginForm)  loginForm.style.display = "block";
  if (signupForm) signupForm.style.display = "none";
}
function showSignup() {
  signupTab?.classList.add("active");
  loginTab?.classList.remove("active");
  if (signupForm) signupForm.style.display = "block";
  if (loginForm)  loginForm.style.display = "none";
}

loginTab?.addEventListener("click", showLogin);
signupTab?.addEventListener("click", showSignup);

/* -------- Role selection (for SIGNUP only) -------- */
let currentRole = "customer";
document.querySelectorAll(".role-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    currentRole = btn.dataset.role || "customer"; // 'customer' | 'chef'
    document.querySelectorAll(".role-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    // sync hidden input + label
    const hiddenRole = $("#su-role");
    if (hiddenRole) hiddenRole.value = currentRole;
    const label = $("#role-label");
    if (label) label.textContent = currentRole === "chef" ? "Chef" : "User";
  });
});

/* -------- Helpers -------- */
function saveSessionAndRedirect(user) {
  localStorage.setItem("CURRENT_USER", JSON.stringify(user));
  const role = (user.role || "customer").toLowerCase();
  if (role === "chef") location.href = "/web-chef/dashboard.html";
  else location.href   = "/web-user/dashboard.html";
}

async function doLogin(email, password) {
  const res = await fetch(`${window.API_BASE}/auth/login.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.error || "Login failed");
  saveSessionAndRedirect(data.user);
}

/* -------- LOGIN -------- */
$("#login-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("#login-msg");
  if (msg) msg.textContent = "";

  const email = $("#login-email")?.value.trim() || "";
  const password = $("#login-password")?.value || "";

  if (!email || !password) {
    if (msg) msg.textContent = "Email and password are required";
    return;
  }

  try {
    await doLogin(email, password);
  } catch (err) {
    if (msg) msg.textContent = err.message || "Login failed";
  }
});

/* -------- SIGNUP -------- */
$("#signup-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("#signup-msg");
  if (msg) msg.textContent = "";

  const name     = $("#su-name")?.value.trim() || "";
  const email    = $("#su-email")?.value.trim() || "";
  const password = $("#su-password")?.value || "";
  const role     = ($("#su-role")?.value || currentRole || "customer").toLowerCase();

  if (!name || !email || password.length < 6) {
    if (msg) msg.textContent = "Name, email and password (min 6) are required";
    return;
  }

  try {
    // 1) Create account
    const res = await fetch(`${window.API_BASE}/auth/register.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || "Signup failed");

    // 2) Auto-login with same credentials
    await doLogin(email, password);
  } catch (err) {
    if (msg) msg.textContent = err.message || "Signup failed";
  }
});

/* -------- Default view -------- */
showLogin();
