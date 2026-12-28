'use strict';
/** MOE Quick for Premiere Pro: only what the wheel, its settings and its updates need. */
const { createStore } = require('./storage'), { createLogger } = require('./logger'), { createSettings } = require('./settings');
const VERSION = '0.0.0'; // tools/build-premiere.js writes the version here

function createServices({ platform, rootPath }) {
  const store = createStore(platform.fs), logger = createLogger({ sink: (e) => { if (e.level !== 'info') store.append('diagnostics', e); } }), settings = createSettings(store);
  let token = store.get('pr-link', null); // read by MOE's own pages only: it lets them speak to the link
  if (!token || !/^[a-f0-9]{48}$/.test(token.token || '')) { token = { token: require('crypto').randomBytes(24).toString('hex') }; store.set('pr-link', token); }
  const s = { version: VERSION, platform, store, logger, settings, rootPath, registry: { get: () => null }, executor: { running: false }, host: { held: 0 } };
  s.link = require('./pr/link').createLink({ token: token.token, onChange: (l) => { if (s.onLink) s.onLink(l); }, onSel: (x) => { if (s.onSel) s.onSel(x); } });
  s.updater = require('./updater').createUpdater({ http: platform.http, system: platform.system || null, getSettings: settings.get, current: VERSION, logger, root: rootPath, store });
  return s;
}
module.exports = { createServices, VERSION };
