'use strict';
/**
 * The link between MOE Quick's pages (CEP) and "MOE Quick Link" (premiere/uxp, Adobe's UXP), the only documented way to add an
 * effect or a transition in Premiere Pro. UXP can only be a WebSocket client, so one page listens on this computer alone
 * (127.0.0.1): the first page that asks for the port. The other page (the wheel's window) speaks to it over the same port.
 *
 *   createLink({ token, onChange, onSel }) -> { join(), call(op, args), linked, version, sel, stop() }
 *
 * Web pages are refused (their Origin is http/https). A page of ours shows the token that lives in MOE's data folder. The link's
 * answers are data: only counts, names, numbers and the path of a selected song are read from them. One request at a time: Premiere refuses overlapping ones.
 */
const http = require('http'), crypto = require('crypto');
const PORT = 47653, HOST = '127.0.0.1', MAX = 2 * 1024 * 1024, GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const OPS = ['read', 'lists', 'value', 'effect', 'transition', 'enable', 'remove', 'marker', 'pro', 'music'];
const LONG = { pro: 60000, music: 60000 }; // they read the whole timeline
const oops = (code, message) => Object.assign(new Error(message), { code });

/* ---------- the smallest WebSocket (RFC 6455): text, ping, close ---------- */
function frame(op, data, masked) {
  const b = Buffer.from(data || ''), n = b.length, head = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : Buffer.alloc(10);
  if (n >= 65536) { head[0] = 0x80 | op; head[1] = 127; head.writeUInt32BE(0, 2); head.writeUInt32BE(n, 6); }
  if (!masked) return Buffer.concat([head, b]);
  head[1] |= 0x80; const k = crypto.randomBytes(4); for (let i = 0; i < n; i++) b[i] ^= k[i & 3];
  return Buffer.concat([head, k, b]);
}
function wire(sock, { masked, first, onText, onEnd }) {
  let buf = first && first.length ? Buffer.from(first) : Buffer.alloc(0), parts = [], over = false;
  const end = () => { if (over) return; over = true; sock.destroy(); onEnd(); };
  const send = (op, d) => { if (!over) try { sock.write(frame(op, d, masked)); } catch (_) { end(); } };
  const read = () => {
    while (buf.length >= 2 && !over) {
      const op = buf[0] & 15, fin = buf[0] & 128, m = buf[1] & 128; let n = buf[1] & 127, at = 2;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; } else if (n === 127) { if (buf.length < 10) return; if (buf.readUInt32BE(2)) return end(); n = buf.readUInt32BE(6); at = 10; }
      if (n > MAX) return end();
      const k = m ? at : -1; if (m) at += 4;
      if (buf.length < at + n) return;
      const body = Buffer.from(buf.slice(at, at + n)); if (m) for (let i = 0; i < n; i++) body[i] ^= buf[k + (i & 3)];
      buf = buf.slice(at + n);
      if (op === 8) { send(8); return end(); }
      if (op === 9) { send(10, body); continue; }
      if (op === 10) continue;
      parts.push(body); if (parts.reduce((s, p) => s + p.length, 0) > MAX) return end();
      if (fin) { const t = Buffer.concat(parts).toString('utf8'); parts = []; let j = null; try { j = JSON.parse(t); } catch (_) { /* not ours */ } if (j && typeof j === 'object') onText(j); }
    }
  };
  sock.setNoDelay(true); sock.setTimeout(0);
  sock.on('data', (c) => { buf = buf.length ? Buffer.concat([buf, c]) : c; read(); });
  sock.on('close', end); sock.on('error', end); sock.on('end', end);
  setImmediate(read);
  return { send: (o) => send(1, JSON.stringify(o)), close: () => { send(8); end(); } };
}

/** What a selection may be, whatever the other side says. */
function cleanSel(s) {
  if (!s || typeof s !== 'object') return null;
  const n = (v) => Math.max(0, Math.min(999, Math.floor(Number(v)) || 0)), of = (k, t) => Array.from({ length: n(s[k]) }, () => ({ type: t }));
  const o = { project: s.project !== false, comp: s.sequence ? { name: '' } : null, layers: s.sequence ? of('video', 'video').concat(of('audio', 'audio')) : [], properties: [] };
  if (s.link === true && s.sequence) { o.smart = true; if (s.cut === true) o.cut = true; else if (s.keys === true) o.keys = true; } // v1.45 what only the link can say
  return o;
}

