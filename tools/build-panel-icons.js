'use strict';
/**
 * Renders the panel icons referenced by CSXS/manifest.xml (<UI><Icons>) with Chromium:
 *   Normal / RollOver           dark glyph for AE's light interface
 *   DarkNormal / DarkRollOver   light glyph for AE's dark interface (the default)
 * 23 × 23 px, monochrome like AE's own panel icons, plus a 128 px colour mark for docs.
 * The mark is MOE's identity from moemotion.com: violet #8052ff on black.
 *
 *   node tools/build-panel-icons.js
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');

const OUT = path.join(__dirname, '..', 'extension', 'icons');
// the MOE mark from moemotion.com (one folded stroke making an "M") — the same path the panel draws (app/ui/art.js)
const { MARK_PATH } = require('../extension/app/ui/art.js');
const glyph = (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -14.5 188.45 188.3"><path d="${MARK_PATH}" fill="${color}"/></svg>`;
// colour mark: violet M on the site's black, rounded like a Windows app icon
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="0.5" y="0.5" width="31" height="31" rx="7.5" fill="#0b0b0b"/>
<rect x="1" y="1" width="30" height="30" rx="7" fill="none" stroke="#8052ff" stroke-opacity=".35"/>
<svg x="6.6" y="6.9" width="18.8" height="18.2" viewBox="0 0 164.45 159.3"><path d="${MARK_PATH}" fill="#8052ff"/></svg></svg>`;

const ICONS = [
  ['icon-normal.png', glyph('#4a4a4a'), 23], ['icon-rollover.png', glyph('#1d1d1d'), 23],
  ['icon-dark.png', glyph('#b3b3b3'), 23], ['icon-dark-rollover.png', glyph('#ffffff'), 23],
  ['moe-mark-128.png', mark, 128]
];
/* Installer icon (installer/assets/moe-256.png → moe.ico); the sidebar / header art is tools/build-installer-art.js. */
const INSTALLER = [['moe-256.png', mark.replace('<svg ', '<svg width="256" height="256" '), 256, 256]];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' }).catch(() => chromium.launch());
  for (const [file, svg, size] of ICONS) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: path.join(OUT, file), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
    await page.close();
    console.log(`✓ ${file} (${size}px)`);
  }
  const IOUT = path.join(__dirname, '..', 'installer', 'assets');
  fs.mkdirSync(IOUT, { recursive: true });
  for (const [file, html, w, hh] of INSTALLER) {
    const page = await browser.newPage({ viewport: { width: w, height: hh }, deviceScaleFactor: 1 });
    await page.setContent(`<html><body style="margin:0;background:transparent">${html}</body></html>`);
    await page.screenshot({ path: path.join(IOUT, file), omitBackground: true, clip: { x: 0, y: 0, width: w, height: hh } });
    await page.close();
    console.log(`✓ installer/assets/${file}`);
  }
  await browser.close();
})();
