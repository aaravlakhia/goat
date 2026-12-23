/* Shared helpers: canvas sizing, an animation loop that only runs when it can be seen,
   seeded randomness, and droplets, the one mark everything on this page is drawn with. */
(function () {
  'use strict';
  const CR = (window.CR = { exp: {} });

  const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  CR.reduced = !!(mq && mq.matches);
  if (mq && mq.addEventListener) mq.addEventListener('change', (e) => { CR.reduced = e.matches; });

  CR.col = {};
  CR.readColors = () => {
    const cs = getComputedStyle(document.documentElement);
    for (const k of ['ground', 'panel', 'ink', 'dim', 'faint', 'motion', 'em', 'atom', 'quantum']) CR.col[k] = cs.getPropertyValue('--' + k).trim();
  };

  // Labels inside the experiments are set a size up from the code that asks for them,
  // so they still read on a classroom projector.
  // The colour of a branch of physics, and the colour an experiment draws in.
  CR.field = (f) => CR.col[f] || CR.col.ink;
  CR.inkOf = (el) => { const s = el.closest('[data-field]'); return s ? CR.field(s.dataset.field) : CR.col.ink; };

  CR.mono = (px) => `400 ${Math.round(px * 1.2)}px "IBM Plex Mono", ui-monospace, monospace`;

  // The colour of light of wavelength l nanometres, as near as a screen can show it.
  // Only light gets colour on this page: everything else is the white of a cloud-chamber track.
  CR.wl = (l, a = 1) => {
    let r = 0, g = 0, b = 0;
    if (l >= 380 && l < 440) { r = (440 - l) / 60; b = 1; }
    else if (l >= 440 && l < 490) { g = (l - 440) / 50; b = 1; }
    else if (l >= 490 && l < 510) { g = 1; b = (510 - l) / 20; }
    else if (l >= 510 && l < 580) { r = (l - 510) / 70; g = 1; }
    else if (l >= 580 && l < 645) { r = 1; g = (645 - l) / 65; }
    else if (l >= 645 && l <= 780) { r = 1; }
    const f = l < 380 || l > 780 ? 0 : l < 420 ? 0.45 + 0.55 * (l - 380) / 40 : l > 700 ? 0.45 + 0.55 * (780 - l) / 80 : 1;
    const ch = (x) => Math.round(255 * (0.12 + 0.88 * Math.pow(x * f, 0.8)));
    return `rgba(${ch(r)},${ch(g)},${ch(b)},${a})`;
  };
  CR.sans = (px, w = 600) => `${w} ${px}px Archivo, "Arial Narrow", sans-serif`;

  // mulberry32
  CR.rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  CR.gauss = (r) => {
    let u = 0, v = 0;
    while (u === 0) u = r();
    while (v === 0) v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  CR.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  CR.fmt = (n, d = 0) => n.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });

  // A canvas that keeps its backing store matched to its box and the screen's pixel ratio.
  CR.view = (canvas, onResize) => {
    const v = { canvas, ctx: canvas.getContext('2d'), w: 0, h: 0, dpr: 1 };
    let ready = false;
    const fit = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      if (w === v.w && h === v.h && dpr === v.dpr) return;
      v.w = w; v.h = h; v.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      v.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (onResize && ready) onResize(v);
    };
    v.fit = fit;
    fit();
    // The first callback waits until the caller has finished setting up.
    queueMicrotask(() => {
      ready = true;
      if (onResize) onResize(v);
      if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
      else addEventListener('resize', fit);
    });
    return v;
  };

  // A second canvas the same size, for marks that stay (an exposure).
  CR.film = (v) => {
    const c = document.createElement('canvas');
    c.width = v.canvas.width; c.height = v.canvas.height;
    const ctx = c.getContext('2d');
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    return { canvas: c, ctx };
  };

  // Runs step(dt) every frame while started and on screen. step returns false to stop.
  // While it runs, the figure around it is marked live.
  CR.anim = (el, step) => {
    let on = false, vis = false, raf = 0, last = 0;
    const fig = el.closest('.exp');
    const mark = () => { if (fig) fig.classList.toggle('is-live', on); };
    const frame = (t) => {
      raf = 0;
      if (!on || !vis) return;
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
      last = t;
      if (step(dt) === false) { on = false; mark(); return; }
      raf = requestAnimationFrame(frame);
    };
    const go = () => { if (!raf && on && vis) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    if (window.IntersectionObserver) {
      new IntersectionObserver((es) => { vis = es[es.length - 1].isIntersecting; go(); }, { rootMargin: '120px' }).observe(el);
    } else vis = true;
    return {
      start() { on = true; mark(); go(); },
      stop() { on = false; mark(); },
      get on() { return on; },
    };
  };

  // Eases x toward a target at a steady rate per second, the same at any frame rate.
  CR.follow = (x, target, dt, rate) => {
    const y = target + (x - target) * Math.exp(-rate * dt);
    return Math.abs(y - target) < 1e-4 * (1 + Math.abs(target)) ? target : y;
  };

  // Paints a range input's filled part.
  CR.fill = (input) => {
    const a = +input.min || 0, b = +input.max || 100;
    input.style.setProperty('--p', `${((+input.value - a) / (b - a || 1)) * 100}%`);
  };

  // One droplet of condensed vapour.
  CR.drop = (ctx, x, y, r, a) => {
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.2832);
    ctx.fill();
  };

  // A straight track of droplets from (x0,y0) to (x1,y1). Heavier particles leave denser, thicker tracks.
  CR.track = (ctx, x0, y0, x1, y1, rand, o = {}) => {
    const gap = o.gap || 1.8, size = o.size || 1, alpha = o.alpha == null ? 0.75 : o.alpha;
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
    if (len < 0.5) return;
    const nx = -dy / len, ny = dx / len;
    const n = Math.max(1, Math.round(len / gap));
    for (let i = 0; i <= n; i++) {
      if (rand() < (o.skip || 0.05)) continue;
      const u = i / n, j = CR.gauss(rand) * (o.jit || 0.5) * size;
      CR.drop(ctx, x0 + dx * u + nx * j, y0 + dy * u + ny * j, (0.45 + rand() * 0.7) * size, alpha * (0.45 + rand() * 0.55));
    }
    ctx.globalAlpha = 1;
  };

  // Wire up a figure's pressed-state buttons.
  CR.press = (btn, on) => btn && btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  CR.$ = (root, sel) => root.querySelector(sel);

  // Finishing touches that every figure shares.
  function polish() {
    // Sliders show how far along they are.
    document.querySelectorAll('input[type="range"]').forEach((r) => { CR.fill(r); r.addEventListener('input', () => CR.fill(r)); });

    // Readouts never jump the page up and down: each keeps the tallest height it has needed,
    // and a new message eases in. Counters that only change their numbers stay still.
    let width = innerWidth;
    const outs = [...document.querySelectorAll('.exp .readout')];
    const shape = (t) => t.replace(/[\d.,]+/g, '#');
    outs.forEach((el) => {
      let was = shape(el.textContent), tall = 0;
      const keep = () => { const h = el.offsetHeight; if (h > tall) { tall = h; el.style.minHeight = h + 'px'; } };
      el._keep = () => { tall = 0; el.style.minHeight = ''; keep(); };
      keep();
      new MutationObserver(() => {
        const now = shape(el.textContent);
        if (now !== was && !CR.reduced) { el.classList.remove('is-new'); void el.offsetWidth; el.classList.add('is-new'); }
        was = now; keep();
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
    addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; outs.forEach((el) => el._keep()); } });

    // The year of each discovery, large, at the head of its chapter.
    document.querySelectorAll('section.ch[data-year]').forEach((sec) => {
      const side = sec.querySelector('.ch-open');
      if (!side || side.querySelector('.ch-year')) return;
      const y = document.createElement('p');
      y.className = 'ch-year'; y.setAttribute('aria-hidden', 'true'); y.textContent = sec.dataset.year;
      side.prepend(y);
    });

    const fieldOf = {};
    document.querySelectorAll('section.ch[data-field]').forEach((sec) => { fieldOf[sec.id] = sec.dataset.field; });
    document.querySelectorAll('li[data-from]').forEach((li) => {
      const f = li.dataset.field || fieldOf[li.dataset.from];
      if (f) li.style.setProperty('--accent', `var(--${f})`);
    });
    document.querySelectorAll('.setoff a[href^="#"]').forEach((a) => {
      const f = fieldOf[a.getAttribute('href').slice(1)];
      if (f) a.closest('li').style.setProperty('--accent', `var(--${f})`);
    });

    rail();
  }

  // A thin bar that follows you down the page: the twelve discoveries as a chain, lit up to where you are.
  function rail() {
    const ch = document.getElementById('chamber'), secs = [...document.querySelectorAll('section.ch[data-year]')];
    if (!ch || !secs.length) return;
    const old = document.querySelector('.back'); if (old) old.remove();
    const nav = document.createElement('nav');
    nav.className = 'rail'; nav.setAttribute('aria-label', 'Chapters');
    nav.innerHTML = '<a class="rail-up" href="#chamber" aria-label="Back to the chamber"><span aria-hidden="true">↑</span> <span class="rail-up-t" aria-hidden="true">Chamber</span></a><ol class="rail-dots"></ol><p class="rail-now" aria-hidden="true"><span class="rail-yr"></span> <span class="rail-nm"></span></p><span class="rail-bar" aria-hidden="true"></span>';
    const ol = nav.querySelector('ol');
    const links = secs.map((s) => {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = '#' + s.id; a.className = 'rail-dot';
      a.setAttribute('aria-label', `${s.dataset.short}, ${s.dataset.year}`);
      a.dataset.tip = `${s.dataset.short} ${s.dataset.year}`;
      if (s.dataset.field) a.style.setProperty('--accent', `var(--${s.dataset.field})`);
      li.append(a); ol.append(li); return a;
    });
    document.body.append(nav);
    const yr = nav.querySelector('.rail-yr'), nm = nav.querySelector('.rail-nm');
    let cur = -1;
    const set = (i) => {
      if (i === cur) return; cur = i;
      links.forEach((a, k) => { a.classList.toggle('is-past', k <= i); if (k === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
      const s = secs[Math.max(0, i)];
      yr.textContent = i < 0 ? '' : s.dataset.year; nm.textContent = i < 0 ? '' : s.dataset.short;
      nav.style.setProperty('--accent', i < 0 ? 'var(--ink)' : `var(--${s.dataset.field})`);
      nav.style.setProperty('--done', `${((i + 1) / secs.length) * 100}%`);
    };
    const pick = () => {
      const mid = innerHeight * 0.4;
      let i = -1;
      secs.forEach((s, k) => { if (s.getBoundingClientRect().top < mid) i = k; });
      set(i);
    };
    let queued = false;
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; pick(); }); } }, { passive: true });
    pick();
    if (window.IntersectionObserver) {
      new IntersectionObserver((es) => { const e = es[es.length - 1]; nav.classList.toggle('is-on', !e.isIntersecting && e.boundingClientRect.top < 0); }, { threshold: 0 }).observe(ch);
    } else nav.classList.add('is-on');
  }

  CR.start = () => {
    CR.readColors();
    if (CR.chamber) CR.chamber();
    document.querySelectorAll('figure.exp[data-exp]').forEach((fig) => {
      const make = CR.exp[fig.dataset.exp];
      if (!make) return;
      try { make(fig); } catch (err) { console.error(fig.dataset.exp, err); }
    });
    polish();
  };
})();
