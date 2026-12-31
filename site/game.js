{
const M = window.MM, A = window.ART, S = window.SOUND, $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { // progress lives in this browser; the game still works if storage is blocked
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('mazemind.' + k)); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('mazemind.' + k, JSON.stringify(v)); } catch (e) {} return window.NATIVE ? NATIVE.save(k, v) : Promise.resolve(); }
};
const ads = window.Ads, shop = window.Shop; // iPhone app only, see ads.js and shop.js
const onward = f => ads ? ads.next(f) : f(); // leaving the report
let mind = M.newMind(store.get('mind')), run = store.get('run'), best = store.get('best', { score: 0, night: 0 });
let seen = store.get('tips', {}), g = null, mode = 'home', wait = false, after = 0, clock = 0, slow = 0;
let fx = [], shake = 0, still = null, view = { u: 40, ox: 0, oy: 0, w: 0, h: 0, dpr: 1 }, lastBet = '';
const cv = $('cv'), c = cv.getContext('2d');
S.set(store.get('sound', true));

// ---- Fitting the maze to the screen
function fit() {
  if (!g) return;
  const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(3, devicePixelRatio || 1);
  if (!w || !h) return;
  cv.width = w * dpr; cv.height = h * dpr;
  const u = Math.min(w / (M.W + .1), h / (M.H + .1));
  view = { u, w, h, dpr, ox: (w - (M.W - 1) * u) / 2, oy: (h - (M.H - 1) * u) / 2 };
  still = document.createElement('canvas'); still.width = cv.width; still.height = cv.height;
  A.maze(still.getContext('2d'), w, h, g, view.ox, view.oy, u, dpr);
  const G = A.garden(g.night), r = document.documentElement.style;
  r.setProperty('--hedge', G.hedge); r.setProperty('--deep', G.deep);
}
new ResizeObserver(fit).observe($('stage'));
const at = (x, y) => [view.ox + x * view.u, view.oy + y * view.u];

// ---- Screens
function show(m) {
  mode = m; if (ads) ads.home(m === 'home');
  for (const id of ['home', 'report', 'paused']) $(id).hidden = id !== m;
  const playing = m !== 'home';
  $('top').hidden = $('read').hidden = !playing; $('app').classList.toggle('on', playing);
  S.music(m === 'play');
  if (m === 'home') {
    $('play').textContent = run ? 'Continue night ' + run.night : 'Play';
    $('fresh').hidden = !run;
    $('bestLine').textContent = best.score ? 'Best ' + best.score.toLocaleString() + ', night ' + best.night : '';
  }
}
function tip(key, text, big) {
  if (key && seen[key]) return false;
  if (key) { seen[key] = 1; store.set('tips', seen); }
  $('tip').textContent = text; $('tip').style.top = M.pos(g.fox)[1] > 4.5 ? '27%' : '76%'; $('tip').hidden = false; wait = true;
  return true;
}
function startNight(night, carry) {
  g = M.newNight(night, mind, carry); fx = []; lastBet = '';
  store.set('run', run = { night, score: g.score, lives: g.lives, charge: g.charge, again: carry && carry.again });
  show('play'); fit(); hud();
  ready();
}
function ready() {
  const n = g.night;
  if (tip('start', 'Swipe to run. Gather every moonberry, then come back to your den.')) return;
  if (n >= 2 && g.open.some(o => o.includes(2)) && tip('hole', 'Fox holes in the hedge fit you, not the hounds.')) return;
  if (n >= 4 && tip('guard', 'A new hound. Guard waits by the berry you want most.')) return;
  if (n >= 5 && tip('turn', 'The pack is hiding its plans. Now you only see its next bet.')) return;
  if (n >= 7 && tip('hunch', 'Hunch has joined the pack. It runs ahead of you too.')) return;
  if (n >= 8 && tip('number', 'Now you only see how sure they are, not which way. You have to know your own habits.')) return;
  tip('', 'Swipe to run');
}
const TURN = { 0: 'go straight on', 1: 'turn right', 3: 'turn left' };
const WHY = {
  turns: b => 'They expect you to ' + TURN[b.turn] + '. You often do.',
  pattern: () => 'They think you are repeating a pattern.',
  places: () => 'You have gone that way here before.',
  appetite: () => g.berries.length ? 'They think you want the nearest berry.' : 'They think you are running home.',
  nerves: () => 'They think you will run from the nearest hound.'
};
function hud() {
  $('night').textContent = 'Night ' + g.night;
  $('left').textContent = g.berries.length ? g.berries.length + (g.berries.length === 1 ? ' berry left' : ' berries left') : 'Back to the den!';
  $('score').textContent = g.score.toLocaleString();
  const L = $('lives'); L.setAttribute('aria-label', g.lives + ' lives');
  while (L.children.length < 3) { const k = document.createElement('canvas'); k.width = k.height = 102; A.fox(k.getContext('2d'), 51, 66, 104, 0, 1, 1); L.append(k); }
  [...L.children].forEach((k, i) => k.classList.toggle('gone', i >= g.lives));
  $('shadow').style.setProperty('--c', g.charge / 3 * 100 + '%');
  $('shadow').classList.toggle('ready', g.charge >= 3);
  $('shadow').setAttribute('aria-label', g.charge >= 3 ? 'Send your shadow' : 'Shadow charging, ' + g.charge + ' of 3');
}
function readout() {
  const b = g.bet, key = b ? b.n + '.' + b.h + '.' + b.guess + b.p.toFixed(2) : '';
  if (key === lastBet) return;
  lastBet = key;
  const sure = b && b.p >= M.SURE;
  $('bar').classList.toggle('sure', !!sure);
  $('bar').firstElementChild.style.transform = 'scaleX(' + (b ? b.p : 0) + ')';
  $('why').textContent = !b ? 'The pack is watching how you turn.' : !sure ? 'They cannot tell what you will do.'
    : g.sight === 'number' ? Math.round(b.p * 100) + '% sure of your next turn. Which way?' : WHY[b.why](b);
}
{ const k = $('shIcon'); A.fox(k.getContext('2d'), 56, 72, 104, 1, 0, 1, A.SHADOW); }

