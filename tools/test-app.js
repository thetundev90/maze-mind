// Plays the app version (www/) with stand-ins for the phone's storage and haptics. node tools/test-app.js [folder for pictures]
const { chromium, devices } = require('playwright-core'), path = require('path'), out = process.argv[2];
const { appName } = require('../capacitor.config.json');
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const mock = `{ const get = () => JSON.parse(sessionStorage.prefs || '{}'); window.calls = [];
const P = { Preferences: { async get({ key }) { if (sessionStorage.broken) return new Promise(() => {}); return { value: get()[key] ?? null }; }, async set({ key, value }) { sessionStorage.prefs = JSON.stringify({ ...get(), [key]: value }); } },
  Haptics: { async impact() { calls.push('impact'); }, async notification() { calls.push('error'); } } };
window.capacitorExports = { registerPlugin: n => P[n] }; }`;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), ctx = await b.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined }), p = await ctx.newPage(); p.setDefaultTimeout(5000);
  p.on('pageerror', e => ok(false, 'page error ' + e.message));
  const web = []; p.on('request', r => { if (!r.url().startsWith('file:')) web.push(r.url()); });
  await p.route('**/capacitor.js', r => r.fulfill({ contentType: 'text/javascript', body: mock }));
  const ready = () => p.waitForFunction(() => window.MAZE);
  await p.goto('file://' + path.resolve(__dirname, '../www/index.html')); await ready();
  ok(await p.innerText('h1') === appName && await p.title() === appName, 'the name comes from capacitor.config.json');
  await p.evaluate(() => document.fonts.ready); ok(await p.evaluate(() => document.fonts.check('900 20px "Londrina Solid"') && [...document.fonts].some(f => f.family.includes('Londrina') && f.status === 'loaded')), 'fonts load from inside the app');
  if (out) await p.screenshot({ path: path.join(out, 'app-home.png') });
  await p.tap('#play'); await p.evaluate(() => MAZE.go(MAZE.g.open[MAZE.g.den].findIndex(v => v))); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !MAZE.wait && MAZE.g.time > 0), 'the fox runs');
  await p.evaluate(() => document.getElementById('shadow').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  ok(await p.evaluate(() => calls.includes('impact')), 'sending the shadow gives a haptic tap');
  // a hound on top of the fox: caught
  await p.evaluate(() => { const g = MAZE.g; g.shadow = null; Object.assign(g.hounds[0], { n: g.fox.n, d: g.fox.d, t: g.fox.t, h: 0, stun: 0 }); });
  await p.waitForFunction(() => MAZE.g.lives === 2); ok(await p.evaluate(() => calls.includes('error')), 'being caught gives a strong one');
  await p.waitForFunction(() => MAZE.g.state === 'run');
  await p.evaluate(() => localStorage.clear()); await p.reload(); await ready();
  ok(/night 1/.test(await p.innerText('#play')), 'progress survives iOS clearing web storage'); await p.tap('#play'); ok(await p.evaluate(() => MAZE.g.lives) === 2, 'with the lives that were left');
  await p.evaluate(() => { sessionStorage.broken = 1; }); await p.reload(); await ready(); ok(true, 'the game still starts if storage never answers');
  ok(!web.length, 'the app loads nothing from the internet'); await b.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
