/*
 * THE DRAWING IN, filmed for Luke: the site's own page in a real browser (a mock server, the page's own thread; `omega.cjs` is LOOK AT IT's, branch
 * claude/look-at-it, as it was). The clock is put to each picture's own moment, and the picture taken once the sky has drawn it.
 *   node Temp/drawing-in-fates/page-film.cjs whole|rest --cycle 460 --out film.mp4 [--stills folder --at 40,42.5] [--from 34 --to 60 --seconds 60 --fps 15]
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { open, sleep } = require('./omega.cjs');
const arg = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [VIEW, N, OUT] = [process.argv[2], Number(arg('cycle')), arg('out')];
const [FROM, TO, SECONDS, FPS] = [Number(arg('from', 34)), Number(arg('to', 60)), Number(arg('seconds', 60)), Number(arg('fps', 15))];
const EPOCH = Date.UTC(2026, 11, 5);
const HOUR = 3_600_000;

(async () => {
  const sky = await open({ at: FROM / 60, minutes: 60, cell: 4 });
  // The page's clock and the thread's, both held at one moment; then two pictures more, so the one taken is of it.
  const put = async (minute) => {
    const at = EPOCH + (N + minute / 60) * HOUR;
    const hold = (t) => { globalThis.__held = t; };
    await Promise.all([sky.page.evaluate(hold, at), sky.ask(hold, at)]);
    const was = await sky.page.evaluate(() => window.__drawn);
    await sky.page.waitForFunction((n) => window.__drawn >= n + 2, was, { polling: 15, timeout: 20_000 });
  };
  await put(FROM - 0.05);
  await sleep(1500);
  if (VIEW === 'whole') await sky.act('survey');
  // (What opens and settles does so before the film: the chart, the words, the goo.)
  for (let k = 0; k < 60; k += 1) await put(FROM - 0.05 + k * 0.0008);
  await sleep(1500);
  const said = await sky.words();
  console.log(VIEW, N, JSON.stringify(said).slice(0, 300), JSON.stringify(await sky.see()).slice(0, 120));
  const stills = arg('at', '').split(',').filter(Boolean).map(Number);
  if (stills.length > 0) fs.mkdirSync(arg('stills'), { recursive: true });
  const folder = `${OUT}.frames`;
  fs.rmSync(folder, { recursive: true, force: true });
  fs.mkdirSync(folder, { recursive: true });
  const total = SECONDS * FPS;
  for (let k = 0; k < total; k += 1) {
    const minute = FROM + ((TO - FROM) * k) / (total - 1);
    await put(Math.min(minute, TO - 1e-3));
    await sky.page.screenshot({ path: path.join(folder, `${String(k).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 95 });
    for (const m of stills) if (minute >= m && minute - (TO - FROM) / (total - 1) < m) await sky.page.screenshot({ path: path.join(arg('stills'), `${VIEW}-${String(m).replace('.', '-')}.png`) });
    if (k % 150 === 0) console.log(`${VIEW}: ${k} of ${total}, ${(await sky.words()).clock}`);
  }
  if (sky.errors.length > 0) console.log('ERRORS', sky.errors.slice(0, 3));
  await sky.close();
  const rate = String(Math.floor((13.2e6 * 8) / SECONDS));
  for (const pass of ['1', '2']) {
    const to = pass === '1' ? ['-f', 'null', '/dev/null'] : ['-movflags', '+faststart', OUT];
    const { status } = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-r', String(FPS), '-i', path.join(folder, '%05d.jpg'), '-c:v', 'libx264', '-preset', 'medium', '-b:v', rate, '-maxrate', '4M', '-bufsize', '8M', '-pass', pass, '-passlogfile', `${folder}/log`, '-pix_fmt', 'yuv420p', ...to], { stdio: 'inherit' });
    if (status !== 0) process.exit(1);
  }
  fs.rmSync(folder, { recursive: true, force: true });
  console.log(`${OUT}: ${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
