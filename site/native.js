// Used only inside the iPhone app. Keeps progress in the phone's own storage, because iOS may clear
// web storage, and gives real haptics. The game starts once saved progress is back in place.
{
  const cap = window.capacitorExports, { Preferences: P, Haptics: H } = { Preferences: cap.registerPlugin('Preferences'), Haptics: cap.registerPlugin('Haptics') };
  const PRE = 'mazemind.', quiet = p => Promise.resolve(p).catch(() => {});
  let saved = {}, line = Promise.resolve();
  window.NATIVE = {
    save(k, v) { saved[k] = v; const value = JSON.stringify(saved); return line = line.then(() => quiet(P.set({ key: 'mazemind', value }))); },
    buzz(p) { quiet(Array.isArray(p) ? H.notification({ type: 'ERROR' }) : H.impact({ style: p > 18 ? 'MEDIUM' : 'LIGHT' })); }
  };
  const start = () => { const s = document.createElement('script'); s.src = 'game.js'; s.onload = () => Ads.start(); document.body.append(s); };
  Promise.race([P.get({ key: 'mazemind' }), new Promise(r => setTimeout(r, 1500))]).then(r => {
    if (r && r.value) { saved = JSON.parse(r.value); for (const k in saved) localStorage.setItem(PRE + k, JSON.stringify(saved[k])); }
  }).catch(() => {}).then(start);
}
