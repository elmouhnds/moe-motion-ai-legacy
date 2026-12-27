'use strict';
/**
 * Prepare a release for the update server (docs/features/UPDATES.md). It publishes NOTHING.
 *
 *   npm run release:update -- --suggest [--since <ref>]      who needs what changed since their last approved release
 *   npm run release:update -- --for animate,look             build these (the full MOE Motion goes along; "quick" alone does not take it)
 *       [--skip-check]   the rest keeps the release the owner approved last — byte for byte, taken from "update-live"
 *   npm run release:update -- --push                         one commit on "update-files" + the one file to deploy
 *   npm run release:update -- --approved <commit>            AFTER the owner's yes and the promotion: "update-live" = it
 *
 * dist/update/files/ holds the installers, release.json (per product: version, notes, size, SHA-256, the source commit)
 * and the server's build.js. A PREVIEW is deployed from dist/update/vercel.json, pinned to that commit; people get the
 * update only when the owner approves it (Promote to production).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { versions, sha256 } = require('./build-release');
const { SUITE, compare } = require('../extension/core/updater');
const RS = require('./release-scope');

const ROOT = path.resolve(__dirname, '..'), DIST = path.join(ROOT, 'dist');
const KEEP = path.join(ROOT, '.update-stage'), OUT = path.join(DIST, 'update'), FILES = path.join(OUT, 'files');
const LIVE = 'update-live', STAGED = 'update-files';
const git = (args, o = {}) => execFileSync('git', args, Object.assign({ cwd: ROOT, maxBuffer: 64 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'] }, o));
const text = (args, o) => git(args, o).toString('utf8').trim();

const idOf = (bundle) => (bundle === 'tv.madtomato.moe.motionai' ? 'full' : bundle.split('.').pop());
const PRODUCTS = RS.IDS.map((id) => { const [product, s] = Object.entries(SUITE).find(([b]) => idOf(b) === id); return Object.assign({ id, product }, s); });

/**
 * The words customers read, per product: release-notes/<version>.<id>.txt when it exists, else <version>.txt. A release
 * without them is not prepared (the CHANGELOG is written for the team).
 */
function customerNotes(version, id) {
  const names = [id && `${version}.${id}.txt`, `${version}.txt`].filter(Boolean);
  const name = names.find((n) => fs.existsSync(path.join(ROOT, 'release-notes', n)));
  const t = name ? fs.readFileSync(path.join(ROOT, 'release-notes', name), 'utf8').trim() : '';
  if (!t) throw new Error(`Write release-notes/${names.join(' or ')} first — it is what people read before they press Update`);
  if (t.length > 1600) throw new Error(`release-notes/${name} is ${t.length} characters — 1600 at most`);
  return t;
}

/** What people have now: release.json of the last approved release, or nothing yet. */
function liveRelease() {
  try { git(['fetch', '-q', 'origin', `+refs/heads/${LIVE}:refs/remotes/origin/${LIVE}`]); } catch (e) {
    if (text(['ls-remote', 'origin', `refs/heads/${LIVE}`])) throw new Error(`Cannot read ${LIVE}: ${String(e.stderr || e.message).trim()}`);
    return null; // no release has been approved yet
  }
  const commit = text(['rev-parse', `refs/remotes/origin/${LIVE}`]);
  return Object.assign(JSON.parse(text(['show', `${commit}:release.json`])), { commit });
}

/**
 * The whole server after this release: `ids` at `version` (installers in `dir`), every other product exactly as it is
 * live, and a product that was never released stays absent (its feed answers 404 = nothing new).
 */
function manifestOf({ version, ids, dir, live = null, published, code = '', notes = customerNotes }) {
  const products = [];
  for (const p of PRODUCTS) {
    const was = live && live.products.find((x) => x.product === p.product);
    if (!ids.includes(p.id)) { if (was) products.push(Object.assign({}, was, { fresh: false })); continue; }
    if (was && compare(version, was.version) <= 0) throw new Error(`${p.name} is already at ${was.version} — raise the version above it`);
    const setup = `${p.file}-Setup-${version}.exe`, f = path.join(dir, setup);
    products.push({ product: p.product, name: p.name, feed: p.feed, setup, size: fs.statSync(f).size, sha256: sha256(f), version, notes: notes(version, p.id), published, code, fresh: true });
  }
  return { version, published, products };
}

/** The deployment: everything comes from one commit, so what was previewed is exactly what is promoted. */
function serverConfig(commit, repo = 'elmouhnds/moe-motion-ai-legacy') {
  if (!/^[a-f0-9]{40}$/.test(commit || '')) throw new Error('--commit needs the full 40-character commit id');
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'server/updates/vercel.json'), 'utf8'));
  cfg.buildCommand = `S=https://raw.githubusercontent.com/${repo}/${commit}; curl -fsSL --retry 5 \${SOURCE_TOKEN:+-H "Authorization: token $SOURCE_TOKEN"} -O $S/build.js -O $S/release.json && MOE_SOURCE=$S node build.js`;
  if (cfg.buildCommand.length > 256) throw new Error('the build command is longer than Vercel takes (256)');
  return cfg;
}

