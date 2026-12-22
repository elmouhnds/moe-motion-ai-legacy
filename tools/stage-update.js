'use strict';
/**
 * Prepare a release for the update server (docs/features/UPDATES.md):   npm run release:update   [-- --skip-check]
 *
 * Builds MOE Motion AI and every plugin, and collects dist/update/files/: the installers, release.json (version,
 * customer notes from release-notes/<version>.txt, size + SHA-256 of each) and the server's build.js.
 * It publishes NOTHING. That folder is pushed as one commit to the branch "update-files"; then
 *   node tools/stage-update.js --commit <sha> [owner/repo]
 * prints the ONE file a deployment needs (vercel.json, pinned to that commit). It is deployed as a PREVIEW, and people
 * get the update only when the owner approves it (Promote to production).
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { versions, sha256 } = require('./build-release');
const { SUITE } = require('../extension/core/updater');

const ROOT = path.resolve(__dirname, '..'), DIST = path.join(ROOT, 'dist');
const KEEP = path.join(ROOT, '.update-stage');

/** The words customers read. A release without them is not prepared (the CHANGELOG is written for the team). */
function customerNotes(version) {
  const f = path.join(ROOT, 'release-notes', `${version}.txt`);
  const t = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim() : '';
  if (!t) throw new Error(`Write release-notes/${version}.txt first — it is what people read before they press Update`);
  if (t.length > 1600) throw new Error(`release-notes/${version}.txt is ${t.length} characters — 1600 at most`);
  return t;
}

function manifestOf(version, dir, source, notes, published) {
  return {
    version, published, notes, source,
    products: Object.entries(SUITE).map(([product, s]) => {
      const setup = `${s.file}-Setup-${version}.exe`, f = path.join(dir, setup);
      return { product, name: s.name, feed: s.feed, setup, size: fs.statSync(f).size, sha256: sha256(f) };
    })
  };
}

/** The deployment: everything comes from one commit, so what was previewed is exactly what is promoted. */
function serverConfig(commit, repo = 'elmouhnds/moe-motion-ai-legacy') {
  if (!/^[a-f0-9]{40}$/.test(commit || '')) throw new Error('--commit needs the full 40-character commit id');
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'server/updates/vercel.json'), 'utf8'));
  cfg.buildCommand = `S=https://raw.githubusercontent.com/${repo}/${commit}; curl -fsSLO $S/build.js -O $S/release.json && MOE_SOURCE=$S node build.js`;
  if (cfg.buildCommand.length > 256) throw new Error('the build command is longer than Vercel takes (256)');
  return cfg;
}

function main() {
  const at = process.argv.indexOf('--commit');
  const out = path.join(DIST, 'update');
  if (at > 0) {
    fs.mkdirSync(out, { recursive: true });
    const doc = JSON.stringify(serverConfig(process.argv[at + 1], process.argv[at + 2]), null, 2);
    fs.writeFileSync(path.join(out, 'vercel.json'), doc);
    console.log(doc);
    return;
  }
  const version = versions(), notes = customerNotes(version);
  const pass = process.argv.includes('--skip-check') ? ['--skip-check'] : [];
  fs.rmSync(KEEP, { recursive: true, force: true }); fs.mkdirSync(KEEP);
  const build = (args) => {
    execFileSync('node', [path.join(__dirname, 'build-release.js'), ...args], { cwd: ROOT, stdio: 'inherit' });
    for (const f of fs.readdirSync(DIST)) if (/-Setup-.*\.exe$/.test(f)) fs.copyFileSync(path.join(DIST, f), path.join(KEEP, f));
  };
  build(pass); build(['--edition', 'plugins', '--skip-check']); // each build empties dist/
  const files = path.join(out, 'files');
  fs.mkdirSync(out, { recursive: true });
  fs.renameSync(KEEP, files);
  fs.copyFileSync(path.join(ROOT, 'server/updates/build.js'), path.join(files, 'build.js'));
  fs.writeFileSync(path.join(files, 'release.json'), JSON.stringify(manifestOf(version, files, '', notes, new Date().toISOString()), null, 2));
  console.log(`\n${version} prepared in dist/update — nothing is published`);
}

if (require.main === module) { try { main(); } catch (e) { console.error(`✗ ${e.message}`); process.exit(1); } }
module.exports = { customerNotes, manifestOf, serverConfig };
