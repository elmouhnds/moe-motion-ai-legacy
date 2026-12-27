const mk=(s,list)=>{for(const [a,b,n=1] of list){const c=s.split(a).length-1;if(c!==n)throw Error('patch '+c+': '+a.slice(0,90));s=s.split(a).join(b)}return s};
module.exports=(f,s)=>{
 if(/app\/ui\/pie\.js$/.test(f))return mk(s,[
  ["  const list = h('div', { class: 'pie-res-list', role: 'listbox' });","  const gear = standalone && window.__Q.on ? h('button', { class: 'pie-set', title: 'Settings', 'aria-label': 'Settings', onclick: () => { app.quickSheet = true; close(); require('./quickSettings').open(app); } }, icon('gear', 'sm')) : null;\n  const list = h('div', { class: 'pie-res-list', role: 'listbox' });"],
  ["svg, buttons, centre, cancel, res);","svg, buttons, centre, cancel, gear, res);"],
  [".pie-centre, .pie-x",".pie-set, .pie-centre, .pie-x",2]]);
 if(/app\/ui\/shell\.js$/.test(f))return mk(s,[
  ["    const close = () => {\n      const started","    const close = () => {\n      if (app.quickSheet) return;\n      const started"],
  ["    if (app.quickShape) requestAnimationFrame(app.quickShape);\n  }","    if (window.__Q.on) require('./quickSettings').draw(app);\n    if (app.quickShape) requestAnimationFrame(app.quickShape);\n  }"],
  ["  app.applyAppearance = () => theme.apply(services.settings.get().ui);","  app.applyAppearance = () => (window.__Q.on ? require('./quickSettings').wear(app) : theme.apply(services.settings.get().ui));"],
  ["  app.showQuick = () => {","  app.closeQuick = () => { if (env.cs && env.cs.closeExtension) env.cs.closeExtension(); };\n  app.showQuick = () => {"]]);
 if(/views\/quickHome\.js$/.test(f))return mk(s,[
  ["module.exports = { render,","module.exports = { picker, stOf, setSt, render,"],
  ["  const kind = Q.modeHere(app, pie) === 'mine' ? 'none' : kindOf(app);\n","  const kind = Q.modeHere(app, pie) === 'mine' ? 'none' : kindOf(app);\n  if (window.__Q.on) return h('div', { class: 'view cc-page qh', 'data-key': 'qh' }, h('div', { class: 'qh-l', style: { maxWidth: '420px', margin: '0 auto', width: '100%' } }, stage(app, s, pie, kind), slotCard(app, s, pie, kind),\n    h('button', { class: 'qh5-key', 'data-key': 'qh5', onclick: () => { require('../quickSettings').tab('open'); app.go('settings'); } }, h('span', { class: 'qh-caps' }, (COMBOS.find(([id]) => id === (pie.globalKey || 'ctrl+shift+space')) || COMBOS[0])[1].map((c) => h('kbd', {}, c))), h('span', {}, 'Settings'))));\n"],
  ["const modesHere = (app) => {","const modesHere = (app) => { if (window.__Q.on) return Q.MODES.filter(([id]) => id !== 'moe');"]]);
 if(/views\/settings\.js$/.test(f))return mk(s,[["function pluginSettings(app, st, P, SC, keyInput, key) {","function pluginSettings(app, st, P, SC, keyInput, key) {\n  if (P === 'quick' && window.__Q.on) return h('div', { class: 'view' }, require('../quickSettings').page(app));"]]);
 if(/icons-ui\.js$/.test(f))return mk(s,[['module.exports = {','module.exports = {\n  "chevronLeft": "<path d=\\"m15 18-6-6 6-6\\"/>",\n  "send": "<path d=\\"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7\\"/><rect x=\\"2\\" y=\\"4\\" width=\\"20\\" height=\\"16\\" rx=\\"2\\"/>",\n  "restore": "<path d=\\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\\"/><path d=\\"M3 3v5h5\\"/>",']]);
 return s};
