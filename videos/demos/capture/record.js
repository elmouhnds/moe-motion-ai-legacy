/** node capture/record.js <id> [id …] — runs capture/rec/<id>.js (needs `node tools/dev-server.js`). */
const { chromium } = require('playwright');
const path = require('path');
const R = require('./recorder');
(async () => {
  const ids = process.argv.slice(2);
  const b = await chromium.launch();
  for (const id of ids) {
    const spec = require(path.join(__dirname, 'rec', id + '.js'));
    await spec(b, R, id);
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
