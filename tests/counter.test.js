'use strict';
/**
 * v1.6 Number Counter (docs/features/COUNTER.md): one formatting code for the panel's preview and the Source Text
 * expression (counterFormat.SRC), the new symbols (Saudi riyal sign U+20C1, UAE dirham sign U+20C3, ر.س, د.إ, $ …),
 * old counters unchanged, the composer and its honest stand-in.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const CF = require('../extension/features/quick/counterFormat');

/**
 * Run the expression the way After Effects would: `effect("MOE Counter")(1).value` = v, `effect("MOE Sign")(1)` = the
 * menu (when given), and a TextStyle stand-in that records setText / setFont(value, startIndex, numOfCharacters) — the
 * After Effects 25.0 per-character call (expression reference, Text Style). Returns the text (and the styled runs).
 */
function runStyled(expr, v, menu) {
  const style = (text, fonts) => ({ text, fonts, setText: (t) => style(String(t), []), setFont: (f, k, n) => style(text, fonts.concat([{ f, k, n }])) });
  const effect = (name) => (name === 'MOE Sign' && menu === undefined ? () => { throw new Error('no such effect'); } : () => ({ value: name === 'MOE Sign' ? menu : v }));
  const src = expr.replace(/\n([^\n]+;)$/, '\nreturn $1');
  const out = new Function('effect', 'text', src)(effect, { sourceText: { style: style('', []) } }); // eslint-disable-line no-new-func
  return typeof out === 'string' ? { text: out, fonts: [] } : out;
}
const runExpr = (expr, v) => runStyled(expr, v).text;

const CASES = [
  {}, { decimals: 2 }, { style: 'compact', decimals: 1 }, { style: 'mmss' }, { style: 'hms', decimals: 1 }, { group: 'dot', decimals: 2 },
  { group: 'space' }, { group: 'none', pad: 5 }, { sign: 'both' }, { digits: 'arabic', decimals: 1 }, { currency: 'usd' }, { currency: 'sar' },
  { currency: 'sar', digits: 'arabic', style: 'compact', decimals: 1 }, { currency: 'aed', currencyAt: 'after' }, { style: 'compact', digits: 'arabic' }, { currency: 'percent', sign: 'both' }, { currency: 'percent', digits: 'arabic' },
  { currency: 'eur', mark: 'comma', group: 'dot', decimals: 2 }, { prefix: '+', suffix: ' users' }, { separator: false }
];
const VALUES = [0, 0.4, -0.4, 7, 12.5, 999.5, 1000, 48200, -50000, 123456.789, 999999, 3725.25, 1e9];

test('the preview and After Effects run ONE code: the expression gives exactly format() for every option and value', () => {
  for (const a of CASES) {
    const expr = CF.expression(a);
    assert.ok(!/[^\x00-\x7f]/.test(expr), `ASCII only: ${JSON.stringify(a)}`);
    assert.match(expr, /^\/\/ MOE Counter/);
    for (const v of VALUES) assert.equal(runExpr(expr, v), CF.format(v, a), `${JSON.stringify(a)} @ ${v}`);
  }
});

