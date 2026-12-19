/* Experiments about electricity and light: Faraday, Maxwell, Bohr, Raman. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;

  /* ---------- Faraday: a magnet, a coil and a galvanometer ---------- */
  CR.exp.faraday = (fig) => {
    const INK = CR.inkOf(fig);
    const cv = fig.querySelector('canvas'), out = fig.querySelector('.readout'), sl = fig.querySelector('[data-in="pos"]');
    sl.step = 1;
    let pos = +sl.value / 1000, goal = pos, touched = false, prevX = null, ang = 0, angV = 0, quiet = 0, said = '', drag = false, emfNow = 0;
    const v = CR.view(cv, () => { prevX = null; draw(); });
    const geo = () => {
      const w = v.w, h = v.h, ml = w * 0.17, mh = Math.max(16, h * 0.08);
      return { w, h, ml, mh, y: h * 0.34, xc: w * 0.64, cl: w * 0.2, cr: h * 0.15, x0: w * 0.06 + ml / 2, x1: w * 0.96 - ml / 2 };
    };
    const magX = (G) => G.x0 + pos * (G.x1 - G.x0);
    const flux = (G, x) => { const a = G.cl * 0.45, d = (x - G.xc) / a; return Math.pow(1 + d * d, -1.5); };

    function draw() {
      const c = v.ctx, G = geo();
      c.clearRect(0, 0, G.w, G.h);
      c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 1.2;
      // coil: back halves first, then the magnet, then the front halves
      const loops = 10, xs = [];
      for (let i = 0; i < loops; i++) xs.push(G.xc - G.cl / 2 + (i + 0.5) * (G.cl / loops));
      c.globalAlpha = 0.3;
      xs.forEach((x) => { c.beginPath(); c.ellipse(x, G.y, G.cr * 0.32, G.cr, 0, Math.PI / 2, Math.PI * 1.5); c.stroke(); });
      const mx = magX(G);
      c.globalAlpha = 1;
      c.fillRect(mx - G.ml / 2, G.y - G.mh / 2, G.ml / 2, G.mh);
      c.strokeRect(mx - G.ml / 2 + 0.5, G.y - G.mh / 2 + 0.5, G.ml - 1, G.mh - 1);
      c.font = CR.sans(Math.round(G.mh * 0.62), 700); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = CR.col.panel; c.fillText('N', mx - G.ml / 4, G.y + 1);
      c.fillStyle = INK; c.fillText('S', mx + G.ml / 4, G.y + 1);
      if (!touched) { c.globalAlpha = 0.55; c.font = CR.mono(11); c.fillText('drag the magnet', mx, G.y + G.mh / 2 + 16); c.globalAlpha = 1; }
      c.globalAlpha = 0.85;
      xs.forEach((x) => { c.beginPath(); c.ellipse(x, G.y, G.cr * 0.32, G.cr, 0, -Math.PI / 2, Math.PI / 2); c.stroke(); });
      // wires down to the galvanometer
      const gx = G.w * 0.32, gy = G.h * 0.84, gr = Math.min(G.h * 0.28, G.w * 0.16);
      c.globalAlpha = 0.45; c.beginPath();
      c.moveTo(xs[0], G.y + G.cr); c.lineTo(xs[0], G.h * 0.62); c.lineTo(gx - gr * 0.5, G.h * 0.62); c.lineTo(gx - gr * 0.5, gy - 4);
      c.moveTo(xs[loops - 1], G.y + G.cr); c.lineTo(xs[loops - 1], G.h * 0.66); c.lineTo(gx + gr * 0.5, G.h * 0.66); c.lineTo(gx + gr * 0.5, gy - 4);
      c.stroke();
      // galvanometer dial
      c.globalAlpha = 0.6; c.beginPath(); c.arc(gx, gy, gr, Math.PI + 0.45, TAU - 0.45); c.stroke();
      for (let i = -5; i <= 5; i++) {
        const a = -Math.PI / 2 + i * 0.22, l = i === 0 ? 10 : 6;
        c.globalAlpha = i === 0 ? 0.8 : 0.45; c.beginPath();
        c.moveTo(gx + Math.cos(a) * gr, gy + Math.sin(a) * gr); c.lineTo(gx + Math.cos(a) * (gr - l), gy + Math.sin(a) * (gr - l)); c.stroke();
      }
      const na = -Math.PI / 2 + CR.clamp(ang, -1.15, 1.15);
      c.globalAlpha = 1; c.lineWidth = 2; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + Math.cos(na) * (gr - 4), gy + Math.sin(na) * (gr - 4)); c.stroke();
      CR.drop(c, gx, gy, 3, 1);
      c.globalAlpha = 0.6; c.font = CR.mono(11); c.textBaseline = 'alphabetic';
      c.textBaseline = 'top'; c.fillText('galvanometer', gx, gy + 10);
      c.globalAlpha = 1;
    }

    function say(msg) { if (msg !== said) { said = msg; out.textContent = msg; } }
    const anim = CR.anim(cv, (dt) => {
      if (dt <= 0) return;
      pos = CR.follow(pos, goal, dt, 14);
      const G = geo(), x = magX(G);
      if (prevX == null) prevX = x;
      const dPhi = flux(G, x) - flux(G, prevX), emf = -dPhi / dt, moving = Math.abs(x - prevX) > 0.01;
      const toward = Math.abs(x - G.xc) < Math.abs(prevX - G.xc);
      prevX = x;
      emfNow = emf;
      const target = CR.clamp(emf * 0.24, -1.3, 1.3);
      angV += (180 * (target - ang) - 24 * angV) * dt; ang += angV * dt;
      if (Math.abs(target) > 0.12) {
        say(`Magnet moving ${toward ? 'in' : 'out'}: the needle swings ${ang > 0 ? 'right' : 'left'}.`);
        quiet = 0;
      } else if (!moving) {
        quiet += dt;
        if (quiet > 0.35 && said) say(Math.abs(flux(G, x)) > 0.5 ? 'Magnet resting inside the coil: no current.' : 'Magnet still: no current.');
      }
      draw();
      if (pos === goal && !moving && !drag && Math.abs(ang) < 0.002 && Math.abs(angV) < 0.002 && quiet > 0.4) return false;
    });
    sl.addEventListener('input', () => { goal = +sl.value / 1000; touched = true; anim.start(); });
    const toPos = (ev) => { const r = cv.getBoundingClientRect(), G = geo(); return CR.clamp((ev.clientX - r.left - G.x0) / (G.x1 - G.x0), 0, 1); };
    cv.addEventListener('pointerdown', (ev) => {
      const r = cv.getBoundingClientRect(), G = geo(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      if (Math.abs(x - magX(G)) < G.ml / 2 + 14 && Math.abs(y - G.y) < G.mh + 18) {
        drag = true; touched = true; cv.style.cursor = 'grabbing'; cv.setPointerCapture(ev.pointerId); cv.style.touchAction = 'none'; ev.preventDefault(); anim.start();
      }
    });
    cv.addEventListener('pointermove', (ev) => {
      if (drag) { goal = toPos(ev); sl.value = Math.round(goal * 1000); CR.fill(sl); anim.start(); }
      else { const r = cv.getBoundingClientRect(), G = geo(); cv.style.cursor = Math.abs(ev.clientX - r.left - magX(G)) < G.ml / 2 + 14 && Math.abs(ev.clientY - r.top - G.y) < G.mh + 18 ? 'grab' : ''; }
    });
    const end = () => { drag = false; cv.style.touchAction = ''; cv.style.cursor = ''; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    void emfNow;
  };

  /* ---------- Maxwell: news of a moving charge, spreading at one speed ---------- */
  CR.exp.maxwell = (fig) => {
    const INK = CR.inkOf(fig);
    const cv = fig.querySelector('canvas'), out = fig.querySelector('.readout');
    const bShake = fig.querySelector('[data-act="shake"]'), bJolt = fig.querySelector('[data-act="jolt"]');
    const CAP = 1500, hx = new Float32Array(CAP), hy = new Float32Array(CAP), ht = new Float64Array(CAP);
    let head = 0, count = 0, t = 0, shake = false, amp = 0, phase = 0, jolt = -1, drag = false, lastMove = -99, told = false;
    let qx = 0, qy = 0, base = null, touched = false;
    const v = CR.view(cv, () => { base = null; count = 0; draw(); });
    const push = () => { hx[head] = qx; hy[head] = qy; ht[head] = t; head = (head + 1) % CAP; count = Math.min(CAP, count + 1); };
    const at = (tq) => {
      for (let k = 1; k <= count; k++) {
        const i = (head - k + CAP) % CAP;
        if (ht[i] <= tq) return [hx[i], hy[i]];
      }
      const i = (head - count + CAP) % CAP;
      return count ? [hx[i], hy[i]] : [qx, qy];
    };
    const speed = () => Math.max(110, v.w * 0.2);
    function home() { if (!base) { base = [v.w * 0.5, v.h * 0.5]; qx = base[0]; qy = base[1]; } }
    function draw() {
      home();
      const c = v.ctx, w = v.w, h = v.h, cs = speed(), Rm = Math.hypot(w, h);
      c.clearRect(0, 0, w, h);
      c.strokeStyle = INK; c.lineWidth = 1; c.globalAlpha = 0.6;
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * TAU + 0.07, ca = Math.cos(a), sa = Math.sin(a);
        c.beginPath();
        for (let r = 9; r < Rm; r += 4) {
          const p = at(t - r / cs), x = p[0] + ca * r, y = p[1] + sa * r;
          if (r === 9) c.moveTo(x, y); else c.lineTo(x, y);
          if (x < -20 || y < -20 || x > w + 20 || y > h + 20) break;
        }
        c.stroke();
      }
      c.globalAlpha = 1; c.fillStyle = INK; c.beginPath(); c.arc(qx, qy, 7, 0, TAU); c.fill();
      c.fillStyle = CR.col.panel; c.fillRect(qx - 4, qy - 0.75, 8, 1.5); c.fillRect(qx - 0.75, qy - 4, 1.5, 8);
      if (!touched) { c.font = CR.mono(11); c.textAlign = 'center'; const tw = c.measureText('drag the charge').width; c.fillStyle = CR.col.panel; c.globalAlpha = 0.92; c.fillRect(qx - tw / 2 - 6, qy + 16, tw + 12, 18); c.fillStyle = INK; c.globalAlpha = 0.8; c.fillText('drag the charge', qx, qy + 29); c.globalAlpha = 1; }
    }
    const anim = CR.anim(cv, (dt) => {
      home(); t += dt;
      amp = CR.follow(amp, shake ? 1 : 0, dt, 4);
      if (amp > 0 && !drag) { phase += dt * TAU * 0.7; qx = base[0]; qy = base[1] + Math.sin(phase) * v.h * 0.16 * amp; lastMove = t; }
      else if (!shake) phase = 0;
      if (jolt >= 0) {
        jolt += dt; const j = Math.min(1, jolt / 0.32), bump = Math.sin(Math.PI * j) ** 2;
        qy = base[1] - bump * v.h * 0.18;
        lastMove = t; if (j >= 1) { jolt = -1; qy = base[1]; }
      }
      push(); draw();
      if (!shake && amp === 0 && jolt < 0 && !drag && t - lastMove > Math.hypot(v.w, v.h) / speed() + 0.2) return false;
    });
    const tell = () => { if (!told) { told = true; out.textContent = 'However you move the charge, the kink travels outward at one speed. In Maxwell’s equations that speed is the speed of light.'; } };
    bShake.addEventListener('click', () => { shake = !shake; CR.press(bShake, shake); tell(); anim.start(); });
    bJolt.addEventListener('click', () => { shake = false; amp = 0; phase = 0; CR.press(bShake, false); home(); qx = base[0]; qy = base[1]; jolt = 0; tell(); anim.start(); });
    cv.addEventListener('pointerdown', (ev) => {
      home(); const r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      if (Math.hypot(x - qx, y - qy) < 30) { drag = true; shake = false; amp = 0; jolt = -1; touched = true; cv.style.cursor = 'grabbing'; CR.press(bShake, false); cv.setPointerCapture(ev.pointerId); cv.style.touchAction = 'none'; ev.preventDefault(); anim.start(); }
    });
    cv.addEventListener('pointermove', (ev) => {
      const r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      if (drag) { qx = CR.clamp(x, 12, v.w - 12); qy = CR.clamp(y, 12, v.h - 12); base = [qx, qy]; lastMove = t; tell(); anim.start(); }
      else cv.style.cursor = Math.hypot(x - qx, y - qy) < 30 ? 'grab' : '';
    });
    const end = () => { drag = false; cv.style.touchAction = ''; cv.style.cursor = ''; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  };

  /* ---------- Bohr: levels, jumps and a photographic plate ---------- */
  const NM = (n, m) => 1e9 / (1.09678e7 * (1 / (m * m) - 1 / (n * n)));
  const colourName = (l) => (l < 380 ? 'ultraviolet' : l < 450 ? 'violet' : l < 495 ? 'blue' : l < 570 ? 'green' : l < 590 ? 'yellow' : l < 620 ? 'orange' : l <= 750 ? 'red' : 'infrared');

  CR.exp.bohr = (fig) => {
    const INK = CR.inkOf(fig);
    const cv = fig.querySelector('canvas'), out = fig.querySelector('.readout');
    const btns = [...fig.querySelectorAll('[data-n]')];
    let n = 3, from = 3, prog = 1, lines = [], photon = null, eAng = 0;
    const v = CR.view(cv, draw);
    const press = () => btns.forEach((b) => CR.press(b, +b.dataset.n === n));
    press();
    const geo = () => {
      const w = v.w, h = v.h;
      return { w, h, ox: w * 0.17, oy: h * 0.36, rmax: Math.min(w * 0.15, h * 0.3), lx0: w * 0.4, lx1: w * 0.66, ly0: h * 0.08, ly1: h * 0.6,
        px0: w * 0.06, px1: w * 0.94, py: h * 0.74, ph: h * 0.15 };
    };
    const E = (k) => -13.6 / (k * k);
    const ly = (G, k) => G.ly0 + (E(k) / -13.6) * (G.ly1 - G.ly0);
    const px = (G, l) => G.px0 + ((l - 380) / 320) * (G.px1 - G.px0);
    function draw() {
      const c = v.ctx, G = geo();
      c.clearRect(0, 0, G.w, G.h);
      c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 1;
      const ease = prog < 1 ? 0.5 - Math.cos(Math.PI * prog) / 2 : 1, lev = from + (n - from) * ease;
      // orbits, radius growing as n²
      for (let k = 1; k <= 6; k++) { c.globalAlpha = k === n ? 0.7 : 0.22; c.beginPath(); c.arc(G.ox, G.oy, G.rmax * (k / 6) ** 2, 0, TAU); c.stroke(); }
      CR.drop(c, G.ox, G.oy, 2.2, 1);
      const er = G.rmax * (lev / 6) ** 2, ea = eAng;
      CR.drop(c, G.ox + Math.cos(ea) * er, G.oy + Math.sin(ea) * er, 3, 1);
      // energy ladder
      c.font = CR.mono(11); c.textBaseline = 'middle';
      c.globalAlpha = 0.35; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(G.lx0, G.ly0); c.lineTo(G.lx1, G.ly0); c.stroke(); c.setLineDash([]);
      c.textAlign = 'left'; c.globalAlpha = 0.55; c.textBaseline = 'bottom'; c.fillText('0 eV, free', G.lx1 + 8, G.ly0 + 2); c.textBaseline = 'middle';
      let lastY = G.ly0;
      for (let k = 1; k <= 6; k++) {
        const y = ly(G, k);
        c.globalAlpha = k === n ? 1 : 0.5; c.fillRect(G.lx0, Math.round(y), G.lx1 - G.lx0, k === n ? 2 : 1);
        if (k <= 3) { c.globalAlpha = 0.7; c.fillText(`n=${k}  ${E(k).toFixed(1)} eV`, G.lx1 + 8, y); }
        else if (Math.abs(y - lastY) > 11 || k === 4) { c.globalAlpha = 0.55; c.textAlign = 'right'; c.fillText(k === 4 ? 'n=4, 5, 6' : '', G.lx0 - 8, y); c.textAlign = 'left'; }
        lastY = y;
      }
      CR.drop(c, (G.lx0 + G.lx1) / 2, G.ly0 + (E(lev) / -13.6) * (G.ly1 - G.ly0), 3.4, 1);
      // the plate
      { const gr = c.createLinearGradient(G.px0, 0, G.px1, 0);
        for (let l = 380; l <= 700; l += 20) gr.addColorStop((l - 380) / 320, CR.wl(l));
        c.globalAlpha = 0.13; c.fillStyle = gr; c.fillRect(G.px0, G.py, G.px1 - G.px0, G.ph); c.fillStyle = INK; }
      c.globalAlpha = 0.4; c.strokeRect(G.px0 + 0.5, G.py + 0.5, G.px1 - G.px0 - 1, G.ph - 1);
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      for (const l of [400, 500, 600, 700]) { const x = px(G, l); c.globalAlpha = 0.45; c.fillRect(Math.round(x), G.py + G.ph, 1, 5); c.globalAlpha = 0.6; c.fillText(`${l} nm`, CR.clamp(x, 32, G.w - 32), G.py + G.ph + 18); }
      lines.forEach((ln) => {
        const x = px(G, ln.l), k = Math.min(1, 0.5 + ln.k * 0.15);
        c.fillStyle = CR.wl(ln.l);
        c.globalAlpha = 0.22 * k; c.fillRect(Math.round(x) - 6, G.py + 2, 12, G.ph - 4);
        c.globalAlpha = 0.45 * k; c.fillRect(Math.round(x) - 3, G.py + 2, 6, G.ph - 4);
        c.globalAlpha = k; c.fillRect(Math.round(x) - 1.5, G.py + 2, 3, G.ph - 4);
        c.globalAlpha = 0.9; c.textAlign = 'center'; c.fillText(`${Math.round(ln.l)}`, x, G.py - 7);
      });
      c.fillStyle = INK;
      // the photon on its way
      if (photon) {
        const p = photon.p, onPlate = photon.l >= 380 && photon.l <= 700;
        const tx = onPlate ? px(G, photon.l) : photon.l < 380 ? -20 : G.w + 20, ty = onPlate ? G.py : G.py - 20;
        const sx = (G.lx0 + G.lx1) / 2, sy = ly(G, photon.to), x = sx + (tx - sx) * p, y = sy + (ty - sy) * p;
        const dx = tx - sx, dy = ty - sy, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        c.strokeStyle = onPlate ? CR.wl(photon.l) : INK;
        c.globalAlpha = onPlate ? 1 : 0.55; c.lineWidth = 2; c.beginPath();
        for (let i = 0; i <= 30; i++) { const u = i / 30 - 0.5, wob = Math.sin(u * 30) * 4 * (1 - Math.abs(u) * 2); const qx = x + (dx / L) * u * 40 + nx * wob, qy = y + (dy / L) * u * 40 + ny * wob; if (i) c.lineTo(qx, qy); else c.moveTo(qx, qy); }
        c.stroke(); c.strokeStyle = INK;
      }
      c.globalAlpha = 1;
    }
    const anim = CR.anim(cv, (dt) => {
      if (prog < 1) prog = Math.min(1, prog + dt / 0.6);
      { const e = prog < 1 ? 0.5 - Math.cos(Math.PI * prog) / 2 : 1; eAng += dt * (2.4 / (from + (n - from) * e)); }
      if (photon) {
        photon.p += dt / 0.8;
        if (photon.p >= 1) {
          if (photon.l >= 380 && photon.l <= 700) { const hit = lines.find((x) => Math.abs(x.l - photon.l) < 0.5); if (hit) hit.k++; else lines.push({ l: photon.l, k: 1 }); }
          photon = null;
        }
      }
      draw();
      if (CR.reduced && prog >= 1 && !photon) return false;
    });
    btns.forEach((b) => b.addEventListener('click', () => {
      const m = +b.dataset.n;
      if (m === n) { out.textContent = `The electron is already on level ${m}.`; return; }
      const l = m < n ? NM(n, m) : NM(m, n), r = Math.round(l);
      if (m < n) {
        const off = l < 380 || l > 700;
        out.textContent = `From level ${n} down to ${m}: light of ${r} nm, ${colourName(l)}.${off ? ' That is off the plate: our eyes can’t see it.' : ' It lands on the plate.'}`;
        photon = { l, p: 0, to: m };
        if (CR.reduced) { photon = null; if (!off) { const hit = lines.find((x) => Math.abs(x.l - l) < 0.5); if (hit) hit.k++; else lines.push({ l, k: 1 }); } }
      } else {
        out.textContent = `Up from level ${n} to ${m}: first the electron has to absorb light of exactly ${r} nm.`;
      }
      from = n; n = m; prog = CR.reduced ? 1 : 0; press();
      anim.start(); draw();
    }));
    anim.start();
  };

  /* ---------- Raman: a laser, a sample and a plate ---------- */
  const SAMPLES = {
    ccl4: { name: 'Carbon tetrachloride', range: [512, 564], st: [[218, 0.45], [314, 0.6], [459, 1], [762, 0.22], [790, 0.25]], anti: [[218, 0.2], [314, 0.14], [459, 0.25]] },
    benzene: { name: 'Benzene', range: [500, 645], st: [[606, 0.12], [849, 0.06], [992, 1], [1178, 0.18], [1586, 0.1], [3062, 0.55]], anti: [[992, 0.12]] },
  };
  CR.exp.raman = (fig) => {
    const INK = CR.inkOf(fig);
    const cv = fig.querySelector('canvas'), out = fig.querySelector('.readout');
    const bExp = fig.querySelector('[data-act="expose"]'), sBtns = [...fig.querySelectorAll('[data-sample]')];
    const K0 = 1e7 / 532;
    let key = 'ccl4', plate = null, t = -1, done = false, seed = 9;
    const v = CR.view(cv, () => { plate = null; draw(); });
    const lines = () => {
      const s = SAMPLES[key], a = [];
      s.st.forEach(([k, w]) => a.push({ l: 1e7 / (K0 - k), w, k, side: 'st' }));
      s.anti.forEach(([k, w]) => a.push({ l: 1e7 / (K0 + k), w, k, side: 'anti' }));
      return a;
    };
    const geo = () => { const w = v.w, h = v.h; return { w, h, x0: w * 0.05, x1: w * 0.95, py: h * 0.56, ph: h * 0.22 }; };
    const lx = (G, l) => { const [L0, L1] = SAMPLES[key].range; return G.x0 + ((l - L0) / (L1 - L0)) * (G.x1 - G.x0); };
    function newPlate() { plate = CR.film(v); }
    function draw() {
      const c = v.ctx, G = geo();
      if (!plate) newPlate();
      c.clearRect(0, 0, G.w, G.h);
      c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 1;
      // laser, sample, the light going to the plate
      const sy = G.h * 0.22, cx = G.w * 0.5;
      c.globalAlpha = 0.9; c.fillRect(G.w * 0.06, sy - 9, G.w * 0.12, 18);
      c.fillStyle = CR.wl(532); c.globalAlpha = 1; c.fillRect(G.w * 0.18 - 4, sy - 4, 4, 8); c.fillStyle = INK;
      c.globalAlpha = 0.6; c.font = CR.mono(11); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.fillText('laser, 532 nm', G.w * 0.06, sy - 16);
      { const on = t >= 0 && !done; c.fillStyle = CR.wl(532);
        if (on) { c.globalAlpha = 0.18; c.fillRect(G.w * 0.18, sy - 4, cx - 18 - G.w * 0.18, 8); }
        c.globalAlpha = on ? 1 : 0.45; c.fillRect(G.w * 0.18, sy - 1, cx - 18 - G.w * 0.18, 2); c.fillStyle = INK; }
      c.globalAlpha = 0.6; c.strokeRect(cx - 18.5, sy - 18.5, 36, 36);
      { const nm = SAMPLES[key].name.toLowerCase(), tw = c.measureText(nm).width, lw = c.measureText('laser, 532 nm').width;
        if (cx - tw / 2 > G.w * 0.06 + lw + 12) { c.textAlign = 'center'; c.fillText(nm, cx, sy - 26); }
        else { c.textAlign = 'left'; c.fillText(nm, cx + 10, sy + 40); c.textAlign = 'center'; } }
      if (t >= 0 && !done) { const r = CR.rng(seed++); c.fillStyle = CR.wl(532); for (let i = 0; i < 26; i++) CR.drop(c, cx + (r() - 0.5) * 30, sy + (r() - 0.5) * 30, 0.6 + r() * 0.9, 0.3 + r() * 0.6); c.fillStyle = INK; }
      c.globalAlpha = 0.3; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(cx, sy + 18); c.lineTo(cx, G.py - 8); c.stroke(); c.setLineDash([]);
      // plate
      c.globalAlpha = 0.07; c.fillRect(G.x0, G.py, G.x1 - G.x0, G.ph);
      c.globalAlpha = 0.4; c.strokeRect(G.x0 + 0.5, G.py + 0.5, G.x1 - G.x0 - 1, G.ph - 1);
      c.globalAlpha = 1; c.drawImage(plate.canvas, 0, 0, G.w, G.h);
      c.font = CR.mono(11); c.textAlign = 'center';
      const [R0, R1] = SAMPLES[key].range, stp = R1 - R0 > 80 ? 50 : 10;
      for (let l = Math.ceil(R0 / stp) * stp; l <= R1; l += stp) { const x = lx(G, l); c.globalAlpha = 0.45; c.fillRect(Math.round(x), G.py + G.ph, 1, 5); c.globalAlpha = 0.6; c.fillText(`${l} nm`, CR.clamp(x, 28, G.w - 28), G.py + G.ph + 18); }
      if (done) {
        c.globalAlpha = 0.85; c.fillText('laser', lx(G, 532), G.py - 6);
        const placed = [lx(G, 532)];
        lines().filter((ln) => ln.w >= 0.2).sort((a, b) => b.w - a.w).forEach((ln) => {
          const x = lx(G, ln.l);
          if (placed.some((p) => Math.abs(p - x) < 34)) return;
          placed.push(x);
          c.globalAlpha = 0.75; c.fillText((ln.side === 'anti' ? '−' : '') + ln.k, x, G.py + G.ph + 34);
        });
        c.globalAlpha = 0.5; c.textAlign = 'left'; c.fillText('shift, cm⁻¹', G.x0, G.py + G.ph + 50);
      }
      c.globalAlpha = 1;
    }
    function expose(dt) {
      const G = geo(), c = plate.ctx, r = Math.random, ls = lines(), tot = ls.reduce((s, x) => s + x.w, 0);
      const count = Math.round(dt * 900);
      for (let i = 0; i < count; i++) {
        let l = 532;
        if (r() > 0.55) { let pick = r() * tot; for (const x of ls) { pick -= x.w; if (pick <= 0) { l = x.l; break; } } }
        c.fillStyle = CR.wl(l);
        CR.drop(c, lx(G, l) + CR.gauss(r) * 0.9, G.py + 3 + r() * (G.ph - 6), 0.5 + r() * 0.5, 0.25 + r() * 0.4);
      }
      c.globalAlpha = 1;
    }
    const finish = () => {
      done = true;
      const ls = lines(), top = ls.filter((x) => x.side === 'st').sort((a, b) => b.w - a.w)[0];
      out.textContent = `${SAMPLES[key].name}: the strongest shifted line is at ${top.l.toFixed(1)} nm, ${top.k} cm⁻¹ from the laser. The faint lines on the blue side come from molecules that were already vibrating and gave their energy to the light.`;
    };
    const anim = CR.anim(cv, (dt) => {
      if (t < 0) return false;
      t += dt; expose(dt); draw();
      if (t >= 5) { finish(); draw(); return false; }
    });
    bExp.addEventListener('click', () => {
      newPlate(); done = false; t = 0;
      out.textContent = 'Exposing…';
      if (CR.reduced) { for (let i = 0; i < 300; i++) expose(1 / 60); t = 5; finish(); draw(); return; }
      anim.start();
    });
    sBtns.forEach((b) => b.addEventListener('click', () => {
      key = b.dataset.sample; sBtns.forEach((x) => CR.press(x, x === b));
      newPlate(); t = -1; done = false; draw();
      out.textContent = `${SAMPLES[key].name}. Expose the plate.`;
    }));
  };
})();
