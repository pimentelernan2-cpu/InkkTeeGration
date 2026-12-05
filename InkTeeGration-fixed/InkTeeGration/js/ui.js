/* InkTeeGration — global UI (header, auth, cart, checkout, toasts) */
(function () {
  'use strict';

  const logoMark = '<img src="assets/inkteegration-logo.jpg?v=51" alt="InkTeeGration logo" style="width:100%;height:100%;display:block;object-fit:contain">';

  function userInitials(name) {
    return String(name || 'W').split(' ').map(function (p) { return p[0]; }).join('').slice(0, 2).toUpperCase();
  }

  /* ---------- header / footer ---------- */
  function renderHeader() {
    const mount = document.querySelector('[data-site-header]');
    if (!mount) return;
    const page = document.body.dataset.page || '';
    const user = WC.currentUser();
    const admin = !!user && user.role === 'admin';
    const count = WC.cartCount();
    const hash = (location.hash || '').replace('#', '');
    const links = admin ? [] : [
      { href: 'shop.html', label: 'Shop', key: 'shop' },
      { href: 'studio.html', label: 'Design studio', key: 'studio' },
      { href: 'how-it-works.html', label: 'How it works', key: 'how' },
      { href: 'quality.html', label: 'Print quality', key: 'quality' },
      { href: 'account.html', label: 'Account', key: 'account' }
    ];
    const activeKey = admin && page === 'admin' ? 'admin-' + (hash || 'dashboard') : page;
    mount.innerHTML =
      '<header class="site-header' + (admin ? ' site-header--admin' : '') + '"><div class="wrap">' +
        '<a class="logo" href="' + (admin ? 'admin.html' : 'index.html') + '" aria-label="InkTeeGration home">' +
          '<span class="logo-mark">' + logoMark + '</span>' +
          '<span class="logo-text">InkTee<br>Gration<span>' + (admin ? 'Studio control room' : 'Custom print studio') + '</span></span>' +
        '</a>' +
        (links.length
          ? '<nav class="main-nav' + (admin ? ' main-nav--admin' : '') + '" id="mainNav">' +
              links.map(function (l) {
                return '<a href="' + l.href + '" class="' + (activeKey === l.key ? 'active' : '') + '"' + (l.secondary ? ' data-admin-secondary' : '') + '>' + l.label + '</a>';
              }).join('') +
            '</nav>'
          : '') +
        '<div class="header-actions">' +
          (admin ? '' : '<button class="cart-btn" data-cart-open aria-label="Open cart">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 7H6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="20" r="1.3" fill="currentColor"/><circle cx="18" cy="20" r="1.3" fill="currentColor"/></svg>' +
            '<span class="cart-label">Cart</span><span class="cart-count" data-cart-count>' + count + '</span>' +
          '</button>') +
          (user
            ? '<a class="user-chip' + (admin ? ' user-chip--admin' : '') + '" href="' + (admin ? 'admin.html' : 'account.html') + '" title="' + (admin ? 'Admin dashboard' : 'Account') + ' — ' + WC.escapeHTML(user.email) + '"><span class="user-avatar">' + userInitials(user.name) + '</span><span class="user-name">' + WC.escapeHTML(user.name.split(' ')[0]) + '</span></a>'
            : '<button class="btn btn--sm" data-auth-open>Sign in</button>') +
          '<button class="menu-toggle" data-menu-toggle aria-label="Menu">☰</button>' +
        '</div>' +
      '</div></header>';

    const toggle = mount.querySelector('[data-menu-toggle]');
    if (!links.length && toggle) toggle.classList.add('hidden');
    if (toggle && links.length) {
      toggle.addEventListener('click', function () {
        mount.querySelector('.main-nav').classList.toggle('open');
      });
    }
  }

  function renderFooter() {
    const mount = document.querySelector('[data-site-footer]');
    if (!mount) return;
    const settings = WC.getSettings();
    mount.innerHTML =
      '<footer class="site-footer"><div class="wrap">' +
        '<div class="footer-main">' +
          '<div class="footer-brand">' +
            '<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px"><span class="logo-mark" style="width:44px;height:44px"><img src="assets/inkteegration-logo.jpg?v=51" alt="InkTeeGration logo" style="width:100%;height:100%;display:block;object-fit:contain"></span><div class="logo-text" style="color:var(--paper)">INKTEE<br>GRATION</div></div>' +
            '<p>Small-batch garment printing for people with something to say. Drawn, printed, and checked by humans in ' + WC.escapeHTML(settings.address || 'Manila, Philippines') + '.</p>' +
            (settings.announcement ? '<p class="mono" style="margin-top:12px;color:var(--acid)">' + WC.escapeHTML(settings.announcement) + '</p>' : '') +
            '<p class="mono" style="margin-top:22px;color:rgba(242,239,230,0.45)">' + WC.escapeHTML(settings.hours || 'Mon–Sat · 9AM–6PM PHT') + '<br>' + WC.escapeHTML(settings.supportEmail || 'hello@inkteegration.studio') + '</p>' +
          '</div>' +
          '<div class="footer-col"><h4>Make</h4>' +
            '<a href="studio.html">Design studio</a><a href="shop.html">Blank catalog</a><a href="how-it-works.html">How it works</a><a href="account.html">Saved designs</a>' +
          '</div>' +
          '<div class="footer-col"><h4>Orders</h4>' +
            '<a href="account.html#orders">Track an order</a><a href="account.html#orders">Order history</a><a href="account.html#notifications">Notifications</a><a href="quality.html">Print quality</a>' +
          '</div>' +
          '<div class="footer-col"><h4>Studio</h4>' +
            '<a href="admin.html">Admin dashboard</a><a href="how-it-works.html">Pricing</a><a href="index.html">About</a><a href="index.html">Contact</a>' +
          '</div>' +
        '</div>' +
        '<div class="footer-bottom"><span>© 2026 InkTeeGration Print Co. All signals reserved. · <a href="terms.html">Terms</a> · <a href="terms.html#privacy">Privacy</a></span>' +
          '<span>Prototype · data lives in your browser</span></div>' +
      '</div></footer>';
  }

  /* ---------- toast ---------- */
  function toast(title, message, kind) {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      document.body.appendChild(stack);
    }
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<div style="font-size:13px;line-height:1">' + (kind === 'warn' ? '⚠' : kind === 'cart' ? '🛒' : '✳') + '</div>' +
      '<div><strong>' + WC.escapeHTML(title) + '</strong>' + WC.escapeHTML(message) + '</div>';
    stack.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 260);
    }, 3800);
  }

  /* ---------- auth ---------- */
  function buildAuth() {
    if (document.getElementById('authOverlay')) return;
    const el = document.createElement('div');
    el.className = 'overlay auth-modal';
    el.id = 'authOverlay';
    el.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-label="Sign in">' +
        '<div class="modal-head"><div><h3 data-auth-title>Welcome back</h3><div class="mono">Your design desk awaits</div></div><button class="modal-close" data-auth-close>✕</button></div>' +
        '<div class="auth-tabs"><button data-auth-tab="signin" class="active">Sign in</button><button data-auth-tab="signup">Create account</button></div>' +
        '<form class="auth-form" data-auth-form="signin">' +
          '<div class="field"><label>Email</label><input class="input" type="email" name="email" placeholder="you@example.com" required autocomplete="email"></div>' +
          '<div class="field"><label>Password</label><input class="input" type="password" name="password" placeholder="••••••••" required autocomplete="current-password"></div>' +
          '<button class="btn btn--accent btn--block" type="submit">Sign in →</button>' +
        '</form>' +
        '<form class="auth-form hidden" data-auth-form="signup">' +
          '<div class="field"><label>Name</label><input class="input" type="text" name="name" placeholder="Your name" required autocomplete="name"></div>' +
          '<div class="field"><label>Email</label><input class="input" type="email" name="email" placeholder="you@example.com" required autocomplete="email"></div>' +
          '<div class="field"><label>Password</label><input class="input" type="password" name="password" placeholder="At least 6 characters" required minlength="6" autocomplete="new-password"></div>' +
          '<label class="check auth-terms"><input type="checkbox" name="terms" required><span>I agree to the <a href="terms.html" target="_blank" rel="noopener">Terms &amp; Conditions</a> and <a href="terms.html#privacy" target="_blank" rel="noopener">Privacy Policy</a>.</span></label>' +
          '<button class="btn btn--accent btn--block" type="submit">Create account →</button>' +
          '<p class="panel-note">New accounts start as customers. Your designs, orders, and receipts stay in this browser.</p>' +
        '</form>' +
        '<div class="hidden" data-auth-error style="margin-top:14px;font-family:var(--mono);font-size:10px;color:var(--orange-dark)"></div>' +
      '</div>';
    document.body.appendChild(el);

    el.addEventListener('click', function (e) {
      if (e.target === el || e.target.closest('[data-auth-close]')) closeAuth();
    });
    el.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const mode = btn.getAttribute('data-auth-tab');
        el.querySelectorAll('[data-auth-tab]').forEach(function (b) { b.classList.toggle('active', b === btn); });
        el.querySelectorAll('[data-auth-form]').forEach(function (f) {
          f.classList.toggle('hidden', f.getAttribute('data-auth-form') !== mode);
        });
        el.querySelector('[data-auth-title]').textContent = mode === 'signup' ? 'Join the studio' : 'Welcome back';
        const err = el.querySelector('[data-auth-error]');
        err.classList.add('hidden');
      });
    });
    el.querySelector('[data-auth-form="signin"]').addEventListener('submit', function (e) {
      e.preventDefault();
      const form = e.target;
      const result = WC.signIn(form.email.value, form.password.value);
      if (!result.ok) return authError(result.error);
      authDone(result.user);
    });
    el.querySelector('[data-auth-form="signup"]').addEventListener('submit', function (e) {
      e.preventDefault();
      const form = e.target;
      const result = WC.signUp(form.name.value, form.email.value, form.password.value, !!(form.terms && form.terms.checked));
      if (!result.ok) return authError(result.error);
      authDone(result.user);
    });
  }
  function authError(message) {
    const el = document.getElementById('authOverlay');
    if (!el) return;
    const err = el.querySelector('[data-auth-error]');
    err.textContent = message;
    err.classList.remove('hidden');
  }
  function openAuth(mode) {
    buildAuth();
    const el = document.getElementById('authOverlay');
    el.classList.add('open');
    document.body.classList.add('no-scroll');
    if (mode === 'signup') el.querySelector('[data-auth-tab="signup"]').click();
    setTimeout(function () {
      const first = el.querySelector('.auth-form:not(.hidden) input');
      if (first) first.focus();
    }, 120);
  }
  function closeAuth() {
    const el = document.getElementById('authOverlay');
    if (el) el.classList.remove('open');
    if (!document.querySelector('.drawer.open')) document.body.classList.remove('no-scroll');
  }
  function authDone(user) {
    closeAuth();
    renderHeader();
    toast('Signed in', 'Welcome, ' + user.name.split(' ')[0] + '.');
    document.dispatchEvent(new CustomEvent('wc:auth', { detail: user }));
    if (user.role === 'admin' && /admin\.html/.test(location.pathname)) {
      setTimeout(function () { location.reload(); }, 300);
    }
  }

  /* ---------- cart ---------- */
  function lineThumb(line) {
    if (line.thumb) return line.thumb;
    if (line.design) return WC.designThumb(line.design);
    return WC.productThumb(line.productId, line.color);
  }
  function cartItemHTML(line) {
    const design = line.design || {};
    const sides = WC.getSides(design);
    const selected = line.selected !== false;
    return '<div class="cart-item' + (selected ? '' : ' is-unselected') + '" data-line="' + line.id + '">' +
      '<label class="cart-select"><input type="checkbox" data-cart-select aria-label="Select ' + WC.escapeHTML(line.name) + '"' + (selected ? ' checked' : '') + '></label>' +
      '<div class="cart-thumb"><img src="' + lineThumb(line) + '" alt=""></div>' +
      '<div class="cart-item-info"><h4>' + WC.escapeHTML(line.name) + '</h4>' +
        '<span class="mono">' + WC.escapeHTML(WC.colorOf(line.color).name) + ' / ' + WC.escapeHTML(line.size) + '<br>' +
        (sides.length ? sides.length + ' print side' + (sides.length > 1 ? 's' : '') : 'Blank garment') + '</span>' +
        '<div class="cart-item-qty"><button data-cart-minus aria-label="Decrease">−</button><span>' + line.qty + '</span><button data-cart-plus aria-label="Increase">+</button></div>' +
      '</div>' +
      '<div class="cart-item-right"><span class="line-price">' + WC.money(line.unit * line.qty) + '</span><button class="cart-remove" data-cart-remove>Remove</button></div>' +
    '</div>';
  }
  function renderCart() {
    const items = WC.getCart();
    const user = WC.currentUser();
    const selectedItems = items.filter(function (line) { return line.selected !== false; });
    const selectedCount = selectedItems.length;
    const wrap = document.getElementById('cartItems');
    if (!wrap) return;
    const scrollTop = wrap.scrollTop;
    if (!items.length) {
      wrap.innerHTML = user
        ? '<div class="empty-state" style="border:none;padding:40px 10px">' +
          '<div class="glyph">◌</div><h4>Nothing loaded yet</h4><p>Pick a blank, add a print, and your cart fills up fast.</p>' +
          '<a href="studio.html" class="btn btn--accent btn--sm" style="margin-top:10px">Open the studio</a></div>'
        : '<div class="empty-state" style="border:none;padding:40px 10px">' +
          '<div class="glyph">◌</div><h4>Sign in to start a cart</h4><p>Your cart is saved to your account, so sign in before adding a design.</p>' +
          '<button class="btn btn--accent btn--sm" data-auth-open style="margin-top:10px">Sign in →</button></div>';
    } else {
      const allSelected = selectedCount === items.length;
      wrap.innerHTML =
        '<div class="cart-select-bar">' +
          '<label class="cart-check"><input type="checkbox" data-cart-all' + (allSelected ? ' checked' : '') + '> <span>Select all</span></label>' +
          '<span class="mono" data-cart-selected-count>' + selectedCount + ' of ' + items.length + ' selected</span>' +
        '</div>' +
        '<div class="cart-items">' + items.map(cartItemHTML).join('') + '</div>';
      const allBox = wrap.querySelector('[data-cart-all]');
      if (allBox) allBox.indeterminate = selectedCount > 0 && !allSelected;
    }
    const totals = WC.cartTotals(true);
    const sub = document.getElementById('cartSubtotal');
    const ship = document.getElementById('cartShipping');
    const grand = document.getElementById('cartGrand');
    if (sub) sub.textContent = WC.money(totals.subtotal);
    if (ship) ship.textContent = totals.shipping ? WC.money(totals.shipping) : 'FREE';
    if (grand) grand.textContent = WC.money(totals.total);
    const linecount = document.querySelector('[data-cart-linecount]');
    if (linecount) linecount.textContent = items.length + ' item' + (items.length === 1 ? '' : 's') + (items.length && selectedCount < items.length ? ' · ' + selectedCount + ' selected' : '');
    const checkout = document.getElementById('cartCheckout');
    if (checkout) {
      checkout.disabled = !selectedCount;
      checkout.textContent = !items.length ? 'Checkout →' : (selectedCount ? 'Checkout ' + selectedCount + ' item' + (selectedCount === 1 ? '' : 's') + ' →' : 'Select an item →');
    }
    const count = document.querySelector('[data-cart-count]');
    if (count) count.textContent = WC.cartCount();
    wrap.scrollTop = scrollTop;
  }
  function buildCart() {
    if (document.getElementById('cartDrawer')) return;
    const scrim = document.createElement('div');
    scrim.className = 'drawer-scrim';
    scrim.id = 'cartScrim';
    const drawer = document.createElement('aside');
    drawer.className = 'drawer';
    drawer.id = 'cartDrawer';
    drawer.setAttribute('aria-label', 'Shopping cart');
    drawer.innerHTML =
      '<div class="drawer-head"><div><h3>Your cart</h3><div class="mono" style="color:var(--muted)" data-cart-linecount>0 items</div></div><button class="modal-close" data-cart-close>✕</button></div>' +
      '<div class="drawer-body" id="cartItems"></div>' +
      '<div class="drawer-foot">' +
        '<div class="cart-totals"><div class="cart-total-row"><span>Subtotal</span><span id="cartSubtotal">₱0.00</span></div>' +
        '<div class="cart-total-row"><span>Shipping</span><span id="cartShipping">FREE</span></div>' +
        '<div class="cart-total-row grand"><span>Total</span><span id="cartGrand">₱0.00</span></div></div>' +
        '<button class="btn btn--accent btn--block" id="cartCheckout" data-checkout>Checkout →</button>' +
        '<p class="ship-note">Free shipping over ₱2,500. Demo checkout — no real payment is taken.</p>' +
      '</div>';
    document.body.appendChild(scrim);
    document.body.appendChild(drawer);

    scrim.addEventListener('click', closeCart);
    drawer.querySelector('[data-cart-close]').addEventListener('click', closeCart);
    drawer.addEventListener('click', function (e) {
      const item = e.target.closest('.cart-item');
      if (!item) return;
      const id = item.getAttribute('data-line');
      const line = WC.getCart().find(function (l) { return l.id === id; });
      if (!line) return;
      if (e.target.closest('[data-cart-plus]')) { WC.updateCartQty(id, line.qty + 1); renderCart(); }
      if (e.target.closest('[data-cart-minus]')) { WC.updateCartQty(id, line.qty - 1); renderCart(); }
      if (e.target.closest('[data-cart-remove]')) {
        WC.removeCartLine(id); renderCart();
        toast('Removed', 'The item is out of your cart.');
      }
    });
    drawer.addEventListener('change', function (e) {
      if (e.target.matches('[data-cart-select]')) {
        const item = e.target.closest('.cart-item');
        if (item) WC.setCartLineSelected(item.getAttribute('data-line'), e.target.checked);
      } else if (e.target.matches('[data-cart-all]')) {
        WC.setAllCartSelected(e.target.checked);
      }
    });
    drawer.querySelector('[data-checkout]').addEventListener('click', function () {
      const selected = WC.getCart().filter(function (line) { return line.selected !== false; });
      if (!selected.length) return;
      closeCart();
      openCheckout();
    });
    document.addEventListener('wc:cart', renderCart);
  }
  function openCart() {
    buildCart();
    renderCart();
    document.getElementById('cartDrawer').classList.add('open');
    document.getElementById('cartScrim').classList.add('open');
    document.body.classList.add('no-scroll');
  }
  function closeCart() {
    const drawer = document.getElementById('cartDrawer');
    if (drawer) drawer.classList.remove('open');
    const scrim = document.getElementById('cartScrim');
    if (scrim) scrim.classList.remove('open');
    if (!document.querySelector('.overlay.open')) document.body.classList.remove('no-scroll');
  }

  /* ---------- checkout ---------- */
  const PAYMENT_METHODS = [
    { value: 'Card', hint: 'Visa / Mastercard' },
    { value: 'GCash', hint: 'Philippine e-wallet' },
    { value: 'Maya', hint: 'Philippine e-wallet' },
    { value: 'Bank transfer', hint: 'BDO / BPI / others' },
    { value: 'COD', hint: 'Cash on Delivery' }
  ];
  function payMethodOptions() {
    return PAYMENT_METHODS.map(function (method, i) {
      return '<label class="pay-method"><input type="radio" name="payMethod" value="' + method.value + '"' + (i === 0 ? ' checked' : '') + '>' +
        '<span><strong>' + method.value + '</strong><small>' + method.hint + '</small></span></label>';
    }).join('');
  }
  function paymentFieldsHTML(method) {
    if (method === 'GCash' || method === 'Maya') {
      return '<div class="pay-instructions"><strong>' + method + ' e-wallet</strong>Enter the mobile number linked to your ' + method + ' account. We will send a payment request after you place the order.</div>' +
        '<div class="form-grid"><div class="field full"><label>' + method + ' number</label><input class="input" name="wallet" type="tel" inputmode="tel" placeholder="0917 123 4567" pattern="[0-9+ ]{10,16}" maxlength="16" required></div></div>';
    }
    if (method === 'Bank transfer') {
      return '<div class="pay-instructions"><strong>Bank transfer</strong>BDO · InkTeeGration Print Co. · 0012 3456 7890<br>BPI · InkTeeGration Print Co. · 1234 5678 9012<br>Use your order number as the transfer note. Payment is verified before production.</div>' +
        '<div class="form-grid"><div class="field"><label>Bank</label><select class="select" name="bank" required><option>BDO</option><option>BPI</option><option>UnionBank</option><option>Metrobank</option></select></div>' +
        '<div class="field"><label>Reference / account name</label><input class="input" name="bankRef" placeholder="Last 6 digits or sender name" required></div></div>';
    }
    if (method === 'COD') {
      return '<div class="pay-instructions"><strong>Cash on Delivery</strong>Pay the courier when your order arrives. COD orders are confirmed by phone or email before production.</div>' +
        '<p class="panel-note">No card or e-wallet needed. Please keep your number reachable for the courier.</p>';
    }
    return '<div class="form-grid">' +
      '<div class="field full"><label>Card number</label><input class="input" name="card" placeholder="4242 4242 4242 4242" required inputmode="numeric" value="4242 4242 4242 4242"></div>' +
      '<div class="card-row full" style="grid-column:1/-1;display:grid;grid-template-columns:1fr 90px"><div class="field"><label>Expiry</label><input class="input" name="exp" placeholder="12/28" required value="12/28"></div>' +
      '<div class="field"><label>CVC</label><input class="input" name="cvc" placeholder="123" required value="123"></div></div>' +
      '<p class="panel-note" style="grid-column:1/-1">Demo card only. No real card details are sent or stored.</p>' +
    '</div>';
  }
  function updateCheckoutSubmit(overlay, method, total) {
    const btn = overlay.querySelector('#checkoutSubmit');
    if (btn) btn.textContent = (method === 'COD' ? 'Place COD order ' : method === 'Bank transfer' ? 'Place bank transfer order ' : 'Pay ') + WC.money(total) + ' →';
  }
  function openCheckout() {
    if (!WC.currentUser()) {
      closeCart();
      toast('Sign in to checkout', 'Your cart is tied to your account. Sign in to continue.', 'warn');
      openAuth();
      return;
    }
    const items = WC.getCart().filter(function (line) { return line.selected !== false; });
    if (!items.length) {
      toast('Select an item', 'Choose at least one design before checking out.', 'warn');
      return;
    }
    let overlay = document.getElementById('checkoutOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'overlay';
      overlay.id = 'checkoutOverlay';
      overlay.innerHTML =
        '<div class="modal modal--wide">' +
          '<div class="modal-head"><div><h3>Checkout</h3><div class="mono" data-checkout-sub>Card · GCash · Maya · bank transfer · COD</div></div><button class="modal-close" data-checkout-close>✕</button></div>' +
          '<div id="checkoutBody"></div>' +
        '</div>';
      document.body.appendChild(overlay);
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay || e.target.closest('[data-checkout-close]')) closeCheckout();
      });
    }
    const user = WC.currentUser();
    const totals = WC.cartTotals(true);
    overlay.querySelector('#checkoutBody').innerHTML =
      '<div class="checkout-summary">' +
        '<div class="row"><span>' + totals.qty + ' garment' + (totals.qty > 1 ? 's' : '') + ' · ' + items.length + ' line' + (items.length > 1 ? 's' : '') + '</span><span>' + WC.money(totals.subtotal) + '</span></div>' +
        '<div class="row"><span>Shipping</span><span>' + (totals.shipping ? WC.money(totals.shipping) : 'FREE') + '</span></div>' +
        '<div class="row total"><span>Total</span><span>' + WC.money(totals.total) + '</span></div>' +
      '</div>' +
      '<p class="panel-note" style="margin:-6px 0 16px">Only the selected cart items are included. Unselected items stay in your cart.</p>' +
      '<form id="checkoutForm" class="auth-form">' +
        '<div class="form-grid">' +
          '<div class="field"><label>Full name</label><input class="input" name="name" required value="' + WC.escapeHTML(user ? user.name : '') + '"></div>' +
          '<div class="field"><label>Email</label><input class="input" type="email" name="email" required value="' + WC.escapeHTML(user ? user.email : '') + '"></div>' +
          '<div class="field full"><label>Street address</label><input class="input" name="line1" placeholder="123 Ayala Ave" required></div>' +
          '<div class="field"><label>City</label><input class="input" name="city" placeholder="Quezon City" required></div>' +
          '<div class="field"><label>Province / region</label><input class="input" name="state" required maxlength="40" placeholder="Metro Manila"></div>' +
          '<div class="field"><label>Postal code</label><input class="input" name="zip" required maxlength="10" placeholder="1100"></div>' +
          '<div class="field"><label>Country</label><input class="input" name="country" value="Philippines" required></div>' +
        '</div>' +
        '<div style="border-top:1px dashed rgba(16,16,16,.3);margin:4px 0;padding-top:16px" class="mono">Payment method</div>' +
        '<div class="pay-methods">' + payMethodOptions() + '</div>' +
        '<div class="pay-fields" id="payFields">' + paymentFieldsHTML('Card') + '</div>' +
        '<label class="check"><input type="checkbox" required> I approve the final design and understand custom pieces are non-returnable unless misprinted.</label>' +
        '<button class="btn btn--accent btn--block" id="checkoutSubmit" type="submit">Pay ' + WC.money(totals.total) + ' →</button>' +
        '<p class="panel-note">Demo checkout only. Orders and payment references are stored in this browser.</p>' +
      '</form>';
    const checkoutForm = overlay.querySelector('#checkoutForm');
    const payFields = overlay.querySelector('#payFields');
    checkoutForm.querySelectorAll('input[name="payMethod"]').forEach(function (input) {
      input.addEventListener('change', function () {
        if (!input.checked) return;
        payFields.innerHTML = paymentFieldsHTML(input.value);
        updateCheckoutSubmit(overlay, input.value, totals.total);
      });
    });
    checkoutForm.addEventListener('submit', submitCheckout);
    updateCheckoutSubmit(overlay, 'Card', totals.total);
    overlay.classList.add('open');
    document.body.classList.add('no-scroll');
  }
  function closeCheckout() {
    const overlay = document.getElementById('checkoutOverlay');
    if (overlay) overlay.classList.remove('open');
    if (!document.querySelector('.drawer.open')) document.body.classList.remove('no-scroll');
  }
  function submitCheckout(e) {
    e.preventDefault();
    const form = e.target;
    const allItems = WC.getCart();
    const items = allItems.filter(function (line) { return line.selected !== false; });
    if (!items.length) return;
    const method = (form.payMethod && form.payMethod.value) || 'Card';
    const payment = { method: method, reference: 'TXN-' + Date.now().toString(36).toUpperCase() };
    let paymentStatus = 'paid';
    if (method === 'GCash' || method === 'Maya') {
      const account = form.wallet.value.trim();
      payment.account = account;
      payment.last4 = account.replace(/\D/g, '').slice(-4);
      payment.reference = method.toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
      paymentStatus = 'pending';
    } else if (method === 'Bank transfer') {
      payment.bank = form.bank.value;
      payment.account = form.bankRef.value.trim();
      payment.reference = 'BANK-' + Date.now().toString(36).toUpperCase();
      paymentStatus = 'pending';
    } else if (method === 'COD') {
      payment.reference = 'COD-' + Date.now().toString(36).toUpperCase();
      paymentStatus = 'pending';
    } else {
      payment.last4 = (form.card.value.replace(/\s/g, '').slice(-4) || '4242');
    }
    const order = WC.createOrder({
      email: form.email.value.trim().toLowerCase(),
      name: form.name.value.trim(),
      items: items,
      address: { line1: form.line1.value, city: form.city.value, state: form.state.value, zip: form.zip.value, country: form.country.value },
      payment: payment,
      paymentStatus: paymentStatus
    });
    items.forEach(function (line) {
      if (line.designId) {
        const design = WC.getDesign(line.designId);
        if (design) { design.status = 'pending'; WC.saveDesign(design); }
      }
    });
    WC.addNotification({
      email: order.email, title: 'Order received — ' + order.id,
      body: method === 'COD'
        ? 'We have your order. We will confirm it before production begins. Pay the courier when it arrives.'
        : order.paymentStatus === 'pending'
        ? 'We have your order. We will verify your ' + method + ' payment before production begins.'
        : 'We have your order. Design review starts within one business day.', type: 'order'
    });
    const remaining = allItems.filter(function (line) { return line.selected === false; });
    WC.write(WC.KEYS.cart, remaining);
    document.dispatchEvent(new CustomEvent('wc:cart', { detail: remaining }));
    renderHeader();
    const body = document.getElementById('checkoutBody');
    const pay = WC.paymentSummary(order.payment, order.paymentStatus);
    const pendingCopy = method === 'COD'
      ? 'Your order is saved. Pay the courier when it arrives. '
      : method === 'Bank transfer'
      ? 'Your order is saved and your bank transfer is waiting for verification. '
      : order.paymentStatus === 'pending'
      ? 'Your order is saved and your payment is waiting for verification. '
      : 'Your design is queued for approval, then it heads to the presses. ';
    const statusCopy = method === 'COD' ? 'Pay on delivery' : order.paymentStatus === 'pending' ? 'Awaiting verification' : 'Paid';
    body.innerHTML =
      '<div class="success-icon">✓</div>' +
      '<h3 style="font-size:32px;margin-bottom:8px">Order ' + order.id + ' confirmed.</h3>' +
      '<p style="font-size:13px;color:var(--muted);max-width:420px;line-height:1.6">Thanks, ' + WC.escapeHTML(order.name.split(' ')[0]) + '. ' + pendingCopy + 'A receipt is ready below.</p>' +
      '<div class="checkout-summary" style="margin-top:20px">' +
        '<div class="row"><span>Order total</span><span>' + WC.money(order.total) + '</span></div>' +
        '<div class="row"><span>Payment</span><span>' + WC.escapeHTML(pay.detail) + '</span></div>' +
        '<div class="row"><span>Status</span><span>' + statusCopy + '</span></div>' +
        '<div class="row"><span>Ship to</span><span>' + WC.escapeHTML(order.address.city) + ', ' + WC.escapeHTML(order.address.state) + '</span></div>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button class="btn btn--ghost" onclick="WC.openReceipt(WC.getOrder(\'' + order.id + '\'))">Receipt</button>' +
        '<a class="btn btn--accent" href="account.html#orders">Track order →</a>' +
      '</div>';
    document.dispatchEvent(new CustomEvent('wc:order', { detail: order }));
    toast('Order placed', order.id + ' is in the queue.');
  }

  /* ---------- boot ---------- */
  /* ---------- password show / hide (eye icon) ---------- */
  const EYE_OPEN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a19.8 19.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.9 10.9 0 0 1 12 5c7 0 11 7 11 7a19.7 19.7 0 0 1-3.17 4.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  function enhancePasswordFields(root) {
    (root || document).querySelectorAll('input[type="password"]:not([data-eye])').forEach(function (input) {
      input.setAttribute('data-eye', '1');
      const wrap = document.createElement('div');
      wrap.className = 'password-wrap';
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'password-eye';
      btn.setAttribute('aria-label', 'Show password');
      btn.setAttribute('aria-pressed', 'false');
      btn.title = 'Show password';
      btn.innerHTML = EYE_OPEN;
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      btn.addEventListener('click', function () {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = show ? EYE_OFF : EYE_OPEN;
        btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        btn.setAttribute('aria-pressed', show ? 'true' : 'false');
        btn.title = show ? 'Hide password' : 'Show password';
        input.focus();
      });
      wrap.appendChild(btn);
    });
  }
  function watchPasswordFields() {
    enhancePasswordFields(document);
    if (!window.MutationObserver) return;
    let queued = false;
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; enhancePasswordFields(document); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  function boot() {
    renderHeader();
    renderFooter();
    buildAuth();
    buildCart();
    renderCart();
    watchPasswordFields();

    window.addEventListener('hashchange', renderHeader);
    window.addEventListener('wc:tabchange', renderHeader);

    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-auth-open]')) { e.preventDefault(); openAuth(); }
      if (e.target.closest('[data-open-auth]')) { e.preventDefault(); openAuth(e.target.closest('[data-open-auth]').getAttribute('data-open-auth')); }
      if (e.target.closest('[data-cart-open]')) { e.preventDefault(); openCart(); }
      if (e.target.closest('[data-receipt]')) {
        e.preventDefault();
        const id = e.target.closest('[data-receipt]').getAttribute('data-receipt');
        if (!WC.openReceipt(WC.getOrder(id))) toast('Popup blocked', 'Allow popups to open the receipt.', 'warn');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      closeAuth(); closeCart(); closeCheckout();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.WCUI = {
    renderHeader: renderHeader, openAuth: openAuth, closeAuth: closeAuth,
    openCart: openCart, closeCart: closeCart, openCheckout: openCheckout,
    toast: toast, lineThumb: lineThumb, enhancePasswordFields: enhancePasswordFields
  };
})();
