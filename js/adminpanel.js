// adminpanel.js
// Put this at js/adminpanel.js

document.addEventListener('DOMContentLoaded', () => {
  // --- Basic DOM handles ---
  const tabs = document.querySelectorAll('.nav-btn');
  const contents = document.querySelectorAll('.tab-content');
  const logoutBtn = document.getElementById('logoutBtn');

  const inventoryListEl = document.getElementById('inventoryList');
  const auditListEl = document.getElementById('auditList');
  const salesListEl = document.getElementById('salesList');

  const totalSalesEl = document.getElementById('totalSales');
  const totalItemsEl = document.getElementById('totalItems');
  const totalUsersEl = document.getElementById('totalUsers');

  // Charts instances
  let salesChartInstance = null;
  let categoryChartInstance = null;
  let topItemsChartInstance = null;

  // --- Utility functions to read storage safely ---
  function getInventory(){ try { return JSON.parse(localStorage.getItem('pos_inventory_v1')) || []; } catch(e){ return []; } }
  function getHistory(){ try { return JSON.parse(localStorage.getItem('pos_history_v1')) || []; } catch(e){ return []; } }
  function getUsers(){ try { return JSON.parse(localStorage.getItem('pos_users_v1')) || []; } catch(e){ return []; } }
  function getAudits(){ try { return JSON.parse(localStorage.getItem('pos_audit_v1')) || []; } catch(e){ return []; } }

  // --- Tabs ---
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;
      contents.forEach(c => c.style.display = (c.id === target) ? 'block' : 'none');
    });
  });

  // --- Logout ---
  logoutBtn?.addEventListener('click', () => {
    localStorage.removeItem('pos_user');
    window.location.href = 'index.html';
  });

  // --- Render Functions ---
  function renderStats(){
    const inv = getInventory();
    const hist = getHistory();
    const users = getUsers();
    const totalSales = hist.reduce((s,h) => s + (h.subtotal || 0), 0);
    totalSalesEl.textContent = '₱' + totalSales.toFixed(2);
    totalItemsEl.textContent = inv.length;
    totalUsersEl.textContent = users.length || 1;
  }

  function renderInventory(){
    const inv = getInventory();
    inventoryListEl.innerHTML = '';
    if(!inv.length){ inventoryListEl.innerHTML = '<div class="empty">No items yet</div>'; return; }
    inv.forEach(it => {
      const div = document.createElement('div');
      div.className = 'inventory-card';
      div.innerHTML = `<div style="display:flex;align-items:center">
          ${it.image ? `<img src="${it.image}" style="width:48px;height:48px;object-fit:cover;border-radius:6px;margin-right:10px">` : ''}
          <div><strong>${escapeHtml(it.name)}</strong><div style="font-size:0.9rem;opacity:0.8">₱${(it.price||0).toFixed(2)} • ${escapeHtml(it.category||'')}</div></div>
        </div>`;
      inventoryListEl.appendChild(div);
    });
  }

  function renderAudits(){
    const logs = getAudits();
    auditListEl.innerHTML = '';
    if(!logs.length){ auditListEl.innerHTML = '<div class="empty">No activity yet</div>'; return; }
    logs.forEach(a => {
      const div = document.createElement('div');
      div.className = 'audit-card';
      div.innerHTML = `<div style="display:flex;gap:12px;align-items:center;flex:1">
          <div style="min-width:140px">${new Date(a.time).toLocaleString()}</div>
          <div style="min-width:140px">${escapeHtml(a.user||'')} (${escapeHtml(a.role||'')})</div>
          <div style="min-width:140px">${escapeHtml(a.action||'')}</div>
          <div class="truncate">${escapeHtml(JSON.stringify(a.details||''))}</div>
        </div>`;
      auditListEl.appendChild(div);
    });
  }

  function renderSales(){
    const hist = getHistory();
    salesListEl.innerHTML = '';
    if(!hist.length){ salesListEl.innerHTML = '<div class="empty">No sales yet</div>'; return; }
    hist.forEach(s => {
      const div = document.createElement('div');
      div.className = 'sales-card';
      const d = new Date(s.time);
      div.innerHTML = `<div>${d.toLocaleString()}</div><div>₱${(s.subtotal||0).toFixed(2)}</div>`;
      div.addEventListener('click', () => showSaleDetail(s));
      salesListEl.appendChild(div);
    });
  }

  // helper: show sale detail modal
  function showSaleDetail(s){
    const modal = document.createElement('div');
    modal.style.position = 'fixed';
    modal.style.inset = 0;
    modal.style.display = 'flex';
    modal.style.alignItems = 'center';
    modal.style.justifyContent = 'center';
    modal.style.background = 'rgba(0,0,0,0.6)';
    modal.style.zIndex = 9999;
    modal.innerHTML = `
      <div style="background:#fff;padding:18px;border-radius:10px;max-width:520px;min-width:260px">
        <h3 style="margin:0 0 8px 0">Sale details</h3>
        <div style="max-height:340px;overflow:auto;margin-bottom:12px">
          ${(s.items||[]).map(it => `<div style="display:flex;justify-content:space-between;padding:6px 0"><div>${escapeHtml(it.name)} x ${it.qty}</div><div>₱${(it.price*it.qty).toFixed(2)}</div></div>`).join('')}
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button id="closeSale" style="padding:8px 12px;border-radius:8px;border:none;background:#2A9D8F;color:#fff">Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#closeSale').addEventListener('click', ()=> document.body.removeChild(modal));
  }

  // --- Charts ---
  function renderSalesChart(){
    const hist = getHistory();
    // group by date (locale date string)
    const grouped = {};
    hist.forEach(s => {
      const date = new Date(s.time).toLocaleDateString();
      grouped[date] = (grouped[date] || 0) + (s.subtotal || 0);
    });
    const labels = Object.keys(grouped).sort((a,b)=>new Date(a)-new Date(b));
    const data = labels.map(l => grouped[l]);

    const ctx = document.getElementById('salesChart').getContext('2d');
    if(salesChartInstance) salesChartInstance.destroy();
    salesChartInstance = new Chart(ctx, {
      type: 'line',
      data: { labels, datasets: [{ label:'Sales ₱', data, borderColor:'#2A9D8F', backgroundColor:'rgba(42,157,143,0.18)', fill:true, tension:0.25 }] },
      options: { responsive:true, plugins:{ legend:{display:false} }, scales:{ y:{ beginAtZero:true } } }
    });
  }

  function renderCategoryChart(){
    const hist = getHistory();
    const categoryCount = {};
    hist.forEach(s => {
      (s.items||[]).forEach(it => {
        const cat = it.category || 'Uncategorized';
        categoryCount[cat] = (categoryCount[cat] || 0) + (it.qty || 0);
      });
    });
    const labels = Object.keys(categoryCount);
    const data = labels.map(l=>categoryCount[l]);
    const ctx = document.getElementById('categoryChart').getContext('2d');
    if(categoryChartInstance) categoryChartInstance.destroy();
    categoryChartInstance = new Chart(ctx, {
      type: 'pie',
      data: { labels, datasets: [{ data, backgroundColor: ['#2A9D8F','#21867A','#f4a261','#e76f51','#8d99ae','#ef476f'] }] },
      options: { responsive:true }
    });
  }

  function renderTopItemsChart(){
    const hist = getHistory();
    const itemCount = {};
    hist.forEach(s => {
      (s.items||[]).forEach(it => {
        const name = it.name || 'Unknown';
        itemCount[name] = (itemCount[name] || 0) + (it.qty || 0);
      });
    });
    const sorted = Object.entries(itemCount).sort((a,b)=>b[1]-a[1]).slice(0,10);
    const labels = sorted.map(x=>x[0]);
    const data = sorted.map(x=>x[1]);
    const ctx = document.getElementById('topItemsChart').getContext('2d');
    if(topItemsChartInstance) topItemsChartInstance.destroy();
    topItemsChartInstance = new Chart(ctx, {
      type: 'bar',
      data: { labels, datasets: [{ label:'Quantity Sold', data, backgroundColor:'#2A9D8F' }] },
      options: { indexAxis:'y', responsive:true, plugins:{ legend:{display:false} }, scales:{ x:{ beginAtZero:true } } }
    });
  }

  // --- Update dashboard all ---
  function updateDashboard(){
    renderStats();
    renderInventory();
    renderAudits();
    renderSales();
    renderSalesChart();
    renderCategoryChart();
    renderTopItemsChart();
  }

  // Expose for same-tab calls (safe)
  window.adminPanel = { updateDashboard };

  // --- Storage listener for cross-tab updates ---
  window.addEventListener('storage', (e) => {
    // react to signals from main.js
    if(!e.key) return;
    if(['pos_history_v1','pos_inventory_v1','pos_audit_v1','pos_users_v1','pos_last_update'].includes(e.key)){
      // light debounce
      try { updateDashboard(); } catch(err) { console.warn('adminpanel update failed', err); }
    }
  });

  // small helper to escape HTML in strings
  function escapeHtml(s){
    if(typeof s !== 'string') s = String(s || '');
    return s.replace(/[&<>"'`=\/]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','/':'&#x2F;','`':'&#x60;','=':'&#x3D;'}[c]); });
  }

  // initial render
  updateDashboard();

  // auto refresh periodically (keeps near real-time)
  setInterval(updateDashboard, 2000);
});
