// The Maze Mind demo: the first night, with fewer berries. The pack really learns how you turn, as in the full game.
// The rules come from site/engine.js, the drawings from site/art.js and the sounds from site/sound.js.
{
const M = MM, A = ART, S = SOUND, INK = '#2c1b45', STRIP = 96, BERRIES = 5, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
S.tone = (f, len, o = {}) => native.tone(f, o.to || f, len, o.type || 'triangle', o.vol || .2, o.wait || 0);
let W = 0, H = 0, u = 40, OX = 0, OY = 0, clock = 0, last = 0, debt = 0, g = null, still = null, fx = [], shake = 0, after = 0, seen = {}, bubble = '', shown = '', ended = '';
const at = (x, y) => [OX + x * u, OY + y * u];

function start(fresh) {
  g = M.newNight(1, M.newMind()); g.berries = g.berries.slice(0, BERRIES); g.total = BERRIES; g.charge = 1; ended = ''; fx = []; after = 0;
  if (!fresh) seen = { start: 1, bet: 1, fooled: 1 };
  M.revive(g); paint(); say('', fresh ? 'Swipe to run. Gather the berries, then come back to your den.' : 'Swipe to run'); tell();
}
function say(key, text) { if (key && seen[key]) return; if (key) seen[key] = 1; bubble = text; tell(); } // the game waits for a swipe
const TURN = { 0: 'go straight on', 1: 'turn right', 3: 'turn left' };
const WHY = { turns: b => `They expect you to ${TURN[b.turn]}. You often do.`, pattern: () => 'They think you are repeating a pattern.', places: () => 'You have gone that way here before.', appetite: () => g.berries.length ? 'They think you want the nearest berry.' : 'They think you are running home.', nerves: () => 'They think you will run from the nearest hound.' };
const sure = () => g.bet && g.bet.p >= M.SURE;
function tell() {
  const n = g.berries.length, s = { left: n ? String(n) : 'Home!', leftText: n ? n === 1 ? 'berry left' : 'berries left' : 'Back to your den', right: g.lives === 1 ? '1 life' : `${g.lives} lives`, tip: !g.bet ? 'The hounds are watching how you turn.' : sure() ? WHY[g.bet.why](g.bet) : 'They cannot tell what you will do.' };
  const w = W / 3, h = (H - STRIP) / 3;
  s.buttons = [['up', 'Run up', w, 0], ['left', 'Run left', 0, h], ['right', 'Run right', w * 2, h], ['down', 'Run down', w, h * 2]].map(([id, label, x, y]) => ({ id, label, x, y, w, h }));
  s.buttons.push({ id: 'shadow', label: g.charge >= 3 ? 'Send your shadow' : `Shadow charging, ${g.charge} of 3`, ...spot() });
  if (ended) {
    const t = g.stats, times = t.fooled === 1 ? 'once' : `${t.fooled} times`;
    s.end = ended === 'won' ? { title: 'Home safe', stars: 1 + (g.lives === 3 ? 1 : 0) + (t.fooled >= 3 ? 1 : 0), line: `They guessed ${t.right} of your ${t.bets} turns. You fooled them ${times}.`, pitch: 'In the full game the pack remembers your habits, and two more hounds join the hunt.', share: `These hounds guessed ${t.right} of my ${t.bets} turns. Can you surprise them?` }
      : { title: 'They got you', line: `They guessed ${t.right} of your ${t.bets} turns. Turn where the paw prints do not go.` };
  }
  const text = JSON.stringify(s); if (text !== shown) native.ui(shown = text);
}
const burst = (x, y, n, cols) => { if (!calm) for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 1 + Math.random() * 3; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, t: 0, len: .5 + Math.random() * .4, col: cols[i % cols.length], r: .04 + Math.random() * .05 }); } };
const word = (x, y, text) => fx.push({ x, y: y - .5, text, t: 0, len: 1.2 });
function happened(e) {
  if (e.type === 'berry') { S.berry(g.total - e.left); native.buzz('light'); burst(e.n % M.W, e.n / M.W | 0, 7, ['#e81f6f', '#ffc4dc']); }
  if (e.type === 'open') { S.open(); word(g.den % M.W, (g.den / M.W | 0) - .2, 'Home!'); }
  if (e.type === 'fooled') { S.fooled(e.combo); native.buzz('heavy'); burst(e.at[0], e.at[1], 14, ['#ffd23e', '#ff7a2b', '#ffffff']); word(e.at[0], e.at[1], e.combo > 1 ? 'Fooled x' + e.combo : 'Fooled!'); if (seen.bet) say('fooled', 'Fooled them! They are lost for a moment. The surer they were, the longer it lasts.'); }
  if (e.type === 'read') S.read();
  if (e.type === 'charged') { S.charged(); say('shadow', 'Your shadow is ready. Tap it to send it where they expect you, then go another way.'); }
  if (e.type === 'shadow') { S.shadow(); native.buzz('heavy'); }
  if (e.type === 'bitten') { S.fooled(3); burst(e.at[0], e.at[1], 18, ['#5b3f8f', '#8f78c4']); word(e.at[0], e.at[1], 'Only a shadow!'); }
  if (e.type === 'faded') burst(e.at[0], e.at[1], 10, ['#5b3f8f', '#8f78c4']);
  if (e.type === 'caught') { S.caught(); native.buzz('error'); shake = calm ? 0 : .4; after = 1.3; burst(e.at[0], e.at[1], 20, ['#ff6f1e', '#fff4e6']); word(e.at[0], e.at[1], e.by + ' caught you'); }
  if (e.type === 'won') { S.won(); native.buzz('success'); after = 1.1; }
}
function step(dt) {
  clock += dt; shake = Math.max(0, shake - dt);
  if (!bubble) { for (const p of fx) p.t += dt; fx = fx.filter(p => p.t < p.len); }
  if (g.state === 'run' && !bubble) {
    debt += dt;
    while (debt >= 1 / 60 - 1e-6 && g.state === 'run' && !bubble) {
      debt -= 1 / 60; M.tick(g, 1 / 60); g.events.splice(0).forEach(happened);
      if (g.state === 'run' && sure() && g.stats.bets > 1 && !seen.bet) say('bet', 'The paw prints show where the hounds bet you will go. Swipe another way to fool them.');
    }
    tell();
  } else if (g.state !== 'run' && after > 0 && (after -= dt) <= 0) {
    if (g.state === 'caught') { M.revive(g); say('', g.lives === 1 ? 'Last life. Swipe to run' : 'Swipe to run'); } else ended = g.state === 'won' ? 'won' : 'lost';
    tell();
  }
}

