/* InkTeeGration - customer account */
(function () {
  'use strict';

  const user = WC.currentUser();
  if (user && user.role === 'admin') {
    location.replace('admin.html');
    return;
  }
  const titleEl = document.getElementById('accountTitle');
  const welcomeEl = document.getElementById('accountWelcome');
  const actionsEl = document.getElementById('accountActions');
  const statsEl = document.getElementById('accountStats');
  const tabsEl = document.getElementById('accountTabs');
  const panelEl = document.getElementById('accountPanel');
  const TABS = ['orders', 'designs', 'notifications'];
  let tab = (location.hash || '').replace('#', '');
  if (TABS.indexOf(tab) < 0) tab = 'orders';

  function fmtDate(value) {
    return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function statusBadge(status) {
    const cls = status === 'delivered' ? 'badge--acid'
      : status === 'shipped' || status === 'printing' ? 'badge--ink'
      : status === 'cancelled' ? 'badge--orange'
      : 'badge--orange';
    return '<span class="badge ' + cls + '">' + (WC.STATUS_LABELS[status] || status) + '</span>';
  }
  function paymentStatus(order) { return order.paymentStatus || 'paid'; }
  function paymentBadge(status) {
    const labels = { paid: 'Paid', pending: 'Pending', refund_requested: 'Refund requested', refunded: 'Refunded' };
    const cls = status === 'paid' ? 'badge--acid' : status === 'refunded' ? 'badge--ink' : 'badge--orange';
    return '<span class="badge ' + cls + '">' + (labels[status] || status) + '</span>';
  }

  function guestView() {
    titleEl.innerHTML = 'YOUR <span>DESK.</span>';
    welcomeEl.textContent = 'Sign in to see orders, tracking, receipts, and every design you have saved.';
    actionsEl.innerHTML =
      '<button class="btn btn--accent" data-auth-open>Sign in</button>' +
      '<button class="btn btn--light" data-open-auth="signup">Create account</button>';
    statsEl.style.display = 'none';
    tabsEl.innerHTML = '';
    panelEl.innerHTML =
      '<div class="admin-gate" style="margin-top:20px">' +
        '<span class="eyebrow" style="margin-bottom:18px">Account required</span>' +
        '<h2>Your desk is<br>waiting.</h2>' +
        '<p>Orders and tracking, receipts, saved designs, and studio notifications live here. Sign in or create an account to look around.</p>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
          '<button class="btn btn--accent" data-auth-open>Sign in</button>' +
          '<button class="btn btn--ghost" data-open-auth="signup">Create an account</button>' +
        '</div>' +
      '</div>';
    return;
  }

  function renderStats(orders, designs) {
    const pieces = orders.reduce(function (n, o) {
      return n + o.items.reduce(function (m, i) { return m + i.qty; }, 0);
    }, 0);
    const active = orders.filter(function (o) {
      return ['received', 'approved', 'production', 'printing'].indexOf(o.status) >= 0;
    }).length;
    const unread = WC.getNotifications(user.email).filter(function (n) { return !n.read; }).length;
    statsEl.innerHTML =
      '<div class="stat-card"><span class="mono">Orders placed</span><strong>' + orders.length + '</strong><small>' + (active ? active + ' active right now' : 'All caught up') + '</small></div>' +
      '<div class="stat-card"><span class="mono">Pieces printed</span><strong>' + pieces + '</strong><small>Across every order</small></div>' +
      '<div class="stat-card"><span class="mono">Saved designs</span><strong>' + designs.length + '</strong><small>' + designs.filter(function (d) { return d.status === 'approved'; }).length + ' approved</small></div>' +
      '<div class="stat-card"><span class="mono">Notifications</span><strong>' + unread + '</strong><small>Unread studio updates</small></div>';
  }

  function renderActions() {
    actionsEl.innerHTML =
      (user.role === 'admin' ? '<a href="admin.html" class="btn btn--light">Admin dashboard</a>' : '') +
      '<a href="studio.html" class="btn btn--accent">New design →</a>' +
      '<button class="btn btn--ghost" id="signOutBtn" style="color:var(--paper);border-color:var(--paper)">Sign out</button>';
    const out = document.getElementById('signOutBtn');
    if (out) out.addEventListener('click', function () {
      WC.signOut();
      WCUI.toast('Signed out', 'See you next time.');
      setTimeout(function () { location.reload(); }, 300);
    });
  }

  function renderTabs(orders, designs, notifs) {
    const unread = notifs.filter(function (n) { return !n.read; }).length;
    tabsEl.innerHTML = '<div class="account-tabs">' +
      '<button data-tab="orders" class="' + (tab === 'orders' ? 'active' : '') + '">Orders <span class="tab-count">' + orders.length + '</span></button>' +
      '<button data-tab="designs" class="' + (tab === 'designs' ? 'active' : '') + '">Saved designs <span class="tab-count">' + designs.length + '</span></button>' +
      '<button data-tab="notifications" class="' + (tab === 'notifications' ? 'active' : '') + '">Notifications <span class="tab-count">' + unread + '</span></button>' +
    '</div>';
    tabsEl.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        tab = btn.getAttribute('data-tab');
        history.replaceState(null, '', '#' + tab);
        renderTabs(orders, designs, notifs);
        renderPanel(orders, designs, notifs);
      });
    });
  }

  function renderPanel(orders, designs, notifs) {
    if (tab === 'orders') panelEl.innerHTML = ordersHTML(orders);
    else if (tab === 'designs') panelEl.innerHTML = designsHTML(designs);
    else panelEl.innerHTML = notifsHTML(notifs);
    bindPanel(designs);
  }

  function ordersHTML(orders) {
    if (!orders.length) {
      return '<div class="empty-state"><div class="glyph">◌</div><h4>No orders yet</h4><p>When you place an order it will appear here with live production tracking.</p><a href="studio.html" class="btn btn--accent" style="margin-top:12px">Start a design →</a></div>';
    }
    return '<div class="orders-list">' + orders.map(function (order) {
      const idx = WC.STATUS_FLOW.indexOf(order.status);
      const timeline = WC.STATUS_FLOW.map(function (s, i) {
        const entry = (order.timeline || []).find(function (t) { return t.status === s; });
        const cls = i < idx ? 'done' : i === idx ? 'current' : '';
        return '<div class="tl-step ' + cls + '"><span class="tl-dot"></span><div><div class="tl-label">' + (WC.STATUS_LABELS[s] || s) + '</div><div class="tl-meta">' + (entry ? fmtDate(entry.at) : 'Pending') + '</div></div></div>';
      }).join('');
      const items = order.items.map(function (item) {
        return '<div class="order-item">' +
          '<div class="order-item-thumb"><img src="' + WC.orderItemThumb(item) + '" alt=""></div>' +
          '<div class="order-item-info">' + WC.escapeHTML(item.name) + ' × ' + item.qty + '<span>' + WC.colorOf(item.color).name + ' / ' + WC.escapeHTML(item.size) + '</span></div>' +
        '</div>';
      }).join('');
      const designLink = order.items.find(function (i) { return i.designId; });
      const pay = WC.paymentSummary(order.payment, paymentStatus(order));
      return '<article class="order-card">' +
        '<div class="order-card-head">' +
          '<div><div class="order-id">' + order.id + '</div><div class="order-date">Placed ' + fmtDate(order.date) + ' · ' + order.items.reduce(function (n, i) { return n + i.qty; }, 0) + ' piece(s)</div></div>' +
          '<div class="order-head-right">' + statusBadge(order.status) + paymentBadge(paymentStatus(order)) + '<span class="order-total">' + WC.money(order.total) + '</span></div>' +
        '</div>' +
        '<div class="order-card-body">' +
          '<div class="order-items">' + items + '<p class="mono" style="color:var(--muted);margin-top:8px">' + (order.status === 'received' ? 'Design review starts within one business day.' : order.status === 'delivered' ? 'Delivered — thanks for wearing the signal.' : 'Production updates appear here as they happen.') + '</p></div>' +
          '<div class="timeline">' + (order.status === 'cancelled' ? '<div class="tl-step current"><span class="tl-dot"></span><div><div class="tl-label">Cancelled</div><div class="tl-meta">Contact the studio for a reprint</div></div></div>' : timeline) + '</div>' +
        '</div>' +
        '<div class="order-card-foot">' +
          '<span class="order-ship">Ships to ' + WC.escapeHTML((order.address && order.address.city) || 'your address') + ' · ' + WC.escapeHTML(pay.detail) + (pay.status === 'pending' ? ' · awaiting verification' : '') + '</span>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            (designLink ? '<a class="btn btn--sm btn--ghost" href="studio.html?design=' + designLink.designId + '">Open design</a>' : '') +
            (paymentStatus(order) === 'paid' && order.status !== 'cancelled' ? '<button class="btn btn--sm btn--ghost" data-request-refund="' + order.id + '">Request refund</button>' : '') +
            '<button class="btn btn--sm" data-receipt="' + order.id + '">Receipt</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>';
  }

  function designsHTML(designs) {
    if (!designs.length) {
      return '<div class="empty-state"><div class="glyph">✎</div><h4>No saved designs</h4><p>Everything you make in the studio can be saved here, reopened, or downloaded.</p><a href="studio.html" class="btn btn--accent" style="margin-top:12px">Open the studio →</a></div>';
    }
    const statusMap = {
      draft: { label: 'Draft', cls: '' },
      pending: { label: 'In review', cls: 'badge--orange' },
      approved: { label: 'Approved', cls: 'badge--acid' }
    };
    const cards = designs.map(function (d) {
      const p = WC.getProduct(d.productId);
      const status = statusMap[d.status] || statusMap.draft;
      return '<article class="design-card">' +
        '<div class="design-preview"><img src="' + WC.designThumb(d) + '" alt="' + WC.escapeHTML(d.name) + ' mockup" loading="lazy">' +
          '<span class="badge ' + status.cls + '">' + status.label + '</span></div>' +
        '<div class="design-card-body">' +
          '<h4>' + WC.escapeHTML(d.name) + '</h4>' +
          '<span class="mono">' + WC.escapeHTML(p.name) + ' · ' + WC.colorOf(d.color).name + ' / ' + WC.escapeHTML(d.size) + ' · ' + fmtDate(d.updatedAt || d.createdAt) + '</span>' +
          '<div class="design-card-actions">' +
            '<a class="btn btn--sm btn--accent" href="studio.html?design=' + d.id + '">Open</a>' +
            '<button class="btn btn--sm btn--ghost" data-download-design="' + d.id + '">Download</button>' +
            '<button class="btn btn--sm btn--ghost" data-delete-design="' + d.id + '">Delete</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
    return '<div class="panel-card"><div class="panel-card-head"><div><h3>Design archive</h3><span class="mono" style="color:var(--muted)">' + designs.length + ' saved · drafts auto-save from the studio</span></div><a href="studio.html" class="btn btn--sm btn--accent">New design →</a></div>' +
      '<div class="panel-card-body"><div class="design-grid">' + cards + '</div></div></div>';
  }

  function notifsHTML(notifs) {
    if (!notifs.length) {
      return '<div class="empty-state"><div class="glyph">✳</div><h4>No notifications</h4><p>Order updates and studio drops will show up here.</p></div>';
    }
    const icons = { shipping: '→', design: '✎', order: '✓', drop: '✳', info: '✳', payment: '₱', delivery: '✓' };
    return '<div class="panel-card"><div class="panel-card-head"><div><h3>Studio notifications</h3><span class="mono" style="color:var(--muted)">' + notifs.filter(function (n) { return !n.read; }).length + ' unread</span></div>' +
      '<button class="btn btn--sm btn--ghost" data-mark-read>Mark all read</button></div>' +
      '<div class="panel-card-body"><div class="notif-list">' + notifs.map(function (n) {
        return '<div class="notif-row ' + (n.read ? '' : 'unread') + '">' +
          '<div class="notif-icon">' + (icons[n.type] || '✳') + '</div>' +
          '<div class="notif-content"><h4>' + WC.escapeHTML(n.title) + '</h4><p>' + WC.escapeHTML(n.body) + '</p><span class="mono">' + fmtDate(n.at) + (n.email === 'all' ? ' · Studio broadcast' : '') + '</span></div>' +
        '</div>';
      }).join('') + '</div></div></div>';
  }

  function bindPanel(designs) {
    const mark = panelEl.querySelector('[data-mark-read]');
    if (mark) mark.addEventListener('click', function () {
      WC.markNotificationsRead(user.email);
      WCUI.toast('All caught up', 'Notifications marked as read.');
      renderAll();
    });
    panelEl.querySelectorAll('[data-download-design]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const d = WC.getDesign(btn.getAttribute('data-download-design'));
        if (!d) return;
        const a = document.createElement('a');
        a.href = WC.designThumb(d);
        a.download = (d.name || 'inkteegration').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.svg';
        document.body.appendChild(a);
        a.click();
        a.remove();
        WCUI.toast('Design downloaded', 'Saved as a scalable SVG mockup.');
      });
    });
    panelEl.querySelectorAll('[data-delete-design]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-delete-design');
        const d = WC.getDesign(id);
        if (!d) return;
        if (!confirm('Delete “' + d.name + '”? This cannot be undone.')) return;
        WC.deleteDesign(id);
        WCUI.toast('Design deleted', 'The design was removed from your archive.');
        renderAll();
      });
    });
    panelEl.querySelectorAll('[data-request-refund]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-request-refund');
        const order = WC.getOrder(id);
        if (!order || paymentStatus(order) !== 'paid') return;
        if (!confirm('Request a refund for order ' + id + '? The studio will review it.')) return;
        WC.setOrderPaymentStatus(id, 'refund_requested', 'Requested by customer');
        WC.addNotification({
          email: user.email,
          title: 'Refund requested — ' + id,
          body: 'We received your refund request. The studio will review the order and follow up.',
          type: 'payment'
        });
        WCUI.toast('Refund requested', 'The studio will review order ' + id + '.');
        renderAll();
      });
    });
  }

  function renderAll() {
    if (!user) return guestView();
    const orders = WC.getOrders(user.email).slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    const designs = WC.getDesigns(user.email).slice().sort(function (a, b) { return new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt); });
    const notifs = WC.getNotifications(user.email).slice().sort(function (a, b) { return new Date(b.at) - new Date(a.at); });
    const first = user.name.split(' ')[0].toUpperCase();
    titleEl.innerHTML = 'YOUR DESK, <span>' + WC.escapeHTML(first) + '.</span>';
    welcomeEl.textContent = 'Signed in as ' + user.email + ' · member since ' + fmtDate(user.joined || Date.now()) + '.';
    statsEl.style.display = '';
    renderActions();
    renderStats(orders, designs);
    renderTabs(orders, designs, notifs);
    renderPanel(orders, designs, notifs);
  }

  document.addEventListener('wc:auth', function () { setTimeout(function () { location.reload(); }, 350); });

  if (user) {
    const hashTab = (location.hash || '').replace('#', '');
    if (TABS.indexOf(hashTab) >= 0) tab = hashTab;
  }
  renderAll();
})();
