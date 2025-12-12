// profile-page.js — load + edit + save profile (matches dashboard UX)

/* helpers */
const $ = s => document.querySelector(s);
const json = async (url, opts) => {
  const r = await fetch(url, opts);
  const d = await r.json().catch(()=>({}));
  if (!r.ok) throw new Error(d.error || 'Request failed');
  return d;
};

/* elements */
const fName  = $('#pf-name');
const fEmail = $('#pf-email');
const fPass  = $('#pf-pass');
const fPhone = $('#pf-phone');
const fAddr  = $('#pf-address');
const msg    = $('#pf-msg');

const bSave   = $('#pf-save');
const bCancel = $('#pf-cancel');

const eName  = $('#edit-name');
const ePass  = $('#edit-pass');
const ePhone = $('#edit-phone');
const eAddr  = $('#edit-address');

const form = $('#profile-form');
let editing = false;

/* UI helpers */
function setDisabled(on){
  [fName,fPass,fPhone,fAddr].forEach(el => el && (el.disabled = on));
  if (fEmail) fEmail.disabled = true; // read-only
}
function showEdit(on){
  editing = !!on;
  if (bSave)   bSave.hidden   = !editing;
  if (bCancel) bCancel.hidden = !editing;
}
function enterEdit(field){
  setDisabled(false);
  showEdit(true);
  (field || fName)?.focus();
}
function exitEdit(){
  setDisabled(true);
  showEdit(false);
  if (fPass) fPass.value = '';
}

/* show session data immediately (so fields aren't blank) */
function prefillFromSession(){
  try {
    if (!window.CURRENT_USER) {
      window.CURRENT_USER = JSON.parse(localStorage.getItem('CURRENT_USER') || 'null');
    }
  } catch(_) {}
  const u = window.CURRENT_USER || {};
  if (fName)  fName.value  = u.name    || '';
  if (fEmail) fEmail.value = u.email   || '';
  if (fPhone) fPhone.value = u.phone   || '';
  if (fAddr)  fAddr.value  = u.address || '';
}

/* refresh from server */
async function loadProfile(){
  if (!window.USER_ID) { msg.textContent = 'No user id in session.'; return; }
  try{
    msg.textContent = 'Loading profile…';
    const d = await json(`${window.API_BASE}/user/profile.php?user_id=${encodeURIComponent(window.USER_ID)}`);
    const p = d.profile || d.data || d || {};

    if (fName)  fName.value  = p.name    ?? fName.value;
    if (fEmail) fEmail.value = p.email   ?? fEmail.value;
    if (fPhone) fPhone.value = p.phone   ?? fPhone.value;
    if (fAddr)  fAddr.value  = p.address ?? fAddr.value;

    if (p.name && window.CURRENT_USER && p.name !== window.CURRENT_USER.name) {
      window.CURRENT_USER.name = p.name;
      localStorage.setItem('CURRENT_USER', JSON.stringify(window.CURRENT_USER));
    }
    msg.textContent = '';
  }catch(e){
    msg.textContent = e.message || 'Failed to load profile';
    console.error(e);
  }
}

/* events -> edit mode */
eName?.addEventListener('click', ()=> enterEdit(fName));
ePass?.addEventListener('click', ()=> enterEdit(fPass));
ePhone?.addEventListener('click',()=> enterEdit(fPhone));
eAddr?.addEventListener('click', ()=> enterEdit(fAddr));

/* cancel */
bCancel?.addEventListener('click', async ()=>{
  await loadProfile();
  exitEdit();
  msg.textContent = 'Changes canceled.';
});

/* save */
form?.addEventListener('submit', async (e)=>{
  e.preventDefault();
  if (!editing){ msg.textContent = 'Tap an edit icon first.'; return; }
  if (!window.USER_ID){ msg.textContent = 'No user id in session.'; return; }

  const payload = {
    user_id: window.USER_ID,
    name:    fName?.value.trim()  || '',
    phone:   fPhone?.value.trim() || '',
    address: fAddr?.value.trim()  || ''
  };
  const np = (fPass?.value || '').trim();
  if (np) {
    if (np.length < 6){ msg.textContent = 'Password must be at least 6 characters.'; return; }
    payload.new_password = np;
  }

  try{
    msg.textContent = 'Saving…';
    const r = await fetch(`${window.API_BASE}/user/profile.php`,{
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify(payload)
    });
    const d = await r.json().catch(()=> ({}));
    if (!r.ok) throw new Error(d.error || 'Update failed');

    if (window.CURRENT_USER) {
      window.CURRENT_USER.name    = payload.name    || window.CURRENT_USER.name;
      window.CURRENT_USER.phone   = payload.phone   || window.CURRENT_USER.phone;
      window.CURRENT_USER.address = payload.address || window.CURRENT_USER.address;
      localStorage.setItem('CURRENT_USER', JSON.stringify(window.CURRENT_USER));
    }

    msg.textContent = 'Saved!';
    exitEdit();
    await loadProfile();
  }catch(err){
    msg.textContent = err.message || 'Network error';
    console.error(err);
  }
});

/* boot */
setDisabled(true);
showEdit(false);
prefillFromSession();          // instant UI
window.USER_ID = window.CURRENT_USER?.user_id;
if (window.CURRENT_USER && window.USER_ID) loadProfile();
