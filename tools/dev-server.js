'use strict';
/** Static dev server for the browser preview (dev/preview.html). Dev only. */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 5173);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jsx': 'text/plain', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp4': 'video/mp4' };

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let file = path.join(ROOT, url === '/' ? '/dev/preview.html' : url);
  // The preview page is served at '/', but the panel's relative URLs (assets/previews/…) are relative to
  // extension/index.html in CEP: look there too, or every bundled preview render was a 404 in the browser.
  if (!fs.existsSync(file) && /^\/assets\//.test(url)) file = path.join(ROOT, 'extension', url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`MOE preview: http://localhost:${PORT}/`));
