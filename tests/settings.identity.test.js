'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { createSettings, upgrade } = require('../extension/core/settings');

const memStore = (data) => ({ get: (k, d) => (k in data ? data[k] : d), set: (k, v) => { data[k] = v; } });

test('identity v1.1: a saved Tomato accent (the old default) becomes MOE Violet once', () => {
  const s = createSettings(memStore({ settings: { ui: { accent: 'tomato', theme: 'dark' } } }));
  assert.strictEqual(s.get().ui.accent, 'moe');
  assert.strictEqual(s.get().ui.theme, 'dark');
});

test('identity v1.1: another accent is kept, and Tomato picked again after the move stays', () => {
  assert.strictEqual(upgrade({ ui: { accent: 'mint' } }).ui.accent, 'mint');
  assert.strictEqual(upgrade({ ui: { accent: 'tomato', brandV: 1 } }).ui.accent, 'tomato');
  const data = { settings: { ui: { accent: 'tomato' } } };
  const s = createSettings(memStore(data));
  s.update({ ui: { accent: 'tomato' } });
  assert.strictEqual(createSettings(memStore(data)).get().ui.accent, 'tomato');
});

test('identity v1.1: a new install starts in MOE Violet', () => {
  assert.strictEqual(createSettings(memStore({})).get().ui.accent, 'moe');
});
