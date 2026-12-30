'use strict';
/** MOE Quick Link: speaks to MOE Quick on this computer only, and runs its fixed ops (ops.js). It keeps nothing. A file's path is said only when an ending is asked for that song. */
const ppro = require('premierepro');
const { createOps } = require('./ops.js');
const URL = 'ws://127.0.0.1:47653/moe-quick', VERSION = '0.0.0';
const el = document.getElementById('s');
const show = (on) => { el.textContent = on ? 'Linked with MOE Quick' : 'Waiting for MOE Quick'; el.className = on ? 'on' : ''; };
const ops = createOps(ppro);
let ws = null, line = Promise.resolve(), wait = 400, timer = null;

function connect() {
  let s;
  const again = () => { if (ws !== s && ws) return; ws = null; show(false); clearTimeout(timer); timer = setTimeout(connect, wait); wait = Math.min(4000, wait * 1.5); };
  try { s = new WebSocket(URL); } catch (e) { again(); return; }
  ws = s;
  s.onopen = () => { wait = 400; show(true); let v = ''; try { v = require('uxp').host.version; } catch (e) { /* not said */ } s.send(JSON.stringify({ type: 'hello', link: VERSION, version: v })); said(); };
  s.onclose = again; s.onerror = () => { try { s.close(); } catch (e) { /* closed */ } again(); };
  s.onmessage = (e) => {
    let m; try { m = JSON.parse(e.data); } catch (x) { return; }
    // one at a time, in order
    line = line.then(async () => { let r; try { r = { id: m.id, ok: true, data: await ops.run(m.op, m.args || {}) }; } catch (x) { r = { id: m.id, ok: false, code: x.code || 'FAILED', error: String(x.message || x) }; } if (ws === s) s.send(JSON.stringify(r)); });
  };
}
/** The selection, said once it has settled. */
let t = null;
function said() { clearTimeout(t); t = setTimeout(() => { line = line.then(async () => { if (!ws || ws.readyState !== 1) return; try { ws.send(JSON.stringify({ type: 'sel', sel: await ops.run('read', {}) })); } catch (e) { /* said at the next change */ } }); }, 60); }
try {
  const E = ppro.EventManager, K = ppro.Constants; // EventManager and SequenceEvent: Premiere 25.6
  [K.SequenceEvent.SELECTION_CHANGED, K.SequenceEvent.ACTIVATED, K.SequenceEvent.CLOSED, K.ProjectEvent.ACTIVATED].forEach((n) => { if (n !== undefined) E.addGlobalEventListener(n, said); });
} catch (e) { console.error(e); }
connect();