function suggest(since) {
  const live = liveRelease();
  const all = new Set(), rows = [];
  for (const p of PRODUCTS) {
    const was = live && live.products.find((x) => x.product === p.product);
    const from = since || (was && was.code);
    if (!from) { rows.push(`${p.name}: never released from here — say --since <commit or branch>`); continue; }
    // the version strings change in every release and say nothing about who needs it
    const files = text(['diff', '--name-only', from, 'HEAD']).split('\n').filter(Boolean).filter((f) => {
      if (!/^extension\/(CSXS\/manifest\.xml|host\/index\.jsx|core\/services\.js)$/.test(f)) return true;
      return text(['diff', '-U0', from, 'HEAD', '--', f]).split('\n').some((l) => /^[+-](?![+-])/.test(l) && !/version/i.test(l));
    });
    const r = RS.affected(files), mine = r.reasons[p.id];
    if (mine) all.add(p.id);
    rows.push(`${mine ? '●' : '○'} ${p.name}${was ? ` (has ${was.version})` : ''}: ${mine ? (mine.length ? mine.slice(0, 5).map((x) => `${x.file.replace(/^extension\//, '')} — ${x.why}`).join('\n      ') + (mine.length > 5 ? `\n      +${mine.length - 5} more` : '') : 'it holds every tool') : 'nothing of it changed'}`);
  }
  console.log(rows.join('\n'));
  console.log(all.size ? `\nSuggested: --for ${RS.IDS.filter((id) => all.has(id)).join(',')}   (the owner decides)` : '\nNothing a user meets has changed');
}

function prepare(ids) {
  const version = versions();
  ids.forEach((id) => customerNotes(version, id));
  if (text(['status', '--porcelain', '--', 'extension', 'installer', 'tools', 'server', 'release-notes'])) throw new Error('Commit first: a release is built from a commit, so it can be made again');
  const live = liveRelease();
  for (const p of PRODUCTS) { const was = live && live.products.find((x) => x.product === p.product); if (ids.includes(p.id) && was && compare(version, was.version) <= 0) throw new Error(`${p.name} is already at ${was.version} — raise the version above it`); }
  if (!process.argv.includes('--skip-check')) execFileSync('npm', ['run', 'check', '--silent'], { cwd: ROOT, stdio: 'inherit' });
  fs.rmSync(KEEP, { recursive: true, force: true }); fs.mkdirSync(KEEP);
  for (const id of ids) { // each build empties dist/
    execFileSync('node', [path.join(__dirname, 'build-release.js'), '--skip-check', ...(id === 'full' ? [] : ['--edition', id])], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
    const marked = path.join(DIST, id === 'full' ? 'stage' : `stage-${id}`, 'extension/trial.json');
    if (fs.existsSync(marked)) throw new Error('This is a trial build. People must never get one');
    for (const f of fs.readdirSync(DIST)) if (/-Setup-.*\.exe$/.test(f)) fs.copyFileSync(path.join(DIST, f), path.join(KEEP, f));
  }
  const rel = manifestOf({ version, ids, dir: KEEP, live, published: new Date().toISOString(), code: text(['rev-parse', 'HEAD']) });
  for (const p of rel.products.filter((x) => !x.fresh)) {
    const f = path.join(KEEP, p.setup);
    fs.writeFileSync(f, git(['show', `${live.commit}:${p.setup}`]));
    if (sha256(f) !== p.sha256) throw new Error(`${p.setup} from ${LIVE} is not the file that was approved`);
  }
  fs.copyFileSync(path.join(ROOT, 'server/updates/build.js'), path.join(KEEP, 'build.js'));
  fs.writeFileSync(path.join(KEEP, 'release.json'), JSON.stringify(rel, null, 2));
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  fs.renameSync(KEEP, FILES);
  for (const p of PRODUCTS) { const x = rel.products.find((y) => y.product === p.product); console.log(`${x && x.fresh ? '●' : '○'} ${p.name}: ${!x ? 'not on the server yet' : x.fresh ? `${x.version}  NEW` : `stays at ${x.version}`}`); }
  console.log(`\n${version} prepared in dist/update — nothing is published`);
}

/** dist/update/files as ONE commit with no history, without touching the working tree; then the file to deploy. */
function push() {
  const rel = JSON.parse(fs.readFileSync(path.join(FILES, 'release.json'), 'utf8'));
  const index = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'moe-idx-')), 'index');
  const env = Object.assign({}, process.env, { GIT_INDEX_FILE: index });
  for (const f of fs.readdirSync(FILES)) git(['update-index', '--add', '--cacheinfo', `100644,${text(['hash-object', '-w', path.join(FILES, f)])},${f}`], { env });
  const msg = `MOE ${rel.version} for ${rel.products.filter((p) => p.fresh).map((p) => p.name).join(', ')} — prepared, not published${process.env.MOE_COMMIT_TRAILER ? `\n\n${process.env.MOE_COMMIT_TRAILER}` : ''}`;
  const commit = text(['commit-tree', text(['write-tree'], { env }), '-m', msg]);
  git(['push', '-q', 'origin', `+${commit}:refs/heads/${STAGED}`]);
  fs.writeFileSync(path.join(OUT, 'vercel.json'), JSON.stringify(serverConfig(commit), null, 2));
  console.log(`${commit}\ndist/update/vercel.json is the one file to deploy — as a PREVIEW`);
}

function main() {
  const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1] || ''; };
  if (process.argv.includes('--suggest')) return suggest(arg('--since'));
  if (process.argv.includes('--push')) return push();
  if (arg('--approved') !== null) {
    const c = arg('--approved');
    if (!/^[a-f0-9]{40}$/.test(c)) throw new Error('--approved needs the full commit id of the release that was promoted');
    const rel = JSON.parse(text(['show', `${c}:release.json`]));
    git(['push', '-q', 'origin', `+${c}:refs/heads/${LIVE}`]);
    console.log(`${LIVE} = ${rel.version}: ${rel.products.map((p) => `${p.name} ${p.version}`).join(' · ')}`);
    return undefined;
  }
  return prepare(RS.parse(arg('--for')));
}

if (require.main === module) { try { main(); } catch (e) { console.error(`✗ ${e.message}`); process.exit(1); } }
module.exports = { customerNotes, manifestOf, serverConfig, PRODUCTS };