test('v1.21 MOE Sign: the riyal / dirham sign alone gets MOE Sign in the menu\'s weight; the digits keep the layer\'s font; the same text as the preview', () => {
  for (const a of [{ currency: 'sar' }, { currency: 'aed', digits: 'arabic', style: 'compact', decimals: 1 }, { currency: 'sar', sign: 'both', prefix: '~' }]) {
    const expr = CF.expression(Object.assign({ signWeight: 'medium' }, a));
    assert.ok(!/[^\x00-\x7f]/.test(expr), 'ASCII only');
    for (const v of [0, 7, -12.5, 48200, 1e6]) {
      const r = runStyled(expr, v);
      assert.equal(r.text, CF.format(v, a), 'the text is exactly the preview\'s');
      const at = r.text.search(/[\u20C1\u20C3]/);
      assert.deepEqual(r.fonts, [{ f: 'MOESign-Medium', k: at, n: 1 }], 'one character — the sign — and nothing else');
    }
  }
  const e = CF.expression({ currency: 'sar', signWeight: 'light' });
  assert.equal(runStyled(e, 5, 5).fonts[0].f, 'MOESign-Black', 'the MOE Sign menu in Effect Controls picks the weight');
  assert.equal(runStyled(e, 5, 9).fonts[0].f, 'MOESign-Black', 'clamped to the five weights');
  assert.equal(runStyled(e, 5).fonts[0].f, 'MOESign-Light', 'no menu: the weight chosen when it was applied');
  assert.equal(CF.expression({ currency: 'sar', signFont: 'layer' }), CF.expression({ currency: 'sar', signFont: 'layer', signWeight: 'black' }), "the layer's font: the plain v1.6 expression");
  assert.ok(!/setFont/.test(CF.expression({ currency: 'usd' })) && !/setFont/.test(CF.expression({ currency: 'sar', signFont: 'layer' })), 'no MOE Sign for $ or when the layer keeps its font');
  assert.deepEqual(CF.SIGN_FONTS, ['MOESign-Light', 'MOESign-Regular', 'MOESign-Medium', 'MOESign-Bold', 'MOESign-Black']);
});

test('the formats read right: grouping, marks, short numbers, time, zeros, sign, Arabic digits', () => {
  const f = (v, a) => CF.format(v, a);
  assert.equal(f(1234.5, { decimals: 1 }), '1,234.5');
  assert.equal(f(1234567.891, { group: 'dot', decimals: 2 }), '1.234.567,89', 'a dot grouping takes a comma mark');
  assert.equal(f(48200, { style: 'compact', decimals: 1 }), '48.2K');
  assert.equal(f(999999, { style: 'compact', decimals: 1 }), '1.0M', 'never 1000.0K');
  assert.equal(f(125, { style: 'mmss' }), '2:05');
  assert.equal(f(3725.5, { style: 'hms', decimals: 1 }), '1:02:05.5');
  assert.equal(f(7, { pad: 3, group: 'none' }), '007');
  assert.equal(f(25, { sign: 'both' }), '+25'); assert.equal(f(0, { sign: 'both' }), '0'); assert.equal(f(-0.4, {}), '0', 'no "-0"');
  assert.equal(f(1500.5, { digits: 'arabic', decimals: 1 }), '١٬٥٠٠٫٥', 'Arabic-Indic digits with the Arabic separators');
});

test('the riyal and dirham are SIGNS (U+20C1, U+20C3): always left of the value with a space, held left-to-right; no letters', () => {
  const L = (x) => `\u202A${x}\u202C`;
  assert.equal(CF.format(1500, { currency: 'sar' }), L('\u20C1\u00A01,500'));
  assert.equal(CF.format(1500, { currency: 'sar', currencyAt: 'after' }), L('\u20C1\u00A01,500'), 'the rules fix the place: after is ignored');
  assert.equal(CF.format(2500, { currency: 'aed' }), L('\u20C3\u00A02,500'));
  assert.equal(CF.format(-50000, { currency: 'usd' }), '-$50,000');
  assert.equal(CF.format(25, { currency: 'percent' }), '25%');
  assert.deepEqual(CF.CURRENCIES.map((c) => c[0]), ['none', 'sar', 'aed', 'usd', 'eur', 'gbp', 'percent'], 'no letter abbreviations');
  for (const c of CF.CURRENCIES) assert.ok([...c[1]].length <= 1, `${c[0]} is one character`);
});