// ---- drawing
const spot = () => ({ x: W - 84, y: H - 84, w: 84, h: 84 });
function resize(w, h) {
  W = w; H = h; u = Math.min(W / (M.W + .1), (H - STRIP) / (M.H + .1)); OX = (W - (M.W - 1) * u) / 2; OY = (H - STRIP - (M.H - 1) * u) / 2;
  if (g) { paint(); tell(); } else start(true);
}
function paint() { still = document.createElement('canvas'); still.width = W; still.height = H - STRIP; A.maze(still.getContext('2d'), W, H - STRIP, g, OX, OY, u, 1); }
function label(c, x, y, text, bg, ink, size) {
  c.font = `900 ${size}px Londrina Solid`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + size * .8; x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x));
  c.fillStyle = bg; c.beginPath(); c.roundRect(x - w / 2, y - size * .7, w, size * 1.4, size * .7); c.fill(); c.fillStyle = ink; c.fillText(text, x, y);
}
function speech(c, text) {
  c.font = '700 19px Figtree'; const wide = Math.min(320, W - 24), lines = ['']; 
  for (const w of text.split(' ')) { const k = lines.length - 1, t = lines[k] ? lines[k] + ' ' + w : w; if (c.measureText(t).width > wide - 40) lines.push(w); else lines[k] = t; }
  const h = lines.length * 25 + 32, low = M.pos(g.fox)[1] > 4.5, x = (W - wide) / 2, y = (H - STRIP) * (low ? .27 : .72) - h / 2;
  c.fillStyle = '#00000040'; c.beginPath(); c.roundRect(x, y + 8, wide, h, [22, 22, 22, 6]); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(x, y, wide, h, [22, 22, 22, 6]); c.fill();
  c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach((t, i) => c.fillText(t, W / 2, y + 28 + i * 25));
}
function draw(c) {
  const t = calm ? 1 : clock; c.save();
  c.beginPath(); c.roundRect(0, 0, W, H - STRIP, 18); c.clip();
  if (shake > 0) c.translate(Math.sin(clock * 70) * shake * 14, Math.cos(clock * 55) * shake * 9);
  c.drawImage(still, 0, 0, W, H - STRIP);
  const [dx, dy] = at(g.den % M.W, g.den / M.W | 0); A.den(c, dx, dy, u, !g.berries.length, clock);
  const b = g.bet;
  if (g.state === 'run' && b) { // the route the pack expects
    let k = 0, on = false;
    for (const r of g.route) {
      if (r.first) on = true; if (!on) continue;
      for (const q of [.3, .75]) { const side = k++ % 2 ? .1 : -.1, [x, y] = at(r.from % M.W + M.DX[r.d] * q + (M.DX[r.d] ? 0 : side), (r.from / M.W | 0) + M.DY[r.d] * q + (M.DY[r.d] ? 0 : side) + .06); c.globalAlpha = Math.min(1, sure() ? r.p * 1.05 : r.p * .5); A.paw(c, x, y, u * (k < 3 && sure() ? .33 : .25), r.d, '#6a2a9c'); }
    }
    c.globalAlpha = 1;
  }
  for (const n of g.berries) { const [x, y] = at(n % M.W, n / M.W | 0); A.berry(c, x, y + u * .04, u * .95, t); }
  const cast = g.hounds.map(o => { const [x, y] = M.pos(o); return { y, f() { const [a, q] = at(x, y), lost = o.fooled && o.stun > 0; A.hound(c, a, q - u * .02, u * .98, M.DX[o.h], M.DY[o.h], g.state === 'run' && !bubble ? clock : 1, o.id, lost); if (lost) label(c, a, q - u * .62 + Math.sin(clock * 6) * 2, '?', '#ffffff', INK, u * .34); } }; });
  if (g.shadow) { const s = g.shadow, [x, y] = M.pos(s); cast.push({ y, f() { const [a, q] = at(x, y), d = Math.max(0, s.d); A.fox(c, a, q, u * 1.02, M.DX[d], M.DY[d], clock, A.SHADOW); } }); }
  if (g.state !== 'over' || after > .6) {
    const f = g.fox, [x, y] = M.pos(f), d = f.d >= 0 ? f.d : f.h, rest = f.d < 0, down = g.state === 'caught' || g.state === 'over';
    cast.push({ y: y + .01, f() { const [a, q] = at(x, y); c.save(); if (down) { c.translate(a, q); c.rotate((1.3 - after) * 5); c.translate(-a, -q); } A.fox(c, a, q, u * 1.05, rest ? 0 : M.DX[d], rest ? 1 : M.DY[d], rest ? clock * .3 : clock); c.restore(); } });
  }
  cast.sort((a, q) => a.y - q.y).forEach(o => o.f());
  if (g.state === 'run' && sure()) { const d = b.guess, [x, y] = at(b.n % M.W + M.DX[d] * .5, (b.n / M.W | 0) + M.DY[d] * .5); label(c, x, y - u * .46, Math.round(b.p * 100) + '%', '#6a2a9c', '#ffffff', Math.max(14, u * .32)); }
  for (const p of fx) {
    const k = p.t / p.len;
    if (p.text) { const [x, y] = at(p.x, p.y - k * .5); c.globalAlpha = Math.min(1, (1 - k) * 3); label(c, x, Math.max(20, y), p.text, '#ffd23e', INK, Math.max(18, u * .42)); }
    else { const [x, y] = at(p.x + p.vx * p.t * .4, p.y + p.vy * p.t * .4 + p.t * p.t * 2); c.globalAlpha = 1 - k; A.oval(c, x, y, p.r * u * 1.5, p.r * u, p.t * 8, p.col); }
  }
  c.globalAlpha = 1; if (bubble) speech(c, bubble); c.restore();
  // how sure the pack is, and the shadow
  const wide = W - 100, y = H - 40, p = b ? b.p : 0;
  c.fillStyle = '#ffffff'; c.font = '700 16px Figtree'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(sure() ? `The pack is ${Math.round(p * 100)}% sure` : 'The pack is guessing', 2, y - 18);
  c.fillStyle = '#0d4035'; c.beginPath(); c.roundRect(0, y, wide, 16, 8); c.fill();
  if (p > .06) { c.fillStyle = sure() ? '#ffd23e' : '#c3cff2'; c.beginPath(); c.roundRect(0, y, wide * p, 16, 8); c.fill(); }
  c.fillStyle = '#ffffff'; c.fillRect(wide * M.SURE, y, 3, 16);
  const s = spot(), ready = g.charge >= 3, mx = s.x + s.w / 2, my = s.y + s.h / 2;
  c.fillStyle = '#0d4035'; c.beginPath(); c.roundRect(s.x, s.y, s.w, s.h, 26); c.fill();
  if (g.charge) { c.save(); c.beginPath(); c.roundRect(s.x, s.y, s.w, s.h, 26); c.clip(); c.fillStyle = '#ff7a2b'; c.fillRect(s.x, s.y + s.h * (1 - g.charge / 3), s.w, s.h * g.charge / 3); c.restore(); }
  c.fillStyle = INK; c.beginPath(); c.roundRect(s.x + 6, s.y + 6, s.w - 12, s.h - 12, 21); c.fill();
  const hop = ready && !calm ? Math.abs(Math.sin(clock * 5)) * 4 : 0;
  A.fox(c, mx, my - 4 - hop, 46, 1, 0, ready ? t : 1, A.SHADOW); if (!ready) { c.globalAlpha = .6; c.fillStyle = INK; c.fillRect(s.x + 12, s.y + 10, s.w - 24, 46); c.globalAlpha = 1; }
  c.fillStyle = ready ? '#ffffff' : '#ffffffb0'; c.font = '400 17px Londrina Solid'; c.textAlign = 'center'; c.fillText('Shadow', mx, s.y + s.h - 17);
}

