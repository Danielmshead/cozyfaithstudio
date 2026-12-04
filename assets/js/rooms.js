/* Room switcher: swaps a product card's main image between the print and room-scene previews. */
(function (d) {
  d.addEventListener('click', function (e) {
    var b = e.target.closest('.rooms button'); if (!b) return;
    var card = b.closest('article'); if (!card) return;
    var a = card.querySelector('.xmedia, .pmain'), img = a && a.querySelector('img'), src = img && img.parentNode.querySelector('source');
    if (!img) return;
    if (!a.dataset.o) { a.dataset.o = a.getAttribute('href'); a.dataset.oi = a.dataset.i || '0'; img.dataset.o = img.getAttribute('src'); if (src) src.dataset.o = src.getAttribute('srcset'); }
    var r = b.dataset.room;
    if (r) {
      if (src) src.setAttribute('srcset', r + '-480.webp 480w, ' + r + '-960.webp 960w');
      img.setAttribute('src', r + '-960.webp'); img.style.objectPosition = b.dataset.x + '% 50%';
      a.setAttribute('href', r + '-1440.webp'); a.dataset.i = b.dataset.i; card.classList.add('in-room');
    } else {
      if (src) src.setAttribute('srcset', src.dataset.o); img.setAttribute('src', img.dataset.o); img.style.objectPosition = '';
      a.setAttribute('href', a.dataset.o); a.dataset.i = a.dataset.oi; card.classList.remove('in-room');
    }
    b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
  });
})(document);
/* Days-until-Christmas chip */
(function (d) {
  var n = new Date(), y = n.getFullYear(), x = new Date(y, 11, 25);
  var days = Math.ceil((x - new Date(y, n.getMonth(), n.getDate())) / 864e5);
  d.querySelectorAll('[data-xcount]').forEach(function (el) {
    if (n.getMonth() === 11 && n.getDate() > 26) { el.remove(); return; }
    el.innerHTML = '<span aria-hidden="true">🎄</span> ' + (days <= 0 ? el.dataset.day : days === 1 ? el.dataset.one : el.dataset.many.replace('%d', '<b>' + days + '</b>'));
  });
})(document);
/* Wall art options: version (with text / no text) + print size. Swaps the previews, rewrites the order email
   (or picks a per-variant Payhip link from products.json "variants") and counts the choice in GoatCounter. */
(function (d) {
  function gc(path, title) { try { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: path, title: title, event: true }); } catch (e) {} }
  function swapKeys(card, from, to) {
    var pairs = [['/' + from + '-', '/' + to + '-'], ['room-' + from + '-', 'room-' + to + '-']];
    card.querySelectorAll('[src],[srcset],[href],[data-room],[data-o]').forEach(function (el) {
      ['src', 'srcset', 'href', 'data-room', 'data-o'].forEach(function (at) {
        var v = el.getAttribute(at); if (!v) return; var n = v;
        pairs.forEach(function (p) { n = n.split(p[0]).join(p[1]); });
        if (n !== v) el.setAttribute(at, n);
      });
    });
  }
  function update(card) {
    var o = card.querySelector('.wopts'), b = card.querySelector('[data-wall]'); if (!o || !b) return;
    var vb = o.querySelector('.vt [aria-pressed="true"]'), sel = o.querySelector('select');
    var v = vb.dataset.v, size = sel.value, sizeL = sel.options[sel.selectedIndex].text;
    var urls = {}; try { urls = JSON.parse(b.dataset.urls || '{}'); } catch (e) {}
    var url = urls[v + '|' + size] || urls[v] || b.dataset.base, lab = b.querySelector('.xbl');
    if (url) {
      b.setAttribute('href', url); b.setAttribute('rel', 'noopener'); b.classList.remove('xget');
      b.setAttribute('data-goatcounter-click', 'buy-' + b.dataset.slug); if (lab) lab.textContent = b.dataset.lbuy;
    } else {
      var subj = b.dataset.pre + b.dataset.name + ' — ' + vb.dataset.l + ' — ' + sizeL + ' (US$ ' + b.dataset.price + ')';
      b.setAttribute('href', 'mailto:' + b.dataset.mail + '?subject=' + encodeURIComponent(subj)); b.classList.add('xget');
      b.setAttribute('data-goatcounter-click', 'get-' + b.dataset.slug); if (lab) lab.textContent = b.dataset.lget;
    }
    b.setAttribute('data-goatcounter-title', (url ? 'Buy on Payhip: ' : 'Get it by email: ') + b.dataset.name + ' · ' + v + ' · ' + size);
  }
  d.addEventListener('click', function (e) {
    var btn = e.target.closest('.wopts .vt button'); if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
    var o = btn.closest('.wopts'), card = btn.closest('article'); if (!card) return;
    var nt = btn.dataset.v === 'notext', k = o.dataset.k, knt = o.dataset.knt;
    nt ? swapKeys(card, k, knt) : swapKeys(card, knt, k);
    card.classList.toggle('is-nt', nt);
    o.querySelectorAll('.vt button').forEach(function (x) { x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'); });
    update(card); gc('variant-' + o.dataset.slug + '-' + btn.dataset.v, 'Version ' + btn.dataset.v + ': ' + o.dataset.slug);
  });
  d.addEventListener('change', function (e) {
    var sel = e.target.closest('.wopts select'); if (!sel) return;
    var o = sel.closest('.wopts'), card = sel.closest('article'); if (!card) return;
    update(card); gc('size-' + o.dataset.slug + '-' + sel.value, 'Size ' + sel.value + ': ' + o.dataset.slug);
  });
})(document);
