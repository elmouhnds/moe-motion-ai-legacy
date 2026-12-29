'use strict';
/**
 * Release build:  npm run release            (add --skip-check to skip npm run check)
 *
 *   dist/stage/extension/                       clean copy of extension/ (no .debug remote-debug file)
 *   dist/MOE-Motion-AI-Setup-<v>.exe            Windows installer (NSIS) — installs / updates in place
 *   dist/MOE-Motion-AI-<v>-portable.zip         same files for manual install (advanced)
 *   dist/latest.json                            update feed read by Settings › Updates
 *
 * Publish the .exe and latest.json side by side on any HTTPS host (e.g. a GitHub Release or a
 * company server) and put the latest.json URL in Settings › Updates. The installer URL in the
 * feed is relative unless MOE_UPDATE_BASE_URL is set.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const EXT = path.join(ROOT, 'extension');
const TRIAL = process.argv.includes('--trial');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/** The private address trials are read from (server/trial). While the repository is public it is given by hand, never committed. */
function trialFrom(env = process.env, file = path.join(ROOT, 'server/trial/address')) {
  const from = String(env.MOE_TRIAL_FROM || (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '')).trim();
  if (from && !/^https:\/\/[a-z0-9.-]+\/t\/[A-Za-z0-9_-]{32,}\/$/.test(from)) throw new Error('The trial address is https://<server>/t/<key>/ with a key of 32 characters or more');
  return from ? { from } : {};
}

