/* web-chef/chef.js — ZykaHouse (Chef Dashboard) */

(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const j = async (url, opts) => {
    const r = await fetch(url, opts);
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Request failed');
    return data;
  };

  /* ---------- Badge colors for order status ---------- */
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

  /* ---------- Load Orders ---------- */
  async function loadOrders() {
    const el = $('#order-list'); if (!el) return;
    el.innerHTML = '<div class="small">Loading…</div>';
    try {
      const d = await j(`${window.API_BASE}/chef/orders.php`);
      const orders = d.orders || [];
      if (!orders.length) {
        el.innerHTML = '<div class="small">No orders in queue.</div>';
        return;
      }
      
      // Separate active orders (not delivered/cancelled) from recent
      const active = orders.filter(o => 
        o.order_status !== 'Delivered' && o.order_status !== 'Cancelled'
      );
      const recent = orders.filter(o => 
        o.order_status === 'Delivered' || o.order_status === 'Cancelled'
      ).slice(0, 10);

      // Render active orders
      if (active.length) {
        el.innerHTML = active.map(o => {
          const mins = Math.max(0, Math.floor((Date.now() - new Date(o.placed_at).getTime()) / 60000));
          return `
            <div class="order-card">
              <div class="order-header">
                <div>
                  <strong>#${o.order_id}</strong> ${badge(o.order_status || 'Placed')}
                  ${o.customer_name ? `<div class="small">Customer: ${o.customer_name}</div>` : ''}
                </div>
                <div class="small">⏱ ${mins}m ago</div>
              </div>
              <div class="small" style="margin-bottom: 8px;">${o.items || ''}</div>
              <div class="small">Total: ৳${parseInt(o.total_amount || 0, 10)}</div>
              <div class="order-actions">
                ${o.order_status === 'Placed' ? `<button class="btn info" onclick="updateStatus(${o.order_id}, 'Confirmed')">Accept</button>` : ''}
                ${o.order_status === 'Confirmed' ? `<button class="btn warn" onclick="updateStatus(${o.order_id}, 'Preparing')">Start Prep</button>` : ''}
                ${o.order_status === 'Preparing' ? `<button class="btn ok" onclick="updateStatus(${o.order_id}, 'Delivered')">Mark Done</button>` : ''}
                ${o.order_status !== 'Cancelled' && o.order_status !== 'Delivered' ? `<button class="btn danger" onclick="updateStatus(${o.order_id}, 'Cancelled')">Cancel</button>` : ''}
              </div>
            </div>
          `;
        }).join('');
      } else {
        el.innerHTML = '<div class="small">No active orders. All caught up! 🎉</div>';
      }

      // Store recent for recent orders section
      window.recentOrders = recent;
      renderRecentOrders();
    } catch (e) {
      el.innerHTML = '<div class="small">Failed to load orders.</div>';
      console.error(e);
    }
  }

  /* ---------- Update Order Status ---------- */
  window.updateStatus = async function(orderId, status) {
    try {
      const r = await fetch(`${window.API_BASE}/chef/update_status.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: orderId, status })
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Update failed');
      
      // Reload orders
      await loadOrders();
    } catch (err) {
      alert(err.message || 'Failed to update status');
    }
  };

  /* ---------- Load Inventory ---------- */
  async function loadInventory() {
    const el = $('#inv-list'); if (!el) return;
    el.innerHTML = '<div class="small">Loading…</div>';
    try {
      const d = await j(`${window.API_BASE}/chef/inventory.php`);
      const items = d.inventory || [];
      if (!items.length) {
        el.innerHTML = '<div class="small">No inventory items.</div>';
        return;
      }
      
      // Show low stock items first
      const sorted = [...items].sort((a, b) => (b.low || 0) - (a.low || 0));
      el.innerHTML = sorted.map(item => {
        const isLow = item.low || item.stock <= (item.low_threshold || 5);
        return `
          <div class="inv-item ${isLow ? 'low' : ''}">
            <div>
              <strong>${item.ingredient || item.name}</strong>
              <div class="small">Stock: ${item.stock || 0}</div>
            </div>
            <div class="inv-controls">
              <button onclick="updateInventory(${item.item_id}, -1)">−</button>
              <span style="min-width: 40px; text-align: center;">${item.stock || 0}</span>
              <button onclick="updateInventory(${item.item_id}, 1)">+</button>
            </div>
          </div>
        `;
      }).join('');
    } catch (e) {
      el.innerHTML = '<div class="small">Failed to load inventory.</div>';
      console.error(e);
    }
  }

  /* ---------- Update Inventory ---------- */
  window.updateInventory = async function(itemId, delta) {
    try {
      const r = await fetch(`${window.API_BASE}/chef/inventory.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item_id: itemId, delta })
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Update failed');
      
      await loadInventory();
    } catch (err) {
      alert(err.message || 'Failed to update inventory');
    }
  };

  /* ---------- Load Stats ---------- */
  async function loadStats() {
    try {
      const d = await j(`${window.API_BASE}/chef/stats.php`);
      const kpi = d.kpis || {};
      const daily = d.daily || [];
      
      const todayEl = $('#kpi-today');
      if (todayEl) {
        todayEl.textContent = kpi.completed_today || 0;
      }

      // Show recent activity
      const activityEl = $('#recent-activity');
      if (activityEl && daily.length) {
        const recent = daily.slice(-3).reverse();
        activityEl.innerHTML = recent.map(d => {
          const date = new Date(d.d);
          return `<div class="small">${date.toLocaleDateString()}: ${d.orders} orders</div>`;
        }).join('');
      } else if (activityEl) {
        activityEl.innerHTML = '<div class="small">No recent activity</div>';
      }
    } catch (e) {
      console.error('Failed to load stats', e);
    }
  }

  /* ---------- Render Recent Orders ---------- */
  function renderRecentOrders() {
    const el = $('#recent-orders'); if (!el) return;
    const recent = window.recentOrders || [];
    if (!recent.length) {
      el.innerHTML = '<div class="small">No recent orders.</div>';
      return;
    }
    el.innerHTML = recent.map(o => {
      const date = new Date(o.placed_at);
      return `
        <div class="order">
          <div><strong>#${o.order_id}</strong> ${badge(o.order_status || 'Placed')}</div>
          <div class="small">${o.items || ''}</div>
          <div class="small">Customer: ${o.customer_name || 'N/A'}</div>
          <div class="small">${date.toLocaleString()}</div>
          <div class="small">Total: ৳${parseInt(o.total_amount || 0, 10)}</div>
        </div>
      `;
    }).join('');
  }

  /* ---------- Boot ---------- */
  loadOrders();
  loadInventory();
  loadStats();

  // Auto-refresh every 30 seconds
  setInterval(() => {
    loadOrders();
    loadStats();
  }, 30000);
})();
