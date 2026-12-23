/* The chamber. Time runs along one axis at true scale. Each discovery is a nucleus that fires
   only when every idea it needed has arrived. The links are read from the chapters' "Arrived" lists,
   so the page has one source of truth. */
(function () {
  'use strict';

  const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const T0 = 1620, T1 = 2026, TEND = 2048, SPEED = 16; // years per second

  CR.chamber = () => {
    const ch = document.getElementById('chamber');
    if (!ch) return;
    const stage = ch.querySelector('.stage'), cv = stage.querySelector('canvas'), nav = ch.querySelector('.nodes');
    const intro = ch.querySelector('.intro'), status = ch.querySelector('.status'), rodnote = ch.querySelector('.rodnote');
    const ro = {
      box: ch.querySelector('.readout'), year: ch.querySelector('.ro-year'), name: ch.querySelector('.ro-name'),
      find: ch.querySelector('.ro-find'), next: ch.querySelector('.ro-next'),
    };
    const btn = (a) => ch.querySelector(`[data-act="${a}"]`);
    const bFire = btn('fire'), bRods = btn('rods'), bWhole = btn('whole'), bReset = btn('reset');

    /* ---------- the chain, read from the page ---------- */
    const N = {}, E = [], real = [];
    document.querySelectorAll('section.ch').forEach((s) => {
      const n = { id: s.id, year: +s.dataset.year, lane: +s.dataset.lane, name: s.dataset.short, field: s.dataset.field,
        find: (s.querySelector('.ch-find') || {}).textContent || '', ins: [], outs: [], sec: s };
      N[n.id] = n; real.push(n);
    });
    real.forEach((n) => n.sec.querySelectorAll('.arrived li[data-from]').forEach((li) => {
      const f = li.dataset.from;
      if (!N[f]) N[f] = { id: f, year: +li.dataset.year, lane: +li.dataset.lane, name: li.dataset.short, field: li.dataset.field, outside: true, ins: [], outs: [] };
      const e = { from: N[f], to: n, peak: li.dataset.peak != null ? +li.dataset.peak : null, i: E.length };
      E.push(e); N[f].outs.push(e); n.ins.push(e);
    }));
    let k = 0;
    document.querySelectorAll('#now li[data-from]').forEach((li) => {
      const src = N[li.dataset.from];
      if (!src) return;
      const to = { year: T1 + 18, lane: src.lane + (k++ % 2 ? 0.05 : -0.05), exitTarget: true };
      const e = { from: src, to, exit: true, peak: null, i: E.length };
      E.push(e); src.outs.push(e);
    });
    const ordered = Object.values(N).sort((a, b) => a.year - b.year);
    // Each branch of physics has its own colour, as in a false-colour bubble-chamber print.
    Object.values(N).forEach((n) => { n.col = CR.field(n.field); });

    // The "Set off" lists in each chapter come from the same links.
    real.forEach((n) => {
      const ul = n.sec.querySelector('.setoff');
      if (!ul) return;
      n.outs.forEach((e) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        if (e.exit) { a.href = '#now'; a.textContent = 'Still going'; }
        else { a.href = '#' + e.to.id; a.textContent = `${e.to.name}, ${e.to.year}`; }
        li.append(a); ul.append(li);
      });
    });

    /* ---------- state ---------- */
    const rods = new Set();
    let fired = {}, clock = null, running = false, rodMode = false, flash = 0;
    const solve = () => {
      fired = {};
      for (const n of ordered) fired[n.id] = n.outside ? true : !rods.has(n.id) && n.ins.every((e) => fired[e.from.id]);
    };
    solve();

    /* ---------- geometry ---------- */
    let W = 0, H = 0, vert = false, m = { l: 56, r: 40, t: 48, b: 56 }, film = null, gap = [0, 0];
    const setMode = () => {
      vert = innerWidth < 1100 || innerHeight < 600 || innerHeight > innerWidth * 1.05;
      ch.classList.toggle('is-v', vert);
      ch.classList.toggle('is-h', !vert);
      // The readout lives in the panel beside the plate on wide screens, and in the chamber's gap on narrow ones.
      const home = vert ? stage : intro;
      if (ro.box.parentNode !== home) home.append(ro.box);
    };
    setMode();
    const P = (year, lane) => {
      const t = (year - T0) / (T1 - T0);
      return vert
        ? { x: m.l + lane * (W - m.l - m.r), y: m.t + t * (H - m.t - m.b) }
        : { x: m.l + t * (W - m.l - m.r), y: m.t + lane * (H - m.t - m.b) };
    };
    const along = (p) => (vert ? p.y : p.x);

    const bez = (e, u) => {
      const a = 1 - u;
      return { x: a * a * e.p0.x + 2 * a * u * e.pc.x + u * u * e.p1.x, y: a * a * e.p0.y + 2 * a * u * e.pc.y + u * u * e.p1.y };
    };

    function buildEdge(e) {
      const r = CR.rng(1000 + e.i * 7919);
      const l0 = e.from.lane, l1 = e.to.lane, mid = (l0 + l1) / 2;
      const bend = (e.i % 2 ? 1 : -1) * (0.03 + ((e.i * 37) % 10) / 260);
      const peak = e.peak != null ? e.peak : mid + bend;
      e.p0 = P(e.from.year, l0); e.p1 = P(e.to.year, l1);
      e.pc = P((e.from.year + e.to.year) / 2, 2 * peak - mid);
      let len = 0, prev = e.p0;
      for (let i = 1; i <= 48; i++) { const q = bez(e, i / 48); len += Math.hypot(q.x - prev.x, q.y - prev.y); prev = q; }
      const thin = e.from.outside, size = thin ? 0.75 : 1;
      const n = Math.max(2, Math.round(len / 1.9)), drops = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        if (r() < (thin ? 0.32 : 0.05)) continue;
        const q = bez(e, u), q2 = bez(e, Math.min(1, u + 0.002)), q1 = bez(e, Math.max(0, u - 0.002));
        let tx = q2.x - q1.x, ty = q2.y - q1.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
        const j = CR.gauss(r) * 0.55;
        drops.push({ u, x: q.x - ty * j, y: q.y + tx * j, r: (0.5 + r() * 0.75) * size, a: (0.4 + r() * 0.55) * (thin ? 0.7 : 1) });
        if (!thin && r() < 0.005) { // a delta ray: a knocked-on electron curling away
          let ang = Math.atan2(ty, tx) + (r() < 0.5 ? 1 : -1) * (1.1 + r() * 0.5), x = q.x, y = q.y;
          const turn = (r() < 0.5 ? 1 : -1) * (0.07 + r() * 0.12), steps = 6 + Math.floor(r() * 10);
          for (let s = 0; s < steps; s++) { x += Math.cos(ang) * 1.7; y += Math.sin(ang) * 1.7; ang += turn; drops.push({ u, x, y, r: 0.4 + r() * 0.4, a: 0.35 + r() * 0.4 }); }
        }
      }
      e.drops = drops; e.k = 0;
    }

    function buildStar(n, idx) {
      const r = CR.rng(77 + idx * 104729), p = P(n.year, n.lane), drops = [];
      const prongs = 8 + Math.floor(r() * 5);
      for (let i = 0; i < prongs; i++) {
        const ang = r() * 6.2832, len = 7 + Math.pow(r(), 1.6) * 24, heavy = r() < 0.4;
        for (let d = 2.5; d < len; d += heavy ? 1.3 : 1.9) {
          drops.push({ x: p.x + Math.cos(ang) * d + CR.gauss(r) * 0.35, y: p.y + Math.sin(ang) * d + CR.gauss(r) * 0.35,
            r: (heavy ? 1.15 : 0.7) * (1 - d / (len * 1.6)) + r() * 0.3, a: 0.55 + r() * 0.4 });
        }
      }
      for (let i = 0; i < 5; i++) drops.push({ x: p.x + CR.gauss(r) * 1.4, y: p.y + CR.gauss(r) * 1.4, r: 1.4 + r() * 1.1, a: 0.9 });
      n.star = drops; n.p = p;
    }

    function grain(ctx) {
      const r = CR.rng(4242), count = Math.round((W * H) / 75);
      ctx.fillStyle = CR.col.ink;
      for (let i = 0; i < count; i++) {
        ctx.globalAlpha = 0.03 + r() * 0.08;
        ctx.fillRect(r() * W, r() * H, 1, 1);
      }
      ctx.globalAlpha = 1;
    }

    /* ---------- drawing onto the film ---------- */
    function resetFilm() {
      film = CR.film(v);
      grain(film.ctx);
      E.forEach((e) => { e.k = 0; });
      real.forEach((n) => { n.done = false; });
    }

    function advance(to, quiet) {
      const c = film.ctx;
      for (const e of E) {
        if (!fired[e.from.id] || to <= e.from.year) continue;
        c.fillStyle = e.from.col;
        const u = Math.min(1, (to - e.from.year) / (e.to.year - e.from.year));
        while (e.k < e.drops.length && e.drops[e.k].u <= u) { const d = e.drops[e.k++]; CR.drop(c, d.x, d.y, d.r, d.a); }
      }
      for (const n of real) {
        if (n.done || !fired[n.id] || to < n.year) continue;
        n.done = true;
        c.fillStyle = n.col;
        for (const d of n.star) CR.drop(c, d.x, d.y, d.r, d.a);
        if (!quiet) onFire(n);
      }
      c.globalAlpha = 1;
    }

    /* ---------- the live layer ---------- */
    const strays = [];
    let strayT = 0;
    function spawnStray() {
      const r = Math.random, heavy = r() < 0.35;
      const x = r() * W, y = r() * H, a = r() * 6.2832, len = heavy ? 14 + r() * 30 : 40 + r() * 120;
      const drops = [], n = Math.round(len / (heavy ? 1.3 : 2.2));
      for (let i = 0; i <= n; i++) {
        if (r() < 0.08) continue;
        const d = (i / n) * len;
        drops.push({ x: x + Math.cos(a) * d + CR.gauss(r) * 0.4, y: y + Math.sin(a) * d + CR.gauss(r) * 0.4, r: heavy ? 0.8 + r() * 0.6 : 0.4 + r() * 0.4, a: 0.4 + r() * 0.5 });
      }
      strays.push({ drops, age: 0, life: 2.4 + r() * 1.2 });
    }

    function render() {
      const c = v.ctx;
      c.clearRect(0, 0, W, H);
      if (film) c.drawImage(film.canvas, 0, 0, W, H);
      c.fillStyle = CR.col.ink; c.strokeStyle = CR.col.ink;

      // centuries
      c.font = CR.mono(11); c.textBaseline = 'alphabetic';
      for (const yr of [1700, 1800, 1900, 2000]) {
        const p = P(yr, 0);
        c.globalAlpha = 0.07; c.lineWidth = 1; c.beginPath();
        if (vert) { c.moveTo(0, Math.round(p.y) + 0.5); c.lineTo(W, Math.round(p.y) + 0.5); }
        else { c.moveTo(Math.round(p.x) + 0.5, 0); c.lineTo(Math.round(p.x) + 0.5, H); }
        c.stroke();
        c.globalAlpha = 0.5;
        if (vert) { c.textAlign = 'right'; c.fillText(String(yr), W - 6, p.y - 5); }
        else { c.textAlign = 'left'; c.fillText(String(yr), p.x + 5, H - 14); }
      }

      for (const s of strays) {
        const f = Math.max(0, 1 - s.age / s.life) * 0.4;
        for (const d of s.drops) CR.drop(c, d.x, d.y, d.r, d.a * f);
      }

      // nuclei
      for (const n of real) {
        const p = n.p;
        c.fillStyle = n.col; c.strokeStyle = n.col;
        if (n.done) { c.globalAlpha = 0.18; c.beginPath(); c.arc(p.x, p.y, 7, 0, 6.2832); c.fill(); CR.drop(c, p.x, p.y, 2.4, 1); continue; }
        const dark = clock != null && clock >= n.year;
        c.globalAlpha = dark ? 0.45 : 0.85; c.lineWidth = 1.2;
        c.beginPath(); c.arc(p.x, p.y, 6.5, 0, 6.2832); c.stroke();
        const kk = n.ins.length;
        n.ins.forEach((e, i) => {
          const lit = clock != null && fired[e.from.id] && clock >= e.from.year;
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / kk;
          c.globalAlpha = lit ? 0.95 : 0.35; c.lineWidth = 1.6;
          c.beginPath(); c.moveTo(p.x + Math.cos(a) * 9, p.y + Math.sin(a) * 9); c.lineTo(p.x + Math.cos(a) * 12.5, p.y + Math.sin(a) * 12.5); c.stroke();
        });
        if (rods.has(n.id)) {
          c.globalAlpha = 1; c.fillStyle = CR.col.ground; c.lineWidth = 1.4;
          if (vert) { c.fillRect(p.x - 22, p.y - 3, 44, 6); c.strokeRect(p.x - 22, p.y - 3, 44, 6); }
          else { c.fillRect(p.x - 3, p.y - 22, 6, 44); c.strokeRect(p.x - 3, p.y - 22, 6, 44); }
          c.fillStyle = CR.col.ink;
        }
      }
      c.fillStyle = CR.col.ink; c.strokeStyle = CR.col.ink;

      // now
      if (running && clock != null && clock <= T1 + 2) {
        const p = P(clock, 0), q = along(p);
        c.globalAlpha = 0.22; c.lineWidth = 1; c.beginPath();
        if (vert) { c.moveTo(0, q); c.lineTo(W, q); } else { c.moveTo(q, 0); c.lineTo(q, H); }
        c.stroke();
        c.globalAlpha = 0.9; c.font = CR.mono(12);
        const label = String(Math.floor(clock));
        if (vert) { c.textAlign = 'left'; c.fillText(label, 8, q - 6); }
        else { c.textAlign = 'left'; c.fillText(label, q + 6, 22); }
      }
      if (flash > 0) { c.globalAlpha = flash * 0.06; c.fillRect(0, 0, W, H); }
      c.globalAlpha = 1;
    }

    /* ---------- the run ---------- */
    function onFire(n) {
      flash = CR.reduced ? 0 : 1;
      if (CR.cosmos && n.p) {
        const r = cv.getBoundingClientRect(), h = parseInt(n.col.slice(1), 16);
        CR.cosmos.shock(r.left + n.p.x, r.top + n.p.y, [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]);
      }
      ro.box.hidden = false;
      ro.box.style.setProperty('--accent', n.col);
      ro.year.textContent = String(n.year);
      ro.name.textContent = n.name;
      ro.find.textContent = n.find;
      const next = real.find((o) => o.year > n.year && fired[o.id]);
      const g = next ? next.year - n.year : 0;
      ro.next.textContent = g >= 30 ? `${g} years until the next one` : '';
      labelFor(n).classList.remove('is-dark');
    }

    function finish() {
      running = false;
      clock = TEND;
      const lit = real.filter((n) => fired[n.id]), dark = real.filter((n) => !fired[n.id]);
      const burst = lit.filter((n) => n.year >= 1898 && n.year <= 1938).length;
      ro.box.hidden = false;
      ro.box.style.removeProperty('--accent');
      ro.year.textContent = 'The whole photograph';
      ro.name.textContent = `${lit.length} of 12`;
      if (!dark.length) {
        ro.find.textContent = `All twelve went critical, ${WORDS[burst]} of them between 1898 and 1938.`;
        status.textContent = `Reaction over. All twelve discoveries went critical, ${WORDS[burst]} of them between 1898 and 1938.`;
      } else {
        ro.find.textContent = `Never fired: ${list(dark.map((n) => n.name))}.`;
        status.textContent = `Reaction over. ${cap(WORDS[lit.length])} of twelve went critical. Never fired: ${list(dark.map((n) => n.name))}.`;
      }
      ro.next.textContent = '';
      dark.forEach((n) => labelFor(n).classList.add('is-dark'));
      bFire.textContent = 'Fire again';
      bReset.hidden = false;
      render();
    }
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

    function clearRun() {
      running = false; clock = null; flash = 0;
      solve(); resetFilm();
      ro.box.hidden = true;
      real.forEach((n) => labelFor(n).classList.remove('is-dark'));
      bFire.textContent = 'Fire the first neutron';
    }

    function fire() {
      clearRun();
      if (CR.reduced) { whole(); return; }
      clock = N.aristotle ? N.aristotle.year : T0;
      running = true;
      status.textContent = 'Reaction running.';
      bReset.hidden = false;
      const r = stage.getBoundingClientRect();
      if (r.top > innerHeight * 0.5 || r.bottom < innerHeight * 0.5) stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
      loop.start();
    }

    function whole() {
      clearRun();
      clock = TEND;
      advance(TEND, true);
      finish();
    }

    function toggleRod(n) {
      if (rods.has(n.id)) rods.delete(n.id); else rods.add(n.id);
      clearRun();
      const can = real.filter((o) => fired[o.id]).length;
      status.textContent = rods.size
        ? `${rods.size === 1 ? 'Rod' : 'Rods'} in ${list([...rods].map((id) => N[id].name))}. ${cap(WORDS[can])} of twelve can go critical.`
        : 'No rods. All twelve can go critical.';
      bReset.hidden = rods.size === 0;
      labels.forEach((b, i) => b.setAttribute('aria-pressed', rods.has(real[i].id) ? 'true' : 'false'));
      render();
    }

    function go(n) {
      if (rodMode) { toggleRod(n); return; }
      n.sec.scrollIntoView({ behavior: CR.reduced ? 'auto' : 'smooth', block: 'start' });
      const h = n.sec.querySelector('h2');
      if (h) h.focus({ preventScroll: true });
      if (history.replaceState) history.replaceState(null, '', '#' + n.id);
    }

    /* ---------- labels ---------- */
    const labels = real.map((n) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'node';
      b.innerHTML = `<span class="nm"></span><span class="yr"></span>`;
      b.querySelector('.nm').textContent = n.name;
      b.querySelector('.yr').textContent = n.year;
      b.style.setProperty('--accent', n.col);
      b.addEventListener('click', () => go(n));
      nav.append(b);
      return b;
    });
    const labelFor = (n) => labels[real.indexOf(n)];
    const outLabels = Object.values(N).filter((n) => n.outside && n.lane > 1).map((n) => {
      const s = document.createElement('span');
      s.className = 'node is-out'; s.setAttribute('aria-hidden', 'true');
      s.textContent = `${n.name} ${n.year}`;
      s.style.setProperty('--accent', n.col);
      nav.append(s);
      return { n, el: s };
    });
    function setLabelMode() {
      labels.forEach((b, i) => {
        const n = real[i];
        if (rodMode) {
          b.setAttribute('aria-pressed', rods.has(n.id) ? 'true' : 'false');
          b.setAttribute('aria-label', `Control rod in ${n.name}, ${n.year}`);
        } else {
          b.removeAttribute('aria-pressed');
          b.setAttribute('aria-label', `${n.name}, ${n.year}. ${n.find} Go to the chapter.`);
        }
      });
    }
    setLabelMode();

    function placeLabels() {
      const sr = stage.getBoundingClientRect();
      const obst = [];
      if (vert) obst.push({ x: 0, y: gap[0], w: W, h: gap[1] });
      void sr;
      real.forEach((n) => obst.push({ x: n.p.x - 13, y: n.p.y - 13, w: 26, h: 26 }));
      const over = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      const crowd = (n) => real.filter((o) => o !== n && Math.hypot(o.p.x - n.p.x, o.p.y - n.p.y) < 90).length;
      const order = real.slice().sort((a, b) => crowd(b) - crowd(a) || a.year - b.year);
      const items = outLabels.map(({ n, el }) => {
        const p = P(n.year, 1);
        return { el, x: CR.clamp(p.x, 8, W - 8), y: CR.clamp(p.y, 8, H - 40), out: true };
      }).concat(order.map((n) => ({ el: labelFor(n), x: n.p.x, y: n.p.y })));
      for (const it of items) {
        const el = it.el, w = el.offsetWidth, h = el.offsetHeight, x = it.x, y = it.y, d = it.out ? 4 : 14;
        const cands = it.out
          ? (vert ? [[W - w - 6, y - h - 4], [W - w - 6, y + 6], [W - w - 6, y - 2 * h - 8]] : [[x - w / 2, H - h - 30], [x + 6, H - h - 30], [x - w - 6, H - h - 30]])
          : [[x + d, y - h / 2], [x - d - w, y - h / 2], [x - w / 2, y + d], [x - w / 2, y - d - h],
            [x + 8, y + 8], [x + 8, y - 8 - h], [x - 8 - w, y + 8], [x - 8 - w, y - 8 - h],
            [x + d, y + 4], [x + d, y - h - 4], [x - d - w, y + 4], [x - d - w, y - h - 4]];
        let best = null, bestS = Infinity;
        for (const [cx, cy] of cands) {
          const box = { x: cx, y: cy, w, h };
          let s = 0;
          if (cx < 4 || cy < 4 || cx + w > W - 4 || cy + h > H - 4) s += 1e6;
          for (const o of obst) s += over(box, o);
          if (s < bestS) { bestS = s; best = box; }
          if (s === 0) break;
        }
        obst.push(best);
        el.style.transform = `translate(${Math.round(best.x)}px, ${Math.round(best.y)}px)`;
      }
    }

    /* ---------- layout ---------- */
    function relayout() {
      W = v.w; H = v.h;
      m = vert ? { l: 34, r: 34, t: 36, b: 36 } : { l: 44, r: 48, t: 46, b: 52 };
      const a = along(P(1697, 0)), b = along(P(1818, 0));
      gap = [a, b - a];
      ch.style.setProperty('--gap-a', a + 'px');
      ch.style.setProperty('--gap-w', b - a + 'px');
      E.forEach(buildEdge);
      real.forEach(buildStar);
      resetFilm();
      if (clock != null) advance(clock, true);
      placeLabels();
      render();
    }

    let v = null;
    CR.view(cv, (vv) => { v = vv; relayout(); });
    addEventListener('resize', setMode);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { placeLabels(); render(); });

    /* ---------- the loop ---------- */
    const loop = CR.anim(stage, (dt) => {
      if (running) {
        clock += SPEED * dt;
        advance(Math.min(clock, TEND), false);
        if (clock >= TEND) finish();
      }
      if (!CR.reduced) {
        strayT += dt;
        while (strayT > 0.85) { strayT -= 0.85; spawnStray(); }
      }
      for (let i = strays.length - 1; i >= 0; i--) if ((strays[i].age += dt) > strays[i].life) strays.splice(i, 1);
      flash = Math.max(0, flash - dt * 4);
      render();
      return running || !CR.reduced || flash > 0 || strays.length > 0;
    });
    loop.start();

    /* ---------- controls ---------- */
    bFire.addEventListener('click', fire);
    bWhole.addEventListener('click', whole);
    bReset.addEventListener('click', () => {
      rods.clear();
      clearRun();
      bReset.hidden = true;
      status.textContent = 'Cleared.';
      setLabelMode();
      render();
      loop.start();
    });
    bRods.addEventListener('click', () => {
      rodMode = !rodMode;
      CR.press(bRods, rodMode);
      rodnote.hidden = !rodMode;
      setLabelMode();
      status.textContent = rodMode ? 'Rod mode. Pick a discovery to push a rod in or pull it out.' : 'Rod mode off. Picking a discovery opens its chapter.';
    });
    cv.addEventListener('click', (ev) => {
      const r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      let best = null, bd = 22;
      for (const n of real) { const d = Math.hypot(n.p.x - x, n.p.y - y); if (d < bd) { bd = d; best = n; } }
      if (best) go(best);
    });
    cv.addEventListener('pointermove', (ev) => {
      const r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      cv.style.cursor = real.some((n) => Math.hypot(n.p.x - x, n.p.y - y) < 22) ? 'pointer' : '';
    });
    ro.box.hidden = true;
  };
})();
