/* InkTeeGration - shop catalog */
(function () {
  'use strict';

  const state = { cat: 'All', sort: 'featured' };
  const grid = document.getElementById('shopGrid');
  const countEl = document.getElementById('resultCount');
  const backgrounds = { tee: '#c6dbe1', hoodie: '#d9ff43', cap: '#ff4a1c', tote: '#e2d8bf', long: '#e8c3b2' };
  let cardSeq = 0;

  function productCard(p) {
    const color = p.colors[0];
    const visual = p.image
      ? '<img class="shop-card-img" src="' + p.image + '" alt="' + WC.escapeHTML(p.name) + '">'
      : WC.productSVG(p.type, color, 'shop' + (++cardSeq));
    return '<article class="shop-card" data-product="' + p.id + '">' +
      '<div class="shop-card-visual" style="background:' + (backgrounds[p.id] || '#e9e4d7') + '">' +
        '<div class="shop-card-topline"><span class="badge">' + WC.escapeHTML(p.tag) + '</span><span class="mono" style="font-size:8px;color:rgba(16,16,16,.55)">' + WC.escapeHTML(p.category) + '</span></div>' +
        visual +
        '<button class="spin-launch" type="button" data-spin="' + p.id + '" title="View ' + WC.escapeHTML(p.name) + ' in 360°" aria-label="View ' + WC.escapeHTML(p.name) + ' in 360 degrees"><span>360°</span><small>View</small></button>' +
      '</div>' +
      '<div class="shop-card-body">' +
        '<div class="shop-card-title"><h3>' + WC.escapeHTML(p.name) + '</h3><span class="price">' + WC.money(p.price) + '</span></div>' +
        '<p class="shop-card-desc">' + WC.escapeHTML(p.desc) + '</p>' +
        '<div class="swatches" data-swatches>' +
          p.colors.map(function (c, i) {
            return '<button class="swatch ' + (i === 0 ? 'active' : '') + '" style="background:' + WC.colorOf(c).hex + '" data-color="' + c + '" title="' + WC.colorOf(c).name + '" aria-label="' + WC.colorOf(c).name + '"></button>';
          }).join('') +
          '<span class="swatch-count">' + p.colors.length + ' colors</span>' +
        '</div>' +
        '<div class="shop-card-foot">' +
          '<a class="btn btn--accent btn--sm" data-customize href="studio.html?product=' + p.id + '&color=' + color + '">Customize →</a>' +
          '<span class="mono" style="color:var(--muted);font-size:8px">' + p.sizes.length + ' sizes</span>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function render() {
    if (!grid) return;
    let list = WC.getProducts().filter(function (p) { return p.active !== false; });
    if (state.cat !== 'All') list = list.filter(function (p) { return p.category === state.cat; });
    if (state.sort === 'low') list.sort(function (a, b) { return a.price - b.price; });
    if (state.sort === 'high') list.sort(function (a, b) { return b.price - a.price; });
    if (state.sort === 'name') list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    grid.innerHTML = list.length
      ? list.map(productCard).join('')
      : '<div class="empty-state" style="grid-column:1/-1"><div class="glyph">∅</div><h4>No blanks in that lane</h4><p>Try another category — the full catalog is only five pieces deep.</p></div>';
    if (countEl) countEl.textContent = list.length + ' blank' + (list.length === 1 ? '' : 's');
  }

  /* ---------- 360° garment viewer ---------- */
  const spin = {
    overlay: null,
    viewerEl: null,
    viewer: null,
    loading: null,
    product: null,
    color: null,
    auto: true,
    failed: false
  };

  function spinSource(product) {
    return product && WC.MODEL_SOURCES ? WC.MODEL_SOURCES[product.type] : null;
  }

  function updateSpinToggle() {
    if (!spin.overlay) return;
    const toggle = spin.overlay.querySelector('#spinToggle');
    const hint = spin.overlay.querySelector('#spinHint');
    if (toggle) toggle.textContent = spin.auto ? 'Pause spin' : 'Resume spin';
    if (hint) hint.textContent = spin.failed
      ? 'Static preview · 3D model unavailable'
      : spin.auto ? 'Drag to spin · auto-rotating' : 'Drag to spin · paused';
  }

  function renderSpinFallback() {
    if (!spin.product || !spin.viewerEl) return;
    spin.failed = true;
    spin.viewerEl.innerHTML = '<div class="spin-fallback">' +
      WC.productSVG(spin.product.type, spin.color, 'spin-fallback-' + (++cardSeq)) +
      '<span>3D viewer unavailable — showing the standard garment view.</span>' +
    '</div>';
    updateSpinToggle();
  }

  function applySpinColor() {
    if (!spin.product || !spin.color) return;
    const color = WC.colorOf(spin.color);
    if (spin.overlay) {
      const name = spin.overlay.querySelector('#spinColorName');
      if (name) name.textContent = color.name;
      const customize = spin.overlay.querySelector('#spinCustomize');
      if (customize) customize.setAttribute('href', 'studio.html?product=' + spin.product.id + '&color=' + spin.color);
      spin.overlay.querySelectorAll('[data-spin-color]').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-spin-color') === spin.color);
      });
    }
    if (spin.failed) {
      renderSpinFallback();
      return;
    }
    if (spin.viewer) {
      spin.viewer.update({ color: spin.color, views: {} }, spin.product);
    }
  }

  function renderSpinSwatches() {
    if (!spin.overlay || !spin.product) return;
    const wrap = spin.overlay.querySelector('#spinSwatches');
    if (!wrap) return;
    wrap.innerHTML = spin.product.colors.map(function (c) {
      const color = WC.colorOf(c);
      return '<button type="button" class="swatch ' + (c === spin.color ? 'active' : '') + '" style="background:' + color.hex + '" data-spin-color="' + c + '" title="' + color.name + '" aria-label="' + color.name + '"></button>';
    }).join('');
  }

  function makeSpinViewer() {
    if (spin.loading) return;
    if (!spin.product || !spinSource(spin.product)) {
      renderSpinFallback();
      return;
    }
    spin.loading = import('./model-viewer.js?v=51').then(function (mod) {
      spin.loading = null;
      if (!spin.overlay || !spin.overlay.classList.contains('open') || !spin.product) return;
      spin.viewer = mod.createModelViewer(spin.viewerEl, {
        view: 'front',
        autoRotate: spin.auto,
        autoRotateSpeed: 1.6,
        onReady: function () {
          if (spin.viewer) spin.viewer.setAutoRotate(spin.auto);
          updateSpinToggle();
        },
        onError: function () {
          renderSpinFallback();
        }
      });
      spin.failed = false;
      spin.viewer.loadModel(spinSource(spin.product));
      spin.viewer.update({ color: spin.color, views: {} }, spin.product);
      spin.viewer.show();
      spin.viewer.setAutoRotate(spin.auto);
      updateSpinToggle();
    }).catch(function (err) {
      spin.loading = null;
      if (window.console && console.error) console.error('360 viewer could not load', err);
      renderSpinFallback();
    });
  }

  function loadSpinViewer() {
    if (!spin.product) return;
    if (!spinSource(spin.product)) {
      renderSpinFallback();
      return;
    }
    if (!spin.viewer) {
      makeSpinViewer();
      return;
    }
    spin.failed = false;
    spin.viewer.loadModel(spinSource(spin.product));
    spin.viewer.update({ color: spin.color, views: {} }, spin.product);
    spin.viewer.show();
    spin.viewer.setAutoRotate(spin.auto);
    updateSpinToggle();
  }

  function ensureSpinOverlay() {
    if (spin.overlay) return spin.overlay;
    const overlay = document.createElement('div');
    overlay.className = 'overlay spin-overlay';
    overlay.id = 'spinOverlay';
    overlay.innerHTML =
      '<div class="modal spin-modal" role="dialog" aria-modal="true" aria-label="360 degree garment viewer">' +
        '<div class="modal-head"><div><h3 id="spinTitle">360° garment</h3><div class="mono" id="spinMeta">Drag to spin</div></div><button class="modal-close" type="button" data-spin-close aria-label="Close 360 viewer">✕</button></div>' +
        '<div class="spin-body">' +
          '<div class="spin-stage">' +
            '<div class="spin-viewer" id="spinViewer"></div>' +
            '<span class="spin-badge">360°</span>' +
            '<span class="spin-hint" id="spinHint">Drag to spin · auto-rotating</span>' +
          '</div>' +
          '<div class="spin-side">' +
            '<div class="panel-label"><span>Garment color</span><span class="num" id="spinColorName">Bone</span></div>' +
            '<div class="spin-swatches" id="spinSwatches"></div>' +
            '<p class="spin-copy">Full 360° view. Drag to inspect the fit, then open the studio to add your artwork.</p>' +
            '<div class="spin-actions">' +
              '<button class="btn btn--ghost btn--block" type="button" id="spinToggle">Pause spin</button>' +
              '<a class="btn btn--accent btn--block" id="spinCustomize" href="#">Customize this garment →</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    spin.overlay = overlay;
    spin.viewerEl = overlay.querySelector('#spinViewer');

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.closest('[data-spin-close]')) closeSpin();
    });
    overlay.querySelector('#spinToggle').addEventListener('click', function () {
      spin.auto = !spin.auto;
      if (spin.viewer) spin.viewer.setAutoRotate(spin.auto);
      updateSpinToggle();
    });
    overlay.querySelector('#spinSwatches').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-spin-color]');
      if (!btn) return;
      spin.color = btn.getAttribute('data-spin-color');
      applySpinColor();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('open')) closeSpin();
    });
    return overlay;
  }

  function openSpin(productId, color) {
    const product = WC.getProduct(productId);
    if (!product) return;
    ensureSpinOverlay();

    if (spin.failed) {
      if (spin.viewer) {
        try { spin.viewer.dispose(); } catch (e) {}
        spin.viewer = null;
      }
      spin.viewerEl.innerHTML = '';
    }
    spin.failed = false;
    spin.product = product;
    spin.color = product.colors.indexOf(color) >= 0 ? color : product.colors[0];
    spin.overlay.querySelector('#spinTitle').textContent = product.name;
    spin.overlay.querySelector('#spinMeta').textContent = WC.money(product.price) + ' · 360° garment view';
    renderSpinSwatches();
    applySpinColor();
    spin.overlay.classList.add('open');
    document.body.classList.add('no-scroll');
    loadSpinViewer();
  }

  function closeSpin() {
    if (!spin.overlay) return;
    spin.overlay.classList.remove('open');
    if (spin.viewer) spin.viewer.hide();
    if (!document.querySelector('.overlay.open') && !document.querySelector('.drawer.open')) {
      document.body.classList.remove('no-scroll');
    }
  }

  if (grid) {
    grid.addEventListener('click', function (e) {
      const spinBtn = e.target.closest('[data-spin]');
      if (spinBtn) {
        const card = spinBtn.closest('.shop-card');
        const active = card.querySelector('.swatch.active');
        openSpin(spinBtn.getAttribute('data-spin'), active ? active.getAttribute('data-color') : null);
        return;
      }

      const swatch = e.target.closest('.swatch');
      if (swatch) {
        const card = swatch.closest('.shop-card');
        const product = WC.getProduct(card.getAttribute('data-product'));
        const color = swatch.getAttribute('data-color');
        card.querySelectorAll('.swatch').forEach(function (s) { s.classList.toggle('active', s === swatch); });
        const viz = card.querySelector('.shop-card-visual');
        const svg = viz.querySelector('svg');
        if (svg) svg.outerHTML = WC.productSVG(product.type, color, 'shop' + (++cardSeq));
        card.querySelector('[data-customize]').setAttribute('href', 'studio.html?product=' + product.id + '&color=' + color);
      }
    });
  }

  document.querySelectorAll('#categoryFilters .filter-chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      state.cat = chip.getAttribute('data-cat');
      document.querySelectorAll('#categoryFilters .filter-chip').forEach(function (c) { c.classList.toggle('active', c === chip); });
      render();
    });
  });

  const sort = document.getElementById('sortSelect');
  if (sort) sort.addEventListener('change', function () { state.sort = sort.value; render(); });

  render();
})();