test('Arabic digits: Short says ألف · مليون (never K); the percent is ٪; the line stays readable left-to-right with the sign at the left', () => {
  assert.equal(CF.format(48200, { style: 'compact', decimals: 1, digits: 'arabic' }), '\u202A\u0664\u0668\u066B\u0662\u00A0\u0623\u0644\u0641\u202C');
  assert.equal(CF.format(2500000, { style: 'compact', decimals: 1, digits: 'arabic' }).includes('\u0645\u0644\u064A\u0648\u0646'), true, 'مليون');
  assert.equal(CF.format(48200, { style: 'compact', decimals: 1, digits: 'arabic', currency: 'sar' }), '\u202A\u20C1\u00A0\u0664\u0668\u066B\u0662\u00A0\u0623\u0644\u0641\u202C', 'the sign first, then the number and its word');
  assert.equal(CF.format(25, { currency: 'percent', digits: 'arabic' }), '\u202A\u0662\u0665\u066A\u202C');
  assert.equal(CF.format(48200, { style: 'compact', decimals: 1 }), '48.2K', 'Latin digits keep K');
});

test('a counter made before v1.6 (decimals, prefix, suffix, separator) writes the same text as before', () => {
  // the v0.x expression, kept here as the reference
  const old = ({ decimals, prefix, suffix, separator }, v) => {
    const p = Math.abs(v).toFixed(decimals).split('.');
    if (separator) p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (v < 0 ? '-' : '') + prefix + p.join('.') + suffix;
  };
  for (const a of [{ decimals: 0, prefix: '$', suffix: '', separator: true }, { decimals: 2, prefix: '', suffix: '%', separator: false }, { decimals: 1, prefix: 'x', suffix: 'k', separator: true }]) {
    for (const v of [0, 7, 12.5, 1000, 123456.789, -50000, -3.25]) assert.equal(CF.format(v, a), old(a, v), `${JSON.stringify(a)} @ ${v}`);
  }
});

test('Quick Counter in the mock: the new symbol is written as the real character, settle adds the overshoot key, the card warns about the font', async () => {
  const { createTestServices } = require('./helpers/harness');
  const { TA } = require('./fixtures/layout');
  const { studioComp } = require('./fixtures/studio');
  const { services, comp } = await createTestServices(studioComp([{ name: 'Title', text: '0', selected: true, transform: TA({ pos: [960, 540] }) }], { comp: { time: 1 } }));
  const args = { from: 0, to: 1000, duration: 1, currency: 'sar', settle: true, style: 'compact', decimals: 1 };
  const tool = services.registry.get('quick.counter');
  const card = require('../extension/core/toolcard').card(tool, Object.assign(require('../extension/core/schema').defaults(tool.params), args), await services.executor.readContext(), services);
  assert.ok(card.warnings.some((w) => /font/.test(w)), 'the new sign needs a font — said before Apply');
  const r = await services.executor.run('quick.counter', args);
  assert.equal(r.status, 'success', JSON.stringify(r.errors || r.verification));
  const L = comp._layers.find((l) => l.name === 'Title');
  assert.match(L.property('ADBE Text Properties').property('ADBE Text Document').expression, /\\u20C1/);
  const keys = r.result.keys.items[0].written;
  assert.equal(keys.length, 3, 'from, the settle overshoot, to');
  assert.ok(Math.abs(keys[1].value - 1040) < 1e-6 && keys[2].value === 1000);
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
});

