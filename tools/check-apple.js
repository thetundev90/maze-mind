// Checks that the App Store Connect key works, registers the bundle id if it is missing, and checks that the app exists. Prints the Apple team id.
// Needs APP_STORE_CONNECT_PRIVATE_KEY, APP_STORE_CONNECT_KEY_IDENTIFIER and APP_STORE_CONNECT_ISSUER_ID in the environment.
const crypto = require('crypto'), { appId, appName } = require('../capacitor.config.json');
const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url');
function token(env, now = Math.floor(Date.now() / 1000)) {
  const body = enc({ alg: 'ES256', kid: env.APP_STORE_CONNECT_KEY_IDENTIFIER, typ: 'JWT' }) + '.' + enc({ iss: env.APP_STORE_CONNECT_ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' });
  return body + '.' + crypto.sign('sha256', Buffer.from(body), { key: env.APP_STORE_CONNECT_PRIVATE_KEY, dsaEncoding: 'ieee-p1363' }).toString('base64url');
}
async function ask(what, body) {
  const r = await fetch('https://api.appstoreconnect.apple.com/v1/' + what, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { authorization: 'Bearer ' + token(process.env), 'content-type': 'application/json' } });
  if (r.status === 401) throw new Error('Apple refused the key. Check the key, key id and issuer id.');
  if (!r.ok) throw new Error(`Apple answered ${r.status}: ${(await r.json().catch(() => ({}))).errors?.[0]?.detail || 'no detail'}`);
  return (await r.json()).data;
}
const get = async what => (await ask(what)).map(x => x.attributes);
async function main() {
  // The filters also match longer names, so the exact one is picked here.
  let id = (await get('bundleIds?limit=200&filter[identifier]=' + appId)).find(a => a.identifier === appId);
  if (!id) {
    id = (await ask('bundleIds', { data: { type: 'bundleIds', attributes: { identifier: appId, name: appName.replace(/[^A-Za-z0-9 ]/g, ''), platform: 'IOS' } } })).attributes;
    console.error('Registered the bundle id ' + appId);
  }
  const app = (await ask('apps?limit=200&filter[bundleId]=' + appId)).find(x => x.attributes.bundleId === appId);
  if (!app) throw new Error(`Add an app with bundle id ${appId} in App Store Connect first.`);
  const builds = await get(`builds?limit=5&sort=-uploadedDate&filter[app]=${app.id}`);
  console.error('Builds Apple already has: ' + (builds.map(b => `${b.version} ${b.processingState}`).join(', ') || 'none'));
  console.log(process.env.APPLE_TEAM_ID || id.seedId);
}
if (require.main === module) main().catch(e => { console.error('ERROR: ' + e.message); process.exit(1); });
module.exports = { token };
