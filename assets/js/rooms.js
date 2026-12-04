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
