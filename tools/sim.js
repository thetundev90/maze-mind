// Plays many nights with different kinds of player, to check that the pack really learns and the game is fair.
// Run: node tools/sim.js
const M = require('../site/engine.js');
const runs = +process.argv[2] || 60;
const NMAX = 8;
// Danger-aware bot. style: habit = nearest berry always; trick = goes against a sure guess when it is safe; coin = random safe turn
function choose(g, style, r) {
  const f = g.fox, n = f.d >= 0 ? M.step(f.n, f.d) : f.n, h = f.d >= 0 ? f.d : f.h;
  const goals = g.berries.length ? g.berries : [g.den];
  let best = -1, bs = -1e9;
  for (let d = 0; d < 4; d++) {
    if (!g.open[n][d]) continue;
    const m = M.step(n, d);
    let s = -Math.min(...goals.map(b => g.dist[b][m]));
    if (style === 'coin') s = r() * 6;
    if (d === M.back(h)) s -= 5;
    for (const o of g.hounds) {
      if (o.stun > .8) continue;
      const on = o.d >= 0 ? M.step(o.n, o.d) : o.n, q = Math.min(g.dist[on][m], g.dist[o.n][m]);
      if (style === 'blind') { if (q < 1) s -= 20; }
      else s -= q < 1 ? 60 : q < 2 ? 30 : q < 3 ? 9 : 0;
    }
    if (style === 'trick' && g.bet && g.bet.n === n && g.bet.p >= M.SURE && d !== g.bet.guess && d !== M.back(h)) s += 7;
    if (s > bs) { bs = s; best = d; }
  }
  return best;
}
for (const style of ['blind', 'habit', 'coin', 'trick']) {
  let bets = 0, right = 0, fooled = 0, sum = 0, score = 0, timeout = 0; const reach = Array(NMAX + 1).fill(0), secs = [];
  for (let i = 0; i < runs; i++) {
    const r = M.rng(i + 1), mind = M.newMind(); let night = 1, carry = {}, g;
    for (;;) {
      g = M.newNight(night, mind, carry); reach[night]++;
      let last = '', lag = 0;
      while (g.state === 'run' || g.state === 'caught') {
        if (g.state === 'caught') M.revive(g);
        const key = g.fox.n + '.' + g.fox.d;
        if (key !== last) { last = key; lag = .06 + r() * .12; } // human-ish reaction time
        if (lag > 0 && (lag -= 1 / 60) <= 0 || g.fox.d < 0) M.swipe(g, choose(g, style, r));
        if (style === 'trick' && g.charge === 3 && g.near < 2 && !g.shadow) M.sendShadow(g);
        M.tick(g, 1 / 60); g.events.length = 0;
        if (g.time > 240) { timeout++; g.state = 'over'; }
      }
      bets += g.stats.bets; right += g.stats.right; fooled += g.stats.fooled;
      if (g.state === 'won') secs.push(g.time);
      if (g.state !== 'won' || night === NMAX) break;
      carry = { score: g.score, lives: Math.min(3, g.lives + 1), charge: g.charge }; night++;
    }
    sum += night; score += g.score;
  }
  secs.sort((a, b) => a - b);
  console.log(style.padEnd(6), 'pack right', (right / bets * 100).toFixed(0) + '%', '| fooled/run', (fooled / runs).toFixed(1), '| mean last night', (sum / runs).toFixed(1),
    '| score', Math.round(score / runs), '| median night', (secs[secs.length >> 1] || 0).toFixed(0) + 's', '| timeouts', timeout, '| reached', reach.slice(1).join(' '));
}
