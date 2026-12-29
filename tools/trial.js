'use strict';
/**
 * A trial version for the owner's own computer (docs/features/UPDATES.md › Trial versions). Nobody else gets it: only a
 * copy built here carries trial.json and reads the branch "trial"; updates.moemotion.com is not touched.
 *
 *   npm run trial -- --for full,animate            build into .trial-stage/ (nothing leaves this computer)
 *   npm run trial -- --for full,animate --push     and put it on the branch "trial" (one commit, no history)
 *
 * A plugin that is not named keeps the trial it has: MOE Quick is made in its own chat (docs/VERSIONS.md).
 *
 * The owner's panel finds it within 15 minutes, downloads and checks it, and installs it when After Effects closes.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { versions } = require('./build-release');
const { compare } = require('../extension/core/updater');
const { PRODUCTS } = require('./stage-update');
const RS = require('./release-scope');

const ROOT = path.resolve(__dirname, '..'), DIST = path.join(ROOT, 'dist'), OUT = path.join(ROOT, '.trial-stage'), BRANCH = 'trial';
const text = (args, o) => execFileSync('git', args, Object.assign({ cwd: ROOT, maxBuffer: 64 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'] }, o)).toString('utf8').trim();

/** The installed copy only goes up: a version the branch already offers would never be picked up. */
function checkNewer(version, ids, feedOf) {
  for (const p of PRODUCTS.filter((x) => ids.includes(x.id))) {
    const was = feedOf(p.feed);
    if (was && compare(version, was.release.version) <= 0) throw new Error(`${p.name} ${was.release.version} is already on trial. Raise the version above it`);
  }
}

/** Every file that is not of a plugin this trial names stays as the branch has it (a product this branch does not know too, as MOE Quick for Premiere): [[mode, blob, file]]. */
function carried(tree, ids) {
  const mine = PRODUCTS.filter((p) => ids.includes(p.id));
  return tree.split('\n').map((l) => /^(\d+) blob ([0-9a-f]+)\t(.+)$/.exec(l)).filter((m) => m && !mine.some((p) => m[3] === p.feed || m[3].startsWith(`${p.file}-Setup-`))).map((m) => m.slice(1, 4));
}

function main() {
  const at = process.argv.indexOf('--for'), ids = RS.parse(at < 0 ? '' : process.argv[at + 1]), version = versions();
  if (text(['status', '--porcelain', '--', 'extension', 'installer', 'tools'])) throw new Error('Commit first: a trial is built from a commit, so it can be made again');
  let keep = [];
  if (text(['ls-remote', 'origin', `refs/heads/${BRANCH}`])) {
    text(['fetch', '-q', 'origin', `+refs/heads/${BRANCH}:refs/remotes/origin/${BRANCH}`]);
    checkNewer(version, ids, (f) => { try { return JSON.parse(text(['show', `refs/remotes/origin/${BRANCH}:${f}`])); } catch (e) { return null; } });
    keep = carried(text(['ls-tree', `refs/remotes/origin/${BRANCH}`]), ids);
  }
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
  for (const id of ids) { // each build empties dist/
    const p = PRODUCTS.find((x) => x.id === id);
    execFileSync('node', [path.join(__dirname, 'build-release.js'), '--trial', '--skip-check', ...(id === 'full' ? [] : ['--edition', id])], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
    for (const f of [p.feed, `${p.file}-Setup-${version}.exe`]) fs.copyFileSync(path.join(DIST, f), path.join(OUT, f));
    console.log(`${p.name} ${version} (trial)`);
  }
  if (!process.argv.includes('--push')) return console.log('built in .trial-stage, not sent');
  const env = Object.assign({}, process.env, { GIT_INDEX_FILE: path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'moe-idx-')), 'index') });
  for (const f of fs.readdirSync(OUT)) text(['update-index', '--add', '--cacheinfo', `100644,${text(['hash-object', '-w', path.join(OUT, f)])},${f}`], { env });
  for (const [mode, blob, f] of keep) text(['update-index', '--add', '--cacheinfo', `${mode},${blob},${f}`], { env });
  const msg = `Trial ${version} from ${text(['rev-parse', '--short', 'HEAD'])}, not a release${process.env.MOE_COMMIT_TRAILER ? `\n\n${process.env.MOE_COMMIT_TRAILER}` : ''}`;
  const commit = text(['commit-tree', text(['write-tree'], { env }), '-m', msg]);
  text(['push', '-q', 'origin', `+${commit}:refs/heads/${BRANCH}`]);
  return console.log(`${commit} is on "${BRANCH}"`);
}

if (require.main === module) { try { main(); } catch (e) { console.error(`✗ ${e.message}`); process.exit(1); } }
module.exports = { checkNewer, carried };
