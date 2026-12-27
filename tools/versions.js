'use strict';
/**
 * Every version of MOE, kept on GitHub (docs/VERSIONS.md). One repository holds the full panel and its five plugins, and
 * each version is a tag: v1.24.11. A plugin is not a branch: it is built from the version (tools/edition.js).
 *
 *   npm run versions                              tag what has no tag yet and write docs/VERSIONS.md
 *   npm run versions -- --push                    and send the tags to GitHub
 *   npm run versions -- --build 1.24.11 --for animate      build that version's installer into dist/versions/ (nothing else changes)
 *
 * A tag is the last commit that changed what is installed under that version, and once made it never moves.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..'), DOC = path.join(ROOT, 'docs/VERSIONS.md');
const git = (args, o) => execFileSync('git', args, Object.assign({ cwd: ROOT, maxBuffer: 256 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'] }, o)).toString('utf8').trim();
const PLUGINS = ['full', 'animate', 'mograph', 'design', 'look', 'quick'];

/** commits: oldest first, [{ hash, date, version (or null when package.json did not change), ships }] -> [{ version, hash, date }] */
function versionsOf(commits) {
  const out = new Map(); let at = null;
  for (const c of commits) {
    if (c.version) at = c.version;
    if (!at) continue;
    if (!out.has(at) || c.ships) out.set(at, { version: at, hash: c.hash, date: c.date });
  }
  return [...out.values()];
}

/** The first line of a version in the changelog: its title, or its first sentence. */
function titleOf(changelog, version) {
  const lines = changelog.split('\n'), i = lines.findIndex((l) => l.startsWith(`## [${version}]`));
  if (i < 0) return '';
  const own = /\d{4}-\d\d-\d\d\s*[—-]\s*(.+)$/.exec(lines[i]);
  if (own) return own[1].trim();
  const body = []; for (let k = i + 1; k < lines.length && !lines[k].startsWith('## '); k++) body.push(lines[k].trim());
  const bold = /^- (?:\*\*(.+?)\*\*|(.+?)(?:[.:]|$))/.exec(body.find((l) => l.startsWith('- ')) || '');
  return bold ? (bold[1] || bold[2]).replace(/[.:]$/, '') : (body.find(Boolean) || '');
}

