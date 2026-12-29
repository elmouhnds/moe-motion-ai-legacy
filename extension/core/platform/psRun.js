'use strict';
/**
 * A Windows helper (hotkeyWin.js, shapeWin.js) in PowerShell, however long its script is (v1.32).
 *
 * Windows takes a command line of at most 32,767 characters (CreateProcessW, learn.microsoft.com/windows/win32/api/processthreadsapi), and -EncodedCommand makes
 * every character of the script 2.67. The shortcut's helper went over that in v1.28.2, and Windows does not start such a process at all. So the command line
 * holds only a short, fixed loader; the C# is written to the helper's own input, up to END, and the lines after it are the helper's as before.
 * -IgnoreWarnings: without it Add-Type takes every compiler warning for an error (learn.microsoft.com, Add-Type), and a constant like BARE makes one.
 * Nothing is written to the disk, and the source is plain text: no Invoke-Expression, nothing hidden.
 */
const END = '//MOE-END', LIMIT = 32767;

/** The script as { source, run }: the C# between @" and "@, and what is called after it. */
function parts(script) {
  const m = /^Add-Type -TypeDefinition @"\r\n([\s\S]*?)\r\n"@\r\n([\s\S]+)$/.exec(script);
  // a here-string gives $ and ` a meaning, and the input is read in the computer's own encoding
  if (!m || /[$`]|[^\x09\x0a\x0d\x20-\x7e]/.test(m[1]) || m[1].split('\r\n').includes(END)) throw new Error('not a helper script');
  return { source: m[1], run: m[2] };
}
const loader = (run) => ['$b = New-Object System.Text.StringBuilder',
  `while (($l = [Console]::In.ReadLine()) -ne $null -and $l -ne '${END}') { [void]$b.AppendLine($l) }`,
  'Add-Type -IgnoreWarnings -TypeDefinition $b.ToString()', run].join('\r\n');
const args = (script) => ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-EncodedCommand', Buffer.from(loader(parts(script).run), 'utf16le').toString('base64')];

/** The helper, started and given its source. What spawn throws is the caller's. */
function start(spawn, script) {
  const child = spawn('powershell.exe', args(script), { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  if (child && child.stdin) {
    if (child.stdin.on) child.stdin.on('error', () => { /* it ended first: its exit says so */ });
    child.stdin.write(`${parts(script).source}\r\n${END}\r\n`);
  }
  return child;
}
module.exports = { start, args, parts, END, LIMIT };