function createLink({ token, port = PORT, onChange = () => {}, onSel = () => {}, wait = 9000 }) {
  let server = null, hub = null, comp = null, info = null, sel = null, over = false, id = 0, joining = null, line = Promise.resolve();
  const pages = new Set(), open = new Map();
  const say = () => { onChange(L); };
  const failAll = (why) => { for (const [k, w] of open) { open.delete(k); clearTimeout(w.t); w.no(oops('LINK_LOST', why)); } };
  const setSel = (s) => { sel = s; onSel(s); };
  const state = () => ({ type: 'state', linked: L.linked, version: L.version, sel });
  const tellPages = (o) => pages.forEach((p) => p.send(o));
  /** Ask over `w` and wait for the answer with the same number. */
  const ask = (w, op, args) => new Promise((ok, no) => {
    const n = ++id, t = setTimeout(() => { open.delete(n); no(oops('SLOW', 'Premiere Pro did not answer. It may be busy, or a window of its own is open')); }, Math.max(wait, LONG[op] || 0));
    open.set(n, { ok, no, t }); w.send({ id: n, op, args });
  });
  const answered = (m) => { const w = open.get(m.id); if (!w) return; open.delete(m.id); clearTimeout(w.t); if (m.ok) w.ok(m.data); else w.no(oops(String(m.code || 'FAILED').slice(0, 40), String(m.error || 'Premiere Pro refused').slice(0, 300))); };

  function onCompanion(w) {
    return (m) => {
      if (m.type === 'hello') { if (comp && comp !== w) comp.close(); comp = w; info = { version: String(m.version || '').slice(0, 20), link: String(m.link || '').slice(0, 20) }; tellPages(state()); say(); return; }
      if (comp !== w) return;
      if (m.type === 'sel') { setSel(cleanSel(m.sel)); tellPages(state()); return; }
      if (m.id) answered(m);
    };
  }
  const queue = (op, args) => { const p = line.then(() => (comp ? ask(comp, op, args) : Promise.reject(oops('NO_LINK', 'MOE Quick Link is not open')))); line = p.catch(() => {}); return p; };
  function listen() {
    return new Promise((ok, no) => {
      const s = http.createServer((q, r) => { r.writeHead(404); r.end(); });
      s.on('upgrade', (q, sock, first) => {
        const u = new URL(q.url, 'http://x'), key = q.headers['sec-websocket-key'], page = u.searchParams.get('page');
        if (u.pathname !== '/moe-quick' || !key || /^https?:/i.test(q.headers.origin || '') || (page !== null && page !== token)) { sock.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return; }
        sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(key + GUID).digest('base64')}\r\n\r\n`);
        let on = () => {};
        const w = wire(sock, { masked: false, first, onText: (m) => on(m), onEnd: () => { pages.delete(w); if (comp === w) { comp = null; info = null; setSel(null); failAll('MOE Quick Link was closed'); tellPages(state()); say(); } } });
        if (page !== null) {
          pages.add(w); w.send(state());
          on = (m) => { if (!m.id || !OPS.includes(m.op)) return; queue(m.op, m.args).then((data) => w.send({ id: m.id, ok: true, data }), (e) => w.send({ id: m.id, ok: false, code: e.code, error: e.message })); };
        } else on = onCompanion(w);
      });
      s.once('error', no);
      s.listen({ port, host: HOST, exclusive: true }, () => { s.removeListener('error', no); s.on('error', () => {}); server = s; ok(); });
    });
  }
  function connect() {
    return new Promise((ok, no) => {
      const q = http.request({ host: HOST, port, path: `/moe-quick?page=${encodeURIComponent(token)}`, headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': crypto.randomBytes(16).toString('base64') } });
      q.setTimeout(1500, () => q.destroy(oops('SLOW', 'no answer')));
      q.on('response', (r) => { r.resume(); no(oops('BUSY_PORT', `Another program uses port ${port}`)); });
      q.on('error', no);
      q.on('upgrade', (r, sock, first) => {
        const w = wire(sock, { masked: true, first, onEnd: () => { no(oops('LINK_LOST', 'The link closed before it answered')); if (hub !== w) return; hub = null; info = null; failAll('MOE Quick started again. Try once more'); say(); if (!over) setTimeout(() => L.join().catch(() => {}), 50); },
          onText: (m) => { if (m.type === 'state') { info = m.linked ? { version: String(m.version || '') } : null; if (m.sel !== undefined) setSel(m.sel); say(); ok(); } else if (m.id) answered(m); } });
        hub = w;
      });
      q.end();
    });
  }
  const L = {
    get linked() { return !!(comp || (hub && info)); },
    get version() { return info ? info.version : ''; },
    get sel() { return sel; },
    get role() { return server ? 'hub' : hub ? 'page' : null; },
    /** Listen, or speak to the page that already does. */
    join() {
      if (server || hub || over) return Promise.resolve(L);
      if (!joining) joining = listen().catch((e) => { if (e.code !== 'EADDRINUSE' && e.code !== 'EACCES') throw e; return connect(); }).then(() => L).finally(() => { joining = null; if (over) L.stop(); });
      return joining;
    },
    async call(op, args = {}) {
      if (!OPS.includes(op)) throw oops('UNKNOWN_OP', op);
      await L.join();
      if (!L.linked) throw oops('NO_LINK', 'MOE Quick Link is not open');
      return hub ? ask(hub, op, args) : queue(op, args);
    },
    stop() { over = true; failAll('closed'); pages.forEach((p) => p.close()); if (comp) comp.close(); if (hub) { const h = hub; hub = null; h.close(); } if (server) server.close(); server = null; comp = null; }
  };
  return L;
}
module.exports = { createLink, cleanSel, frame, wire, PORT, OPS };
