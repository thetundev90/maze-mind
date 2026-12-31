// Makes www/, the copy of the game that goes inside the iPhone app. Run with: npm run build
// The app's name and bundle id come from capacitor.config.json: change them there and nowhere else.
// Its version comes from package.json.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), at = (...p) => path.join(root, ...p);
const { appId, appName } = JSON.parse(fs.readFileSync(at('capacitor.config.json'), 'utf8'));
const { version } = JSON.parse(fs.readFileSync(at('package.json'), 'utf8'));
const xml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
fs.rmSync(at('www'), { recursive: true, force: true }); fs.mkdirSync(at('www/fonts'), { recursive: true });
for (const f of ['engine.js', 'art.js', 'sound.js', 'native.js', 'ads.js', 'shop-items.js', 'shop.js', 'game.js', 'style.css']) fs.copyFileSync(at('site', f), at('www', f));
fs.copyFileSync(at('node_modules/@capacitor/core/dist/capacitor.js'), at('www/capacitor.js'));
let css = '';
for (const [name, family, weights] of [['londrina-solid', 'Londrina Solid', [400, 900]], ['figtree', 'Figtree', [500, 700]]]) for (const w of weights) {
  const f = `${name}-latin-${w}-normal.woff2`;
  fs.copyFileSync(at('node_modules/@fontsource', name, 'files', f), at('www/fonts', f));
  css += `@font-face{font-family:"${family}";font-weight:${w};src:url(fonts/${f}) format("woff2")}\n`;
}
fs.writeFileSync(at('www/fonts.css'), css);
const edit = (file, to, pairs) => {
  let s = fs.readFileSync(at(file), 'utf8');
  for (const [a, b] of pairs) { if (!s.match(a)) throw new Error(`${file} changed, cannot find: ${a}`); s = s.replace(a, () => b); }
  fs.writeFileSync(at(to), s);
};
edit('site/index.html', 'www/index.html', [
  [/<meta name="claude:search"[^>]*>\n/, ''],
  [/<link rel="stylesheet" href="https:\/\/fonts[^>]+>/, '<link rel="stylesheet" href="fonts.css">'],
  [/<title>[^<]*<\/title>/, `<title>${xml(appName)}</title>`], [/<h1>[^<]*<\/h1>/, `<h1>${xml(appName)}</h1>`],
  ['<script src="engine.js">', '<script src="capacitor.js"></script>\n<script src="app-config.js"></script>\n<script src="engine.js">'],
  ['<script src="game.js">', '<script src="ads.js"></script>\n<script src="shop-items.js"></script>\n<script src="shop.js"></script>\n<script src="native.js">']
]);
edit('ios/App/App/Info.plist', 'ios/App/App/Info.plist', [[/(?<=CFBundleDisplayName<\/key>\s*<string>)[^<]*/, xml(appName)]]);
edit('ios/App/App.xcodeproj/project.pbxproj', 'ios/App/App.xcodeproj/project.pbxproj', [[/PRODUCT_BUNDLE_IDENTIFIER = [^;]+?(?=(\.Clip(UITests)?)?;)/g, `PRODUCT_BUNDLE_IDENTIFIER = ${appId}`], [/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`]]);
require('./use-ads')();
console.log(`www/ is ready: ${appName} ${version}, ${appId}`);
