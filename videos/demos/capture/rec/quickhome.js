/** MOE Quick Home (v1.26): the window's own wheel for each kind of selection (After Effects' commands, then MOE's
 * tools), the five looks, and the shortcut that opens it over After Effects. Settings only — nothing runs. */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const p = await D.open(b, R, { panel: 'quick', height: 1000 });
  const r = new R.Rec(p, id, D.region({ x: 29, y: 72 }, 1000));
  const pie = p.locator('.qh-pie >> visible=true').first();
  const kind = (n) => p.locator(`.qh-kinds button:has-text("${n}") >> visible=true`).first();
  const look = (n) => p.locator(`button.qh-look[title^="${n} "] >> visible=true`).first();
  await r.intro(pie);
  for (const [k, hint] of [['Keys', 'Easy Ease, graph editor, keys'], ['Text', 'A text layer'], ['Nothing', 'New solid, null, text, camera']]) { await r.move(kind(k), 14); r.mark(k, hint); await r.click(); await r.idle(30); }
  await r.move(kind('Layers'), 14); r.mark('Your selection', 'What you have selected now'); await r.click(); await r.idle(24);
  await r.move(p.locator('.qh-tabs button:has-text("MOE"), button:text-is("MOE") >> visible=true').first(), 16); r.mark('MOE', "MOE's one-click tools"); await r.click(); await r.idle(34);
  for (const [n, hint] of [['Fan', 'The slice opens'], ['Lamp', 'A light follows'], ['Timeline', 'A playhead'], ['Halo', 'A line of light']]) { await r.move(look(n), 12); r.mark(n, hint); await r.click(); await r.idle(24); }
  await r.move(look('Live screen'), 14); r.mark('Live screen', 'The default'); await r.click(); await r.idle(24);
  await r.move(p.locator('.qh-open, button:has-text("Opens over After Effects") >> visible=true').first(), 14); r.mark('Ctrl Shift Space', 'Opens it over After Effects'); await r.idle(36);
  await r.finish(Math.max(r.f + 70, 560), pie);
  await r.save({ hero: r.rel(await pie.boundingBox()) });
};
