// Delight layer: progress bar, glass nav, aurora, word rise, reveals, spotlight, magnetic + ripple buttons.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // progress + nav glass
  const bar = Object.assign(document.createElement('div'), { className: 'dl-progress' });
  document.body.append(bar);
  const nav = document.querySelector('.nav');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
      nav && nav.classList.toggle('dl-scrolled', scrollY > 12);
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // aurora
  $$('.hero, #custom').forEach(s => {
    const a = document.createElement('div'); a.className = 'dl-aurora'; a.setAttribute('aria-hidden', 'true');
    a.innerHTML = '<i></i><i></i><i></i>'; s.prepend(a);
  });

  // hero headline: one blur-rise (text stays whole so the Hindi switch still works)
  const h1 = document.querySelector('.hero h1');
  // the headline keeps the site's own line-rise entrance only (a second animation made it flicker)

  // reveals
  if (!reduce && 'IntersectionObserver' in window) {
    const targets = $$('main > section:not(.hero) h2, main > section:not(.hero) .section__lead, main > section:not(.hero) .card, main > section:not(.hero) .checks > li, .stats > *, .shot, #cform, .faq__items details, .pp__brief, .footer .wrap > *');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('dl-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    const groups = new Map();
    targets.forEach(el => {
      const p = el.parentElement; const n = groups.get(p) || 0; groups.set(p, n + 1);
      el.style.setProperty('--d', `${Math.min(n, 6) * 80}ms`);
      el.classList.add('dl-r'); io.observe(el);
    });
    setTimeout(() => targets.forEach(el => el.getBoundingClientRect().top < innerHeight && el.classList.add('dl-in')), 50);
  }

  // spotlight on glass cards
  if (fine) $$('.card--plan, #cform, .stats > *').forEach(el => {
    el.classList.add('dl-spot');
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  // buttons: ripple on mouse press
  $$('.btn').forEach(b => {
    b.addEventListener('pointerdown', e => {
      // mouse only: on iPhone a DOM change during a tap turns the tap into a hover and the link never opens
      if (reduce || e.pointerType !== 'mouse') return;
      const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2;
      const d = Object.assign(document.createElement('span'), { className: 'dl-ripple' });
      Object.assign(d.style, { width: s + 'px', height: s + 'px', left: e.clientX - r.left - s / 2 + 'px', top: e.clientY - r.top - s / 2 + 'px' });
      b.append(d); setTimeout(() => d.remove(), 700);
    });
  });

  // hero window: gentle 3D parallax with the pointer (desktop)
  const win = document.querySelector('.hero .rw');
  if (win && fine && !reduce) {
    win.style.transition = 'transform .8s cubic-bezier(.22,1,.36,1)';
    document.querySelector('.hero').addEventListener('pointermove', e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      // keep the CSS centring (translateX(-50%) from 640px up) and add the tilt on top of it
      const centre = matchMedia('(min-width: 640px)').matches ? 'translateX(-50%) ' : '';
      win.style.transform = `${centre}perspective(1400px) rotateX(${-y * 3}deg) rotateY(${x * 4}deg)`;
    });
    document.querySelector('.hero').addEventListener('pointerleave', () => { win.style.transform = ''; });
  }

  // in-page links (#custom, #how, ...): scroll ourselves so it works the same on iPhone, Android and laptops,
  // clear of the fixed header; "#custom" lands on the form so "Your name" is on screen
  const navH = () => (document.querySelector('.nav')?.getBoundingClientRect().height || 72) + 24;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.getAttribute('href').slice(1);
    if (!id || id === 'top') return;
    let t = document.getElementById(id);
    if (!t) return;
    if (id === 'custom') t = document.getElementById('cform') || t;
    e.preventDefault();
    document.querySelector('.nav.is-open .nav__toggle, .nav.is-open [aria-expanded="true"]')?.click();
    t.classList.add('dl-in');   // reveal it now; offsetTop ignores the reveal's slide so the stop is exact
    let y = 0; for (let el = t; el; el = el.offsetParent) y += el.offsetTop;
    y -= navH();
    scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
    history.pushState(null, '', '#' + id);
  });

  // order links: always open the order page, on every browser, whatever else is on the page
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="/pay/"]');
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    e.preventDefault();
    window.location.assign(a.href);
  }, true);
})();
