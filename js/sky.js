/* The fallback background, for browsers without WebGL2 or too slow for js/cosmos.js: a chain reaction that never quite ends, drawn like a detector's event
   display: black, with hairline tracks. Nuclei sit as faint points; a neutron strikes one,
   it splits into two fragments that streak apart, and two or three new neutrons fly off to
   find the next. Tracks linger and fade, so each cascade leaves its branching shape for a
   moment. Split nuclei grow back slowly, so the reaction comes in waves. Pressing "Fire the
   first neutron" sends a burst into it. */
CR.startSky = () => {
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
  const R = Math.random;
  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  let W = 0, H = 0, dpr = 1;
  let nuclei = [], neutrons = [], frags = [], flashes = [];
  const TRAIL = 1.6; // seconds a track stays visible

  /* ---------- the still layer: black, a little lighter in the middle ---------- */
  function drawBase() {
    base.width = Math.round(W * dpr); base.height = Math.round(H * dpr);
    bx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bx.fillStyle = '#000'; bx.fillRect(0, 0, W, H);
    const g = bx.createRadialGradient(W * 0.55, H * 0.45, 0, W * 0.55, H * 0.45, Math.hypot(W, H) * 0.6);
    g.addColorStop(0, 'rgba(255,255,255,0.035)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    bx.fillStyle = g; bx.fillRect(0, 0, W, H);
  }

  /* ---------- the reaction ---------- */
  function seedNuclei() {
    const r = rng(1938), step = Math.max(56, Math.sqrt((W * H) / 240));
    nuclei = [];
    for (let y = step / 2; y < H; y += step) {
      for (let x = step / 2; x < W; x += step) {
        nuclei.push({ x: x + (r() - 0.5) * step * 0.85, y: y + (r() - 0.5) * step * 0.85, life: 1, wait: 0 });
      }
    }
  }

  function neutron(x, y, ang, speed) {
    if (neutrons.length > 70) return;
    const v = speed || 110 + R() * 70;
    neutrons.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, age: 0, dead: false, pts: [x, y, 0] });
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
    const a = R() * Math.PI * 2, v = 45 + R() * 20;
    for (const s of [1, -1]) {
      frags.push({ x: nu.x, y: nu.y, vx: Math.cos(a) * v * s, vy: Math.sin(a) * v * s, age: 0, pts: [nu.x, nu.y, 0] });
    }
    flashes.push({ x: nu.x, y: nu.y, age: 0 });
    const k = neutrons.length > 45 ? 1 : 2 + (R() < 0.35 ? 1 : 0);
    for (let i = 0; i < k; i++) neutron(nu.x, nu.y, R() * Math.PI * 2);
  }

  // Each track keeps its points with a time stamp, and drops the ones older than TRAIL.
  function trace(p) {
    p.pts.push(p.x, p.y, t);
    while (p.pts.length > 6 && t - p.pts[2] > TRAIL) p.pts.splice(0, 3);
  }

  let t = 0;
  function step(dt) {
    t += dt;
    for (const nu of nuclei) {
      if (nu.life < 1) {
        if (nu.wait > 0) nu.wait -= dt;
        else nu.life = Math.min(1, nu.life + dt * 0.5);
      }
    }
    for (let i = neutrons.length - 1; i >= 0; i--) {
      const p = neutrons[i];
      if (!p.dead) {
        p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
        let hit = null;
        for (const nu of nuclei) {
          if (nu.life < 0.95) continue;
          const dx = nu.x - p.x, dy = nu.y - p.y;
          if (dx * dx + dy * dy < 170) { hit = nu; break; }
        }
        if (hit) { p.x = hit.x; p.y = hit.y; p.dead = true; split(hit); }
        else if (p.age > 4.5 || p.x < -40 || p.y < -40 || p.x > W + 40 || p.y > H + 40) p.dead = true;
        p.pts.push(p.x, p.y, t);
      }
      // A finished track stays until its last point has faded.
      while (p.pts.length > 3 && t - p.pts[2] > TRAIL) p.pts.splice(0, 3);
      if (p.dead && t - p.pts[p.pts.length - 1] > TRAIL) neutrons.splice(i, 1);
    }
    for (let i = frags.length - 1; i >= 0; i--) {
      const f = frags[i], drag = Math.pow(0.2, dt);
      f.age += dt;
      if (f.age < 1.2) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= drag; f.vy *= drag; trace(f); }
      else while (f.pts.length > 3 && t - f.pts[2] > TRAIL) f.pts.splice(0, 3);
      if (f.age > 1.2 + TRAIL) frags.splice(i, 1);
    }
    for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].age += dt; if (flashes[i].age > 0.6) flashes.splice(i, 1); }
    // Keep the reaction alive: when it has died out, a stray neutron wanders in.
    if (live1() === 0 && R() < dt * 0.9) fromEdge();
  }
  const live1 = () => { let n = 0; for (const p of neutrons) if (!p.dead) n++; return n; };

  // Draw a track as short segments, brighter toward its head.
  function stroke(c, pts, a, width) {
    c.lineWidth = width;
    for (let i = 3; i < pts.length; i += 3) {
      const k = 1 - (t - pts[i + 2]) / TRAIL;
      if (k <= 0) continue;
      c.strokeStyle = `rgba(255,255,255,${a * k * k})`;
      c.beginPath(); c.moveTo(pts[i - 3], pts[i - 2]); c.lineTo(pts[i], pts[i + 1]); c.stroke();
    }
  }

  function render() {
    const c = lx;
    c.clearRect(0, 0, W, H);
    c.lineCap = 'round';
    // Nuclei: single faint points.
    for (const nu of nuclei) {
      if (nu.life <= 0.02) continue;
      c.fillStyle = `rgba(255,255,255,${0.2 * nu.life})`;
      c.fillRect(nu.x - 0.9, nu.y - 0.9, 1.8, 1.8);
    }
    // A brief white flash where a nucleus splits, and a hairline ring.
    for (const f of flashes) {
      const k = f.age / 0.6;
      const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, 12);
      g.addColorStop(0, `rgba(255,255,255,${0.55 * (1 - k)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(f.x - 12, f.y - 12, 24, 24);
      c.strokeStyle = `rgba(255,255,255,${0.22 * (1 - k)})`; c.lineWidth = 0.75;
      c.beginPath(); c.arc(f.x, f.y, 3 + k * 20, 0, 6.283); c.stroke();
    }
    // Fragments: heavier, slower, a slightly thicker track.
    for (const f of frags) {
      stroke(c, f.pts, 0.42, 1.1);
      if (f.age < 1.2) { c.fillStyle = `rgba(255,255,255,${0.7 * (1 - f.age / 1.2)})`; c.fillRect(f.x - 1, f.y - 1, 2, 2); }
    }
    // Neutrons: a hairline track and a bright point at the head.
    for (const p of neutrons) {
      stroke(c, p.pts, 0.32, 0.75);
      if (!p.dead) { c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(p.x, p.y, 1.15, 0, 6.283); c.fill(); }
    }
  }

  let last = 0, raf = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    step(dt); render();
    if (!still.matches && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function play() { if (!raf && !still.matches && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }

  function size(force) {
    const w = innerWidth, h = innerHeight;
    // Phones resize the window when the address bar slides; only start over for a real change.
    if (!force && w === W && Math.abs(h - H) < 140) return;
    W = w; H = h; dpr = Math.min(devicePixelRatio || 1, 2);
    live.width = Math.round(W * dpr); live.height = Math.round(H * dpr);
    lx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBase(); seedNuclei();
    neutrons = []; frags = []; flashes = [];
    if (still.matches) {
      // No motion: show one moment of a reaction in progress and leave it there.
      for (let i = 0; i < 4; i++) fromEdge();
      for (let i = 0; i < 150; i++) step(1 / 30);
      render();
    } else {
      for (let i = 0; i < 2; i++) fromEdge();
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
    const r = b.getBoundingClientRect(), x = r.right, y = r.top + r.height / 2;
    // Four neutrons fly off to the right, into the chamber, the way the first one does.
    for (let i = 0; i < 4; i++) neutron(x, y, -0.6 + (i / 3) * 1.2 + (R() - 0.5) * 0.2, 130 + R() * 60);
    play();
  });
};
