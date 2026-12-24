'use strict';
/**
 * Puts together what the licence address needs to run, in dist/licence-server (docs/features/LICENCE.md). It deploys nothing and
 * holds no secret: the token and the private key are settings of the server. `public` is all the web can read.
 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'dist', 'licence-server');
const COPY = ['server/licence/handler.js', 'server/licence/polar.js', 'server/licence/api/licence.js', 'extension/core/licence.js'];
function stage(out = OUT) {
  fs.rmSync(out, { recursive: true, force: true });
  const put = (f, text) => { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.writeFileSync(path.join(out, f), text); };
  for (const f of COPY) put(f, fs.readFileSync(path.join(ROOT, f), 'utf8'));
  put('api/licence.js', "module.exports = require('../server/licence/api/licence');\n");
  put('vercel.json', fs.readFileSync(path.join(ROOT, 'server/licence/vercel.json'), 'utf8'));
  put('public/index.html', '<!doctype html><title>MOE</title>\n');
  return out;
}
module.exports = { stage, COPY };
if (require.main === module) console.log(`${path.relative(ROOT, stage())} is ready. Nothing was deployed.`);
