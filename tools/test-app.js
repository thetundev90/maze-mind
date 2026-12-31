// Plays the app version (www/) with stand-ins for the phone's storage and haptics. node tools/test-app.js [folder for pictures]
const { chromium, devices } = require('playwright-core'), path = require('path'), mocks = require('./mock-ads'), out = process.argv[2];
const { appName } = require('../capacitor.config.json');
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const mock = `{ const get = () => JSON.parse(sessionStorage.prefs || '{}'); window.calls = [];
const P = { Preferences: { async get({ key }) { if (sessionStorage.broken) return new Promise(() => {}); return { value: get()[key] ?? null }; }, async set({ key, value }) { sessionStorage.prefs = JSON.stringify({ ...get(), [key]: value }); } },
  Haptics: { async impact() { calls.push('impact'); }, async notification() { calls.push('error'); } }, AdMob: ${mocks.ads}, NativePurchases: ${mocks.store} };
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
  const ev = (f, a) => p.evaluate(f, a), log = s => ev(s => AD.log.some(l => l.startsWith(s)), s), last = () => ev(() => AD.log.at(-1)), shot = async n => out && p.screenshot({ path: path.join(out, n + '.png') });
  // Ads and the shop
  await ev(() => { delete sessionStorage.broken; delete sessionStorage.prefs; localStorage.clear(); }); await p.reload(); await ready(); await p.waitForTimeout(300); await shot('home');
  ok(await log('banner ca-app-pub-3940256099942544/2934735716 test=true npa=true'), 'a test banner on the start screen');
  await p.tap('#play'); ok(await last() === 'hide', 'no banner in the maze');
  const lose = async () => { await ev(() => { const g = MAZE.g; if (MAZE.wait) MAZE.go(g.open[g.den].findIndex(v => v)); g.score += 70; g.lives = 1; g.shadow = null; Object.assign(g.hounds[0], { n: g.fox.n, d: g.fox.d, t: g.fox.t, h: 0, stun: 0 }); }); await p.waitForSelector('#report:not([hidden])'); };
  await lose(); await shot('over'); ok(/3 left/.test(await p.innerText('#rHelp')), 'a lost run offers an extra life');
  await p.locator('#rHelp button').first().tap(); await p.waitForFunction(() => MAZE.mode === 'play'); ok(await ev(() => MAZE.g.lives === 1 && MAZE.g.night === 1 && Shop.state.n === 2), 'it starts the night again and is used up');
  await lose(); ok(!await p.locator('#rHelp button').count(), 'only one per run');
  await ev(() => { const d = Date.now; Date.now = () => d() + 180000; Ads.roundOver(); }); await p.tap('#next'); await p.waitForFunction(() => MAZE.mode === 'play'); ok(await log('full screen'), 'a full-screen ad between runs, then the next run');
  await ev(() => { Shop.state.n = 0; }); await lose(); await p.locator('#rHelp button', { hasText: 'Watch a video' }).tap(); await p.waitForFunction(() => MAZE.mode === 'play'); ok(await log('video'), 'a video gives an extra life too');
  await lose(); await p.tap('#rHome'); await p.waitForSelector('#home:not([hidden])'); ok(await last() === 'resume', 'the banner is back on the start screen');
  await p.tap('#shopBtn'); await shot('shop'); ok(await last() === 'hide' && /1,99 €/.test(await p.innerText('.app-window')), 'the shop hides the banner and shows Apple prices');
  await ev(() => { Shop.state.n = 0; }); await p.tap('[data-buy=five]'); await p.waitForTimeout(100); ok(await ev(() => Shop.state.n) === 5, 'a pack is added once although Apple reports it twice');
  await p.tap('[data-buy=plus]'); await p.waitForTimeout(100); await p.tap('[data-close]'); await p.reload(); await ready(); await p.waitForTimeout(300); ok(await ev(() => Shop.state.plus && Shop.state.n === 5 && !AD.log.some(l => l.startsWith('banner'))), 'purchases survive a restart, and Plus removes the banner');
  await p.tap('#adInfo'); ok(/Report an ad/.test(await p.innerText('.app-window')), 'privacy policy and ad report are in the app'); await p.tap('[data-close]');
  ok(!web.length, 'the app loads nothing from the internet'); await b.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
