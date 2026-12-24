'use strict';
/** Preview only: a fake update feed (9.0.0) + fake download/launch, so Settings › Updates can be clicked through. */
const FEED = {
  format: 'moe-update', version: 1, product: 'tv.madtomato.moe.motionai',
  release: { version: '9.0.0', published: '2026-11-02T10:00:00Z', minAE: '25.0', notes: '## [9.0.0] — Preview feed\n### Added\n- Icon morphs\n- Lower thirds from shapes + text\n- Pattern backgrounds' },
  installer: { url: 'MOE-Motion-AI-Setup-9.0.0.exe', sha256: 'a'.repeat(64), size: 720000 }
};
const LOOK = Object.assign({}, FEED, { product: 'tv.madtomato.moe.look', release: Object.assign({}, FEED.release, { version: '9.0.0', notes: '• Thick Glass: a softer rim.\n• Styles keep your own colours.' }), installer: Object.assign({}, FEED.installer, { url: 'MOE-Look-Setup-9.0.0.exe' }) });
FEED.release.notes = 'التحديثات بقت بتوصلك لحد البلجن: ضغطة واحدة، ولما تقفل After Effects بيتحدّث لوحده.\nUpdates now reach you inside the plugin.\n\n• Loop works on a Mask Path, and Paste ease too.\n• One layer a tool cannot use no longer stops the others.\n• A wiggle can sit on top of your own expression.';
const http = { request: async ({ url }) => (/\/latest\.json$/.test(url) ? { status: 200, headers: {}, body: JSON.stringify(FEED) } : /MOE-Look-latest\.json$/.test(url) ? { status: 200, headers: {}, body: JSON.stringify(LOOK) } : { status: 404, headers: {}, body: '' }) };
const system = {
  extensionInfo: (root) => ({ root: 'C:\\Users\\you\\AppData\\Roaming\\Adobe\\CEP\\extensions\\tv.madtomato.moe.motionai', linked: false, install: { installer: 'nsis', version: '0.6.1' } }),
  siblings: () => [{ bundle: 'tv.madtomato.moe.look', linked: false, install: { installer: 'nsis', version: '1.24.9' } }],
  tempPath: (n) => `C:\\Temp\\MOE Motion AI\\${n}`,
  download: (url, dest, { onProgress }) => new Promise((res) => { let b = 0; const t = setInterval(() => { b += 120000; onProgress && onProgress(Math.min(b, 720000), 720000); if (b >= 720000) { clearInterval(t); res({ bytes: 720000 }); } }, 120); }),
  fileSize: () => 720000,
  sha256File: async () => 'a'.repeat(64),
  removeFile: () => {},
  launch: () => {},
  run: () => new Promise((r) => setTimeout(() => r({ code: 0 }), 1500)) // v1.24.9 /LIVE: the disk's version never changes here, so the offer ends in 'close After Effects'
};
module.exports = { http, system, FEED };
