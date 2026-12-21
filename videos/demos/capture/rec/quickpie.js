/** MOE Quick Home › After Effects: the pie of After Effects' own commands (published default shortcuts) for each kind of
 * selection — the stage redraws for Keys, Layer, Text, Shapes, Nothing; a slice says what it does and its shortcut.
 * Nothing runs here (the preview's mock host does not answer After Effects' menu commands). */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const p = await D.open(b, R, { panel: 'quick', height: 1000 });
  const kind = (n) => p.locator(`.qh-kinds button:has-text("${n}") >> visible=true`).first();
  const slice = (i) => p.locator(`.qh-pie button[title^="${i} · "] >> visible=true`).first();
  const r = new R.Rec(p, id, D.region({ x: 29, y: 72 }, 1000));
  const h = r.rel(await p.locator('.qh-pie >> visible=true').first().boundingBox());
  await r.intro(p.locator('.qh-pie').first());
  const steps = [['Keys', 'Keys', 'Easy Ease, graph editor, keys'], ['Layer', 'Layer', 'One layer — its own commands'], ['Text', 'Text', 'A text layer'], ['Shapes', 'Shapes', 'A shape layer'], ['Nothing', 'Nothing', 'New solid, null, text, camera']];
  for (const [k, label, hint] of steps) { await r.move(kind(k), 14); r.mark(label, hint); await r.click(); await r.idle(40); }
  await r.move(kind('Layers'), 14); r.mark('Layers', 'What you have selected now'); await r.click(); await r.idle(30);
  await r.move(slice(1), 16); r.mark('A slice', 'What it does · its shortcut'); await r.click(); await r.idle(54);
  await r.finish(Math.max(r.f + 70, 330), p.locator('.qh-pie').first());
  await r.save({ hero: h });
};
