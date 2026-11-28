/* Janane Kamal — pink lab kitchen
   hand-rolled interactions. GSAP + ScrollTrigger + Lenis are optional:
   if they fail to load, the page still works (just calmer). */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap;
  const ST = window.ScrollTrigger;
  const hasGSAP = !!(G && ST);
  if (hasGSAP) { G.registerPlugin(ST); ST.config({ ignoreMobileResize: true }); }
  window.__jkBooted = true;

  /* ------------------------------------------------------------
     tiny helpers
  ------------------------------------------------------------ */
  const toastEl = $('#toast');
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2400);
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;left:-9999px';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove(); return ok;
    }
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ------------------------------------------------------------
     sprinkles + cookie rain (one canvas, only runs when needed)
  ------------------------------------------------------------ */
  const fx = $('#fx');
  const ctx = fx.getContext('2d');
  const COLORS = ['#ff3ea5', '#ffd66b', '#9fe6c8', '#c9b6ff', '#ffb6da', '#e0218a'];
  let parts = [], fxRun = false, dpr = 1;
  function sizeFx() { dpr = Math.min(window.devicePixelRatio || 1, 2); fx.width = innerWidth * dpr; fx.height = innerHeight * dpr; }
  sizeFx();

  function burst(x, y, n = 22, power = 1) {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = rand(3, 9) * power;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, rot: rand(0, 6), vr: rand(-.3, .3),
        w: rand(3, 5.5), h: rand(9, 15), c: COLORS[i % COLORS.length], kind: Math.random() < .2 ? 'dot' : 'stick', life: 1, decay: rand(.01, .016) });
    }
    run();
  }
  function cookieRain() {
    if (reduce) return;
    for (let i = 0; i < 70; i++) {
      parts.push({ x: rand(0, innerWidth), y: rand(-innerHeight * .7, -20), vx: rand(-1, 1), vy: rand(1, 4), rot: rand(0, 6), vr: rand(-.08, .08),
        r: rand(10, 22), kind: 'cookie', life: 1, decay: .0035 });
    }
    run();
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function run() { if (!fxRun) { fxRun = true; requestAnimationFrame(tick); } }
  function tick() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 60);
    for (const p of parts) {
      p.vy += p.kind === 'cookie' ? .12 : .3; p.vx *= .985;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= p.decay;
      ctx.save(); ctx.globalAlpha = clamp(p.life * 1.4, 0, 1); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.kind === 'cookie') {
        ctx.fillStyle = '#e9b46c'; ctx.strokeStyle = '#b9783a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#5b3324';
        [[-.35, -.3], [.3, -.2], [.05, .35], [-.4, .3]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(a * p.r, b * p.r, p.r * .14, 0, 7); ctx.fill(); });
      } else if (p.kind === 'dot') {
        ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(0, 0, p.w, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = p.c; rr(ctx, -p.w / 2, -p.h / 2, p.w, p.h, p.w / 2); ctx.fill();
      }
      ctx.restore();
    }
    if (parts.length) requestAnimationFrame(tick);
    else { fxRun = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  // mouse: burst on press. touch: burst only on a real tap (click), never while scrolling
  document.addEventListener(fine ? 'pointerdown' : 'click', e => {
    if ((e.button || 0) !== 0 || e.target.closest('input, textarea, .pol, dialog, .bigcookie')) return;
    if (!e.clientX && !e.clientY) return;
    burst(e.clientX, e.clientY, fine ? 12 : 10, .75);
  });

  /* ------------------------------------------------------------
     frosting drips — generated per section so no two look alike
  ------------------------------------------------------------ */
  function seeded(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647, (s - 1) / 2147483646); }
  function dripSVG(width, seed) {
    const rnd = seeded(seed), W = Math.max(320, Math.round(width)), base = 22, mobile = W < 700;
    let edge = `M0 0H${W}V${base} `, x = W;
    while (x > 0) { const w = (mobile ? 26 : 40) + rnd() * (mobile ? 30 : 50), nx = Math.max(0, x - w); edge += `Q${((x + nx) / 2).toFixed(1)} ${(base + 9 + rnd() * 8).toFixed(1)} ${nx.toFixed(1)} ${base} `; x = nx; }
    edge += 'Z';
    let drips = '', px = 14 + rnd() * 40;
    while (px < W - 30) {
      const w = (mobile ? 10 : 14) + rnd() * (mobile ? 14 : 22), h = 24 + rnd() * (mobile ? 46 : 70);
      drips += `<path class="d" style="transition-delay:${(rnd() * .6).toFixed(2)}s" d="M${px.toFixed(1)} ${base - 6}h${w.toFixed(1)}v${h.toFixed(1)}a${(w / 2).toFixed(1)} ${(w / 2).toFixed(1)} 0 0 1 ${(-w).toFixed(1)} 0z"/>`;
      px += w + (mobile ? 18 : 30) + rnd() * (mobile ? 70 : 120);
    }
    return `<svg viewBox="0 0 ${W} 110" preserveAspectRatio="none" aria-hidden="true" focusable="false"><g fill="currentColor"><path d="${edge}"/>${drips}</g></svg>`;
  }
  const drips = $$('.drip');
  let dripW = 0;
  function paintDrips() {
    const w = document.documentElement.clientWidth;
    if (Math.abs(w - dripW) < 40) return;
    dripW = w;
    drips.forEach((d, i) => { const was = d.classList.contains('is-in'); d.innerHTML = dripSVG(w, 1337 + i * 7919); if (was) d.classList.add('is-in'); });
  }
  paintDrips();

  /* ------------------------------------------------------------
     smooth scroll (Lenis) — paused while the loader runs
  ------------------------------------------------------------ */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({ lerp: .09, smoothWheel: true, wheelMultiplier: 1 });
    if (hasGSAP) {
      lenis.on('scroll', ST.update);
      G.ticker.add(t => lenis.raf(t * 1000));
      G.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    lenis.stop();
  }
  function scrollToEl(target, opts = {}) {
    if (lenis) lenis.scrollTo(target, { offset: -70, duration: 1.4, ...opts });
    else {
      const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + scrollY - 70;
      window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    }
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id === '#' || id.length < 2) return;
    const t = id === '#top' ? 0 : $(id);
    if (t === null) return;
    e.preventDefault();
    closeMenu();
    scrollToEl(t);
  });

  /* ------------------------------------------------------------
     split text helpers
  ------------------------------------------------------------ */
  function splitChars(el) {
    const txt = el.textContent; el.textContent = '';
    return [...txt].map(ch => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; el.appendChild(s); return s; });
  }
  function splitWords(el) {
    const nodes = [...el.childNodes], out = [];
    el.innerHTML = '';
    const wrap = child => { const w = document.createElement('span'); w.className = 'w'; const wi = document.createElement('span'); wi.className = 'wi'; wi.appendChild(child); w.appendChild(wi); el.appendChild(w); out.push(wi); };
    nodes.forEach(n => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) el.appendChild(document.createTextNode(' '));
          else wrap(document.createTextNode(part));
        });
      } else if (n.nodeName === 'BR') el.appendChild(n);
      else wrap(n);
    });
    return out;
  }
  const nameChars = splitChars($('.hero__name'));

  /* ------------------------------------------------------------
     LOADER — a flask that fills as the page actually loads
  ------------------------------------------------------------ */
  const loader = $('#loader');
  const numEl = $('#loadNum'), msgEl = $('#loadMsg'), liquid = $('#liquid');
  const msgs = ['preheating the oven…', 'pipetting 20 µL of pink…', 'proofing the dough…', 'culturing the good bacteria…', 'calibrating the HPLC…', 'adding sprinkles…'];
  const MIN = reduce ? 250 : 2300;
  let target = 0, shown = 0, finished = false;
  const t0 = performance.now();
  const eager = $$('img').filter(i => i.loading !== 'lazy');
  let got = 0; const need = eager.length + 2;
  const bump = () => { got++; target = Math.min(100, got / need * 100); };
  eager.forEach(i => { if (i.complete) bump(); else { i.addEventListener('load', bump, { once: true }); i.addEventListener('error', bump, { once: true }); } });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(bump, bump);
  if (document.readyState === 'complete') bump(); else addEventListener('load', bump, { once: true });
  setTimeout(() => { target = 100; }, 6500);
  let mi = 0;
  const msgT = setInterval(() => { mi = (mi + 1) % msgs.length; msgEl.textContent = msgs[mi]; }, 620);

  function loadLoop(now) {
    const cap = Math.min(100, (now - t0) / MIN * 100);
    const goal = Math.min(target, cap);
    shown += (goal - shown) * .14;
    if (goal - shown < .5) shown = goal;
    numEl.textContent = String(Math.round(shown)).padStart(2, '0');
    liquid.setAttribute('transform', `translate(0 ${(200 - shown * 1.78).toFixed(1)})`);
    if (shown >= 100 && !finished) { finished = true; finishLoader(); return; }
    requestAnimationFrame(loadLoop);
  }
  requestAnimationFrame(loadLoop);

  function finishLoader() {
    clearInterval(msgT);
    msgEl.textContent = 'ready! ✿';
    const done = () => {
      loader.remove();
      if (lenis) lenis.start();
      if (hasGSAP) ST.refresh();
    };
    document.body.classList.remove('is-loading');
    window.scrollTo(0, 0);
    setupScroll();

    if (!hasGSAP || reduce) {
      loader.style.transition = 'opacity .45s'; loader.style.opacity = '0';
      setTimeout(done, 460); intro(); return;
    }
    // pink drip on the loader's bottom edge for the slide-up reveal
    const ld = document.createElement('div');
    ld.className = 'drip is-in';
    ld.style.cssText = 'color:#ff3ea5;top:calc(100% - 2px)';
    ld.innerHTML = dripSVG(document.documentElement.clientWidth, 4242);
    loader.appendChild(ld);

    const cover = Math.hypot(innerWidth, innerHeight) / 20 + 2;
    G.timeline({ onComplete: done })
      .to('.loader__flask', { rotation: -10, duration: .09, repeat: 5, yoyo: true, ease: 'sine.inOut' })
      .to('.loader__flask', { rotation: 0, scale: 1.12, duration: .18 })
      .to('.loader__count, .loader__msg', { y: 16, opacity: 0, duration: .25 }, '<')
      .to('.loader__flask', { scale: 0, duration: .32, ease: 'back.in(2.2)' })
      .to('.loader__goo', { scale: cover, duration: .65, ease: 'power3.in' }, '-=.12')
      .set(loader, { backgroundColor: '#ff3ea5', backgroundImage: 'none' })
      .set('.loader__goo, .loader__inner', { display: 'none' })
      .add(intro)
      .to(loader, { yPercent: -125, duration: 1.05, ease: 'power4.inOut' }, '<');
  }

  /* ------------------------------------------------------------
     hero intro (runs as the loader lifts)
  ------------------------------------------------------------ */
  function intro() {
    if (!hasGSAP || reduce) return;
    G.timeline({ defaults: { ease: 'elastic.out(1, .5)' } })
      .from(nameChars, { yPercent: 130, scaleY: 1.7, scaleX: .55, rotation: () => rand(-28, 28), opacity: 0, duration: 1.5, stagger: .075, clearProps: 'transform' }, .2)
      .from('.hero__hi', { scale: 0, rotation: -40, duration: 1.1, clearProps: 'transform' }, .15)
      .from('.hero__surname', { letterSpacing: '1.6em', opacity: 0, duration: 1.3, ease: 'power3.out' }, .45)
      .from('.kicker', { y: -36, opacity: 0, duration: .8, ease: 'back.out(2)' }, .25)
      .from('.hero__lede, .hero__ctas, .hero__chips li', { y: 34, opacity: 0, duration: .85, stagger: .07, ease: 'power3.out' }, .65)
      .from('.hero__box-wrap', { y: -innerHeight * 1.1, rotation: 16, duration: 1.7, ease: 'bounce.out' }, .25)
      .from('.dollbox__burst', { scale: 0, duration: 1, clearProps: 'scale' }, 1.5)
      .from('.hero__note', { opacity: 0, x: -24, duration: .6, ease: 'power2.out' }, 1.9)
      .from('.stk', { scale: 0, duration: 1.3, stagger: .06, clearProps: 'transform' }, .55)
      .from('.scrollcue', { opacity: 0, y: 20, duration: .6, ease: 'power2.out' }, 1.7);
  }

  /* ------------------------------------------------------------
     hero: doll box tilt + sticker parallax
  ------------------------------------------------------------ */
  const hero = $('#hero'), box = $('#dollbox'), stks = $$('.stk');
  if (fine && !reduce) {
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      box.style.setProperty('--ry', (x * 22).toFixed(2) + 'deg');
      box.style.setProperty('--rx', (-y * 16).toFixed(2) + 'deg');
      stks.forEach(s => { const d = +s.dataset.depth || .5; s.style.setProperty('--px', (-x * 46 * d).toFixed(1) + 'px'); s.style.setProperty('--py', (-y * 46 * d).toFixed(1) + 'px'); });
    });
    hero.addEventListener('pointerleave', () => { box.style.setProperty('--ry', '0deg'); box.style.setProperty('--rx', '0deg'); });
  }
  box.addEventListener('click', e => burst(e.clientX, e.clientY, 30, 1.1));

  // touch: the doll box sways on its own, follows phone tilt where allowed (Android), wobbles on tap
  let heroVisible = true;
  new IntersectionObserver(en => { heroVisible = en[0].isIntersecting; }).observe(hero);
  if (!fine && !reduce) {
    let tiltX = null, tiltY = null, wob = 0;
    const setTilt = (x, y) => {
      box.style.setProperty('--ry', (x * 22).toFixed(2) + 'deg');
      box.style.setProperty('--rx', (-y * 16).toFixed(2) + 'deg');
      stks.forEach(s => { const d = +s.dataset.depth || .5; s.style.setProperty('--px', (-x * 30 * d).toFixed(1) + 'px'); s.style.setProperty('--py', (-y * 30 * d).toFixed(1) + 'px'); });
    };
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      addEventListener('deviceorientation', e => {
        if (e.gamma == null) return;
        tiltX = clamp(e.gamma / 35, -.5, .5); tiltY = clamp((e.beta - 40) / 45, -.5, .5);
      }, { passive: true });
    }
    box.addEventListener('click', () => { wob = 1; });
    (function sway(t) {
      if (heroVisible && !document.hidden) {
        const w = wob * Math.sin(t / 60) * .6; wob *= .94;
        if (tiltX !== null) setTilt(tiltX + w, tiltY);
        else setTilt(Math.sin(t / 1400) * .22 + w, Math.cos(t / 1900) * .16);
      }
      requestAnimationFrame(sway);
    })(0);
    // tap a letter of the name to make it jiggle
    $('.hero__name').addEventListener('touchstart', e => {
      const ch = e.target.closest('.ch'); if (!ch) return;
      ch.classList.remove('jig'); void ch.offsetWidth; ch.classList.add('jig');
    }, { passive: true });
    $('.hero__name').addEventListener('animationend', e => e.target.classList.remove('jig'));
  }

  /* ------------------------------------------------------------
     ribbons — marquee that speeds up with your scroll
  ------------------------------------------------------------ */
  const tracks = $$('.ribbon__track').map(t => {
    const html = t.innerHTML; t.innerHTML = html.repeat(6);
    return { el: t, dir: +t.dataset.dir || -1, x: 0 };
  });
  let scrollVel = 0, ribbonsOn = true;
  new IntersectionObserver(en => { ribbonsOn = en[0].isIntersecting; }).observe($('.ribbons'));
  function ribbonLoop() {
    if (!ribbonsOn || document.hidden) { requestAnimationFrame(ribbonLoop); return; }
    const boost = clamp(Math.abs(scrollVel) * .6, 0, 28);
    tracks.forEach(t => {
      const half = t.el.scrollWidth / 2;
      t.x += t.dir * (0.6 + boost) * (scrollVel < 0 ? -1 : 1);
      if (t.x <= -half) t.x += half;
      if (t.x > 0) t.x -= half;
      t.el.style.transform = `translate3d(${t.x.toFixed(1)}px,0,0)`;
    });
    scrollVel *= .9;
    requestAnimationFrame(ribbonLoop);
  }
  if (!reduce) requestAnimationFrame(ribbonLoop);

  /* ------------------------------------------------------------
     in-view reveals (plain IntersectionObserver — no library needed)
  ------------------------------------------------------------ */
  function countUp(el) {
    const end = +el.dataset.count, dur = reduce ? 1 : 1400, s = performance.now();
    const step = now => { const p = clamp((now - s) / dur, 0, 1); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); else el.parentElement.animate([{ transform: 'scale(1.12) rotate(-3deg)' }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.34,1.56,.64,1)' }); };
    requestAnimationFrame(step);
  }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add('is-in');
    if (el.dataset.count) countUp(el);
    io.unobserve(el);
  }), { threshold: .2, rootMargin: '0px 0px -6% 0px' });
  root.classList.add('js'); root.classList.remove('no-js');
  $$('[data-reveal-pop], mark.mk, .drip, [data-count], .nutri').forEach(el => io.observe(el));
  if (!fine) $$('.specimen').forEach(el => { el.classList.add('is-grown-wait'); new IntersectionObserver((en, ob) => en.forEach(x => { if (x.isIntersecting) { x.target.classList.add('is-grown'); ob.unobserve(x.target); } }), { threshold: .6 }).observe(el); });

  /* ------------------------------------------------------------
     scroll-driven animation (GSAP) — set up once the loader is gone
  ------------------------------------------------------------ */
  function setupScroll() {
    if (!hasGSAP || reduce) return;

    // headings: words hop up like popcorn
    $$('[data-reveal]').forEach(el => {
      const words = splitWords(el);
      G.from(words, { yPercent: 110, rotation: 8, opacity: 0, duration: .9, stagger: .06, ease: 'back.out(1.8)', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    $$('[data-words]').forEach(p => G.from(p, { y: 26, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 90%' } }));

    // hero drifts apart as you leave
    G.to('.hero__stickers', { yPercent: -30, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    G.to('.hero__copy', { y: -70, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    G.to('.hero__note', { y: 60, rotation: -20, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });

    // notebook flops onto the desk
    G.fromTo('.notebook', { rotation: -5, y: 90 }, { rotation: -.6, y: 0, ease: 'power2.out', scrollTrigger: { trigger: '.about', start: 'top 85%', end: 'top 25%', scrub: 1 } });

    // jars drop onto the shelf
    G.from('.jar', { y: -260, opacity: 0, rotation: () => rand(-30, 30), duration: 1.1, stagger: .09, ease: 'bounce.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.shelf', start: 'top 80%' } });

    // patent: cookie rolls in from the side
    G.from('#bigcookie', { xPercent: -160, rotation: -400, duration: 1.6, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: '.biteplate', start: 'top 78%' } });
    G.from('.indexcard', { y: 80, rotation: 10, opacity: 0, duration: 1, ease: 'back.out(1.6)', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.patent__info', start: 'top 82%' } });

    // specimens slide in staggered
    G.from('.specimen', { y: 70, opacity: 0, duration: .9, stagger: { each: .08, grid: 'auto' }, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.specimens', start: 'top 82%' } });

    // stickers slap onto the page
    G.from('.sticker', { scale: 0, rotation: -120, duration: 1, stagger: .12, ease: 'back.out(1.7)', clearProps: 'transform', scrollTrigger: { trigger: '.stickers', start: 'top 80%' } });
    G.from('.cert', { y: 40, opacity: 0, duration: .6, stagger: .04, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.certs', start: 'top 85%' } });

    // polaroids get tossed onto the table
    G.from('.pol', { y: -160, opacity: 0, rotation: () => rand(-40, 40), duration: 1, stagger: .1, ease: 'back.out(1.4)', scrollTrigger: { trigger: '#board', start: 'top 78%' } });

    // cooking items
    G.from('.cook-item', { y: 60, scale: .8, opacity: 0, duration: .9, stagger: .1, ease: 'back.out(2)', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.cooking', start: 'top 80%' } });

    // contact headline squish
    G.from('.mailbig', { scale: .6, opacity: 0, duration: 1.1, ease: 'elastic.out(1, .5)', scrollTrigger: { trigger: '.mailbig', start: 'top 90%' } });

    // the conveyor belt
    const mm = G.matchMedia();
    mm.add('(min-width: 901px)', () => {
      const track = $('#beltTrack'), cookie = $('#beltCookie'), rollers = $('.belt__rollers'), rail = $('.belt__rail');
      const dist = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
      const belt = G.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: '.journey', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: self => {
            const p = self.progress, w = rail.clientWidth - 64, x = p * w;
            cookie.style.setProperty('--cx', x.toFixed(1) + 'px');
            cookie.style.setProperty('--cr', (x / 32 * 57.3).toFixed(1) + 'deg');
            rollers.style.setProperty('--bp', (-p * 1600).toFixed(1) + 'px');
          }
        }
      });
      // trays further down the line drop onto the belt as they arrive
      $$('.tray', track).forEach((tray, i) => {
        if (tray.offsetLeft < innerWidth * .85) return;
        const restR = i % 2 ? 1.5 : -1.5, restY = i % 2 ? 16 : 0;
        G.fromTo(tray, { y: -220, rotation: rand(-25, 25), opacity: 0 }, {
          y: restY, rotation: restR, opacity: 1, ease: 'bounce.out',
          scrollTrigger: { containerAnimation: belt, trigger: tray, start: 'left 105%', end: 'left 70%', scrub: .6 }
        });
      });
    });

    // phones: trays slide onto the timeline one by one
    mm.add('(max-width: 900px)', () => {
      $$('.tray').forEach((tray, i) => {
        G.from(tray, { x: i % 2 ? 70 : -40, rotation: i % 2 ? 5 : -4, opacity: 0, duration: .8, ease: 'back.out(1.6)', clearProps: 'transform,opacity', scrollTrigger: { trigger: tray, start: 'top 90%' } });
      });
    });

    addEventListener('load', () => ST.refresh());
  }

  /* ------------------------------------------------------------
     scroll listeners: tube, nav, back-to-top, active link, mobile belt
  ------------------------------------------------------------ */
  const nav = $('#nav'), tubeFill = $('#tubeFill'), totop = $('#totop');
  const navLinks = $$('.nav__links a');
  const secs = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const beltTrack = $('#beltTrack');
  let lastY = scrollY;
  function onScroll() {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    scrollVel = clamp(y - lastY, -80, 80);
    tubeFill.style.height = (max > 0 ? y / max * 100 : 0).toFixed(1) + '%';
    if (!menuOpen) nav.classList.toggle('is-hidden', y > lastY && y > 320);
    totop.classList.toggle('is-shown', y > 900);
    let cur = null;
    secs.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = s; });
    navLinks.forEach(a => a.classList.toggle('is-active', !!cur && a.getAttribute('href') === '#' + cur.id));
    if (innerWidth <= 900) {
      const r = beltTrack.getBoundingClientRect();
      beltTrack.style.setProperty('--p', clamp((innerHeight * .65 - r.top) / r.height, 0, 1).toFixed(3));
    }
    lastY = y;
  }
  addEventListener('scroll', onScroll, { passive: true });

  totop.addEventListener('click', () => {
    totop.classList.add('launch');
    burst(totop.getBoundingClientRect().left + 29, totop.getBoundingClientRect().top + 29, 24, 1);
    scrollToEl(0, { duration: 1.6 });
    setTimeout(() => totop.classList.remove('launch'), 900);
  });

  /* ------------------------------------------------------------
     mobile menu
  ------------------------------------------------------------ */
  const burger = $('#burger'), menu = $('#menu');
  let menuOpen = false;
  function openMenu() { menuOpen = true; menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Close menu'); lenis && lenis.stop(); }
  function closeMenu() { if (!menuOpen) return; menuOpen = false; menu.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu'); setTimeout(() => { if (!menuOpen) menu.hidden = true; }, 600); lenis && lenis.start(); }
  burger.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* ------------------------------------------------------------
     the pantry shelf
  ------------------------------------------------------------ */
  const JARS = [
    ['IMO-99', 'Isomalto-oligosaccharide — a prebiotic fibre made by enzymatically re-arranging starch. Mildly sweet, gentle on blood sugar and a treat for your gut bacteria. A first-in-India development.'],
    ['IMO-55', 'IMO-99\'s sibling grade, built for different sweetness and fibre needs in everyday food formulations. Also developed for the first time in India.'],
    ['Rice glucose syrup', 'Rice starch, taken apart by enzymes into a smooth, clean-label syrup — a sweetener and binder for plant-based foods.'],
    ['Clarified rice syrup', 'The crystal-clear version: refined for colour and clarity so it disappears into drinks and light-coloured products.'],
    ['Protein concentrate', 'Plant protein, concentrated — the backbone for protein-rich, plant-based applications.'],
    ['Protein hydrolysate', 'Plant protein that\'s been enzymatically pre-digested into smaller peptides, for better solubility and easier digestion.'],
    ['Maltodextrin', 'The quiet hero of the pantry. Adds body, texture and bulk, and helps powders behave themselves.']
  ];
  const jars = $$('.jar'), jarcard = $('#jarcard');
  function pickJar(i, fromClick) {
    jars.forEach((j, k) => j.classList.toggle('is-on', k === i));
    jars.forEach(j => j.setAttribute('aria-pressed', j.classList.contains('is-on') ? 'true' : 'false'));
    $('#jarTag').textContent = `specimen ${String(i + 1).padStart(2, '0')} / 07`;
    $('#jarTitle').textContent = JARS[i][0];
    $('#jarText').textContent = JARS[i][1];
    jarcard.classList.remove('flip'); void jarcard.offsetWidth; jarcard.classList.add('flip');
    if (fromClick) {
      const j = jars[i]; j.classList.remove('wiggle'); void j.offsetWidth; j.classList.add('wiggle');
      const r = j.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + 10, 18, .8);
    }
  }
  jars.forEach((j, i) => j.addEventListener('click', () => pickJar(i, true)));
  pickJar(0, false);

  /* ------------------------------------------------------------
     the patent cookie — take a bite
  ------------------------------------------------------------ */
  const cookieBtn = $('#bigcookie'), bitesG = $('#bites'), stamp = $('#stamp'), biteCount = $('#biteCount'), rebake = $('#rebake');
  const BITES = [[90, 32, 17], [16, 24, 16], [80, 86, 18], [10, 76, 16]];
  let bites = 0;
  const NS = 'http://www.w3.org/2000/svg';
  function crumbs(x, y) {
    for (let i = 0; i < 12; i++) {
      const c = document.createElement('span'); c.className = 'crumb';
      c.style.left = x + 'px'; c.style.top = y + 'px';
      const s = rand(4, 10); c.style.width = c.style.height = s + 'px';
      if (Math.random() < .3) c.style.background = '#3e8b5e';
      document.body.appendChild(c);
      const dx = rand(-90, 90), dy = rand(60, 220);
      c.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(${rand(-360, 360)}deg)`, opacity: 0 }],
        { duration: rand(700, 1200), easing: 'cubic-bezier(.2,.6,.4,1)' }).onfinish = () => c.remove();
    }
  }
  cookieBtn.addEventListener('click', e => {
    if (bites >= BITES.length) return;
    const [cx, cy, r] = BITES[bites];
    [[0, 0, 1], [r * .62, -r * .42, .62], [-r * .55, r * .45, .58], [r * .1, r * .7, .45]].forEach(([dx, dy, s]) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', (cx + dx).toFixed(1)); c.setAttribute('cy', (cy + dy).toFixed(1)); c.setAttribute('r', (r * s).toFixed(1)); c.setAttribute('fill', '#000');
      bitesG.appendChild(c);
    });
    bites++;
    biteCount.textContent = bites < BITES.length ? `bites taken: ${bites} / ${BITES.length}` : 'all gone. delicious.';
    cookieBtn.classList.remove('chomp'); void cookieBtn.offsetWidth; cookieBtn.classList.add('chomp');
    const rect = cookieBtn.getBoundingClientRect();
    crumbs(rect.left + rect.width * cx / 100, rect.top + rect.height * cy / 100);
    if (bites === BITES.length) {
      setTimeout(() => {
        cookieBtn.classList.add('gone');
        stamp.classList.add('show');
        burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 60, 1.4);
        rebake.hidden = false;
        cookieBtn.setAttribute('aria-label', 'Cookie finished');
      }, 260);
    }
  });
  rebake.addEventListener('click', () => {
    bites = 0; bitesG.innerHTML = '';
    cookieBtn.classList.remove('gone'); stamp.classList.remove('show'); rebake.hidden = true;
    biteCount.textContent = `bites taken: 0 / ${BITES.length}`;
    cookieBtn.setAttribute('aria-label', 'Take a bite of the cookie');
  });

  // recipe checklist
  const boxes = $$('#ingredients input'), recipeDone = $('#recipeDone');
  boxes.forEach(b => b.addEventListener('change', () => {
    const all = boxes.every(x => x.checked);
    recipeDone.textContent = all ? 'ding! cookies are out of the oven ✿' : '';
    if (all) { const r = recipeDone.getBoundingClientRect(); burst(r.left + 120, r.top, 40, 1.1); }
  }));

  /* ------------------------------------------------------------
     specimen card tilt
  ------------------------------------------------------------ */
  if (fine && !reduce) {
    $$('[data-tilt]').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 10).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-((e.clientY - r.top) / r.height - .5) * 10).toFixed(2) + 'deg');
      });
      card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ------------------------------------------------------------
     certificate filter + lightbox
  ------------------------------------------------------------ */
  const tabs = $$('.tab'), certCards = $$('.cert');
  tabs.forEach(tab => tab.addEventListener('click', () => {
    const f = tab.dataset.filter;
    tabs.forEach(t => { const on = t === tab; t.classList.toggle('is-on', on); t.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    certCards.forEach(c => {
      const show = f === 'all' || (c.dataset.cat || '').split(' ').includes(f);
      c.classList.toggle('is-hidden', !show);
      if (show) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
    });
  }));

  const certItems = $$('.cert[data-src]');
  const lb = $('#lightbox'), lbImg = $('#lbImg');
  let li = 0;
  function dialogOpen(d) {
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    root.classList.remove('has-cursor');
    lenis && lenis.stop();
  }
  function dialogClosed() {
    if (fine && !reduce) root.classList.add('has-cursor');
    lenis && lenis.start();
  }
  function openLB(i) {
    li = (i + certItems.length) % certItems.length;
    const c = certItems[li];
    lbImg.src = c.dataset.src; lbImg.alt = c.dataset.title;
    $('#lbTitle').textContent = c.dataset.title; $('#lbSub').textContent = c.dataset.sub;
    lbImg.style.animation = 'none'; void lbImg.offsetWidth; lbImg.style.animation = '';
    if (!lb.open) dialogOpen(lb);
  }
  certItems.forEach((c, i) => c.addEventListener('click', () => openLB(i)));
  $$('[data-open-cert]').forEach(b => b.addEventListener('click', () => {
    const i = certItems.findIndex(c => c.dataset.cert === b.dataset.openCert);
    if (i > -1) openLB(i);
  }));
  lb.querySelector('[data-prev]').addEventListener('click', () => openLB(li - 1));
  lb.querySelector('[data-next]').addEventListener('click', () => openLB(li + 1));
  lb.querySelector('[data-close]').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('close', dialogClosed);
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') openLB(li - 1); if (e.key === 'ArrowRight') openLB(li + 1); });
  let sx = null;
  lb.addEventListener('pointerdown', e => { sx = e.clientX; });
  lb.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; if (Math.abs(dx) > 50) openLB(li + (dx < 0 ? 1 : -1)); sx = null; });

  /* ------------------------------------------------------------
     draggable polaroids (desktop)
  ------------------------------------------------------------ */
  const board = $('#board');
  // phones: the polaroid in the middle of the swipe strip pops forward
  if ('IntersectionObserver' in window) {
    const polIO = new IntersectionObserver(en => en.forEach(x => x.target.classList.toggle('is-center', x.isIntersecting)), { root: board, threshold: .7 });
    $$('.pol', board).forEach(p => polIO.observe(p));
  }
  let zTop = 10;
  const canDrag = () => fine && innerWidth > 860;
  $$('.pol', board).forEach(p => {
    let ox, oy, px0, py0, dragging = false;
    p.addEventListener('pointerdown', e => {
      if (!canDrag()) return;
      e.preventDefault();
      dragging = true; p.setPointerCapture(e.pointerId);
      p.classList.add('is-drag'); p.style.zIndex = ++zTop;
      px0 = e.clientX; py0 = e.clientY; ox = p.offsetLeft; oy = p.offsetTop;
      p.style.transform = 'rotate(0deg) scale(1.06)';
    });
    p.addEventListener('pointermove', e => {
      if (!dragging) return;
      const nx = clamp(ox + e.clientX - px0, -40, board.clientWidth - p.offsetWidth + 40);
      const ny = clamp(oy + e.clientY - py0, -40, board.clientHeight - p.offsetHeight + 40);
      p.style.left = nx + 'px'; p.style.top = ny + 'px';
    });
    const drop = () => { if (!dragging) return; dragging = false; p.classList.remove('is-drag'); p.style.transform = `rotate(${rand(-7, 7).toFixed(1)}deg)`; };
    p.addEventListener('pointerup', drop);
    p.addEventListener('pointercancel', drop);
  });

  /* ------------------------------------------------------------
     custom cursor (mouse only)
  ------------------------------------------------------------ */
  if (fine && !reduce) {
    root.classList.add('has-cursor');
    const cur = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring'), label = $('.cursor__label');
    let mx = -100, my = -100, rx = -100, ry = -100;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px)`; }, { passive: true });
    (function follow() { rx += (mx - rx) * .2; ry += (my - ry) * .2; ring.style.transform = `translate(${rx.toFixed(1)}px,${ry.toFixed(1)}px)`; requestAnimationFrame(follow); })();
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor]');
      const pol = e.target.closest('.pol');
      const link = e.target.closest('a, button, label, input');
      if (t) { cur.className = 'cursor is-hover'; label.textContent = t.dataset.cursor; }
      else if (pol && canDrag()) { cur.className = 'cursor is-hover'; label.textContent = 'drag me'; }
      else if (link) { cur.className = 'cursor is-link'; }
      else cur.className = 'cursor';
    });
    addEventListener('pointerdown', () => cur.classList.add('is-down'));
    addEventListener('pointerup', () => cur.classList.remove('is-down'));
    document.documentElement.addEventListener('mouseleave', () => { cur.style.opacity = '0'; });
    document.documentElement.addEventListener('mouseenter', () => { cur.style.opacity = '1'; });
  }

  /* ------------------------------------------------------------
     email copy
  ------------------------------------------------------------ */
  const mailbig = $('#mailbig');
  mailbig.addEventListener('click', async e => {
    const ok = await copyText(mailbig.dataset.email);
    toast(ok ? 'email copied ✿ paste it anywhere' : mailbig.dataset.email);
    burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 34, 1.2);
  });

  /* ------------------------------------------------------------
     share sheet + QR
  ------------------------------------------------------------ */
  const ss = $('#sharesheet');
  const shareUrl = () => location.href.split('#')[0];
  const shareText = "Meet Janane Kamal — food technologist & biotech grad (she patented a seaweed cookie 🍪)";
  let qrCanvas = null;
  function makeQR(url) {
    const holder = $('#qr');
    if (typeof window.qrcode !== 'function') { holder.textContent = 'QR unavailable'; return; }
    const qr = window.qrcode(0, 'M'); qr.addData(url); qr.make();
    const n = qr.getModuleCount(), margin = 3, size = 600, cell = Math.floor(size / (n + margin * 2));
    const c = document.createElement('canvas'); c.width = c.height = cell * (n + margin * 2);
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#3b1f2b';
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (qr.isDark(r, col)) g.fillRect((col + margin) * cell, (r + margin) * cell, cell, cell);
    holder.innerHTML = ''; holder.appendChild(c); qrCanvas = c;
  }
  function openShare() {
    const url = shareUrl();
    $('#shareUrl').value = url;
    $('#shWa').href = 'https://wa.me/?text=' + encodeURIComponent(shareText + '\n' + url);
    $('#shIn').href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url);
    $('#shX').href = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(shareText) + '&url=' + encodeURIComponent(url);
    $('#shMail').href = 'mailto:?subject=' + encodeURIComponent("Janane Kamal's portfolio") + '&body=' + encodeURIComponent(shareText + '\n\n' + url);
    $('#shNative').hidden = !navigator.share;
    const local = /^(file:|http:\/\/(localhost|127\.|192\.168\.))/.test(location.href);
    $('.sharesheet__tag').textContent = local ? 'heads up: this is a local preview link — deploy the site first, then share' : 'send it to a recruiter, a professor, your mom';
    makeQR(url);
    dialogOpen(ss);
  }
  $$('[data-share]').forEach(b => b.addEventListener('click', openShare));
  ss.querySelector('[data-close]').addEventListener('click', () => ss.close());
  ss.addEventListener('click', e => { if (e.target === ss) ss.close(); });
  ss.addEventListener('close', dialogClosed);
  $('#copyLink').addEventListener('click', async () => { const ok = await copyText($('#shareUrl').value); toast(ok ? 'link copied — go spread the pink' : 'select the link and copy it'); });
  $('#shNative').addEventListener('click', () => { navigator.share({ title: 'Janane Kamal — portfolio', text: shareText, url: shareUrl() }).catch(() => {}); });
  $('#qrDl').addEventListener('click', () => {
    if (!qrCanvas) return;
    const a = document.createElement('a'); a.download = 'janane-kamal-portfolio-qr.png'; a.href = qrCanvas.toDataURL('image/png'); a.click();
  });

  /* ------------------------------------------------------------
     little things
  ------------------------------------------------------------ */
  $('#yr').textContent = new Date().getFullYear();

  // easter egg: five quick taps on the logo
  let taps = 0, tapT;
  $('#logo').addEventListener('click', () => {
    taps++; clearTimeout(tapT); tapT = setTimeout(() => { taps = 0; }, 1600);
    if (taps >= 5) { taps = 0; cookieRain(); toast('secret unlocked: it\'s raining cookies 🍪'); }
  });

  let rT;
  addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => { sizeFx(); paintDrips(); onScroll(); }, 150);
  });
  onScroll();
})();