// ---- What happened this frame
const NAME = { 0: 'goes straight on', 1: 'turns right', 2: 'turns left' };
function habits() {
  const m = mind, sum = m.turns.reduce((a, b) => a + b, 0), k = m.turns.indexOf(Math.max(...m.turns)), pc = a => a[0] / (a[0] + a[1]);
  const rows = [
    ['appetite', 'You go for the nearest berry', pc(m.appetite), 'Skip the closest berry now and then.'],
    ['nerves', 'You run from the nearest hound', pc(m.nerves), 'Try running past a hound that is lost.'],
    ['turns', ['You go straight on', 'You turn right', 'You turn left'][k], m.turns[k] / sum, ['Turn off long paths sooner.', 'Mix in some left turns.', 'Mix in some right turns.'][k]]
  ];
  const edge = r => r[2] - (r[0] === 'turns' ? .4 : .5);
  return { rows, tell: rows.reduce((a, b) => edge(b) > edge(a) ? b : a) };
}
function report(won) {
  const s = g.stats, h = habits(), record = g.score > best.score, was = run; // was: how this night began
  store.set('mind', { turns: mind.turns, pattern: mind.pattern, appetite: mind.appetite, nerves: mind.nerves, w: mind.w });
  if (record) store.set('best', best = { score: g.score, night: g.night });
  if (won) run = { night: g.night + 1, score: g.score, lives: Math.min(3, g.lives + 1), charge: g.charge, again: was.again }; else run = null;
  store.set('run', run);
  $('rTitle').textContent = won ? 'Home safe' : 'The pack got you';
  $('rSum').textContent = 'They guessed ' + s.right + ' of your ' + s.bets + ' turns. You fooled them ' + (s.fooled === 1 ? 'once' : s.fooled + ' times') + '. ' +
    (won ? 'Score ' + g.score.toLocaleString() + '.' : 'You reached night ' + g.night + ' with ' + g.score.toLocaleString() + ' points' + (record ? ', your best yet.' : '.'));
  $('rBars').replaceChildren(...h.rows.map(r => {
    const d = document.createElement('div'), i = document.createElement('i'), a = document.createElement('span'), b = document.createElement('span');
    i.style.transform = 'scaleX(' + r[2] + ')'; a.textContent = r[1]; b.textContent = Math.round(r[2] * 100) + '%';
    if (r === h.tell) d.className = 'tell'; d.append(i, a, b); return d;
  }));
  $('rTip').textContent = h.tell[3];
  $('next').textContent = won ? 'Night ' + (g.night + 1) : 'Run again';
  $('rHelp').textContent = ''; if (ads) ads.roundOver();
  if (shop && !won && !was.again) shop.offer($('rHelp'), 'Try night ' + g.night + ' again', () => startNight(was.night, { ...was, lives: 1, again: true }));
  show('report');
}
function burst(x, y, n, cols) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 1 + Math.random() * 3; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, t: 0, len: .5 + Math.random() * .4, col: cols[i % cols.length], r: .04 + Math.random() * .05 }); } }
const word = (x, y, text, big) => fx.push({ x, y: y - .5, text, big, t: 0, len: 1.2 });
const buzz = p => { if (window.NATIVE) return NATIVE.buzz(p); try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
function happened(e) {
  if (e.type === 'berry') { S.berry(g.total - e.left); burst(e.n % M.W, e.n / M.W | 0, 7, ['#e81f6f', '#ffc4dc']); }
  if (e.type === 'open') { S.open(); word(g.den % M.W, (g.den / M.W | 0) - .2, 'Home!', 1); }
  if (e.type === 'fooled') {
    S.fooled(e.combo); buzz(20); burst(e.at[0], e.at[1], 14, ['#ffd23e', '#ff7a2b', '#fff']);
    word(e.at[0], e.at[1], (e.combo > 1 ? 'Fooled x' + e.combo : 'Fooled') + ' +' + e.pts, 1);
    if (seen.bet) tip('fooled', 'Fooled them! They are lost for a moment. The surer they were, the longer it lasts.');
  }
  if (e.type === 'read') S.read();
  if (e.type === 'charged') { S.charged(); if (seen.fooled) tip('shadow', 'Your shadow is ready. It runs where they expect you to go, so send it and go another way.'); }
  if (e.type === 'shadow') { S.shadow(); buzz(15); }
  if (e.type === 'bitten') { S.fooled(3); burst(e.at[0], e.at[1], 18, ['#5b3f8f', '#8f78c4']); word(e.at[0], e.at[1], 'Only a shadow +150', 1); }
  if (e.type === 'faded') burst(e.at[0], e.at[1], 10, ['#5b3f8f', '#8f78c4']);
  if (e.type === 'caught') { S.caught(); S.music(false); buzz([60, 40, 90]); shake = calm ? 0 : .4; after = 1.3; burst(e.at[0], e.at[1], 20, ['#ff6f1e', '#fff4e6']); word(e.at[0], e.at[1], e.by + ' caught you', 1); }
  if (e.type === 'won') { S.won(); S.music(false); after = 1.1; }
}

// ---- Drawing
function label(x, y, text, bg, ink, size) {
  c.font = '900 ' + size + 'px "Londrina Solid",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + size * .8; x = Math.max(w / 2 + 4, Math.min(view.w - w / 2 - 4, x));
  c.fillStyle = bg; c.beginPath(); c.roundRect(x - w / 2, y - size * .7, w, size * 1.4, size * .7); c.fill();
  c.fillStyle = ink; c.fillText(text, x, y + size * .06);
}
function draw() {
  const { u, dpr } = view, t = calm ? 1 : clock;
  c.setTransform(1, 0, 0, 1, 0, 0); if (still) c.drawImage(still, 0, 0);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (shake > 0) c.translate(Math.sin(clock * 70) * shake * 14, Math.cos(clock * 55) * shake * 9);
  const [dx, dy] = at(g.den % M.W, g.den / M.W | 0);
  A.den(c, dx, dy, u, !g.berries.length, clock);
  const b = g.bet, sure = b && b.p >= M.SURE;
  if (g.state === 'run' && b && g.sight !== 'number') { // the route the pack expects
    let k = 0, on = false;
    for (const r of g.route) {
      if (r.first) on = true;
      if (!on) continue;
      if (g.sight === 'turn' && k >= 3) break;
      for (const q of [.3, .75]) {
        const side = k++ % 2 ? .1 : -.1, [x, y] = at(r.from % M.W + M.DX[r.d] * q + (M.DX[r.d] ? 0 : side), (r.from / M.W | 0) + M.DY[r.d] * q + (M.DY[r.d] ? 0 : side) + .06);
        c.globalAlpha = Math.min(1, sure ? r.p * 1.05 : r.p * .5); A.paw(c, x, y, u * (k < 3 && sure ? .33 : .25), r.d, '#6a2a9c');
      }
    }
    c.globalAlpha = 1;
  }
  for (const n of g.berries) { const [x, y] = at(n % M.W, n / M.W | 0); A.berry(c, x, y + u * .04, u * .95, t); }
  const cast = g.hounds.map(o => { const [x, y] = M.pos(o); return { y, f() {
    const [a, q] = at(x, y), lost = o.fooled && o.stun > 0; A.hound(c, a, q - u * .02, u * .98, M.DX[o.h], M.DY[o.h], g.state === 'run' && !wait ? clock : 1, o.id, lost);
    if (lost) label(a, q - u * .62 + Math.sin(clock * 6) * 2, '?', '#fff', '#2c1b45', u * .34);
  } }; });
  if (g.shadow) { const s = g.shadow, [x, y] = M.pos(s); cast.push({ y, f() { const [a, q] = at(x, y), d = Math.max(0, s.d); c.globalAlpha = Math.min(.92, s.left); A.fox(c, a, q, u * 1.02, M.DX[d], M.DY[d], clock, A.SHADOW); c.globalAlpha = 1; } }); }
  if (g.state !== 'over' || after > .6) {
    const f = g.fox, [x, y] = M.pos(f), d = f.d >= 0 ? f.d : f.h, still = f.d < 0;
    cast.push({ y: y + .01, f() { const [a, q] = at(x, y); if (g.state === 'caught' || g.state === 'over') { c.save(); c.translate(a, q); c.rotate((1.3 - after) * 5); c.translate(-a, -q); }
      A.fox(c, a, q, u * 1.05, still ? 0 : M.DX[d], still ? 1 : M.DY[d], still ? clock * .3 : clock); if (g.state === 'caught' || g.state === 'over') c.restore(); } });
  }
  cast.sort((a, q) => a.y - q.y).forEach(o => o.f());
  if (g.state === 'run' && sure) { // how sure they are, beside the turn
    const d = g.sight === 'number' ? -1 : b.guess, [x, y] = at(b.n % M.W + (d < 0 ? 0 : M.DX[d] * .5), (b.n / M.W | 0) + (d < 0 ? 0 : M.DY[d] * .5));
    label(x, y - u * .46, Math.round(b.p * 100) + '%', '#6a2a9c', '#fff', Math.max(14, u * .32));
  }
  for (const p of fx) {
    const k = p.t / p.len;
    if (p.text) { const [x, y] = at(p.x, p.y - k * .5); c.globalAlpha = Math.min(1, (1 - k) * 3); label(x, Math.max(20, y), p.text, '#ffd23e', '#2c1b45', Math.max(18, u * .42)); }
    else { const [x, y] = at(p.x + p.vx * p.t * .4, p.y + p.vy * p.t * .4 + p.t * p.t * 2); c.globalAlpha = 1 - k; A.oval(c, x, y, p.r * u * 1.5, p.r * u, p.t * 8, p.col); }
  }
  c.globalAlpha = 1;
}

// ---- Loop
let prev = 0, debt = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - prev) / 1000 || 0); prev = now;
  if (mode === 'home') { clock += dt; A.poster($('poster'), calm ? 1 : clock, $('home').querySelector('.copy')); return; }
  if (mode !== 'play' || !g) return;
  clock += dt; shake = Math.max(0, shake - dt);
  if (!wait) { for (const p of fx) p.t += dt; fx = fx.filter(p => p.t < p.len); }
  if (g.state === 'run' && !wait) {
    slow = Math.max(0, slow - dt); debt += dt;
    while (debt >= 1 / 60 && g.state === 'run' && !wait) {
      debt -= 1 / 60; M.tick(g, 1 / 60);
      const ev = g.events.splice(0); ev.forEach(happened); if (ev.length) hud();
      if (g.state === 'run' && g.bet && g.bet.p >= M.SURE && g.sight === 'trail' && g.stats.bets > 1 && !seen.bet)
        tip('bet', 'The paw prints show where the pack bets you will go. Swipe another way to fool them.');
    }
    S.pace(1 + Math.max(0, 3.5 - (g.near || 9)) * .16);
  } else if (g.state !== 'run' && after > 0 && (after -= dt) <= 0) {
    if (g.state === 'caught') { store.set('run', run = { ...run, lives: g.lives, charge: g.charge }); M.revive(g); hud(); S.music(true); tip('', 'Swipe to run'); }
    else report(g.state === 'won');
  }
  readout(); draw();
}
requestAnimationFrame(frame);

