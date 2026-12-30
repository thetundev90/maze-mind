// Draws the launch screen from the game's own artwork. The app icon is a finished picture and is not drawn here. node tools/make-icon.js
const { chromium } = require('playwright-core'), path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), p = await b.newPage(), A = path.join(__dirname, '../ios/App/App/Assets.xcassets');
  await p.goto('file://' + path.join(__dirname, '../site/index.html'));
  const draw = async (size, files) => {
    await p.setViewportSize({ width: size, height: size });
    await p.evaluate(size => {
      document.body.innerHTML = '<canvas style="position:fixed;inset:0"></canvas>'; const cv = document.querySelector('canvas'); cv.width = cv.height = size;
      const c = cv.getContext('2d'), G = ART.garden(1); c.scale(size / 100, size / 100);
      c.fillStyle = G.hedge; c.fillRect(0, 0, 100, 100);
      ART.fox(c, 50, 50, 17, 0, 1, 1);
    }, size);
    for (const f of files) await p.screenshot({ path: path.join(A, f) });
  };
  await draw(2732, ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'].map(f => 'Splash.imageset/' + f));
  await b.close();
})();
