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
    for (const k of ['ground', 'panel', 'ink', 'dim', 'faint']) CR.col[k] = cs.getPropertyValue('--' + k).trim();
  };

  CR.mono = (px) => `400 ${px}px "IBM Plex Mono", ui-monospace, monospace`;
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
  CR.anim = (el, step) => {
    let on = false, vis = false, raf = 0, last = 0;
    const frame = (t) => {
      raf = 0;
      if (!on || !vis) return;
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
      last = t;
      if (step(dt) === false) { on = false; return; }
      raf = requestAnimationFrame(frame);
    };
    const go = () => { if (!raf && on && vis) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    if (window.IntersectionObserver) {
      new IntersectionObserver((es) => { vis = es[es.length - 1].isIntersecting; go(); }, { rootMargin: '120px' }).observe(el);
    } else vis = true;
    return {
      start() { on = true; go(); },
      stop() { on = false; },
      get on() { return on; },
    };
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

  CR.start = () => {
    CR.readColors();
    if (CR.chamber) CR.chamber();
    document.querySelectorAll('figure.exp[data-exp]').forEach((fig) => {
      const make = CR.exp[fig.dataset.exp];
      if (!make) return;
      try { make(fig); } catch (err) { console.error(fig.dataset.exp, err); }
    });
    const back = document.querySelector('.back'), ch = document.getElementById('chamber');
    if (back && ch && window.IntersectionObserver) {
      new IntersectionObserver((es) => back.classList.toggle('is-on', !es[0].isIntersecting), { threshold: 0 }).observe(ch);
    }
  };
})();
