/* 3D chrome objects: frame sheets rendered in Blender, turned by scroll, mouse and a slow drift.
   Frames are one degree apart and neighbours are blended, so the turn has no steps and no double edges. Nothing is loaded or drawn far from the screen. */
(() => {
  'use strict';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, mouse = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const small = innerWidth < 700; /* phones get the lighter sheet */
  const sheets = {}, load = src => sheets[src] || (sheets[src] = fetch(src).then(r => r.blob()).then(b => window.createImageBitmap ? createImageBitmap(b) : Promise.reject()).catch(() => { const i = new Image(); i.src = src; return i.decode().then(() => i); }));
  let mx = 0, raf = 0, last = 0;
  const list = [...document.querySelectorAll('.o3')].map((c, i) => ({c, x: c.getContext('2d'), n: +c.dataset.n, cols: +c.dataset.cols, dir: c.dataset.flip ? -1 : 1, i, u: .5, v: 0, seen: false, img: null, was: -1}));
  /* satin spheres drifting at different depths in the hero */
  const orbs = [...document.querySelectorAll('.orb')].map((el, i) => ({el, d: +el.dataset.depth, i})); let orbsOn = false, ox = 0;
  const draw = o => {
    const f = Math.max(0, Math.min(o.n - 1.001, o.u * (o.n - 1))), a = f | 0, k = f - a; if (Math.abs(f - o.was) < .004) return; o.was = f;
    const w = o.c.width, s = o.img.width / o.cols, g = o.x, at = n => g.drawImage(o.img, n % o.cols * s, (n / o.cols | 0) * s, s, s, 0, 0, w, w);
    g.globalCompositeOperation = 'copy'; g.globalAlpha = 1 - k; at(a); g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; if (k > 0) at(a + 1);
  };
  const tick = now => {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now; let live = false; if (document.hidden) return;
    for (const o of list) { if (!o.seen || !o.img) continue; live = true;
      const r = o.c.getBoundingClientRect(), p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
      const aim = .5 + o.dir * (p * .42 + mx * .2 + Math.sin(now / 2600 + o.i * .9) * .16);
      o.v += ((aim - o.u) * 26 - o.v * 9.5) * dt; o.u += o.v * dt; draw(o); }
    const spots = rings.map(q => q.on ? q.box.getBoundingClientRect() : null);
    rings.forEach((q, i) => { if (!q.on) return; live = true; const r = spots[i], to = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight)), k = Math.min(1, dt * 5); q.p += (to - q.p) * k; q.mx += (mx - q.mx) * k;
      q.el.style.transform = `perspective(1500px) rotateX(${(q.p * 16 + Math.sin(now / 3100) * 5).toFixed(2)}deg) rotateY(${(q.dir * (Math.sin(now / 2700 + i) * 13 + q.p * 14) + q.mx * 10).toFixed(2)}deg) rotateZ(${(q.dir * (q.p * 34 + Math.sin(now / 5200) * 9)).toFixed(2)}deg)`; });
    if (orbsOn) { live = true; const y = scrollY; ox += (mx - ox) * Math.min(1, dt * 3); for (const b of orbs) b.el.style.transform = `translate3d(${(ox * 16 * b.d).toFixed(1)}px,${(-y * .16 * b.d + Math.sin(now / 1900 + b.i * 2) * 9).toFixed(1)}px,0)`; }
    if (live) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!still && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const near = new IntersectionObserver(es => es.forEach(e => { const o = list.find(q => q.c === e.target); o.near = e.isIntersecting;
    if (!o.near) { if (o.img) { const u = o.img; o.img = null; if (!list.some(q => q.img === u)) { delete sheets[o.src]; if (u.close) u.close(); } } return; }
    if (o.img) return; o.src = small && o.c.dataset.s || o.c.dataset.sheet;
    load(o.src).then(im => { if (!o.near) return; o.img = im; const w = im.width / o.cols; if (o.c.width !== w) o.c.width = o.c.height = w; o.was = -1; draw(o); wake(); }).catch(() => { o.c.style.display = 'none'; }); }), {rootMargin: '900px'});
  const view = new IntersectionObserver(es => es.forEach(e => { list.find(q => q.c === e.target).seen = e.isIntersecting; wake(); }));
  list.forEach(o => { near.observe(o.c); view.observe(o.c); });
  /* glass rings: one high-resolution picture each, rocked in 3D */
  const rings = [...document.querySelectorAll('.gring')].map(el => ({el, box: el.parentElement, dir: +el.dataset.dir, on: false, p: 0, mx: 0}));
  rings.forEach(q => new IntersectionObserver(([e]) => { q.on = e.isIntersecting; wake(); }).observe(q.box));
  if (orbs.length) new IntersectionObserver(([e]) => { orbsOn = e.isIntersecting; wake(); }).observe(orbs[0].el.closest('section'));
  document.addEventListener('visibilitychange', wake);
  if (!mouse || still) return;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; }, {passive: true});
  /* light follows the pointer across the glass panels */
  document.querySelectorAll('.door,.igbig').forEach(el => el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--gx', e.clientX - r.left + 'px'); el.style.setProperty('--gy', e.clientY - r.top + 'px'); }, {passive: true}));
})();
