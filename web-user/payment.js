/* payment.js — additive payment flow (Bkash, Nagad, Rocket, Visa, COD)
   Note: We DO NOT remove or modify any existing functions or listeners.
   Your existing "alert('Payment flow coming soon!')" will still show.
   This script opens the real payment modal immediately after that alert.
*/
(() => {
  const $ = (s) => document.querySelector(s);

  // Read cart and totals just like your app
  function getCart() {
    try { return JSON.parse(localStorage.getItem('cart') || '[]'); } catch { return []; }
  }
  function cartTotal() {
    const cart = getCart();
    return cart.reduce((sum, it) => {
      const price = Number(it.price) || 0;
      const qty   = Number(it.qty)   || 0;
      return sum + price * qty;
    }, 0);
  }
  function formatTk(n){ return `৳${Number(n||0).toFixed(0)}`; }

  const COD_FEE = 10;

  // Elements
  const pmBackdrop = $('#payment-modal');
  const codAsk     = $('#cod-ask');
  const elSubtotal = $('#pay-subtotal');
  const elGrand    = $('#pay-grand');
  const elCODLine  = $('#pay-codline');
  const elCODFee   = $('#pay-codfee');
  const elComment  = $('#pay-comment');
  const btnPayOpen = $('#open-payment');
  const btnPayCancel = $('#pay-cancel');
  const btnPayConfirm = $('#pay-confirm');

  let selectedMethod = '';
  let prevMethod = '';
  let codAgreed = false;

  function resetPaymentState() {
    selectedMethod = '';
    prevMethod = '';
    codAgreed = false;
    document.querySelectorAll('input[name="paymethod"]').forEach(r => r.checked = false);
    if (elComment) { elComment.style.display = 'none'; elComment.textContent = ''; }
    if (elCODLine) elCODLine.style.display = 'none';
    if (btnPayConfirm) btnPayConfirm.disabled = true;
    updateTotals();
  }

  function updateTotals() {
    const base = cartTotal();
    if (elSubtotal) elSubtotal.textContent = formatTk(base);
    const fee = (selectedMethod === 'cod') ? COD_FEE : 0;
    if (elCODFee) elCODFee.textContent = `+${formatTk(fee)}`;
    if (elCODLine) elCODLine.style.display = fee ? 'flex' : 'none';
    if (elGrand) elGrand.textContent = formatTk(base + fee);
  }

  function openPayment() {
    resetPaymentState();
    updateTotals();
    pmBackdrop?.classList.add('show');
    pmBackdrop?.setAttribute('aria-hidden', 'false');
  }
  function closePayment() {
    pmBackdrop?.classList.remove('show');
    pmBackdrop?.setAttribute('aria-hidden', 'true');
  }
  function openCODAsk() {
    codAsk?.classList.add('show');
    codAsk?.setAttribute('aria-hidden', 'false');
  }
  function closeCODAsk() {
    codAsk?.classList.remove('show');
    codAsk?.setAttribute('aria-hidden', 'true');
  }

  function onMethodChanged(value) {
    prevMethod = selectedMethod;
    selectedMethod = value;

    if (value === 'cod') {
      // show comment + require agreement
      if (elComment) {
        elComment.textContent = 'Note: Cash on Delivery adds an extra ৳10 service charge.';
        elComment.style.display = 'block';
      }
      if (btnPayConfirm) btnPayConfirm.disabled = true;
      updateTotals();
      openCODAsk();
    } else {
      // non-COD methods: enable confirm, remove comment
      if (elComment) elComment.style.display = 'none';
      codAgreed = false;
      if (btnPayConfirm) btnPayConfirm.disabled = false;
      updateTotals();
    }
  }

  // Wire radios (delegated)
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t && t.name === 'paymethod') onMethodChanged(t.value);
  });

  // COD popup buttons
  $('#cod-agree')?.addEventListener('click', () => {
    codAgreed = true;
    if (btnPayConfirm) btnPayConfirm.disabled = false;
    closeCODAsk();
  });
  $('#cod-decline')?.addEventListener('click', () => {
    // revert radio
    const radios = document.querySelectorAll('input[name="paymethod"]');
    radios.forEach(r => r.checked = (r.value === prevMethod));
    selectedMethod = prevMethod || '';
    if (!selectedMethod && btnPayConfirm) btnPayConfirm.disabled = true;
    if (selectedMethod && btnPayConfirm) btnPayConfirm.disabled = false;
    closeCODAsk();
    updateTotals();
  });

  // Open/Close modal — IMPORTANT:
  // We DO NOT remove your existing click listener (which shows an alert).
  // We add our own listener that runs AFTER (via setTimeout).
  btnPayOpen?.addEventListener('click', () => {
    setTimeout(openPayment, 0); // lets your original alert show first
  });
  btnPayCancel?.addEventListener('click', closePayment);

  pmBackdrop?.addEventListener('click', (e) => {
    if (e.target === pmBackdrop) closePayment();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeCODAsk(); closePayment(); }
  });

  // Confirm payment
  btnPayConfirm?.addEventListener('click', async () => {
    if (!selectedMethod) return;
    if (selectedMethod === 'cod' && !codAgreed) return;

    const base = cartTotal();
    const fee  = (selectedMethod === 'cod') ? COD_FEE : 0;
    const grand = base + fee;

    // TODO: integrate with your backend payment endpoint if needed.
    alert(
      `Payment method: ${selectedMethod.toUpperCase()}\n` +
      `Subtotal: ৳${base}\nCOD fee: ৳${fee}\nGrand Total: ৳${grand}\n\n` +
      `(Demo complete. Hook to backend to finalize.)`
    );
    closePayment();
  });
})();



