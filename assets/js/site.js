/* CozyFaithStudio · small vanilla enhancements. The site works fully without this file. */
(() => {
  const d = document, root = d.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.add('js');

  /* nav: solid on scroll, progress bar, back-to-top */
  const nav = d.querySelector('.nav'), prog = d.querySelector('.progress'), top = d.querySelector('.totop');
  let ticking = false;
  const onScroll = () => {
    const y = scrollY, h = root.scrollHeight - innerHeight;
    nav.classList.toggle('solid', y > 40);
    prog.style.setProperty('--p', h > 0 ? (y / h).toFixed(4) : 0);
    top.classList.toggle('show', y > innerHeight * 1.2);
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* mobile menu */
  const burger = d.querySelector('.burger'), links = d.getElementById('menu');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? (burger.dataset.close || 'Close menu') : (burger.dataset.open || 'Open menu'));
    d.body.classList.toggle('lock', open);
    if (open) links.querySelector('a').focus();
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  links.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); burger.focus(); } });
  matchMedia('(min-width: 861px)').addEventListener('change', e => e.matches && setMenu(false));

  /* scroll reveal */
  const rv = d.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));

  /* rotating word in hero */
  const rot = d.querySelector('.rot b');
  if (rot && !reduce) {
    const words = rot.parentElement.dataset.words.split('|'); let i = 0;
    setInterval(() => {
      if (d.hidden) return;
      rot.classList.add('out');
      setTimeout(() => {
        i = (i + 1) % words.length; rot.textContent = words[i];
        rot.classList.remove('out'); rot.classList.add('in');
        void rot.offsetWidth; rot.classList.remove('in');
      }, 600);
    }, 2800);
  }

  /* hero tilt on fine pointers */
  const art = d.querySelector('.hero-art'), frame = art && art.querySelector('.frame');
  if (frame && fine && !reduce) {
    art.addEventListener('pointermove', e => {
      const r = art.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      frame.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg'); frame.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
    });
    art.addEventListener('pointerleave', () => { frame.style.setProperty('--ry', '0deg'); frame.style.setProperty('--rx', '0deg'); });
  }

  /* starfield canvas: gentle gold stars with faint links, pointer repulse (nod to the old particle hero) */
  const cv = d.getElementById('stars');
  if (cv && cv.getContext) {
    const ctx = cv.getContext('2d'); let W, H, dpr, stars = [], run = true, px = -999, py = -999;
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(90, W * H / 14000));
      stars = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.6 + .4, vx: (Math.random() - .5) * .12, vy: (Math.random() - .5) * .12, t: Math.random() * 6.28 }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const link = W > 700 ? 110 : 0;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (!reduce) {
          s.x += s.vx; s.y += s.vy; s.t += .02;
          const dx = s.x - px, dy = s.y - py, dd = dx * dx + dy * dy;
          if (dd < 12000) { const f = (12000 - dd) / 12000 * .9; s.x += dx / Math.sqrt(dd + 1) * f; s.y += dy / Math.sqrt(dd + 1) * f; }
          if (s.x < -10) s.x = W + 10; if (s.x > W + 10) s.x = -10; if (s.y < -10) s.y = H + 10; if (s.y > H + 10) s.y = -10;
        }
        const a = .45 + Math.sin(s.t) * .35;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fillStyle = `rgba(246,227,187,${a})`; ctx.fill();
        if (link) for (let j = i + 1; j < stars.length; j++) {
          const o = stars[j], lx = s.x - o.x, ly = s.y - o.y, l = lx * lx + ly * ly;
          if (l < link * link) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(o.x, o.y); ctx.strokeStyle = `rgba(228,196,135,${.12 * (1 - Math.sqrt(l) / link)})`; ctx.lineWidth = .7; ctx.stroke(); }
        }
      }
    };
    const loop = () => { if (run) { draw(); requestAnimationFrame(loop); } };
    size(); draw();
    let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { size(); draw(); }, 150); });
    if (!reduce) {
      const hero = cv.closest('.hero');
      hero.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; });
      hero.addEventListener('pointerleave', () => { px = py = -999; });
      new IntersectionObserver(([e]) => { const was = run; run = e.isIntersecting && !d.hidden; if (run && !was) loop(); }).observe(hero);
      d.addEventListener('visibilitychange', () => { const was = run; run = !d.hidden; if (run && !was) loop(); });
      requestAnimationFrame(loop);
    }
  }

  /* product galleries + lightbox (links open the full image if JS or <dialog> is unavailable) */
  const lb = d.getElementById('lb');
  if (lb && typeof lb.showModal === 'function') {
    const lImg = lb.querySelector('img'), lCap = lb.querySelector('figcaption');
    let set = [], cur = 0, opener = null;
    const show = () => { const t = set[cur]; lImg.src = t.href; lImg.alt = t.dataset.alt; lCap.textContent = `${t.dataset.alt.replace(/ \(watermarked\)$/, '')} · ${cur + 1} / ${set.length}`; };
    const go = n => { cur = (cur + n + set.length) % set.length; show(); };
    d.addEventListener('click', e => {
      const a = e.target.closest('[data-g]'); if (!a) return;
      e.preventDefault(); opener = a;
      set = [...d.querySelectorAll(`.pth[data-g="${a.dataset.g}"]`)]; cur = +a.dataset.i || 0;
      const one = set.length < 2; lb.querySelector('.prev').hidden = one; lb.querySelector('.next').hidden = one;
      show(); lb.showModal(); d.body.classList.add('lock');
    });
    lb.addEventListener('close', () => { d.body.classList.remove('lock'); opener && opener.focus(); });
    lb.querySelector('.x').addEventListener('click', () => lb.close());
    lb.querySelector('.prev').addEventListener('click', () => go(-1));
    lb.querySelector('.next').addEventListener('click', () => go(1));
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
    let sx = 0; lb.addEventListener('touchstart', e => (sx = e.touches[0].clientX), { passive: true });
    lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50 && set.length > 1) go(dx < 0 ? 1 : -1); });
  }

  /* copy email */
  const copy = d.querySelector('[data-copy]'), toast = d.querySelector('.toast');
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(copy.dataset.copy); toast.textContent = copy.dataset.done || 'Email address copied'; }
      catch { toast.textContent = copy.dataset.copy; }
      toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2200);
    });
  }
})();
