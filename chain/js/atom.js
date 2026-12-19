/* Experiments inside the atom: Curie, Rutherford, de Broglie, Meitner. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;

  // Tracks that fade like vapour: a film that loses a little each frame.
  const fade = (film, w, h, amount) => {
    const c = film.ctx;
    c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = amount; c.fillRect(0, 0, w, h); c.restore();
  };

  /* ---------- Curie: 400 atoms and a half-life ---------- */
  CR.exp.curie = (fig) => {
    const INK = CR.inkOf(fig);
    const cv = fig.querySelector('canvas'), out = fig.querySelector('.readout'), bStart = fig.querySelector('[data-act="start"]');
    const T = 4, LAM = Math.LN2 / T, END = 7 * T;
    let atoms = [], t = -1, hist = [], said = 0, film = null;
    const v = CR.view(cv, () => { place(); film = CR.film(v); draw(); });
    function place() {
      const r = CR.rng(11), S = Math.min(v.h * 0.84, v.w * 0.44), ox = v.w * 0.04, oy = (v.h - S) / 2, step = S / 20;
      const old = atoms;
      atoms = [];
      for (let i = 0; i < 400; i++) {
        atoms.push({ x: ox + ((i % 20) + 0.5) * step + (r() - 0.5) * step * 0.5, y: oy + (Math.floor(i / 20) + 0.5) * step + (r() - 0.5) * step * 0.5, alive: old[i] ? old[i].alive : true });
      }
    }
    const alive = () => atoms.reduce((s, a) => s + (a.alive ? 1 : 0), 0);
    function draw() {
      const c = v.ctx, w = v.w, h = v.h;
      c.clearRect(0, 0, w, h);
      c.fillStyle = INK; c.strokeStyle = INK;
      if (film) c.drawImage(film.canvas, 0, 0, w, h);
      atoms.forEach((a) => CR.drop(c, a.x, a.y, a.alive ? 2 : 1.2, a.alive ? 0.9 : 0.22));
      // the graph
      const gx0 = w * 0.56, gx1 = w * 0.95, gy0 = h * 0.1, gy1 = h * 0.82, X = (s) => gx0 + (s / END) * (gx1 - gx0), Y = (n) => gy1 - (n / 400) * (gy1 - gy0);
      c.globalAlpha = 0.5; c.lineWidth = 1;
      c.beginPath(); c.moveTo(gx0, gy0); c.lineTo(gx0, gy1); c.lineTo(gx1, gy1); c.stroke();
      c.font = CR.mono(11); c.textAlign = 'right'; c.textBaseline = 'middle';
      for (const n of [400, 200, 100]) { c.globalAlpha = 0.25; c.fillRect(gx0, Math.round(Y(n)), gx1 - gx0, 1); c.globalAlpha = 0.6; c.fillText(String(n), gx0 - 6, Y(n)); }
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      for (let k = 1; k <= 6; k++) { c.globalAlpha = 0.45; c.fillRect(Math.round(X(k * T)), gy1, 1, 5); c.globalAlpha = 0.6; c.fillText(`${k * T}`, X(k * T), gy1 + 18); }
      c.textAlign = 'right'; c.fillText('seconds', gx1, gy1 + 34);
      c.globalAlpha = 0.35; c.setLineDash([3, 4]); c.beginPath();
      for (let s = 0; s <= END; s += 0.25) { const y = Y(400 * Math.pow(0.5, s / T)); if (s) c.lineTo(X(s), y); else c.moveTo(X(s), y); }
      c.stroke(); c.setLineDash([]);
      if (hist.length) {
        c.globalAlpha = 1; c.lineWidth = 1.6; c.beginPath();
        hist.forEach(([s, n], i) => { if (i) c.lineTo(X(s), Y(n)); else c.moveTo(X(s), Y(n)); });
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    const decayOne = (a) => {
      a.alive = false;
      const r = Math.random, ang = r() * TAU, len = 10 + r() * 14;
      film.ctx.fillStyle = INK;
      CR.track(film.ctx, a.x, a.y, a.x + Math.cos(ang) * len, a.y + Math.sin(ang) * len, r, { gap: 1.1, size: 1.35, alpha: 0.9 });
    };
    const report = () => {
      const k = Math.floor(t / T + 1e-9);
      if (k > said && k <= 4) { said = k; out.textContent = `After ${k} half-li${k === 1 ? 'fe' : 'ves'} (${k * T} s): ${alive()} atoms left.`; }
    };
    const anim = CR.anim(cv, (dt) => {
      if (t < 0) return false;
      t += dt;
      const p = 1 - Math.exp(-LAM * dt);
      atoms.forEach((a) => { if (a.alive && Math.random() < p) decayOne(a); });
      hist.push([t, alive()]);
      report();
      fade(film, v.w, v.h, dt * 0.9);
      draw();
      if (t >= END || alive() === 0) {
        out.textContent = `After ${Math.round(t)} s, ${alive()} of 400 are left. Radium-226 does the same, with a half-life of 1,600 years.`;
        t = -1; return false;
      }
    });
    bStart.addEventListener('click', () => {
      atoms.forEach((a) => { a.alive = true; });
      hist = [[0, 400]]; said = 0; film = CR.film(v);
      if (CR.reduced) {
        let s = 0;
        while (s < END) { s += 0.1; const p = 1 - Math.exp(-LAM * 0.1); atoms.forEach((a) => { if (a.alive && Math.random() < p) a.alive = false; }); hist.push([s, alive()]); }
        draw();
        const at = (k) => hist.find(([x]) => x >= k * T - 1e-6)[1];
        out.textContent = `After 1 half-life: ${at(1)} left. After 2: ${at(2)}. After 3: ${at(3)}. Radium-226’s half-life is 1,600 years.`;
        return;
      }
      t = 0; out.textContent = 'Clock running.';
      anim.start();
    });
  };

  /* ---------- Rutherford: alpha particles at a gold foil ---------- */
  CR.exp.rutherford = (fig) => {
    const INK = CR.inkOf(fig);
    const cv = fig.querySelector('canvas'), out = fig.querySelector('.readout');
    const mBtns = [...fig.querySelectorAll('[data-model]')], bRun = fig.querySelector('[data-act="run"]');
    let model = 'nucleus', run = false, ps = [], spawn = 0, fired = 0, turned = 0, back = 0, film = null, tick = 0;
    const v = CR.view(cv, () => { film = CR.film(v); draw(); });
    const geo = () => { const w = v.w, h = v.h, s = h * 0.075; return { w, h, fx: w * 0.5, s, y0: h * 0.06, n: Math.floor((h * 0.88) / s), sx: w * 0.04 }; };
    function draw() {
      const c = v.ctx, G = geo();
      c.clearRect(0, 0, G.w, G.h);
      c.fillStyle = INK; c.strokeStyle = INK;
      if (film) c.drawImage(film.canvas, 0, 0, G.w, G.h);
      // the foil: a column of gold atoms
      for (let i = 0; i < G.n; i++) {
        const y = G.y0 + (i + 0.5) * G.s;
        c.globalAlpha = model === 'pudding' ? 0.16 : 0.12; c.lineWidth = 1;
        c.beginPath(); c.arc(G.fx, y, G.s / 2, 0, TAU);
        if (model === 'pudding') c.fill(); else c.stroke();
        if (model === 'nucleus') CR.drop(c, G.fx, y, 1.6, 1);
        else { const r = CR.rng(i + 5); for (let k = 0; k < 4; k++) CR.drop(c, G.fx + (r() - 0.5) * G.s * 0.6, y + (r() - 0.5) * G.s * 0.6, 1, 0.6); }
      }
      // the source
      c.globalAlpha = 0.85; c.fillRect(G.sx, G.h * 0.42, 18, G.h * 0.16);
      c.globalAlpha = 0.6; c.font = CR.mono(11); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.fillText('alpha source', G.sx, G.h * 0.94);
      c.textAlign = 'center'; c.fillText('gold foil', G.fx, G.h - 8);
      c.textAlign = 'right'; c.globalAlpha = 0.85;
      c.fillText(`fired ${fired}   turned >10° ${turned}   bounced back ${back}`, G.w - 10, 16);
      c.globalAlpha = 1;
    }
    const say = () => { out.textContent = `Fired: ${fired}. Turned more than 10°: ${turned}. Bounced back: ${back}.`; };
    const anim = CR.anim(cv, (dt) => {
      const G = geo(), sp = Math.max(260, G.w * 0.6);
      if (run) {
        spawn += dt * 12;
        while (spawn >= 1) {
          spawn -= 1; fired++;
          ps.push({ x: G.sx + 18, y: G.h * 0.3 + Math.random() * G.h * 0.4, vx: sp, vy: 0, crossed: false, seed: Math.random() * 1e9 });
        }
      }
      fade(film, G.w, G.h, dt * 2.2);
      film.ctx.fillStyle = INK;
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i], x0 = p.x, y0 = p.y;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (!p.crossed && p.x >= G.fx) {
          p.crossed = true;
          let th;
          if (model === 'nucleus') {
            const k = CR.clamp(Math.round((p.y - G.y0) / G.s - 0.5), 0, G.n - 1), b = p.y - (G.y0 + (k + 0.5) * G.s);
            th = Math.sign(b || 1) * 2 * Math.atan((G.s / 150) / (2 * Math.max(1e-6, Math.abs(b))));
          } else th = CR.gauss(Math.random) * 0.012;
          const a = Math.atan2(p.vy, p.vx) + th;
          p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; p.x = G.fx;
          if (Math.abs(th) > (10 * Math.PI) / 180) turned++;
          if (Math.abs(th) > Math.PI / 2) back++;
        }
        CR.track(film.ctx, x0, y0, p.x, p.y, CR.rng(p.seed + p.x), { gap: 1.5, size: 1.1, alpha: 0.8 });
        if (p.x < -10 || p.x > G.w + 10 || p.y < -10 || p.y > G.h + 10) ps.splice(i, 1);
      }
      film.ctx.globalAlpha = 1;
      draw();
      tick += dt; if (tick > 1) { tick = 0; say(); }
      if (!run && !ps.length) { say(); return false; }
    });
    mBtns.forEach((b) => b.addEventListener('click', () => {
      model = b.dataset.model; mBtns.forEach((x) => CR.press(x, x === b));
      fired = turned = back = 0; ps = []; film = CR.film(v); draw(); say();
    }));
    bRun.addEventListener('click', () => { run = !run; CR.press(bRun, run); bRun.textContent = run ? 'Stop' : 'Fire alpha particles'; if (run) anim.start(); });
  };

  /* ---------- de Broglie: electrons through two slits, one at a time ---------- */
  CR.exp.debroglie = (fig) => {
    const INK = CR.inkOf(fig);
    const cv = fig.querySelector('canvas'), out = fig.querySelector('.readout');
    const bOne = fig.querySelector('[data-act="one"]'), bStream = fig.querySelector('[data-act="stream"]'), bWatch = fig.querySelector('[data-act="watch"]');
    const BINS = 64;
    let watch = false, stream = false, count = 0, top = 1, bins = new Float32Array(BINS), film = null, pend = [], acc = 0, flashT = 0, last = 0;
    const v = CR.view(cv, () => { film = CR.film(v); count = 0; top = 1; bins.fill(0); draw(); });
    const geo = () => { const w = v.w, h = v.h; return { w, h, gx: w * 0.05, wx: w * 0.34, sy: h * 0.075, sh: h * 0.035, x0: w * 0.72, x1: w * 0.79, hx: w * 0.815, hw: w * 0.16, top: h * 0.1, bot: h * 0.9 }; };
    const I = (u) => {
      if (watch) return 0.5 * (Math.exp(-(((u - 0.07) / 0.3) ** 2)) + Math.exp(-(((u + 0.07) / 0.3) ** 2)));
      const e = Math.PI * u * 1.25, env = e === 0 ? 1 : (Math.sin(e) / e) ** 2;
      return env * Math.cos(Math.PI * u * 5.5) ** 2;
    };
    const sample = () => { for (;;) { const u = Math.random() * 2 - 1; if (Math.random() < I(u)) return u; } };
    function draw() {
      const c = v.ctx, G = geo(), mid = (G.top + G.bot) / 2, half = (G.bot - G.top) / 2;
      c.clearRect(0, 0, G.w, G.h);
      c.fillStyle = INK;
      // gun and wall with two slits
      c.globalAlpha = 0.9; c.fillRect(G.gx, mid - 14, 34, 28); c.fillRect(G.gx + 34, mid - 5, 10, 10);
      if (flashT > 0) { c.globalAlpha = 0.25 * flashT; c.beginPath(); c.arc(G.gx + 50, mid, 14 * flashT, 0, TAU); c.fill(); CR.drop(c, G.gx + 50, mid, 5 * flashT, flashT); }
      // the beam spreading from the gun to the slits
      c.globalAlpha = 0.07; c.beginPath(); c.moveTo(G.gx + 44, mid - 3); c.lineTo(G.wx, mid - G.sy * 2.2); c.lineTo(G.wx, mid + G.sy * 2.2); c.lineTo(G.gx + 44, mid + 3); c.fill();
      c.globalAlpha = 0.85;
      const s1 = mid - G.sy, s2 = mid + G.sy;
      c.fillRect(G.wx, G.top, 6, s1 - G.sh / 2 - G.top);
      c.fillRect(G.wx, s1 + G.sh / 2, 6, s2 - s1 - G.sh);
      c.fillRect(G.wx, s2 + G.sh / 2, 6, G.bot - s2 - G.sh / 2);
      c.globalAlpha = 0.6; c.font = CR.mono(11); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      c.textAlign = 'left'; c.fillText('electron gun', G.gx, mid + 36); c.textAlign = 'center';
      c.fillText('two slits', G.wx + 3, G.bot + 18 < G.h - 4 ? G.bot + 18 : G.h - 4);
      c.fillText('screen', (G.x0 + G.x1) / 2, G.bot + 18 < G.h - 4 ? G.bot + 18 : G.h - 4);
      if (watch) { c.globalAlpha = 0.85; c.font = CR.mono(11); c.textAlign = 'center'; c.fillText('watching', G.wx + 3, G.top - 8 > 12 ? G.top - 8 : 12); CR.drop(c, G.wx + 20, s1, 3.4, 0.95); CR.drop(c, G.wx + 20, s2, 3.4, 0.95); }
      // screen and the dots on it
      c.globalAlpha = 0.07; c.fillRect(G.x0, G.top, G.x1 - G.x0, G.bot - G.top);
      c.globalAlpha = 1; if (film) c.drawImage(film.canvas, 0, 0, G.w, G.h);
      // histogram
      let mx = 1; for (let i = 0; i < BINS; i++) mx = Math.max(mx, bins[i]);
      if (top < mx) top = mx;
      c.globalAlpha = 0.75;
      for (let i = 0; i < BINS; i++) { const y = G.top + (i / BINS) * (G.bot - G.top); c.fillRect(G.hx, y, Math.min(1, bins[i] / top) * G.hw, Math.max(1, (G.bot - G.top) / BINS - 1)); }
      c.globalAlpha = 0.7; c.font = CR.mono(11); c.textAlign = 'right'; c.fillText(`${count} electrons`, G.w - 10, G.top - 8 > 12 ? G.top - 8 : 12);
      c.globalAlpha = 1;
      void half;
    }
    function land() {
      const G = geo(), u = sample(), y = (G.top + G.bot) / 2 + u * ((G.bot - G.top) / 2);
      film.ctx.fillStyle = INK;
      CR.drop(film.ctx, G.x0 + Math.random() * (G.x1 - G.x0), y, 1.3, 0.85);
      film.ctx.globalAlpha = 1;
      bins[CR.clamp(Math.floor(((u + 1) / 2) * BINS), 0, BINS - 1)]++;
      count++;
      if (count === 1) out.textContent = stream ? 'A stream, but still one electron at a time. Watch the dots add up.' : 'One electron, one dot. Where it lands looks random.';
      else if (count >= 400 && last < 400) out.textContent = watch ? 'With the slits watched, the stripes never appear: just a smear where the two slits’ electrons pile up.' : 'Stripes, built from single dots: each electron went through both slits as a wave and landed as a particle.';
      last = count;
    }
    const anim = CR.anim(cv, (dt) => {
      flashT = Math.max(0, flashT - dt * 5);
      { let mx = 1; for (let i = 0; i < BINS; i++) mx = Math.max(mx, bins[i]); top = Math.max(mx, CR.follow(top, mx * 1.15, dt, 3)); }
      if (stream) { acc += dt * 60; while (acc >= 1) { acc -= 1; land(); } flashT = 0.6; }
      for (let i = pend.length - 1; i >= 0; i--) if ((pend[i] -= dt) <= 0) { pend.splice(i, 1); land(); }
      draw();
      if (!stream && !pend.length && flashT <= 0) return false;
    });
    bOne.addEventListener('click', () => { flashT = 1; if (CR.reduced) land(); else pend.push(0.25); anim.start(); draw(); });
    bStream.addEventListener('click', () => {
      stream = !stream; CR.press(bStream, stream);
      if (stream && CR.reduced) { for (let i = 0; i < 600; i++) land(); stream = false; CR.press(bStream, false); draw(); return; }
      if (stream) anim.start();
      else out.textContent = `Electrons on the screen: ${count}.`;
    });
    bWatch.addEventListener('click', () => {
      watch = !watch; CR.press(bWatch, watch);
      film = CR.film(v); bins.fill(0); count = 0; last = 0; top = 1; draw();
      out.textContent = watch ? 'Now a detector at each slit tells you which one every electron uses. Fire again.' : 'Detectors off. Fire again.';
    });
  };

  /* ---------- Meitner: a chain reaction with control rods ---------- */
  CR.exp.meitner = (fig) => {
    const INK = CR.inkOf(fig);
    const cv = fig.querySelector('canvas'), out = fig.querySelector('.readout');
    const bFire = fig.querySelector('[data-act="fire"]'), bReset = fig.querySelector('[data-act="reset"]');
    const sl = fig.querySelector('[data-in="rods"]'), o = fig.querySelector('output');
    let nuc = [], ns = [], depth = 0, depthGoal = 0, splits = 0, soaked = 0, lost = 0, film = null, live = false;
    const v = CR.view(cv, () => { seedNuclei(); film = CR.film(v); draw(); });
    const RODS = 5;
    function seedNuclei() {
      const r = CR.rng(23), w = v.w, h = v.h, cols = 16, rows = 8;
      nuc = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        nuc.push({ x: w * 0.05 + ((i + 0.5) / cols) * w * 0.9 + (r() - 0.5) * (w * 0.9 / cols) * 0.6, y: h * 0.12 + ((j + 0.5) / rows) * h * 0.8 + (r() - 0.5) * (h * 0.8 / rows) * 0.6, alive: true });
      }
    }
    const rodRects = () => {
      const w = v.w, h = v.h, rw = Math.max(8, w * 0.016), d = depth * h;
      const a = [];
      for (let i = 0; i < RODS; i++) a.push({ x: w * 0.05 + ((i + 0.5) / RODS) * w * 0.9 - rw / 2, y: 0, w: rw, h: d });
      return a;
    };
    function draw() {
      const c = v.ctx, w = v.w, h = v.h;
      c.clearRect(0, 0, w, h);
      c.fillStyle = INK; c.strokeStyle = INK;
      if (film) c.drawImage(film.canvas, 0, 0, w, h);
      nuc.forEach((n) => CR.drop(c, n.x, n.y, n.alive ? 2.7 : 1.2, n.alive ? 0.85 : 0.18));
      rodRects().forEach((r) => { if (r.h < 1) return; c.globalAlpha = 1; c.fillStyle = CR.col.ground; c.fillRect(r.x, r.y, r.w, r.h); c.fillStyle = INK; c.globalAlpha = 0.7; c.strokeRect(r.x + 0.5, r.y - 1, r.w - 1, r.h + 0.5); });
      c.globalAlpha = 0.95; c.lineWidth = 1.2;
      ns.forEach((n) => { c.globalAlpha = 0.14; c.beginPath(); c.arc(n.x, n.y, 6, 0, TAU); c.fill(); c.globalAlpha = 0.95; c.beginPath(); c.arc(n.x, n.y, 2.4, 0, TAU); c.stroke(); });
      c.globalAlpha = 0.8; c.font = CR.mono(11); c.textAlign = 'right'; c.textBaseline = 'alphabetic';
      c.fillText(`splits ${splits}   soaked up ${soaked}   escaped ${lost}`, w - 10, h - 8);
      c.globalAlpha = 1;
    }
    const anim = CR.anim(cv, (dt) => {
      depth = CR.follow(depth, depthGoal, dt, 6);
      const w = v.w, h = v.h, hit = Math.max(4.5, w * 0.0075), rr = rodRects();
      fade(film, w, h, dt * 0.8);
      film.ctx.fillStyle = INK;
      const born = [];
      for (let k = ns.length - 1; k >= 0; k--) {
        const n = ns[k];
        n.x += n.vx * dt; n.y += n.vy * dt; n.age += dt;
        if (n.x < 0 || n.y < 0 || n.x > w || n.y > h || n.age > 8) { ns.splice(k, 1); lost++; continue; }
        if (rr.some((r) => n.x > r.x && n.x < r.x + r.w && n.y < r.h)) { ns.splice(k, 1); soaked++; continue; }
        const target = nuc.find((q) => q.alive && Math.abs(q.x - n.x) < hit && Math.abs(q.y - n.y) < hit && Math.hypot(q.x - n.x, q.y - n.y) < hit);
        if (target) {
          ns.splice(k, 1); target.alive = false; splits++;
          const a = Math.random() * TAU, L1 = 9 + Math.random() * 8, L2 = 9 + Math.random() * 8;
          CR.track(film.ctx, target.x, target.y, target.x + Math.cos(a) * L1, target.y + Math.sin(a) * L1, Math.random, { gap: 1, size: 1.5, alpha: 0.9 });
          CR.track(film.ctx, target.x, target.y, target.x - Math.cos(a) * L2, target.y - Math.sin(a) * L2, Math.random, { gap: 1, size: 1.5, alpha: 0.9 });
          const kids = Math.random() < 0.5 ? 2 : 3, sp = Math.max(110, w * 0.2);
          for (let j = 0; j < kids; j++) { const b = Math.random() * TAU; born.push({ x: target.x + Math.cos(b) * (hit + 1), y: target.y + Math.sin(b) * (hit + 1), vx: Math.cos(b) * sp, vy: Math.sin(b) * sp, age: 0 }); }
        }
      }
      ns.push(...born);
      film.ctx.globalAlpha = 1;
      draw();
      if (!ns.length && live) {
        live = false;
        const left = nuc.filter((q) => q.alive).length;
        out.textContent = left === 0 ? `Every nucleus split: ${splits} in all.`
          : splits <= 1 ? `It fizzled after ${splits} split${splits === 1 ? '' : 's'}. ${soaked} neutrons soaked up by the rods, ${lost} escaped.`
          : `The reaction died out after ${splits} splits. ${soaked} neutrons soaked up by the rods, ${lost} escaped.`;
      }
      if (!ns.length && !live && depth === depthGoal) return false;
    });
    bFire.addEventListener('click', () => {
      const sp = Math.max(110, v.w * 0.2), a = (Math.random() - 0.5) * 0.4;
      ns.push({ x: 2, y: v.h * (0.3 + Math.random() * 0.4), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0 });
      if (!live) { splits = 0; soaked = 0; lost = 0; }
      live = true; out.textContent = 'Neutron away…';
      anim.start();
    });
    bReset.addEventListener('click', () => { nuc.forEach((q) => { q.alive = true; }); ns = []; splits = soaked = lost = 0; film = CR.film(v); live = false; draw(); out.textContent = 'Fresh uranium. Fire one neutron.'; });
    sl.addEventListener('input', () => {
      depthGoal = +sl.value / 100;
      o.textContent = depthGoal === 0 ? 'out' : depthGoal === 1 ? 'all the way in' : `${Math.round(depthGoal * 100)}% in`;
      if (CR.reduced) { depth = depthGoal; draw(); } else anim.start();
    });
  };
})();
