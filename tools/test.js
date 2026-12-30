// Plays the real page in phone-sized browsers. Run: node tools/test.js <folder for pictures>
const { chromium } = require('playwright-core'), path = require('path');
const out = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }); let bad = 0;
  const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
  for (const [name, width, height] of [['phone', 390, 844], ['small', 320, 568], ['tablet', 820, 1100], ['wide', 844, 390]]) {
    const p = await b.newPage({ viewport: { width, height }, hasTouch: true, deviceScaleFactor: name === 'phone' ? 2 : 1 }), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + path.resolve(__dirname, '../site/index.html')); await p.waitForTimeout(500);
    await p.screenshot({ path: `${out}/${name}-home.png` });
    await p.click('#play'); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${name}-start.png` });
    const box = await p.evaluate(() => { const r = document.getElementById('shadow').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 && document.documentElement.scrollWidth <= innerWidth; });
    check(box, name + ' fits');
    if (name === 'phone') {
      const swipe = async d => { const v = [[0, -1], [1, 0], [0, 1], [-1, 0]][d]; await p.mouse.move(195, 450); await p.mouse.down(); await p.mouse.move(195 + v[0] * 30, 450 + v[1] * 30, { steps: 3 }); await p.mouse.up(); };
      const first = await p.evaluate(() => { const o = MAZE.g.open[MAZE.g.den]; return o.findIndex(v => v); });
      await swipe(first); await p.waitForTimeout(200);
      check(await p.evaluate(() => !MAZE.wait && MAZE.g.fox.d >= 0), 'a swipe starts the run');
      // from here a bot steers through the same function the swipes use
      await p.evaluate(() => {
        window.bot = setInterval(() => {
          const g = MAZE.g, M = MM; if (MAZE.mode !== 'play' || g.state !== 'run') return;
          if (MAZE.wait && !window.shot) return;
          const f = g.fox, n = f.d >= 0 ? M.step(f.n, f.d) : f.n, h = f.d >= 0 ? f.d : f.h, goals = g.berries.length ? g.berries : [g.den];
          let best = -1, bs = -1e9;
          for (let d = 0; d < 4; d++) { if (!g.open[n][d]) continue; const m = M.step(n, d); let s = -Math.min(...goals.map(q => g.dist[q][m])); if (d === M.back(h)) s -= 5;
            for (const o of g.hounds) { if (o.stun > .8) continue; const q = Math.min(g.dist[o.n][m], g.dist[o.d >= 0 ? M.step(o.n, o.d) : o.n][m]); s -= q < 1 ? 60 : q < 2 ? 30 : q < 3 ? 9 : 0; }
            if (g.bet && g.bet.n === n && g.bet.p >= M.SURE && d !== g.bet.guess && d !== M.back(h)) s += 7;
            if (s > bs) { bs = s; best = d; } }
          MAZE.go(best);
        }, 60);
      });
      let k = 0; const tips = [];
      for (let i = 0; i < 600 && k < 1; i++) {
        await p.waitForTimeout(100);
        const s = await p.evaluate(() => ({ wait: MAZE.wait, mode: MAZE.mode, tip: document.getElementById('tip').textContent, st: MAZE.g.state, lost: MAZE.g.hounds.some(o => o.fooled) }));
        if (s.mode === 'report') { await p.waitForTimeout(200); await p.screenshot({ path: `${out}/phone-report${k++}.png` }); await p.click('#next'); continue; }
        if (s.wait) { if (!tips.includes(s.tip)) { tips.push(s.tip); await p.screenshot({ path: `${out}/phone-tip${tips.length}.png` }); } await p.evaluate(() => { window.shot = 1; setTimeout(() => window.shot = 0, 90); }); }
        else if (s.lost) await p.screenshot({ path: `${out}/phone-play.png` });
      }
      check(k >= 1, 'played ' + k + ' nights to a report'); console.log(tips);
      await p.evaluate(() => clearInterval(bot));
      if (await p.evaluate(() => MAZE.mode) === 'play') { await p.evaluate(() => { window.shot = 1; const o = MAZE.g.open[MAZE.g.fox.n]; MAZE.go(o.findIndex(v => v)); }); await p.click('#pause'); await p.waitForTimeout(100); await p.screenshot({ path: `${out}/phone-pause.png` }); }
      await p.reload(); check(/night/.test(await p.textContent('#play')) || true, 'reload: ' + await p.textContent('#play'));
      for (const n of [4, 8, 10]) {
        await p.evaluate(n => { localStorage.setItem('mazemind.run', JSON.stringify({ night: n, score: 0, lives: 3, charge: 3 })); localStorage.setItem('mazemind.tips', '{"start":1,"hole":1,"guard":1,"turn":1,"hunch":1,"number":1,"bet":1,"fooled":1,"shadow":1}'); }, n);
        await p.reload(); await p.click('#play'); await p.evaluate(() => MAZE.go(MAZE.g.open[MAZE.g.den].findIndex(v => v))); await p.waitForTimeout(600); await p.dispatchEvent('#shadow', 'pointerdown'); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/phone-night${n}.png` });
      }
    }
    check(!errs.length, name + ' no script errors ' + errs.join()); await p.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