test('v1.21 MOE Sign on the mock: the MOE Sign menu (five weights, set before its value), the font checked first, refused before writing when it cannot show', async () => {
  const { createTestServices } = require('./helpers/harness');
  const { TA } = require('./fixtures/layout');
  const { studioComp } = require('./fixtures/studio');
  const mk = (extra) => createTestServices(Object.assign(studioComp([{ name: 'Price', text: '0', selected: true, transform: TA({ pos: [960, 540] }) }], { comp: { time: 0 } }), extra || {}));
  const args = { from: 0, to: 3.45, duration: 1, decimals: 2, currency: 'sar', signWeight: 'black' };
  const { services, comp } = await mk();
  const r = await services.executor.run('quick.counter', args);
  assert.equal(r.status, 'success', JSON.stringify(r.errors || r.verification));
  const L = comp._layers.find((l) => l.name === 'Price');
  const fx = L.property('ADBE Effect Parade');
  const menu = fx.property('MOE Sign');
  assert.ok(menu, 'a MOE Sign menu on the layer');
  assert.equal(menu.property(1).value, 5, 'Black = the fifth item');
  assert.match(L.property('ADBE Text Properties').property('ADBE Text Document').expression, /setFont\(f, k, 1\)/);
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
  assert.equal(fx.numProperties, 0, 'Restore removes both MOE effects');

  const missing = await mk({ fonts: [[{ postScriptName: 'Tajawal-Black', familyName: 'Tajawal', styleName: 'Black', writingScripts: [0, 4] }]] });
  const m = await missing.services.executor.run('quick.counter', args);
  assert.notEqual(m.status, 'success');
  assert.match(JSON.stringify(m.errors || m), /MOE Sign Black is not installed/);
  const ML = missing.comp._layers.find((l) => l.name === 'Price');
  assert.equal(ML.property('ADBE Effect Parade').numProperties, 0, 'nothing written');
  assert.equal(ML.property('ADBE Text Properties').property('ADBE Text Document').expression, '');

  const old = await mk({ aeVersion: '24.6.0x12' });
  const o = await old.services.executor.run('quick.counter', args);
  assert.match(JSON.stringify(o.errors || o), /needs After Effects 25\.0 or later/);

  const own = await mk({ fonts: [] });
  const w = await own.services.executor.run('quick.counter', Object.assign({}, args, { signFont: 'layer' }));
  assert.equal(w.status, 'success', "the layer's own font: no check, no menu");
  assert.ok(!own.comp._layers.find((l) => l.name === 'Price').property('ADBE Effect Parade').property('MOE Sign'));
});

