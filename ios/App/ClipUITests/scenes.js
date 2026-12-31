// What the tests play. ScenesTests.swift runs this on the iPhone and tools/clip-scenes.js runs it in a browser, and the pictures must match.
// A scene with "end" is only played, to see that the demo can be finished.
var SIZE = [370, 610], T = 0, ops, luck = 7;
Math.random = () => (luck = luck * 16807 % 2147483647) / 2147483647;      // the same "chance" everywhere
var go = (seconds, bot) => { for (let i = 0; i < seconds * 60; i++) { T += 1 / 60; if (bot) bot(); ops = Clip.frame(T); } };
var until = (done, bot, most = 120) => { for (let i = 0; i < most * 60 && !done(); i++) go(1 / 60, bot); };
var play = i => { if (!i) Clip.resize(...SIZE); luck = 7; scenes[i].run(); return ops; };
var DIRS = ['up', 'right', 'down', 'left'];
var bot = () => { // runs for the berries, keeps away from the hounds and goes against a sure guess
  const g = Clip.G, f = g.fox; if (g.state !== 'run') return; if (Clip.bubble) return Clip.act(DIRS[[0, 1, 2, 3].find(d => g.open[f.n][d])]);
  const n = f.d >= 0 ? MM.step(f.n, f.d) : f.n, h = f.d >= 0 ? f.d : f.h, goals = g.berries.length ? g.berries : [g.den]; let b = -1, bs = -1e9;
  for (let d = 0; d < 4; d++) {
    if (!g.open[n][d] || d === MM.back(h)) continue; const m = MM.step(n, d), near = Math.min(...g.hounds.map(o => o.stun > 0 ? 6 : g.dist[o.n][m]));
    const s = -Math.min(...goals.map(q => g.dist[q][m])) + Math.min(near, 4) * 2.2 - (near < 2 ? 12 : 0) + (g.bet && g.bet.p >= MM.SURE && g.bet.guess !== d ? 4 : 0); if (s > bs) { bs = s; b = d; }
  }
  if (b >= 0 && f.want !== b) Clip.act(DIRS[b]); if (g.charge >= 3) Clip.act('shadow');
};
var scenes = [
  { name: 'Start', run() { go(.5); } },
  { name: 'The bet', run() { until(() => Clip.bubble.startsWith('The paw'), bot); } },
  { name: 'Fooled', run() { until(() => Clip.G.hounds.some(o => o.fooled), bot); go(.2); } },
  { name: 'The whole night', end: 'Home safe', run() { until(() => UI.end, bot); } },
  { name: 'Losing', end: 'They got you', run() { Clip.act('again'); until(() => UI.end, () => { if (Clip.bubble) Clip.act(DIRS[[0, 1, 2, 3].find(d => Clip.G.open[Clip.G.fox.n][d])]); }); } },
];
