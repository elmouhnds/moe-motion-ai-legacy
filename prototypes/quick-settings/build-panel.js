'use strict';
/**
 * Dev: build a single-file, clickable web preview of the panel → dist/web-preview/index.html
 *   node tools/build-web-preview.js
 *
 * What runs inside: the real panel code (extension/**) and the real host ExtendScript files
 * (extension/host/*.jsx) against the After Effects mock (tests/mock/ae-mock.js) with a preview
 * fixture comp — exactly what `npm run preview` runs, but with no server and no eval:
 *   - every CommonJS module is wrapped in a function at build time;
 *   - every host .jsx (each is one IIFE expression) is wrapped as `function () { return (...) }`;
 *   - the panel's two evalScript shapes (load host, MOE_dispatch) are recognised and called directly;
 *   - the host JSON reader's eval (lib/json.jsx) is replaced by the browser's JSON.parse.
 * That keeps it working on pages whose Content-Security-Policy forbids eval / new Function.
 * Not After Effects: nothing touches a real project; reload resets everything.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist/web-preview');
const VERSION = require('../package.json').version;

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
const rel = (f) => `/${path.relative(ROOT, f).split(path.sep).join('/')}`;

const jsFiles = [
  ...walk(path.join(ROOT, 'extension')).filter((f) => f.endsWith('.js') && !/extension\/lib\/CSInterface\.js$/.test(f)),
  ...['dev/platform-mem.js', 'dev/demo-ai.js', 'dev/preview-fixture.js', 'dev/preview-fixture-layout.js', 'dev/preview-fixture-studio.js', 'dev/preview-fixture-comp.js', 'tests/mock/ae-mock.js', 'tests/mock/ae-expr.js'].map((f) => path.join(ROOT, f))
];
const jsxFiles = walk(path.join(ROOT, 'extension/host')).filter((f) => f.endsWith('.jsx'));
const jsonFiles = walk(path.join(ROOT, 'extension')).filter((f) => f.endsWith('.json'));

const noCloseScript = (src, f) => { if (/<\/script/i.test(src)) throw new Error(`${f} contains </script>`); return src; };
const LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);
const asString = (s) => JSON.stringify(s).replace(/<\//g, '<\\/').split(LS).join('\\u2028').split(PS).join('\\u2029');

const mods = jsFiles.map((f) => `${asString(rel(f))}: function (module, exports, require) {\n${noCloseScript(fs.readFileSync(f, 'utf8'), f)}\n}`).join(',\n');
const jsxFns = jsxFiles.map((f) => {
  const src = fs.readFileSync(f, 'utf8').replace(/\s+$/, '').replace(/;$/, '');
  // lib/json.jsx parses with eval after a strict-JSON regex (ExtendScript has no JSON); here the
  // browser's JSON.parse takes its place (same strict JSON, no eval).
  const after = /lib\/json\.jsx$/.test(f) ? ' window.MOE.json.parse = function (t) { return JSON.parse(String(t)); };' : '';
  return `${asString(rel(f))}: function () { var r = (\n${noCloseScript(src, f)}\n);${after} return r; }`;
}).join(',\n');
const texts = [...jsxFiles, ...jsonFiles].map((f) => `${asString(rel(f))}: ${asString(fs.readFileSync(f, 'utf8'))}`).join(',\n');

const PV = path.join(ROOT, 'extension/assets/previews');
const previewImgs = JSON.stringify(fs.existsSync(PV) ? Object.fromEntries(fs.readdirSync(PV).filter((f) => f.endsWith('.webp')).map((f) => [f, `data:image/webp;base64,${fs.readFileSync(path.join(PV, f)).toString('base64')}`])) : {});
// every bundled font (Sora, and since v1.1 Alexandria latin + arabic) as a data URL — the page has no files next to it
const css = fs.readFileSync(path.join(ROOT, 'extension/css/tokens.css'), 'utf8').replace(/url\("\.\.\/assets\/fonts\/([a-z0-9-]+\.woff2)"\)/g, (m, f) => `url("data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'extension/assets/fonts', f)).toString('base64')}")`)
  + '\n' + fs.readFileSync(path.join(ROOT, 'extension/css/app.css'), 'utf8')
  + '\n' + fs.readFileSync(path.join(ROOT, 'extension/css/styles.css'), 'utf8');

const html = `<!doctype html><html lang="en" dir="ltr" data-theme="black" data-accent="moe"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MOE panel</title>
<style>
${css}
${fs.readFileSync(path.join(ROOT, 'extension/css/px.css'), 'utf8')}
html, body { height: 100%; margin: 0; background: var(--bg); }
body { overflow: hidden; }
#app { height: 100%; }
</style></head><body><div id="app"></div>
<script>window.__OPTS = {/*OPTS*/};</script>
<script>
window.__MODS = {
${mods}
};
window.__JSX = {
${jsxFns}
};
window.__TEXT = {
${texts}
};
// v0.98 bundled previews (MOE renderer sprites) as data URLs — the preview page has no files next to it
window.__PREVIEW_IMG = ${previewImgs};
</script>
<script>
(function () {
  /* ---------- CommonJS without eval ---------- */
  var cache = {};
  function dirname(p) { return p.slice(0, p.lastIndexOf('/')); }
  function normalize(p) { var out = []; p.split('/').forEach(function (s) { if (s === '..') out.pop(); else if (s !== '.' && s !== '') out.push(s); }); return '/' + out.join('/'); }
  function fetchText(url) { if (!(url in window.__TEXT)) throw new Error('Cannot load ' + url); return window.__TEXT[url]; }
  function load(abs) {
    if (/\\.json$/.test(abs)) { if (!cache[abs]) cache[abs] = { exports: JSON.parse(fetchText(abs)) }; return cache[abs].exports; }
    var file = window.__MODS[abs] ? abs : window.__MODS[abs + '.js'] ? abs + '.js' : abs + '/index.js';
    if (!window.__MODS[file]) throw new Error('Preview has no module ' + abs);
    if (cache[file]) return cache[file].exports;
    var module = { exports: {} };
    cache[file] = module;
    window.__MODS[file](module, module.exports, makeRequire(dirname(file)));
    return module.exports;
  }
  function makeRequire(base) { return function (id) { if (id.charAt(0) !== '.' && id.charAt(0) !== '/') throw new Error('Preview has no Node built-in "' + id + '"'); return load(id.charAt(0) === '/' ? normalize(id) : normalize(base + '/' + id)); }; }
  window.require = makeRequire('/');

  var opts = { scene: 'layout', theme: 'black', layout: 'control', plug: 'animate' };
  for (var ok in window.__OPTS) opts[ok] = window.__OPTS[ok];
  var say = function (m) { try { window.parent.postMessage(Object.assign({ moe: 1 }, m), '*'); } catch (e) { /* alone */ } };
  window.__MOE_PREVIEW = true;
  window.addEventListener('error', function (e) { say({ t: 'err', msg: String(e.message) }); });
  /* ---------- simulated After Effects ---------- */
  try {
    var mock = require('/tests/mock/ae-mock.js');
    var fixture = require({ layout: '/dev/preview-fixture-layout.js', studio: '/dev/preview-fixture-studio.js' }[opts.scene] || '/dev/preview-fixture.js');
    var byText = new Map();
    for (var p in window.__JSX) byText.set(window.__TEXT[p], window.__JSX[p]);
    mock.installAE(window, fixture, {
      readFile: fetchText,
      evalCode: function (text) { var fn = byText.get(text); if (!fn) throw new Error('Unknown host file'); return fn(); }
    });
    var STR = '("(?:[^"\\\\\\\\]|\\\\\\\\.)*")';
    var DISPATCH = new RegExp('^\\\\(typeof MOE_dispatch==="function"\\\\)\\\\?MOE_dispatch\\\\(' + STR + ',' + STR + '\\\\):"MOE_NOT_LOADED"$');
    var LOADHOST = new RegExp('MOE_ROOT=' + STR + ';return String\\\\(\\\\$\\\\.evalFile\\\\(new File\\\\(' + STR + '\\\\)\\\\)\\\\)');
    var cs = {
      evalScript: function (script, cb) {
        setTimeout(function () {
          var r, m;
          try {
            if ((m = DISPATCH.exec(script))) r = typeof window.MOE_dispatch === 'function' ? window.MOE_dispatch(JSON.parse(m[1]), JSON.parse(m[2])) : 'MOE_NOT_LOADED';
            else if ((m = LOADHOST.exec(script))) {
              try { window.$.global.MOE_ROOT = JSON.parse(m[1]); r = String(window.$.evalFile(new window.File(JSON.parse(m[2])))); } catch (e) { r = 'MOE_HOST_INIT_ERROR ' + e.message + ' (line ' + e.line + ')'; }
            } else r = 'EvalScript error.';
          } catch (e) { r = 'EvalScript error.'; }
          cb(r === undefined ? 'undefined' : String(r));
        }, 12);
      }
    };
    var mem = require('/dev/platform-mem.js');
    var platform = mem.createMemPlatform({ apiKey: 'sk-ant-preview-demo', http: require('/dev/demo-ai.js') });
    require('/extension/app/main.js').start({ cs: cs, root: '/extension', platform: platform, mode: opts.plug ? 'panel' : undefined, panel: opts.plug || undefined, ui: { layout: opts.layout, theme: opts.theme, accent: 'moe', splash: false, banners: true, motion: 'calm', motionV: 2, /* v0.75: like the panel — previews play under the mouse */ seenVersion: '${VERSION}' /* the page opens on the panel itself, not on What's new */ } }).then(function (app) {
      window.__app = app;
      document.addEventListener('keydown', function (e) { if (e.key === 'F5') e.stopPropagation(); }, true);
      window.addEventListener('message', function (e) { var d = e.data || {}; if (d.t === 'show') show(d); });
      say({ t: 'ready', plug: opts.plug });
    });
  } catch (e) {
    document.getElementById('app').innerHTML = '<div class="pv-err"></div>';
    document.querySelector('.pv-err').textContent = 'The preview could not start: ' + (e && e.message);
  }

  /* ---------- the proposals: switch one on, open its page ---------- */
  function show(d) {
    var app = window.__app, PS = require('/extension/app/ui/pxScreens.js');
    var cls = document.documentElement.classList;
    window.__PROP = {}; window.__PXOV = {};
    [].slice.call(cls).forEach(function (c) { if (/^px-/.test(c)) cls.remove(c); });
    if (d.v && d.v !== 'before') { window.__PROP[d.id] = d.v; cls.add('px-' + d.id); cls.add('px-' + d.id + '-' + d.v); }
    var on = d.v && d.v !== 'before';
    PS.stopUp(); if (d.fresh) PS.reset();
    var keep = {}; if (app.state.get().pxErr) keep.pxErr = null; if (app.state.get().modal) keep.modal = null; keep.toast = null; app.state.set(keep);
    var FX1 = function () { return require('/extension/app/ui/studio/sections.js').byId('animate').tiles.filter(function (t) { return (t.tags || []).indexOf('FX') >= 0; })[0].id; };
    var nav = {
      text1: function () { app.go('text'); }, reveals: function () { app.state.set(function (s) { return { view: 'animate', studio: Object.assign({}, s.studio, { animate: { tab: 'library', filter: on ? 'FX' : 'In', q: '', tile: on ? FX1() : require('/extension/app/ui/studio/sections.js').byId('animate').tiles[0].id, filled: null, open: false } }) }; }); }, hero: function () { app.go(d.sub || 'cc-deliver'); }, templates: function () { app.go(on && d.v === 'tabs' ? 'cc-design' : 'templates'); },
      deliver: function () { app.go('cc-deliver'); }, bgcap: function () { app.go('backgrounds'); }, head: function () { app.go(d.sub || 'cc-move'); },
      looknum: function () { app.go(d.sub || 'cc-looks'); }, sliders3: function () { app.go(d.sub || 'entry'); [200, 500, 900].forEach(function (ms) { setTimeout(function () { var e = document.querySelector('.en-deck, .mb-dials'), c = e && e.closest('.content'); if (c) c.scrollTop += Math.round(e.getBoundingClientRect().top - c.getBoundingClientRect().top - c.clientHeight * 0.4); }, ms); }); }, sliders: function () { app.go(d.sub || 'entry'); }, apply: function () { app.go(d.sub || 'cc-looks'); },
      effector: function () { var MC = require('/extension/app/ui/studio/mographComposer.js'); app.services.store.set(MC.KEY, Object.assign({}, MC.stateOf(app), { mode: 'more' }));
        app.state.set(function (s) { return { view: 'layout', studio: Object.assign({}, s.studio, { 'layout-more': { tab: 'library', filter: 'Effectors', q: '', tile: d.tile || 'efImage', filled: null, open: true } }) }; }); },
      liveupd: function () { app.go('cc-move'); setTimeout(function () { PS.startUpdate(app, on ? d.v : 'before'); }, 420); },
      check: function () { app.go('diagnostics'); },
      report: function () { app.go('cc-looks'); if (on) app.state.set({ pxErr: true }); else app.toast('Thick Glass: After Effects stopped at step 3 (glass.map)', 600000, 'err'); },
      licence: function () { app.go(on ? 'cc-move' : 'settings'); if (on) { PS.st.lic = d.sub || 'first'; PS.st.bad = false; PS.st.key = ''; app.state.set({ modal: 'px-licence' }); } },
      onestyle: function () { if (!on && d.sub) { app.services.settings.update({ ui: { layout: d.sub } }); app.go('home'); } else { app.services.settings.update({ ui: { layout: 'control' } }); app.go('settings'); } }
    }[d.id];
    if (nav) nav();
    app.render();
    setTimeout(function () { var c = document.querySelector('.content, .main'); [].forEach.call(document.querySelectorAll('.content, .main, .view'), function (x) { x.scrollTop = 0; });
      if (d.id === 'effector') { var f = document.querySelector('.st-ins, .st-inspector, .form'); var bx = document.querySelector('.content'); if (f && bx) bx.scrollTop += f.getBoundingClientRect().top - bx.getBoundingClientRect().top; }
      if (d.id === 'sliders') { var k = document.querySelector(d.sub === 'cc-move' ? '.mb-dials' : '.en-deck'); if (k) k.scrollIntoView({ block: 'center' }); }
      say({ t: 'shown', id: d.id, v: d.v }); }, 350);
  }
}());
</script></body></html>
`;

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'panel.html'), html);
console.log(`dist/web-preview/index.html  ${(html.length / 1024 / 1024).toFixed(2)} MB  (${jsFiles.length} modules, ${jsxFiles.length} host files)`);
