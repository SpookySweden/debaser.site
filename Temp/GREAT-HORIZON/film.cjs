/*
 * THE DARK FROM ONE SIDE, filmed side by side by the site's own engine: LEFT what is live (`main`), RIGHT this branch. The minute in yellow, the corner's line under each name.
 *   node Temp/GREAT-HORIZON/film.cjs <left checkout> <out.mp4> --n 420 --view whole|rest|inside --minutes 10 --from 34 --to 56.5 --fast 1 [--turn 90, inside: how far round from the way]
 * Leaves each picture's count of lit cells beside the film (out.mp4.json).
 */
'use strict';
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { side, clock, HERE, SKY, shown } = require('./side.cjs');
const arg = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [LEFT, OUT] = process.argv.slice(2);
const [N, MINUTES, FAST, VIEW, FPS] = [Number(arg('n')), Number(arg('minutes', 10)), Number(arg('fast', 1)), arg('view', 'whole'), 15];
const [FROM, TO] = [Number(arg('from')) / 60, Number(arg('to')) / 60];
const [w, h, HEAD, GAP] = [SKY.w, SKY.tall, 150, 4];

const make = (dir) => VIEW === 'inside' ? require('./inside.cjs').inside(dir, { n: N, minutes: MINUTES, from: FROM, turn: Number(arg('turn', 0)) }) : side(dir, { n: N, minutes: MINUTES, view: VIEW, from: FROM });
const sides = [LEFT, HERE].map((dir) => {
  const s = make(dir);
  const K = s.e.lib('cyclical/cosmology.ts');
  let [was, said] = [null, null];
  return { ...s, film(f, t) {
    s.at(f, null);
    const now = f >= 1 ? { n: N + 1, f: f - 1 } : { n: N, f };
    const line = K.lineAt(was, now);
    was = now;
    if (line !== null) said = { line, at: t * 1000 };
    if (said !== null && !(typeof said.line === 'string' && K.actAt(now.f).name === said.line.split(':')[0] && t * 1000 - said.at < 12_000)) said = null;
    return said?.line ?? '';
  } };
});

const SECONDS = ((TO - FROM) * MINUTES * 60) / FAST;
const total = Math.floor(SECONDS * FPS);
const stamp = (t) => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const words = [];
const say = (style, k, text) => {
  const last = words.findLast((v) => v.style === style);
  if (last !== undefined && last.text === text) last.to = k + 1;
  else words.push({ style, text, from: k, to: k + 1 });
};

(async () => {
  const raw = `${OUT}.raw.mkv`;
  const row = 2 * w + GAP;
  const child = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${row}x${h}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264rgb', '-qp', '0', '-preset', 'ultrafast', raw], { stdio: ['pipe', 'inherit', 'inherit'] });
  const counts = [];
  for (let k = 0; k < total; k += 1) {
    const f = FROM + ((TO - FROM) * k) / total;
    const said = sides.map((s) => s.film(f, k / FPS));
    const out = Buffer.alloc(row * h * 3, 90);
    sides.forEach(({ px: all, GROUND }, j) => {
      const px = shown(all);
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) out.writeUIntLE((px[y * w + x] || GROUND) & 0xffffff, (y * row + j * (w + GAP) + x) * 3, 3);
    });
    counts.push([+(f * 60).toFixed(3), sides[0].lit(), sides[1].lit()]);
    say('Minute', k, clock(f));
    say('Left', k, `LEFT: LIVE NOW\\N{\\fs26\\b0}${said[0]}`);
    say('Right', k, `RIGHT: FROM ONE SIDE\\N{\\fs26\\b0}${said[1]}`);
    if (!child.stdin.write(out)) await new Promise((done) => child.stdin.once('drain', done));
    if (k % 500 === 0) console.log(OUT, k, 'of', total);
  }
  child.stdin.end();
  await new Promise((done) => child.on('close', done));
  const ass = `${OUT}.ass`;
  const style = (name, size, colour, align) => `Style: ${name},DejaVu Sans Mono,${size},&H00${colour},&H00000000,&H00000000,1,1,0,0,${align},16,16,10`;
  fs.writeFileSync(ass, `[Script Info]\nScriptType: v4.00+\nPlayResX: ${row * 2}\nPlayResY: ${h * 2 + HEAD}\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV\n${style('Minute', 76, '2CD8FF', 8)}\n${style('Left', 44, 'FFFFFF', 7)}\n${style('Right', 44, 'FFFFFF', 9)}\n\n[Events]\nFormat: Layer,Start,End,Style,Text\n${words.map((v) => `Dialogue: 0,${stamp(v.from / FPS)},${stamp(v.to / FPS)},${v.style},${v.text}`).join('\n')}\n`);
  // (Kept under 14 MB: two passes.)
  const rate = String(Math.min(2_500_000, Math.floor((12.8e6 * 8) / SECONDS)));
  for (const pass of ['1', '2']) {
    const code = await new Promise((done) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-vf', `scale=${row * 2}:${h * 2}:flags=neighbor,pad=${row * 2}:${h * 2 + HEAD}:0:${HEAD}:color=0x202020,ass=${ass}`, '-c:v', 'libx264', '-preset', 'medium', '-threads', '1', '-b:v', rate, '-pass', pass, '-passlogfile', `${OUT}.log`, '-pix_fmt', 'yuv420p', ...(pass === '1' ? ['-f', 'null', '/dev/null'] : ['-movflags', '+faststart', OUT])], { stdio: 'inherit' }).on('close', done));
    if (code !== 0) process.exit(1);
  }
  for (const end of ['.raw.mkv', '.ass', '.log-0.log', '.log-0.log.mbtree']) fs.rmSync(OUT + end, { force: true });
  fs.writeFileSync(`${OUT}.json`, JSON.stringify(counts));
  console.log(`${OUT}: ${SECONDS.toFixed(0)} s, ${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB; most apart after 51:00: ${Math.max(0, ...counts.filter((c) => c[0] > 51).map((c) => Math.abs(c[1] - c[2])))} cells`);
})();
