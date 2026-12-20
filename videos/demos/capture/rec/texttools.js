/** Text tools (Animate › Text › Tools): fifteen tools, each with its own preview on the page's stage. */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b, { fixture: 'studio' });
  await R.select(p, ['Headline EN'], { keys: false });
  await R.go(p, 'Text', 'Tools');
  const tool = (t) => p.locator(`button.tx-tool[title^="${t}"] >> visible=true`).first();
  const stage = p.locator('canvas.big >> visible=true').first();
  const region = await R.union([tool('Typewriter'), tool('Case & Clean'), stage], 8);
  const r = new R.Rec(p, id, region);
  await r.intro(stage);
  const steps = [['Text Lens', 'Text Lens', 'A lens that magnifies the letters it passes'], ['Highlight Word', 'Highlight Word', 'A marker sweeps behind one word'],
    ['Word Rotator', 'Word Rotator', 'One word changes, the line stays'], ['Karaoke Words', 'Karaoke Words', 'Words light up as they are said'],
    ['Outline Draw', 'Outline Draw', 'The outline draws itself'], ['Echo Stack', 'Echo Stack', 'Copies trail behind the text']];
  for (const [t, label, hint] of steps) { await r.move(tool(t), 10); r.mark(label, hint); await r.click(); await r.idle(14); }
  await r.finish(312, stage);
  await r.save({ hero: r.rel(await stage.boundingBox()) });
};
