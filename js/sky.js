/* The background is a chain reaction that never quite ends. Nuclei hang in a faint band of
   glowing gas; a neutron strikes one, it splits into two glowing fragments and throws out two
   or three more neutrons, and those find the next nuclei. Split nuclei slowly grow back, so the
   reaction keeps finding fuel. Pressing "Fire the first neutron" sends a burst into it. */
(() => {
  const mk = (cls) => {
    const c = document.createElement('canvas');
    c.className = 'sky ' + cls;
    c.setAttribute('aria-hidden', 'true');
    document.body.prepend(c);
    return c;
  };
  const live = mk('sky-live'), base = mk('sky-base');
  const bx = base.getContext('2d'), lx = live.getContext('2d');
  if (!bx || !lx) return;

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const GAS = ['56,97,255', '133,77,255', '46,199,189', '230,77,158', '255,148,77'];
  // The four branches of physics: motion, light, the atom, quantum.
  const FRAG = ['255,181,71', '70,210,255', '255,122,140', '183,157,255'];

  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const R = Math.random;

  let W = 0, H = 0, dpr = 1;
  let nuclei = [], neutrons = [], frags = [], rings = [], floor = 6;

  /* ---------- the still layer: deep space and gas ---------- */
  function drawBase() {
    base.width = Math.round(W * dpr); base.height = Math.round(H * dpr);
    bx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = rng(7);
    const g0 = bx.createLinearGradient(0, 0, W, H);
    g0.addColorStop(0, '#05070c'); g0.addColorStop(0.55, '#070a12'); g0.addColorStop(1, '#05060a');
    bx.fillStyle = g0; bx.fillRect(0, 0, W, H);
    const D = Math.hypot(W, H), tilt = -0.42, ux = Math.cos(tilt), uy = Math.sin(tilt);
    bx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) {
      const t = (r() - 0.5) * 1.15 * D, off = (r() - 0.5) * 0.32 * H;
      const x = W / 2 + ux * t - uy * off, y = H / 2 + uy * t + ux * off;
      const rad = (0.09 + r() * 0.2) * D, a = 0.022 + r() * 0.04;
      const col = GAS[Math.floor(r() * GAS.length)];
      const g = bx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.45, `rgba(${col},${a * 0.45})`); g.addColorStop(1, `rgba(${col},0)`);
      bx.fillStyle = g; bx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // A sprinkling of far dust, much fainter than the reaction in front of it.
    const n = Math.round((W * H) / 2600);
    for (let i = 0; i < n; i++) {
      bx.fillStyle = `rgba(200,212,255,${0.06 + r() * 0.16})`;
      bx.fillRect(r() * W, r() * H, 1, 1);
    }
    bx.globalCompositeOperation = 'source-over';
  }

  /* ---------- the reaction ---------- */
  function seedNuclei() {
    const r = rng(1938), step = Math.max(58, Math.sqrt((W * H) / 230));
    nuclei = [];
    for (let y = step / 2; y < H; y += step) {
      for (let x = step / 2; x < W; x += step) {
        nuclei.push({ x: x + (r() - 0.5) * step * 0.8, y: y + (r() - 0.5) * step * 0.8, s: 1.5 + r() * 0.9, life: 1, wait: 0, ph: r() * 6.28 });
      }
    }
  }

  function neutron(x, y, ang, speed) {
    if (neutrons.length > 70) return;
    const v = speed || 95 + R() * 75;
    neutrons.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, age: 0, trail: [] });
  }

  function fromEdge() {
    const side = Math.floor(R() * 4), m = 10;
    const x = side === 0 ? -m : side === 1 ? W + m : R() * W;
    const y = side === 2 ? -m : side === 3 ? H + m : R() * H;
    const toward = Math.atan2(H / 2 - y + (R() - 0.5) * H * 0.6, W / 2 - x + (R() - 0.5) * W * 0.6);
    neutron(x, y, toward);
  }

  function split(nu) {
    nu.life = 0; nu.wait = 14 + R() * 12;
    const a = R() * Math.PI * 2, c = FRAG[Math.floor(R() * FRAG.length)], c2 = FRAG[Math.floor(R() * FRAG.length)];
    frags.push({ x: nu.x, y: nu.y, vx: Math.cos(a) * 55, vy: Math.sin(a) * 55, age: 0, col: c, trail: [] });
    frags.push({ x: nu.x, y: nu.y, vx: -Math.cos(a) * 55, vy: -Math.sin(a) * 55, age: 0, col: c2, trail: [] });
    rings.push({ x: nu.x, y: nu.y, age: 0, col: c });
    const k = neutrons.length > 45 ? 1 : 2 + (R() < 0.35 ? 1 : 0);
    for (let i = 0; i < k; i++) neutron(nu.x, nu.y, R() * Math.PI * 2);
  }

  function step(dt) {
    for (const nu of nuclei) {
      if (nu.life < 1) {
        if (nu.wait > 0) nu.wait -= dt;
        else nu.life = Math.min(1, nu.life + dt * 0.5);
      }
    }
    for (let i = neutrons.length - 1; i >= 0; i--) {
      const p = neutrons[i];
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.trail.push(p.x, p.y); if (p.trail.length > 24) p.trail.splice(0, 2);
      let hit = null;
      for (const nu of nuclei) {
        if (nu.life < 0.95) continue;
        const dx = nu.x - p.x, dy = nu.y - p.y;
        if (dx * dx + dy * dy < 170) { hit = nu; break; }
      }
      if (hit) { split(hit); neutrons.splice(i, 1); continue; }
      if (p.age > 4.5 || p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) neutrons.splice(i, 1);
    }
    for (let i = frags.length - 1; i >= 0; i--) {
      const f = frags[i], drag = Math.pow(0.25, dt); f.age += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= drag; f.vy *= drag;
      f.trail.push(f.x, f.y); if (f.trail.length > 36) f.trail.splice(0, 2);
      if (f.age > 2.2) frags.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) { rings[i].age += dt; if (rings[i].age > 0.9) rings.splice(i, 1); }
    // Keep the reaction alive: when it has nearly died out, a stray neutron wanders in.
    if (neutrons.length < floor && R() < dt * 0.9) fromEdge();
  }

  let t = 0;
  function render() {
    const c = lx;
    c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    // Nuclei: a tight cluster of three specks, breathing a little.
    for (const nu of nuclei) {
      if (nu.life <= 0.02) continue;
      const a = nu.life * (0.42 + 0.1 * Math.sin(t * 0.8 + nu.ph)), q = nu.s * 0.75 * nu.life;
      c.fillStyle = `rgba(190,205,255,${a * 0.1})`;
      c.beginPath(); c.arc(nu.x, nu.y, nu.s * 2.6, 0, 6.283); c.fill();
      c.fillStyle = `rgba(222,230,255,${a})`;
      for (let k = 0; k < 3; k++) {
        const ang = nu.ph + k * 2.094;
        c.beginPath(); c.arc(nu.x + Math.cos(ang) * q, nu.y + Math.sin(ang) * q, nu.s * 0.62, 0, 6.283); c.fill();
      }
    }
    // Flash of each split.
    for (const g of rings) {
      const k = g.age / 0.9, rad = 4 + k * 34;
      c.strokeStyle = `rgba(${g.col},${0.55 * (1 - k)})`; c.lineWidth = 1.5;
      c.beginPath(); c.arc(g.x, g.y, rad, 0, 6.283); c.stroke();
      if (k < 0.35) {
        const fl = c.createRadialGradient(g.x, g.y, 0, g.x, g.y, 26);
        fl.addColorStop(0, `rgba(${g.col},${0.45 * (1 - k / 0.35)})`); fl.addColorStop(1, `rgba(${g.col},0)`);
        c.fillStyle = fl; c.fillRect(g.x - 26, g.y - 26, 52, 52);
      }
    }
    // The two fragments, flying apart and cooling, each leaving a coloured track.
    for (const f of frags) {
      const a = 1 - f.age / 2.2, tr = f.trail, n = tr.length / 2;
      c.lineWidth = 1.6;
      for (let i = 1; i < n; i++) {
        c.strokeStyle = `rgba(${f.col},${(i / n) * 0.5 * a})`;
        c.beginPath(); c.moveTo(tr[i * 2 - 2], tr[i * 2 - 1]); c.lineTo(tr[i * 2], tr[i * 2 + 1]); c.stroke();
      }
      const fl = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, 8);
      fl.addColorStop(0, `rgba(${f.col},${0.85 * a})`); fl.addColorStop(1, `rgba(${f.col},0)`);
      c.fillStyle = fl; c.fillRect(f.x - 8, f.y - 8, 16, 16);
    }
    // Neutrons: a white point with a fading trail.
    c.lineCap = 'round';
    for (const p of neutrons) {
      const tr = p.trail, n = tr.length / 2;
      for (let i = 1; i < n; i++) {
        c.strokeStyle = `rgba(220,232,255,${(i / n) * 0.45})`; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(tr[i * 2 - 2], tr[i * 2 - 1]); c.lineTo(tr[i * 2], tr[i * 2 + 1]); c.stroke();
      }
      c.fillStyle = 'rgba(245,248,255,0.85)';
      c.beginPath(); c.arc(p.x, p.y, 1.6, 0, 6.283); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  }

  let last = 0, raf = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
    step(dt); render();
    if (!still.matches && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function play() { if (!raf && !still.matches && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }

  function size(force) {
    const w = innerWidth, h = innerHeight;
    // Phones resize the window when the address bar slides; only start over for a real change.
    if (!force && w === W && Math.abs(h - H) < 140) return;
    W = w; H = h; dpr = Math.min(devicePixelRatio || 1, 1.5); floor = 1;
    live.width = Math.round(W * dpr); live.height = Math.round(H * dpr);
    lx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBase(); seedNuclei();
    neutrons = []; frags = []; rings = [];
    if (still.matches) {
      // No motion: show one moment of a reaction in progress and leave it there.
      for (let i = 0; i < 5; i++) fromEdge();
      for (let i = 0; i < 260; i++) step(1 / 30);
      render();
    } else {
      for (let i = 0; i < 3; i++) fromEdge();
    }
  }

  size(true); play();
  let tid = 0;
  addEventListener('resize', () => { clearTimeout(tid); tid = setTimeout(() => { size(false); play(); }, 150); });
  document.addEventListener('visibilitychange', play);
  still.addEventListener?.('change', () => { size(true); play(); });

  // The page's own first neutron sends a burst into the background too.
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#chamber [data-act="fire"]');
    if (!b || still.matches) return;
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    // Four neutrons fly off to the right, into the chamber, the way the first one does.
    for (let i = 0; i < 4; i++) neutron(x + r.width / 2, y, -0.7 + (i / 3) * 1.4 + (R() - 0.5) * 0.2, 120 + R() * 60);
    play();
  });
})();
