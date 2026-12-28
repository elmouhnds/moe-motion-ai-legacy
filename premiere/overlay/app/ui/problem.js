'use strict';
/** "Send a problem" from Quick's settings: an email of the person's own (extension/app/ui/problem.js, without the panels' tools). */
const R = require('../../core/report'), openUrl = require('./openUrl');
const st = { phase: 'edit', note: '', id: null, subject: null, error: '', whole: true };
const fresh = (subject) => { Object.assign(st, { phase: 'edit', note: '', id: R.newId(), subject, error: '', whole: true }); };
function send(app, way) {
  const i = app.services.platform.info || {};
  const m = R.mail(R.build({ id: st.id, subject: st.subject, note: st.note, names: [], version: app.services.version, product: 'MOE Quick for Premiere Pro', ae: (app.state.get().hostInfo || {}).appVersion, system: [i.platform === 'win32' ? 'Windows' : i.platform, i.release].filter(Boolean).join(' ') }), way);
  if (!m.whole) app.copy(m.text);
  const ok = openUrl(m.url);
  Object.assign(st, { phase: ok ? 'opened' : 'edit', whole: m.whole, error: ok ? '' : 'Your email could not be opened' });
  app.render();
}
module.exports = { st, fresh, send, absorb: () => false };
