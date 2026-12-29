'use strict';
/**
 * MOE Quick for Premiere Pro (docs/features/QUICK_PREMIERE.md):  node tools/build-premiere.js [--out <dir>] [--stage-only] [--trial]
 *
 * The wheel, its looks, its search, its settings and its updates are MOE Quick's own files from extension/, unchanged; premiere/overlay
 * replaces the few that say what the program is and how it is spoken to. The result is its own plugin: own bundle, own data folder.
 *   stage/extension   what is installed (CEP), with link/MOE-Quick-Link.ccx (premiere/uxp, Adobe's UXP) inside
 */
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { versions, notes, sha256, trialFrom } = require('./build-release');
const ROOT = path.resolve(__dirname, '..'), EXT = path.join(ROOT, 'extension'), PR = path.join(ROOT, 'premiere');
const P = { id: 'quickpr', name: 'MOE Quick for Premiere', bundle: 'tv.madtomato.moe.quickpr', file: 'MOE-Quick-Premiere', dataDir: 'MOE Quick for Premiere', uninstKey: 'MOEQuickPremiere', feed: 'MOE-Quick-Premiere-latest.json' };
/**
 * MOE Quick Link has a version of its own (1.33): Adobe's installer is asked again only when the link changed, because an update arrives
 * while Premiere is open and must not close the link. Change anything in premiere/uxp: raise version and put the new sum (a test says it).
 */
const LINK = { version: '1.34.0', sum: '140f0910d9cb363d' };
const UPIA = '$COMMONFILES64\\Adobe\\Adobe Desktop Common\\RemoteComponents\\UPI\\UnifiedPluginInstallerAgent\\UnifiedPluginInstallerAgent.exe';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
function copy(src, dst) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
/** Replace, and refuse to go on when the source moved. */
function must(s, a, b, where) { if (!(a instanceof RegExp ? new RegExp(a.source, a.flags.replace('g', '')).test(s) : s.includes(a))) throw new Error(`build-premiere: "${a}" is not in ${where} any more`); return a instanceof RegExp ? s.replace(a, b) : s.split(a).join(typeof b === 'function' ? b() : b); }
/** What the pages never reach in this product. */
const NEVER = ['app/ui/views/diagnostics.js', 'app/ui/views/settings.js'];

/** Every file the pages need, from the entry; a missing one stops the build. */
function closure(stage) {
  const seen = new Set();
  const go = (f) => {
    if (seen.has(f)) return; seen.add(f); if (!f.endsWith('.js')) return;
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/require\('(\.[^']+)'\)/g)) {
      const at = path.resolve(path.dirname(f), m[1]), to = [at, `${at}.js`, path.join(at, 'index.js')].find((x) => fs.existsSync(x) && fs.statSync(x).isFile());
      if (to && !NEVER.includes(path.relative(stage, to))) go(to); else if (!to && !NEVER.includes(`${path.relative(stage, at)}.js`)) throw new Error(`build-premiere: ${path.relative(stage, f)} needs ${m[1]}, which is not there`);
    }
  };
  go(path.join(stage, 'app/main.js'));
  return seen;
}

