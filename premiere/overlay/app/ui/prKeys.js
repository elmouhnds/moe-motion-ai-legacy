'use strict';
/** The shortcuts MOE Quick presses in Premiere Pro, and the person's own where they changed one: in the wheel's settings, About. */
const { h } = require('./dom'), C = require('../../core/pr/commands'), RUN = require('../../core/pr/run');
function list(app) {
  const own = RUN.keysOf(app);
  const put = (name, text) => {
    const t = text.trim(), k = C.parseKey(t), next = Object.assign({}, own), c = C.commandOf(name);
    if (t && !k) { put.bad = name; app.render(); return; }
    put.bad = null; if (!t || k.text === c[2]) delete next[name]; else next[name] = k.text;
    app.services.store.set('pr-keys', next); app.render();
  };
  return h('div', { class: 'prq-keys', 'data-key': 'prq-keys' }, h('p', {}, 'For some commands MOE Quick presses Premiere’s own shortcut. These are Adobe’s: write yours, like Ctrl+Shift+N, where you changed one.'),
    C.COMMANDS.map((c) => { const i = h('input', { class: 'txt', type: 'text', value: C.keyFor(c[0], own), placeholder: 'None', spellcheck: 'false', 'aria-label': `Shortcut of ${C.base(c[0])}`, 'data-fk': `prk-${c[0]}` });
      i.addEventListener('change', () => put(c[0], i.value)); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') i.blur(); });
      return h('label', { 'data-key': `prk-${c[0]}` }, h('span', {}, C.base(c[0])), i); }));
}
module.exports = { list };