function read() {
  if (git(['rev-parse', '--is-shallow-repository']) === 'true') throw new Error('This copy has no full history. Run: git fetch --unshallow origin');
  const commits = git(['log', '--first-parent', '--reverse', '--date=short', '--name-only', '--diff-merges=first-parent', '--format=%x01%H|%ad']).split('\x01').filter(Boolean).map((b) => {
    const [head, ...files] = b.split('\n').map((x) => x.trim()).filter(Boolean), [hash, date] = head.split('|');
    const version = files.includes('package.json') ? JSON.parse(git(['show', `${hash}:package.json`])).version : null;
    return { hash, date, version, ships: files.some((f) => /^(extension|installer)\//.test(f)) };
  });
  return versionsOf(commits);
}

/** This branch's versions and the tagged ones of other branches (MOE Quick has its own); a tag that exists is never argued with. */
function together(mine, tagged) {
  const all = new Map(mine.map((v) => [v.version, v])); tagged.forEach((v) => all.set(v.version, Object.assign({}, all.get(v.version), v)));
  const n = (v) => v.version.split('.').map(Number);
  return [...all.values()].sort((a, b) => { const x = n(a), y = n(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; });
}

function doc(list) {
  const log = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  const rows = list.slice().reverse().map((v) => `| \`v${v.version}\` | ${v.date} | ${titleOf(log, v.version).replace(/\|/g, '/')} |`);
  return `# Every version of MOE

Written by \`npm run versions\` - do not edit. ${list.length} versions, each a tag of this repository.

## Going back to one
- **An installer of an old version:** \`npm run versions -- --build 1.24.11 --for animate\` (or \`full\`, \`mograph\`, \`design\`, \`look\`, \`quick\`). It builds from the tag, beside
  the present work, into \`dist/versions/\`. The separate plugins exist since \`v1.2.0\`.
- **Its code:** \`git switch -c back-to-1.24.11 v1.24.11\`.
- **For customers:** an installed copy only goes up, so an old version is sent as a new, higher number built from its code (docs/features/UPDATES.md).

## What the repository holds
| Part | Where |
|---|---|
| The tools (one source for all) | \`extension/features/\` |
| Which tool belongs to which plugin | \`extension/app/ui/scope.js\` |
| MOE Animate · MoGraph · Design · Look | \`extension/panel-animate.html\` · \`panel-mograph.html\` · \`panel-design.html\` · \`panel-look.html\` |
| MOE Quick | \`extension/panel-quick.html\` (Home) and \`quick.html\` (the wheel) |
| How each plugin is cut from the source | \`tools/edition.js\` |
| Installers | \`installer/\`, \`tools/build-release.js\` |

| Branch | What it is |
|---|---|
| \`editions/panels\` | the full panel and all plugins: the main work |
| \`plugin/quick\` | MOE Quick's own chat works here |
| \`update-live\` · \`update-files\` | what customers get now · what is prepared for them |
| \`trial\` | the owner's own computer |

## The versions
| Tag | Date | What it brought |
|---|---|---|
${rows.join('\n')}
`;
}

function build(version, id) {
  if (!/^\d+\.\d+\.\d+$/.test(version || '') || !PLUGINS.includes(id)) throw new Error(`Say a version and one of: ${PLUGINS.join(', ')}`);
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'moe-version-')), 'src'), out = path.join(ROOT, 'dist/versions', version);
  git(['worktree', 'add', '--detach', dir, `v${version}`]);
  try {
    if (id !== 'full' && !fs.existsSync(path.join(dir, 'tools/edition.js'))) throw new Error(`${version} is from before the separate plugins: build "full"`);
    const nm = path.join(ROOT, 'node_modules'); if (fs.existsSync(nm)) fs.symlinkSync(nm, path.join(dir, 'node_modules'));
    execFileSync('node', ['tools/build-release.js', '--skip-check', ...(id === 'full' ? [] : ['--edition', id])], { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] });
    fs.mkdirSync(out, { recursive: true });
    const made = fs.readdirSync(path.join(dir, 'dist')).filter((f) => f.endsWith('.exe'));
    if (!made.length) throw new Error('no installer was made');
    made.forEach((f) => { fs.copyFileSync(path.join(dir, 'dist', f), path.join(out, f)); console.log(path.relative(ROOT, path.join(out, f))); });
  } finally { git(['worktree', 'remove', '--force', dir]); }
}

function main(argv) {
  const at = argv.indexOf('--build');
  if (at >= 0) { const f = argv.indexOf('--for'); return build(argv[at + 1], f < 0 ? 'full' : argv[f + 1]); }
  try { git(['fetch', '-q', '--tags', 'origin']); } catch (e) { console.log('GitHub was not reached: using the tags of this copy'); }
  const tags = git(['for-each-ref', 'refs/tags/v*', '--format=%(refname:short)|%(objectname)|%(committerdate:short)']).split('\n').filter(Boolean).map((l) => l.split('|'));
  const have = new Set(tags.map((t) => t[0])), list = together(read(), tags.map(([t, hash, date]) => ({ version: t.slice(1), hash, date })));
  const fresh = list.filter((v) => !have.has(`v${v.version}`));
  fresh.forEach((v) => git(['tag', `v${v.version}`, v.hash]));
  fs.writeFileSync(DOC, doc(list));
  console.log(`${list.length} versions, ${fresh.length} new tags, docs/VERSIONS.md written`);
  if (argv.includes('--push')) { git(['push', '-q', 'origin', '--tags']); console.log('tags are on GitHub'); }
  return null;
}

if (require.main === module) { try { main(process.argv.slice(2)); } catch (e) { console.error(`✗ ${e.message}`); process.exit(1); } }
module.exports = { together, versionsOf, titleOf, PLUGINS };
