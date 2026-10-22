/* Takemi Studio · small vanilla enhancements. The page works without this file. */
(() => {
  const d = document, root = d.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.add('js');

  /* theme toggle (initial theme is set inline in <head> to avoid a flash) */
  const tbtn = d.querySelector('.theme');
  const setTheme = t => { root.dataset.theme = t; try { localStorage.setItem('takemi-theme', t); } catch (e) {} if (tbtn) { tbtn.setAttribute('aria-pressed', t === 'dark'); } };
  if (tbtn) { tbtn.setAttribute('aria-pressed', root.dataset.theme === 'dark'); tbtn.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark')); }

  /* nav state, progress, back to top */
  const nav = d.querySelector('.nav'), prog = d.querySelector('.progress'), top = d.querySelector('.totop');
  let tick = false;
  const onScroll = () => {
    const y = scrollY, h = root.scrollHeight - innerHeight;
    nav && nav.classList.toggle('solid', y > 30);
    prog && prog.style.setProperty('--p', h > 0 ? (y / h).toFixed(4) : 0);
    top && top.classList.toggle('show', y > innerHeight * 1.2);
    tick = false;
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  top && top.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* mobile menu */
  const burger = d.querySelector('.burger'), menu = d.getElementById('menu');
  if (burger && menu) {
    const set = open => {
      nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? burger.dataset.close : burger.dataset.open);
      d.body.classList.toggle('lock', open); if (open) menu.querySelector('a').focus();
    };
    burger.addEventListener('click', () => set(!nav.classList.contains('open')));
    menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); burger.focus(); } });
    matchMedia('(min-width: 1021px)').addEventListener('change', e => e.matches && set(false));
  }

  /* scroll reveal */
  const rv = d.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .06 });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));

  /* cursor spotlight on line cards + gentle parallax on the hero stack */
  if (fine && !reduce) {
    d.querySelectorAll('.lcard').forEach(c => c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
    const stack = d.querySelector('.stack'), hero = d.querySelector('.hero');
    if (stack && hero) {
      hero.addEventListener('pointermove', e => {
        const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
        stack.style.transform = `perspective(1000px) rotateY(${(x * 8).toFixed(2)}deg) rotateX(${(-y * 6).toFixed(2)}deg)`;
      });
      hero.addEventListener('pointerleave', () => (stack.style.transform = ''));
      stack.style.transition = 'transform .6s cubic-bezier(.2,.7,.2,1)';
    }
  }

  /* galleries + lightbox (links open the full image if <dialog> is unavailable) */
  const lb = d.getElementById('lb');
  if (lb && typeof lb.showModal === 'function') {
    const img = lb.querySelector('img'), cap = lb.querySelector('figcaption');
    let set = [], cur = 0, opener = null;
    const show = () => { const t = set[cur]; img.src = t.href; img.alt = t.dataset.alt; cap.textContent = `${t.dataset.alt} · ${cur + 1} / ${set.length}`; };
    const go = n => { cur = (cur + n + set.length) % set.length; show(); };
    d.addEventListener('click', e => {
      const a = e.target.closest('[data-g]'); if (!a) return;
      e.preventDefault(); opener = a; set = [...d.querySelectorAll(`.pth[data-g="${a.dataset.g}"]`)]; cur = +a.dataset.i || 0;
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
      try { await navigator.clipboard.writeText(copy.dataset.copy); toast.textContent = copy.dataset.done; } catch (e) { toast.textContent = copy.dataset.copy; }
      toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2200);
    });
  }
})();
