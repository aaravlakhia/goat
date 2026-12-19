/* The sky behind everything: stars at every distance and a faint band of glowing gas,
   the same deep sky the first Chain Reaction had behind its 3D universe. Drawn once
   onto a fixed canvas, and again only when the window changes size. */
(() => {
  const cv = document.createElement('canvas');
  cv.className = 'sky';
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const ctx = cv.getContext('2d');
  if (!ctx) return;

  const STAR = ['235,240,255', '184,209,255', '255,219,173', '255,184,153'];
  const GAS = ['56,97,255', '133,77,255', '46,199,189', '230,77,158', '255,148,77'];

  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  let lastW = 0, lastH = 0;
  function draw() {
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    // Phones resize the window when the address bar slides; only redraw for a real change.
    if (W === lastW && Math.abs(H - lastH) < 140) return;
    lastW = W; lastH = H;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const r = rng(7);
    const base = ctx.createLinearGradient(0, 0, W, H);
    base.addColorStop(0, '#05070c'); base.addColorStop(0.55, '#070a12'); base.addColorStop(1, '#05060a');
    ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);

    // The band of gas, tilted across the screen from lower left to upper right.
    const D = Math.hypot(W, H), tilt = -0.42;
    const ux = Math.cos(tilt), uy = Math.sin(tilt);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {
      const t = (r() - 0.5) * 1.15 * D, off = (r() - 0.5) * 0.32 * H;
      const x = W / 2 + ux * t - uy * off, y = H / 2 + uy * t + ux * off;
      const rad = (0.09 + r() * 0.2) * D;
      const a = 0.025 + r() * 0.045;
      const col = GAS[Math.floor(r() * GAS.length)];
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(${col},${a})`);
      g.addColorStop(0.45, `rgba(${col},${a * 0.45})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }

    // Stars: most of them faint dust, a few close enough to glow.
    const count = Math.round((W * H) / 900);
    for (let i = 0; i < count; i++) {
      const x = r() * W, y = r() * H, m = Math.pow(r(), 3.2);
      const col = STAR[Math.floor(r() * STAR.length)];
      const a = 0.12 + 0.7 * m;
      const s = 0.35 + 1.05 * m;
      if (m > 0.7) {
        const halo = s * 5;
        const g = ctx.createRadialGradient(x, y, 0, x, y, halo);
        g.addColorStop(0, `rgba(${col},${a * 0.22})`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - halo, y - halo, halo * 2, halo * 2);
      }
      ctx.fillStyle = `rgba(${col},${a})`;
      ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
    }
    // More dust where the gas is thickest, the way a galaxy's disc looks.
    for (let i = 0; i < count * 0.8; i++) {
      const t = (r() - 0.5) * 1.2 * D, off = (r() + r() + r() - 1.5) * 0.16 * H;
      const x = W / 2 + ux * t - uy * off, y = H / 2 + uy * t + ux * off;
      ctx.fillStyle = `rgba(${STAR[Math.floor(r() * 2)]},${0.08 + r() * 0.22})`;
      ctx.fillRect(x, y, 0.8, 0.8);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  draw();
  let tid = 0;
  addEventListener('resize', () => { clearTimeout(tid); tid = setTimeout(draw, 150); });
})();
