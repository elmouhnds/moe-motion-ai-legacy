'use strict';
/**
 * Runs on the update server's build (Vercel), once per release: brings the installers named in release.json into
 * public/, checks each one against its SHA-256, and writes the page. One mismatch fails the build - nothing changes for
 * anyone. After the build the server holds its own copies; it never reads the source repository again.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const rel = JSON.parse(fs.readFileSync(path.join(__dirname, 'release.json'), 'utf8'));
const OUT = path.join(__dirname, 'public');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** What is new, once per text: plugins with the same words share a card. */
function news() {
  const by = new Map();
  for (const p of rel.products.filter((x) => x.fresh)) by.set(p.notes, (by.get(p.notes) || []).concat(p.name));
  return [...by].map(([t, names]) => `<div class="n"><p class="w">${names.map(esc).join(' · ')}</p>${esc(t).split('\n').map((l) => `<p dir="auto">${l || '&nbsp;'}</p>`).join('')}</div>`).join('');
}

/** GitHub answers 5xx or 429 now and then (seen 2026-12-27: two builds stopped on a single 503): ask again, 6 times in about 30 s. A 401 or 404 is an answer. */
async function bring(url, headers, wait = Number(process.env.MOE_RETRY_MS) || 1000) {
  for (let i = 0; ; i++) {
    let r;
    try { r = await fetch(url, { headers }); if (r.ok) return Buffer.from(await r.arrayBuffer()); } catch (e) { r = { status: `nothing (${e.message})` }; }
    if (i === 5 || (r.status >= 400 && r.status < 500 && r.status !== 429)) throw new Error(`${path.basename(url)}: the source answered ${r.status}`);
    console.log(`${path.basename(url)}: the source answered ${r.status}, asking again`);
    await new Promise((ok) => setTimeout(ok, wait * 2 ** i));
  }
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const headers = process.env.SOURCE_TOKEN ? { authorization: `token ${process.env.SOURCE_TOKEN}` } : {};
  for (const p of rel.products) {
    const from = `${String(process.env.MOE_SOURCE || rel.source).replace(/\/*$/, '/')}${p.setup}`;
    const buf = await bring(from, headers);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    if (sha !== p.sha256 || buf.length !== p.size) throw new Error(`${p.setup}: size or SHA-256 does not match release.json`);
    fs.writeFileSync(path.join(OUT, p.setup), buf);
    fs.writeFileSync(path.join(OUT, p.feed), JSON.stringify({
      format: 'moe-update', version: 1, product: p.product,
      release: { version: p.version, published: p.published, notes: p.notes, minAE: '25.0' },
      installer: { url: p.setup, sha256: p.sha256, size: p.size }
    }, null, 2));
    console.log(`${p.name} ${p.version}${p.fresh ? ' NEW' : ' (as before)'}: ${(buf.length / 1048576).toFixed(1)} MB, SHA-256 checked`);
  }
  fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>MOE updates</title>
<style>:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:32px 20px;background:#0e0d12;color:#f2f0f7;font:16px/1.6 system-ui,"Segoe UI",sans-serif}main{width:min(560px,100%)}h1{font-size:28px;line-height:1.25;margin:0 0 4px}p{margin:0;color:#a39fb0}.n p{color:inherit}.n .w{color:#a78bfa;font-weight:600;margin-bottom:8px}.n{margin:24px 0;padding:18px 20px;border:1px solid #2b2735;border-radius:14px;background:#17151d;color:#f2f0f7}table{width:100%;border-collapse:collapse}td{padding:8px 0;border-top:1px solid #2b2735}td b{color:#a78bfa}td:last-child{text-align:right;color:#a39fb0;font-variant-numeric:tabular-nums}</style></head>
<body><main><h1>MOE ${esc(rel.version)}</h1><p>This server delivers updates to the MOE plugins inside After Effects.</p>${news()}
<table>${rel.products.map((p) => `<tr><td>${esc(p.name)}</td><td>${p.fresh ? '<b>new</b> · ' : ''}${esc(p.version)} · ${(p.size / 1048576).toFixed(1)} MB</td></tr>`).join('')}</table></main></body></html>`);
}
main().catch((e) => { console.error(`✗ ${e.message}`); process.exit(1); });
