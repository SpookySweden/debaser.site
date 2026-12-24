/*
 * THE MAP GATHERS GENTLY, filmed by the site's own engine (no browser): today on the left, gathering gently on the right, near-black, the minute in yellow.
 *   node Temp/gentle-map/film.cjs <out.mp4> --n 460 --minutes 10 --fast 4 --from 0 --to 60 --view whole|rest [--fps 12] [--crf 16] [--parts 8,20,34]
 */
'use strict';
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { side, w, h } = require('./sides.cjs');
const arg = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const OUT = process.argv[2];
const [N, MINUTES, FAST, VIEW, FPS] = [Number(arg('n', 460)), Number(arg('minutes', 60)), Number(arg('fast', 1)), arg('view', 'whole'), Number(arg('fps', 12))];
const [FROM, TO] = [Number(arg('from', 0)) / 60, Number(arg('to', 60)) / 60];
const [HEAD, GAP] = [100, 4];
const SECONDS = ((TO - FROM) * MINUTES * 60) / FAST;
const total = Math.round(SECONDS * FPS);
const row = 2 * w + GAP;
const stamp = (t) => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const minute = (f) => { const s = Math.floor(f * 3600 + 1e-6); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const run = (...args) => new Promise((done, fail) => spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' }).on('close', (c) => (c === 0 ? done() : fail(new Error(`ffmpeg ${c}`)))));

(async () => {
  const sides = [0, 1].map((share) => side({ n: N, share, minutes: MINUTES, view: VIEW, from: Math.max(0, FROM) }));
  if (FROM > 0) for (const s of sides) s.at(FROM, 60);
  const raw = `${OUT}.raw.mkv`;
  const child = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${row}x${h}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264rgb', '-qp', '0', '-preset', 'ultrafast', '-threads', '1', raw], { stdio: ['pipe', 'inherit', 'inherit'] });
  const words = [];
  for (let k = 0; k < total; k += 1) {
    const f = FROM + ((TO - FROM) * k) / total;
    const out = Buffer.alloc(row * h * 3, 90);
    sides.forEach((s, j) => {
      const px = s.at(f);
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) out.writeUIntLE((px[y * w + x] || s.GROUND) & 0xffffff, (y * row + j * (w + GAP) + x) * 3, 3);
    });
    const text = minute(f);
    if (words.length > 0 && words.at(-1).text === text) words.at(-1).to = k + 1;
    else words.push({ text, from: k, to: k + 1 });
    if (!child.stdin.write(out)) await new Promise((done) => child.stdin.once('drain', done));
  }
  child.stdin.end();
  await new Promise((done) => child.on('close', done));
  const ass = `${OUT}.ass`;
  const style = (name, size, colour, align) => `Style: ${name},DejaVu Sans Mono,${size},&H00${colour},&H00000000,&H00000000,1,1,0,0,${align},16,16,14`;
  const all = `0:00:00.00,${stamp(SECONDS)}`;
  fs.writeFileSync(ass, `[Script Info]\nScriptType: v4.00+\nPlayResX: ${row * 2}\nPlayResY: ${h * 2 + HEAD}\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV\n${style('Minute', 72, '2CD8FF', 8)}\n${style('Left', 64, 'E0E0E0', 7)}\n${style('Right', 64, 'E0E0E0', 9)}\n\n[Events]\nFormat: Layer,Start,End,Style,Text\nDialogue: 0,${all},Left,TODAY\nDialogue: 0,${all},Right,NEW\n${words.map((v) => `Dialogue: 0,${stamp(v.from / FPS)},${stamp(v.to / FPS)},Minute,${v.text}`).join('\n')}\n`);
  // (--parts 8,20,34: cut at these minutes, each a file of its own: a whole hour of twinkling dots is 74 MB at this quality.)
  const cuts = [FROM * 60, ...arg('parts', '').split(',').filter(Boolean).map(Number), TO * 60];
  const files = cuts.length === 2 ? [OUT] : cuts.slice(1).map((to, k) => OUT.replace('.mp4', `-${k + 1}-from-${cuts[k]}-to-${to}.mp4`));
  const at = (m) => String((((m / 60 - FROM) * MINUTES * 60) / FAST).toFixed(3));
  await Promise.all(files.map((file, k) => run('-i', raw, '-vf', `scale=${row * 2}:${h * 2}:flags=neighbor,pad=${row * 2}:${h * 2 + HEAD}:0:${HEAD}:color=0x202020,ass=${ass}`, '-ss', at(cuts[k]), '-to', at(cuts[k + 1]), '-c:v', 'libx264', '-preset', 'slow', '-crf', arg('crf', '16'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file)));
  for (const end of ['.raw.mkv', '.ass']) fs.rmSync(OUT + end, { force: true });
  for (const file of files) console.log(`${file}: ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
})();
