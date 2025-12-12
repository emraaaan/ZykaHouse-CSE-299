(function(){
  const $ = s => document.querySelector(s);
  const API = window.API_BASE || 'http://localhost/php-api';

  // Elements
  const openBtn  = $('#open-menu');
  const closeBtn = $('#close-menu');
  const overlay  = $('#menu-overlay');
  const grid     = $('#m-grid');
  const chipsBox = $('#m-categories');
  const search   = $('#m-search');
  const sortSel  = $('#m-sort');
  const checkout = $('#m-checkout');

  // Cart
  const cart = JSON.parse(localStorage.getItem('cart')||'[]');
  const badgeHeader  = document.getElementById('cart-count');
  const badgeOverlay = document.getElementById('m-cart-count');

  function setCartCount(){
    const c = cart.reduce((s,i)=>s+i.qty,0);
    if (badgeHeader)  badgeHeader.textContent  = c;
    if (badgeOverlay) badgeOverlay.textContent = c;
  }
  function saveCart(){ localStorage.setItem('cart', JSON.stringify(cart)); setCartCount(); }

  // Favorites (localStorage + API sync)
  let favs = JSON.parse(localStorage.getItem('favs')||'[]'); // [{item_id, name, price, image_url}]
  function isFav(id){ return favs.some(f=>f.item_id===id); }
  function saveFavs(){
    localStorage.setItem('favs', JSON.stringify(favs));
    if (typeof window.refreshFavorites === 'function') window.refreshFavorites();
  }
  async function syncFavToAPI(itemId, isAdding){
    const uid = window.CURRENT_USER?.user_id || window.USER_ID;
    if (!uid) return; // Not logged in, skip API sync
    
    try{
      const url = `${API}/favourite.php`;
      if (isAdding){
        await fetch(url, {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ user_id: uid, menu_item_id: itemId })
        });
      } else {
        await fetch(url, {
          method: 'DELETE',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ user_id: uid, menu_item_id: itemId })
        });
      }
    }catch(e){
      console.warn('Could not sync favorite to server:', e);
      // Continue anyway - localStorage is primary
    }
  }
  async function toggleFav(item){
    const wasFav = isFav(item.item_id);
    if (wasFav){
      favs = favs.filter(f=>f.item_id!==item.item_id);
      await syncFavToAPI(item.item_id, false);
    }else{
      favs.push({ item_id:item.item_id, name:item.name, price:item.price, image_url:item.image_url });
      await syncFavToAPI(item.item_id, true);
    }
    saveFavs();
  }

  // State
  const state = { category:'All', q:'', sort:'latest' };

  // Open/Close overlay
  function openOverlay(){ overlay?.classList.add('show'); }
  function closeOverlay(){ overlay?.classList.remove('show'); }
  openBtn?.addEventListener('click', openOverlay);
  closeBtn?.addEventListener('click', closeOverlay);
  overlay?.addEventListener('click', e=>{ if(e.target===overlay) closeOverlay(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeOverlay(); });

  // Helpers
  async function j(u,o){ const r=await fetch(u,o); return r.json(); }
  const fmtBDT = n => `৳${parseInt(n)}`;
  function stars(r){
    const n = Math.max(0, Math.min(5, Number(r||0)));
    const full = Math.floor(n), half = (n-full)>=0.5 ? 1 : 0, empty = 5-full-half;
    return '★'.repeat(full) + (half?'☆':'') + '☆'.repeat(empty).slice(half?1:0);
  }

  // Load categories → chips
  async function loadCategories(){
    try{
      const d = await j(`${API}/menu/categories.php`);
      chipsBox.innerHTML = '';
      const all = document.createElement('button');
      all.className = 'chip active'; all.textContent = 'All'; all.dataset.category='All';
      chipsBox.appendChild(all);
      (d.categories||[]).forEach(c=>{
        const b = document.createElement('button');
        b.className='chip'; b.textContent=c.category; b.dataset.category=c.category;
        chipsBox.appendChild(b);
      });
    }catch{/* ignore */}
  }

  // Load menu items
  async function loadMenu(){
    const r = await j(`${API}/menu/list.php?q=${encodeURIComponent(state.q)}&category=${encodeURIComponent(state.category)}`);
    let items = (r.menu||[]).map(x=>({
      item_id:x.item_id, name:x.name, category:x.category||'Dish',
      price:parseInt(x.price), image_url:x.image_url,
      avg_rating: (x.avg_rating!=null) ? Number(x.avg_rating) : null
    }));

    // Sort
    const s = state.sort;
    if (s==='price-asc')   items.sort((a,b)=>a.price-b.price);
    if (s==='price-desc')  items.sort((a,b)=>b.price-a.price);
    if (s==='name-asc')    items.sort((a,b)=>String(a.name).localeCompare(String(b.name)));
    if (s==='rating-desc') items.sort((a,b)=>(b.avg_rating||0)-(a.avg_rating||0));

    render(items);
  }

  // Render grid with ❤ + Add to Cart
  function render(items){
    grid.innerHTML='';
    items.forEach(it=>{
      const card = document.createElement('div');
      card.className='m-card';
      card.innerHTML = `
        <div style="position:relative">
          <img src="${it.image_url || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836'}" alt="${it.name}">
          <button class="fav-btn ${isFav(it.item_id)?'fav-active':''}" data-id="${it.item_id}">
            <span class="heart">❤</span> <span class="fav-text">${isFav(it.item_id)?'Favorited':'Favorite'}</span>
          </button>
        </div>
        <div class="box">
          <span class="badge-cat">${it.category}</span>
          <div class="m-name">${it.name}</div>
          <div class="m-row">
            <div class="m-price">${fmtBDT(it.price)}</div>
            <div class="stars" title="${it.avg_rating!=null?it.avg_rating.toFixed(1):'No rating'}">
              ${it.avg_rating!=null ? stars(it.avg_rating) : 'No rating'}
            </div>
          </div>
          <button class="btn-green add-btn">Add to Cart</button>
        </div>`;

      // Favorite toggle
      const favBtn = card.querySelector('.fav-btn');
      favBtn.onclick = ()=>{
        toggleFav(it);
        favBtn.classList.toggle('fav-active', isFav(it.item_id));
        favBtn.querySelector('.fav-text').textContent = isFav(it.item_id)?'Favorited':'Favorite';
      };

      // Add to cart
      card.querySelector('.add-btn').onclick = ()=>{
        const f = cart.find(x=>x.item_id===it.item_id);
        if (f) f.qty++; else cart.push({ item_id: it.item_id, name: it.name, price: it.price, qty: 1 });
        saveCart();
      };

      grid.appendChild(card);
    });
  }

  // Events
  chipsBox?.addEventListener('click', e=>{
    const btn = e.target.closest('.chip'); if(!btn) return;
    chipsBox.querySelectorAll('.chip').forEach(c=>c.classList.remove('active'));
    btn.classList.add('active');
    state.category = btn.dataset.category || 'All';
    loadMenu();
  });
  search?.addEventListener('input', ()=>{ state.q = search.value.trim(); loadMenu(); });
  sortSel?.addEventListener('change', ()=>{ state.sort = sortSel.value; loadMenu(); });

  // Checkout
  checkout?.addEventListener('click', async ()=>{
    if (!cart.length){ alert('Your cart is empty'); return; }
    const payload = {
      user_id: window.CURRENT_USER?.user_id || 0,
      items: cart.map(c=>({ menu_item_id:c.item_id, qty:c.qty })),
      address: window.CURRENT_USER?.address || 'Dhaka',
      payment_method: 'COD'
    };
    const res = await fetch(`${API}/user/checkout.php`,{
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok){ alert(data.error || 'Order failed'); return; }
    cart.length = 0; saveCart();
    alert(`Order placed! ID: ${data.order_id} • Total: ${fmtBDT(data.total)}`);
    closeOverlay();
  });

  // Load favorites from API on init (if logged in)
  async function loadFavsFromAPI(){
    const uid = window.CURRENT_USER?.user_id || window.USER_ID;
    if (!uid) return; // Not logged in, use localStorage only
    
    try{
      const res = await fetch(`${API}/favourite.php?user_id=${uid}`);
      const data = await res.json();
      if (data.favorites && Array.isArray(data.favorites)){
        // Merge API favorites with localStorage
        const apiFavs = data.favorites.map(f => ({
          item_id: f.menu_item_id || f.item_id,
          name: f.name || '',
          price: f.price || 0,
          image_url: f.image_url || ''
        }));
        
        // Update localStorage with API data (API is source of truth when logged in)
        favs = apiFavs;
        saveFavs();
      }
    }catch(e){
      console.warn('Could not load favorites from API, using localStorage:', e);
    }
  }

  // Init
  (async function init(){
    setCartCount();
    await loadFavsFromAPI(); // Load from API first if logged in
    await loadCategories();
    await loadMenu();
    if (typeof window.refreshFavorites === 'function') window.refreshFavorites();
  })();
})();