// ---- touch
let finger = null;
const swipe = d => { if (ended || g.state !== 'run') return; bubble = ''; M.swipe(g, d); tell(); };
function shadow() { if (g.state !== 'run' || ended) return; if (g.charge >= 3) { bubble = ''; M.sendShadow(g); } else S.tone(180, .1, { to: 140, type: 'square', vol: .06 }); tell(); }
function touch(phase, id, x, y) {
  const s = spot();
  if (phase === 'down') { if (x > s.x - 8 && y > s.y - 8) return shadow(); if (!finger) finger = { id, x, y }; return; }
  if (!finger || finger.id !== id) return;
  if (phase === 'move') { const dx = x - finger.x, dy = y - finger.y; if (Math.max(Math.abs(dx), Math.abs(dy)) >= 18) { swipe(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 1 : 3 : dy > 0 ? 2 : 0); finger.x = x; finger.y = y; } } else finger = null;
}
function act(id) { const d = ['up', 'right', 'down', 'left'].indexOf(id); if (d >= 0) swipe(d); else if (id === 'shadow') shadow(); else if (id === 'again' || id === 'retry') start(false); }
globalThis.Clip = {
  resize, frame(now) { const dt = Math.min(.1, Math.max(0, now - last)); last = now; step(dt); return record(W, H, draw); },
  touch, act, draw, step, get G() { return g; }, get bubble() { return bubble; }, start, finish(how) { g.state = how; ended = how; tell(); }
};
}
