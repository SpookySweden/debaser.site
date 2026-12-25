/*
 * THE MAP GATHERS GENTLY, the change itself: the last hour of the map as it was ends and the first that gathers gently begins, by the site's own engine with the switch and the number as they are pushed.
 *   node Temp/gentle/turn.cjs --film <out.mp4>    a minute, near-black: 55:00 of the hour before GENTLE.from to 7:00 of that hour, twelve times as fast      (--view rest: the resting view)
 *   node Temp/gentle/turn.cjs                     nothing jumps: how much the picture changes from one to the next at the page's own pace, over the turn and as the web comes up, beside the
 *                                                 same hours with the switch off; and that the hour before is the old map, cell for cell. (20 s)    [--plant] (a picture of another hour put in)
 */
'use strict';
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { engine, random } = require('../THE-VIEW/load.cjs');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const [w, h] = [480, 270];
/** A page open since `from` (hours, counted from the epoch), the whole universe on the screen. `was`: the switch off. */
function page(from, { was = false, view = arg('--view', 'whole') } = {}) {
  const e = engine();
  const { GENTLE, GENTLE_FROM } = e.lib('cyclical/rails.ts');
  if (was) GENTLE.on = false;
  else if (!GENTLE.on || GENTLE.from !== GENTLE_FROM) throw new Error('the switch is not on as it is pushed');
  const V = e.V.surveyEngine;
  const values = e.values({ minutes: 60 });
  const ground = e.lib('theme.ts').themeGround('signal', true);
  const env = { w, h, pointer: null, solids: [], random: random(7), ground };
  const at = (hour) => { e.clock.now = e.moment(Math.floor(hour + 1e-9), hour - Math.floor(hour + 1e-9), 60); };
  at(from);
  const state = V.init(env, values);
  const px = new Uint32Array(w * h);
  if (view === 'whole') V.action(state, 'survey', values, env);
  const to = (hour) => { at(hour); V.step(state, values, env); };
  const draw = () => { px.fill(0); V.render(state, values, px, e.palette, env); return px; };
  for (let k = 120; k > 0; k -= 1) { to(from - (k * 16.7) / 3_600_000); draw(); }
  return { to, draw, ground, first: GENTLE_FROM };
}
const FIRST = engine().lib('cyclical/rails.ts').GENTLE_FROM;

async function film(out) {
  const [FPS, SECONDS, HEAD] = [30, 60, 90];
  const [from, to] = [FIRST - 5 / 60, FIRST + 7 / 60];
  const p = page(from);
  const child = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h}`, '-r', String(FPS), '-i', '-', '-vf', `scale=${w * 3}:${h * 3}:flags=neighbor,pad=${w * 3}:${h * 3 + HEAD}:0:${HEAD}:color=0x202020,ass=${out}.ass`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', arg('--crf', '18'), '-preset', 'medium', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const stamp = (t) => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}`;
  const turn = (SECONDS * 5) / 12;
  const line = (a, b, style, text) => `Dialogue: 0,${stamp(a)},${stamp(b)},${style},,0,0,0,,${text}`;
  const words = [line(0, turn, 'Name', 'THE LAST HOUR OF THE MAP AS IT WAS'), line(turn, SECONDS, 'Name', 'THE FIRST HOUR THAT GATHERS GENTLY')];
  for (let s = 0; s < 720; s += 5) words.push(line((s * SECONDS) / 720, ((s + 5) * SECONDS) / 720, 'Time', `${Math.floor(((3300 + s) % 3600) / 60)}:${String(((3300 + s) % 3600) % 60).padStart(2, '0')}`));
  fs.writeFileSync(`${out}.ass`, `[Script Info]\nScriptType: v4.00+\nPlayResX: ${w * 3}\nPlayResY: ${h * 3 + HEAD}\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV\nStyle: Name,DejaVu Sans Mono,40,&H00FFFFFF,&H00000000,&H00000000,1,1,0,0,7,20,20,20\nStyle: Time,DejaVu Sans Mono,48,&H0000E0FF,&H00000000,&H00000000,1,1,0,0,9,20,20,16\n\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n${words.join('\n')}\n`);
  const total = FPS * SECONDS;
  for (let k = 0; k < total; k += 1) {
    for (const q of [0.5, 1]) p.to(from + ((to - from) * (k + q)) / total);
    const px = p.draw();
    const raw = Buffer.alloc(w * h * 3);
    for (let i = 0; i < px.length; i += 1) raw.writeUIntLE((px[i] || p.ground) & 0xffffff, i * 3, 3);
    if (!child.stdin.write(raw)) await new Promise((done) => child.stdin.once('drain', done));
  }
  child.stdin.end();
  const code = await new Promise((done) => child.on('close', done));
  fs.rmSync(`${out}.ass`, { force: true });
  if (code !== 0) throw new Error(`ffmpeg ${code}`);
  console.log(`${out}: ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
}

function prove() {
  const luma = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  let red = 0;
  const ok = (holds, words) => { if (!holds) red += 1; console.log(`${holds ? 'ok ' : 'RED'} ${words}`); };
  for (const [what, minute, seconds] of [['over the turn', -0.1, 12], ['as the web comes out of the soup', 4.6, 24]]) {
    const from = FIRST + minute / 60;
    const [now, was] = [false, true].map((off) => {
      const p = page(from, { was: off });
      let [last, most, before, other] = [null, 0, 0, null];
      const list = [];
      for (let k = 0; k < seconds * 60; k += 1) {
        const hour = from + (k * 1000) / 60 / 3_600_000;
        p.to(hour);
        const px = p.draw();
        if (process.argv.includes('--plant') && !off && k === 300) for (let i = 0; i < px.length; i += 7) px[i] = 0xffffffff;
        const l = Float32Array.from(px, (c) => luma(c || p.ground));
        if (last !== null) { let sum = 0; for (let i = 0; i < l.length; i += 1) sum += Math.abs(l[i] - last[i]); list.push(sum / l.length); most = Math.max(most, sum / l.length); }
        last = l;
        if (hour < FIRST) { before += 1; other = px.slice(); }
      }
      return { most, before, other, middle: list.sort((a, b) => a - b)[list.length >> 1] };
    });
    if (now.before > 0) ok(now.other.every((c, i) => c === was.other[i]), `hour ${FIRST - 1}, to its last picture, is the map as it was, cell for cell (${now.before} pictures looked at, the last compared)`);
    ok(now.most < 1.25 * was.most + 0.3, `${what}: the most a cell's light changes on average from one picture to the next is ${now.most.toFixed(2)} of 255 (${now.middle.toFixed(2)} in the middle); with the switch off ${was.most.toFixed(2)} (${was.middle.toFixed(2)})`);
  }
  process.exit(red === 0 ? 0 : 1);
}
if (process.argv.includes('--film')) film(arg('--film')).catch((error) => { console.error(error); process.exit(1); });
else prove();
