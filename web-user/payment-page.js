/* payment-page.js — full-page payment logic using dashboard styles */
(() => {
  const $ = (s) => document.querySelector(s);

  function getCart(){
    try { return JSON.parse(localStorage.getItem('cart') || '[]'); } catch { return []; }
  }
  function cartTotal(){
    return getCart().reduce((sum, it) => {
      const p = Number(it.price)||0, q = Number(it.qty)||0;
      return sum + p*q;
    }, 0);
  }
  const fmt = (n) => `৳${Number(n||0).toFixed(0)}`;

  const COD_FEE = 10;
  let method = '';
  let codAgree = false;

  const elSub      = $('#sum-subtotal');
  const elGrand    = $('#sum-grand');
  const elCODLine  = $('#sum-codline');
  const elCODFee   = $('#sum-codfee');
  const elCODNote  = $('#cod-note');
  const elCODAgree = $('#cod-agree');
  const btnPay     = $('#btn-pay');
  const btnCancel  = $('#btn-cancel');
  const msg        = $('#pay-msg');

  function updateSummary(){
    const base = cartTotal();
    if (elSub)   elSub.textContent = fmt(base);
    const fee = (method === 'cod') ? COD_FEE : 0;
    if (elCODFee) elCODFee.textContent = `+${fmt(fee)}`;
    if (elCODLine) elCODLine.style.display = fee ? 'flex' : 'none';
    if (elGrand) elGrand.textContent = fmt(base + fee);
  }

  function setMethod(v){
    method = v;
    if (v === 'cod') {
      if (elCODNote) elCODNote.style.display = 'block';
      codAgree = !!(elCODAgree && elCODAgree.checked);
      if (btnPay) btnPay.disabled = !codAgree;
    } else {
      if (elCODNote) elCODNote.style.display = 'none';
      codAgree = false;
      if (btnPay) btnPay.disabled = (v === '');
    }
    updateSummary();
  }

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t && t.name === 'paymethod') setMethod(t.value);
  });

  elCODAgree?.addEventListener('change', () => {
    codAgree = !!elCODAgree.checked;
    if (btnPay) btnPay.disabled = (method === 'cod' && !codAgree);
  });

  btnCancel?.addEventListener('click', () => {
    window.location.href = '/web-user/dashboard.html';
  });

  btnPay?.addEventListener('click', async () => {
    if (!method) return;
    if (method === 'cod' && !codAgree) return;

    const base = cartTotal();
    const fee  = (method === 'cod') ? COD_FEE : 0;
    const total = base + fee;

    // TODO: connect to backend when ready:
    // await fetch(`${window.API_BASE}/payment/checkout.php`, { method:'POST', headers:{'Content-Type':'application/json'},
    //   body: JSON.stringify({ user_id: window.CURRENT_USER?.user_id, method, subtotal: base, cod_fee: fee, total }) });

    // Return to dashboard with banner params
    const qs = new URLSearchParams({ paid: '1', total: String(total), method });
    window.location.href = '/web-user/dashboard.html?' + qs.toString();
  });

  // boot
  updateSummary();
})();
