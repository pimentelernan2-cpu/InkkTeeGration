/* InkTeeGration - studio control room */
(function () {
  'use strict';

  const user = WC.currentUser();
  const isAdmin = !!user && user.role === 'admin';
  const heroActions = document.getElementById('adminHeroActions');
  const statsEl = document.getElementById('adminStats');
  const shell = document.getElementById('adminShell');
  const tabsEl = document.getElementById('adminTabs');
  const panelEl = document.getElementById('adminPanel');
  const gateEl = document.getElementById('adminGate');
  const orderOverlay = document.getElementById('adminOrderOverlay');
  const orderBody = document.getElementById('adminOrderBody');
  const productOverlay = document.getElementById('adminProductOverlay');
  const productBody = document.getElementById('adminProductBody');
  const designOverlay = document.getElementById('adminDesignOverlay');
  const designBody = document.getElementById('adminDesignBody');

  const TABS = ['dashboard', 'orders', 'designs', 'production', 'inventory', 'catalog', 'payments', 'reports', 'notifications', 'settings'];
  const TAB_LABELS = {
    dashboard: 'Dashboard', orders: 'Orders', designs: 'Designs', production: 'Production',
    inventory: 'Inventory', catalog: 'Catalog', payments: 'Payments', reports: 'Reports',
    notifications: 'Notifications', settings: 'Settings'
  };
  const PAYMENT_LABELS = { paid: 'Paid', pending: 'Pending', refund_requested: 'Refund requested', refunded: 'Refunded' };
  const PAYMENT_OPTIONS = ['paid', 'pending', 'refund_requested', 'refunded'];
  const initialTab = (location.hash || '').replace('#', '');
  const state = { tab: TABS.indexOf(initialTab) >= 0 ? initialTab : 'dashboard', orderStatus: 'all', designStatus: 'all', productEditing: null, productImage: null, designViewing: null };

  function fmtDate(v, time) {
    const d = new Date(v);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + (time ? ' · ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '');
  }
  function fullDate(v) {
    return new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function paymentStatus(order) { return (order && order.paymentStatus) || 'paid'; }
  function paymentLabel(status) { return PAYMENT_LABELS[status] || status || 'Paid'; }
  function paymentBadge(status) {
    const cls = status === 'paid' ? 'badge--acid' : status === 'refunded' ? 'badge--ink' : 'badge--orange';
    return '<span class="badge ' + cls + '">' + paymentLabel(status) + '</span>';
  }
  function statusPill(status) {
    return '<span class="badge ' + (status === 'delivered' ? 'badge--acid' : status === 'received' ? 'badge--orange' : status === 'cancelled' ? 'badge--orange' : 'badge--ink') + '">' + (WC.STATUS_LABELS[status] || status) + '</span>';
  }
  function designBadge(status) {
    if (status === 'approved') return '<span class="badge badge--acid">Approved</span>';
    if (status === 'pending') return '<span class="badge badge--orange">Pending review</span>';
    return '<span class="badge">Draft</span>';
  }
  function lowThreshold() {
    const n = Number(WC.getSettings().lowStockThreshold);
    return isNaN(n) ? 10 : Math.max(0, n);
  }
  function lowStockItems() {
    const threshold = lowThreshold();
    const inv = WC.read(WC.KEYS.inventory, {});
    const rows = [];
    WC.getProducts().forEach(function (p) {
      p.colors.forEach(function (c) {
        const stock = inv[p.id + ':' + c] !== undefined ? inv[p.id + ':' + c] : 0;
        if (stock <= threshold) rows.push({ product: p, color: c, stock: stock, key: p.id + ':' + c });
      });
    });
    return rows.sort(function (a, b) { return a.stock - b.stock; });
  }
  function designsPending() { return WC.getDesigns().filter(function (d) { return d.status === 'pending'; }); }
  function customerUsers() { return WC.getUsers().filter(function (u) { return u.role !== 'admin'; }); }
  function productImage(p) { return p.image || WC.productThumb(p.id, p.colors[0]); }
  function allInventoryRows() {
    const inv = WC.read(WC.KEYS.inventory, {});
    const rows = [];
    WC.getProducts().forEach(function (p) {
      p.colors.forEach(function (c) {
        const key = p.id + ':' + c;
        rows.push({ product: p, color: c, key: key, stock: inv[key] !== undefined ? inv[key] : 0 });
      });
    });
    return rows;
  }
  function syncNoScroll() {
    if (document.querySelector('.overlay.open') || document.querySelector('.drawer.open')) document.body.classList.add('no-scroll');
    else document.body.classList.remove('no-scroll');
  }
  function openOverlay(el) { el.classList.add('open'); syncNoScroll(); }
  function closeOverlay(el) { el.classList.remove('open'); syncNoScroll(); }
  function logAction(action, detail) { WC.logActivity(action, detail); }

  /* ---------- access gate ---------- */
  function renderGate() {
    statsEl.style.display = 'none';
    shell.classList.add('hidden');
    gateEl.classList.remove('hidden');
    const adminExists = WC.hasAdmin();
    let html;

    if (!adminExists) {
      html = '<div class="admin-gate admin-gate--setup">' +
        '<span class="eyebrow" style="margin-bottom:18px">First run / Studio OS</span>' +
        '<h2>CREATE YOUR<br>ADMIN.</h2>' +
        '<p>There is no admin account yet. Create one now — it saves in this browser and you can change it later under Settings.</p>' +
        '<form class="auth-form" data-admin-setup>' +
          '<div class="field"><label>Your name</label><input class="input" name="name" placeholder="Studio owner" required autocomplete="name"></div>' +
          '<div class="field"><label>Admin email</label><input class="input" type="email" name="email" placeholder="you@studio.com" required autocomplete="email"></div>' +
          '<div class="field"><label>Password</label><input class="input" type="password" name="password" placeholder="At least 6 characters" required minlength="6" autocomplete="new-password"></div>' +
          '<button class="btn btn--accent btn--block" type="submit">Create admin account →</button>' +
          '<div class="hidden" data-admin-error style="font-family:var(--mono);font-size:10px;color:var(--orange-dark)"></div>' +
        '</form>' +
      '</div>';
    } else if (!user) {
      html = '<div class="admin-gate">' +
        '<span class="eyebrow" style="margin-bottom:18px">Restricted / Studio OS</span>' +
        '<h2>CONTROL ROOM<br>ACCESS.</h2>' +
        '<p>This area is for studio staff. Sign in with an admin account to continue.</p>' +
        '<button class="btn btn--accent" data-auth-open>Sign in</button>' +
      '</div>';
    } else {
      html = '<div class="admin-gate">' +
        '<span class="eyebrow" style="margin-bottom:18px">Restricted / Studio OS</span>' +
        '<h2>ADMIN<br>ONLY.</h2>' +
        '<p>You are signed in as ' + WC.escapeHTML(user.email) + ', but this area is limited to studio admins.</p>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
          '<button class="btn btn--accent" data-auth-open>Sign in as admin</button>' +
          '<a class="btn btn--ghost" href="account.html">Back to your account</a>' +
        '</div>' +
      '</div>';
    }

    gateEl.innerHTML = html;
    heroActions.innerHTML = user ? '<a href="account.html" class="btn btn--light btn--sm">My account</a>' : '<button class="btn btn--light btn--sm" data-auth-open>Sign in</button>';

    const setup = gateEl.querySelector('[data-admin-setup]');
    if (setup) setup.addEventListener('submit', function (e) {
      e.preventDefault();
      const result = WC.createFirstAdmin(setup.elements.name.value, setup.elements.email.value, setup.elements.password.value);
      if (!result.ok) {
        const err = gateEl.querySelector('[data-admin-error]');
        err.textContent = result.error;
        err.classList.remove('hidden');
        return;
      }
      WCUI.toast('Admin created', 'Welcome to the control room.');
      setTimeout(function () { location.reload(); }, 350);
    });
  }

  if (!isAdmin) {
    renderGate();
    document.addEventListener('wc:auth', function () { setTimeout(function () { location.reload(); }, 350); });
    return;
  }

  /* ---------- header / stats / tabs ---------- */
  heroActions.innerHTML =
    '<a href="index.html" target="_blank" rel="noopener" class="btn btn--ghost btn--sm">View store</a>' +
    '<a href="studio.html" target="_blank" rel="noopener" class="btn btn--light btn--sm">Design studio</a>' +
    '<button class="btn btn--light btn--sm" id="adminSignOut">Sign out</button>';
  document.getElementById('adminSignOut').addEventListener('click', function () {
    WC.signOut();
    location.reload();
  });

  function renderStats() {
    const orders = WC.getOrders();
    const pending = orders.filter(function (o) { return ['received', 'approved', 'production', 'printing'].indexOf(o.status) >= 0; }).length;
    const completed = orders.filter(function (o) { return o.status === 'delivered'; }).length;
    const sales = orders.filter(function (o) { return o.status !== 'cancelled' && paymentStatus(o) !== 'refunded'; }).reduce(function (n, o) { return n + o.total; }, 0);
    const low = lowStockItems().length;
    statsEl.innerHTML =
      '<div class="admin-stat"><span class="mono">Total orders</span><strong>' + orders.length + '</strong><small>All time in this browser</small><span class="trend">ORDERS</span></div>' +
      '<div class="admin-stat"><span class="mono">Pending orders</span><strong>' + pending + '</strong><small>Awaiting approval or production</small><span class="trend">' + (pending ? 'ACTION' : 'CLEAR') + '</span></div>' +
      '<div class="admin-stat"><span class="mono">Completed orders</span><strong>' + completed + '</strong><small>Delivered to customers</small><span class="trend">DONE</span></div>' +
      '<div class="admin-stat"><span class="mono">Total sales</span><strong>' + WC.money(sales) + '</strong><small>Excluding cancelled and refunded</small><span class="trend">PHP</span></div>' +
      '<div class="admin-stat"><span class="mono">Low stock alerts</span><strong>' + low + '</strong><small>At or below restock line</small><span class="trend">' + (low ? 'RESTOCK' : 'OK') + '</span></div>';
  }

  function setTab(tab, fromHash) {
    const next = TABS.indexOf(tab) >= 0 ? tab : 'dashboard';
    state.tab = next;
    if (!fromHash) {
      const target = '#' + next;
      if (location.hash !== target) {
        try { history.replaceState(null, '', target); } catch (e) { location.hash = next; }
      }
      window.dispatchEvent(new CustomEvent('wc:tabchange', { detail: { tab: next } }));
    }
    renderTabs();
    renderPanel();
  }

  function renderTabs() {
    const orders = WC.getOrders();
    const low = lowStockItems().length;
    const refunds = orders.filter(function (o) { return paymentStatus(o) === 'refund_requested'; }).length;
    const counts = { orders: orders.length, designs: designsPending().length, inventory: low, payments: refunds };
    tabsEl.innerHTML = '<div class="admin-tabs">' + TABS.map(function (t) {
      return '<button data-tab="' + t + '" class="' + (state.tab === t ? 'active' : '') + '">' + TAB_LABELS[t] +
        (counts[t] ? '<span class="tab-count">' + counts[t] + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    tabsEl.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setTab(btn.getAttribute('data-tab'));
      });
    });
  }

  /* ---------- dashboard ---------- */
  function dashboardHTML() {
    const orders = WC.getOrders().slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    const pending = designsPending();
    const low = lowStockItems();
    const productionCounts = {};
    WC.STATUS_FLOW.forEach(function (s) { productionCounts[s] = orders.filter(function (o) { return o.status === s; }).length; });

    const recent = orders.slice(0, 5).map(function (o) {
      return '<tr><td><strong class="mono" style="font-size:9.5px">' + o.id + '</strong><div class="mono" style="font-size:8px;color:var(--muted)">' + fmtDate(o.date) + '</div></td>' +
        '<td>' + WC.escapeHTML(o.name) + '<div class="mono" style="font-size:8px;color:var(--muted)">' + o.items.length + ' line(s)</div></td>' +
        '<td>' + WC.money(o.total) + '</td><td>' + statusPill(o.status) + '</td><td>' + paymentBadge(paymentStatus(o)) + '</td>' +
        '<td><button class="btn btn--sm btn--ghost" data-view-order="' + o.id + '">Open</button></td></tr>';
    }).join('') || '<tr><td colspan="6"><div class="empty-state" style="border:none"><h4>No orders yet</h4><p>New customer orders will appear here.</p></div></td></tr>';

    const approvalPreviews = pending.slice(0, 2).map(function (d) {
      const product = WC.getProduct(d.productId);
      return '<div style="display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid rgba(16,16,16,.14)">' +
        '<div class="thumb-cell" style="width:50px;height:58px"><img src="' + WC.designThumb(d) + '" alt=""></div>' +
        '<div style="flex:1"><strong style="font-size:12px">' + WC.escapeHTML(d.name) + '</strong><div class="mono" style="font-size:8px;color:var(--muted)">' + WC.escapeHTML(d.userEmail) + '<br>' + product.name + ' · ' + WC.getSides(d).length + ' sides</div></div>' +
        '<button class="btn btn--sm btn--accent" data-approve="' + d.id + '">Approve</button>' +
      '</div>';
    }).join('') || '<p class="panel-note">No designs waiting. The queue is clear.</p>';

    const lowList = low.slice(0, 5).map(function (row) {
      return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid rgba(16,16,16,.12)">' +
        '<div style="display:flex;align-items:center;gap:8px"><span style="width:11px;height:11px;border-radius:50%;border:1px solid var(--ink);background:' + WC.colorOf(row.color).hex + '"></span><span style="font-size:11px">' + row.product.name + ' / ' + WC.colorOf(row.color).name + '</span></div>' +
        '<span class="mono" style="color:var(--orange);font-size:9px">' + row.stock + ' left</span></div>';
    }).join('') || '<p class="panel-note">Every colorway is above the restock line.</p>';

    return '<div class="admin-note"><strong>STUDIO OS</strong><span>Changes save in this browser. Status updates notify the customer, approvals unblock production, and stock counts feed the low-stock alerts.</span></div>' +
      '<div class="admin-dash-grid">' +
        '<div class="panel-card">' +
          '<div class="panel-card-head"><div><h3>Recent orders</h3><span class="mono" style="color:var(--muted)">Newest first</span></div><button class="btn btn--sm btn--ghost" data-goto="orders">All orders →</button></div>' +
          '<div class="table-wrap" style="border:none"><table class="data-table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Payment</th><th></th></tr></thead><tbody>' + recent + '</tbody></table></div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:22px">' +
          '<div class="panel-card"><div class="panel-card-head"><div><h3>Approval queue</h3><span class="mono" style="color:var(--muted)">' + pending.length + ' waiting</span></div><button class="btn btn--sm btn--ghost" data-goto="designs">Review</button></div><div class="panel-card-body" style="padding-top:6px">' + approvalPreviews + '</div></div>' +
          '<div class="panel-card"><div class="panel-card-head"><div><h3>Low stock</h3><span class="mono" style="color:var(--muted)">≤ ' + lowThreshold() + ' units</span></div><button class="btn btn--sm btn--ghost" data-goto="inventory">Manage</button></div><div class="panel-card-body" style="padding-top:6px">' + lowList + '</div></div>' +
        '</div>' +
      '</div>' +
      '<div class="panel-card" style="margin-top:22px"><div class="panel-card-head"><div><h3>Production pipeline</h3><span class="mono" style="color:var(--muted)">All orders by stage</span></div><span class="badge badge--acid">' + orders.length + ' orders</span></div>' +
        '<div class="panel-card-body"><div class="pipeline-grid">' +
          WC.STATUS_FLOW.map(function (s) {
            return '<div class="pipeline-cell"><span class="mono">' + WC.STATUS_LABELS[s] + '</span><strong>' + productionCounts[s] + '</strong></div>';
          }).join('') +
        '</div></div></div>';
  }

  /* ---------- orders ---------- */
  function orderRow(o) {
    const statusOptions = WC.STATUS_FLOW.concat(['cancelled']).map(function (s) {
      return '<option value="' + s + '" ' + (o.status === s ? 'selected' : '') + '>' + (WC.STATUS_LABELS[s] || s) + '</option>';
    }).join('');
    return '<tr>' +
      '<td><strong class="mono" style="font-size:9.5px">' + o.id + '</strong><div class="mono" style="font-size:8px;color:var(--muted)">' + fmtDate(o.date) + '</div></td>' +
      '<td>' + WC.escapeHTML(o.name) + '<div class="mono" style="font-size:8px;color:var(--muted)">' + WC.escapeHTML(o.email) + '</div></td>' +
      '<td>' + WC.escapeHTML(o.items[0] ? o.items[0].name : '—') + '<div class="mono" style="font-size:8px;color:var(--muted)">' + o.items.reduce(function (n, i) { return n + i.qty; }, 0) + ' pcs · ' + o.items.length + ' line(s)</div></td>' +
      '<td><strong>' + WC.money(o.total) + '</strong><div class="mono" style="font-size:8px;color:var(--muted)">' + (o.payment ? WC.escapeHTML(WC.paymentSummary(o.payment, paymentStatus(o)).detail) : '') + '</div></td>' +
      '<td>' + paymentBadge(paymentStatus(o)) + '</td>' +
      '<td><select class="table-select" data-order-status="' + o.id + '">' + statusOptions + '</select></td>' +
      '<td><div class="row-actions"><button class="btn btn--sm btn--ghost" data-view-order="' + o.id + '">View</button><button class="btn btn--sm btn--ghost" data-receipt="' + o.id + '">Receipt</button>' +
        (o.status !== 'cancelled' && o.status !== 'delivered' ? '<button class="btn btn--sm btn--ghost" data-cancel-order="' + o.id + '">Cancel</button>' : '') +
      '</div></td>' +
    '</tr>';
  }

  function ordersHTML() {
    const all = WC.getOrders().slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    const filtered = state.orderStatus === 'all' ? all : all.filter(function (o) { return o.status === state.orderStatus; });
    const filters = ['all'].concat(WC.STATUS_FLOW, ['cancelled']).map(function (s) {
      return '<option value="' + s + '" ' + (state.orderStatus === s ? 'selected' : '') + '>' + (s === 'all' ? 'All statuses' : WC.STATUS_LABELS[s]) + '</option>';
    }).join('');
    return '<div class="admin-note"><strong>ORDER OPS</strong><span>Changing a status appends to the tracking timeline and sends the customer a notification. Receipts open in a print-ready window.</span></div>' +
      '<div class="panel-card"><div class="panel-card-head"><div><h3>Order management</h3><span class="mono" style="color:var(--muted)">' + filtered.length + ' of ' + all.length + ' orders</span></div>' +
      '<select class="select" data-order-filter style="width:auto;padding:7px 32px 7px 10px;font-size:9px;border-width:1.5px">' + filters + '</select></div>' +
      '<div class="table-wrap" style="border:none"><table class="data-table"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
      (filtered.length ? filtered.map(orderRow).join('') : '<tr><td colspan="7"><div class="empty-state" style="border:none"><h4>No orders here</h4><p>Try a different status filter.</p></div></td></tr>') +
      '</tbody></table></div></div>';
  }

  /* ---------- designs ---------- */
  function designsHTML() {
    const all = WC.getDesigns().slice().sort(function (a, b) { return new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt); });
    const filtered = state.designStatus === 'all' ? all : all.filter(function (d) { return d.status === state.designStatus; });
    const filters = ['all', 'pending', 'approved', 'draft'].map(function (s) {
      return '<option value="' + s + '" ' + (state.designStatus === s ? 'selected' : '') + '>' + (s === 'all' ? 'All designs' : s === 'pending' ? 'Pending review' : s === 'approved' ? 'Approved' : 'Drafts') + '</option>';
    }).join('');
    return '<div class="admin-note"><strong>DESIGN REVIEW</strong><span>Open any design to inspect every print side. Approve to release attached orders into production, or request changes to send it back to the customer.</span></div>' +
      '<div class="panel-card"><div class="panel-card-head"><div><h3>Design management</h3><span class="mono" style="color:var(--muted)">' + filtered.length + ' of ' + all.length + ' designs</span></div>' +
      '<select class="select" data-design-filter style="width:auto;padding:7px 32px 7px 10px;font-size:9px;border-width:1.5px">' + filters + '</select></div>' +
      '<div class="panel-card-body">' + (filtered.length ? '<div class="approval-queue">' + filtered.map(function (d) {
        const product = WC.getProduct(d.productId);
        const related = WC.getOrders().find(function (o) { return o.items.some(function (i) { return i.designId === d.id; }); });
        return '<article class="approval-card">' +
          '<div class="approval-preview"><img src="' + WC.designThumb(d) + '" alt="' + WC.escapeHTML(d.name) + '"></div>' +
          '<div class="approval-body">' +
            '<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><h4>' + WC.escapeHTML(d.name) + '</h4>' + designBadge(d.status) + '</div>' +
            '<span class="mono">' + WC.escapeHTML(d.userEmail) + (related ? '<br>Order ' + related.id + ' · ' + (WC.STATUS_LABELS[related.status] || related.status) : '<br>No order attached yet') + '</span>' +
            '<span class="mono">' + product.name + ' · ' + WC.colorOf(d.color).name + ' / ' + WC.escapeHTML(d.size) + '<br>' + WC.getSides(d).length + ' print side(s) · updated ' + fmtDate(d.updatedAt || d.createdAt) + '</span>' +
            '<div class="approval-actions">' +
              '<button class="btn btn--sm btn--ghost" data-view-design="' + d.id + '">View</button>' +
              (d.status === 'pending' ? '<button class="btn btn--sm btn--accent" data-approve="' + d.id + '">Approve</button><button class="btn btn--sm btn--ghost" data-reject="' + d.id + '">Changes</button>' : '') +
            '</div>' +
          '</div>' +
        '</article>';
      }).join('') + '</div>' : '<div class="empty-state"><div class="glyph">✓</div><h4>No designs in this view</h4><p>Try another filter, or new submissions will land here automatically.</p></div>') + '</div></div>';
  }

  function designArtworkList(d) {
    const views = WC.getProduct(d.productId).views;
    return views.map(function (v) {
      const items = (d.views && d.views[v]) || [];
      if (!items.length) return '<div class="design-side-row"><strong>' + WC.VIEW_LABELS[v] + '</strong><span class="mono">No artwork</span></div>';
      return '<div class="design-side-row"><strong>' + WC.VIEW_LABELS[v] + '</strong><div>' + items.map(function (item) {
        if (item.type === 'text') return '<span class="mono">Text: “' + WC.escapeHTML(item.text) + '” · ' + item.size + 'px</span>';
        return '<span class="mono">Uploaded image' + (item.width ? ' · ' + item.width + 'px wide' : '') + '</span>';
      }).join('<br>') + '</div></div>';
    }).join('');
  }

  function openDesign(id) {
    const d = WC.getDesign(id);
    if (!d) return;
    state.designViewing = id;
    const product = WC.getProduct(d.productId);
    const related = WC.getOrders().find(function (o) { return o.items.some(function (i) { return i.designId === d.id; }); });
    document.getElementById('adminDesignSub').textContent = d.name + ' · ' + d.userEmail;
    const sidePreviews = product.views.map(function (v) {
      return '<div class="design-side-preview"><img src="' + WC.designFace(d, v) + '" alt="' + WC.escapeHTML(d.name) + ' ' + WC.VIEW_LABELS[v] + '"><span class="mono">' + WC.VIEW_LABELS[v] + '</span></div>';
    }).join('');

    const orderBlock = related ? '<div class="panel-card" style="margin-top:18px"><div class="panel-card-head"><div><h3>Attached order</h3><span class="mono" style="color:var(--muted)">' + related.id + ' · ' + fmtDate(related.date) + '</span></div>' +
      '<button class="btn btn--sm btn--ghost" data-view-order="' + related.id + '">Open order</button></div><div class="panel-card-body">' +
        '<div class="form-grid"><div class="field"><label>Order status</label><select class="select" data-order-status="' + related.id + '">' +
          WC.STATUS_FLOW.concat(['cancelled']).map(function (s) { return '<option value="' + s + '" ' + (related.status === s ? 'selected' : '') + '>' + (WC.STATUS_LABELS[s] || s) + '</option>'; }).join('') +
        '</select></div><div class="field"><label>Payment</label><select class="select" data-payment-status="' + related.id + '">' +
          PAYMENT_OPTIONS.map(function (s) { return '<option value="' + s + '" ' + (paymentStatus(related) === s ? 'selected' : '') + '>' + paymentLabel(s) + '</option>'; }).join('') +
        '</select></div><div class="field"><label>Total</label><div class="input" style="display:flex;align-items:center">' + WC.money(related.total) + '</div></div></div>' +
        '<div class="row-actions" style="margin-top:12px"><button class="btn btn--sm btn--ghost" data-receipt="' + related.id + '">Receipt</button>' +
          (related.status === 'received' ? '<button class="btn btn--sm btn--accent" data-prod-status="approved" data-order-id="' + related.id + '">Confirm order</button>' : '') +
          (related.status !== 'cancelled' && related.status !== 'delivered' ? '<button class="btn btn--sm btn--ghost" data-cancel-order="' + related.id + '">Cancel order</button>' : '') +
        '</div>' +
      '</div></div>' : '';

    designBody.innerHTML =
      '<div class="design-detail-grid">' +
        '<div><div class="design-side-grid">' + sidePreviews + '</div></div>' +
        '<div>' +
          '<div class="design-meta-block"><span class="mono">Customer</span><strong>' + WC.escapeHTML(d.userEmail) + '</strong></div>' +
          '<div class="design-meta-block"><span class="mono">Garment</span><strong>' + product.name + ' · ' + WC.colorOf(d.color).name + ' / ' + WC.escapeHTML(d.size) + '</strong></div>' +
          '<div class="design-meta-block"><span class="mono">Status</span><strong>' + designBadge(d.status) + '</strong></div>' +
          '<div class="design-meta-block"><span class="mono">Artwork details</span>' + designArtworkList(d) + '</div>' +
          '<div class="row-actions" style="margin-top:16px">' +
            '<a class="btn btn--sm btn--ghost" href="studio.html?design=' + d.id + '">Open in studio</a>' +
            (d.status === 'pending' ? '<button class="btn btn--sm btn--accent" data-approve="' + d.id + '">Approve</button><button class="btn btn--sm btn--ghost" data-reject="' + d.id + '">Request changes</button>' : '') +
          '</div>' +
        '</div>' +
      '</div>' + orderBlock;
    openOverlay(designOverlay);
  }

  /* ---------- production ---------- */
  function productionHTML() {
    const orders = WC.getOrders().slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    const active = orders.filter(function (o) { return ['received', 'approved', 'production', 'printing', 'shipped'].indexOf(o.status) >= 0; });
    const approved = WC.getDesigns().filter(function (d) { return d.status === 'approved'; });
    return '<div class="admin-note"><strong>PRODUCTION</strong><span>Approved designs feed the print queue. Move orders through the press, mark them ready for pickup or shipping, then update the final delivery stage.</span></div>' +
      '<div class="panel-card"><div class="panel-card-head"><div><h3>Print queue</h3><span class="mono" style="color:var(--muted)">' + active.length + ' active orders</span></div><span class="badge badge--acid">' + approved.length + ' approved designs</span></div>' +
      '<div class="table-wrap" style="border:none"><table class="data-table"><thead><tr><th>Order</th><th>Customer</th><th>Stage</th><th>Fulfillment</th><th>Ready</th><th>Actions</th></tr></thead><tbody>' +
      (active.length ? active.map(function (o) {
        return '<tr><td><strong class="mono" style="font-size:9.5px">' + o.id + '</strong><div class="mono" style="font-size:8px;color:var(--muted)">' + fmtDate(o.date) + '</div></td>' +
          '<td>' + WC.escapeHTML(o.name) + '<div class="mono" style="font-size:8px;color:var(--muted)">' + o.items.reduce(function (n, i) { return n + i.qty; }, 0) + ' pcs</div></td>' +
          '<td>' + statusPill(o.status) + '</td>' +
          '<td><span class="mono" style="font-size:9px">' + (o.fulfillment === 'pickup' ? 'Pickup' : 'Shipping') + '</span></td>' +
          '<td>' + (o.readyAt ? '<span class="badge badge--acid">Ready</span><div class="mono" style="font-size:8px;color:var(--muted)">' + fmtDate(o.readyAt) + '</div>' : '<span class="mono" style="font-size:8px;color:var(--muted)">Not yet</span>') + '</td>' +
          '<td><div class="row-actions">' + productionActions(o) + '</div></td></tr>';
      }).join('') : '<tr><td colspan="6"><div class="empty-state" style="border:none"><h4>Nothing in production</h4><p>New paid orders will appear here.</p></div></td></tr>') +
      '</tbody></table></div></div>' +
      '<div class="panel-card" style="margin-top:22px"><div class="panel-card-head"><div><h3>Approved designs</h3><span class="mono" style="color:var(--muted)">Ready for press</span></div><button class="btn btn--sm btn--ghost" data-goto="designs">All designs</button></div>' +
      '<div class="panel-card-body" style="padding-top:6px">' + (approved.length ? approved.slice(0, 6).map(function (d) {
        return '<div style="display:flex;align-items:center;gap:12px;padding:9px 0;border-bottom:1px solid rgba(16,16,16,.12)"><div class="thumb-cell" style="width:42px;height:48px"><img src="' + WC.designThumb(d) + '" alt=""></div>' +
          '<div style="flex:1"><strong style="font-size:12px">' + WC.escapeHTML(d.name) + '</strong><div class="mono" style="font-size:8px;color:var(--muted)">' + WC.escapeHTML(d.userEmail) + ' · ' + WC.getSides(d).length + ' sides</div></div>' +
          '<button class="btn btn--sm btn--ghost" data-view-design="' + d.id + '">View</button></div>';
      }).join('') : '<p class="panel-note">No approved designs waiting.</p>') + '</div></div>';
  }

  function productionActions(o) {
    if (o.status === 'received') return '<button class="btn btn--sm btn--accent" data-prod-status="approved" data-order-id="' + o.id + '">Approve</button>';
    if (o.status === 'approved') return '<button class="btn btn--sm btn--accent" data-prod-status="production" data-order-id="' + o.id + '">Start production</button>';
    if (o.status === 'production') return '<button class="btn btn--sm btn--accent" data-prod-status="printing" data-order-id="' + o.id + '">Send to print</button>';
    if (o.status === 'printing') return '<button class="btn btn--sm btn--accent" data-ready="pickup" data-order-id="' + o.id + '">Ready pickup</button><button class="btn btn--sm btn--ghost" data-ready="shipping" data-order-id="' + o.id + '">Ready shipping</button><button class="btn btn--sm btn--ghost" data-prod-status="shipped" data-order-id="' + o.id + '">Ship</button>';
    if (o.status === 'shipped') return '<button class="btn btn--sm btn--accent" data-prod-status="delivered" data-order-id="' + o.id + '">Delivered</button>';
    return '';
  }


  /* ---------- colorways ---------- */
  function colorChipHTML(key, checked) {
    const c = WC.COLORS[key];
    return '<label class="color-check"><input type="checkbox" name="pcolors" value="' + key + '" ' + (checked ? 'checked' : '') + '><span class="color-dot" style="background:' + c.hex + '"></span>' + WC.escapeHTML(c.name) +
      (c.custom ? '<button type="button" class="color-remove" data-remove-colorway="' + key + '" title="Delete this custom colorway" aria-label="Delete ' + WC.escapeHTML(c.name) + '">✕</button>' : '') + '</label>';
  }
  function colorwayAdderHTML(withProduct) {
    return '<div class="colorway-adder" data-colorway-adder>' +
      '<div class="colorway-adder-head"><strong>Add colorway</strong><span class="mono">Create a new garment color</span></div>' +
      '<div class="colorway-adder-row">' +
        '<div class="field"><label>Colorway name</label><input class="input" type="text" data-cw-name maxlength="24" placeholder="Sunset Orange"></div>' +
        '<div class="field"><label>Color</label><div class="colorway-pick"><input type="color" data-cw-picker value="#ff7a1c" aria-label="Pick a color"><input class="input" type="text" data-cw-hex value="#ff7a1c" maxlength="7" placeholder="#ff7a1c" aria-label="Hex code"></div></div>' +
        (withProduct ? '<div class="field"><label>Starting units</label><input class="input" type="number" data-cw-units min="0" max="999" value="28"></div>' : '') +
        '<button class="btn btn--accent" type="button" data-cw-add>Add colorway →</button>' +
      '</div>' +
    '</div>';
  }
  function bindColorwayPicker(root) {
    const picker = root.querySelector('[data-cw-picker]');
    const hex = root.querySelector('[data-cw-hex]');
    if (!picker || !hex) return;
    picker.addEventListener('input', function () { hex.value = picker.value; });
    hex.addEventListener('input', function () {
      const v = WC.normalizeHex(hex.value);
      if (v) picker.value = v;
    });
  }

  /* ---------- inventory ---------- */
  function inventoryHTML() {
    const rows = allInventoryRows();
    const threshold = lowThreshold();
    const low = rows.filter(function (r) { return r.stock <= threshold; }).length;
    const units = rows.reduce(function (n, r) { return n + r.stock; }, 0);
    return '<div class="admin-note"><strong>STOCK</strong><span>Stock is tracked by garment colorway. Sizes shown are the available size run for each blank. Low-stock alerts use the threshold in Settings.</span></div>' +
      '<div class="admin-dash-grid" style="margin-bottom:22px">' +
        '<div class="panel-card"><div class="panel-card-head"><div><h3>Adjust stock</h3><span class="mono" style="color:var(--muted)">Set an exact count</span></div></div><div class="panel-card-body">' +
          '<form class="catalog-form" data-stock-form style="grid-template-columns:1.5fr .6fr auto">' +
            '<div class="field"><label>Garment / color</label><select class="select" name="stockkey">' + rows.map(function (r) {
              return '<option value="' + r.key + '">' + r.product.name + ' / ' + WC.colorOf(r.color).name + ' — ' + r.stock + ' in stock</option>';
            }).join('') + '</select></div>' +
            '<div class="field"><label>Units</label><input class="input" type="number" name="stockqty" min="0" max="999" value="25" required></div>' +
            '<button class="btn btn--accent" type="submit">Set stock →</button>' +
          '</form>' +
          '<button class="btn btn--sm btn--ghost" data-restock-low style="margin-top:12px">Restock all low items to ' + (threshold + 10) + '</button>' +
        '</div></div>' +
        '<div class="panel-card"><div class="panel-card-head"><div><h3>Stock health</h3><span class="mono" style="color:var(--muted)">Live totals</span></div><span class="badge ' + (low ? 'badge--orange' : 'badge--acid') + '">' + (low ? low + ' low' : 'Healthy') + '</span></div><div class="panel-card-body">' +
          '<div class="admin-mini-grid"><div><span class="mono">Total units</span><strong>' + units + '</strong></div><div><span class="mono">Colorways</span><strong>' + rows.length + '</strong></div><div><span class="mono">Restock line</span><strong>' + threshold + '</strong></div></div>' +
        '</div></div>' +
      '</div>' +
      '<div class="panel-card" style="margin-bottom:22px"><div class="panel-card-head"><div><h3>New colorway</h3><span class="mono" style="color:var(--muted)">Add a color to an existing blank</span></div></div><div class="panel-card-body">' +
        '<div class="field" style="margin-bottom:12px"><label>Garment</label><select class="select" data-cw-product>' + WC.getProducts().map(function (p) { return '<option value="' + p.id + '">' + WC.escapeHTML(p.name) + '</option>'; }).join('') + '</select></div>' +
        colorwayAdderHTML(true) +
      '</div></div>' +
      '<div class="panel-card"><div class="panel-card-head"><div><h3>Blank inventory</h3><span class="mono" style="color:var(--muted)">' + rows.length + ' colorways · ' + low + ' low</span></div><span class="badge ' + (low ? 'badge--orange' : 'badge--acid') + '">' + (low ? low + ' restock needed' : 'Stock healthy') + '</span></div>' +
      '<div class="panel-card-body">' + rows.map(function (r) {
        const pct = Math.max(3, Math.min(100, r.stock / Math.max(60, threshold + 20) * 100));
        return '<div class="inventory-row">' +
          '<div class="inventory-name"><span class="dot" style="background:' + WC.colorOf(r.color).hex + '"></span><div>' + r.product.name + '<small>' + WC.colorOf(r.color).name + ' · ' + r.product.category + '<br>Sizes: ' + r.product.sizes.join(' / ') + '</small></div></div>' +
          '<div style="display:flex;align-items:center;gap:10px"><div class="stock-bar ' + (r.stock <= threshold ? 'low' : '') + '"><span style="width:' + pct + '%"></span></div><span class="stock-val">' + r.stock + ' units</span></div>' +
          '<div class="stock-controls"><button data-stock="' + r.key + '" data-delta="-1" title="Remove one">−</button><button data-stock="' + r.key + '" data-delta="1" title="Add one">+</button><button data-stock="' + r.key + '" data-delta="10" title="Restock ten" style="width:auto;padding:0 6px;font-size:9px">+10</button></div>' +
        '</div>';
      }).join('') + '</div></div>';
  }

  /* ---------- catalog ---------- */
  function catalogHTML() {
    const products = WC.getProducts();
    return '<div class="admin-note"><strong>CATALOG</strong><span>Add blanks, edit prices and variants, upload product images, hide items from the storefront, or delete them. Changes appear in the shop and studio immediately.</span></div>' +
      '<div class="panel-card"><div class="panel-card-head"><div><h3>Clothing catalog</h3><span class="mono" style="color:var(--muted)">' + products.length + ' products</span></div>' +
      '<button class="btn btn--sm btn--accent" data-add-product>Add product →</button></div>' +
      '<div class="catalog-list" style="margin-top:0;padding:0 16px">' + products.map(function (p) {
        return '<div class="catalog-row">' +
          '<div class="thumb-cell"><img src="' + productImage(p) + '" alt=""></div>' +
          '<div><strong>' + WC.escapeHTML(p.name) + '</strong><div class="mono" style="font-size:8px;color:var(--muted)">' + p.id + '</div></div>' +
          '<span class="mono" style="font-size:9px">' + WC.escapeHTML(p.category) + '</span>' +
          '<span class="mono" style="font-size:9px">' + p.colors.length + ' colors · ' + p.sizes.length + ' sizes</span>' +
          '<span class="mono" style="font-size:9px">' + WC.money(p.price) + '</span>' +
          '<span class="badge ' + (p.active !== false ? 'badge--acid' : '') + '">' + (p.active !== false ? 'Live' : 'Hidden') + '</span>' +
          '<div class="row-actions"><button class="btn btn--sm btn--ghost" data-edit-product="' + p.id + '">Edit</button><button class="btn btn--sm btn--ghost" data-toggle-product="' + p.id + '">' + (p.active !== false ? 'Hide' : 'Show') + '</button><button class="btn btn--sm btn--ghost" data-delete-product="' + p.id + '">Delete</button></div>' +
        '</div>';
      }).join('') + '</div></div>';
  }

  function openProduct(id) {
    const editing = !!id;
    const p = editing ? WC.getProducts().find(function (x) { return x.id === id; }) : null;
    if (editing && !p) return;
    state.productEditing = editing ? id : null;
    state.productImage = editing ? (p.image || null) : null;
    const type = p ? p.type : 'tee';
    const colors = p ? p.colors : [WC.getProduct('tee').colors[0]];
    const sizes = p ? p.sizes : WC.getProduct('tee').sizes.slice();
    document.getElementById('adminProductSub').textContent = editing ? p.id : 'New blank';
    productBody.innerHTML =
      '<form data-product-form>' +
        '<div class="form-grid">' +
          '<div class="field"><label>Product name</label><input class="input" name="pname" value="' + (p ? WC.escapeHTML(p.name) : '') + '" placeholder="Circuit Crew" required></div>' +
          '<div class="field"><label>Category</label><select class="select" name="pcat">' + ['Tees', 'Hoodies', 'Headwear', 'Bags'].map(function (c) {
            return '<option ' + (p && p.category === c ? 'selected' : '') + '>' + c + '</option>';
          }).join('') + '</select></div>' +
          '<div class="field"><label>Garment type</label><select class="select" name="ptype">' + [['tee', 'Tee'], ['hoodie', 'Hoodie'], ['cap', 'Cap'], ['tote', 'Tote'], ['long', 'Long sleeve']].map(function (t) {
            return '<option value="' + t[0] + '" ' + (type === t[0] ? 'selected' : '') + '>' + t[1] + '</option>';
          }).join('') + '</select></div>' +
          '<div class="field"><label>Price (₱)</label><input class="input" name="pprice" type="number" min="1" step="1" value="' + (p ? p.price : 690) + '" required></div>' +
          '<div class="field"><label>Tag</label><input class="input" name="ptag" value="' + (p ? WC.escapeHTML(p.tag || '') : 'New') + '" placeholder="New drop"></div>' +
          '<div class="field"><label>Active</label><select class="select" name="pactive"><option value="1" ' + (!p || p.active !== false ? 'selected' : '') + '>Live in shop</option><option value="0" ' + (p && p.active === false ? 'selected' : '') + '>Hidden</option></select></div>' +
        '</div>' +
        '<div class="field"><label>Description</label><textarea class="textarea" name="pdesc" rows="2">' + (p ? WC.escapeHTML(p.desc) : '') + '</textarea></div>' +
        '<div class="form-grid">' +
          '<div class="field"><label>Sizes (comma separated)</label><input class="input" name="psizes" value="' + WC.escapeHTML(sizes.join(', ')) + '" placeholder="S, M, L, XL"></div>' +
          '<div class="field"><label>Product image</label><input class="input" type="file" accept="image/*" data-product-image><div class="mono" style="font-size:8px;color:var(--muted);margin-top:4px">Optional. Leave empty to use the generated garment mockup.</div></div>' +
        '</div>' +
        '<div class="field"><label>Available colors</label><div class="color-picker" data-color-picker>' + Object.keys(WC.COLORS).map(function (key) {
          return colorChipHTML(key, colors.indexOf(key) >= 0);
        }).join('') + '</div></div>' +
        colorwayAdderHTML(false) +
        '<div class="product-image-preview"><div class="thumb-cell" style="width:80px;height:96px"><img data-product-image-preview src="' + (state.productImage || WC.productThumb(type, colors[0])) + '" alt=""></div><div><span class="mono" style="color:var(--muted)">' + (state.productImage ? 'Uploaded image' : 'Generated mockup') + '</span><br><button type="button" class="btn btn--sm btn--ghost" data-remove-image style="margin-top:8px">' + (state.productImage ? 'Remove image' : 'Use generated mockup') + '</button></div></div>' +
        '<div class="row-actions" style="margin-top:18px"><button class="btn btn--accent" type="submit">' + (editing ? 'Save changes →' : 'Add product →') + '</button><button class="btn btn--ghost" type="button" data-product-cancel>Cancel</button></div>' +
      '</form>';
    bindColorwayPicker(productBody);
    openOverlay(productOverlay);
  }

  function readProductImage(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        const max = 700;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        state.productImage = canvas.toDataURL('image/jpeg', 0.82);
        const preview = productBody.querySelector('[data-product-image-preview]');
        if (preview) preview.src = state.productImage;
        const label = productBody.querySelector('.product-image-preview .mono');
        if (label) label.textContent = 'Uploaded image';
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* ---------- payments ---------- */
  function paymentsHTML() {
    const orders = WC.getOrders().slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    const paid = orders.filter(function (o) { return paymentStatus(o) === 'paid'; });
    const pending = orders.filter(function (o) { return paymentStatus(o) === 'pending'; });
    const refunds = orders.filter(function (o) { return paymentStatus(o) === 'refund_requested'; });
    const refunded = orders.filter(function (o) { return paymentStatus(o) === 'refunded'; });
    const sum = function (list) { return list.reduce(function (n, o) { return n + o.total; }, 0); };
    return '<div class="admin-note"><strong>PAYMENTS</strong><span>Verify payments, review refund requests, and update transaction status. Refund actions notify the customer and are recorded in the activity log.</span></div>' +
      '<div class="admin-mini-grid admin-mini-grid--4">' +
        '<div class="panel-card mini-stat"><span class="mono">Collected</span><strong>' + WC.money(sum(paid)) + '</strong><small>' + paid.length + ' paid orders</small></div>' +
        '<div class="panel-card mini-stat"><span class="mono">Pending</span><strong>' + WC.money(sum(pending)) + '</strong><small>' + pending.length + ' awaiting payment</small></div>' +
        '<div class="panel-card mini-stat"><span class="mono">Refund requests</span><strong>' + refunds.length + '</strong><small>' + WC.money(sum(refunds)) + ' requested</small></div>' +
        '<div class="panel-card mini-stat"><span class="mono">Refunded</span><strong>' + WC.money(sum(refunded)) + '</strong><small>' + refunded.length + ' completed</small></div>' +
      '</div>' +
      (refunds.length ? '<div class="panel-card" style="margin-bottom:22px"><div class="panel-card-head"><div><h3>Refund requests</h3><span class="mono" style="color:var(--muted)">Needs a decision</span></div></div><div class="panel-card-body">' + refunds.map(function (o) {
        return '<div class="refund-row"><div><strong>' + o.id + '</strong><div class="mono" style="font-size:8px;color:var(--muted)">' + WC.escapeHTML(o.name) + ' · ' + WC.money(o.total) + '</div></div><div class="row-actions"><button class="btn btn--sm btn--accent" data-payment-set="refunded" data-order-id="' + o.id + '">Approve refund</button><button class="btn btn--sm btn--ghost" data-payment-set="paid" data-order-id="' + o.id + '">Decline</button></div></div>';
      }).join('') + '</div></div>' : '') +
      '<div class="panel-card"><div class="panel-card-head"><div><h3>Transactions</h3><span class="mono" style="color:var(--muted)">' + orders.length + ' orders</span></div></div>' +
      '<div class="table-wrap" style="border:none"><table class="data-table"><thead><tr><th>Order</th><th>Customer</th><th>Method</th><th>Reference</th><th>Amount (PHP)</th><th>Status</th><th>Update</th></tr></thead><tbody>' +
      (orders.length ? orders.map(function (o) {
        return '<tr><td><strong class="mono" style="font-size:9.5px">' + o.id + '</strong><div class="mono" style="font-size:8px;color:var(--muted)">' + fmtDate(o.date) + '</div></td>' +
          '<td>' + WC.escapeHTML(o.name) + '<div class="mono" style="font-size:8px;color:var(--muted)">' + WC.escapeHTML(o.email) + '</div></td>' +
          '<td><span class="mono" style="font-size:9px">' + WC.escapeHTML(WC.paymentSummary(o.payment, paymentStatus(o)).detail) + '</span></td>' +
          '<td><span class="mono" style="font-size:8px">' + (o.payment && o.payment.reference ? WC.escapeHTML(o.payment.reference) : 'TXN-' + o.id.replace(/\W/g, '')) + '</span></td>' +
          '<td><strong>' + WC.money(o.total) + '</strong></td>' +
          '<td>' + paymentBadge(paymentStatus(o)) + '</td>' +
          '<td><select class="table-select" data-payment-status="' + o.id + '">' + PAYMENT_OPTIONS.map(function (s) { return '<option value="' + s + '" ' + (paymentStatus(o) === s ? 'selected' : '') + '>' + paymentLabel(s) + '</option>'; }).join('') + '</select></td></tr>';
      }).join('') : '<tr><td colspan="7"><div class="empty-state" style="border:none"><h4>No transactions</h4><p>Orders will appear here after checkout.</p></div></td></tr>') +
      '</tbody></table></div></div>';
  }

  /* ---------- reports ---------- */
  function reportsHTML() {
    const orders = WC.getOrders();
    const inventory = allInventoryRows();
    const sales = orders.filter(function (o) { return o.status !== 'cancelled' && paymentStatus(o) !== 'refunded'; }).reduce(function (n, o) { return n + o.total; }, 0);
    const units = inventory.reduce(function (n, r) { return n + r.stock; }, 0);
    return '<div class="admin-note"><strong>REPORTS</strong><span>Download CSV reports for sales, orders, inventory, and payments. Receipts can be opened or downloaded as print-ready HTML.</span></div>' +
      '<div class="admin-mini-grid admin-mini-grid--4">' +
        '<div class="panel-card mini-stat"><span class="mono">Sales</span><strong>' + WC.money(sales) + '</strong><small>' + orders.length + ' orders</small><button class="btn btn--sm btn--ghost" data-report="sales">Download CSV</button></div>' +
        '<div class="panel-card mini-stat"><span class="mono">Orders</span><strong>' + orders.length + '</strong><small>' + orders.filter(function (o) { return o.status === 'delivered'; }).length + ' delivered</small><button class="btn btn--sm btn--ghost" data-report="orders">Download CSV</button></div>' +
        '<div class="panel-card mini-stat"><span class="mono">Inventory</span><strong>' + units + '</strong><small>' + inventory.length + ' colorways</small><button class="btn btn--sm btn--ghost" data-report="inventory">Download CSV</button></div>' +
        '<div class="panel-card mini-stat"><span class="mono">Payments</span><strong>' + orders.filter(function (o) { return paymentStatus(o) === 'refund_requested'; }).length + '</strong><small>refund requests</small><button class="btn btn--sm btn--ghost" data-report="payments">Download CSV</button></div>' +
      '</div>' +
      '<div class="panel-card" style="margin-top:22px"><div class="panel-card-head"><div><h3>Receipts</h3><span class="mono" style="color:var(--muted)">Latest orders</span></div></div>' +
      '<div class="table-wrap" style="border:none"><table class="data-table"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Receipt</th></tr></thead><tbody>' +
      (orders.length ? orders.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); }).slice(0, 12).map(function (o) {
        return '<tr><td><strong class="mono" style="font-size:9.5px">' + o.id + '</strong></td><td>' + WC.escapeHTML(o.name) + '</td><td>' + fmtDate(o.date) + '</td><td>' + WC.money(o.total) + '</td><td>' + paymentBadge(paymentStatus(o)) + '</td><td><div class="row-actions"><button class="btn btn--sm btn--ghost" data-receipt="' + o.id + '">Open</button><button class="btn btn--sm btn--ghost" data-download-receipt="' + o.id + '">Download</button></div></td></tr>';
      }).join('') : '<tr><td colspan="6"><div class="empty-state" style="border:none"><h4>No receipts yet</h4><p>Orders will generate receipts here.</p></div></td></tr>') +
      '</tbody></table></div></div>';
  }

  /* ---------- notifications ---------- */
  function notificationsHTML() {
    const all = WC.getNotifications().slice(0, 12);
    const targets = [{ email: 'all', label: 'All customers' }].concat(customerUsers().map(function (u) {
      return { email: u.email, label: u.name + ' · ' + u.email };
    }));
    return '<div class="admin-note"><strong>OUTBOUND</strong><span>Broadcasts appear for every customer. Direct messages appear only on the matching account. Customers see these under Notifications.</span></div>' +
      '<div class="admin-dash-grid">' +
        '<div class="panel-card"><div class="panel-card-head"><div><h3>Compose update</h3><span class="mono" style="color:var(--muted)">Send to the customer desk</span></div></div>' +
          '<div class="panel-card-body"><form data-notify-form style="display:flex;flex-direction:column;gap:14px">' +
            '<div class="form-grid"><div class="field"><label>Audience</label><select class="select" name="audience">' +
              targets.map(function (t) { return '<option value="' + t.email + '">' + WC.escapeHTML(t.label) + '</option>'; }).join('') +
            '</select></div><div class="field"><label>Type</label><select class="select" name="type"><option value="drop">Studio drop</option><option value="order">Order update</option><option value="shipping">Shipping</option><option value="delivery">Delivery</option><option value="payment">Payment</option><option value="design">Design</option></select></div></div>' +
            '<div class="field"><label>Title</label><input class="input" name="headline" placeholder="New drop live Friday" required maxlength="64"></div>' +
            '<div class="field"><label>Message</label><textarea class="textarea" name="message" placeholder="Give customers the short version." required maxlength="220"></textarea></div>' +
            '<button class="btn btn--accent" type="submit">Send notification →</button>' +
          '</form></div>' +
        '</div>' +
        '<div class="panel-card"><div class="panel-card-head"><div><h3>Recent sends</h3><span class="mono" style="color:var(--muted)">' + all.length + ' latest</span></div></div>' +
          '<div class="panel-card-body" style="padding-top:8px">' +
            (all.length ? all.map(function (n) {
              return '<div style="padding:10px 0;border-bottom:1px solid rgba(16,16,16,.14)"><div style="display:flex;justify-content:space-between;gap:10px"><strong style="font-size:12px">' + WC.escapeHTML(n.title) + '</strong><span class="mono" style="font-size:8px;color:var(--muted);white-space:nowrap">' + fmtDate(n.at) + '</span></div>' +
                '<p style="font-size:10.5px;color:var(--muted);line-height:1.5;margin-top:3px">' + WC.escapeHTML(n.body) + '</p>' +
                '<span class="mono" style="font-size:8px;color:var(--muted);display:block;margin-top:4px">' + (n.email === 'all' ? 'All customers' : WC.escapeHTML(n.email)) + '</span></div>';
            }).join('') : '<p class="panel-note">Nothing sent yet.</p>') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* ---------- settings ---------- */
  function settingsHTML() {
    const me = WC.currentUser() || user;
    const settings = WC.getSettings();
    const activity = WC.getActivity(40);
    return '<div class="admin-note"><strong>SYSTEM</strong><span>Manage your admin account, change the password, update storefront information, and review the admin activity log. Settings save in this browser.</span></div>' +
      '<div class="settings-grid">' +
        '<div class="panel-card"><div class="panel-card-head"><div><h3>Admin account</h3><span class="mono" style="color:var(--muted)">' + WC.escapeHTML(me.role) + '</span></div></div><div class="panel-card-body">' +
          '<form data-account-form style="display:flex;flex-direction:column;gap:14px">' +
            '<div class="field"><label>Name</label><input class="input" name="name" value="' + WC.escapeHTML(me.name) + '" required></div>' +
            '<div class="field"><label>Email</label><input class="input" type="email" name="email" value="' + WC.escapeHTML(me.email) + '" required></div>' +
            '<button class="btn btn--accent" type="submit">Save account →</button>' +
          '</form>' +
        '</div></div>' +
        '<div class="panel-card"><div class="panel-card-head"><div><h3>Change password</h3><span class="mono" style="color:var(--muted)">Keep it private</span></div></div><div class="panel-card-body">' +
          '<form data-password-form style="display:flex;flex-direction:column;gap:14px">' +
            '<div class="field"><label>Current password</label><input class="input" type="password" name="current" required autocomplete="current-password"></div>' +
            '<div class="field"><label>New password</label><input class="input" type="password" name="next" minlength="6" required autocomplete="new-password"></div>' +
            '<div class="field"><label>Confirm new password</label><input class="input" type="password" name="confirm" minlength="6" required autocomplete="new-password"></div>' +
            '<button class="btn btn--accent" type="submit">Update password →</button>' +
          '</form>' +
        '</div></div>' +
      '</div>' +
      '<div class="panel-card" style="margin-top:22px"><div class="panel-card-head"><div><h3>Website information</h3><span class="mono" style="color:var(--muted)">Storefront details</span></div></div><div class="panel-card-body">' +
        '<form data-site-form style="display:flex;flex-direction:column;gap:14px">' +
          '<div class="form-grid"><div class="field"><label>Studio name</label><input class="input" name="siteName" value="' + WC.escapeHTML(settings.siteName) + '" required></div>' +
          '<div class="field"><label>Support email</label><input class="input" type="email" name="supportEmail" value="' + WC.escapeHTML(settings.supportEmail) + '" required></div>' +
          '<div class="field"><label>Phone</label><input class="input" name="phone" value="' + WC.escapeHTML(settings.phone) + '"></div>' +
          '<div class="field"><label>Hours</label><input class="input" name="hours" value="' + WC.escapeHTML(settings.hours) + '"></div>' +
          '<div class="field"><label>Address</label><input class="input" name="address" value="' + WC.escapeHTML(settings.address) + '"></div>' +
          '<div class="field"><label>Low-stock threshold</label><input class="input" type="number" name="lowStockThreshold" min="0" max="999" value="' + settings.lowStockThreshold + '"></div></div>' +
          '<div class="field"><label>Storefront announcement</label><input class="input" name="announcement" value="' + WC.escapeHTML(settings.announcement) + '" placeholder="Optional short announcement"></div>' +
          '<button class="btn btn--accent" type="submit">Save website info →</button>' +
        '</form>' +
      '</div></div>' +
      '<div class="panel-card" style="margin-top:22px"><div class="panel-card-head"><div><h3>Admin activity log</h3><span class="mono" style="color:var(--muted)">' + activity.length + ' recent actions</span></div></div><div class="panel-card-body">' +
        (activity.length ? '<div class="activity-log">' + activity.map(function (a) {
          return '<div class="activity-row"><span class="mono">' + fmtDate(a.at, true) + '</span><div><strong>' + WC.escapeHTML(a.action) + '</strong><span class="mono">' + WC.escapeHTML(a.email) + (a.detail ? ' · ' + WC.escapeHTML(a.detail) : '') + '</span></div></div>';
        }).join('') + '</div>' : '<p class="panel-note">No admin activity yet.</p>') +
      '</div></div>';
  }

  /* ---------- panel / actions ---------- */
  function renderPanel() {
    if (state.tab === 'dashboard') panelEl.innerHTML = dashboardHTML();
    else if (state.tab === 'orders') panelEl.innerHTML = ordersHTML();
    else if (state.tab === 'designs') panelEl.innerHTML = designsHTML();
    else if (state.tab === 'production') panelEl.innerHTML = productionHTML();
    else if (state.tab === 'inventory') { panelEl.innerHTML = inventoryHTML(); bindColorwayPicker(panelEl); }
    else if (state.tab === 'catalog') panelEl.innerHTML = catalogHTML();
    else if (state.tab === 'payments') panelEl.innerHTML = paymentsHTML();
    else if (state.tab === 'reports') panelEl.innerHTML = reportsHTML();
    else if (state.tab === 'notifications') panelEl.innerHTML = notificationsHTML();
    else panelEl.innerHTML = settingsHTML();
  }

  function renderAll() {
    renderStats();
    renderTabs();
    renderPanel();
  }

  function setOrderStatus(id, status) {
    const order = WC.getOrder(id);
    if (!order || order.status === status) return;
    WC.updateOrderStatus(id, status);
    const messages = {
      approved: 'The design is approved and the order moves into production.',
      production: 'Your pieces are being prepared for the press.',
      printing: 'Your order is on press now. We will check every print.',
      shipped: 'Your order has shipped. Tracking is available from your account.',
      delivered: 'Delivered — thanks for wearing the signal.',
      cancelled: 'The order was cancelled. Reply to our email if you need a hand.',
      received: 'The order is back at intake for review.'
    };
    WC.addNotification({
      email: order.email, title: WC.STATUS_LABELS[status] + ' — ' + order.id,
      body: messages[status] || 'Your order status changed.', type: status === 'shipped' || status === 'delivered' ? 'shipping' : 'order'
    });
    logAction('Order status updated', order.id + ' → ' + (WC.STATUS_LABELS[status] || status));
    WCUI.toast('Order updated', order.id + ' → ' + (WC.STATUS_LABELS[status] || status));
    renderAll();
    if (orderOverlay.classList.contains('open')) openOrder(id);
    else if (designOverlay.classList.contains('open') && state.designViewing) openDesign(state.designViewing);
  }

  function setPayment(id, status) {
    const order = WC.getOrder(id);
    if (!order) return;
    WC.setOrderPaymentStatus(id, status);
    WC.addNotification({
      email: order.email,
      title: 'Payment ' + paymentLabel(status).toLowerCase() + ' — ' + order.id,
      body: status === 'refunded' ? 'Your refund has been processed. Allow a few business days for it to appear.' :
        status === 'refund_requested' ? 'We received your refund request and will review it shortly.' :
        status === 'pending' ? 'Payment is pending verification for this order.' :
        'Your payment is confirmed for this order.',
      type: 'payment'
    });
    logAction('Payment status updated', order.id + ' → ' + paymentLabel(status));
    WCUI.toast('Payment updated', order.id + ' → ' + paymentLabel(status));
    renderAll();
    if (orderOverlay.classList.contains('open')) openOrder(id);
    else if (designOverlay.classList.contains('open') && state.designViewing) openDesign(state.designViewing);
  }

  function markReady(id, method) {
    const order = WC.setOrderFulfillment(id, method);
    if (!order) return;
    WC.addNotification({
      email: order.email,
      title: 'Order ready for ' + method + ' — ' + order.id,
      body: method === 'pickup' ? 'Your order is ready for pickup at the studio.' : 'Your order is packed and ready to ship.',
      type: 'shipping'
    });
    logAction('Order marked ready', order.id + ' · ' + method);
    WCUI.toast('Order ready', order.id + ' is ready for ' + method + '.');
    renderAll();
    if (orderOverlay.classList.contains('open')) closeOverlay(orderOverlay);
    if (designOverlay.classList.contains('open')) closeOverlay(designOverlay);
  }

  function decideDesign(id, approve) {
    const design = WC.getDesign(id);
    if (!design) return;
    design.status = approve ? 'approved' : 'draft';
    WC.saveDesign(design);
    WC.addNotification({
      email: design.userEmail,
      title: approve ? 'Design approved — ' + design.name : 'Changes requested — ' + design.name,
      body: approve ? 'The file passed print review. If it is attached to an order, production starts now.' : 'Our team left notes for this design. Reopen it in the studio, make the tweak, and re-add it to your order.',
      type: 'design'
    });
    if (approve) {
      WC.getOrders().forEach(function (o) {
        if (o.status === 'received' && o.items.some(function (i) { return i.designId === id; })) {
          WC.updateOrderStatus(o.id, 'approved');
          WC.addNotification({ email: o.email, title: 'Order approved — ' + o.id, body: 'Design review passed. Your order is moving into production.', type: 'order' });
        }
      });
    }
    logAction(approve ? 'Design approved' : 'Design changes requested', design.name + ' · ' + design.userEmail);
    WCUI.toast(approve ? 'Design approved' : 'Changes requested', design.name + ' · ' + WC.escapeHTML(design.userEmail));
    renderAll();
    if (designOverlay.classList.contains('open')) closeOverlay(designOverlay);
  }

  function openOrder(id) {
    const o = WC.getOrder(id);
    if (!o) return;
    document.getElementById('adminOrderSub').textContent = o.id + ' · ' + fullDate(o.date);
    orderBody.innerHTML =
      '<div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px">' +
        '<div><span class="mono" style="color:var(--muted)">Customer</span><div style="font-size:15px;font-weight:700">' + WC.escapeHTML(o.name) + '</div><div class="mono" style="color:var(--muted);font-size:9px">' + WC.escapeHTML(o.email) + '</div></div>' +
        '<div><span class="mono" style="color:var(--muted)">Status</span><div>' + statusPill(o.status) + '</div><div style="margin-top:5px">' + paymentBadge(paymentStatus(o)) + '</div></div>' +
        '<div><span class="mono" style="color:var(--muted)">Fulfillment</span><div style="font-size:12px;font-weight:700">' + (o.fulfillment === 'pickup' ? 'Studio pickup' : 'Shipping') + '</div><div class="mono" style="color:var(--muted);font-size:9px;margin-top:4px">' + (o.readyAt ? 'Ready ' + fmtDate(o.readyAt) : 'Not marked ready') + '</div></div>' +
        '<div><span class="mono" style="color:var(--muted)">Ship to</span><div style="font-size:11px;line-height:1.5">' + WC.escapeHTML((o.address && o.address.line1) || '—') + '<br>' + WC.escapeHTML((o.address && o.address.city) || '') + ', ' + WC.escapeHTML((o.address && o.address.state) || '') + ' ' + WC.escapeHTML((o.address && o.address.zip) || '') + '</div></div>' +
      '</div>' +
      '<div class="table-wrap" style="border-width:1.5px"><table class="data-table"><thead><tr><th>Item</th><th>Variant</th><th>Qty</th><th>Unit</th><th>Total</th></tr></thead><tbody>' +
        o.items.map(function (i) {
          return '<tr><td>' + WC.escapeHTML(i.name) + '</td><td>' + WC.colorOf(i.color).name + ' / ' + WC.escapeHTML(i.size) + '</td><td>' + i.qty + '</td><td>' + WC.money(i.unit) + '</td><td>' + WC.money(i.unit * i.qty) + '</td></tr>';
        }).join('') +
      '</tbody></table></div>' +
      '<div style="display:flex;justify-content:space-between;gap:24px;margin-top:16px;flex-wrap:wrap">' +
        '<div style="flex:1;min-width:200px"><span class="mono" style="color:var(--muted)">Timeline</span>' +
          (o.timeline || []).map(function (t) { return '<div class="mono" style="font-size:9px;padding:4px 0;border-bottom:1px solid rgba(16,16,16,.1)">' + (WC.STATUS_LABELS[t.status] || t.status) + ' · ' + fmtDate(t.at) + '</div>'; }).join('') +
        '</div>' +
        '<div style="width:240px"><div class="checkout-summary" style="margin-bottom:0"><div class="row"><span>Subtotal</span><span>' + WC.money(o.subtotal) + '</span></div><div class="row"><span>Shipping</span><span>' + (o.shipping ? WC.money(o.shipping) : 'FREE') + '</span></div><div class="row total"><span>Total</span><span>' + WC.money(o.total) + '</span></div></div></div>' +
      '</div>' +
      '<div class="form-grid" style="margin-top:18px"><div class="field"><label>Update status</label><select class="select" data-order-status="' + o.id + '">' +
        WC.STATUS_FLOW.concat(['cancelled']).map(function (s) { return '<option value="' + s + '" ' + (o.status === s ? 'selected' : '') + '>' + (WC.STATUS_LABELS[s] || s) + '</option>'; }).join('') +
      '</select></div><div class="field"><label>Payment status</label><select class="select" data-payment-status="' + o.id + '">' +
        PAYMENT_OPTIONS.map(function (s) { return '<option value="' + s + '" ' + (paymentStatus(o) === s ? 'selected' : '') + '>' + paymentLabel(s) + '</option>'; }).join('') +
      '</select></div><div class="field"><label>Receipt</label><button class="btn btn--ghost" data-receipt="' + o.id + '" style="height:42px">Open receipt</button></div></div>' +
      '<div class="row-actions" style="margin-top:14px">' +
        (o.status === 'received' ? '<button class="btn btn--sm btn--accent" data-prod-status="approved" data-order-id="' + o.id + '">Confirm order</button>' : '') +
        (['production', 'printing'].indexOf(o.status) >= 0 ? '<button class="btn btn--sm btn--accent" data-ready="pickup" data-order-id="' + o.id + '">Ready pickup</button><button class="btn btn--sm btn--ghost" data-ready="shipping" data-order-id="' + o.id + '">Ready shipping</button>' : '') +
        (o.status !== 'cancelled' && o.status !== 'delivered' ? '<button class="btn btn--sm btn--ghost" data-cancel-order="' + o.id + '">Cancel order</button>' : '') +
      '</div>';
    openOverlay(orderOverlay);
  }

  function addCatalogProduct(form) {
    const name = form.elements.pname.value.trim();
    const category = form.elements.pcat.value;
    const type = form.elements.ptype.value;
    const price = Math.max(1, Number(form.elements.pprice.value) || 690);
    const colors = Array.from(form.querySelectorAll('input[name="pcolors"]:checked')).map(function (i) { return i.value; });
    const sizes = form.elements.psizes.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!name) return;
    if (!colors.length) { WCUI.toast('Pick a color', 'Add at least one available color.', 'warn'); return; }
    if (!sizes.length) { WCUI.toast('Add sizes', 'Enter at least one size.', 'warn'); return; }
    const editing = state.productEditing;
    const list = WC.getProducts();
    let p = editing ? list.find(function (x) { return x.id === editing; }) : null;
    const previousType = p ? p.type : null;
    if (editing && !p) return;
    if (!p) {
      const baseId = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'blank';
      let id = baseId;
      let n = 2;
      while (list.some(function (x) { return x.id === id; })) { id = baseId + '-' + n; n += 1; }
      const template = list.find(function (x) { return x.type === type; }) || list[0];
      p = {
        id: id, name: name, category: category, type: type, price: price,
        desc: form.elements.pdesc.value.trim() || 'Studio-added blank. Cut and print specs match the ' + template.name + '.',
        tag: form.elements.ptag.value.trim() || 'New',
        active: form.elements.pactive.value === '1',
        colors: colors, sizes: sizes,
        views: template.views.slice(), print: JSON.parse(JSON.stringify(template.print))
      };
      list.push(p);
    } else {
      p.name = name; p.category = category; p.type = type; p.price = price;
      p.desc = form.elements.pdesc.value.trim();
      p.tag = form.elements.ptag.value.trim() || 'New';
      p.active = form.elements.pactive.value === '1';
      p.colors = colors; p.sizes = sizes;
      if (previousType !== type) {
        const template = list.find(function (x) { return x.type === type; }) || list[0];
        p.views = template.views.slice();
        p.print = JSON.parse(JSON.stringify(template.print));
      }
    }
    p.image = state.productImage || null;
    WC.saveProducts(list);
    const inv = WC.read(WC.KEYS.inventory, {});
    p.colors.forEach(function (c) { if (inv[p.id + ':' + c] === undefined) inv[p.id + ':' + c] = 28; });
    WC.write(WC.KEYS.inventory, inv);
    logAction(editing ? 'Product updated' : 'Product added', p.name + ' · ' + p.id);
    WCUI.toast(editing ? 'Product updated' : 'Product added', p.name + (p.active ? ' is live.' : ' is hidden.'));
    closeOverlay(productOverlay);
    renderAll();
  }

  function toggleProduct(id) {
    const list = WC.getProducts();
    const p = list.find(function (x) { return x.id === id; });
    if (!p) return;
    p.active = p.active === false;
    WC.saveProducts(list);
    logAction('Product visibility changed', p.name + (p.active ? ' shown' : ' hidden'));
    WCUI.toast('Catalog updated', p.name + (p.active ? ' is live.' : ' is hidden from the shop.'));
    renderAll();
  }

  function deleteProduct(id) {
    const list = WC.getProducts();
    const p = list.find(function (x) { return x.id === id; });
    if (!p) return;
    if (list.length <= 1) { WCUI.toast('Cannot delete', 'Keep at least one product in the catalog.', 'warn'); return; }
    if (!confirm('Delete “' + p.name + '”? This removes it from the shop and studio.')) return;
    WC.saveProducts(list.filter(function (x) { return x.id !== id; }));
    const inv = WC.read(WC.KEYS.inventory, {});
    Object.keys(inv).forEach(function (key) { if (key.indexOf(id + ':') === 0) delete inv[key]; });
    WC.write(WC.KEYS.inventory, inv);
    logAction('Product deleted', p.name + ' · ' + p.id);
    WCUI.toast('Product deleted', p.name + ' was removed.');
    renderAll();
  }

  function adjustStock(key, value) {
    const inv = WC.read(WC.KEYS.inventory, {});
    inv[key] = Math.max(0, Math.min(999, Number(value) || 0));
    WC.write(WC.KEYS.inventory, inv);
    renderAll();
  }

  function restockLow() {
    const threshold = lowThreshold();
    const inv = WC.read(WC.KEYS.inventory, {});
    const rows = allInventoryRows();
    rows.forEach(function (r) { if (r.stock <= threshold) inv[r.key] = threshold + 10; });
    WC.write(WC.KEYS.inventory, inv);
    logAction('Bulk restock', 'Low items raised to ' + (threshold + 10));
    WCUI.toast('Stock updated', 'Low items were raised to ' + (threshold + 10) + ' units.');
    renderAll();
  }

  function setStockFromForm(form) {
    const key = form.elements.stockkey.value;
    const qty = Number(form.elements.stockqty.value);
    if (!key || isNaN(qty)) return;
    adjustStock(key, qty);
    logAction('Stock set', key + ' → ' + Math.max(0, Math.min(999, qty)));
    WCUI.toast('Stock updated', key + ' set to ' + Math.max(0, Math.min(999, qty)) + ' units.');
  }

  function downloadCSV(filename, rows) {
    const csv = rows.map(function (row) {
      return row.map(function (cell) {
        let s = String(cell == null ? '' : cell);
        if (/[",\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
        return s;
      }).join(',');
    }).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    WCUI.toast('Report downloaded', filename);
    logAction('Report downloaded', filename);
  }

  function downloadReport(type) {
    const orders = WC.getOrders();
    const stamp = new Date().toISOString().slice(0, 10);
    if (type === 'sales') {
      downloadCSV('inkteegration-sales-' + stamp + '.csv', [
        ['Order', 'Date', 'Customer', 'Status', 'Payment', 'Subtotal (PHP)', 'Shipping (PHP)', 'Total (PHP)'],
      ].concat(orders.map(function (o) { return [o.id, fullDate(o.date), o.name, WC.STATUS_LABELS[o.status] || o.status, paymentLabel(paymentStatus(o)), o.subtotal, o.shipping, o.total]; })));
    } else if (type === 'orders') {
      downloadCSV('inkteegration-orders-' + stamp + '.csv', [
        ['Order', 'Date', 'Customer', 'Email', 'Items', 'Pieces', 'Status', 'Fulfillment', 'Ready', 'Total (PHP)'],
      ].concat(orders.map(function (o) { return [o.id, fullDate(o.date), o.name, o.email, o.items.map(function (i) { return i.name + ' x' + i.qty; }).join(' | '), o.items.reduce(function (n, i) { return n + i.qty; }, 0), WC.STATUS_LABELS[o.status] || o.status, o.fulfillment || 'shipping', o.readyAt ? fullDate(o.readyAt) : '', o.total]; })));
    } else if (type === 'inventory') {
      downloadCSV('inkteegration-inventory-' + stamp + '.csv', [
        ['Product', 'ID', 'Category', 'Color', 'Sizes', 'Stock'],
      ].concat(allInventoryRows().map(function (r) { return [r.product.name, r.product.id, r.product.category, WC.colorOf(r.color).name, r.product.sizes.join(' / '), r.stock]; })));
    } else {
      downloadCSV('inkteegration-payments-' + stamp + '.csv', [
        ['Order', 'Date', 'Customer', 'Payment detail', 'Reference', 'Payment status', 'Total (PHP)'],
      ].concat(orders.map(function (o) { return [o.id, fullDate(o.date), o.name, WC.paymentSummary(o.payment, paymentStatus(o)).detail, o.payment && o.payment.reference ? o.payment.reference : 'TXN-' + o.id.replace(/\W/g, ''), paymentLabel(paymentStatus(o)), o.total]; })));
    }
  }

  function downloadReceipt(id) {
    const order = WC.getOrder(id);
    if (!order) return;
    const blob = new Blob([WC.receiptHTML(order)], { type: 'text/html;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'receipt-' + order.id + '.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    logAction('Receipt downloaded', order.id);
    WCUI.toast('Receipt downloaded', order.id + '.html');
  }

  function saveAccount(form) {
    const me = WC.currentUser();
    if (!me) return;
    const users = WC.getUsers();
    const current = users.find(function (u) { return u.email === me.email; });
    if (!current) return;
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim().toLowerCase();
    if (!name) { WCUI.toast('Name required', 'Enter your admin name.', 'warn'); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { WCUI.toast('Invalid email', 'Enter a valid email address.', 'warn'); return; }
    if (users.some(function (u) { return u.email === email && u.email !== me.email; })) { WCUI.toast('Email in use', 'Another account already uses that email.', 'warn'); return; }
    const oldEmail = current.email;
    current.name = name;
    current.email = email;
    WC.saveUsers(users);
    if (oldEmail !== email) {
      WC.write(WC.KEYS.session, email);
      const orders = WC.getOrders().map(function (o) { if (o.email === oldEmail) o.email = email; return o; });
      const designs = WC.getDesigns().map(function (d) { if (d.userEmail === oldEmail) d.userEmail = email; return d; });
      const notifs = WC.getNotifications().map(function (n) { if (n.email === oldEmail) n.email = email; return n; });
      WC.write(WC.KEYS.orders, orders);
      WC.write(WC.KEYS.designs, designs);
      WC.write(WC.KEYS.notifs, notifs);
    }
    logAction('Admin account updated', email);
    WCUI.toast('Account saved', 'Your admin details were updated.');
    setTimeout(function () { location.reload(); }, 500);
  }

  function changePassword(form) {
    const me = WC.currentUser();
    if (!me) return;
    const users = WC.getUsers();
    const current = users.find(function (u) { return u.email === me.email; });
    if (!current) return;
    const oldPass = form.elements.current.value;
    const next = form.elements.next.value;
    const confirm = form.elements.confirm.value;
    if (current.password !== oldPass) { WCUI.toast('Wrong password', 'The current password does not match.', 'warn'); return; }
    if (next.length < 6) { WCUI.toast('Password too short', 'Use at least 6 characters.', 'warn'); return; }
    if (next !== confirm) { WCUI.toast('Passwords do not match', 'Re-enter the new password.', 'warn'); return; }
    current.password = next;
    WC.saveUsers(users);
    logAction('Admin password changed', me.email);
    form.reset();
    WCUI.toast('Password updated', 'Use your new password next time you sign in.');
  }

  function saveSite(form) {
    const threshold = Math.max(0, Math.min(999, Number(form.elements.lowStockThreshold.value) || 10));
    WC.saveSettings({
      siteName: form.elements.siteName.value.trim(),
      supportEmail: form.elements.supportEmail.value.trim(),
      phone: form.elements.phone.value.trim(),
      hours: form.elements.hours.value.trim(),
      address: form.elements.address.value.trim(),
      announcement: form.elements.announcement.value.trim(),
      lowStockThreshold: threshold
    });
    logAction('Website settings updated', form.elements.siteName.value.trim());
    WCUI.toast('Settings saved', 'Storefront information was updated.');
    renderAll();
  }

  /* ---------- delegated actions ---------- */
  panelEl.addEventListener('click', function (e) {
    if (e.target.closest('[data-cw-add]')) {
      e.preventDefault();
      const box = panelEl.querySelector('[data-colorway-adder]');
      const productId = panelEl.querySelector('[data-cw-product]').value;
      const res = WC.addColorwayToProduct(
        productId,
        box.querySelector('[data-cw-name]').value,
        box.querySelector('[data-cw-hex]').value,
        box.querySelector('[data-cw-units]').value
      );
      if (!res.ok) { WCUI.toast('Colorway not added', res.error, 'warn'); return; }
      logAction('Colorway added', res.color.name + ' → ' + res.product.name);
      WCUI.toast('Colorway added', res.color.name + ' is now available on ' + res.product.name + '.');
      renderAll();
      return;
    }
    const gotoTarget = e.target.closest('[data-goto]');
    if (gotoTarget) {
      setTab(gotoTarget.getAttribute('data-goto'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const viewBtn = e.target.closest('[data-view-order]');
    if (viewBtn) { openOrder(viewBtn.getAttribute('data-view-order')); return; }
    const designBtn = e.target.closest('[data-view-design]');
    if (designBtn) { openDesign(designBtn.getAttribute('data-view-design')); return; }
    const approveBtn = e.target.closest('[data-approve]');
    if (approveBtn) { decideDesign(approveBtn.getAttribute('data-approve'), true); return; }
    const rejectBtn = e.target.closest('[data-reject]');
    if (rejectBtn) { decideDesign(rejectBtn.getAttribute('data-reject'), false); return; }
    const downloadReceiptBtn = e.target.closest('[data-download-receipt]');
    if (downloadReceiptBtn) { downloadReceipt(downloadReceiptBtn.getAttribute('data-download-receipt')); return; }
    const prodBtn = e.target.closest('[data-prod-status]');
    if (prodBtn) { setOrderStatus(prodBtn.getAttribute('data-order-id'), prodBtn.getAttribute('data-prod-status')); return; }
    const readyBtn = e.target.closest('[data-ready]');
    if (readyBtn) { markReady(readyBtn.getAttribute('data-order-id'), readyBtn.getAttribute('data-ready')); return; }
    const cancelBtn = e.target.closest('[data-cancel-order]');
    if (cancelBtn) {
      const id = cancelBtn.getAttribute('data-cancel-order');
      if (confirm('Cancel order ' + id + '? This notifies the customer.')) setOrderStatus(id, 'cancelled');
      return;
    }
    const payBtn = e.target.closest('[data-payment-set]');
    if (payBtn) { setPayment(payBtn.getAttribute('data-order-id'), payBtn.getAttribute('data-payment-set')); return; }
    const stockBtn = e.target.closest('[data-stock]');
    if (stockBtn) {
      const key = stockBtn.getAttribute('data-stock');
      const delta = Number(stockBtn.getAttribute('data-delta'));
      const inv = WC.read(WC.KEYS.inventory, {});
      inv[key] = Math.max(0, Math.min(999, (inv[key] || 0) + delta));
      WC.write(WC.KEYS.inventory, inv);
      renderAll();
      return;
    }
    if (e.target.closest('[data-restock-low]')) { restockLow(); return; }
    if (e.target.closest('[data-add-product]')) { openProduct(null); return; }
    const editBtn = e.target.closest('[data-edit-product]');
    if (editBtn) { openProduct(editBtn.getAttribute('data-edit-product')); return; }
    const toggleBtn = e.target.closest('[data-toggle-product]');
    if (toggleBtn) { toggleProduct(toggleBtn.getAttribute('data-toggle-product')); return; }
    const deleteBtn = e.target.closest('[data-delete-product]');
    if (deleteBtn) { deleteProduct(deleteBtn.getAttribute('data-delete-product')); return; }
    const reportBtn = e.target.closest('[data-report]');
    if (reportBtn) { downloadReport(reportBtn.getAttribute('data-report')); return; }
  });

  panelEl.addEventListener('change', function (e) {
    const statusSelect = e.target.closest('[data-order-status]');
    if (statusSelect) {
      const status = statusSelect.value;
      const id = statusSelect.getAttribute('data-order-status');
      if (status === 'cancelled' && !confirm('Cancel order ' + id + '?')) { renderAll(); return; }
      setOrderStatus(id, status);
      return;
    }
    const paymentSelect = e.target.closest('[data-payment-status]');
    if (paymentSelect) { setPayment(paymentSelect.getAttribute('data-payment-status'), paymentSelect.value); return; }
    const filter = e.target.closest('[data-order-filter]');
    if (filter) { state.orderStatus = filter.value; renderPanel(); return; }
    const designFilter = e.target.closest('[data-design-filter]');
    if (designFilter) { state.designStatus = designFilter.value; renderPanel(); return; }
  });

  panelEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.closest('[data-colorway-adder]')) {
      e.preventDefault();
      const btn = panelEl.querySelector('[data-cw-add]');
      if (btn) btn.click();
    }
  });
  panelEl.addEventListener('submit', function (e) {
    const notifyForm = e.target.closest('[data-notify-form]');
    if (notifyForm) {
      e.preventDefault();
      const audience = notifyForm.elements.audience.value;
      const title = notifyForm.elements.headline.value.trim();
      const body = notifyForm.elements.message.value.trim();
      const type = notifyForm.elements.type.value;
      if (!title || !body) return;
      WC.addNotification({ email: audience, title: title, body: body, type: type });
      logAction('Notification sent', title + ' → ' + audience);
      WCUI.toast('Notification sent', audience === 'all' ? 'Broadcast to every customer.' : 'Sent to ' + audience + '.');
      notifyForm.reset();
      renderPanel();
      return;
    }
    const stockForm = e.target.closest('[data-stock-form]');
    if (stockForm) { e.preventDefault(); setStockFromForm(stockForm); return; }
    const accountForm = e.target.closest('[data-account-form]');
    if (accountForm) { e.preventDefault(); saveAccount(accountForm); return; }
    const passwordForm = e.target.closest('[data-password-form]');
    if (passwordForm) { e.preventDefault(); changePassword(passwordForm); return; }
    const siteForm = e.target.closest('[data-site-form]');
    if (siteForm) { e.preventDefault(); saveSite(siteForm); return; }
  });

  /* ---------- order modal ---------- */
  orderBody.addEventListener('click', function (e) {
    const prodBtn = e.target.closest('[data-prod-status]');
    if (prodBtn) { setOrderStatus(prodBtn.getAttribute('data-order-id'), prodBtn.getAttribute('data-prod-status')); return; }
    const readyBtn = e.target.closest('[data-ready]');
    if (readyBtn) { markReady(readyBtn.getAttribute('data-order-id'), readyBtn.getAttribute('data-ready')); return; }
    const cancelBtn = e.target.closest('[data-cancel-order]');
    if (cancelBtn) {
      const id = cancelBtn.getAttribute('data-cancel-order');
      if (confirm('Cancel order ' + id + '? This notifies the customer.')) setOrderStatus(id, 'cancelled');
    }
  });
  orderBody.addEventListener('change', function (e) {
    const statusSelect = e.target.closest('[data-order-status]');
    if (statusSelect) {
      const status = statusSelect.value;
      const id = statusSelect.getAttribute('data-order-status');
      if (status === 'cancelled' && !confirm('Cancel order ' + id + '?')) { openOrder(id); return; }
      setOrderStatus(id, status);
      return;
    }
    const paymentSelect = e.target.closest('[data-payment-status]');
    if (paymentSelect) setPayment(paymentSelect.getAttribute('data-payment-status'), paymentSelect.value);
  });

  /* ---------- design modal ---------- */
  designBody.addEventListener('click', function (e) {
    const viewBtn = e.target.closest('[data-view-order]');
    if (viewBtn) { closeOverlay(designOverlay); openOrder(viewBtn.getAttribute('data-view-order')); return; }
    const approveBtn = e.target.closest('[data-approve]');
    if (approveBtn) { decideDesign(approveBtn.getAttribute('data-approve'), true); return; }
    const rejectBtn = e.target.closest('[data-reject]');
    if (rejectBtn) { decideDesign(rejectBtn.getAttribute('data-reject'), false); return; }
    const prodBtn = e.target.closest('[data-prod-status]');
    if (prodBtn) { setOrderStatus(prodBtn.getAttribute('data-order-id'), prodBtn.getAttribute('data-prod-status')); return; }
    const readyBtn = e.target.closest('[data-ready]');
    if (readyBtn) { markReady(readyBtn.getAttribute('data-order-id'), readyBtn.getAttribute('data-ready')); return; }
    const cancelBtn = e.target.closest('[data-cancel-order]');
    if (cancelBtn) {
      const id = cancelBtn.getAttribute('data-cancel-order');
      if (confirm('Cancel order ' + id + '? This notifies the customer.')) setOrderStatus(id, 'cancelled');
    }
  });
  designBody.addEventListener('change', function (e) {
    const statusSelect = e.target.closest('[data-order-status]');
    if (statusSelect) {
      const status = statusSelect.value;
      const id = statusSelect.getAttribute('data-order-status');
      if (status === 'cancelled' && !confirm('Cancel order ' + id + '?')) { if (state.designViewing) openDesign(state.designViewing); return; }
      setOrderStatus(id, status);
      return;
    }
    const paymentSelect = e.target.closest('[data-payment-status]');
    if (paymentSelect) setPayment(paymentSelect.getAttribute('data-payment-status'), paymentSelect.value);
  });

  /* ---------- product modal ---------- */
  productBody.addEventListener('change', function (e) {
    if (e.target.matches('[data-product-image]')) readProductImage(e.target.files[0]);
  });
  productBody.addEventListener('click', function (e) {
    const removeCw = e.target.closest('[data-remove-colorway]');
    if (removeCw) {
      e.preventDefault();
      e.stopPropagation();
      const key = removeCw.getAttribute('data-remove-colorway');
      const name = WC.colorOf(key).name;
      if (!confirm('Delete the custom colorway "' + name + '"?')) return;
      const res = WC.removeColorway(key);
      if (!res.ok) { WCUI.toast('Cannot delete', res.error, 'warn'); return; }
      const chip = removeCw.closest('.color-check');
      if (chip) chip.remove();
      logAction('Colorway deleted', name);
      WCUI.toast('Colorway deleted', name + ' was removed.');
      return;
    }
    if (e.target.closest('[data-cw-add]')) {
      e.preventDefault();
      const box = productBody.querySelector('[data-colorway-adder]');
      const res = WC.addColorway(box.querySelector('[data-cw-name]').value, box.querySelector('[data-cw-hex]').value);
      if (!res.ok) { WCUI.toast('Colorway not added', res.error, 'warn'); return; }
      const picker = productBody.querySelector('[data-color-picker]');
      picker.insertAdjacentHTML('beforeend', colorChipHTML(res.key, true));
      box.querySelector('[data-cw-name]').value = '';
      logAction('Colorway created', res.color.name + ' · ' + res.color.hex);
      WCUI.toast('Colorway added', res.color.name + ' is ticked for this product. Save to apply it.');
      return;
    }
    if (e.target.closest('[data-remove-image]')) {
      state.productImage = null;
      const preview = productBody.querySelector('[data-product-image-preview]');
      const type = productBody.querySelector('[name="ptype"]').value;
      const colors = Array.from(productBody.querySelectorAll('input[name="pcolors"]:checked')).map(function (i) { return i.value; });
      if (preview) preview.src = WC.productThumb(type, colors[0] || 'bone');
      const label = productBody.querySelector('.product-image-preview .mono');
      if (label) label.textContent = 'Generated mockup';
      return;
    }
    if (e.target.closest('[data-product-cancel]')) closeOverlay(productOverlay);
  });
  productBody.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.closest('[data-colorway-adder]')) {
      e.preventDefault();
      const btn = productBody.querySelector('[data-cw-add]');
      if (btn) btn.click();
    }
  });
  productBody.addEventListener('submit', function (e) {
    const form = e.target.closest('[data-product-form]');
    if (!form) return;
    e.preventDefault();
    addCatalogProduct(form);
  });

  /* ---------- overlay close ---------- */
  document.getElementById('adminOrderClose').addEventListener('click', function () { closeOverlay(orderOverlay); });
  document.getElementById('adminProductClose').addEventListener('click', function () { closeOverlay(productOverlay); });
  document.getElementById('adminDesignClose').addEventListener('click', function () { closeOverlay(designOverlay); });
  [orderOverlay, productOverlay, designOverlay].forEach(function (overlay) {
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeOverlay(overlay); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (orderOverlay.classList.contains('open')) closeOverlay(orderOverlay);
    else if (productOverlay.classList.contains('open')) closeOverlay(productOverlay);
    else if (designOverlay.classList.contains('open')) closeOverlay(designOverlay);
  });
  window.addEventListener('hashchange', function () {
    const tab = (location.hash || '').replace('#', '') || 'dashboard';
    if (TABS.indexOf(tab) < 0 || tab === state.tab) return;
    setTab(tab, true);
  });

  renderAll();
})();