/* --- Added: submitOrder integration for placing orders --- 
   This function tries to derive the current user id, cart items, total and selected payment method
   from common places (localStorage, global JS vars, or DOM). It posts to php-api/create_order.php.
   Adjust the endpoint path if your API is hosted at a different location.
*/
async function submitOrder() {
    try {
        // 1) Determine user id (try several common locations)
        var userId = null;
        try { userId = window.CURRENT_USER_ID || null; } catch(e){}
        if (!userId) {
            try { userId = localStorage.getItem('user_id'); } catch(e){}
        }
        if (!userId) {
            // try meta tag
            var meta = document.querySelector('meta[name="current-user-id"]');
            if (meta) userId = meta.getAttribute('content');
        }
        if (!userId) {
            console.warn('submitOrder: could not determine user id. Please set CURRENT_USER_ID or localStorage.user_id');
        }

        // 2) Determine cart items
        var cartItems = null;
        try { cartItems = window.CART_ITEMS || null; } catch(e){}
        if (!cartItems) {
            try { cartItems = JSON.parse(localStorage.getItem('cart') || '[]'); } catch(e){ cartItems = []; }
        }
        if (!Array.isArray(cartItems)) cartItems = [];

        // 3) Determine total amount
        var grandTotal = null;
        try { grandTotal = window.GRAND_TOTAL || null; } catch(e){}
        if (!grandTotal) {
            var el = document.getElementById('grand-total') || document.querySelector('.grand-total');
            if (el) {
                // strip non-digit chars
                var txt = el.textContent || el.innerText || '';
                grandTotal = parseFloat(txt.replace(/[^\d\.]/g,''));
            }
        }
        if (!grandTotal) {
            // fallback compute from cart
            grandTotal = cartItems.reduce(function(s,it){ return s + (parseFloat(it.price||0) * parseInt(it.qty||1)); }, 0);
        }

        // 4) Determine selected payment method (radio inputs with name 'payment' or 'payment_method')
        var paymentMethod = null;
        var sel = document.querySelector('input[name="payment"]:checked') || document.querySelector('input[name="payment_method"]:checked');
        if (sel) paymentMethod = sel.value;
        // fallback check common ids
        if (!paymentMethod) {
            var pmEls = document.querySelectorAll('[data-payment-method]');
            if (pmEls && pmEls.length) paymentMethod = pmEls[0].getAttribute('data-payment-method');
        }
        if (!paymentMethod) paymentMethod = 'unknown';

        // Build payload
        var payload = {
            user_id: userId,
            items: cartItems,
            total: Number(grandTotal),
            payment_method: paymentMethod
        };

        // Endpoint - adjust if your php-api is under a subfolder
        var endpoint = window.CREATE_ORDER_ENDPOINT || (location.origin + '/php-api/create_order.php');

        var resp = await fetch(endpoint, {
            method: 'POST',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify(payload),
            credentials: 'include'
        });

        var data = await resp.json();
        console.log('create_order response', data);

        if (data && data.success) {
            // Order placed successfully
            alert('Order placed! Order ID: ' + data.order_id);
            // clear cart if stored in localStorage
            try { localStorage.removeItem('cart'); } catch(e){}
            // redirect to dashboard - adjust if your path differs
            location.href = '/web-user/dashboard.html';
        } else {
            var msg = (data && data.error) ? data.error : 'Unknown error placing order';
            alert('Order failed: ' + msg);
        }

    } catch (err) {
        console.error('submitOrder error', err);
        alert('An error occurred while placing the order. See console for details.');
    }
}

// Attach to Pay Now button (try several common ids/classes)
function attachSubmitOrderHandler() {
    var selectors = ['#pay-now', '#payNow', '.pay-now', '[data-action="pay-now"]', '#place-order', '.place-order'];
    for (var s of selectors) {
        var btn = document.querySelector(s);
        if (btn) {
            btn.addEventListener('click', function(e){
                e.preventDefault();
                submitOrder();
            });
            console.log('submitOrder handler attached to', s);
            return;
        }
    }
    // If not found, listen for DOM changes and try again once
    document.addEventListener('DOMContentLoaded', function(){
        setTimeout(attachSubmitOrderHandler, 300);
    });
}

// Initialize
attachSubmitOrderHandler();