const page = (title, mode) => {
  let s = fs.readFileSync(path.join(EXT, mode === 'quick' ? 'quick.html' : 'panel-quick.html'), 'utf8');
  s = must(s, /<title>[^<]*<\/title>/, `<title>${title}</title>`, 'the page');
  s = must(s, 'MOE Motion AI could not start', 'MOE Quick could not start', 'the page');
  if (!s.includes('css/styles.css')) s = must(s, '</head>', '  <link rel="stylesheet" href="css/styles.css">\n</head>', 'the page');
  return must(s, '</head>', '  <link rel="stylesheet" href="css/pr.css">\n</head>', 'the page');
};
function manifest(version) {
  const E = { bundle: P.bundle, name: P.name, windows: [], quick: true };
  let s = require('./edition').manifest(E, version);
  /* v1.34 the page nobody sees: Adobe's invisible extension (CEP 12 HTML Extension Cookbook: Custom, AutoVisible false, StartOn). Its own sample says Premiere sends
     com.adobe.csxs.events.ApplicationActivate when it starts; the others are there for a Premiere that sends another one. */
  const EV = ['com.adobe.csxs.events.ApplicationActivate', 'applicationActivate', 'com.adobe.csxs.events.ApplicationInitialized', 'documentAfterActivate'];
  const back = `    <Extension Id="${P.bundle}.background">
      <DispatchInfo>
        <Resources>
          <MainPath>./background.html</MainPath>
          <CEFCommandLine>
            <Parameter>--enable-nodejs</Parameter>
            <Parameter>--mixed-context</Parameter>
            <Parameter>--disable-background-timer-throttling</Parameter>
          </CEFCommandLine>
        </Resources>
        <Lifecycle>
          <AutoVisible>false</AutoVisible>
          <StartOn>
${EV.map((e) => `            <Event>${e}</Event>`).join('\n')}
          </StartOn>
        </Lifecycle>
        <UI>
          <Type>Custom</Type>
          <Geometry>
            <Size><Height>1</Height><Width>1</Width></Size>
          </Geometry>
        </UI>
      </DispatchInfo>
    </Extension>\n`;
  s = must(s, '  <ExtensionList>\n', () => `  <ExtensionList>\n    <Extension Id="${P.bundle}.background" Version="${version}" />\n`, 'the manifest');
  s = must(s, `    <Extension Id="${P.bundle}.window">\n`, () => `${back}    <Extension Id="${P.bundle}.window">\n`, 'the manifest');
  s = must(s, 'Host Name="AEFT"', 'Host Name="PPRO"', 'the manifest');
  s = must(s, '<Menu>MOE Quick</Menu>', `<Menu>${P.name}</Menu>`, 'the manifest');
  return must(s, 'generated by tools/edition.js from the MOE Motion AI source', 'generated by tools/build-premiere.js', 'the manifest');
}

