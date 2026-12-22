'use strict';
/**
 * v1.24 "Send the problem" (docs/features/SEND_PROBLEM.md): a picture of this panel, only when the person leaves its
 * switch on. CEP has no screenshot call, so the panel's own page is copied, covered and drawn: an SVG with a
 * foreignObject, painted on a canvas, saved as a JPEG. It never pictures After Effects or the desktop.
 *
 * Covered BEFORE anything is drawn: every known name, path, address and key in the page's words; everything typed into
 * a field; every canvas and image (they may hold the person's own words or logo) becomes a plain box.
 */
const { redact, nameMatcher } = require('../../core/report');

/** Pages that list names from other comps, clients or logs: no picture is offered there. */
const NO_PICTURE = new Set(['history', 'diagnostics', 'scene', 'brand', 'settings']);
const MAX_BYTES = 850 * 1024, NS = 'http://www.w3.org/1999/xhtml';

/** Cover one copied page. `live` is the page it was copied from (its scroll positions and box sizes). */
function cover(copy, live, names) {
  const m = nameMatcher(names), a = [...copy.querySelectorAll('*')], b = [...live.querySelectorAll('*')];
  a.forEach((el, i) => {
    const src = b[i], tag = el.tagName.toLowerCase();
    if (src && src.scrollTop > 0 && el.firstElementChild) el.firstElementChild.style.marginTop = `${-src.scrollTop}px`;
    if (src && src.scrollLeft > 0 && el.firstElementChild) el.firstElementChild.style.marginLeft = `${-src.scrollLeft}px`;
    if (['canvas', 'img', 'video', 'iframe', 'image'].includes(tag)) {
      const r = src ? src.getBoundingClientRect() : { width: 0, height: 0 };
      const box = copy.ownerDocument.createElement('div');
      box.className = el.getAttribute('class') || '';
      Object.assign(box.style, { width: `${r.width}px`, height: `${r.height}px`, background: 'var(--bg-active)', flex: 'none' });
      el.replaceWith(box);
    } else if (tag === 'input') {
      const v = src ? String(src.value) : '';
      const plain = ['checkbox', 'radio', 'range', 'color'].includes(el.getAttribute('type')) || /^-?[\d.,]*$/.test(v) || /^#[0-9a-f]{3,8}$/i.test(v);
      el.setAttribute('value', plain ? v : '•••••');
    } else if (tag === 'textarea') el.textContent = src && src.value ? '•••••' : '';
    else if (tag === 'select' && src) [...el.options].forEach((o, k) => { if (k === src.selectedIndex) o.setAttribute('selected', ''); else o.removeAttribute('selected'); });
    else if (el.isContentEditable || el.getAttribute('contenteditable') === 'true') el.textContent = '•••••';
    else if (tag === 'script') el.remove();
  });
  const walk = copy.ownerDocument.createTreeWalker(copy, 4 /* text */), texts = [];
  while (walk.nextNode()) texts.push(walk.currentNode);
  for (const t of texts) if (/\S/.test(t.nodeValue)) { const s = redact(t.nodeValue, m); if (s !== t.nodeValue) t.nodeValue = s; }
  return copy;
}

/** The panel's own style sheets as text: from disk inside After Effects, from the page in the browser preview. */
function styles(services) {
  const out = [];
  for (const s of [...document.styleSheets]) {
    const file = /css\/([\w.-]+\.css)/.exec(s.href || '');
    let css = null;
    if (file) { try { css = services.platform.fs.readText(services.platform.fs.join(services.rootPath, 'css', file[1])); } catch (_) { css = null; } }
    if (css === null) { try { css = [...s.cssRules].map((r) => r.cssText).join('\n'); } catch (_) { css = ''; } }
    out.push(css);
  }
  return out.join('\n').replace(/@import[^;]+;/g, '');
}

/** Copy the page now (before a sheet covers it). Returns { svg, width, height } or null. */
function copyPage(app, names) {
  try {
    const live = document.querySelector('.app');
    if (!live || NO_PICTURE.has(app.state.get().view)) return null;
    const width = Math.round(window.innerWidth), height = Math.round(window.innerHeight), root = document.documentElement;
    if (width < 40 || height < 40) return null;
    const doc = document.implementation.createHTMLDocument(''); // nothing in the copy loads, runs or animates
    const page = cover(doc.importNode(live, true), live, names);
    const style = doc.createElement('style');
    style.textContent = `${styles(app.services)}\n*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}`;
    const body = doc.createElement('body');
    body.setAttribute('xmlns', NS);
    for (const x of [...document.body.attributes]) if (x.name !== 'xmlns') body.setAttribute(x.name, x.value);
    Object.assign(body.style, { margin: '0', width: `${width}px`, height: `${height}px`, overflow: 'hidden' });
    body.append(style, page);
    // :root is the SVG itself here, so it carries the theme, the accent and the sizes the page's root has
    const attrs = [...root.attributes].filter((x) => /^(class|style|data-[\w-]+)$/.test(x.name)).map((x) => `${x.name}="${x.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`).join(' ');
    return { width, height, svg: `<svg xmlns="http://www.w3.org/2000/svg" ${attrs} width="${width}" height="${height}"><foreignObject x="0" y="0" width="100%" height="100%">${new XMLSerializer().serializeToString(body)}</foreignObject></svg>` };
  } catch (e) { app.services.logger.warn('ui', 'panel picture: the page could not be copied', { message: e.message }); return null; }
}

/** Draw the copy: a JPEG data URL of at most MAX_BYTES, or null when this Chromium cannot. */
async function draw(copy) {
  if (!copy) return null;
  try {
    const img = new Image();
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), 8000); img.onload = () => { clearTimeout(t); ok(); }; img.onerror = () => { clearTimeout(t); no(new Error('not drawn')); }; img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(copy.svg)}`; });
    for (const [scale, q] of [[Math.min(2, 1800 / copy.width), 0.85], [Math.min(1.5, 1200 / copy.width), 0.75], [Math.min(1, 900 / copy.width), 0.6]]) {
      const c = document.createElement('canvas');
      c.width = Math.round(copy.width * scale); c.height = Math.round(copy.height * scale);
      const g = c.getContext('2d');
      g.fillStyle = '#1b1b1d'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      const url = c.toDataURL('image/jpeg', q);
      if (/^data:image\/jpeg/.test(url) && url.length * 0.75 <= MAX_BYTES) return url;
    }
  } catch (_) { return null; }
  return null;
}

module.exports = { NO_PICTURE, cover, copyPage, draw };