// ---- Controls: swipe anywhere, keep the finger down to steer; arrow keys and space on a computer
let sx = 0, sy = 0, finger = null;
function go(d) {
  if (mode !== 'play' || !g || g.state !== 'run') return;
  if (wait) { wait = false; $('tip').hidden = true; debt = 0; }
  M.swipe(g, d);
}
addEventListener('pointerdown', e => { S.wake(); if (mode === 'play' && !timerOn) { S.music(true); timerOn = true; } if (e.target.closest('button')) return; finger = e.pointerId; sx = e.clientX; sy = e.clientY; });
let timerOn = false;
addEventListener('pointermove', e => {
  if (e.pointerId !== finger || mode !== 'play') return;
  const x = e.clientX - sx, y = e.clientY - sy;
  if (Math.max(Math.abs(x), Math.abs(y)) < 20) return;
  go(Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : (y > 0 ? 2 : 0)); sx = e.clientX; sy = e.clientY;
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId === finger) finger = null; });
document.addEventListener('touchmove', e => { if (mode === 'play') e.preventDefault(); }, { passive: false });
const shadow = () => { if (mode === 'play' && !wait && M.sendShadow(g)) { g.events.splice(0).forEach(happened); hud(); } };
const KEYS = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
addEventListener('keydown', e => {
  if (mode !== 'play') return;
  if (e.code in KEYS) { e.preventDefault(); go(KEYS[e.code]); }
  if (e.code === 'Space') { e.preventDefault(); shadow(); }
  if (e.code === 'Escape') pause();
});
const pause = () => { if (mode === 'play' && g.state === 'run') show('paused'); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
$('shadow').addEventListener('pointerdown', shadow);
$('shadow').addEventListener('click', e => { if (!e.detail) shadow(); });
$('pause').onclick = pause;
$('resume').onclick = () => { show('play'); if (!wait) tip('', 'Swipe to run'); };
$('play').onclick = () => { S.wake(); run ? startNight(run.night, run) : startNight(1); };
$('fresh').onclick = () => { S.wake(); startNight(1); };
$('next').onclick = () => { S.wake(); onward(() => run ? startNight(run.night, run) : startNight(1)); };
$('rHome').onclick = () => onward(() => show('home')); $('quit').onclick = () => show('home');
$('forget').onclick = e => { mind = M.newMind(); store.set('mind', null); if (g) { g.mind = mind; } e.target.textContent = 'They have forgotten you'; setTimeout(() => e.target.textContent = 'Make the pack forget me', 2000); };
const soundText = () => { for (const id of ['sound', 'pSound']) $(id).textContent = S.on ? 'Sound on' : 'Sound off'; };
$('sound').onclick = $('pSound').onclick = () => { S.wake(); S.set(!S.on); store.set('sound', S.on); soundText(); };
if (shop) { const state = store.get('shop', {}); shop.start({ state, keep: () => store.set('shop', state) }); }
soundText(); show('home');
if (document.fonts) document.fonts.load('900 20px "Londrina Solid"').catch(() => {});
window.MAZE = { get g() { return g; }, get wait() { return wait; }, get mode() { return mode; }, go }; // for tools/test.js
}
