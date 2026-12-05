/* InkTeeGration - home page */
(function () {
  'use strict';

  const hero = document.getElementById('heroShirt');
  if (hero) hero.innerHTML = WC.productSVG('tee', 'bone', 'hero');

  const cta = document.getElementById('ctaShirt');
  if (cta) cta.innerHTML = WC.productSVG('hoodie', 'ink', 'cta');

  const marqueeWords = [
    'No minimums', 'Front / back / sleeves', 'Water-based inks',
    'Design online', 'Printed in Manila', 'Live pricing'
  ];
  function fillMarquee(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const set = marqueeWords.map(function (w) { return '<span>' + w + '</span>'; }).join('');
    el.innerHTML = set + set;
  }
  ['marqueeTop', 'marqueeBottom', 'marqueeCta'].forEach(fillMarquee);

  const featured = ['tee', 'hoodie', 'cap'];
  const backgrounds = { tee: '#c6dbe1', hoodie: '#d9ff43', cap: '#ff4a1c', tote: '#e2d8bf', long: '#e8c3b2' };
  const mount = document.getElementById('featuredProducts');
  if (mount) {
    mount.innerHTML = featured.map(function (id) {
      const p = WC.getProduct(id);
      return '<a class="product-tile" href="studio.html?product=' + p.id + '&color=' + p.colors[0] + '">' +
        '<div class="product-tile-visual" style="background:' + (backgrounds[p.id] || '#e9e4d7') + '">' +
          '<span class="badge tile-badge">' + WC.escapeHTML(p.tag) + '</span>' +
          (p.image ? '<img class="product-tile-img" src="' + p.image + '" alt="' + WC.escapeHTML(p.name) + '">' : WC.productSVG(p.type, p.colors[0], 'feat-' + p.id)) +
        '</div>' +
        '<div class="product-tile-body">' +
          '<div><h3>' + WC.escapeHTML(p.name) + '</h3><div class="mono">' + WC.escapeHTML(p.category) + ' · ' + p.colors.length + ' colors</div></div>' +
          '<div class="product-price">from ' + WC.money(p.price) + '</div>' +
        '</div>' +
      '</a>';
    }).join('');
  }
})();
