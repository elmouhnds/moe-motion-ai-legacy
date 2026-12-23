'use strict';
/**
 * The licence window and its row in Settings (docs/features/LICENCE.md; the screen the owner approved). The states and the
 * rules are core/licence.js. While the licence is off nothing here is ever shown.
 */
const { h, icon } = require('./dom');
const openUrl = require('./openUrl');

const st = { key: '', error: '', busy: '' };
const nameOf = (app) => { const SC = require('./scope'), P = SC.pluginOf(app); return P ? SC.NAMES[P] : 'MOE Motion'; };
const days = (n) => `${n} day${n === 1 ? '' : 's'}`;

async function act(app, what, fn, done) {
  if (st.busy) return;
  Object.assign(st, { busy: what, error: '' }); app.render();
  let r;
  try { r = await fn(); } catch (e) { r = { ok: false, error: 'That did not work. Try again.' }; }
  st.busy = '';
  if (r && r.ok) { st.key = ''; if (done) done(r); } else st.error = (r && r.error) || '';
  app.render();
}

function open(app) { Object.assign(st, { key: '', error: '', busy: '' }); app.state.set({ modal: 'licence' }); }
/** At the panel's start: a first copy is welcomed once nothing else is open; a trial says when it is nearly over. */
function start(app, whenFree) {
  const L = app.services.licence;
  if (!L.active) return;
  const s = L.state();
  if (s.mode === 'first') whenFree(() => { if (L.state().mode === 'first') open(app); });
  else if (s.mode === 'trial' && s.days <= 3) app.toast(`Trial: ${days(s.days)} left`, 5000, 'info');
  L.renew().then((r) => { if (r) app.scheduleRender(); }).catch(() => {});
}

function entry(app) {
  const L = app.services.licence;
  const input = h('input', { class: 'txt lic-key', value: st.key, placeholder: 'Paste your key', 'data-fk': 'lic-key', maxlength: '80', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Licence key' });
  const go = () => act(app, 'key', () => L.activate(st.key));
  input.addEventListener('input', (e) => { st.key = e.target.value; });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  return [h('div', { class: 'lic-l' }, 'Licence key'),
    h('div', { class: 'lic-row' }, input, h('button', { class: 'btn primary', 'data-key': 'lic-go', disabled: !!st.busy, onclick: go }, st.busy === 'key' ? 'Checking' : 'Activate')),
    st.error ? h('div', { class: 'notice err', role: 'alert', 'data-key': 'lic-err' }, st.error) : h('div', { class: 'why' }, 'It is in the email you got after buying.')];
}

function sheet(app) {
  const L = app.services.licence, s = L.state(), name = nameOf(app), close = () => app.state.set({ modal: null });
  const box = (...kids) => h('div', { class: 'lic-form', 'data-key': `lic-${s.mode}` }, kids);
  const err = st.error ? h('div', { class: 'notice err', role: 'alert' }, st.error) : null;
  if (s.mode === 'on') {
    const free = Math.max(0, L.rules.computers - s.used);
    return [`${name} is active`, box(
      h('div', { class: 'lic-ok' }, h('span', { class: 'lic-ok-i' }, icon('check')), h('span', {}, h('b', {}, 'Licence active'), h('span', { class: 'why' }, `Key ending in ${s.tail}`))),
      h('div', { class: 'lic-pcs' },
        h('div', { class: 'lic-pc' }, h('b', {}, 'This computer'), h('button', { class: 'btn', 'data-key': 'lic-remove', disabled: !!st.busy, title: 'Frees this place, so the key works on another computer', onclick: () => act(app, 'remove', () => L.release()) }, st.busy ? 'Removing' : 'Remove')),
        h('div', { class: `lic-pc ${free ? 'free' : ''}` }, h('span', {}, free ? 'One more computer is free' : 'Your other computer'))),
      err, h('div', { class: 'why' }, `Works with no internet for ${L.rules.offlineDays} days, then checks once.`),
      h('div', { class: 'actions' }, h('button', { class: 'btn primary', 'data-key': 'lic-done', onclick: close }, 'Done')))];
  }
  if (s.mode === 'check') {
    return ['Connect once', box(h('div', { class: 'why' }, `${name} has worked with no internet for ${L.rules.offlineDays} days. Connect once so it can check your licence.`), err,
      h('div', { class: 'actions' }, h('button', { class: 'btn primary', 'data-key': 'lic-check', disabled: !!st.busy, onclick: () => act(app, 'check', () => L.renew(true)) }, st.busy ? 'Checking' : 'Check now')))];
  }
  const buy = L.buyUrl ? h('div', { class: 'actions' }, h('button', { class: 'btn', 'data-key': 'lic-buy', onclick: () => openUrl(L.buyUrl) }, 'Buy a licence')) : null;
  if (s.mode === 'over') {
    return [s.why === 'trial' ? 'Your trial has ended' : 'Your licence is not active', box(h('div', { class: 'why' }, 'Everything you made stays in your projects and keeps working. To use the tools again, add your key.'), entry(app), buy)];
  }
  if (s.mode === 'trial') return [`Trial: ${days(s.days)} left`, box(h('div', { class: 'why' }, 'Every tool works until then. Have a key already?'), entry(app), buy)];
  return [`Welcome to ${name}`, box(
    h('button', { class: 'lic-trial', 'data-key': 'lic-trial', onclick: () => { const n = L.startTrial(); close(); app.toast(`Trial on: ${days(n.days)} left`, 2600, 'ok'); } }, h('b', {}, `Try it for ${days(L.rules.trialDays)}`), h('span', {}, 'Every tool, no card needed')),
    h('div', { class: 'lic-or' }, 'or'), entry(app))];
}

/** Settings: one row that says where it stands. */
function row(app) {
  const L = app.services.licence;
  if (!L || !L.active) return null;
  const s = L.state();
  const [label, kind] = { on: ['Active', 'ok'], trial: [`Trial: ${days(s.days)} left`, 'warn'], over: [s.why === 'trial' ? 'Trial ended' : 'Not active', 'err'], check: ['Connect once to check', 'warn'], first: ['Not active yet', 'warn'] }[s.mode];
  return h('div', { 'data-key': 'lic-set' }, h('div', { class: 'section-h' }, 'Licence'), h('div', { class: 'set-group' },
    h('div', { class: 'field lic-f' }, h('label', {}, h('span', { class: `lic-pill ${kind}` }, label)), h('button', { class: 'btn', 'data-key': 'lic-open', onclick: () => open(app) }, s.mode === 'on' ? 'Manage' : 'Add a key'))));
}

module.exports = { sheet, row, open, start, st };
