/* Experiments about motion and gravity: Galileo, Newton, Einstein, LIGO. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;

  /* ---------- Galileo: a strobe photograph of two falling balls ---------- */
  CR.exp.galileo = (fig) => {
    const INK = CR.inkOf(fig);
    const cv = fig.querySelector('canvas'), out = fig.querySelector('.readout');
    const bDrop = fig.querySelector('[data-act="drop"]'), bAir = fig.querySelector('[data-act="air"]');
    const g = 9.81, H = 20, FLASH = 0.2, SLOW = 0.5, R = 0.02;
    const kinds = [{ name: 'Lead', rho: 11340 }, { name: 'Cork', rho: 240 }];
    kinds.forEach((b) => { const m = (b.rho * 4 * Math.PI * R ** 3) / 3; b.k = (0.5 * 1.2 * 0.47 * Math.PI * R * R) / m; });
    let air = true, t = 0, balls, shots, nextFlash, live = false;
    const reset = () => { balls = kinds.map((k) => ({ ...k, y: 0, vel: 0, land: null })); shots = []; t = 0; nextFlash = 0; };
    reset();

    const tick = (sim) => {
      const h = 1 / 800;
      while (sim > 0) {
        const s = Math.min(h, sim, Math.max(1e-6, nextFlash - t) || h); sim -= s;
        if (t === 0 && !shots.length) { shots.push(balls.map(() => 0)); nextFlash = FLASH; }
        const before = balls.map((b) => b.y);
        for (const b of balls) {
          if (b.land != null) continue;
          const a = g - (air ? b.k * b.vel * b.vel : 0);
          b.y += b.vel * s + 0.5 * a * s * s;
          b.vel += a * s;
          if (b.y >= H) { b.y = H; b.land = t + s; }
        }
        if (t + s >= nextFlash - 1e-12) { // the flash fires between steps: catch the balls exactly then
          const f = (nextFlash - t) / s;
          shots.push(balls.map((b, i) => Math.min(H, before[i] + (b.y - before[i]) * f)));
          nextFlash += FLASH;
        }
        t += s;
      }
    };
    const ratios = () => {
      const lead = shots.map((s) => s[0]).filter((y, i, a) => i === 0 || a[i - 1] < H);
      const d = [];
      for (let i = 1; i < lead.length; i++) if (lead[i] < H) d.push(lead[i] - lead[i - 1]);
      return d.map((x) => x / d[0]);
    };
    const show = (x) => (Math.abs(x - Math.round(x)) < 0.05 ? String(Math.round(x)) : x.toFixed(1));

    const v = CR.view(cv, draw);
    function draw() {
      const c = v.ctx, w = v.w, h = v.h, top = 40, bot = 30, s = (h - top - bot) / H;
      const xs = [w * 0.42, w * 0.68], rad = Math.max(7, Math.min(15, s * 0.62));
      c.clearRect(0, 0, w, h);
      c.fillStyle = INK; c.strokeStyle = INK;
      // ruler
      c.font = CR.mono(11); c.textAlign = 'right'; c.textBaseline = 'middle';
      for (let m = 0; m <= H; m++) {
        const y = top + m * s;
        c.globalAlpha = m % 5 ? 0.25 : 0.55; c.fillRect(56, Math.round(y), m % 5 ? 6 : 12, 1);
        if (m % 5 === 0) { c.globalAlpha = 0.6; c.fillText(m === 0 ? '0 m' : m === H ? `${H} m` : String(m), 50, y); }
      }
      c.globalAlpha = 0.5; c.fillRect(56, top + H * s + rad, w - 80, 1);
      c.textAlign = 'center'; c.globalAlpha = 0.75;
      kinds.forEach((k, i) => c.fillText(k.name, xs[i], 16));
      // strobe exposures
      shots.forEach((sh, j) => sh.forEach((y, i) => {
        if (j > 0 && shots[j - 1][i] >= H) return;
        CR.drop(c, xs[i], top + y * s, rad, 0.28);
      }));
      // odd numbers beside the lead ball, where there is room
      const r = ratios(); c.textAlign = 'right'; c.globalAlpha = 0.85;
      let lastY = -99;
      for (let i = 0; i < r.length; i++) {
        const y0 = shots[i][0], y1 = shots[i + 1][0], gy = top + ((y0 + y1) / 2) * s;
        if ((y1 - y0) * s < 12 && i > 0) continue;
        if (gy - lastY < 17) continue;
        c.fillText(show(r[i]), xs[0] - rad - 8, gy); lastY = gy;
      }
      balls.forEach((b, i) => CR.drop(c, xs[i], top + b.y * s, rad, 1));
      c.globalAlpha = 1;
    }

    const finish = () => {
      live = false;
      const [L, C] = balls, seq = ratios().slice(0, 8).map(show).join(', ');
      out.textContent = air
        ? `Lead landed after ${L.land.toFixed(2)} s, cork after ${C.land.toFixed(2)} s, held back by the air. Lead's fall in each flash, compared with the first: ${seq}.`
        : `Both landed after ${L.land.toFixed(2)} s, side by side. In each flash they fell ${seq} times as far as in the first: the odd numbers.`;
    };
    const anim = CR.anim(cv, (dt) => {
      tick(dt * SLOW);
      draw();
      if (balls.every((b) => b.land != null)) { finish(); return false; }
    });
    bDrop.addEventListener('click', () => {
      reset();
      if (CR.reduced) { tick(4); draw(); finish(); return; }
      live = true; out.textContent = air ? 'Falling through air…' : 'Falling with no air…';
      anim.start();
    });
    bAir.addEventListener('click', () => {
      air = !air; CR.press(bAir, air);
      anim.stop(); reset(); draw();
      out.textContent = air ? 'Air on. Drop them.' : 'Air off, as on the Moon. Drop them.';
    });
  };

  /* ---------- Newton: the cannon on the mountain ---------- */
  CR.exp.newton = (fig) => {
    const INK = CR.inkOf(fig);
    const cv = fig.querySelector('canvas'), out = fig.querySelector('.readout');
    const speed = fig.querySelector('[data-in="speed"]'), o = fig.querySelector('output'), bFire = fig.querySelector('[data-act="fire"]');
    const GM = 398600.4, R = 6371, r0 = R + 300;
    let shots = [], cur = null, seed = 1;
    const v = CR.view(cv, draw);
    const geo = () => { const w = v.w, h = v.h, k = (Math.min(w, h) * 0.24) / R; return { cx: w / 2, cy: h * 0.56, k }; };

    function draw() {
      const c = v.ctx, w = v.w, h = v.h, { cx, cy, k } = geo();
      c.clearRect(0, 0, w, h);
      c.fillStyle = INK; c.strokeStyle = INK;
      c.globalAlpha = 0.07; c.beginPath(); c.arc(cx, cy, R * k, 0, TAU); c.fill();
      c.globalAlpha = 0.55; c.lineWidth = 1; c.stroke();
      // the mountain, to scale
      const mh = 300 * k;
      c.globalAlpha = 0.9; c.beginPath(); c.moveTo(cx - mh * 2.2, cy - R * k + 0.5); c.lineTo(cx, cy - R * k - mh); c.lineTo(cx + mh * 2.2, cy - R * k + 0.5); c.closePath(); c.fill();
      shots.forEach((sh, i) => {
        const fade = sh === cur ? 1 : 0.35 + 0.15 * (i / Math.max(1, shots.length - 1));
        const r = CR.rng(sh.seed);
        c.fillStyle = INK;
        const pts = sh === cur && !sh.end ? sh.pts.concat([[sh.x, sh.y]]) : sh.pts;
        for (let j = 1; j < pts.length; j++) {
          const a = pts[j - 1], b = pts[j];
          CR.track(c, cx + a[0] * k, cy - a[1] * k, cx + b[0] * k, cy - b[1] * k, r, { gap: 1.5, size: 1.15, alpha: 0.9 * fade, skip: 0.06 });
        }
        if (sh === cur) {
          const bx = cx + sh.x * k, by = cy - sh.y * k;
          c.globalAlpha = 0.18; c.beginPath(); c.arc(bx, by, 7, 0, TAU); c.fill();
          CR.drop(c, bx, by, 3.2, 1);
        }
      });
      c.globalAlpha = 1;
    }

    const describe = (sh) => {
      const vv = sh.v.toFixed(1);
      if (sh.end === 'land') return `At ${vv} km/s it lands ${CR.fmt(Math.round(sh.theta * R / 10) * 10)} km away.`;
      if (sh.end === 'escape') return `At ${vv} km/s it never comes back. Escape speed from this height is 10.9 km/s.`;
      if (sh.end === 'far') {
        const days = sh.period / 86400;
        return `At ${vv} km/s it climbs to ${CR.fmt(Math.round(sh.apo / 1000) * 1000)} km from the Earth's centre${sh.apo > 190000 ? ', more than halfway to the Moon,' : ''} and takes ${days < 2 ? (sh.period / 3600).toFixed(0) + ' hours' : days.toFixed(1) + ' days'} to come round again.`;
      }
      const high = sh.maxR - R, hours = sh.period / 3600;
      const when = hours < 2 ? `${Math.round(sh.period / 60)} minutes` : `${hours.toFixed(1)} hours`;
      if (high < 450) return `At ${vv} km/s it falls all the way round the Earth and comes back to the mountain. That is an orbit; it takes ${when}.`;
      return `At ${vv} km/s it swings out to ${CR.fmt(Math.round(high / 100) * 100)} km above the ground and falls back round: an orbit of ${when}.`;
    };

    function step(sh, simT) {
      const viewR = (Math.min(v.w, v.h) * 0.62) / geo().k;
      while (simT > 0 && !sh.end) {
        const dt = Math.min(4, simT); simT -= dt;
        const r = Math.hypot(sh.x, sh.y), a = -GM / (r * r * r);
        sh.vx += a * sh.x * dt * 0.5; sh.vy += a * sh.y * dt * 0.5;
        sh.x += sh.vx * dt; sh.y += sh.vy * dt;
        const r2 = Math.hypot(sh.x, sh.y), a2 = -GM / (r2 * r2 * r2);
        sh.vx += a2 * sh.x * dt * 0.5; sh.vy += a2 * sh.y * dt * 0.5;
        sh.t += dt;
        let ang = Math.atan2(sh.x, sh.y); // clockwise from the top
        let dA = ang - sh.prevAng; if (dA < -Math.PI) dA += TAU; if (dA > Math.PI) dA -= TAU;
        sh.theta += dA; sh.prevAng = ang;
        sh.maxR = Math.max(sh.maxR, r2);
        if (sh.t - sh.lastPt >= 8) { sh.pts.push([sh.x, sh.y]); sh.lastPt = sh.t; }
        if (r2 < R) { sh.end = 'land'; }
        else if (sh.theta >= TAU) { sh.end = 'orbit'; sh.period = sh.t; }
        else if (r2 > viewR && sh.vx * sh.x + sh.vy * sh.y > 0) {
          const E = sh.v * sh.v / 2 - GM / r0;
          if (E >= 0) sh.end = 'escape';
          else if (r2 > 12 * R) { const a = -GM / (2 * E); sh.end = 'far'; sh.apo = 2 * a - r0; sh.period = TAU * Math.sqrt(a * a * a / GM); }
        }
        if (sh.end) sh.pts.push([sh.x, sh.y]);
      }
      return Math.hypot(sh.x, sh.y) > viewR;
    }

    const anim = CR.anim(cv, (dt) => {
      if (!cur) return false;
      const far = Math.hypot(cur.x, cur.y) > (Math.min(v.w, v.h) * 0.55) / geo().k;
      cur.warp = CR.follow(cur.warp, far ? 6000 : 900, dt, 2.5);
      step(cur, dt * cur.warp);
      draw();
      if (cur.end) { out.textContent = describe(cur); cur = null; draw(); return false; }
    });

    const show = () => { o.textContent = `${(+speed.value).toFixed(1)} km/s`; };
    speed.addEventListener('input', show);
    bFire.addEventListener('click', () => {
      const vel = +speed.value;
      cur = { v: vel, x: 0, y: r0, vx: vel, vy: 0, t: 0, theta: 0, prevAng: 0, maxR: r0, pts: [[0, r0]], lastPt: 0, end: null, seed: seed++, warp: 900 };
      shots.push(cur); if (shots.length > 4) shots.shift();
      out.textContent = 'Fired…';
      if (CR.reduced) { while (!cur.end) step(cur, 60); out.textContent = describe(cur); cur = null; draw(); return; }
      anim.start();
    });
  };

  /* ---------- Einstein: two light clocks ---------- */
  CR.exp.einstein = (fig) => {
    const INK = CR.inkOf(fig);
    const cv = fig.querySelector('canvas'), out = fig.querySelector('.readout');
    const sl = fig.querySelector('[data-in="beta"]'), o = fig.querySelector('output');
    let goal = +sl.value, beta = goal, rest = { y: 0, dir: 1, ticks: 0 }, mov = { y: 0, dir: 1, ticks: 0, x: 0, trail: [], since: 1 }, seed = 3;
    const v = CR.view(cv, () => { mov.x = 0; mov.trail = []; draw(); });
    const geo = () => {
      const w = v.w, h = v.h, L = h * 0.56, base = h * 0.8, cpx = L / 0.9;
      return { w, h, L, base, cpx, xr: Math.max(70, w * 0.13), x0: w * 0.32, x1: w - 50 };
    };
    function stepClock(cl, rate, dt, L) {
      cl.y += cl.dir * rate * dt;
      if (cl.y >= L) { cl.y = 2 * L - cl.y; cl.dir = -1; }
      if (cl.y <= 0) { cl.y = -cl.y; cl.dir = 1; cl.ticks++; return true; }
      return false;
    }
    function step(dt) {
      beta = CR.follow(beta, goal, dt, 5);
      const G = geo(), vert = G.cpx * Math.sqrt(1 - beta * beta);
      stepClock(rest, G.cpx, dt, G.L);
      stepClock(mov, vert, dt, G.L);
      mov.x += beta * G.cpx * dt;
      mov.since += dt;
      if (G.x0 + mov.x > G.x1) { mov.x = 0; mov.trail = []; mov.since = 0; seed++; }
      mov.trail.push([mov.x, mov.y]);
      if (mov.trail.length > 600) mov.trail.shift();
    }
    function clock(c, x, y, G, label, ticks, a) {
      c.globalAlpha = 0.95 * a; c.fillRect(x - 30, G.base, 60, 3); c.fillRect(x - 30, G.base - G.L - 3, 60, 3);
      c.globalAlpha = 0.2 * a; c.fillRect(x - 30, G.base + 3, 60, 6); c.fillRect(x - 30, G.base - G.L - 9, 60, 6);
      c.globalAlpha = 0.65 * a; c.font = CR.mono(11); c.textAlign = 'center';
      c.fillText(label, x, G.base + 28);
      c.globalAlpha = a; c.font = CR.mono(13);
      c.fillText(`${ticks} tick${ticks === 1 ? '' : 's'}`, x, G.base - G.L - 18);
      c.globalAlpha = 0.12 * a; c.beginPath(); c.arc(x, G.base - y, 13, 0, TAU); c.fill();
      c.globalAlpha = 0.25 * a; c.beginPath(); c.arc(x, G.base - y, 7, 0, TAU); c.fill();
      CR.drop(c, x, G.base - y, 4.2, a);
    }
    function draw() {
      const c = v.ctx, G = geo();
      c.clearRect(0, 0, G.w, G.h);
      c.fillStyle = INK;
      c.globalAlpha = 0.18; c.fillRect(G.x0 - 36, G.base + 40, G.x1 - G.x0 + 72, 1);
      // the moving clock's light path, as a track
      const r = CR.rng(seed), fadeIn = Math.min(1, mov.since / 0.35), fadeOut = CR.clamp((G.x1 - G.x0 - mov.x) / 48, 0, 1), vis = fadeIn * fadeOut;
      for (let i = 1; i < mov.trail.length; i += 1) {
        const a = mov.trail[i - 1], b = mov.trail[i];
        CR.track(c, G.x0 + a[0], G.base - a[1], G.x0 + b[0], G.base - b[1], r, { gap: 1.6, size: 1.1, alpha: 0.85 * vis, skip: 0.12 });
      }
      clock(c, G.xr, rest.y, G, 'at rest', rest.ticks, 1);
      clock(c, G.x0 + mov.x, mov.y, G, 'moving', mov.ticks, vis);
      c.globalAlpha = 1;
    }
    const say = () => {
      const g = 1 / Math.sqrt(1 - goal * goal);
      o.textContent = `${goal.toFixed(2)} × light`;
      out.textContent = goal === 0
        ? 'Standing still, both clocks keep the same time.'
        : `The moving clock ticks once for every ${g.toFixed(2)} ticks of the clock at rest.`;
    };
    sl.addEventListener('input', () => {
      goal = +sl.value; say();
      rest.ticks = 0; mov.ticks = 0;
      if (CR.reduced) { beta = goal; rest = { y: 0, dir: 1, ticks: 0 }; mov = { y: 0, dir: 1, ticks: 0, x: 0, trail: [], since: 1 }; for (let i = 0; i < 240; i++) step(1 / 60); draw(); }
    });
    const anim = CR.anim(cv, (dt) => { step(dt); draw(); });
    if (CR.reduced) { for (let i = 0; i < 240; i++) step(1 / 60); draw(); } else anim.start();
    say();
  };

  /* ---------- LIGO: the last fifth of a second ---------- */
  CR.exp.ligo = (fig) => {
    const INK = CR.inkOf(fig);
    const cv = fig.querySelector('canvas'), out = fig.querySelector('.readout');
    const bPlay = fig.querySelector('[data-act="play"]'), bSound = fig.querySelector('[data-act="sound"]');
    const SR = 4000, DUR = 0.23, SLOW = 12, FMAX = 250;
    const F = (tau) => 0.318 * Math.pow(5 / (256 * tau), 0.375) * 248; // Hz, for a chirp mass of 30 Suns
    const n = Math.round(SR * DUR), hS = new Float32Array(n), fS = new Float32Array(n), ph = new Float32Array(n);
    let phase = 0, merged = -1;
    for (let i = 0; i < n; i++) {
      const t = i / SR, tau = 0.2 - t;
      let f, amp;
      if (merged < 0 && tau > 0 && F(tau) < FMAX) { f = F(tau); amp = Math.pow(f / FMAX, 2 / 3); }
      else { if (merged < 0) merged = t; f = FMAX; amp = Math.exp(-(t - merged) / 0.004); }
      phase += (TAU * f) / SR;
      hS[i] = amp * Math.cos(phase); fS[i] = f; ph[i] = phase;
    }
    let pos = 0, playing = false, sound = false, actx = null;
    const v = CR.view(cv, draw);
    function draw() {
      const c = v.ctx, w = v.w, h = v.h, i = Math.min(n - 1, Math.floor(pos * SR));
      c.clearRect(0, 0, w, h);
      c.fillStyle = INK; c.strokeStyle = INK;
      const plotTop = h * 0.66, plotH = h * 0.24, mid = plotTop + plotH / 2;
      // the two black holes
      const bx = w * 0.25, by = h * 0.33, f = fS[i];
      const after = merged >= 0 && pos >= merged;
      if (!after) {
        const sep = Math.min(h * 0.26, 44 * Math.pow(33 / f, 2 / 3) + 10), a = ph[i] / 2;
        [[36, -29 / 65], [29, 36 / 65]].forEach(([mass, arm]) => {
          const x = bx + Math.cos(a) * sep * arm, y = by + Math.sin(a) * sep * arm * 0.45, r = mass / 3.2;
          c.globalAlpha = 1; c.fillStyle = CR.col.panel; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
          c.fillStyle = INK; c.globalAlpha = 0.9; c.lineWidth = 1.3; c.stroke();
        });
      } else {
        const r = 62 / 3.2, ring = 1 + 0.08 * hS[i];
        c.globalAlpha = 0.9; c.lineWidth = 1.3; c.beginPath(); c.ellipse(bx, by, r * ring, r / ring, 0, 0, TAU); c.stroke();
      }
      c.globalAlpha = 0.6; c.font = CR.mono(11); c.textAlign = 'center';
      c.fillText(after ? '62 Suns' : '36 + 29 Suns', bx, by + h * 0.2);
      // the detector: two arms, one stretched while the other is squeezed
      const ox = w * 0.58, oy = h * 0.5, L = Math.min(w * 0.3, h * 0.36), s = 0.14 * hS[i];
      c.globalAlpha = 0.8; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + L * (1 + s), oy); c.moveTo(ox, oy); c.lineTo(ox, oy - L * (1 - s)); c.stroke();
      c.globalAlpha = 1; c.fillRect(ox + L * (1 + s) - 1, oy - 7, 3, 14); c.fillRect(ox - 7, oy - L * (1 - s) - 2, 14, 3);
      c.globalAlpha = 0.6; c.textAlign = 'left';
      c.fillText('4 km', ox + L * 0.5 - 12, oy + 18);
      c.fillText('4 km', ox + 8, oy - L * 0.5);
      // the strain trace
      c.globalAlpha = 0.2; c.fillRect(24, Math.round(mid), w - 48, 1);
      c.globalAlpha = 0.95; c.lineWidth = 1.3; c.beginPath();
      for (let j = 0; j <= i; j++) {
        const x = 24 + (j / (n - 1)) * (w - 48), y = mid - hS[j] * plotH * 0.48;
        if (j) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.stroke();
      c.globalAlpha = 0.6; c.textAlign = 'left'; c.fillText('stretch of space', 24, plotTop - 8);
      c.textAlign = 'right'; c.fillText(after ? 'merged' : `${Math.round(f)} Hz`, w - 24, plotTop - 8);
      c.globalAlpha = 1;
    }
    function playSound() {
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        const sr = actx.sampleRate, len = Math.round(DUR * SLOW * sr), buf = actx.createBuffer(1, len, sr), d = buf.getChannelData(0);
        let p = 0;
        for (let k = 0; k < len; k++) {
          const i = Math.min(n - 1, Math.floor((k / sr / SLOW) * SR));
          p += (TAU * fS[i] * 4) / sr;
          const env = Math.min(1, k / (sr * 0.05)) * Math.min(1, (len - k) / (sr * 0.05));
          const amp = merged >= 0 && i / SR >= merged ? Math.abs(hS[i]) : Math.pow(fS[i] / FMAX, 2 / 3);
          d[k] = 0.32 * env * amp * Math.sin(p);
        }
        const src = actx.createBufferSource(); src.buffer = buf; src.connect(actx.destination); src.start();
      } catch (err) { /* no sound available */ }
    }
    const anim = CR.anim(cv, (dt) => {
      pos += dt / SLOW; draw();
      if (pos >= DUR) { playing = false; pos = DUR; draw(); out.textContent = 'Both detectors caught this, 7 milliseconds apart, on 14 September 2015. The frequency rose from 35 to 250 Hz, then the new black hole rang down.'; return false; }
    });
    bPlay.addEventListener('click', () => {
      pos = 0; playing = true; out.textContent = 'Playing the last fifth of a second, 12 times slower.';
      if (sound) playSound();
      if (CR.reduced) { pos = DUR; draw(); out.textContent = 'The frequency rose from 35 to 250 Hz in a fifth of a second, then the new black hole rang down. Both detectors caught it, 7 milliseconds apart.'; return; }
      anim.start();
    });
    bSound.addEventListener('click', () => { sound = !sound; CR.press(bSound, sound); });
  };
})();
