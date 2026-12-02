'use strict';
/* 1.0.2 review: Brand Font sets left-to-right only on text with no right-to-left script in it. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { applyFont } = require('../extension/features/brand/tools');

test('Brand Font: English text → ltr; Arabic role → rtl; Arabic or Hebrew text given the English font keeps its direction', async () => {
  const sent = [];
  const host = { call: async (op, a) => { sent.push(a); return { layers: [] }; } };
  const item = (id, text, rtl) => ({ layer: { id, text }, font: { ps: 'X' }, rtl });
  await applyFont.execute({ ctx: { comp: { id: 1 } }, host, prepared: { items: [item(1, 'Hello', false), item(2, 'مرحبا', true), item(3, 'مرحبا world', false), item(4, 'שלום', false)] } });
  const d = sent[0].items.map((x) => x.direction);
  assert.deepEqual(d, ['ltr', 'rtl', undefined, undefined]);
});