/** What the link is made of, as one number. */
const linkSum = () => require('crypto').createHash('sha256').update(walk(path.join(PR, 'uxp')).sort().map((f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')).join('\0')).digest('hex').slice(0, 16);

function link(stage, work) {
  const u = path.join(work, 'uxp'); fs.rmSync(u, { recursive: true, force: true });
  for (const f of walk(path.join(PR, 'uxp'))) copy(f, path.join(u, path.relative(path.join(PR, 'uxp'), f)));
  for (const f of ['manifest.json', 'index.js']) { const p = path.join(u, f); fs.writeFileSync(p, must(fs.readFileSync(p, 'utf8'), '0.0.0', LINK.version, f)); }
  const ic = path.join(EXT, 'icons');
  for (const [from, to] of [['icon-normal.png', 'panel.png'], ['icon-normal.png', 'panel@2x.png'], ['moe-mark-128.png', 'plugin.png'], ['moe-mark-128.png', 'plugin@2x.png']]) copy(path.join(ic, from), path.join(u, 'icons', to));
  const out = path.join(stage, 'link', 'MOE-Quick-Link.ccx'); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.rmSync(out, { force: true });
  execFileSync('zip', ['-qrX', out, '.'], { cwd: u });
  fs.writeFileSync(path.join(stage, 'link', 'version.txt'), LINK.version); // the installer compares it with the installed copy's
}

/** dir/extension is the plugin as it is installed. */
function stageAt(dir, version) {
  const stage = path.join(dir, 'extension'), at = (r) => path.join(stage, r);
  fs.rmSync(stage, { recursive: true, force: true });
  for (const d of ['app', 'core', 'features']) for (const f of walk(path.join(EXT, d))) if (/\.(js|json)$/.test(f)) copy(f, at(path.relative(EXT, f)));
  copy(path.join(EXT, 'features/quickapply/amounts.js'), at('features/quickapply/amountsBase.js'));
  for (const f of walk(path.join(PR, 'overlay'))) copy(f, at(path.relative(path.join(PR, 'overlay'), f)));
  fs.mkdirSync(at('css'), { recursive: true }); fs.renameSync(at('app/ui/pr.css'), at('css/pr.css'));
  const edit = (r, l) => { let s = fs.readFileSync(at(r), 'utf8'); for (const [a, b] of l) s = must(s, a, b, r); fs.writeFileSync(at(r), s); };
  edit('core/platform/node.js', [["const APP_DIR_NAME = 'MOE Motion AI';", `const APP_DIR_NAME = '${P.dataDir}';`], ["path.join(os.tmpdir(), 'MOE Motion AI',", `path.join(os.tmpdir(), '${P.dataDir}',`]]);
  edit('core/updater.js', [["const PRODUCT = 'tv.madtomato.moe.motionai';", `const PRODUCT = '${P.bundle}';`], [/const SUITE = \{[\s\S]*?\n\};/, `const SUITE = { '${P.bundle}': { name: '${P.name}', feed: '${P.feed}', file: '${P.file}' } };`]]);
  edit('core/services.js', [["const VERSION = '0.0.0';", `const VERSION = '${version}';`]]);
  edit('app/quickLauncher.js', [["'tv.madtomato.moe.motionai.quick'", `'${P.bundle}.window'`], ["'tv.madtomato.moe.motionai.panel'", `'${P.bundle}.background'`], ['tv.madtomato.moe.quick.', `${P.bundle}.`]]);
  edit('app/main.js', [['MOE Motion AI ${services.version}', 'MOE Quick for Premiere ${services.version}']]);
  const keep = closure(stage);
  for (const f of walk(stage)) if (f.endsWith('.js') && !keep.has(f)) fs.unlinkSync(f);
  for (const f of walk(stage)) if (f.endsWith('.json') && !keep.has(f)) fs.unlinkSync(f);
  // the words a person can read: the shared files say After Effects only in comments and in the report
  for (const f of walk(stage)) if (f.endsWith('.js')) { const s = fs.readFileSync(f, 'utf8'); if (s.includes('After Effects')) fs.writeFileSync(f, s.split('After Effects').join('Premiere Pro')); }
  fs.writeFileSync(at('css/tokens.css'), fs.readFileSync(path.join(EXT, 'css/tokens.css'), 'utf8').replace(/@font-face\s*\{[^}]*moe-sign[^}]*\}\s*/g, ''));
  for (const f of ['css/app.css', 'css/styles.css', 'lib/CSInterface.js']) copy(path.join(EXT, f), at(f));
  for (const c of ['tokens', 'app', 'styles']) for (const m of fs.readFileSync(at(`css/${c}.css`), 'utf8').matchAll(/url\("\.\.\/([^"]+)"\)/g)) copy(path.join(EXT, m[1]), at(m[1])); // every file the pages draw with
  for (const d of ['icons', 'assets/fonts']) for (const f of fs.readdirSync(path.join(EXT, d))) if (d === 'icons' || /^LICENSE-(alex|sora)/.test(f)) copy(path.join(EXT, d, f), at(`${d}/${f}`));
  copy(path.join(EXT, 'assets/icons/LICENSE-lucide.txt'), at('assets/icons/LICENSE-lucide.txt'));
  copy(path.join(PR, 'host/pr.jsx'), at('host/pr.jsx'));
  fs.writeFileSync(at('quick.html'), page(P.name, 'quick')); fs.writeFileSync(at('background.html'), page('MOE Quick background', 'panel'));
  fs.mkdirSync(at('CSXS'), { recursive: true }); fs.writeFileSync(at('CSXS/manifest.xml'), manifest(version));
  link(stage, dir);
  for (const d of walk(stage).length ? ['app', 'core', 'features'] : []) prune(at(d));
  return stage;
}
function prune(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) prune(path.join(d, e.name)); if (!fs.readdirSync(d).length) fs.rmdirSync(d); }

/** MOE Quick's installer, speaking of Premiere Pro. */
function nsi(src) {
  const E = { bundle: P.bundle, name: P.name, dataDir: P.dataDir, uninstKey: P.uninstKey, file: P.file, windows: [['background', 'background.html']] };
  let s = require('./edition').nsi(src, E); const w = 'the installer';
  // the retired MOE panels are After Effects': this installer does not touch them
  s = s.replace(/ {2}; MOE (?:Panels|Motion) \([^\n]*\n[\s\S]*?\$\{EndIf\}\n/g, '');
  s = must(s, /LangString WhatsNew \$\{LANG_ENGLISH\} "[^\n]*"\n/, 'LangString WhatsNew ${LANG_ENGLISH} "The wheel at your mouse, in Premiere Pro: what you select decides its eight."\n', w);
  s = must(s, /LangString WhatsNew \$\{LANG_ARABIC\} +"[^\n]*"\n/, 'LangString WhatsNew ${LANG_ARABIC} "العجلة عند الماوس جوه Premiere Pro، واختيارك هو اللي بيحدد التمانية"\n', w);
  s = must(s, 'Your settings, presets, clients and API key stay as they are.', 'Your settings and your own eight stay as they are.', w);
  s = must(s, 'إعداداتك والبريستس والعملاء ومفتاح الـ API محفوظين زي ما هم', 'إعداداتك والتمانية بتوعك محفوظين زي ما هم', w);
  s = must(s, /LangString AskData \$\{LANG_ENGLISH\} "[^\n]*"\n/, 'LangString AskData ${LANG_ENGLISH} "Also delete your MOE Quick settings for Premiere Pro?"\n', w);
  s = must(s, /LangString AskData \$\{LANG_ARABIC\} +"[^\n]*"\n/, 'LangString AskData ${LANG_ARABIC} "تحب تمسح كمان إعدادات MOE Quick بتاعة Premiere Pro؟"\n', w);
  s = must(s, /LangString FinishText \$\{LANG_ENGLISH\} "[^\n]*"\n/, 'LangString FinishText ${LANG_ENGLISH} "Open Premiere Pro and a sequence, then press Alt+Q over the timeline.$\\r$\\n$\\r$\\nThere is nothing else to open."\n', w);
  s = must(s, /LangString FinishText \$\{LANG_ARABIC\} +"[^\n]*"\n/, 'LangString FinishText ${LANG_ARABIC} "افتح Premiere Pro وأي سيكونس، ودوس Alt+Q فوق التايم لاين.$\\r$\\n$\\r$\\nمفيش أي حاجة تانية تفتحها"\n', w);
  // Adobe names the program three ways: "Adobe Premiere Pro.exe", "Adobe Premiere.exe" and the Beta
  // (find, not tasklist's own filter with a *: that one could not be seen working in tools/test-installer.sh)
  s = must(s, 'tasklist /FI "IMAGENAME eq AfterFX.exe" /NH /FO CSV', 'tasklist /NH /FO CSV | find "Adobe Premiere"', w);
  s = must(s, 'tasklist /FI "IMAGENAME eq AfterFX.exe" /NH', 'tasklist /NH /FO CSV | find "Adobe Premiere"', w);
  s = must(s, '${StrStr} $3 $2 "AfterFX.exe"', '${StrStr} $3 $2 "Adobe Premiere"', w);
  s = must(s, `\${StrStr} $3 $2 'AfterFX.exe","'`, `\${StrStr} $3 $2 '.exe","'`, w);
  s = must(s, 'StrCpy $4 $3 "" 14', 'StrCpy $4 $3 "" 7', w);
  s = must(s, 'IntCmp $6 0 done\n', 'IntCmp $6 0 loop\n', w); // the Beta may be open beside it
  const find = ['2027', '2026', '2025'].flatMap((y) => [`Adobe Premiere Pro ${y}\\Adobe Premiere Pro.exe`, `Adobe Premiere ${y}\\Adobe Premiere.exe`, `Adobe Premiere ${y}\\Adobe Premiere Pro.exe`]).concat(['Adobe Premiere Pro (Beta)\\Adobe Premiere Pro (Beta).exe', 'Adobe Premiere (Beta)\\Adobe Premiere (Beta).exe']);
  s = must(s, /; \$AEExe = AfterFX[\s\S]*?Function FindAE\n[\s\S]*?FunctionEnd/, () => `; $AEExe = Premiere Pro, "" when not found in Adobe's own folders (it is only for the last page's button)\nFunction FindAE\n  StrCpy $AEExe ""\n${find.map((f) => `  \${If} $AEExe == ""\n  \${AndIf} \${FileExists} "$PROGRAMFILES64\\Adobe\\${f}"\n    StrCpy $AEExe "$PROGRAMFILES64\\Adobe\\${f}"\n  \${EndIf}\n`).join('')}FunctionEnd`, w);
  s = must(s, 'Var AEExe ', 'Var LinkWas  ; the installed copy\'s MOE Quick Link, read before its files go\nVar AEExe ', w);
  s = must(s, '  SectionIn RO\n', () => `  SectionIn RO
  StrCpy $LinkWas ""
  ClearErrors
  FileOpen $4 "$INSTDIR\\link\\version.txt" r
  \${IfNot} \${Errors}
    FileRead $4 $LinkWas
    FileClose $4
  \${EndIf}
  ClearErrors
`, w);
  // the link: Adobe's own installer of UXP plugins, given our file
  s = must(s, '  ; Install record read by the panel', () => `  ; silent (an update): only a link that changed. A person who runs the installer always gets it installed
  StrCpy $R6 "1"
  \${If} \${Silent}
  \${AndIf} $LinkWas == "${LINK.version}"
    StrCpy $R6 "0"
    DetailPrint "MOE Quick Link ${LINK.version} is already there"
  \${EndIf}
  \${If} $R6 == "1"
  \${AndIf} \${FileExists} "${UPIA}"
    DetailPrint "Installing MOE Quick Link for Premiere Pro"
    nsExec::ExecToStack /TIMEOUT=60000 '"${UPIA}" /install "$INSTDIR\\link\\MOE-Quick-Link.ccx"'
    Pop $R6
    Pop $R5
    DetailPrint "MOE Quick Link: $R6 $R5"
  \${EndIf}

  ; Install record read by the panel`, w);
  s = must(s, '  DeleteRegKey HKCU "${UNINST}"\n  IfSilent', () => `  DeleteRegKey HKCU "\${UNINST}"\n  \${If} \${FileExists} "${UPIA}"\n    nsExec::ExecToStack /TIMEOUT=90000 '"${UPIA}" /remove "MOE Quick Link"'\n    Pop $1\n    Pop $2\n  \${EndIf}\n  IfSilent`, w);
  s = s.split('After Effects 2025').join('Premiere Pro 2025').split('After Effects').join('Premiere Pro');
  s = s.replace(/^[ \t]*;.*AfterFX.*\n/gm, '').replace(/[ \t]+;[^\n]*AfterFX[^\n]*/g, '');
  if (/AfterFX/.test(s)) throw new Error('build-premiere: the installer still speaks to AfterFX');
  return s;
}

function main(argv) {
  const at = argv.indexOf('--out'), out = path.resolve(at >= 0 ? argv[at + 1] : path.join(ROOT, 'dist')), version = versions(), work = path.join(out, 'stage-quickpr');
  fs.mkdirSync(work, { recursive: true });
  const stage = stageAt(work, version);
  if (argv.includes('--trial')) fs.writeFileSync(path.join(stage, 'trial.json'), JSON.stringify(Object.assign({ trial: true }, trialFrom()))); // the owner's own computer only
  if (argv.includes('--stage-only')) { console.log(stage); return; }
  const script = path.join(work, 'premiere.nsi'), setup = path.join(out, `${P.file}-Setup-${version}.exe`), art = path.join(ROOT, 'installer/assets');
  fs.writeFileSync(script, nsi(fs.readFileSync(path.join(ROOT, 'installer/moe-motion-ai.nsi'), 'utf8')));
  execFileSync('makensis', ['-V2', `-DVERSION=${version}`, `-DSRC=${stage}`, `-DOUTFILE=${setup}`, `-DICON=${art}/moe.ico`, `-DSIDEBAR=${art}/sidebar.bmp`, `-DHEADER=${art}/header.bmp`, script], { stdio: 'inherit' });
  const feed = { format: 'moe-update', version: 1, product: P.bundle, release: { version, published: new Date().toISOString(), notes: notes(version), minAE: '25.0' }, installer: { url: path.basename(setup), sha256: sha256(setup), size: fs.statSync(setup).size } };
  fs.writeFileSync(path.join(out, P.feed), JSON.stringify(feed, null, 2));
  console.log(`${P.name} ${version}: ${setup} (${(feed.installer.size / 1024).toFixed(0)} KB)\n  sha256 ${feed.installer.sha256}`);
}
if (require.main === module) { try { main(process.argv.slice(2)); } catch (e) { console.error(`x ${e.message}`); process.exit(1); } }
module.exports = { P, LINK, linkSum, stageAt, nsi, manifest };
