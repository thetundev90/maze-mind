// Draws the app icon and launch screen from the game's own artwork. node tools/make-icon.js
const { chromium } = require('playwright-core'), path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), p = await b.newPage(), A = path.join(__dirname, '../ios/App/App/Assets.xcassets');
  await p.goto('file://' + path.join(__dirname, '../site/index.html'));
  const draw = async (size, icon, files) => {
    await p.setViewportSize({ width: size, height: size });
    await p.evaluate(([size, icon]) => {
      document.body.innerHTML = '<canvas style="position:fixed;inset:0"></canvas>'; const cv = document.querySelector('canvas'); cv.width = cv.height = size;
      const c = cv.getContext('2d'), r = MM.rng(3), G = ART.garden(1); c.scale(size / 100, size / 100);
      c.fillStyle = G.hedge; c.fillRect(0, 0, 100, 100);
      if (icon) {
        for (let i = 0; i < 260; i++) ART.oval(c, r() * 100, r() * 100, 4.4, 2.3, r() * 3, G.leaf[r() * 3 | 0]);
        c.lineCap = 'butt'; const way = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(50, 100); c.lineTo(50, 62); c.moveTo(0, 62); c.lineTo(100, 62); c.stroke(); };
        way(50, G.deep); c.save(); c.translate(0, 4); way(42, G.path); c.restore();
        ART.paw(c, 12, 58, 17, 3, '#6a2a9c'); ART.paw(c, 89, 70, 17, 1, '#6a2a9c');
        ART.fox(c, 50, 58, 98, 0, 1, 1);
      } else ART.fox(c, 50, 50, 17, 0, 1, 1);
    }, [size, icon]);
    for (const f of files) await p.screenshot({ path: path.join(A, f) });
  };
  await draw(1024, true, ['AppIcon.appiconset/AppIcon-512@2x.png']);
  await draw(2732, false, ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'].map(f => 'Splash.imageset/' + f));
  await b.close();
})();
