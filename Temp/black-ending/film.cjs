/*
 * THE BLACK ENDING, filmed for Luke by the site's own engine (no browser): 49:00 to the end of the opening, the branch as it was on the left, this one on the right,
 * the minute in yellow. The cells are the page's own at GRID 4 on a 1920 by 1080 screen, drawn two dots wide.
 *   node Temp/black-ending/film.cjs <a checkout of the branch before> <out.mp4> --n 420 --minutes 10 --fast 1 --view whole|rest [--to 60, the last minute counted from 0:00] [--stills folder] [--at 56,56.75] [--name NOW]
 * Says how long the right side is black, and leaves each picture's count of lit cells beside the film (out.mp4.json).
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const arg = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [WAS, OUT] = process.argv.slice(2);
const [N, MINUTES, FAST, VIEW, FPS] = [Number(arg('n')), Number(arg('minutes')), Number(arg('fast', 1)), arg('view', 'whole'), 15];
const [w, h, HEAD, GAP] = [478, 270, 100, 4];
const [FROM, TO] = [49 / 60, Number(arg('to', 64.8)) / 60];

const sides = [path.resolve(WAS), path.join(__dirname, '..', '..')].map((dir) => {
  const { engine, random, png } = require(path.join(dir, 'Temp/THE-VIEW/load.cjs'));
  const e = engine();
  Object.assign(e.lib('cyclical/drawing-in.ts').DRAWN, { on: true, from: 0 });
  const GROUND = e.lib('theme.ts').themeGround('signal', true);
  const V = e.V.surveyEngine;
  const values = e.values({ minutes: MINUTES });
  const env = { w, h, pointer: null, solids: [{ x0: 0, x1: w, y0: 0, y1: 9 }, { x0: 0, x1: w, y0: h - 11, y1: h }], random: random(7), ground: GROUND };
  e.clock.now = e.moment(N, FROM, MINUTES) - 4000;
  const state = V.init(env, values);
  const px = new Uint32Array(w * h);
  const steps = (k, ms) => { for (let j = 0; j < k; j += 1) { e.clock.now += ms; V.step(state, values, env); } };
  if (VIEW === 'whole') { V.action(state, 'survey', values, env); steps(120, 1000 / 60); }
  const K = e.lib('cyclical/cosmology.ts');
  let [was, said] = [null, null];
  return {
    GROUND, png, px,
    at(f, t) {
      const to = e.moment(N, f, MINUTES);
      steps(2, (to - e.clock.now) / 2);
      px.fill(0);
      V.render(state, values, px, e.palette, env);
      const now = f >= 1 ? { n: N + 1, f: f - 1 } : { n: N, f };
      const line = K.lineAt(was, now);
      was = now;
      if (line !== null) said = { line, at: t * 1000 };
      if (said !== null && !(typeof said.line === 'string' && K.actAt(now.f).name === said.line.split(':')[0] && t * 1000 - said.at < 12_000)) said = null;
      return { said: said?.line ?? '', lit: px.reduce((k, p) => k + (p !== 0 && p !== GROUND ? 1 : 0), 0) };
    },
  };
});

const SECONDS = ((TO - FROM) * MINUTES * 60) / FAST;
const total = Math.floor(SECONDS * FPS);
const clock = (f) => { const s = Math.floor(((f % 1) * 3600) + 1e-6); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const stamp = (t) => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const words = [];
const say = (style, k, text) => {
  const last = words.findLast((v) => v.style === style);
  if (last !== undefined && last.text === text) last.to = k + 1;
  else words.push({ style, text, from: k, to: k + 1 });
};

(async () => {
  const raw = `${OUT}.raw.mkv`;
  const child = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${2 * w + GAP}x${h}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264rgb', '-qp', '0', '-preset', 'ultrafast', raw], { stdio: ['pipe', 'inherit', 'inherit'] });
  const row = 2 * w + GAP;
  const counts = [];
  const stills = arg('stills', '') === '' ? [] : arg('at', '49.5,50.85,53,58.2,58.4,58.6,58.7,59.3').split(',').map(Number);
  for (let k = 0; k < total; k += 1) {
    const f = FROM + ((TO - FROM) * k) / total;
    const said = sides.map((side) => side.at(f, k / FPS));
    const out = Buffer.alloc(row * h * 3, 90);
    sides.forEach(({ px, GROUND }, j) => {
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
        const p = px[y * w + x] || GROUND;
        out.writeUIntLE(p & 0xffffff, (y * row + j * (w + GAP) + x) * 3, 3);
      }
    });
    for (const m of stills) if (f * 60 >= m && (f - (TO - FROM) / total) * 60 < m) sides.forEach(({ px, GROUND, png }, j) => png(path.join(arg('stills'), `${N}-${VIEW}-${String(m).replace('.', '_')}-${j === 0 ? 'before' : 'now'}.png`), px, w, h, 3, GROUND));
    counts.push([+(f * 60).toFixed(3), said[0].lit, said[1].lit]);
    say('Minute', k, clock(f));
    say('Left', k, `BEFORE\\N{\\fs22\\b0}${said[0].said}`);
    say('Right', k, `${arg('name', 'NOW')}\\N{\\fs22\\b0}${said[1].said}`);
    if (!child.stdin.write(out)) await new Promise((done) => child.stdin.once('drain', done));
    if (k % 600 === 0) console.log(OUT, k, 'of', total);
  }
  child.stdin.end();
  await new Promise((done) => child.on('close', done));
  const ass = `${OUT}.ass`;
  const style = (name, size, colour, align) => `Style: ${name},DejaVu Sans Mono,${size},&H00${colour},&H00000000,&H00000000,1,1,0,0,${align},16,16,10`;
  fs.writeFileSync(ass, `[Script Info]\nScriptType: v4.00+\nPlayResX: ${row * 2}\nPlayResY: ${h * 2 + HEAD}\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV\n${style('Minute', 64, '2CD8FF', 8)}\n${style('Left', 34, 'E0E0E0', 7)}\n${style('Right', 34, 'E0E0E0', 9)}\n\n[Events]\nFormat: Layer,Start,End,Style,Text\n${words.map((v) => `Dialogue: 0,${stamp(v.from / FPS)},${stamp(v.to / FPS)},${v.style},${v.text}`).join('\n')}\n`);
  // (Kept under 13 MB: two passes.)
  const rate = String(Math.min(1_500_000, Math.floor((12.6e6 * 8) / SECONDS)));
  for (const pass of ['1', '2']) {
    const code = await new Promise((done) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-vf', `scale=${row * 2}:${h * 2}:flags=neighbor,pad=${row * 2}:${h * 2 + HEAD}:0:${HEAD}:color=0x202020,ass=${ass}`, '-c:v', 'libx264', '-preset', 'medium', '-threads', '1', '-b:v', rate, '-pass', pass, '-passlogfile', `${OUT}.log`, '-pix_fmt', 'yuv420p', ...(pass === '1' ? ['-f', 'null', '/dev/null'] : ['-movflags', '+faststart', OUT])], { stdio: 'inherit' }).on('close', done));
    if (code !== 0) process.exit(1);
  }
  for (const end of ['.raw.mkv', '.ass', '.log-0.log', '.log-0.log.mbtree']) fs.rmSync(OUT + end, { force: true });
  fs.writeFileSync(`${OUT}.json`, JSON.stringify(counts));
  const black = counts.filter((c) => c[2] === 0);
  console.log(`${OUT}: ${SECONDS.toFixed(0)} s, ${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB; black ${(black.length / FPS).toFixed(1)} s of film = ${((black.length / FPS) * FAST).toFixed(0)} s at CYCLE ${MINUTES}, from ${clock(black[0]?.[0] / 60)} to ${clock(black.at(-1)?.[0] / 60)}`);
})();