function versions() {
  const pkg = JSON.parse(read('package.json')).version;
  const found = {
    'package.json': pkg,
    'CSXS/manifest.xml (bundle)': (read('extension/CSXS/manifest.xml').match(/ExtensionBundleVersion="([^"]+)"/) || [])[1],
    'CSXS/manifest.xml (extension)': (read('extension/CSXS/manifest.xml').match(/<Extension Id="[^"]+" Version="([^"]+)"/) || [])[1],
    'CSXS/manifest.xml (Motion Kit panel)': (read('extension/CSXS/manifest.xml').match(/<Extension Id="[^"]+\.kit" Version="([^"]+)"/) || [])[1],
    'host/index.jsx': (read('extension/host/index.jsx').match(/MOE\.version = '([^']+)'/) || [])[1],
    'core/services.js': (read('extension/core/services.js').match(/const VERSION = '([^']+)'/) || [])[1]
  };
  const bad = Object.entries(found).filter(([, v]) => v !== pkg);
  if (bad.length) throw new Error(`Version mismatch (package.json = ${pkg}): ${bad.map(([k, v]) => `${k} = ${v}`).join(', ')}`);
  if (!/^\d+\.\d+\.\d+$/.test(pkg)) throw new Error(`Version must be x.y.z, got ${pkg}`);
  return pkg;
}

/** Release notes = the CHANGELOG section of this version (plain text, trimmed). */
function notes(version) {
  const log = read('CHANGELOG.md');
  const start = log.indexOf(`## [${version}]`);
  if (start < 0) return '';
  const next = log.indexOf('\n## [', start + 5);
  return log.slice(start, next < 0 ? undefined : next).replace(/\*\*/g, '').replace(/`/g, '').trim().slice(0, 4000);
}

function copyDir(src, dst, skip) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (skip(e.name)) continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d, skip); else fs.copyFileSync(s, d);
  }
}

const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

/** The full panel's manifest without the menu line of its own Quick: the window stays and opens by its id, only the line in Window > Extensions goes. */
function quiet(xml) {
  const line = /[ \t]*<Menu>MOE Quick<\/Menu>\r?\n/g;
  if ((xml.match(line) || []).length !== 1) throw new Error('quiet: the manifest should name MOE Quick once');
  return xml.replace(line, '');
}

/**
 * Build one product into DIST. E = null → MOE Motion AI (the full panel); E = a plugin (tools/edition.js PLUGINS).
 * The full product keeps its names (latest.json); a plugin's files carry its file name (MOE-Motion-latest.json).
 */
function buildOne(version, E, ED) {
  const NAME = E ? E.name : 'MOE Motion AI', FILE = E ? E.file : 'MOE-Motion-AI', BUNDLE = E ? E.bundle : 'tv.madtomato.moe.motionai';
  const stageRoot = path.join(DIST, E ? `stage-${E.id}` : 'stage');
  const stage = path.join(stageRoot, 'extension');
  // .debug opens a remote-debugging port — development only.
  copyDir(EXT, stage, (name) => name === '.debug' || name === '.DS_Store' || name === 'install.json' || name === 'trial.json');
  if (TRIAL) fs.writeFileSync(path.join(stage, 'trial.json'), JSON.stringify(Object.assign({ trial: true }, trialFrom()))); // tools/trial.js only: never in a release
  if (!E) { // v1.42 one MOE Quick in the menu: the installers choose between these two (installer: FULL_MENU)
    const m = fs.readFileSync(path.join(stage, 'CSXS/manifest.xml'), 'utf8');
    fs.writeFileSync(path.join(stage, 'CSXS/manifest.menu.xml'), m); fs.writeFileSync(path.join(stage, 'CSXS/manifest.quiet.xml'), quiet(m));
  }
  let nsiPath = path.join(ROOT, 'installer/moe-motion-ai.nsi');
  if (E) {
    console.log(`${E.name}: ${ED.apply(stage, version, E).length} files rewritten`);
    nsiPath = path.join(stageRoot, 'edition.nsi');
    fs.writeFileSync(nsiPath, ED.nsi(fs.readFileSync(path.join(ROOT, 'installer/moe-motion-ai.nsi'), 'utf8'), E));
  }

  const setupName = `${FILE}-Setup-${version}.exe`;
  const setup = path.join(DIST, setupName);
  execFileSync('makensis', ['-V2', `-DVERSION=${version}`, `-DSRC=${stage}`, `-DOUTFILE=${setup}`,
    `-DICON=${path.join(ROOT, 'installer/assets/moe.ico')}`, `-DSIDEBAR=${path.join(ROOT, 'installer/assets/sidebar.bmp')}`,
    `-DHEADER=${path.join(ROOT, 'installer/assets/header.bmp')}`,
    nsiPath], { stdio: 'inherit' });

  const zipName = `${FILE}-${version}-portable.zip`;
  fs.writeFileSync(path.join(stageRoot, 'INSTALL.txt'), [
    `${NAME} ${version} — manual install (advanced; the Setup .exe does all of this for you)`, '',
    '1. Close After Effects.',
    `2. Delete any older ${NAME} folder in %APPDATA%\\Adobe\\CEP\\extensions\\.`,
    `3. Copy the "extension" folder there and rename it to: ${BUNDLE}`,
    '4. Allow unsigned panels once: reg add HKCU\\Software\\Adobe\\CSXS.12 /v PlayerDebugMode /t REG_SZ /d 1 /f',
    `5. Open After Effects › Window › Extensions › ${NAME}.`, ''
  ].join('\r\n'));
  execFileSync('zip', ['-qr', path.join(DIST, zipName), 'extension', 'INSTALL.txt'], { cwd: stageRoot });

  const base = (process.env.MOE_UPDATE_BASE_URL || '').replace(/\/+$/, '');
  const feedName = E ? `${FILE}-latest.json` : 'latest.json';
  const feed = {
    format: 'moe-update', version: 1,
    product: BUNDLE,
    release: { version, published: new Date().toISOString(), notes: notes(version), minAE: '25.0' },
    installer: { url: base ? `${base}/${setupName}` : setupName, sha256: sha256(setup), size: fs.statSync(setup).size }
  };
  fs.writeFileSync(path.join(DIST, feedName), JSON.stringify(feed, null, 2));

  console.log(`\n${NAME} ${version}`);
  for (const f of [setupName, zipName, feedName]) console.log(`  dist/${f}  ${(fs.statSync(path.join(DIST, f)).size / 1024).toFixed(0)} KB`);
  console.log(`  installer sha256 ${feed.installer.sha256}`);
}

/**
 *   node tools/build-release.js                       MOE Motion AI (the full panel)
 *   node tools/build-release.js --edition plugins     every MOE plugin, one installer each
 *   node tools/build-release.js --edition motion      one plugin (motion · animate · mograph · design · look · quick)
 */
function main() {
  const version = versions();
  if (!process.argv.includes('--skip-check')) execFileSync('npm', ['run', 'check', '--silent'], { cwd: ROOT, stdio: 'inherit' });
  fs.rmSync(DIST, { recursive: true, force: true });
  const at = process.argv.indexOf('--edition');
  if (at < 0) return buildOne(version, null, null);
  const ED = require('./edition');
  const which = process.argv[at + 1];
  const list = which === 'plugins' ? Object.values(ED.PLUGINS) : [ED.PLUGINS[which]];
  if (!list[0]) throw new Error(`unknown edition "${which}" (plugins, ${Object.keys(ED.PLUGINS).join(', ')})`);
  for (const E of list) buildOne(version, E, ED);
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(`✗ ${e.message}`); process.exit(1); }
}
module.exports = { quiet, versions, notes, sha256, trialFrom };