test('the composer: every setting is a valid Quick Counter arg; the riyal shows as its sign, always left, no Place; one big button on the Text page', async () => {
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node;
  const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
  dom.window.HTMLCanvasElement.prototype.getContext = () => noop; // draws nothing; measureText is not a number, so no glyph
  const { createTestServices } = require('./helpers/harness');
  const { createState } = require('../extension/app/ui/state');
  const { services } = await createTestServices(require('../dev/preview-fixture.js'));
  const ctx = await services.executor.readContext();
  const V = require('../extension/app/ui/views/counter');
  const S = require('../extension/core/schema');
  const tool = services.registry.get('quick.counter');
  assert.ok(S.validateArgs(tool.params, Object.assign(S.defaults(tool.params), V.DEFAULTS)).ok, 'the defaults are the tool\'s args');
  services.store.set(V.KEY, { currency: 'sar' });
  const app = { services, env: { mode: 'panel' }, state: createState({ ctx, studio: {}, args: {}, running: null, view: 'counter' }), toast: () => {}, go: () => {}, render: () => {}, scheduleRender: () => {} };
  const el = V.render(app);
  const keys = [...el.querySelectorAll('[data-key]')].map((x) => x.getAttribute('data-key'));
  // v1.9 the Instrument (the owner: "the Counter page the same way" as Entry): controls on what they change
  for (const k of ['cn-stage', 'cn-frame', 'cn-digits-arabic', 'cn-at-before', 'cn-cap', 'ccx-f-cn-from', 'ccx-f-cn-to', 'cn-led-settle', 'cn-top', 'ccx-strip-cn-sym', 'ccx-cn-sym-sar', 'ccx-cn-sym-aed', 'ccx-cn-sym-usd',
    'cn-styles', 'ccx-cn-style-compact', 'cn-deck', 'ccx-n-cn-dur', 'ccx-n-cn-dec', 'ccx-n-cn-pad', 'cn-feel', 'cn-format', 'ccx-cn-group-space', 'cn-bar']) assert.ok(keys.includes(k), k);
  for (const gone of ['ccx-strip-cn-at', 'ccx-mod-count', 'cn-at-after']) assert.ok(!keys.includes(gone), `${gone}: gone (the riyal has only the left side — its rule)`);
  assert.ok(el.querySelector('[data-key="cn-frame"] [data-key="cn-at-before"]').disabled, 'the riyal\'s left arrow is shown, fixed');
  assert.ok(el.querySelector('[data-key="cn-top"] [data-key="ccx-strip-cn-sym"]'), 'the signs stand beside the stage');
  assert.match(el.textContent, /the sign always left, a space/);
  services.store.set(V.KEY, { currency: 'usd', currencyAt: 'auto' });
  const el2 = V.render(app);
  assert.equal(el2.querySelector('[data-key="cn-at-before"]').getAttribute('aria-checked'), 'true', 'the dollar stands before by default');
  el2.querySelector('[data-key="cn-at-after"]').click();
  assert.equal(V.argsOf(app).currencyAt, 'after', 'the right-edge arrow puts it after');
  services.store.set(V.KEY, { currency: 'sar' });
  assert.ok(el.textContent.includes('\u20C1'), 'the sign itself (drawn by the bundled sign font), never letters');
  void noop;
  const CP = require('../extension/app/ui/layoutControlPages');
  // v1.13.2 (the owner: keep the Counter page, show the two pages in step): no Count card — the Text tab has a
  // Text · Numbers switch on both pages, and the Counter lights the Text tab
  assert.ok(!CP.groupsFor({ services }, 'text', {}).some((x) => x.id === 'tx-count'), 'the switch replaced the Count card');
  const LP = require('../extension/app/ui/layoutPanel');
  // v1.16: Animate · Tools · Numbers; v1.24: + My presets, the text library (the Text page's side is remembered; the Counter is Numbers)
  const docs = new Map(), store = { get: (k, d) => (docs.has(k) ? docs.get(k) : d), set: (k, v) => docs.set(k, v) };
  for (const [cur, side, want] of [['cc-text', 'anim', 'tx-sw-anim'], ['cc-text', 'tools', 'tx-sw-tools'], ['counter', 'anim', 'tx-sw-counter'], ['text', 'tools', 'tx-sw-library']]) {
    store.set(CP.TEXT_SIDE, side);
    const sw = LP.textSwitch({ go: () => {}, services: { store } }, cur);
    assert.equal(sw.querySelector('[aria-selected="true"]').getAttribute('data-key'), want);
    assert.equal(sw.querySelectorAll('[role="tab"]').length, 4);
  }
  assert.equal(require('../extension/app/ui/panels').TAB_OF.counter, 'cc-text'); assert.equal(require('../extension/app/ui/panels').TAB_OF.text, 'cc-text');
  assert.ok(!require('../extension/app/ui/panels').PANELS.animate.tabs.some(([id]) => id === 'counter'), 'no Counter tab (the owner: one place)');
  const css = require('fs').readFileSync(require('path').join(__dirname, '../extension/css/tokens.css'), 'utf8');
  // v1.21: the panel draws the signs from MOE Sign, the same five fonts After Effects uses (every weight has both)
  for (const w of ['Light', 'Regular', 'Medium', 'Bold', 'Black']) assert.match(css, new RegExp(`moe-sign/MOESign-${w}\\.ttf[\\s\\S]*?unicode-range: U\\+0020,U\\+20C1,U\\+20C3`));
  // the signs are a family of their own, after MOE Display: a face with one exact weight inside MOE Display takes every
  // letter of that weight away from Alexandria (its range has none), and before it MOE Sign would draw the spaces
  const faces = css.match(/@font-face \{[^}]*\}/g).filter((x) => /font-family: "MOE Display"/.test(x));
  assert.ok(faces.length === 2 && faces.every((x) => /font-weight: 100 900;/.test(x) && /alexandria/.test(x)), 'MOE Display is Alexandria alone, every weight');
  assert.match(css, /--display: "MOE Display", "MOE Sign", "MOE Sora"/);
  assert.ok(require('fs').existsSync(require('path').join(__dirname, '../extension/assets/fonts/moe-sign/MOESign-Black.ttf')));
});
