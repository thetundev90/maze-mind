// Maze Mind rules. No drawing in here, so tools/sim.js can play thousands of nights in Node.
(function (root) {
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // up, right, down, left
  const W = 7, H = 10, N = W * H;
  const back = d => (d + 2) % 4;
  const step = (n, d) => {
    const x = n % W + DX[d], y = (n / W | 0) + DY[d];
    return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x;
  };
  const SURE = 0.62; // from here on the pack commits to its guess
  const HABITS = ['turns', 'pattern', 'places', 'appetite', 'nerves'];

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // ---- Maze: open[n][d] is 0 hedge, 1 path, 2 fox hole (too small for hounds)
  function bfs(open, from, max) {
    const dist = new Array(N).fill(999), q = [from];
    dist[from] = 0;
    for (let i = 0; i < q.length; i++) for (let d = 0; d < 4; d++) {
      const o = open[q[i]][d];
      if (!o || o > max) continue;
      const m = step(q[i], d);
      if (dist[m] === 999) { dist[m] = dist[q[i]] + 1; q.push(m); }
    }
    return dist;
  }
  function makeMaze(night) {
    const r = rng(night * 7919 + 13);
    const open = Array.from({ length: N }, () => [0, 0, 0, 0]);
    const cut = (n, d, v) => { open[n][d] = v; open[step(n, d)][back(d)] = v; };
    const seen = new Set([0]), stack = [0];
    while (stack.length) {
      const n = stack[stack.length - 1];
      const ds = [0, 1, 2, 3].filter(d => step(n, d) >= 0 && !seen.has(step(n, d)));
      if (!ds.length) { stack.pop(); continue; }
      const d = ds[r() * ds.length | 0];
      cut(n, d, 1); seen.add(step(n, d)); stack.push(step(n, d));
    }
    const deg = n => open[n].filter(v => v === 1).length;
    const closed = n => [0, 1, 2, 3].filter(d => step(n, d) >= 0 && !open[n][d]);
    for (let n = 0; n < N; n++) if (deg(n) === 1) { // no dead ends: always a way out
      const c = closed(n).sort((a, b) => deg(step(n, a)) - deg(step(n, b)) || r() - .5);
      cut(n, c[0], 1);
    }
    for (let i = 0; i < 9; i++) { // extra loops where the walk around is long
      const n = r() * N | 0, c = closed(n);
      if (c.length && deg(n) < 4) { const d = c[r() * c.length | 0]; if (bfs(open, n, 1)[step(n, d)] > 4) cut(n, d, 1); }
    }
    let holes = night < 2 ? 0 : night < 5 ? 1 : 2;
    for (let i = 0; i < 300 && holes; i++) {
      const n = r() * N | 0, c = closed(n);
      if (!c.length) continue;
      const d = c[r() * c.length | 0];
      if (bfs(open, n, 1)[step(n, d)] > 6 && !open[n].includes(2)) { cut(n, d, 2); holes--; }
    }
    const den = (H - 1) * W + (W >> 1);
    const berries = [], far = bfs(open, den, 1);
    const want = Math.min(12, 6 + night);
    while (berries.length < want) { // spread out, with a little chance
      let best = -1, bs = -1;
      for (let n = 0; n < N; n++) {
        if (n === den || far[n] < 3 || berries.includes(n)) continue;
        let m = 6;
        for (const b of berries) m = Math.min(m, Math.abs(b % W - n % W) + Math.abs((b / W | 0) - (n / W | 0)));
        const s = m + r() * 1.6;
        if (s > bs) { bs = s; best = n; }
      }
      berries.push(best);
    }
    return { open, den, berries };
  }

  // ---- The pack's mind: five simple observers whose votes count more the more often they are right
  function newMind(saved) {
    const m = {
      turns: [1, 1, 1], pattern: {}, places: {},
      appetite: [1, 1], nerves: [1, 1],
      w: { turns: .2, pattern: .2, places: .2, appetite: .2, nerves: .2 }, last: [0, 0]
    };
    if (saved) for (const k of ['turns', 'pattern', 'appetite', 'nerves', 'w']) if (saved[k]) m[k] = saved[k];
    m.places = {};
    return m;
  }
  const rel = (h, d) => (d - h + 4) % 4; // 0 straight on, 1 right, 3 left
  const ri = (h, d) => [0, 1, 0, 2][rel(h, d)];
  const norm = a => { const s = a.reduce((x, y) => x + y, 0); return a.map(x => x / s); };
  const favour = (scores, p) => { // the best-scoring exits share p, the others share the rest
    const top = Math.max(...scores), k = scores.filter(s => s === top).length, n = scores.length;
    if (k === n) return scores.map(() => 1 / n);
    return scores.map(s => s === top ? p / k : (1 - p) / (n - k));
  };

  function exitsOf(g, n, h) {
    const e = [];
    for (let d = 0; d < 4; d++) if (g.open[n][d] && d !== back(h)) e.push(d);
    return e;
  }
  function think(g, n, h, last, dBerry, dHound) {
    const ex = exitsOf(g, n, h), m = g.mind;
    if (ex.length < 2) return { ex, p: ex.map(() => 1), votes: null };
    const pat = m.pattern[last.join('')] || [0, 0, 0], pl = m.places[n * 4 + h] || [0, 0, 0, 0];
    const v = {
      turns: norm(ex.map(d => m.turns[ri(h, d)])),
      pattern: norm(ex.map(d => pat[ri(h, d)] + .7)),
      places: norm(ex.map(d => pl[d] + .25)),
      appetite: favour(ex.map(d => -dBerry[step(n, d)]), m.appetite[0] / (m.appetite[0] + m.appetite[1])),
      nerves: favour(ex.map(d => dHound[step(n, d)]), m.nerves[0] / (m.nerves[0] + m.nerves[1]))
    };
    // observers that see a clear habit speak louder than ones that shrug
    const loud = {}; let tot = 0;
    for (const k of HABITS) { loud[k] = m.w[k] * (.15 + Math.max(...v[k]) - 1 / ex.length); tot += loud[k]; }
    const p = ex.map((_, i) => HABITS.reduce((s, k) => s + loud[k] / tot * v[k][i], 0));
    return { ex, p, votes: v, loud };
  }
  function learn(g, bet, d) {
    const m = g.mind, i = bet.ex.indexOf(d), { h, n, votes: v } = bet, fade = (a, f) => a.forEach((x, j) => a[j] = x * f);
    let tot = 0;
    for (const k of HABITS) { m.w[k] *= Math.pow(Math.max(.05, v[k][i]), .5); tot += m.w[k]; }
    for (const k of HABITS) m.w[k] = .9 * m.w[k] / tot + .02;
    fade(m.turns, .95); m.turns[ri(h, d)] += 1;
    const key = m.last.join(''), pat = m.pattern[key] = m.pattern[key] || [0, 0, 0];
    fade(pat, .85); pat[ri(h, d)] += 1;
    const pl = m.places[n * 4 + h] = m.places[n * 4 + h] || [0, 0, 0, 0];
    fade(pl, .7); pl[d] += 1;
    for (const [k, s] of [['appetite', bet.sBerry], ['nerves', bet.sHound]]) {
      const top = Math.max(...s);
      if (s.every(x => x === top)) continue;
      fade(m[k], .93); m[k][s[i] === top ? 0 : 1] += 1;
    }
    m.last = [m.last[1], ri(h, d)];
  }

  // ---- A night
  const PACK = [
    { kind: 'nose', name: 'Nose', v: 2.75 },   // follows the trail you really left
    { kind: 'guess', name: 'Guess', v: 3.0 },  // runs to where it thinks you will be
    { kind: 'guard', name: 'Guard', v: 2.6 },  // waits by the berry you want
    { kind: 'guess', name: 'Hunch', v: 2.75 }
  ];
  const packFor = night => night < 4 ? [0, 1] : night < 7 ? [0, 1, 2] : [0, 1, 2, 3];
  // How much of its guess the pack lets you see
  const sightFor = night => night < 5 ? 'trail' : night < 8 ? 'turn' : 'number';

  function newNight(night, mind, carry) {
    const mz = makeMaze(night);
    const g = Object.assign({
      night, mind, open: mz.open, den: mz.den, berries: mz.berries.slice(), total: mz.berries.length,
      sight: sightFor(night), time: 0, score: 0, lives: 3, charge: 3, combo: 0, state: 'run',
      stats: { bets: 0, right: 0, fooled: 0, best: 0 }, events: [], rand: rng(night * 31 + 7)
    }, carry || {});
    g.mind.places = {}; g.mind.last = [0, 0];
    g.fox = {}; g.hounds = packFor(night).map(i => Object.assign({ id: i }, PACK[i]));
    // hound distances never change, so work them all out once
    g.dist = Array.from({ length: N }, (_, n) => bfs(g.open, n, 1));
    place(g);
    return g;
  }
  function place(g) {
    g.fox = { n: g.den, d: -1, h: 0, t: 0, want: -1, wantAge: 0 };
    const starts = [0, W - 1, W >> 1, 3 * W];
    g.hounds.forEach((o, i) => Object.assign(o, { n: starts[i], d: -1, t: 0, stun: .6 + i * .5, fooled: false, target: -1, h: 2 }));
    g.trail = [g.den]; g.shadow = null; g.combo = 0; g.life = 0;
    foresee(g);
  }
  const pos = o => [o.n % W + (o.d >= 0 ? DX[o.d] * o.t : 0), (o.n / W | 0) + (o.d >= 0 ? DY[o.d] * o.t : 0)];
  const say = (g, type, x) => g.events.push(Object.assign({ type }, x));

  // Work out the bet at the next junction, and the whole route the pack expects
  function foresee(g, long) {
    const f = g.fox;
    let n = f.d >= 0 ? step(f.n, f.d) : f.n, h = f.d >= 0 ? f.d : f.h;
    const goals = g.berries.length ? g.berries : [g.den];
    const dBerry = new Array(N).fill(999), dHound = new Array(N).fill(999);
    for (const b of goals) { const q = g.dist[b]; for (let i = 0; i < N; i++) dBerry[i] = Math.min(dBerry[i], q[i]); }
    for (const o of g.hounds) { const q = g.dist[o.n]; for (let i = 0; i < N; i++) dHound[i] = Math.min(dHound[i], q[i]); }
    g.bet = null; g.route = [];
    if (f.d >= 0) g.route.push({ from: f.n, d: f.d, n, p: 1 });
    let p = 1, last = g.mind.last.slice();
    for (let i = 0; i < (long || 11) && (p > .12 || long); i++) {
      const t = think(g, n, h, last, dBerry, dHound);
      let k = 0;
      t.p.forEach((x, j) => { if (x > t.p[k]) k = j; });
      const d = t.ex[k];
      if (t.votes) {
        if (!g.bet) {
          let why = HABITS[0];
          for (const q of HABITS) if (t.loud[q] * t.votes[q][k] > t.loud[why] * t.votes[why][k]) why = q;
          g.bet = { n, h, ex: t.ex, votes: t.votes, guess: d, p: t.p[k], why, turn: rel(h, d),
            sBerry: t.ex.map(e => -dBerry[step(n, e)]), sHound: t.ex.map(e => dHound[step(n, e)]) };
        }
        p *= t.p[k]; last = [last[1], ri(h, d)];
      }
      g.route.push({ from: n, d, n: step(n, d), p, first: g.bet && g.bet.n === n && g.bet.guess === d });
      h = d; n = step(n, d);
    }
  }

  function leave(g, d) { // the fox sets off from a node: this is where a guess is right or wrong
    const f = g.fox, b = g.bet;
    if (b && b.n === f.n && b.h === f.h && d !== back(f.h)) {
      g.stats.bets++;
      const right = d === b.guess, sure = b.p >= SURE;
      if (right) { g.stats.right++; if (sure && g.combo) { g.combo = 0; say(g, 'read'); } }
      else if (sure) {
        g.combo++; g.stats.fooled++; g.stats.best = Math.max(g.stats.best, g.combo);
        const pts = Math.round((b.p - .57) * 65) * 10 * Math.min(5, g.combo);
        g.score += pts;
        if (g.charge < 3) { g.charge = Math.min(3, g.charge + (b.p >= .8 ? 2 : 1)); if (g.charge === 3) say(g, 'charged'); }
        for (const o of g.hounds) if (o.kind !== 'nose') { o.stun = Math.max(o.stun, Math.min(3.2, .5 + (b.p - .5) * 6.5)); o.fooled = true; }
        say(g, 'fooled', { pts, p: b.p, combo: g.combo, at: pos(f) });
      }
      learn(g, b, d);
    }
    f.d = d; f.h = d; f.t = 0;
    foresee(g);
  }
  function arrive(g) {
    const f = g.fox;
    g.trail.push(f.n); if (g.trail.length > 16) g.trail.shift();
    const i = g.berries.indexOf(f.n);
    if (i >= 0) {
      g.berries.splice(i, 1); g.score += 50;
      say(g, 'berry', { n: f.n, left: g.berries.length });
      if (!g.berries.length) say(g, 'open');
    } else if (!g.berries.length && f.n === g.den) { g.score += 200 + 50 * g.night; g.state = 'won'; say(g, 'won'); }
  }
  function moveFox(g, dt) {
    const f = g.fox;
    if (f.d >= 0 && f.want === back(f.d)) { // turn round at any point
      f.n = step(f.n, f.d); f.d = f.h = f.want; f.t = 1 - f.t; f.want = -1; foresee(g);
    }
    if (f.d < 0) {
      if (f.want >= 0 && g.open[f.n][f.want]) { const w = f.want; f.want = -1; leave(g, w); } else return;
    }
    f.t += dt * 3.45;
    if (f.t >= 1) {
      const over = f.t - 1, d = f.d;
      f.n = step(f.n, d); f.t = 0; f.d = -1; f.h = d;
      arrive(g);
      if (g.state !== 'run') return;
      if (f.want >= 0 && g.open[f.n][f.want]) { const w = f.want; f.want = -1; leave(g, w); }
      else if (g.open[f.n][d] === 1) { if (f.want >= 0 && ++f.wantAge > 2) f.want = -1; leave(g, d); }
      else { foresee(g); return; }
      f.t = over;
    }
  }
  function aim(g, o) {
    const f = g.fox, sh = g.shadow, ahead = f.d >= 0 ? step(f.n, f.d) : f.n;
    if (sh) return sh.d >= 0 ? step(sh.n, sh.d) : sh.n;
    const D = g.dist[o.n];
    if (o.kind === 'nose') {
      const i = g.trail.lastIndexOf(o.n);
      if (i >= 0) return i < g.trail.length - 1 ? g.trail[i + 1] : ahead;
      return g.trail.reduce((b, n) => D[n] <= D[b] ? n : b, g.trail[0]);
    }
    if (D[f.n] <= 1) return ahead;
    if (o.kind === 'guard') {
      const goals = g.berries.length ? g.berries : [g.den], q = g.dist[ahead];
      const t = goals.reduce((b, n) => q[n] < q[b] ? n : b, goals[0]);
      return D[t] === 0 || D[ahead] < 4 ? ahead : t;
    }
    let t = ahead, best = 0; // first place on the expected route where it can get ahead of the fox
    for (let i = 0; i < g.route.length; i++) {
      const r = g.route[i];
      if (r.p < (o.id === 3 ? .3 : .2)) break;
      best = i; t = r.n;
      if (D[t] / o.v <= (i + 1 - f.t) / 3.45) break;
    }
    return t === o.n ? (best ? g.route[best - 1].n : ahead) : t;
  }
  function moveHound(g, o, dt) {
    if (o.stun > 0) { o.stun -= dt; if (o.stun <= 0) o.fooled = false; return; }
    if (o.d < 0) {
      const t = o.target = aim(g, o), D = g.dist[t];
      let best = -1, bs = 1e9;
      for (let d = 0; d < 4; d++) {
        if (g.open[o.n][d] !== 1) continue;
        const m = step(o.n, d);
        let s = D[m] + (d === back(o.h) ? 1.5 : 0);
        for (const q of g.hounds) if (q !== o && (q.d >= 0 ? step(q.n, q.d) : q.n) === m) s += 1.2; // spread out
        if (s < bs) { bs = s; best = d; }
      }
      o.d = o.h = best; o.t = 0;
    }
    const wake = Math.min(1.08, .75 + g.night * .028) + Math.min(.1, g.life * .0016);
    o.t += dt * o.v * wake;
    if (o.t >= 1) { o.n = step(o.n, o.d); o.d = -1; o.t = 0; }
  }
  function sendShadow(g) {
    if (g.charge < 3 || g.shadow || g.state !== 'run') return false;
    const f = g.fox;
    foresee(g, 18);
    g.shadow = { n: f.n, d: f.d, t: f.t, path: g.route.slice(f.d >= 0 ? 1 : 0), left: 4.6 };
    g.charge = 0; foresee(g); say(g, 'shadow');
    return true;
  }
  function moveShadow(g, dt) {
    const s = g.shadow;
    if (!s) return;
    s.left -= dt;
    if (s.d < 0) { const r = s.path.shift(); if (r) { s.d = r.d; s.t = 0; } else s.left = 0; }
    if (s.d >= 0) { s.t += dt * 3.6; if (s.t >= 1) { s.n = step(s.n, s.d); s.d = -1; s.t = 0; } }
    const [x, y] = pos(s);
    for (const o of g.hounds) {
      const [a, b] = pos(o);
      if (o.stun <= 0 && Math.hypot(a - x, b - y) < .5) {
        for (const q of g.hounds) { const [c, e] = pos(q); if (Math.hypot(c - x, e - y) < 1.6) { q.stun = 2.6; q.fooled = true; } }
        g.score += 150; g.shadow = null; say(g, 'bitten', { at: [x, y] }); return;
      }
    }
    if (s.left <= 0) { g.shadow = null; say(g, 'faded', { at: [x, y] }); }
  }
  function tick(g, dt) {
    if (g.state !== 'run') return;
    g.time += dt; g.life += dt;
    moveFox(g, dt); if (g.state !== 'run') return;
    moveShadow(g, dt);
    const [x, y] = pos(g.fox);
    let near = 99;
    for (const o of g.hounds) {
      moveHound(g, o, dt);
      const [a, b] = pos(o), q = Math.hypot(a - x, b - y);
      near = Math.min(near, q);
      if (q < .42 && o.stun <= 0) {
        g.lives--; g.state = g.lives > 0 ? 'caught' : 'over';
        say(g, 'caught', { by: o.name, at: [x, y] }); return;
      }
    }
    g.near = near;
  }
  const swipe = (g, d) => { g.fox.want = d; g.fox.wantAge = 0; };
  const revive = g => { place(g); g.state = 'run'; };

  const api = { W, H, N, DX, DY, SURE, HABITS, PACK, back, step, rel, newMind, newNight, tick, swipe, sendShadow, revive, pos, exitsOf, packFor, sightFor, makeMaze, rng };
  if (typeof module !== 'undefined') module.exports = api; else root.MM = api;
})(this);
