/* InkTeeGration — shared data layer */
(function () {
  'use strict';

  const KEYS = {
    products: 'wc_products_v2',
    users: 'wc_users_v2',
    session: 'wc_session_v2',
    designs: 'wc_designs_v2',
    orders: 'wc_orders_v2',
    cart: 'wc_cart_v2',
    cartOwner: 'wc_cart_owner_v2',
    notifs: 'wc_notifs_v2',
    inventory: 'wc_inventory_v2',
    seed: 'wc_seed_v2',
    settings: 'wc_settings_v2',
    activity: 'wc_activity_v2',
    currency: 'wc_currency_v2',
    palette: 'wc_palette_v2',
    customColors: 'wc_colorways_v2'
  };

  const STATUS_FLOW = ['received', 'approved', 'production', 'printing', 'shipped', 'delivered'];
  const STATUS_LABELS = {
    received: 'Order received',
    approved: 'Design approved',
    production: 'In production',
    printing: 'Printing',
    shipped: 'Shipped',
    delivered: 'Delivered',
    cancelled: 'Cancelled'
  };

  const COLORS = {
    bone:    { name: 'Bone', hex: '#e9e3d3' },
    ink:     { name: 'Ink', hex: '#1a1a18' },
    orange:  { name: 'Blaze', hex: '#ff4a1c' },
    moss:    { name: 'Moss', hex: '#5f6b4f' },
    sky:     { name: 'Sky', hex: '#aecddb' },
    oxblood: { name: 'Oxblood', hex: '#6e2b25' },
    acid:    { name: 'Acid', hex: '#d9ff43' },
    clay:    { name: 'Clay', hex: '#c47a52' },
    natural: { name: 'Natural', hex: '#dccfae' },
    white:   { name: 'White', hex: '#f7f5ee' },
    navy:    { name: 'Navy', hex: '#24324a' },
    forest:  { name: 'Forest', hex: '#2f4a3a' },
    maroon:  { name: 'Maroon', hex: '#6b2737' },
    sand:    { name: 'Sand', hex: '#d8c4a0' },
    charcoal:{ name: 'Charcoal', hex: '#3f4348' },
    lilac:   { name: 'Lilac', hex: '#c8b7d9' },
    gold:    { name: 'Gold', hex: '#d4a017' },
    teal:    { name: 'Teal', hex: '#2f7a78' },
    coral:   { name: 'Coral', hex: '#e2725b' },
    mint:    { name: 'Mint', hex: '#a9d6c3' },
    cobalt:  { name: 'Cobalt', hex: '#2e5fa3' },
    mustard: { name: 'Mustard', hex: '#c99a2e' },
    blush:   { name: 'Blush', hex: '#e6b7b2' },
    pink:    { name: 'Pink', hex: '#e7a6b8' },
    purple:  { name: 'Purple', hex: '#7b5aa6' },
    grey:    { name: 'Grey', hex: '#8a8d91' },
    ash:     { name: 'Ash Grey', hex: '#c9c9c4' }
  };

  /* Typefaces available to the studio. These are also used when the data
     layer rasterises a design for thumbnails and the 3D print texture. */
  const TEXT_FONTS = {
    'Archivo': "'Archivo', 'Arial Black', sans-serif",
    'Bebas Neue': "'Bebas Neue', 'Arial Narrow', sans-serif",
    'Anton': "'Anton', 'Arial Black', sans-serif",
    'Montserrat': "'Montserrat', 'Helvetica Neue', sans-serif",
    'Oswald': "'Oswald', 'Arial Narrow', sans-serif",
    'DM Serif Display': "'DM Serif Display', Georgia, serif",
    'Playfair Display': "'Playfair Display', Georgia, serif",
    'Space Mono': "'Space Mono', 'Courier New', monospace",
    'Caveat': "'Caveat', 'Comic Sans MS', cursive",
    'Permanent Marker': "'Permanent Marker', 'Comic Sans MS', cursive",
    'Arial Black': "'Arial Black', Arial, sans-serif",
    'Impact': "Impact, 'Arial Black', sans-serif",
    'Georgia': "Georgia, 'Times New Roman', serif",
    'Trebuchet MS': "'Trebuchet MS', Tahoma, sans-serif"
  };
  const TEXT_FONT_WEIGHTS = {
    'Bebas Neue': '400', 'Anton': '400', 'DM Serif Display': '400',
    'Caveat': '700', 'Permanent Marker': '400', 'Playfair Display': '700'
  };
  const INK_COLORS = [
    { name: 'Ink', hex: '#101010' },
    { name: 'Paper', hex: '#f7f5ee' },
    { name: 'Blaze', hex: '#ff4a1c' },
    { name: 'Acid', hex: '#d9ff43' },
    { name: 'Gold', hex: '#d4a017' },
    { name: 'Teal', hex: '#2f7a78' },
    { name: 'Navy', hex: '#24324a' },
    { name: 'Maroon', hex: '#6b2737' },
    { name: 'Forest', hex: '#2f4a3a' },
    { name: 'Lilac', hex: '#c8b7d9' }
  ];

  const PRODUCTS = [
    {
      id: 'tee', name: 'Signal Tee', category: 'Tees', type: 'tee', price: 690,
      desc: '240gsm heavyweight cotton. Boxy fit, double-stitched hem.',
      tag: 'Best seller', active: true,
      colors: ['bone', 'white', 'ink', 'orange', 'coral', 'moss', 'sky', 'navy', 'forest', 'maroon', 'pink', 'purple', 'grey', 'ash'],
      sizes: ['S', 'M', 'L', 'XL', '2XL'],
      views: ['front', 'back', 'left', 'right'],
      print: {
        front: { top: 26, left: 30, width: 40, height: 44 },
        back:  { top: 26, left: 30, width: 40, height: 44 },
        left:  { top: 31, left: 9,  width: 13, height: 22 },
        right: { top: 31, left: 78, width: 13, height: 22 }
      }
    },
    {
      id: 'hoodie', name: 'Boxy Hoodie', category: 'Hoodies', type: 'hoodie', price: 1490,
      desc: '420gsm brushed fleece. Drop shoulder, double-lined hood.',
      tag: 'Heavyweight', active: true,
      colors: ['bone', 'ink', 'oxblood', 'acid', 'navy', 'forest', 'sand', 'teal', 'mint', 'mustard', 'pink', 'purple', 'grey', 'ash'],
      sizes: ['S', 'M', 'L', 'XL', '2XL'],
      views: ['front', 'back', 'left', 'right'],
      print: {
        front: { top: 36, left: 32, width: 36, height: 28 },
        back:  { top: 33, left: 32, width: 36, height: 33 },
        left:  { top: 31, left: 10, width: 12, height: 22 },
        right: { top: 31, left: 78, width: 12, height: 22 }
      }
    },
    {
      id: 'cap', name: 'Studio Cap', category: 'Headwear', type: 'cap', price: 590,
      desc: 'Washed cotton six-panel. Low crown, brass slider closure.',
      tag: 'New drop', active: true,
      colors: ['bone', 'ink', 'orange', 'moss', 'sky', 'cobalt', 'sand', 'maroon', 'gold', 'white', 'pink', 'purple', 'grey', 'ash'],
      sizes: ['One size'],
      views: ['front'],
      print: {
        front: { top: 37, left: 34, width: 32, height: 17 }
      }
    },
    {
      id: 'tote', name: 'Canvas Tote', category: 'Bags', type: 'tote', price: 390,
      desc: '12oz natural canvas. Reinforced handles, interior pocket.',
      tag: 'Everyday', active: true,
      colors: ['natural', 'ink', 'orange', 'coral', 'forest', 'navy', 'maroon', 'teal', 'sand', 'gold', 'pink', 'purple', 'grey', 'ash'],
      sizes: ['One size'],
      views: ['front', 'back'],
      print: {
        front: { top: 36, left: 27, width: 46, height: 42 },
        back:  { top: 36, left: 27, width: 46, height: 42 }
      }
    },
    {
      id: 'long', name: 'Long Sleeve', category: 'Tees', type: 'long', price: 890,
      desc: '220gsm organic cotton. Ribbed cuffs, slim-but-not-tight cut.',
      tag: 'Core', active: true,
      colors: ['bone', 'ink', 'clay', 'sky', 'navy', 'forest', 'lilac', 'white', 'mint', 'blush', 'pink', 'purple', 'grey', 'ash'],
      sizes: ['S', 'M', 'L', 'XL'],
      views: ['front', 'back', 'left', 'right'],
      print: {
        front: { top: 27, left: 32, width: 36, height: 42 },
        back:  { top: 27, left: 32, width: 36, height: 42 },
        left:  { top: 31, left: 8,  width: 12, height: 22 },
        right: { top: 31, left: 80, width: 12, height: 22 }
      }
    }
  ];

  const VIEW_LABELS = { front: 'Front', back: 'Back', left: 'L sleeve', right: 'R sleeve' };

  /* Real GLB meshes used by the 3D viewer and the shop 360° preview. */
  const MODEL_SOURCES = {
    tee: 'assets/New_Project_1152026.glb',
    hoodie: 'assets/BoxyHoodie.glb',
    cap: 'assets/Studio%20Cap.glb',
    tote: 'assets/Tote.glb',
    long: 'assets/Longsleeve.glb'
  };

  const DEFAULT_SETTINGS = {
    siteName: 'InkTeeGration',
    supportEmail: 'hello@inkteegration.studio',
    phone: '',
    hours: 'Mon–Sat · 9AM–6PM PHT',
    address: 'Manila, Philippines',
    announcement: '',
    lowStockThreshold: 10
  };

  /* ---------- storage ---------- */
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch (err) { console.warn('Storage full', err); }
    return value;
  }
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function money(n) {
    return '₱' + Number(n || 0).toLocaleString('en-PH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }
  function escapeHTML(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function paymentSummary(payment, paymentStatus) {
    const p = payment || {};
    const method = p.method || 'Card';
    const status = paymentStatus || 'paid';
    let detail = method;
    if (method === 'GCash' || method === 'Maya') {
      detail = method + (p.account ? ' · ' + p.account : (p.last4 ? ' · •••• ' + p.last4 : ''));
    } else if (method === 'Card') {
      detail = method + (p.last4 ? ' · •••• ' + p.last4 : '');
    } else if (method === 'Bank transfer') {
      detail = 'Bank transfer' + (p.bank ? ' · ' + p.bank : '') + (p.account ? ' · ' + p.account : '');
    } else if (method === 'COD') {
      detail = 'Cash on Delivery';
    }
    return { method: method, detail: detail, status: status };
  }
  function getProducts() {
    const saved = read(KEYS.products, null);
    if (!saved || !saved.length) {
      write(KEYS.products, PRODUCTS);
      return PRODUCTS.slice();
    }
    return saved;
  }
  function getProduct(id) {
    return getProducts().find(function (p) { return p.id === id; }) || getProducts()[0];
  }
  function saveProducts(list) { write(KEYS.products, list); }
  function colorOf(key) { return COLORS[key] || COLORS.ink; }

  /* ---------- custom colorways ---------- */
  function normalizeHex(value) {
    let v = String(value || '').trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(v)) v = v.split('').map(function (c) { return c + c; }).join('');
    return /^[0-9a-f]{6}$/i.test(v) ? '#' + v.toLowerCase() : null;
  }
  function getCustomColors() { return read(KEYS.customColors, {}); }
  function loadCustomColors() {
    const custom = getCustomColors();
    Object.keys(custom).forEach(function (key) {
      const c = custom[key];
      if (c && c.name && normalizeHex(c.hex) && !COLORS[key]) COLORS[key] = { name: String(c.name), hex: normalizeHex(c.hex), custom: true };
    });
  }
  function isCustomColor(key) { return !!(COLORS[key] && COLORS[key].custom); }
  function addColorway(name, hex) {
    const cleanName = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    const cleanHex = normalizeHex(hex);
    if (!cleanName) return { ok: false, error: 'Give the colorway a name.' };
    if (!cleanHex) return { ok: false, error: 'Pick a valid color (for example #ff4a1c).' };
    const lower = cleanName.toLowerCase();
    const dupe = Object.keys(COLORS).find(function (k) { return COLORS[k].name.toLowerCase() === lower; });
    if (dupe) return { ok: false, error: '“' + COLORS[dupe].name + '” already exists. Choose another name.' };
    const base = 'cw-' + (lower.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'color');
    let key = base;
    let n = 2;
    while (COLORS[key]) { key = base + '-' + n; n += 1; }
    const custom = getCustomColors();
    custom[key] = { name: cleanName, hex: cleanHex };
    write(KEYS.customColors, custom);
    COLORS[key] = { name: cleanName, hex: cleanHex, custom: true };
    return { ok: true, key: key, color: COLORS[key] };
  }
  function removeColorway(key) {
    if (!isCustomColor(key)) return { ok: false, error: 'Built-in colors cannot be removed.' };
    const inUse = getProducts().some(function (p) { return (p.colors || []).indexOf(key) >= 0; });
    if (inUse) return { ok: false, error: 'This colorway is used by a product. Untick it there first.' };
    const custom = getCustomColors();
    delete custom[key];
    write(KEYS.customColors, custom);
    delete COLORS[key];
    return { ok: true };
  }
  function addColorwayToProduct(productId, name, hex, units) {
    const list = getProducts();
    const p = list.find(function (x) { return x.id === productId; });
    if (!p) return { ok: false, error: 'Choose a product.' };
    const result = addColorway(name, hex);
    if (!result.ok) return result;
    p.colors = (p.colors || []).concat(result.key);
    saveProducts(list);
    const inv = read(KEYS.inventory, {});
    inv[p.id + ':' + result.key] = Math.max(0, Math.min(999, Number(units) || 0));
    write(KEYS.inventory, inv);
    return { ok: true, key: result.key, color: result.color, product: p };
  }

  /* ---------- auth ---------- */
  function getUsers() { return read(KEYS.users, []); }
  function saveUsers(list) { write(KEYS.users, list); }
  function currentUser() {
    const email = read(KEYS.session, null);
    if (!email) return null;
    return getUsers().find(function (u) { return u.email === email; }) || null;
  }
  function startCartSession(email) {
    if (read(KEYS.cartOwner, null) === email) return;
    write(KEYS.cartOwner, email);
    write(KEYS.cart, []);
  }
  function endCartSession() {
    localStorage.removeItem(KEYS.cartOwner);
    write(KEYS.cart, []);
    document.dispatchEvent(new CustomEvent('wc:cart', { detail: [] }));
  }
  function signIn(email, password) {
    const user = getUsers().find(function (u) {
      return u.email.toLowerCase() === String(email).trim().toLowerCase();
    });
    if (!user) return { ok: false, error: 'No account found with that email.' };
    if (user.password !== password) return { ok: false, error: 'That password does not match.' };
    write(KEYS.session, user.email);
    startCartSession(user.email);
    return { ok: true, user: user };
  }
  function signUp(name, email, password, acceptedTerms) {
    const clean = String(email).trim().toLowerCase();
    if (!name.trim()) return { ok: false, error: 'Tell us your name.' };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) return { ok: false, error: 'Enter a valid email address.' };
    if (String(password).length < 6) return { ok: false, error: 'Password needs at least 6 characters.' };
    if (!acceptedTerms) return { ok: false, error: 'Please accept the Terms & Conditions to create an account.' };
    const users = getUsers();
    if (users.some(function (u) { return u.email === clean; })) return { ok: false, error: 'An account with that email already exists.' };
    const user = {
      name: name.trim(),
      email: clean,
      password: password,
      role: 'customer',
      joined: new Date().toISOString(),
      termsAcceptedAt: new Date().toISOString()
    };
    users.push(user);
    saveUsers(users);
    write(KEYS.session, user.email);
    startCartSession(user.email);
    return { ok: true, user: user };
  }
  function signOut() {
    localStorage.removeItem(KEYS.session);
    endCartSession();
  }
  function isAdmin() {
    const u = currentUser();
    return !!u && u.role === 'admin';
  }
  function hasAdmin() {
    return getUsers().some(function (u) { return u.role === 'admin'; });
  }
  function createFirstAdmin(name, email, password) {
    if (hasAdmin()) return { ok: false, error: 'An admin account already exists. Sign in instead.' };
    const clean = String(email).trim().toLowerCase();
    if (!String(name).trim()) return { ok: false, error: 'Tell us your name.' };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) return { ok: false, error: 'Enter a valid email address.' };
    if (String(password).length < 6) return { ok: false, error: 'Password needs at least 6 characters.' };
    const users = getUsers();
    if (users.some(function (u) { return u.email === clean; })) return { ok: false, error: 'An account with that email already exists.' };
    const user = { name: String(name).trim(), email: clean, password: String(password), role: 'admin', joined: new Date().toISOString() };
    users.push(user);
    saveUsers(users);
    write(KEYS.session, user.email);
    startCartSession(user.email);
    logActivity('Admin account created', clean);
    return { ok: true, user: user };
  }

  /* ---------- settings / activity ---------- */
  function getSettings() {
    return Object.assign({}, DEFAULT_SETTINGS, read(KEYS.settings, {}));
  }
  function saveSettings(patch) {
    const next = Object.assign(getSettings(), patch || {});
    write(KEYS.settings, next);
    return next;
  }
  function getActivity(limit) {
    const all = read(KEYS.activity, []);
    return limit ? all.slice(0, limit) : all;
  }
  function logActivity(action, detail) {
    const all = read(KEYS.activity, []);
    const u = currentUser();
    all.unshift({
      id: uid('act'), at: new Date().toISOString(),
      email: u ? u.email : 'system', action: action, detail: detail || ''
    });
    write(KEYS.activity, all.slice(0, 250));
  }

  /* ---------- pricing ---------- */
  function getSides(design) {
    const views = (design && design.views) || {};
    return Object.keys(views).filter(function (v) {
      return Array.isArray(views[v]) && views[v].length > 0;
    });
  }
  function getImages(design) {
    const seen = {};
    getSides(design).forEach(function (v) {
      design.views[v].forEach(function (item) {
        if (item.type === 'image' && item.src) seen[item.src] = true;
      });
    });
    return Object.keys(seen).length;
  }
  function priceFor(design, qty) {
    const product = getProduct(design && design.productId);
    const base = product.price;
    const sides = getSides(design).length;
    const sideFee = sides * 150;
    const images = getImages(design);
    const imageFee = images * 50;
    const unit = base + sideFee + imageFee;
    const quantity = Math.max(1, Number(qty) || 1);
    const discountRate = quantity >= 25 ? 0.15 : quantity >= 10 ? 0.10 : quantity >= 5 ? 0.05 : 0;
    const discount = unit * quantity * discountRate;
    const subtotal = unit * quantity;
    const total = subtotal - discount;
    return {
      product: product, base: base, sides: sides, sideFee: sideFee,
      images: images, imageFee: imageFee, unit: unit, qty: quantity,
      discountRate: discountRate, discount: discount, subtotal: subtotal, total: total
    };
  }
  function shippingFor(subtotal) {
    return subtotal >= 2500 || subtotal === 0 ? 0 : 150;
  }

  /* ---------- designs ---------- */
  function getDesigns(email) {
    const all = read(KEYS.designs, []);
    if (!email) return all;
    return all.filter(function (d) { return d.userEmail === email; });
  }
  function getDesign(id) {
    return read(KEYS.designs, []).find(function (d) { return d.id === id; }) || null;
  }
  function saveDesign(design) {
    const all = read(KEYS.designs, []);
    const idx = all.findIndex(function (d) { return d.id === design.id; });
    design.updatedAt = new Date().toISOString();
    if (!design.createdAt) design.createdAt = design.updatedAt;
    if (idx >= 0) all[idx] = design; else all.unshift(design);
    write(KEYS.designs, all);
    return design;
  }
  function deleteDesign(id) {
    write(KEYS.designs, read(KEYS.designs, []).filter(function (d) { return d.id !== id; }));
  }
  function newDesign(productId, color, email) {
    const product = getProduct(productId);
    const views = {};
    product.views.forEach(function (v) { views[v] = []; });
    return {
      id: uid('dsg'),
      userEmail: email || (currentUser() && currentUser().email) || 'guest@inkteegration.studio',
      name: 'Untitled design',
      productId: product.id,
      color: color || product.colors[0],
      size: product.sizes[Math.min(2, product.sizes.length - 1)],
      views: views,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  /* ---------- cart ---------- */
  function getCart() {
    const user = currentUser();
    if (!user) return [];
    if (read(KEYS.cartOwner, null) !== user.email) {
      write(KEYS.cartOwner, user.email);
      write(KEYS.cart, []);
      return [];
    }
    return read(KEYS.cart, []);
  }
  function saveCart(items) {
    const user = currentUser();
    if (!user) return [];
    write(KEYS.cartOwner, user.email);
    write(KEYS.cart, items);
    document.dispatchEvent(new CustomEvent('wc:cart', { detail: items }));
    return items;
  }
  function addToCart(line) {
    if (!currentUser()) return [];
    const cart = getCart();
    if (line.selected === undefined) line.selected = true;
    cart.unshift(line);
    return saveCart(cart);
  }
  function updateCartQty(lineId, qty) {
    const cart = getCart();
    const line = cart.find(function (l) { return l.id === lineId; });
    if (!line) return cart;
    if (qty <= 0) return removeCartLine(lineId);
    line.qty = qty;
    const priced = priceFor(line.design, qty);
    line.unit = priced.unit;
    line.lineTotal = priced.total;
    return saveCart(cart);
  }
  function removeCartLine(lineId) {
    return saveCart(getCart().filter(function (l) { return l.id !== lineId; }));
  }
  function setCartLineSelected(lineId, selected) {
    const cart = getCart();
    const line = cart.find(function (l) { return l.id === lineId; });
    if (!line) return cart;
    line.selected = !!selected;
    return saveCart(cart);
  }
  function setAllCartSelected(selected) {
    const cart = getCart();
    cart.forEach(function (line) { line.selected = !!selected; });
    return saveCart(cart);
  }
  function cartCount() {
    return getCart().reduce(function (n, l) { return n + (Number(l.qty) || 0); }, 0);
  }
  function cartTotals(selectedOnly) {
    const items = getCart().filter(function (l) { return !selectedOnly || l.selected !== false; });
    const subtotal = items.reduce(function (sum, l) {
      const priced = priceFor(l.design, l.qty);
      return sum + priced.total;
    }, 0);
    const shipping = shippingFor(subtotal);
    const qty = items.reduce(function (n, l) { return n + (Number(l.qty) || 0); }, 0);
    return { subtotal: subtotal, shipping: shipping, total: subtotal + shipping, qty: qty, lines: items.length };
  }

  /* ---------- orders ---------- */
  function getOrders(email) {
    const all = read(KEYS.orders, []);
    if (!email) return all;
    return all.filter(function (o) { return o.email === email; });
  }
  function getOrder(id) {
    return read(KEYS.orders, []).find(function (o) { return o.id === id; }) || null;
  }
  function nextOrderId() {
    const all = read(KEYS.orders, []);
    let max = 1041;
    all.forEach(function (o) {
      const n = parseInt(String(o.id).replace(/\D/g, ''), 10);
      if (!isNaN(n) && n > max) max = n;
    });
    return 'WC-' + (max + 1);
  }
  function createOrder(payload) {
    const items = payload.items || getCart();
    const subtotal = items.reduce(function (sum, l) {
      const priced = priceFor(l.design, l.qty);
      return sum + priced.total;
    }, 0);
    const shipping = shippingFor(subtotal);
    const order = {
      id: nextOrderId(),
      email: payload.email,
      name: payload.name || (currentUser() && currentUser().name) || 'Guest',
      date: new Date().toISOString(),
      status: 'received',
      fulfillment: payload.fulfillment || 'shipping',
      readyAt: null,
      items: items.map(function (l) {
        return {
          name: l.name, productId: l.productId, color: l.color, size: l.size,
          qty: l.qty, unit: l.unit, designId: l.designId || null, thumb: l.thumb || null
        };
      }),
      subtotal: subtotal,
      shipping: shipping,
      total: subtotal + shipping,
      address: payload.address || {},
      payment: Object.assign({ method: 'Card', reference: 'TXN-' + Date.now().toString(36).toUpperCase() }, payload.payment || {}),
      paymentStatus: payload.paymentStatus || (payload.payment && payload.payment.method && payload.payment.method !== 'Card' ? 'pending' : 'paid'),
      timeline: [{ status: 'received', at: new Date().toISOString() }],
      note: payload.note || ''
    };
    const all = read(KEYS.orders, []);
    all.unshift(order);
    write(KEYS.orders, all);
    return order;
  }
  function updateOrderStatus(id, status, note) {
    const all = read(KEYS.orders, []);
    const order = all.find(function (o) { return o.id === id; });
    if (!order) return null;
    order.status = status;
    order.timeline = order.timeline || [];
    order.timeline.push({ status: status, at: new Date().toISOString(), note: note || '' });
    write(KEYS.orders, all);
    return order;
  }
  function setOrderPaymentStatus(id, status, note) {
    const all = read(KEYS.orders, []);
    const order = all.find(function (o) { return o.id === id; });
    if (!order) return null;
    order.paymentStatus = status;
    order.paymentUpdatedAt = new Date().toISOString();
    if (note) order.paymentNote = note;
    if (!order.payment) order.payment = { method: 'Card' };
    if (!order.payment.reference) order.payment.reference = 'TXN-' + String(order.id || Date.now()).replace(/\W/g, '');
    write(KEYS.orders, all);
    return order;
  }
  function setOrderFulfillment(id, method) {
    const all = read(KEYS.orders, []);
    const order = all.find(function (o) { return o.id === id; });
    if (!order) return null;
    order.fulfillment = method;
    order.readyAt = new Date().toISOString();
    write(KEYS.orders, all);
    return order;
  }

  /* ---------- notifications ---------- */
  function getNotifications(email) {
    const all = read(KEYS.notifs, []);
    if (!email) return all;
    return all.filter(function (n) { return n.email === 'all' || n.email === email; });
  }
  function addNotification(notif) {
    const all = read(KEYS.notifs, []);
    all.unshift(Object.assign({
      id: uid('ntf'), at: new Date().toISOString(), read: false, type: 'info', email: 'all'
    }, notif));
    write(KEYS.notifs, all);
    return all[0];
  }
  function markNotificationsRead(email) {
    const all = read(KEYS.notifs, []);
    all.forEach(function (n) {
      if (n.email === email || n.email === 'all') n.read = true;
    });
    write(KEYS.notifs, all);
  }

  /* ---------- product mockups (inline SVG) ---------- */
  let pfxCounter = 0;
  function shade(hex, amount) {
    const h = String(hex).replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(function (c) { return c + c; }).join('') : h, 16);
    let r = (n >> 16) + amount, g = ((n >> 8) & 255) + amount, b = (n & 255) + amount;
    r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  const INK = '#141412';
  const FOLD = 'rgba(0,0,0,0.10)';
  const SEAM = 'rgba(0,0,0,0.20)';

  function defs(hex, pfx) {
    return '<defs>' +
      '<linearGradient id="' + pfx + '-shade" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#000" stop-opacity=".20"/>' +
        '<stop offset=".18" stop-color="#000" stop-opacity="0"/>' +
        '<stop offset=".62" stop-color="#000" stop-opacity="0"/>' +
        '<stop offset=".86" stop-color="#000" stop-opacity=".08"/>' +
        '<stop offset="1" stop-color="#000" stop-opacity=".22"/>' +
      '</linearGradient>' +
      '<linearGradient id="' + pfx + '-fold" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#fff" stop-opacity=".16"/>' +
        '<stop offset=".5" stop-color="#fff" stop-opacity="0"/>' +
      '</linearGradient>' +
    '</defs>';
  }

  function teeShape(hex, pfx, view) {
    const back = view === 'back';
    const body = 'M178 82 C194 69 216 62 250 62 C284 62 306 69 322 82 L394 110 C414 118 426 133 433 153 L461 247 C465 261 458 272 445 276 L396 292 C385 295 376 290 372 280 L352 230 L352 478 C352 498 343 509 324 512 L176 512 C157 509 148 498 148 478 L148 230 L128 280 C124 290 115 295 104 292 L55 276 C42 272 35 261 39 247 L67 153 C74 133 86 118 106 110 Z';
    const collar = back
      ? '<path d="M207 68 C215 82 230 89 250 89 C270 89 285 82 293 68 C280 61 266 58 250 58 C234 58 220 61 207 68 Z" fill="' + shade(hex, -28) + '" stroke="' + INK + '" stroke-width="2"/>' +
        '<path d="M207 68 C216 77 232 81 250 81 C268 81 284 77 293 68" fill="none" stroke="' + shade(hex, -12) + '" stroke-width="3"/>'
      : '<path d="M207 68 C215 95 230 107 250 107 C270 107 285 95 293 68 C280 61 266 58 250 58 C234 58 220 61 207 68 Z" fill="' + shade(hex, -60) + '" stroke="' + INK + '" stroke-width="2"/>' +
        '<path d="M207 68 C216 78 232 84 250 84 C268 84 284 78 293 68" fill="none" stroke="' + shade(hex, -30) + '" stroke-width="5"/>';
    return '<path d="' + body + '" fill="' + hex + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="' + body + '" fill="url(#' + pfx + '-shade)"/>' +
      collar +
      '<path d="M196 73 L166 94 M304 73 L334 94" stroke="' + SEAM + '" stroke-width="1.5" fill="none"/>' +
      (back ? '<path d="M250 92 L250 470" stroke="rgba(0,0,0,0.07)" stroke-width="1.4" stroke-dasharray="5 5"/>' : '') +
      '<path d="M181 337 C194 372 193 420 183 459" fill="none" stroke="' + FOLD + '" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M321 340 C310 378 311 420 320 458" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M210 300 C224 320 272 322 292 300" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M151 484 L349 484" stroke="rgba(0,0,0,0.18)" stroke-width="1.5"/>' +
      '<path d="M154 494 L346 494" stroke="rgba(0,0,0,0.14)" stroke-width="1.2" stroke-dasharray="5 4"/>' +
      '<path d="M147 237 L160 244 M353 237 L340 244" stroke="' + SEAM + '" stroke-width="1.5"/>';
  }

  function hoodieShape(hex, pfx, view) {
    const back = view === 'back';
    const hood = 'M185 122 C163 72 190 36 250 36 C310 36 337 72 315 122 C294 140 274 147 250 147 C226 147 206 140 185 122 Z';
    const body = 'M172 108 C190 92 214 84 250 84 C286 84 310 92 328 108 L396 134 C415 142 427 158 433 178 L458 292 C461 305 454 315 441 318 L397 330 C386 333 377 328 374 318 L356 268 L356 474 C356 494 347 505 328 508 L172 508 C153 505 144 494 144 474 L144 268 L126 318 C123 328 114 333 103 330 L59 318 C46 315 39 305 42 292 L67 178 C73 158 85 142 104 134 Z';
    return '<path d="' + hood + '" fill="' + shade(hex, -12) + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M203 116 C195 79 214 54 250 54 C286 54 305 79 297 116 C282 127 266 132 250 132 C234 132 218 127 203 116 Z" fill="' + shade(hex, -55) + '" stroke="' + INK + '" stroke-width="1.8"/>' +
      '<path d="' + body + '" fill="' + hex + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="' + body + '" fill="url(#' + pfx + '-shade)"/>' +
      '<path d="M218 100 C226 112 238 118 250 118 C262 118 274 112 282 100" fill="none" stroke="' + shade(hex, -35) + '" stroke-width="7"/>' +
      (back
        ? '<path d="M250 132 L250 462" stroke="rgba(0,0,0,0.07)" stroke-width="1.5" stroke-dasharray="6 5"/>'
        : '<path d="M236 130 L232 252" stroke="' + shade(hex, -45) + '" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M264 130 L268 248" stroke="' + shade(hex, -45) + '" stroke-width="4" stroke-linecap="round"/>' +
          '<circle cx="232" cy="258" r="5" fill="' + shade(hex, -45) + '" stroke="' + INK + '" stroke-width="1.5"/>' +
          '<circle cx="268" cy="254" r="5" fill="' + shade(hex, -45) + '" stroke="' + INK + '" stroke-width="1.5"/>' +
          '<path d="M196 356 L304 356 L298 466 L202 466 Z" fill="' + shade(hex, -7) + '" stroke="' + SHADE_STROKE + '" stroke-width="1.7"/>' +
          '<path d="M196 356 L218 380 M304 356 L282 380" stroke="rgba(0,0,0,0.18)" stroke-width="1.4" fill="none"/>' +
          '<path d="M204 366 L296 366" stroke="rgba(0,0,0,0.15)" stroke-width="1.3"/>' +
          '<path d="M66 284 L114 296 L106 328 L58 316 Z" fill="' + shade(hex, -18) + '" stroke="' + INK + '" stroke-width="1.8"/>' +
          '<path d="M434 284 L386 296 L394 328 L442 316 Z" fill="' + shade(hex, -18) + '" stroke="' + INK + '" stroke-width="1.8"/>' +
          '<path d="M63 293 L108 304 M60 302 L105 313" stroke="rgba(255,255,255,0.13)" stroke-width="1.2"/>') +
      '<path d="M148 470 L352 470" stroke="rgba(0,0,0,0.2)" stroke-width="1.8"/>' +
      '<path d="M151 481 L349 481" stroke="rgba(0,0,0,0.12)" stroke-width="1.2" stroke-dasharray="5 4"/>' +
      '<path d="M176 338 C188 374 187 420 179 455" fill="none" stroke="' + FOLD + '" stroke-width="12" stroke-linecap="round"/>' +
      '<path d="M322 340 C312 376 313 420 321 456" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="9" stroke-linecap="round"/>';
  }

  const SHADE_STROKE = 'rgba(0,0,0,0.22)';

  function capShape(hex, pfx) {
    const crown = 'M122 300 C122 192 178 118 250 118 C322 118 378 192 378 300 Z';
    const brim = 'M96 298 C96 336 164 362 250 362 C336 362 404 336 404 298 C404 286 392 280 380 283 C346 296 300 303 250 303 C200 303 154 296 120 283 C108 280 96 286 96 298 Z';
    return '<path d="' + crown + '" fill="' + hex + '" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<path d="' + crown + '" fill="url(#' + pfx + '-shade)"/>' +
      '<path d="M250 124 L250 300 M250 140 C210 154 186 214 181 294 M250 140 C290 154 314 214 319 294" fill="none" stroke="' + SEAM + '" stroke-width="1.7"/>' +
      '<path d="' + brim + '" fill="' + shade(hex, -26) + '" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<path d="M118 292 C170 305 208 310 250 310 C292 310 330 305 382 292" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2"/>' +
      '<path d="M104 300 C140 318 192 328 250 328 C308 328 360 318 396 300" fill="none" stroke="rgba(0,0,0,0.15)" stroke-width="2"/>' +
      '<circle cx="250" cy="128" r="7" fill="' + shade(hex, -28) + '" stroke="' + INK + '" stroke-width="2"/>' +
      '<circle cx="219" cy="268" r="3" fill="' + shade(hex, -50) + '"/><circle cx="281" cy="268" r="3" fill="' + shade(hex, -50) + '"/>' +
      '<path d="M160 200 C176 168 202 148 230 142" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M156 286 C190 294 220 298 250 298" fill="none" stroke="rgba(0,0,0,0.14)" stroke-width="3" stroke-dasharray="5 4"/>';
  }

  function toteShape(hex, pfx) {
    const bag = 'M112 190 L388 190 L372 510 L128 510 Z';
    return '<path d="M170 198 L170 132 C170 94 202 70 250 70 C298 70 330 94 330 132 L330 198" fill="none" stroke="' + INK + '" stroke-width="13"/>' +
      '<path d="M170 198 L170 132 C170 94 202 70 250 70 C298 70 330 94 330 132 L330 198" fill="none" stroke="' + shade(hex, -12) + '" stroke-width="8"/>' +
      '<path d="' + bag + '" fill="' + hex + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="' + bag + '" fill="url(#' + pfx + '-shade)"/>' +
      '<path d="M112 190 L388 190 L386 222 L114 222 Z" fill="' + shade(hex, -9) + '" stroke="' + SEAM + '" stroke-width="1.5"/>' +
      '<path d="M114 214 L386 214" stroke="rgba(0,0,0,0.16)" stroke-width="1.2" stroke-dasharray="5 4"/>' +
      '<path d="M128 492 L372 492" stroke="rgba(0,0,0,0.14)" stroke-width="1.4"/>' +
      '<path d="M130 470 C210 480 290 480 370 470" fill="none" stroke="' + FOLD + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M150 240 C164 320 164 400 154 470" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="12"/>' +
      '<path d="M342 246 C330 330 330 402 340 468" fill="none" stroke="rgba(0,0,0,0.09)" stroke-width="9"/>' +
      '<path d="M306 130 C316 146 320 168 320 188" fill="none" stroke="rgba(0,0,0,0.08)" stroke-width="3"/>';
  }

  function longShape(hex, pfx, view) {
    const back = view === 'back';
    const body = 'M182 90 C198 75 220 68 250 68 C280 68 302 75 318 90 L350 103 L350 480 C350 500 341 511 322 514 L178 514 C159 511 150 500 150 480 L150 103 Z';
    const leftArm = 'M180 94 L118 116 C102 122 94 134 90 150 L52 420 C49 438 58 450 74 453 L108 458 C122 460 132 450 135 436 L158 310 Z';
    const rightArm = 'M320 94 L382 116 C398 122 406 134 410 150 L448 420 C451 438 442 450 426 453 L392 458 C378 460 368 450 365 436 L342 310 Z';
    const collar = back
      ? '<path d="M207 72 C215 86 230 93 250 93 C270 93 285 86 293 72 C280 65 266 62 250 62 C234 62 220 65 207 72 Z" fill="' + shade(hex, -28) + '" stroke="' + INK + '" stroke-width="2"/>' +
        '<path d="M207 72 C216 80 232 84 250 84 C268 84 284 80 293 72" fill="none" stroke="' + shade(hex, -12) + '" stroke-width="3"/>'
      : '<path d="M207 72 C215 98 230 110 250 110 C270 110 285 98 293 72 C280 65 266 62 250 62 C234 62 220 65 207 72 Z" fill="' + shade(hex, -60) + '" stroke="' + INK + '" stroke-width="2"/>' +
        '<path d="M207 72 C216 82 232 88 250 88 C268 88 284 82 293 72" fill="none" stroke="' + shade(hex, -30) + '" stroke-width="5"/>';
    return '<path d="' + leftArm + '" fill="' + hex + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="' + rightArm + '" fill="' + hex + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="' + leftArm + '" fill="url(#' + pfx + '-shade)"/><path d="' + rightArm + '" fill="url(#' + pfx + '-shade)"/>' +
      '<path d="M65 434 L136 446 L132 468 L62 456 Z" fill="' + shade(hex, -18) + '" stroke="' + INK + '" stroke-width="1.8"/>' +
      '<path d="M435 434 L364 446 L368 468 L438 456 Z" fill="' + shade(hex, -18) + '" stroke="' + INK + '" stroke-width="1.8"/>' +
      '<path d="M68 443 L130 454 M431 443 L370 454" stroke="rgba(255,255,255,0.16)" stroke-width="1.3"/>' +
      '<path d="' + body + '" fill="' + hex + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="' + body + '" fill="url(#' + pfx + '-shade)"/>' +
      collar +
      (back ? '<path d="M250 96 L250 470" stroke="rgba(0,0,0,0.07)" stroke-width="1.4" stroke-dasharray="5 5"/>' : '') +
      '<path d="M175 345 C188 380 187 430 178 470" fill="none" stroke="' + FOLD + '" stroke-width="12" stroke-linecap="round"/>' +
      '<path d="M323 345 C312 382 313 430 322 470" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M152 488 L348 488" stroke="rgba(0,0,0,0.18)" stroke-width="1.5"/>' +
      '<path d="M155 498 L345 498" stroke="rgba(0,0,0,0.12)" stroke-width="1.2" stroke-dasharray="5 4"/>' +
      '<path d="M151 300 L163 306 M349 300 L337 306" stroke="' + SEAM + '" stroke-width="1.5"/>';
  }

  function productInner(type, hex, pfx, view) {
    if (type === 'hoodie') return hoodieShape(hex, pfx, view);
    if (type === 'cap') return capShape(hex, pfx);
    if (type === 'tote') return toteShape(hex, pfx);
    if (type === 'long') return longShape(hex, pfx, view);
    return teeShape(hex, pfx, view);
  }

  function productSVG(type, colorKey, pfx, view) {
    const hex = (COLORS[colorKey] || COLORS.bone).hex;
    const id = pfx || ('p' + (++pfxCounter));
    return '<svg viewBox="0 0 500 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + type + ' ' + (view || 'front') + ' mockup">' +
      defs(hex, id) + productInner(type, hex, id, view) + '</svg>';
  }

  /* side profile used by the 3D preview — narrow viewBox keeps the edge readable */
  function sideShape(type, hex, pfx, side) {
    const mirror = side === 'right';
    const shadeRef = 'url(#' + pfx + '-shade)';
    const parts = [];
    if (type === 'cap') {
      const crown = 'M20 306 C20 214 32 158 50 150 C68 158 80 214 80 306 Z';
      const brim = 'M78 292 C92 294 98 304 94 314 C90 323 78 322 72 312 L68 302 Z';
      parts.push('<path d="' + crown + '" fill="' + hex + '" stroke="' + INK + '" stroke-width="2.4"/>');
      parts.push('<path d="' + crown + '" fill="' + shadeRef + '"/>');
      parts.push('<path d="M28 294 C40 300 60 300 72 294" fill="none" stroke="rgba(0,0,0,0.18)" stroke-width="6"/>');
      parts.push('<path d="' + brim + '" fill="' + shade(hex, -22) + '" stroke="' + INK + '" stroke-width="2.4"/>');
      parts.push('<path d="M20 300 L10 304 L12 314 L22 308 Z" fill="' + shade(hex, -30) + '" stroke="' + INK + '" stroke-width="1.6"/>');
      parts.push('<circle cx="50" cy="156" r="4" fill="' + shade(hex, -30) + '" stroke="' + INK + '" stroke-width="1.4"/>');
    } else if (type === 'tote') {
      parts.push('<path d="M42 210 L42 150 C42 122 50 108 50 108 C50 108 58 122 58 150 L58 210" fill="none" stroke="' + INK + '" stroke-width="9"/>');
      parts.push('<path d="M42 210 L42 150 C42 122 50 108 50 108 C50 108 58 122 58 150 L58 210" fill="none" stroke="' + shade(hex, -12) + '" stroke-width="5"/>');
      const panel = 'M18 210 L82 210 L76 500 L24 500 Z';
      parts.push('<path d="' + panel + '" fill="' + hex + '" stroke="' + INK + '" stroke-width="2.4"/>');
      parts.push('<path d="' + panel + '" fill="' + shadeRef + '"/>');
      parts.push('<path d="M18 230 L82 230" stroke="rgba(0,0,0,0.16)" stroke-width="1.5" stroke-dasharray="4 4"/>');
      parts.push('<path d="M24 488 L76 488" stroke="rgba(0,0,0,0.18)" stroke-width="2"/>');
    } else {
      const hoodie = type === 'hoodie';
      const long = type === 'long';
      if (hoodie) parts.push('<path d="M30 86 C28 48 36 22 44 10 C52 24 58 50 56 86 C48 96 38 96 30 86 Z" fill="' + shade(hex, -10) + '" stroke="' + INK + '" stroke-width="2.4"/>');
      const body = 'M24 124 C24 96 35 78 50 68 C65 78 76 96 76 124 L80 264 L80 480 C80 500 71 511 54 514 L46 514 C29 511 20 500 20 480 L20 264 Z';
      parts.push('<path d="' + body + '" fill="' + hex + '" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>');
      parts.push('<path d="' + body + '" fill="' + shadeRef + '"/>');
      const sleeve = long
        ? 'M76 124 C94 138 99 164 95 192 L89 432 C88 452 77 462 61 462 L51 462 L50 192 Z'
        : 'M76 124 C94 138 99 164 95 192 L87 268 C84 286 71 295 57 289 L45 284 L50 192 Z';
      parts.push('<path d="' + sleeve + '" fill="' + hex + '" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>');
      parts.push('<path d="' + sleeve + '" fill="' + shadeRef + '"/>');
      if (long) parts.push('<path d="M55 448 L86 448" stroke="' + shade(hex, -20) + '" stroke-width="2"/>');
      parts.push('<path d="M38 76 C42 90 58 96 64 84" fill="none" stroke="' + shade(hex, -36) + '" stroke-width="5"/>');
      parts.push('<path d="M23 486 L77 486" stroke="rgba(0,0,0,0.18)" stroke-width="1.5"/>');
      parts.push('<path d="M26 496 L74 496" stroke="rgba(0,0,0,0.12)" stroke-width="1.2" stroke-dasharray="5 4"/>');
      parts.push('<path d="M29 300 C34 360 33 420 30 466" fill="none" stroke="' + FOLD + '" stroke-width="9" stroke-linecap="round"/>');
      if (hoodie) parts.push('<path d="M50 96 L50 470" stroke="rgba(0,0,0,0.06)" stroke-width="1.3" stroke-dasharray="5 5"/>');
    }
    return '<g' + (mirror ? ' transform="translate(100,0) scale(-1,1)"' : '') + '>' + parts.join('') + '</g>';
  }

  /* Visible garment bounds in the 500x560 mockup. Free placement uses the
     whole garment, while production print zones remain product metadata. */
  const GARMENT_BOUNDS = {
    tee:    { left: 58,  top: 36,  width: 384, height: 472 },
    hoodie: { left: 38,  top: 36,  width: 424, height: 472 },
    cap:    { left: 96,  top: 118, width: 308, height: 244 },
    tote:   { left: 112, top: 70,  width: 276, height: 440 },
    long:   { left: 49,  top: 62,  width: 402, height: 452 }
  };

  function garmentBounds(product) {
    return (product && product.garment) ||
      GARMENT_BOUNDS[(product && product.type) || 'tee'] ||
      GARMENT_BOUNDS.tee;
  }

  let textMeasureCtx = null;
  function textMetrics(item) {
    const fs = Math.max(1, Number(item.size) || 1);
    const lines = String(item.text || '').split('\n');
    const height = Math.max(fs, lines.length * fs * 1.05);
    if (typeof document === 'undefined') {
      const longest = lines.reduce(function (n, line) { return Math.max(n, String(line).length); }, 1);
      return { width: Math.max(fs, longest * fs * 0.55), height: height };
    }
    if (!textMeasureCtx) textMeasureCtx = document.createElement('canvas').getContext('2d');
    const ctx = textMeasureCtx;
    ctx.font = (TEXT_FONT_WEIGHTS[item.font] || '900') + ' ' + fs + 'px ' + (TEXT_FONTS[item.font] || TEXT_FONTS.Archivo);
    if ('letterSpacing' in ctx) ctx.letterSpacing = (fs * -0.02) + 'px';
    let width = 0;
    lines.forEach(function (line) {
      width = Math.max(width, ctx.measureText(line).width);
    });
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return { width: Math.max(fs, width), height: height };
  }

  function itemBounds(item, scale) {
    if (item.type === 'text') {
      const metrics = textMetrics(item);
      return { width: metrics.width * scale, height: metrics.height * scale };
    }
    return {
      width: (item.width || 0) * scale,
      height: (item.height || item.width || 0) * scale
    };
  }

  function itemTransform(x, y, item, scale) {
    const bounds = itemBounds(item, scale);
    const cx = bounds.width / 2;
    const cy = bounds.height / 2;
    return 'translate(' + x + ',' + y + ') translate(' + cx + ',' + cy + ') rotate(' + (item.rotation || 0) + ') translate(' + (-cx) + ',' + (-cy) + ')';
  }

  function faceArtwork(items, ax, ay, aw, ah, scale, mapYToZone) {
    let content = '';
    (items || []).forEach(function (item) {
      const x = ax + (item.x / 420) * aw;
      const y = mapYToZone ? ay + (item.y / 520) * ah : ay + item.y * scale;
      if (item.type === 'text') {
        const fs = Math.max(4, item.size * scale);
        const lines = String(item.text || '').split('\n');
        const tspans = lines.map(function (line, i) {
          return '<tspan x="0" dy="' + (i === 0 ? 0 : fs * 1.05) + '">' + xmlEscape(line) + '</tspan>';
        }).join('');
        content += '<g transform="' + itemTransform(x, y, item, scale) + '">' +
          '<text y="' + (fs * 0.8) + '" font-family="' + (TEXT_FONTS[item.font] || TEXT_FONTS.Archivo) + '" font-weight="' + (TEXT_FONT_WEIGHTS[item.font] || '900') + '" font-size="' + fs + '" fill="' + xmlEscape(item.color) + '" letter-spacing="' + (-0.02 * fs) + '">' + tspans + '</text></g>';
      } else if (item.type === 'image' && item.src) {
        content += '<g transform="' + itemTransform(x, y, item, scale) + '">' +
          '<image href="' + xmlEscape(item.src) + '" width="' + (item.width * scale) + '" height="' + ((item.height || item.width) * scale) + '" preserveAspectRatio="xMidYMid meet"/></g>';
      }
    });
    return content;
  }

  /* flat, transparent garment face for the 3D carousel */
  function designFace(design, view) {
    const product = getProduct(design.productId);
    const color = colorOf(design.color);
    const area = (product.print && product.print[view]) || product.print.front;
    const ax = area.left / 100 * 500;
    const ay = area.top / 100 * 560;
    const aw = area.width / 100 * 500;
    const ah = area.height / 100 * 560;
    const scale = aw / 420;
    const bounds = garmentBounds(product);
    const pfx = 'df' + (++pfxCounter);
    const content = faceArtwork((design.views && design.views[view]) || [], ax, ay, aw, ah, scale, false);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="560" viewBox="0 0 500 560">' +
      defs(color.hex, pfx) + productInner(product.type, color.hex, pfx, view) +
      '<defs><clipPath id="clip' + pfx + '"><rect x="' + bounds.left + '" y="' + bounds.top + '" width="' + bounds.width + '" height="' + bounds.height + '"/></clipPath></defs>' +
      '<g clip-path="url(#clip' + pfx + ')">' + content + '</g></svg>';
    return svgDataURI(svg);
  }

  /* transparent artwork only — used as a 3D material texture */
  function printFace(design, view) {
    const product = getProduct(design.productId);
    let ax, ay, aw, ah;
    if (view === 'left' || view === 'right') {
      const zone = view === 'right'
        ? { top: 31, left: 9, width: 42, height: 23 }
        : { top: 31, left: 49, width: 42, height: 23 };
      ax = zone.left;
      ay = zone.top / 100 * 560;
      aw = zone.width;
      ah = zone.height / 100 * 560;
      const scale = aw / 420;
      const content = faceArtwork((design.views && design.views[view]) || [], ax, ay, aw, ah, scale, true);
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + Math.round(aw) + '" height="' + Math.round(ah) + '" viewBox="' + ax + ' ' + ay + ' ' + aw + ' ' + ah + '">' + content + '</svg>';
      return svgDataURI(svg);
    }

    const area = (product.print && product.print[view]) || product.print.front;
    ax = area.left / 100 * 500;
    ay = area.top / 100 * 560;
    aw = area.width / 100 * 500;
    ah = area.height / 100 * 560;
    const scale = aw / 420;
    // Front and back use the full garment bounds so designs can be placed
    // anywhere on the mockup, not only inside the production print zone.
    const bounds = garmentBounds(product);
    const content = faceArtwork((design.views && design.views[view]) || [], ax, ay, aw, ah, scale, false);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + bounds.width + '" height="' + bounds.height + '" viewBox="' + bounds.left + ' ' + bounds.top + ' ' + bounds.width + ' ' + bounds.height + '">' + content + '</svg>';
    return svgDataURI(svg);
  }

  /* narrow sleeve-side face for the 3D carousel */
  function sideFace(design, side) {
    const product = getProduct(design.productId);
    const color = colorOf(design.color);
    const zone = side === 'right'
      ? { top: 31, left: 9, width: 42, height: 23 }
      : { top: 31, left: 49, width: 42, height: 23 };
    const ax = zone.left;
    const ay = zone.top / 100 * 560;
    const aw = zone.width;
    const ah = zone.height / 100 * 560;
    const scale = aw / 420;
    const pfx = 'sf' + (++pfxCounter);
    const content = faceArtwork((design.views && design.views[side]) || [], ax, ay, aw, ah, scale, true);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="560" viewBox="0 0 100 560">' +
      defs(color.hex, pfx) + sideShape(product.type, color.hex, pfx, side) +
      '<defs><clipPath id="clip' + pfx + '"><rect x="' + ax + '" y="' + ay + '" width="' + aw + '" height="' + ah + '"/></clipPath></defs>' +
      '<g clip-path="url(#clip' + pfx + ')">' + content + '</g></svg>';
    return svgDataURI(svg);
  }

  function svgDataURI(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function productThumb(productId, colorKey) {
    const p = getProduct(productId);
    return svgDataURI(productSVG(p.type, colorKey, 't' + (++pfxCounter)));
  }

  /* ---------- design thumbnails ---------- */
  function xmlEscape(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function designThumb(design) {
    const product = getProduct(design.productId);
    const color = colorOf(design.color);
    const view = getSides(design).indexOf('front') >= 0 ? 'front' : (getSides(design)[0] || 'front');
    const area = (product.print && product.print[view]) || product.print.front;
    const ax = area.left / 100 * 500;
    const ay = area.top / 100 * 560;
    const aw = area.width / 100 * 500;
    const ah = area.height / 100 * 560;
    const scale = aw / 420;
    const pfx = 'th' + (++pfxCounter);
    const items = (design.views && design.views[view]) || [];
    let content = '';
    items.forEach(function (item) {
      if (item.type === 'text') {
        const fs = Math.max(4, item.size * scale);
        const lines = String(item.text || '').split('\n');
        const tspans = lines.map(function (line, i) {
          return '<tspan x="0" dy="' + (i === 0 ? 0 : fs * 1.05) + '">' + xmlEscape(line) + '</tspan>';
        }).join('');
        content += '<g transform="' + itemTransform(ax + item.x * scale, ay + item.y * scale, item, scale) + '">' +
          '<text y="' + (fs * 0.8) + '" font-family="' + (TEXT_FONTS[item.font] || TEXT_FONTS.Archivo) + '" font-weight="' + (TEXT_FONT_WEIGHTS[item.font] || '900') + '" font-size="' + fs + '" fill="' + xmlEscape(item.color) + '" letter-spacing="' + (-0.02 * fs) + '">' + tspans + '</text></g>';
      } else if (item.type === 'image' && item.src) {
        const w = item.width * scale;
        const h = (item.height || item.width) * scale;
        content += '<g transform="' + itemTransform(ax + item.x * scale, ay + item.y * scale, item, scale) + '">' +
          '<image href="' + xmlEscape(item.src) + '" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid meet"/></g>';
      }
    });
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="560" viewBox="0 0 500 560">' +
      '<defs><pattern id="grid' + pfx + '" width="25" height="25" patternUnits="userSpaceOnUse">' +
        '<path d="M25 0H0V25" fill="none" stroke="#101010" stroke-opacity=".06"/>' +
      '</pattern>' +
      '<clipPath id="clip' + pfx + '"><rect x="' + ax + '" y="' + ay + '" width="' + aw + '" height="' + ah + '"/></clipPath></defs>' +
      '<rect width="500" height="560" fill="#e9e4d7"/><rect width="500" height="560" fill="url(#grid' + pfx + ')"/>' +
      '<svg x="0" y="0" width="500" height="560" viewBox="0 0 500 560">' + defs(color.hex, pfx) + productInner(product.type, color.hex, pfx) + '</svg>' +
      '<g clip-path="url(#clip' + pfx + ')">' + content + '</g>' +
    '</svg>';
    return svgDataURI(svg);
  }

  function orderItemThumb(item) {
    if (item.thumb) return item.thumb;
    if (item.designId) {
      const design = getDesign(item.designId);
      if (design) return designThumb(design);
    }
    return productThumb(item.productId || 'tee', item.color || 'ink');
  }

  /* ---------- receipt ---------- */
  function receiptHTML(order) {
    if (!order) return '';
    const rows = order.items.map(function (item) {
      return '<tr><td>' + escapeHTML(item.name) + '<br><span class="sub">' + escapeHTML(colorOf(item.color).name) + ' / ' + escapeHTML(item.size) + '</span></td>' +
        '<td class="c">' + item.qty + '</td><td class="r">' + money(item.unit) + '</td><td class="r">' + money(item.unit * item.qty) + '</td></tr>';
    }).join('');
    const addr = order.address || {};
    const pay = paymentSummary(order.payment, order.paymentStatus);
    const stampLabel = pay.status === 'paid' ? 'PAID' : pay.status === 'refunded' ? 'REFUNDED' : pay.status === 'refund_requested' ? 'REFUND REQUESTED' : pay.method === 'COD' ? 'PAY ON DELIVERY' : 'PAYMENT PENDING';
    const logoSrc = new URL('assets/inkteegration-logo.jpg?v=51', location.href).href;
    const html = '<!DOCTYPE html><html><head><title>Receipt ' + escapeHTML(order.id) + '</title><style>' +
      'body{font-family:Courier New,monospace;max-width:620px;margin:40px auto;padding:0 24px;color:#111}' +
      'h1{font-family:Arial Black,sans-serif;font-size:36px;letter-spacing:-2px;margin:0}' +
      '.brand{border-bottom:3px solid #111;padding-bottom:18px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:flex-end}' +
      '.meta{font-size:11px;line-height:1.8}.meta strong{font-size:12px}' +
      'table{width:100%;border-collapse:collapse;margin:22px 0;font-size:12px}' +
      'th{text-align:left;border-bottom:2px solid #111;padding:8px 4px;font-size:9px;letter-spacing:1px}' +
      'td{border-bottom:1px solid #ddd;padding:9px 4px;vertical-align:top}.c{text-align:center}.r{text-align:right}' +
      '.sub{font-size:9px;color:#777}' +
      '.totals{margin-left:auto;width:260px;font-size:12px}.totals div{display:flex;justify-content:space-between;padding:5px 0}' +
      '.totals .grand{border-top:2px solid #111;margin-top:6px;padding-top:10px;font-weight:bold;font-size:15px}' +
      '.stamp{border:2px solid #ff4a1c;color:#ff4a1c;display:inline-block;padding:8px 14px;transform:rotate(-3deg);font-weight:bold;letter-spacing:1px;margin-top:26px}' +
      '.foot{margin-top:40px;border-top:1px solid #111;padding-top:14px;font-size:10px;color:#777;line-height:1.7}' +
      '.actions{margin:30px 0;text-align:center}button{font-family:inherit;font-size:11px;padding:10px 20px;border:2px solid #111;background:#111;color:#fff;cursor:pointer}' +
      '@media print{.actions{display:none}body{margin:0}}' +
      '</style></head><body>' +
      '<div class="brand"><div style="display:flex;align-items:center;gap:14px"><img src="' + logoSrc + '" alt="InkTeeGration" style="width:78px;height:64px;object-fit:contain;border:2px solid #111;background:#fff"><div><h1>INKTEE<br>GRATION</h1><div style="font-size:9px;letter-spacing:3px;margin-top:6px">CUSTOM PRINT STUDIO</div></div></div>' +
      '<div class="meta" style="text-align:right"><strong>RECEIPT</strong><br>' + escapeHTML(order.id) + '<br>' + new Date(order.date).toLocaleDateString() + '</div></div>' +
      '<div class="meta"><strong>BILLED TO</strong><br>' + escapeHTML(order.name) + '<br>' + escapeHTML(order.email) + '<br>' +
      (addr.line1 ? escapeHTML(addr.line1) + '<br>' : '') + (addr.city ? escapeHTML(addr.city) + ', ' + escapeHTML(addr.state || '') + ' ' + escapeHTML(addr.zip || '') : '') + '</div>' +
      '<table><thead><tr><th>ITEM</th><th class="c">QTY</th><th class="r">PRICE</th><th class="r">TOTAL</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="totals"><div><span>Subtotal</span><span>' + money(order.subtotal) + '</span></div>' +
      '<div><span>Shipping</span><span>' + (order.shipping ? money(order.shipping) : 'FREE') + '</span></div>' +
      '<div class="grand"><span>Total</span><span>' + money(order.total) + '</span></div></div>' +
      '<div class="stamp">' + stampLabel + ' — ' + escapeHTML(pay.detail) + '</div>' +
      '<div class="foot">InkTeeGration Print Co. · Manila, Philippines · hello@inkteegration.studio<br>Every order is printed by humans, checked by humans, packed with care.<br>Questions? Reply to your confirmation email and we will sort it out.</div>' +
      '<div class="actions"><button onclick="window.print()">Print receipt</button></div>' +
      '</body></html>';
    return html;
  }
  function openReceipt(order) {
    const html = receiptHTML(order);
    if (!html) return false;
    const win = window.open('', '_blank', 'width=740,height=900');
    if (!win) return false;
    win.document.open();
    win.document.write(html);
    win.document.close();
    return true;
  }

  /* ---------- seed data ---------- */
  function daysAgo(n) {
    return new Date(Date.now() - n * 86400000).toISOString();
  }
  function textItem(text, x, y, size, color, rotation) {
    return {
      id: uid('itm'), type: 'text', text: text, x: x, y: y, size: size,
      color: color, rotation: rotation || 0, font: 'Archivo'
    };
  }
  function makeTimeline(status, startDays) {
    const idx = STATUS_FLOW.indexOf(status);
    return STATUS_FLOW.slice(0, idx + 1).map(function (s, i) {
      return { status: s, at: daysAgo(Math.max(0, startDays - i * 1.4)) };
    });
  }
  function removeDemoAccounts() {
    const emails = ['demo@worncircuit.com', 'admin@worncircuit.com'];
    function isDemo(email) { return emails.indexOf(email) >= 0; }

    const users = getUsers();
    if (users.some(function (u) { return isDemo(u.email); })) {
      saveUsers(users.filter(function (u) { return !isDemo(u.email); }));
    }
    if (isDemo(read(KEYS.session, null))) localStorage.removeItem(KEYS.session);

    const designs = read(KEYS.designs, []);
    if (designs.some(function (d) { return isDemo(d.userEmail); })) {
      write(KEYS.designs, designs.filter(function (d) { return !isDemo(d.userEmail); }));
    }

    const orders = read(KEYS.orders, []);
    if (orders.some(function (o) { return isDemo(o.email); })) {
      write(KEYS.orders, orders.filter(function (o) { return !isDemo(o.email); }));
    }

    const notifs = read(KEYS.notifs, []);
    if (notifs.some(function (n) { return isDemo(n.email); })) {
      write(KEYS.notifs, notifs.filter(function (n) { return !isDemo(n.email); }));
    }

    const cart = getCart();
    if (cart.some(function (l) { return l.design && isDemo(l.design.userEmail); })) {
      write(KEYS.cart, cart.filter(function (l) { return !(l.design && isDemo(l.design.userEmail)); }));
    }
  }

  function ensureOwnerAdmin() {
    const users = getUsers();
    const ownerEmail = 'admin@inkteegration.studio';
    const legacyEmail = 'admin@worncircuit.studio';
    let changed = false;
    let owner = users.find(function (u) { return u.email === ownerEmail; });
    const legacy = users.find(function (u) { return u.email === legacyEmail; });
    if (legacy && read(KEYS.session, null) === legacyEmail) write(KEYS.session, ownerEmail);
    if (!owner && legacy) {
      legacy.email = ownerEmail;
      legacy.role = 'admin';
      owner = legacy;
      changed = true;
      const designs = read(KEYS.designs, []);
      if (designs.some(function (d) { return d.userEmail === legacyEmail; })) {
        write(KEYS.designs, designs.map(function (d) {
          if (d.userEmail === legacyEmail) d.userEmail = ownerEmail;
          return d;
        }));
      }
      const orders = read(KEYS.orders, []);
      if (orders.some(function (o) { return o.email === legacyEmail; })) {
        write(KEYS.orders, orders.map(function (o) {
          if (o.email === legacyEmail) o.email = ownerEmail;
          return o;
        }));
      }
      const notifs = read(KEYS.notifs, []);
      if (notifs.some(function (n) { return n.email === legacyEmail; })) {
        write(KEYS.notifs, notifs.map(function (n) {
          if (n.email === legacyEmail) n.email = ownerEmail;
          return n;
        }));
      }
      const cart = read(KEYS.cart, []);
      if (cart.some(function (l) { return l.design && l.design.userEmail === legacyEmail; })) {
        cart.forEach(function (l) {
          if (l.design && l.design.userEmail === legacyEmail) l.design.userEmail = ownerEmail;
        });
        write(KEYS.cart, cart);
      }
    } else if (owner && legacy) {
      users.splice(users.indexOf(legacy), 1);
      changed = true;
    }
    if (owner) {
      if (owner.role !== 'admin') { owner.role = 'admin'; changed = true; }
    } else {
      users.push({
        name: 'Admin',
        email: ownerEmail,
        password: 'admin123',
        role: 'admin',
        joined: new Date().toISOString()
      });
      changed = true;
    }
    users.forEach(function (u) {
      if (u.email !== ownerEmail && u.role === 'admin') { u.role = 'customer'; changed = true; }
    });
    if (changed) saveUsers(users);
  }

  function migrateLegacyCurrency() {
    if (read(KEYS.currency, null) === 'PHP') return;
    const rate = 27;
    const roundPeso = function (n) { return Math.round(Number(n || 0) * rate); };
    const isLegacyValue = function (n) { return Number(n) > 0 && Number(n) < 200; };

    const products = read(KEYS.products, []);
    const orders = read(KEYS.orders, []);
    const cart = read(KEYS.cart, []);
    const legacyProducts = products.some(function (p) { return isLegacyValue(p.price); });
    const legacyOrders = orders.filter(function (o) {
      return (o.items || []).some(function (i) { return isLegacyValue(i.unit); }) ||
        (Number(o.total) > 0 && Number(o.total) < 500) ||
        isLegacyValue(o.subtotal);
    });
    const legacyCart = cart.filter(function (l) { return isLegacyValue(l.unit); });

    if (legacyProducts || legacyOrders.length || legacyCart.length) {
      orders.forEach(function (order) {
        const legacy = (order.items || []).some(function (i) { return isLegacyValue(i.unit); }) ||
          (Number(order.total) > 0 && Number(order.total) < 500) ||
          isLegacyValue(order.subtotal);
        if (!legacy) return;
        order.subtotal = roundPeso(order.subtotal);
        order.shipping = roundPeso(order.shipping);
        order.total = roundPeso(order.total);
        if (order.tax) order.tax = roundPeso(order.tax);
        if (order.discount) order.discount = roundPeso(order.discount);
        (order.items || []).forEach(function (item) {
          if (isLegacyValue(item.unit)) item.unit = roundPeso(item.unit);
        });
      });
      cart.forEach(function (line) {
        if (!isLegacyValue(line.unit)) return;
        line.unit = roundPeso(line.unit);
        if (line.lineTotal) line.lineTotal = roundPeso(line.lineTotal);
      });
      if (orders.length) write(KEYS.orders, orders);
      if (cart.length) write(KEYS.cart, cart);
    }

    write(KEYS.currency, 'PHP');
  }

  function migrateLegacySettings() {
    const stored = read(KEYS.settings, null);
    if (!stored) return;
    let changed = false;
    if (/portland|oregon/i.test(String(stored.address || ''))) {
      stored.address = DEFAULT_SETTINGS.address;
      changed = true;
    }
    if (/(^|[^A-Z])PT([^A-Z]|$)/.test(String(stored.hours || ''))) {
      stored.hours = DEFAULT_SETTINGS.hours;
      changed = true;
    }
    const email = String(stored.supportEmail || '').toLowerCase();
    if (email === 'hello@worncircuit.com' || email === 'hello@worncircuit.studio') {
      stored.supportEmail = DEFAULT_SETTINGS.supportEmail;
      changed = true;
    }
    const site = String(stored.siteName || '').trim().toLowerCase();
    if (site === 'worn circuit' || site === 'worn circuit print co.') {
      stored.siteName = DEFAULT_SETTINGS.siteName;
      changed = true;
    }
    if (changed) write(KEYS.settings, stored);
  }

  function migrateProductPalette() {
    if (read(KEYS.palette, null) === 'v3') return;
    const oldColors = {
      tee: ['bone', 'ink', 'orange', 'moss', 'sky', 'navy', 'charcoal', 'white', 'forest', 'maroon'],
      hoodie: ['bone', 'ink', 'oxblood', 'acid', 'navy', 'forest', 'charcoal', 'sand', 'teal'],
      cap: ['ink', 'orange', 'bone', 'moss', 'navy', 'sand', 'maroon', 'gold', 'white'],
      tote: ['natural', 'ink', 'orange', 'forest', 'navy', 'maroon', 'teal', 'sand', 'gold'],
      long: ['bone', 'ink', 'clay', 'sky', 'navy', 'forest', 'lilac', 'white', 'charcoal', 'maroon']
    };
    const newColors = ['pink', 'purple', 'grey', 'ash'];
    const defaults = {};
    PRODUCTS.forEach(function (p) { defaults[p.id] = p; });

    const stored = read(KEYS.products, null);
    if (Array.isArray(stored) && stored.length) {
      let changed = false;
      stored.forEach(function (p) {
        const next = defaults[p.id];
        if (!next) return;
        const colors = p.colors || [];
        const legacy = oldColors[p.id] && oldColors[p.id].join('|') === colors.join('|');
        if (legacy || colors.indexOf('charcoal') >= 0) {
          p.colors = next.colors.slice();
          changed = true;
          return;
        }
        newColors.forEach(function (key) {
          if (colors.indexOf(key) < 0) {
            colors.push(key);
            changed = true;
          }
        });
        p.colors = colors;
      });
      if (changed) write(KEYS.products, stored);
    } else {
      saveProducts(PRODUCTS);
    }

    const inv = read(KEYS.inventory, null) || {};
    let invChanged = false;
    getProducts().forEach(function (p, pi) {
      p.colors.forEach(function (c, ci) {
        if (inv[p.id + ':' + c] !== undefined) return;
        let stock = 12 + ((pi * 17 + ci * 23) % 54);
        if (p.id === 'cap' && c === 'orange') stock = 4;
        if (p.id === 'hoodie' && c === 'acid') stock = 6;
        if (p.id === 'tee' && c === 'moss') stock = 9;
        inv[p.id + ':' + c] = stock;
        invChanged = true;
      });
    });
    if (invChanged) write(KEYS.inventory, inv);
    write(KEYS.palette, 'v3');
  }

  function seed() {
    removeDemoAccounts();
    ensureOwnerAdmin();
    migrateLegacyCurrency();
    migrateLegacySettings();
    migrateProductPalette();
    if (read(KEYS.seed, null) === 'v6') return;

    saveProducts(PRODUCTS);

    const inv = read(KEYS.inventory, null) || {};
    getProducts().forEach(function (p, pi) {
      p.colors.forEach(function (c, ci) {
        if (inv[p.id + ':' + c] !== undefined) return;
        let stock = 12 + ((pi * 17 + ci * 23) % 54);
        if (p.id === 'cap' && c === 'orange') stock = 4;
        if (p.id === 'hoodie' && c === 'acid') stock = 6;
        if (p.id === 'tee' && c === 'moss') stock = 9;
        inv[p.id + ':' + c] = stock;
      });
    });
    write(KEYS.inventory, inv);

    if (!getDesigns().length) {
      const d4 = newDesign('tee', 'orange', 'maya@example.com');
      d4.id = 'dsg_orbit'; d4.name = 'Orbit Club'; d4.size = 'M'; d4.status = 'pending';
      d4.createdAt = daysAgo(4); d4.updatedAt = daysAgo(1);
      d4.views.front = [
        textItem('ORBIT', 74, 180, 90, '#1a1a18'),
        textItem('CLUB', 102, 272, 82, '#f2efe6')
      ];

      const d5 = newDesign('hoodie', 'ink', 'leo@example.com');
      d5.id = 'dsg_grid'; d5.name = 'Grid Lock'; d5.size = 'XL'; d5.status = 'approved';
      d5.createdAt = daysAgo(19); d5.updatedAt = daysAgo(14);
      d5.views.front = [
        textItem('GRID', 82, 172, 88, '#d9ff43'),
        textItem('LOCK', 86, 260, 80, '#f2efe6')
      ];
      write(KEYS.designs, [d4, d5]);
    }

    if (!getOrders().length) {
      write(KEYS.orders, [
        {
          id: 'WC-1029', email: 'maya@example.com', name: 'Maya Okafor', date: daysAgo(14),
          status: 'delivered', paymentStatus: 'paid', fulfillment: 'shipping', items: [
            { name: 'Signal Tee', productId: 'tee', color: 'orange', size: 'M', qty: 1, unit: 840, designId: 'dsg_orbit', thumb: null }
          ],
          subtotal: 840, shipping: 150, total: 990,
          address: { line1: '88 Katipunan Ave', city: 'Quezon City', state: 'NCR', zip: '1100', country: 'Philippines' },
          payment: { method: 'GCash', account: '0917 123 4567', last4: '4567', reference: 'GCASH-1029' }, timeline: makeTimeline('delivered', 14), note: ''
        }
      ]);
    }

    if (!read(KEYS.notifs, null)) {
      write(KEYS.notifs, [
        { id: 'ntf_3', email: 'all', title: 'New drop: Grid Lock capsule', body: 'Limited acid-on-ink hoodies are live in the shop this week.', type: 'drop', at: daysAgo(1.5), read: false }
      ]);
    }

    write(KEYS.seed, 'v6');
  }

  loadCustomColors();
  seed();

  /* ---------- export ---------- */
  window.WC = {
    KEYS: KEYS, STATUS_FLOW: STATUS_FLOW, STATUS_LABELS: STATUS_LABELS,
    COLORS: COLORS, TEXT_FONTS: TEXT_FONTS, TEXT_FONT_WEIGHTS: TEXT_FONT_WEIGHTS,
    INK_COLORS: INK_COLORS, VIEW_LABELS: VIEW_LABELS, MODEL_SOURCES: MODEL_SOURCES,
    read: read, write: write, uid: uid, money: money, escapeHTML: escapeHTML,
    paymentSummary: paymentSummary,
    getProducts: getProducts, getProduct: getProduct, saveProducts: saveProducts, colorOf: colorOf,
    addColorway: addColorway, removeColorway: removeColorway, addColorwayToProduct: addColorwayToProduct,
    isCustomColor: isCustomColor, normalizeHex: normalizeHex,
    currentUser: currentUser, getUsers: getUsers, saveUsers: saveUsers, signIn: signIn, signUp: signUp,
    signOut: signOut, isAdmin: isAdmin, hasAdmin: hasAdmin, createFirstAdmin: createFirstAdmin,
    getSettings: getSettings, saveSettings: saveSettings, getActivity: getActivity, logActivity: logActivity,
    getDesigns: getDesigns, getDesign: getDesign, saveDesign: saveDesign, deleteDesign: deleteDesign,
    newDesign: newDesign, getSides: getSides, getImages: getImages, priceFor: priceFor, shippingFor: shippingFor,
    getCart: getCart, addToCart: addToCart, updateCartQty: updateCartQty, removeCartLine: removeCartLine,
    setCartLineSelected: setCartLineSelected, setAllCartSelected: setAllCartSelected,
    cartCount: cartCount, cartTotals: cartTotals,
    getOrders: getOrders, getOrder: getOrder, createOrder: createOrder, updateOrderStatus: updateOrderStatus,
    setOrderPaymentStatus: setOrderPaymentStatus, setOrderFulfillment: setOrderFulfillment,
    getNotifications: getNotifications, addNotification: addNotification, markNotificationsRead: markNotificationsRead,
    productSVG: productSVG, productThumb: productThumb, designThumb: designThumb, designFace: designFace, printFace: printFace, sideFace: sideFace, garmentBounds: garmentBounds, orderItemThumb: orderItemThumb,
    openReceipt: openReceipt, receiptHTML: receiptHTML, shade: shade
  };
})();



