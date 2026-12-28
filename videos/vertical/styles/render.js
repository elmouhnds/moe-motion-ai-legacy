'use strict';
/** node videos/vertical/styles/render.js <pictures folder> <out folder> [film ...] [--sheet]   (the dev server must run)
 *  --sheet: 24 stills of each film on one picture; else <film>.mp4, 60 frames a second, with the sound of sound.py */
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), { chromium } = require('playwright');
const [CAP, OUT, ...rest] = process.argv.slice(2), sheet = rest.includes('--sheet'), only = rest.filter((x) => x[0] !== '-'), FPS = 60; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--font-render-hinting=none', '--force-gpu-mem-available-mb=4096'] });
  const open = async () => {
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', (e) => console.log('ERROR', e.message));
    await p.route('**/@cap/**', (r) => r.fulfill({ path: path.join(CAP, path.basename(new URL(r.request().url()).pathname)) }));
    // the plugin draws its pictures 276 px wide; here they are worked out finer, by the same rules
    await p.route('**/quickPictures.js', async (r) => { let s = fs.readFileSync(path.join(__dirname, '../../../extension/app/ui/quickPictures.js'), 'utf8'); const x = (a, c) => { if (!s.includes(a)) throw new Error(a); s = s.replace(a, c); }; x('const W = 138, H = 90, Q = 1.5;', 'const W = 368, H = 240, Q = 4;'); x('blur(${(r * 3).toFixed(1)}px)', 'blur(${(r * d.c.getTransform().a).toFixed(1)}px)'); await r.fulfill({ contentType: 'text/javascript', body: s }); });
    await p.goto('http://localhost:5173/videos/vertical/styles/film.html'); await p.evaluate(() => window.ready); return p;
  };
  const probe = await open(), films = (await probe.evaluate(() => window.FILMS)).filter(([id]) => !only.length || only.includes(id)); fs.writeFileSync(path.join(OUT, `sound-${only.join('-')}.json`), JSON.stringify({ films, sound: await probe.evaluate(() => window.SOUND) })); await probe.close();
  const one = async ([id, len]) => {
    const p = await open(), T = sheet ? Array.from({ length: 24 }, (_, i) => (i + 0.62) * len / 24) : Array.from({ length: Math.round(len * FPS) }, (_, i) => i / FPS);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-'].concat(sheet ? ['-vf', 'scale=250:-1,tile=8x3', '-frames:v', '1', path.join(OUT, `${id}.png`)] : ['-c:v', 'libx264', '-crf', '15', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', path.join(OUT, `${id}.silent.mp4`)]), { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((r) => ff.on('close', r));
    for (const t of T) { await p.evaluate(([i, x]) => window.film(i, x), [id, t]); const j = await p.screenshot({ type: 'jpeg', quality: 96 }); if (!ff.stdin.write(j)) await new Promise((r) => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await done; await p.close(); console.log(id, T.length);
  };
  const queue = films.slice(), work = async () => { for (let f; (f = queue.shift());) await one(f); };
  await Promise.all([work()]); // one film a process: run several processes at once process.exit(0); // closing this browser can hang
})();
