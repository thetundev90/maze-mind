// All pictures are drawn here in code. Nothing is loaded from image files.
(function (root) {
  const M = root.MM, TAU = Math.PI * 2;
  // A garden for every three nights
  const GARDENS = [
    { hedge: '#17614f', deep: '#0d4035', leaf: ['#1d7560', '#125242', '#2a8a6c'], flower: '#ffd9ec', path: '#c3cff2', grit: '#aebce6' },
    { hedge: '#9a3f1e', deep: '#6a2610', leaf: ['#b8511f', '#83321a', '#d0702a'], flower: '#ffd23e', path: '#f6e2b0', grit: '#e6cc8f' },
    { hedge: '#2b6791', deep: '#17415f', leaf: ['#3a7ba8', '#235a80', '#e8f4ff'], flower: '#ffffff', path: '#eef4fb', grit: '#d3e0ee' },
    { hedge: '#6b2a66', deep: '#451644', leaf: ['#7f377a', '#5a2156', '#99488f'], flower: '#ffe07a', path: '#f7c3d0', grit: '#eaa9bb' }
  ];
  const garden = night => GARDENS[((night - 1) / 3 | 0) % GARDENS.length];
  const FOX = { fur: '#ff6f1e', dark: '#d94f0b', pale: '#fff4e6', ink: '#2c1b45' };
  const SHADOW = { fur: '#5b3f8f', dark: '#432a72', pale: '#8f78c4', ink: '#2c1b45' };
  const HOUNDS = [
    { fur: '#6e3b2a', dark: '#4c2419', pale: '#c98f62', collar: '#ffd23e' },
    { fur: '#33254f', dark: '#201536', pale: '#7c68a8', collar: '#ff4f86' },
    { fur: '#44546b', dark: '#2c394c', pale: '#a5b4c8', collar: '#36d6c3' },
    { fur: '#f3ead9', dark: '#8b5a35', pale: '#ffffff', collar: '#e02c2c' }
  ];
  const oval = (c, x, y, a, b, r, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, r || 0, 0, TAU); c.fill(); };
  const shape = (c, fill, path) => { c.fillStyle = fill; c.beginPath(); path(c); c.closePath(); c.fill(); };

  // Unit space: the animal is about 1 wide, feet at y = .36. dx,dy = where it is heading.
  function fox(c, x, y, s, dx, dy, t, p) {
    p = p || FOX;
    const bob = Math.sin(t * 14) * .025, away = dy < 0;
    c.save(); c.translate(x, y); c.scale(s, s);
    oval(c, 0, .36, .3, .08, 0, 'rgb(30 15 60/.28)');
    const tail = () => {
      c.save(); c.translate(-dx * .1, .2); c.rotate(-dx * 1.05 + (dx ? 0 : .75) + Math.sin(t * 9) * .16);
      shape(c, p.fur, c => { c.moveTo(-.05, 0); c.bezierCurveTo(-.27, -.18, -.24, -.5, 0, -.64); c.bezierCurveTo(.24, -.5, .27, -.18, .05, 0); });
      shape(c, p.pale, c => { c.moveTo(-.165, -.42); c.bezierCurveTo(-.12, -.54, -.05, -.61, 0, -.64); c.bezierCurveTo(.05, -.61, .12, -.54, .165, -.42); c.quadraticCurveTo(.06, -.34, 0, -.44); c.quadraticCurveTo(-.06, -.34, -.165, -.42); });
      c.restore();
    };
    if (!away) tail();
    const run = Math.sin(t * 18) * .06;
    oval(c, -.12 + run, .32, .065, .06, 0, p.ink); oval(c, .12 - run, .32, .065, .06, 0, p.ink);
    oval(c, 0, .17, .2, .19, 0, p.fur);
    if (!away) oval(c, dx * .06, .19, .11, .14, 0, p.pale);
    c.translate(dx * .08, -.1 + bob);
    for (const k of [-1, 1]) {
      shape(c, p.dark, c => { c.moveTo(k * .33, -.02); c.lineTo(k * .29, -.42); c.lineTo(k * .04, -.2); });
      if (!away) shape(c, p.ink, c => { c.moveTo(k * .265, -.14); c.lineTo(k * .262, -.32); c.lineTo(k * .14, -.2); });
    }
    shape(c, p.fur, c => { c.moveTo(-.37, .02); c.bezierCurveTo(-.33, -.3, .33, -.3, .37, .02); c.bezierCurveTo(.26, .1, .12, .26, 0, .27); c.bezierCurveTo(-.12, .26, -.26, .1, -.37, .02); });
    if (!away) {
      const o = dx * .05;
      shape(c, p.pale, c => { c.moveTo(-.37, .02); c.bezierCurveTo(-.25, -.05, -.12 + o, 0, o, .13); c.bezierCurveTo(.12 + o, 0, .25, -.05, .37, .02); c.bezierCurveTo(.26, .1, .12, .26, 0, .27); c.bezierCurveTo(-.12, .26, -.26, .1, -.37, .02); });
      const blink = t % 3.1 < .1 ? .15 : 1;
      for (const k of [-1, 1]) { oval(c, k * .15 + o, -.03, .045, .06 * blink, 0, p.ink); if (blink === 1) oval(c, k * .15 + o + .015, -.052, .016, .018, 0, '#fff'); }
      oval(c, o * 1.6, .16, .05, .038, 0, p.ink);
    } else { c.translate(-dx * .08, .1 - bob); tail(); }
    c.restore();
  }
  function hound(c, x, y, s, dx, dy, t, id, lost) {
    const p = HOUNDS[id], away = dy < 0 && !lost, bob = Math.sin(t * 13 + id) * .025;
    c.save(); c.translate(x, y); c.scale(s, s);
    oval(c, 0, .36, .31, .08, 0, 'rgb(30 15 60/.28)');
    const run = lost ? 0 : Math.sin(t * 17 + id) * .06;
    c.strokeStyle = p.fur; c.lineWidth = .07; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-dx * .15 + (dx ? 0 : .15), .12); c.quadraticCurveTo(-dx * .34 + (dx ? 0 : .3), .08, -dx * .36 + (dx ? 0 : .32), -.14 + Math.sin(t * 20) * .03); c.stroke();
    oval(c, -.13 + run, .32, .075, .06, 0, p.dark); oval(c, .13 - run, .32, .075, .06, 0, p.dark);
    oval(c, 0, .15, id === 2 ? .27 : .22, .2, 0, p.fur);
    oval(c, dx * .04, .08, .2, .085, 0, p.collar); oval(c, dx * .04, .16, .045, .045, 0, '#fff3b8');
    c.translate(dx * .09, -.1 + bob); if (lost) c.rotate(Math.sin(t * 7) * .14);
    oval(c, 0, -.06, .25, .25, 0, p.fur);
    if (id === 3) oval(c, .1, -.12, .12, .15, .3, p.dark);
    const flap = Math.sin(t * 13) * .1;
    for (const k of [-1, 1]) { c.save(); c.translate(k * .2, -.2); c.rotate(k * (-.32 - (lost ? 0 : flap))); oval(c, 0, .17, .095, .21, 0, p.dark); c.restore(); }
    if (!away) {
      const o = dx * .1;
      if (lost) {
        c.strokeStyle = '#fff'; c.lineWidth = .035;
        for (const k of [-1, 1]) { c.beginPath(); for (let a = 0; a < 11; a += .4) { const r = .008 * a, q = a + t * 6 * k; c.lineTo(k * .1 + Math.cos(q) * r, -.12 + Math.sin(q) * r); } c.stroke(); }
      } else for (const k of [-1, 1]) {
        oval(c, k * .1 + o * .6, -.12, .062, .065, 0, '#fff'); oval(c, k * .1 + o * .95, -.115 + (dy > 0 ? .02 : 0), .034, .04, 0, '#1a0f2b');
        c.strokeStyle = p.dark; c.lineWidth = .045; c.beginPath(); c.moveTo(k * .19 + o * .6, -.24); c.lineTo(k * .04 + o * .6, -.18); c.stroke(); // scowl
      }
      oval(c, o, .06, .15, .12, 0, p.pale);
      oval(c, o * 1.3, .01, id === 0 ? .085 : .065, id === 0 ? .062 : .048, 0, '#1a0f2b');
      c.strokeStyle = '#1a0f2b'; c.lineWidth = .025; c.beginPath(); c.arc(o - .05, .08, .05, 0, Math.PI * .9); c.moveTo(o + .1, .08); c.arc(o + .05, .08, .05, 0, Math.PI * .9); c.stroke();
    }
    c.restore();
  }
  function berry(c, x, y, s, t) {
    c.save(); c.translate(x, y + Math.sin(t * 3 + x) * s * .02); c.scale(s, s);
    oval(c, 0, .2, .14, .04, 0, 'rgb(30 15 60/.2)');
    for (const [a, b] of [[-.085, .05], [.085, .05], [0, -.07]]) oval(c, a, b, .105, .105, 0, '#e81f6f');
    for (const [a, b] of [[-.085, .05], [.085, .05], [0, -.07]]) { oval(c, a - .03, b - .035, .03, .026, -.6, '#ffc4dc'); }
    oval(c, -.07, -.18, .08, .035, .5, '#2a8a4c'); oval(c, .07, -.18, .08, .035, -.5, '#2a8a4c');
    c.restore();
  }
  function paw(c, x, y, s, d, col) {
    c.save(); c.translate(x, y); c.rotate(d * Math.PI / 2); c.scale(s, s); c.fillStyle = col; c.beginPath();
    c.ellipse(0, .16, .3, .24, 0, 0, TAU);
    for (const [a, b] of [[-.32, -.12], [-.12, -.32], [.12, -.32], [.32, -.12]]) { c.moveTo(a + .11, b); c.ellipse(a, b, .11, .14, 0, 0, TAU); }
    c.fill(); c.restore();
  }
  function den(c, x, y, s, open, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    if (open) { c.globalAlpha = .35 + .2 * Math.sin(t * 5); oval(c, 0, 0, .52, .5, 0, '#fff2a8'); c.globalAlpha = 1; }
    shape(c, '#8a5a3c', c => { c.moveTo(-.4, .3); c.bezierCurveTo(-.42, -.45, .42, -.45, .4, .3); });
    shape(c, open ? '#ffd23e' : '#3a2140', c => { c.moveTo(-.22, .3); c.bezierCurveTo(-.24, -.2, .24, -.2, .22, .3); });
    c.restore();
  }

  // The still parts of a maze, painted once
  function maze(c, w, h, g, ox, oy, u, dpr) {
    const G = garden(g.night), r = M.rng(g.night * 97);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = G.hedge; c.fillRect(0, 0, w, h);
    const leaves = Math.min(5000, w * h / 95);
    for (let i = 0; i < leaves; i++) oval(c, r() * w, r() * h, u * .075, u * .04, r() * 3, G.leaf[r() * (r() < .25 ? 3 : 2) | 0]);
    const P = n => [ox + (n % M.W) * u, oy + (n / M.W | 0) * u];
    const run = (k, width, col, dy) => {
      c.strokeStyle = col; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.beginPath();
      for (let n = 0; n < M.N; n++) for (const d of [1, 2]) if (g.open[n][d] === k) {
        const [x, y] = P(n), [a, b] = P(M.step(n, d)); c.moveTo(x, y + dy); c.lineTo(a, b + dy);
      }
      c.stroke();
    };
    for (let i = 0; i < w * h / 5200; i++) { const x = r() * w, y = r() * h; for (let k = 0; k < 5; k++) oval(c, x + Math.cos(k * 1.257) * u * .045, y + Math.sin(k * 1.257) * u * .045, u * .033, u * .033, 0, G.flower); oval(c, x, y, u * .026, u * .026, 0, '#f0a020'); }
    const wide = u * .68;
    run(1, wide + 5, G.leaf[2], -1.5); run(1, wide, G.deep, 0);
    // sink the path so the hedge above it shows a front face
    const lay = document.createElement('canvas'); lay.width = c.canvas.width; lay.height = c.canvas.height;
    const l = lay.getContext('2d'); l.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cc = c; c = l; run(1, wide, G.path, u * .15);
    l.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < w * h / 160; i++) oval(l, r() * w, r() * h, 1.6, 1.1, 0, G.grit);
    l.globalCompositeOperation = 'destination-in'; run(1, wide, '#000', 0);
    c = cc; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lay, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (let n = 0; n < M.N; n++) for (const d of [1, 2]) if (g.open[n][d] === 2) { // fox hole: a small arch in the hedge
      const [x, y] = P(n), [a, b] = P(M.step(n, d));
      c.lineCap = 'butt'; c.strokeStyle = G.leaf[2]; c.lineWidth = u * .56; const k = .27;
      const x1 = x + (a - x) * k, y1 = y + (b - y) * k, x2 = a - (a - x) * k, y2 = b - (b - y) * k;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.strokeStyle = '#2c1b45'; c.lineWidth = u * .44; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      fox(c, (x + a) / 2, (y + b) / 2 + u * .02, u * .38, 0, 1, 1);
    }
  }

  // Title picture: the fox in front, the pack's bets on the paths behind it
  function poster(cv, t, copy) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (!w) return;
    if (cv.width !== (w * dpr | 0) || cv.height !== (h * dpr | 0)) { cv.width = w * dpr | 0; cv.height = h * dpr | 0; }
    const c = cv.getContext('2d'), r = M.rng(5); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#24356f'; c.fillRect(0, 0, w, h);
    // fit the scene above the title, or beside it on a phone held sideways
    const side = copy.offsetLeft > w * .35, room = side ? h * .97 : copy.offsetTop + 20;
    const u = Math.min(w * .5, room * .43), hor = room - u * 1.62, cx = side ? w * .27 : w / 2;
    for (let i = 0; i < 46; i++) oval(c, r() * w, r() * hor, 1.4 + r() * 1.4, 1.4 + r(), 0, '#aebdf5');
    oval(c, cx + u * .55, hor * .5, u * .4, u * .4, 0, '#fff0b5'); oval(c, cx + u * .43, hor * .42, u * .07, u * .06, 0, '#f0d98a'); oval(c, cx + u * .66, hor * .62, u * .1, u * .08, 0, '#f0d98a');
    const row = (y, size, col, hi) => {
      c.fillStyle = col; c.fillRect(0, y, w, h - y);
      for (let x = -size; x < w + size; x += size * .8) { oval(c, x, y + size * .1, size * .55, size * .42, 0, col); oval(c, x - size * .1, y - size * .08, size * .3, size * .16, 0, hi); }
    };
    row(hor, u * .42, '#0f4a4d', '#175d5c');
    [[1, -1.02, -.02], [0, 1.0, .02]].forEach(([id, a, b], i) => hound(c, cx + u * a * Math.min(1, w / u / 2.5), hor + u * (.02 + b) + Math.sin(t * 1.6 + i * 2) * u * .03, u * .62, i ? -1 : 1, 1, t * .3, id));
    row(hor + u * .5, u * .5, '#17614f', '#22795f');
    const py = hor + u * .85; // path splitting in two in front of the fox
    c.lineCap = c.lineJoin = 'round';
    const way = (wd, col, dy) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(cx, h); c.lineTo(cx, py); c.moveTo(-u, py); c.lineTo(w + u, py); c.stroke(); };
    way(u * .72, '#0d4035'); c.save(); c.translate(0, u * .08); way(u * .62, '#c3cff2'); c.restore();
    for (let i = 0; i < 4; i++) { const k = (t * .5 + i / 4) % 1; c.globalAlpha = Math.sin(k * Math.PI); paw(c, cx - u * (.6 + k * .9), py + u * (.08 + (i % 2 ? .1 : -.08)), u * .19, 3, '#5b2a8a'); }
    c.globalAlpha = 1;
    berry(c, cx + u * .85, py + u * .05, u * .8, t);
    fox(c, cx, py + u * .2, u * 1.25, .5, 1, t * .35);
    if (!side) row(room, u * .3, '#17614f', '#1c6d58');
  }
  root.ART = { garden, fox, hound, berry, paw, den, maze, poster, oval, SHADOW, FOX };
})(window);
