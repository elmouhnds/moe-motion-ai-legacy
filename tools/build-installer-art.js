'use strict';
/**
 * Installer artwork (installer/assets), rendered with Chromium and converted to 24-bit BMP (NSIS needs BMP):
 *   sidebar.bmp  164 × 314  welcome / finish pages (left)
 *   header.bmp   150 ×  57  install / uninstall pages (top right)
 * Both are drawn on the installer's background colour BG (MUI_BGCOLOR in moe-motion-ai.nsi) so the art and the
 * page are one surface — keep the two in sync.
 *
 *   node tools/build-installer-art.js
 */
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');

const BG = '#0b0b0b';
const OUT = path.join(__dirname, '..', 'installer', 'assets');
// MOE identity (moemotion.com): black, white type, violet #8052ff, amber #ffb829 for small labels and keyframes
const V = '#8052ff', AMB = '#ffb829';
const { MARK_PATH } = require('../extension/app/ui/art.js');
const mark = (s) => `<svg width="${s}" height="${s * 159.3 / 164.45}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 164.45 159.3"><path d="${MARK_PATH}" fill="${V}"/></svg>`;
// the panel's own display font (bundled, OFL) so the art matches the panel on any build machine
const FONT_DIR = path.join(__dirname, '..', 'extension', 'assets', 'fonts');
const fontFace = fs.readdirSync(FONT_DIR).filter((f) => /^alexandria-latin.*\.woff2$/i.test(f)).map((f) => `@font-face{font-family:Alexandria;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(FONT_DIR, f)).toString('base64')}) format('woff2');font-weight:100 800}`).join('');
const font = "font-family:Alexandria,'Segoe UI',system-ui,sans-serif";

// a speed graph with the site's ease (.16, 1, .3, 1): the curve the brand moves with, its keyframes amber diamonds
const curve = (w, h) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;bottom:0">
  <defs><linearGradient id="c" x1="0" x2="1"><stop offset="0" stop-color="${V}" stop-opacity=".2"/><stop offset=".5" stop-color="${V}"/><stop offset="1" stop-color="${V}" stop-opacity=".6"/></linearGradient>
  <linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${V}" stop-opacity=".22"/><stop offset="1" stop-color="${V}" stop-opacity="0"/></linearGradient></defs>
  <path d="M22 ${h - 18} C ${22 + (w - 22) * 0.16} 18, ${22 + (w - 22) * 0.3} 18, ${w} 18 L ${w} ${h} L 22 ${h} Z" fill="url(#f)"/>
  <path d="M22 ${h - 18} C ${22 + (w - 22) * 0.16} 18, ${22 + (w - 22) * 0.3} 18, ${w} 18" fill="none" stroke="url(#c)" stroke-width="2"/>
  <path d="M22 ${h - 24}l6 6-6 6-6-6z" fill="${AMB}"/>
</svg>`;

const sidebar = `<div style="width:164px;height:314px;position:relative;overflow:hidden;${font};
  background:radial-gradient(110% 55% at 0% 0%,rgba(128,82,255,.30),transparent 62%),${BG}">
  <div style="position:absolute;left:24px;top:32px;filter:drop-shadow(0 6px 18px rgba(128,82,255,.45))">${mark(50)}</div>
  <div style="position:absolute;left:24px;top:100px;color:#fff;font-weight:700;font-size:24px;line-height:1;letter-spacing:-.01em">MOE</div>
  <div style="position:absolute;left:24px;top:128px;color:#fff;opacity:.72;font-weight:400;font-size:11px;line-height:1.35">Directed,<br>not just animated.</div>
  <div style="position:absolute;left:24px;top:166px;color:${AMB};font-size:9px;letter-spacing:.16em;font-weight:600">FOR AFTER EFFECTS</div>
  ${curve(164, 96)}
  <div style="position:absolute;right:0;top:0;bottom:0;width:18px;background:linear-gradient(90deg,transparent,${BG})"></div>
</div>`;

const header = `<div style="width:150px;height:57px;position:relative;overflow:hidden;${font};background:${BG}">
  <svg width="150" height="57" viewBox="0 0 150 57" style="position:absolute;inset:0">
    <path d="M10 46 C 25 12, 35 12, 98 12" fill="none" stroke="${V}" stroke-opacity=".75" stroke-width="1.6"/>
    <path d="M10 41l5 5-5 5-5-5z" fill="${AMB}"/>
  </svg>
  <div style="position:absolute;right:12px;top:13px;filter:drop-shadow(0 4px 10px rgba(128,82,255,.45))">${mark(32)}</div>
</div>`;

const ART = [['sidebar', sidebar, 164, 314], ['header', header, 150, 57]];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const [name, html, w, h] of ART) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await page.setContent(`<html><head><style>${fontFace}</style></head><body style="margin:0;background:${BG}">${html}</body></html>`);
    await page.evaluate(async () => { await document.fonts.load('700 24px Alexandria'); await document.fonts.ready; });
    const png = path.join(OUT, `${name}.png`);
    await page.screenshot({ path: png, clip: { x: 0, y: 0, width: w, height: h } });
    await page.close();
    // NSIS loads 24-bit BMP v3 only
    execFileSync('convert', [png, '-background', BG, '-flatten', '-type', 'TrueColor', `BMP3:${path.join(OUT, `${name}.bmp`)}`]);
    console.log(`✓ installer/assets/${name}.bmp (${w}×${h})`);
  }
  await browser.close();
})();
