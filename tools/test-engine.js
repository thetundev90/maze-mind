// Quick checks of the rules, with no browser. node tools/test-engine.js
const M = require('../site/engine.js'), assert = require('assert');
const test = (name, f) => { f(); console.log('ok  ', name); };
test('every maze can be finished, has no dead ends, and berries stay off the den', () => {
  for (let night = 1; night <= 60; night++) {
    const g = M.newNight(night, M.newMind());
    for (let n = 0; n < M.N; n++) { assert(g.dist[g.den][n] < 999); assert(g.open[n].filter(v => v === 1).length >= 2); }
    assert(!g.berries.includes(g.den)); assert.equal(new Set(g.berries).size, g.total);
  }
});
const play = (steer, secs, seed) => { const g = M.newNight(1, M.newMind()), r = M.rng(seed); g.hounds = []; g.berries = []; let last = '';
  const berry = [0]; g.berries = berry.slice(); // one berry far away keeps the night going
  for (let i = 0; i < secs * 60; i++) { if (!g.berries.length) g.berries = [i % 2 ? 0 : 6]; const k = g.fox.n + '.' + g.fox.d; if (k !== last || g.fox.d < 0) { last = k; M.swipe(g, steer(g, r)); } M.tick(g, 1 / 60); g.state = 'run'; } return g; };
const next = g => { const f = g.fox, n = f.d >= 0 ? M.step(f.n, f.d) : f.n; return M.exitsOf(g, n, f.d >= 0 ? f.d : f.h); };
test('the pack learns a player who always keeps right, and cannot read a random one', () => {
  const right = play(g => { const f = g.fox, h = f.d >= 0 ? f.d : f.h, e = next(g); return [1, 0, 3].map(t => (h + t) % 4).find(d => e.includes(d)); }, 120, 1);
  const coin = play((g, r) => { const e = next(g); return e[r() * e.length | 0]; }, 120, 2);
  const a = right.stats.right / right.stats.bets, b = coin.stats.right / coin.stats.bets;
  console.log('     habit ' + Math.round(a * 100) + '%, random ' + Math.round(b * 100) + '%'); assert(a > .85); assert(b < .62);
});
test('the shadow needs a full charge and uses it up', () => {
  const g = M.newNight(1, M.newMind()); assert(M.sendShadow(g)); assert.equal(g.charge, 0); assert(!M.sendShadow(g));
});
