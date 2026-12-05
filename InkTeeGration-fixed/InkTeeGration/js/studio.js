/* InkTeeGration — design studio */
(function () {
  'use strict';

  const params = new URLSearchParams(location.search);
  const savedId = params.get('design');
  let design = savedId ? WC.getDesign(savedId) : null;
  if (!design) {
    design = WC.newDesign(params.get('product') || 'tee', params.get('color') || null, WC.currentUser() ? WC.currentUser().email : 'guest@inkteegration.studio');
  } else {
    design = JSON.parse(JSON.stringify(design));
  }
  let product = WC.getProduct(design.productId);
  if (!design.views) design.views = {};
  product.views.forEach(function (v) { if (!Array.isArray(design.views[v])) design.views[v] = []; });

  let activeView = product.views[0];
  let selectedId = null;
  let qty = 1;
  let dirty = false;
  let mode3d = false;
  let rotate = { y: -14, x: 4 };

  const $ = function (id) { return document.getElementById(id); };
  const productPick = $('productPick');
  const colorGrid = $('colorGrid');
  const colorDot = $('colorDot');
  const colorName = $('colorName');
  const colorCount = $('colorCount');
  const viewTabs = $('viewTabs');
  const viewNote = $('viewNote');
  const viewIndex = $('viewIndex');
  const layersEl = $('layers');
  const editorEl = $('editor');
  const layerCount = $('layerCount');
  const layerTotal = $('layerTotal');
  const mockupSvg = $('mockupSvg');
  const mockup3d = $('mockup3d');
  const printArea = $('printArea');
  const printInner = $('printInner');
  const priceTotal = $('priceTotal');
  const pricePer = $('pricePer');
  const priceBreakdown = $('priceBreakdown');
  const sizeRow = $('sizeRow');
  const qtyVal = $('qtyVal');
  const qtyHint = $('qtyHint');
  const discountLine = $('discountLine');
  const saveState = $('saveState');
  const designName = $('designName');
  const stageMeta = $('stageMeta');
  const viewLabel = $('viewLabel');
  const previewBadge = $('previewBadge');
  const mockupHolder = $('mockupHolder');
  const canvasArea = $('canvasArea');
  const stageHint = $('stageHint');
  const modelViewerEl = $('modelViewer');
  const undoBtn = $('undoBtn');
  const redoBtn = $('redoBtn');

  let modelViewer = null;
  let modelViewerPromise = null;
  let model3dActive = false;
  let modelUpdateTimer = null;

  const FONTS = WC.TEXT_FONTS || {
    'Archivo': "'Archivo', 'Arial Black', sans-serif",
    'Space Mono': "'Space Mono', 'Courier New', monospace",
    'Arial Black': "'Arial Black', Arial, sans-serif",
    'Impact': "Impact, 'Arial Black', sans-serif",
    'Georgia': "Georgia, serif"
  };
  function fontWeight(font) {
    return (WC.TEXT_FONT_WEIGHTS && WC.TEXT_FONT_WEIGHTS[font]) || 900;
  }

  const VIEW_ANGLES = { front: -14, right: -90, back: 180, left: 90 };
  // Real GLB meshes for every garment. The CSS 3D preview remains as a
  // fallback for file:// use and load failures.
  const MODEL_SOURCES = WC.MODEL_SOURCES;

  function currentItems() { return design.views[activeView] || []; }
  function selectedItem() { return currentItems().find(function (i) { return i.id === selectedId; }) || null; }
  function itemElement(id) { return printInner.querySelector('[data-item="' + id + '"]'); }

  function luminance(hex) {
    const h = String(hex).replace('#', '');
    const n = parseInt(h, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  function contrastColor() { return luminance(WC.colorOf(design.color).hex) < 0.55 ? '#f2efe6' : '#141412'; }

  function markDirty() {
    dirty = true;
    saveState.textContent = 'Unsaved changes';
    if (design.status === 'approved' || design.status === 'pending') design.status = 'draft';
  }
  function markSaved() {
    dirty = false;
    saveState.textContent = 'Saved just now';
  }

  /* ---------- undo / redo ---------- */
  const HISTORY_LIMIT = 30;
  let history = [];
  let historyIndex = -1;
  let historyKey = '';
  let historyAt = 0;

  function cloneDesign(source) {
    return JSON.parse(JSON.stringify(source));
  }

  function snapshotState() {
    return { design: cloneDesign(design), view: activeView, selectedId: selectedId };
  }

  function updateHistoryButtons() {
    if (undoBtn) undoBtn.disabled = historyIndex <= 0;
    if (redoBtn) redoBtn.disabled = historyIndex < 0 || historyIndex >= history.length - 1;
  }

  function recordHistory(key) {
    const now = Date.now();
    const entry = snapshotState();
    if (key && key === historyKey && now - historyAt < 800 && historyIndex === history.length - 1 && historyIndex > 0) {
      history[historyIndex] = entry;
    } else {
      if (historyIndex < history.length - 1) history = history.slice(0, historyIndex + 1);
      history.push(entry);
      if (history.length > HISTORY_LIMIT) history.shift();
      historyIndex = history.length - 1;
    }
    historyKey = key || '';
    historyAt = now;
    updateHistoryButtons();
  }

  // Keep the current history entry aligned after save metadata changes.
  function syncHistoryEntry() {
    if (historyIndex < 0) return;
    history[historyIndex] = snapshotState();
  }

  function seedHistory() {
    history = [snapshotState()];
    historyIndex = 0;
    historyKey = '';
    historyAt = 0;
    updateHistoryButtons();
  }

  function restoreHistory(index) {
    const entry = history[index];
    if (!entry) return;
    historyIndex = index;
    design = cloneDesign(entry.design);
    product = WC.getProduct(design.productId);
    if (!design.views) design.views = {};
    product.views.forEach(function (v) { if (!Array.isArray(design.views[v])) design.views[v] = []; });
    activeView = product.views.indexOf(entry.view) >= 0 ? entry.view : product.views[0];
    selectedId = entry.selectedId;
    if (selectedId && !(design.views[activeView] || []).some(function (item) { return item.id === selectedId; })) selectedId = null;
    designName.value = design.name === 'Untitled design' ? '' : (design.name || '');
    markDirty();
    renderAll();
    if (mode3d) set3D(true);
    historyKey = '';
    historyAt = 0;
    updateHistoryButtons();
  }

  function undo() {
    if (historyIndex <= 0) return;
    restoreHistory(historyIndex - 1);
  }

  function redo() {
    if (historyIndex >= history.length - 1) return;
    restoreHistory(historyIndex + 1);
  }

  /* ---------- render: left panel ---------- */
  function renderProductPick() {
    const products = WC.getProducts().filter(function (p) { return p.active !== false; });
    productPick.innerHTML = products.map(function (p) {
      return '<button data-product="' + p.id + '" class="' + (p.id === design.productId ? 'active' : '') + '">' +
        '<span class="mini">' + WC.productSVG(p.type, p.colors[0], 'pick-' + p.id) + '</span>' +
        '<span><strong>' + WC.escapeHTML(p.name) + '</strong><small>' + WC.money(p.price) + ' · ' + WC.escapeHTML(p.category) + '</small></span>' +
        '<span class="tick">✓</span>' +
      '</button>';
    }).join('');
    productPick.querySelectorAll('[data-product]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-product');
        if (id === design.productId) return;
        const next = WC.getProduct(id);
        const hasArt = WC.getSides(design).length > 0;
        if (hasArt && !confirm('Changing the garment clears artwork on this design. Continue?')) return;
        design.productId = next.id;
        design.color = next.colors[0];
        design.size = next.sizes[Math.min(2, next.sizes.length - 1)];
        const views = {};
        next.views.forEach(function (v) { views[v] = []; });
        design.views = views;
        product = next;
        activeView = product.views[0];
        selectedId = null;
        qty = 1;
        markDirty();
        renderAll();
        if (mode3d) set3D(true);
        recordHistory(null);
      });
    });
    $('productPriceTag').textContent = WC.money(product.price);
  }

  function renderColors() {
    colorGrid.innerHTML = product.colors.map(function (c) {
      const color = WC.colorOf(c);
      return '<button class="color-swatch ' + (c === design.color ? 'active' : '') + '" data-color="' + c + '" style="background:' + color.hex + '" title="' + color.name + '" aria-label="' + color.name + '"></button>';
    }).join('');
    const color = WC.colorOf(design.color);
    colorDot.style.background = color.hex;
    colorName.textContent = color.name;
    colorCount.textContent = product.colors.length;
    colorGrid.querySelectorAll('[data-color]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const next = btn.getAttribute('data-color');
        if (next === design.color) return;
        design.color = next;
        markDirty();
        renderColors();
        renderMockup();
        recordHistory(null);
      });
    });
  }

  function renderViews() {
    viewTabs.innerHTML = ['front', 'back', 'left', 'right'].map(function (v) {
      const supported = product.views.indexOf(v) >= 0;
      return '<button data-view="' + v + '" class="' + (v === activeView ? 'active' : '') + '" ' + (supported ? '' : 'disabled') + '>' + WC.VIEW_LABELS[v] + '</button>';
    }).join('');
    viewTabs.querySelectorAll('[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        activeView = btn.getAttribute('data-view');
        selectedId = null;
        renderViews();
        renderMockup();
        renderPrint();
        renderLayers();
        renderEditor();
        updateStageLabels();
        markDirty();
        if (mode3d && model3dActive) {
          if (modelViewer) modelViewer.setView(activeView);
        } else if (mode3d) {
          rotate.y = VIEW_ANGLES[activeView];
          mockupHolder.style.transform = 'rotateY(' + rotate.y + 'deg) rotateX(' + rotate.x + 'deg)';
        }
      });
    });
    viewIndex.textContent = activeView.charAt(0).toUpperCase() + ' / ' + (product.views.indexOf(activeView) + 1);
    viewNote.textContent = activeView === 'front' ? 'Front view. Drag artwork anywhere on the garment.'
      : activeView === 'back' ? 'Back view. Drag artwork anywhere on the garment.'
      : activeView === 'left' ? 'Left sleeve view. Keep it compact — max 4 × 4 in.'
      : activeView === 'right' ? 'Right sleeve view. Keep it compact — max 4 × 4 in.'
      : 'Front view.';
    updateStageLabels();
  }

  function updateStageLabels() {
    const view = WC.VIEW_LABELS[activeView] || 'Front';
    viewLabel.textContent = view.toUpperCase() + ' VIEW · ' + (mode3d ? '3D' : '2D');
    stageMeta.textContent = currentItems().length + ' item' + (currentItems().length === 1 ? '' : 's') + ' · ' + view.toLowerCase();
    stageHint.textContent = mode3d
      ? (model3dActive ? 'Drag to rotate · scroll to zoom' : 'Drag to spin · lightweight 3D preview')
      : currentItems().length
        ? (selectedId ? 'Drag to move · corner to resize · top handle to rotate' : 'Drag artwork to move · tap to select and edit')
        : 'Add text or upload art to start';
  }

  /* ---------- render: mockup & artwork ---------- */
  function renderMockup() {
    mockupSvg.innerHTML = WC.productSVG(product.type, design.color, 'studio-main', activeView);
    render3D();
    scheduleModelUpdate();
  }

  function scheduleModelUpdate() {
    if (!modelViewer || !model3dActive) return;
    clearTimeout(modelUpdateTimer);
    modelUpdateTimer = setTimeout(function () {
      if (modelViewer && model3dActive) modelViewer.update(design, product);
    }, 80);
  }

  function update3DSize() {
    const w = mockupHolder.clientWidth || 620;
    const depth = Math.round(Math.max(42, Math.min(86, w * 0.14)));
    mockupHolder.style.setProperty('--stage-w', w + 'px');
    mockupHolder.style.setProperty('--depth', depth + 'px');
  }

  function render3D() {
    if (!mockup3d) return;
    update3DSize();
    const faces = {
      front: WC.designFace(design, 'front'),
      back: WC.designFace(design, 'back'),
      left: WC.sideFace(design, 'left'),
      right: WC.sideFace(design, 'right')
    };
    mockup3d.querySelectorAll('[data-face]').forEach(function (face) {
      const key = face.getAttribute('data-face');
      face.style.backgroundImage = faces[key] ? 'url("' + faces[key] + '")' : 'none';
    });
  }

  function itemHandles() {
    return '<span class="item-handle item-handle--rotate" data-handle="rotate" role="button" aria-label="Rotate artwork">↻</span>' +
      '<span class="item-handle item-handle--resize" data-handle="resize" role="button" aria-label="Resize artwork">↘</span>';
  }

  function itemHTML(item) {
    const selected = item.id === selectedId;
    if (item.type === 'text') {
      return '<div class="design-item ' + (selected ? 'selected' : '') + '" data-item="' + item.id + '" style="left:' + item.x + 'px;top:' + item.y + 'px;transform:rotate(' + (item.rotation || 0) + 'deg);transform-origin:center">' +
        '<div class="item-text" style="font-size:' + item.size + 'px;color:' + WC.escapeHTML(item.color) + ';font-family:' + (FONTS[item.font] || FONTS['Archivo']) + ';font-weight:' + fontWeight(item.font) + '">' + WC.escapeHTML(item.text) + '</div>' +
        itemHandles() +
      '</div>';
    }
    return '<div class="design-item ' + (selected ? 'selected' : '') + '" data-item="' + item.id + '" style="left:' + item.x + 'px;top:' + item.y + 'px;width:' + item.width + 'px;transform:rotate(' + (item.rotation || 0) + 'deg);transform-origin:center">' +
      '<img src="' + WC.escapeHTML(item.src) + '" alt="" draggable="false">' +
      itemHandles() +
    '</div>';
  }

  function renderPrint() {
    const area = product.print[activeView] || product.print.front;
    printArea.style.top = area.top + '%';
    printArea.style.left = area.left + '%';
    printArea.style.width = area.width + '%';
    printArea.style.height = area.height + '%';
    printInner.innerHTML = currentItems().map(itemHTML).join('');
    applyScale();
    updateStageLabels();
    layerTotal.textContent = WC.getSides(design).reduce(function (n, v) { return n + design.views[v].length; }, 0) + ' art';
    render3D();
    scheduleModelUpdate();
  }

  function applyScale() {
    const w = printArea.clientWidth;
    if (!w) return;
    printInner.style.transform = 'scale(' + (w / 420) + ')';
    printInner.style.setProperty('--ui-scale', (420 / w).toFixed(4));
  }

  let resizeTimer;
  const ro = new ResizeObserver(function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { applyScale(); update3DSize(); }, 30);
  });
  ro.observe(printArea);
  window.addEventListener('resize', function () { applyScale(); update3DSize(); });

  /* ---------- render: layers / editor ---------- */
  function renderLayers() {
    const items = currentItems();
    layerCount.textContent = items.length;
    layerTotal.textContent = WC.getSides(design).reduce(function (n, v) { return n + design.views[v].length; }, 0) + ' art';
    if (!items.length) {
      layersEl.innerHTML = '<div class="layer-empty">No artwork on the ' + (WC.VIEW_LABELS[activeView] || '').toLowerCase() + ' yet.</div>';
      return;
    }
    layersEl.innerHTML = items.slice().reverse().map(function (item) {
      const label = item.type === 'text' ? (item.text || 'Text').split('\n')[0].slice(0, 24) : 'Uploaded image';
      return '<button class="layer-row ' + (item.id === selectedId ? 'active' : '') + '" data-layer="' + item.id + '">' +
        '<span class="type-icon">' + (item.type === 'text' ? 'T' : '▣') + '</span><span class="name">' + WC.escapeHTML(label) + '</span>' +
        (item.id === selectedId ? '<span>✎</span>' : '') +
      '</button>';
    }).join('');
    layersEl.querySelectorAll('[data-layer]').forEach(function (btn) {
      btn.addEventListener('click', function () { selectItem(btn.getAttribute('data-layer')); });
    });
  }

  function renderEditor() {
    const item = selectedItem();
    if (!item) {
      editorEl.innerHTML = '<p class="panel-note" style="margin-top:12px">Select an item on the garment or in the layer list to edit its size, color, and type.</p>';
      return;
    }
    if (item.type === 'text') {
      editorEl.innerHTML = '<div class="editor-box">' +
        '<div class="panel-label" style="margin:0"><span>Selected text</span><span class="num">T</span></div>' +
        '<textarea class="textarea" id="edText" style="min-height:56px;padding:8px;font-size:11px" placeholder="Type something">' + WC.escapeHTML(item.text) + '</textarea>' +
        '<div class="row2">' +
          '<div><span class="mini-label">Ink color</span><input type="color" id="edColor" value="' + item.color + '">' +
            '<div class="ink-swatches">' +
              (WC.INK_COLORS || []).map(function (c) {
                return '<button type="button" class="ink-swatch ' + (String(item.color).toLowerCase() === c.hex.toLowerCase() ? 'active' : '') + '" data-ink="' + c.hex + '" style="background:' + c.hex + '" title="' + c.name + '" aria-label="' + c.name + ' ink"></button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div><span class="mini-label">Typeface</span><select class="select" id="edFont" style="padding:5px 8px;font-size:9px;border-width:1.5px">' +
            Object.keys(FONTS).map(function (f) { return '<option value="' + f + '" ' + (item.font === f ? 'selected' : '') + '>' + f + '</option>'; }).join('') +
          '</select></div>' +
        '</div>' +
        '<div><span class="mini-label">Size — <span id="edSizeVal">' + item.size + ' px</span></span><input type="range" id="edSize" min="10" max="1000" value="' + item.size + '"></div>' +
        '<div><span class="mini-label">Rotation — <span id="edRotVal">' + (item.rotation || 0) + '°</span></span><input type="range" id="edRot" min="-180" max="180" value="' + (item.rotation || 0) + '"></div>' +
        '<div class="editor-actions"><button class="tool-btn" id="edDuplicate">Duplicate</button><button class="tool-btn btn-danger" id="edDelete">Delete</button></div>' +
      '</div>';
      const el = itemElement(item.id);
      const textEl = el ? el.querySelector('.item-text') : null;
      editorEl.querySelector('#edText').addEventListener('input', function (e) {
        item.text = e.target.value;
        if (textEl) textEl.textContent = item.text;
        const layerName = layersEl.querySelector('[data-layer="' + item.id + '"] .name');
        if (layerName) layerName.textContent = (item.text || 'Text').split('\n')[0].slice(0, 24);
        markDirty();
        scheduleModelUpdate();
        recordHistory('edit-text:' + item.id);
      });
      editorEl.querySelector('#edColor').addEventListener('input', function (e) {
        item.color = e.target.value;
        if (textEl) textEl.style.color = item.color;
        editorEl.querySelectorAll('[data-ink]').forEach(function (btn) {
          btn.classList.toggle('active', btn.getAttribute('data-ink').toLowerCase() === item.color.toLowerCase());
        });
        markDirty();
        scheduleModelUpdate();
        recordHistory('edit-color:' + item.id);
      });
      editorEl.querySelectorAll('[data-ink]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          item.color = btn.getAttribute('data-ink');
          editorEl.querySelector('#edColor').value = item.color;
          if (textEl) textEl.style.color = item.color;
          editorEl.querySelectorAll('[data-ink]').forEach(function (swatch) {
            swatch.classList.toggle('active', swatch === btn);
          });
          markDirty();
          scheduleModelUpdate();
          recordHistory('edit-color:' + item.id);
        });
      });
      editorEl.querySelector('#edFont').addEventListener('change', function (e) {
        item.font = e.target.value;
        if (textEl) {
          textEl.style.fontFamily = FONTS[item.font];
          textEl.style.fontWeight = fontWeight(item.font);
        }
        markDirty();
        scheduleModelUpdate();
        recordHistory('edit-font:' + item.id);
      });
      editorEl.querySelector('#edSize').addEventListener('input', function (e) {
        item.size = Math.min(1000, Number(e.target.value));
        if (textEl) textEl.style.fontSize = item.size + 'px';
        editorEl.querySelector('#edSizeVal').textContent = item.size + ' px';
        markDirty();
        scheduleModelUpdate();
        recordHistory('edit-size:' + item.id);
      });
      editorEl.querySelector('#edRot').addEventListener('input', function (e) {
        item.rotation = Number(e.target.value);
        if (el) el.style.transform = 'rotate(' + item.rotation + 'deg)';
        editorEl.querySelector('#edRotVal').textContent = item.rotation + '°';
        markDirty();
        scheduleModelUpdate();
        recordHistory('edit-rot:' + item.id);
      });
    } else {
      editorEl.innerHTML = '<div class="editor-box">' +
        '<div class="panel-label" style="margin:0"><span>Selected image</span><span class="num">IMG</span></div>' +
        '<div><span class="mini-label">Width — <span id="edWVal">' + Math.round(item.width) + ' px</span></span><input type="range" id="edWidth" min="40" max="1000" value="' + item.width + '"></div>' +
        '<div><span class="mini-label">Rotation — <span id="edRotVal">' + (item.rotation || 0) + '°</span></span><input type="range" id="edRot" min="-180" max="180" value="' + (item.rotation || 0) + '"></div>' +
        '<div class="editor-actions"><button class="tool-btn" id="edDuplicate">Duplicate</button><button class="tool-btn btn-danger" id="edDelete">Delete</button></div>' +
      '</div>';
      const el = itemElement(item.id);
      const img = el ? el.querySelector('img') : null;
      editorEl.querySelector('#edWidth').addEventListener('input', function (e) {
        item.width = Math.min(1000, Number(e.target.value));
        item.height = item.aspect ? item.width / item.aspect : item.width;
        if (el) el.style.width = item.width + 'px';
        editorEl.querySelector('#edWVal').textContent = Math.round(item.width) + ' px';
        markDirty();
        scheduleModelUpdate();
        recordHistory('edit-width:' + item.id);
      });
      editorEl.querySelector('#edRot').addEventListener('input', function (e) {
        item.rotation = Number(e.target.value);
        if (el) el.style.transform = 'rotate(' + item.rotation + 'deg)';
        editorEl.querySelector('#edRotVal').textContent = item.rotation + '°';
        markDirty();
        scheduleModelUpdate();
        recordHistory('edit-rot:' + item.id);
      });
    }
    editorEl.querySelector('#edDuplicate').addEventListener('click', duplicateSelected);
    editorEl.querySelector('#edDelete').addEventListener('click', deleteSelected);
  }

  function selectItem(id) {
    selectedId = id;
    printInner.querySelectorAll('.design-item').forEach(function (el) {
      el.classList.toggle('selected', el.getAttribute('data-item') === id);
    });
    renderLayers();
    renderEditor();
    updateStageLabels();
  }

  function duplicateSelected() {
    const item = selectedItem();
    if (!item) return;
    const copy = JSON.parse(JSON.stringify(item));
    copy.id = WC.uid('itm');
    copy.x = item.x + 20;
    copy.y = item.y + 20;
    currentItems().push(copy);
    selectedId = copy.id;
    markDirty();
    renderPrint();
    renderLayers();
    renderEditor();
    renderPricing();
    recordHistory(null);
  }

  function deleteSelected() {
    const items = currentItems();
    const idx = items.findIndex(function (i) { return i.id === selectedId; });
    if (idx < 0) return;
    items.splice(idx, 1);
    selectedId = null;
    markDirty();
    renderPrint();
    renderLayers();
    renderEditor();
    renderPricing();
    recordHistory(null);
  }

  /* ---------- pricing / options ---------- */
  function renderPricing() {
    const priced = WC.priceFor(design, qty);
    priceTotal.textContent = WC.money(priced.total);
    pricePer.textContent = qty + ' piece' + (qty > 1 ? 's' : '') + ' · ' + WC.money(priced.unit) + ' each';
    let breakHTML = '';
    breakHTML += '<div class="price-row"><span>Blank — ' + WC.escapeHTML(product.name) + '</span><span>' + WC.money(priced.base) + '</span></div>';
    breakHTML += '<div class="price-row"><span>Print sides × ' + priced.sides + '</span><span>' + WC.money(priced.sideFee) + '</span></div>';
    if (priced.images) breakHTML += '<div class="price-row"><span>Uploaded art × ' + priced.images + '</span><span>' + WC.money(priced.imageFee) + '</span></div>';
    breakHTML += '<div class="price-row"><span>Quantity</span><span>× ' + qty + '</span></div>';
    if (priced.discount > 0) breakHTML += '<div class="price-row discount"><span>Volume — ' + Math.round(priced.discountRate * 100) + '%</span><span>−' + WC.money(priced.discount) + '</span></div>';
    breakHTML += '<div class="price-total"><span>Order subtotal</span><span>' + WC.money(priced.total) + '</span></div>';
    priceBreakdown.innerHTML = breakHTML;

    qtyVal.textContent = qty;
    qtyHint.textContent = qty >= 25 ? '15% off applied' : qty >= 10 ? '10% off applied' : qty >= 5 ? '5% off applied' : '5+ saves 5%';
    let msg = '';
    if (qty < 5) msg = 'Add ' + (5 - qty) + ' more to unlock 5% off.';
    else if (qty < 10) msg = '5% off applied. 10 pieces unlocks 10%.';
    else if (qty < 25) msg = '10% off applied. 25 pieces unlocks 15%.';
    else msg = '15% volume discount applied.';
    if (priced.total < 2500) msg += ' Add ' + WC.money(2500 - priced.total) + ' for free shipping.';
    else msg += ' Free shipping unlocked.';
    discountLine.textContent = msg;

    const specs = product.type === 'cap'
      ? 'Front panel only. Max print 4 × 2.5 in. Curved embroidery or DTF. 48-hour proof review.'
      : product.type === 'tote'
      ? 'Front / back max print 12 × 13 in. Water-based inks. 48-hour proof review.'
      : 'Front / back max print 14 × 16 in. Sleeves max 4 × 4 in. Water-based inks. 48-hour proof review.';
    $('printSpecs').textContent = specs;
  }

  function renderSizes() {
    sizeRow.innerHTML = product.sizes.map(function (s) {
      return '<button class="size-btn ' + (s === design.size ? 'active' : '') + '" data-size="' + s + '">' + s + '</button>';
    }).join('');
    sizeRow.querySelectorAll('[data-size]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const next = btn.getAttribute('data-size');
        if (next === design.size) return;
        design.size = next;
        markDirty();
        renderSizes();
        recordHistory(null);
      });
    });
    $('sizeHint').textContent = product.type === 'cap' || product.type === 'tote' ? 'One size' : 'Unisex fit';
  }

  function setQty(next) {
    qty = Math.max(1, Math.min(99, next));
    renderPricing();
  }

  /* ---------- add artwork ---------- */
  function addText() {
    const isSleeve = activeView === 'left' || activeView === 'right';
    const count = currentItems().length;
    const item = {
      id: WC.uid('itm'), type: 'text', text: isSleeve ? 'WC' : 'YOUR TEXT',
      x: isSleeve ? 120 : 50, y: isSleeve ? 220 : 170 + count * 18,
      size: isSleeve ? 80 : 48, color: contrastColor(), rotation: 0, font: 'Archivo'
    };
    currentItems().push(item);
    selectedId = item.id;
    markDirty();
    renderPrint();
    renderLayers();
    renderEditor();
    renderPricing();
    recordHistory(null);
    setTimeout(function () {
      const input = document.getElementById('edText');
      if (input) { input.focus(); input.select(); }
    }, 40);
  }

  function prepareImage(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = function () {
        const src = reader.result;
        const img = new Image();
        img.onerror = reject;
        img.onload = function () {
          const w0 = img.naturalWidth || 400;
          const h0 = img.naturalHeight || 400;
          if (file.type === 'image/svg+xml') return resolve({ src: src, w: w0, h: h0 });
          const max = 700;
          const scale = Math.min(1, max / Math.max(w0, h0));
          const w = Math.max(1, Math.round(w0 * scale));
          const h = Math.max(1, Math.round(h0 * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve({ src: canvas.toDataURL('image/png'), w: w, h: h });
        };
        img.src = src;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleImage(file) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      WCUI.toast('File too large', 'Keep uploads under 8MB.', 'warn');
      return;
    }
    try {
      const prepared = await prepareImage(file);
      const width = 170;
      const aspect = prepared.w / prepared.h;
      const item = {
        id: WC.uid('itm'), type: 'image', src: prepared.src,
        x: 125, y: 180, width: width, height: width / aspect,
        aspect: aspect, rotation: 0
      };
      currentItems().push(item);
      selectedId = item.id;
      markDirty();
      renderPrint();
      renderLayers();
      renderEditor();
      renderPricing();
      recordHistory(null);
      WCUI.toast('Image added', 'Drag it anywhere on the garment.');
    } catch (err) {
      WCUI.toast('Could not read image', 'Try a PNG, JPG, or WEBP file.', 'warn');
    }
  }

  function centerArtwork() {
    const items = currentItems();
    if (!items.length) {
      WCUI.toast('Nothing to center', 'Add text or artwork to this view first.', 'warn');
      return;
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    items.forEach(function (item) {
      const el = itemElement(item.id);
      let w = el && el.offsetWidth;
      let h = el && el.offsetHeight;
      if (!w) {
        w = item.type === 'text'
          ? Math.max(item.size, String(item.text || '').length * item.size * 0.55)
          : (item.width || 100);
      }
      if (!h) h = item.type === 'text' ? item.size * 1.2 : (item.height || w);
      minX = Math.min(minX, item.x); minY = Math.min(minY, item.y);
      maxX = Math.max(maxX, item.x + w); maxY = Math.max(maxY, item.y + h);
    });

    const area = product.print[activeView] || product.print.front;
    const scale = (area.width / 100 * 500) / 420;
    let targetX = 210;
    let targetY = 260;
    if (activeView !== 'left' && activeView !== 'right') {
      const bounds = WC.garmentBounds(product);
      targetX = ((bounds.left + bounds.width / 2) - area.left / 100 * 500) / scale;
      targetY = ((bounds.top + bounds.height / 2) - area.top / 100 * 560) / scale;
    }
    const dx = targetX - (minX + maxX) / 2;
    const dy = targetY - (minY + maxY) / 2;
    items.forEach(function (item) {
      item.x = Math.round(item.x + dx);
      item.y = Math.round(item.y + dy);
    });
    markDirty();
    renderPrint();
    recordHistory(null);
    WCUI.toast('Artwork centered', activeView === 'left' || activeView === 'right'
      ? 'The group is centered on the sleeve print area.'
      : 'The group is centered on the garment.');
  }

  /* ---------- dragging / resizing / rotating ---------- */
  let drag = null;
  let itemGesture = null;

  function stageScale() {
    return (printArea.clientWidth / 420) || 1;
  }

  function startHandleGesture(e, item, el, mode) {
    const rect = printArea.getBoundingClientRect();
    const scale = stageScale();
    const boxW = el.offsetWidth || (item.type === 'image' ? item.width : 0);
    const boxH = el.offsetHeight || (item.type === 'image' ? item.height : 0);
    const originX = rect.left + (item.x + boxW / 2) * scale;
    const originY = rect.top + (item.y + boxH / 2) * scale;
    const dx = e.clientX - originX;
    const dy = e.clientY - originY;
    itemGesture = {
      mode: mode,
      item: item,
      el: el,
      originX: originX,
      originY: originY,
      startDist: Math.max(12, Math.hypot(dx, dy)),
      startAngle: Math.atan2(dy, dx) * 180 / Math.PI,
      origSize: item.size,
      origWidth: item.width,
      origRotation: item.rotation || 0,
      moved: false
    };
    document.addEventListener('pointermove', onHandleMove);
    document.addEventListener('pointerup', endHandleGesture, { once: true });
  }

  function onHandleMove(e) {
    if (!itemGesture) return;
    const item = itemGesture.item;
    const dx = e.clientX - itemGesture.originX;
    const dy = e.clientY - itemGesture.originY;
    if (itemGesture.mode === 'resize') {
      const factor = Math.hypot(dx, dy) / itemGesture.startDist;
      if (Math.abs(factor - 1) > 0.005) itemGesture.moved = true;
      if (item.type === 'text') {
        const next = Math.max(10, Math.min(1000, Math.round(itemGesture.origSize * factor)));
        if (next !== item.size) {
          item.size = next;
          const textEl = itemGesture.el.querySelector('.item-text');
          if (textEl) textEl.style.fontSize = next + 'px';
        }
      } else {
        const next = Math.max(40, Math.min(1000, Math.round(itemGesture.origWidth * factor)));
        if (next !== item.width) {
          item.width = next;
          item.height = item.aspect ? next / item.aspect : next;
          itemGesture.el.style.width = next + 'px';
        }
      }
      return;
    }
    let next = itemGesture.origRotation + (Math.atan2(dy, dx) * 180 / Math.PI) - itemGesture.startAngle;
    next = ((next + 180) % 360 + 360) % 360 - 180;
    next = Math.round(next * 10) / 10;
    if (Math.abs(next - item.rotation) > 0.1) {
      item.rotation = next;
      itemGesture.el.style.transform = 'rotate(' + next + 'deg)';
      itemGesture.moved = true;
    }
  }

  function endHandleGesture() {
    document.removeEventListener('pointermove', onHandleMove);
    const gesture = itemGesture;
    itemGesture = null;
    if (gesture && gesture.moved) {
      markDirty();
      scheduleModelUpdate();
      renderPrint();
      renderEditor();
      recordHistory(null);
    }
  }

  printInner.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    const handle = e.target.closest('[data-handle]');
    if (handle) {
      const handleEl = handle.closest('.design-item');
      const handleItem = handleEl && currentItems().find(function (i) { return i.id === handleEl.getAttribute('data-item'); });
      if (!handleItem) return;
      e.preventDefault();
      e.stopPropagation();
      selectItem(handleItem.id);
      startHandleGesture(e, handleItem, handleEl, handle.getAttribute('data-handle'));
      return;
    }
    const el = e.target.closest('.design-item');
    if (!el) {
      selectedId = null;
      printInner.querySelectorAll('.design-item').forEach(function (n) { n.classList.remove('selected'); });
      renderLayers();
      renderEditor();
      updateStageLabels();
      return;
    }
    const item = currentItems().find(function (i) { return i.id === el.getAttribute('data-item'); });
    if (!item) return;
    e.preventDefault();
    e.stopPropagation();
    selectItem(item.id);
    drag = { item: item, el: el, startX: e.clientX, startY: e.clientY, origX: item.x, origY: item.y, scale: stageScale(), moved: false };
    document.addEventListener('pointermove', onDrag);
    document.addEventListener('pointerup', endDrag, { once: true });
  });

  function onDrag(e) {
    if (!drag) return;
    const dx = (e.clientX - drag.startX) / drag.scale;
    const dy = (e.clientY - drag.startY) / drag.scale;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) drag.moved = true;
    drag.item.x = Math.round(drag.origX + dx);
    drag.item.y = Math.round(drag.origY + dy);
    drag.el.style.left = drag.item.x + 'px';
    drag.el.style.top = drag.item.y + 'px';
  }
  function endDrag() {
    document.removeEventListener('pointermove', onDrag);
    if (drag && drag.moved) {
      markDirty();
      scheduleModelUpdate();
      recordHistory(null);
    }
    drag = null;
  }

  /* ---------- 3D preview ---------- */
  function modelSource() {
    return MODEL_SOURCES[product.type] || null;
  }

  function ensureModelViewer(url) {
    if (location.protocol === 'file:') {
      useCss3dFallback('server');
      return;
    }
    if (modelViewer) {
      modelViewer.loadModel(url);
      modelViewer.update(design, product);
      modelViewer.setView(activeView);
      modelViewer.show();
      return;
    }
    if (modelViewerPromise) return;
    modelViewerEl.classList.add('active');
    modelViewerPromise = import('./model-viewer.js?v=51').then(function (mod) {
      modelViewer = mod.createModelViewer(modelViewerEl, {
        view: activeView,
        onReady: function () {
          if (!mode3d || modelSource() !== url) return;
          model3dActive = true;
          canvasArea.classList.add('has-model3d');
          modelViewerEl.classList.add('active');
          mockupHolder.classList.remove('threed');
          mockupHolder.classList.remove('dragging');
          mockupHolder.style.transform = '';
          if (modelViewer) {
            modelViewer.update(design, product);
            modelViewer.setView(activeView);
            modelViewer.show();
          }
          updateStageLabels();
        },
        onError: function () {
          modelViewerPromise = null;
          useCss3dFallback();
        }
      });
      modelViewer.loadModel(url);
      modelViewer.update(design, product);
      if (mode3d && modelSource() === url) modelViewer.show();
    }).catch(function (err) {
      modelViewerPromise = null;
      if (window.console && console.error) console.error('3D viewer could not load', err);
      useCss3dFallback();
    });
  }

  function useCss3dFallback(reason) {
    model3dActive = false;
    modelViewerEl.classList.remove('active');
    canvasArea.classList.remove('has-model3d');
    if (modelViewer) modelViewer.hide();
    if (!mode3d) return;
    const target = typeof VIEW_ANGLES[activeView] === 'number' ? VIEW_ANGLES[activeView] : -14;
    rotate = { y: target, x: 6 };
    mockupHolder.classList.add('threed');
    mockupHolder.style.transform = 'rotateY(' + rotate.y + 'deg) rotateX(' + rotate.x + 'deg)';
    render3D();
    updateStageLabels();
    if (reason === 'server') {
      WCUI.toast('3D preview needs a local server', 'Open http://localhost:8123/studio.html instead of double-clicking the file.', 'warn');
    } else {
      WCUI.toast('3D model unavailable', 'Using the lightweight garment preview instead.', 'warn');
    }
  }

  function set3D(on) {
    mode3d = on;
    const source = modelSource();
    if (on && source) {
      model3dActive = true;
      canvasArea.classList.add('has-model3d');
      modelViewerEl.classList.add('active');
      mockupHolder.classList.remove('threed');
      mockupHolder.classList.remove('dragging');
      mockupHolder.style.transform = '';
      $('mode2d').classList.remove('active');
      $('mode3d').classList.add('active');
      previewBadge.classList.remove('hidden');
      updateStageLabels();
      ensureModelViewer(source);
      return;
    }
    model3dActive = false;
    canvasArea.classList.remove('has-model3d');
    modelViewerEl.classList.remove('active');
    if (modelViewer) modelViewer.hide();
    const target = typeof VIEW_ANGLES[activeView] === 'number' ? VIEW_ANGLES[activeView] : -14;
    rotate = { y: target, x: 6 };
    mockupHolder.classList.toggle('threed', on);
    if (on) {
      update3DSize();
      render3D();
    }
    mockupHolder.classList.remove('dragging');
    mockupHolder.style.transform = on ? 'rotateY(' + rotate.y + 'deg) rotateX(' + rotate.x + 'deg)' : '';
    $('mode2d').classList.toggle('active', !on);
    $('mode3d').classList.toggle('active', on);
    previewBadge.classList.toggle('hidden', !on);
    updateStageLabels();
  }

  let rotating = null;
  canvasArea.addEventListener('pointerdown', function (e) {
    if (!mode3d || model3dActive || e.target.closest('.design-item')) return;
    e.preventDefault();
    rotating = { x: e.clientX, y: e.clientY, ry: rotate.y, rx: rotate.x };
    mockupHolder.classList.add('dragging');
    document.addEventListener('pointermove', onRotate);
    document.addEventListener('pointerup', endRotate, { once: true });
  });
  function onRotate(e) {
    if (!rotating) return;
    rotate.y = Math.max(-180, Math.min(180, rotating.ry + (e.clientX - rotating.x) * 0.45));
    rotate.x = Math.max(-22, Math.min(22, rotating.rx - (e.clientY - rotating.y) * 0.2));
    mockupHolder.style.transform = 'rotateY(' + rotate.y + 'deg) rotateX(' + rotate.x + 'deg)';
  }
  function endRotate() {
    document.removeEventListener('pointermove', onRotate);
    mockupHolder.classList.remove('dragging');
    rotating = null;
  }

  /* ---------- save / cart / download ---------- */
  function saveDesign(silent) {
    design.name = (designName.value || '').trim() || (product.name + ' Custom');
    const user = WC.currentUser();
    if (user) design.userEmail = user.email;
    design.updatedAt = new Date().toISOString();
    WC.saveDesign(design);
    designName.value = design.name;
    syncHistoryEntry();
    markSaved();
    if (!silent) {
      WCUI.toast('Design saved', user ? 'Find it under Saved designs in your account.' : 'Saved in this browser. Sign in to keep it in your account.');
    }
    return design;
  }

  function addToCart() {
    if (!WC.getSides(design).length) {
      WCUI.toast('Add some artwork', 'Put text or an image on at least one print side first.', 'warn');
      return;
    }
    if (!WC.currentUser()) {
      WCUI.toast('Sign in to add', 'Your cart is tied to your account. Sign in or create an account to continue.', 'warn');
      WCUI.openAuth();
      return;
    }
    saveDesign(true);
    const priced = WC.priceFor(design, qty);
    const snapshot = JSON.parse(JSON.stringify(design));
    const line = {
      id: WC.uid('line'), productId: product.id, color: design.color,
      size: design.size, qty: qty, designId: design.id, design: snapshot,
      name: product.name, unit: priced.unit, thumb: WC.designThumb(design)
    };
    WC.addToCart(line);
    WCUI.toast('Added to cart', qty + ' × ' + product.name + ' · ' + design.size);
    setTimeout(function () { WCUI.openCart(); }, 250);
  }

  function downloadDesign() {
    const art = WC.getSides(design).length;
    if (!art) {
      WCUI.toast('Nothing to download yet', 'Add artwork to the garment first.', 'warn');
      return;
    }
    saveDesign(true);
    const uri = WC.designThumb(design);
    const slug = (design.name || 'inkteegration-design').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const image = new Image();
    image.onload = function () {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 1000;
        canvas.height = 1120;
        canvas.getContext('2d').drawImage(image, 0, 0, 1000, 1120);
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = slug + '.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        WCUI.toast('Design downloaded', 'A print-ready mockup PNG is in your downloads.');
      } catch (err) {
        fallbackDownload(uri, slug);
      }
    };
    image.onerror = function () { fallbackDownload(uri, slug); };
    image.src = uri;
  }
  function fallbackDownload(uri, slug) {
    const a = document.createElement('a');
    a.href = uri;
    a.download = slug + '.svg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    WCUI.toast('Design downloaded', 'Saved as an SVG vector file.');
  }

  function clearView() {
    if (!currentItems().length) return;
    if (!confirm('Clear all artwork from the ' + (WC.VIEW_LABELS[activeView] || '').toLowerCase() + '? You can undo this.')) return;
    design.views[activeView] = [];
    selectedId = null;
    markDirty();
    renderPrint();
    renderLayers();
    renderEditor();
    renderPricing();
    recordHistory(null);
  }

  /* ---------- init ---------- */
  function renderAll() {
    renderProductPick();
    renderColors();
    renderViews();
    renderMockup();
    renderPrint();
    renderLayers();
    renderEditor();
    renderPricing();
    renderSizes();
  }

  if (!product.sizes.includes(design.size)) design.size = product.sizes[Math.min(2, product.sizes.length - 1)];
  if (product.colors.indexOf(design.color) < 0) design.color = product.colors[0];
  if (product.views.indexOf(activeView) < 0) activeView = product.views[0];
  designName.value = design.name === 'Untitled design' ? '' : design.name;

  designName.addEventListener('input', function () {
    design.name = designName.value;
    markDirty();
    recordHistory('design-name');
  });

  if (undoBtn) undoBtn.addEventListener('click', undo);
  if (redoBtn) redoBtn.addEventListener('click', redo);
  $('addTextBtn').addEventListener('click', addText);
  $('centerBtn').addEventListener('click', centerArtwork);
  $('imageInput').addEventListener('change', function (e) {
    const file = e.target.files && e.target.files[0];
    handleImage(file);
    e.target.value = '';
  });
  $('qtyMinus').addEventListener('click', function () { setQty(qty - 1); });
  $('qtyPlus').addEventListener('click', function () { setQty(qty + 1); });
  $('saveDesignBtn').addEventListener('click', function () { saveDesign(false); });
  $('addToCart').addEventListener('click', addToCart);
  $('downloadBtn').addEventListener('click', downloadDesign);
  $('openCartBtn').addEventListener('click', function () { WCUI.openCart(); });
  $('clearView').addEventListener('click', clearView);
  $('mode2d').addEventListener('click', function () { set3D(false); });
  $('mode3d').addEventListener('click', function () { set3D(true); });
  $('resetView').addEventListener('click', function () {
    activeView = product.views[0];
    selectedId = null;
    if (mode3d && model3dActive) {
      if (modelViewer) modelViewer.reset();
    } else {
      set3D(false);
    }
    renderViews();
    renderMockup();
    renderPrint();
    renderLayers();
    renderEditor();
  });

  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    if (document.querySelector('.overlay.open, .drawer.open')) return;
    const key = e.key.toLowerCase();
    if (key === 'z') {
      if (e.shiftKey) {
        if (historyIndex >= history.length - 1) return;
        e.preventDefault();
        redo();
      } else {
        if (historyIndex <= 0) return;
        e.preventDefault();
        undo();
      }
    } else if (key === 'y') {
      if (historyIndex >= history.length - 1) return;
      e.preventDefault();
      redo();
    }
  });

  window.addEventListener('beforeunload', function () {
    if (dirty && WC.getSides(design).length) saveDesign(true);
  });

  if (savedId) {
    saveState.textContent = 'Loaded design';
    setTimeout(function () { WCUI.toast('Design loaded', 'Pick up where you left off.'); }, 400);
  }

  seedHistory();
  renderAll();
  set3D(false);
  setTimeout(applyScale, 80);
})();


