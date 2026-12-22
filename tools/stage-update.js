'use strict';
/**
 * Prepare a release for the update server (docs/features/UPDATES.md):   npm run release:update   [-- --skip-check]
 *
 * Builds MOE Motion AI and every plugin, and collects dist/update/:
 *   files/<installer>.exe            what the server will copy (pushed to the branch "update-files")
 *   server/release.json              version, customer notes (release-notes/<version>.txt), size + SHA-256 of each
 *   server/{build.js,vercel.json}    the server's own small build
 * It publishes NOTHING. The files are pushed, a PREVIEW is deployed, and people get the update only when the owner
 * approves it (Promote to production).  --source <url> is written after the push, when the commit is known.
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

function main() {
  const at = process.argv.indexOf('--source');
  const out = path.join(DIST, 'update');
  const relFile = path.join(out, 'server', 'release.json');
  if (at > 0) { // second step: the commit that holds the files is known
    const r = JSON.parse(fs.readFileSync(relFile, 'utf8'));
    r.source = process.argv[at + 1];
    fs.writeFileSync(relFile, JSON.stringify(r, null, 2));
    console.log(`source = ${r.source}`);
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
  fs.mkdirSync(path.join(out, 'server'), { recursive: true });
  fs.renameSync(KEEP, path.join(out, 'files'));
  for (const f of ['build.js', 'vercel.json']) fs.copyFileSync(path.join(ROOT, 'server/updates', f), path.join(out, 'server', f));
  fs.writeFileSync(relFile, JSON.stringify(manifestOf(version, path.join(out, 'files'), '', notes, new Date().toISOString()), null, 2));
  console.log(`\n${version} prepared in dist/update — nothing is published`);
}

if (require.main === module) { try { main(); } catch (e) { console.error(`✗ ${e.message}`); process.exit(1); } }
module.exports = { customerNotes, manifestOf };
