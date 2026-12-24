/*
 * THE DARK FROM ONE SIDE, stills: each moment come up to at the film's own pace (the web of dust is laid over many pictures: a jump shows it stale: 220 pictures' run-up), LEFT beside RIGHT, large words.
 *   node Temp/GREAT-HORIZON/still.cjs <left checkout> <out folder> --n 420 --view whole|rest|inside|world --at 36,39,41 [--turn 90] [--great '{"reach":0}'] [--name reach-0] [--only right]
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { side, clock, HERE, SKY, shown } = require('./side.cjs');
const arg = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [LEFT, OUT] = process.argv.slice(2);
const [N, VIEW, MINUTES] = [Number(arg('n')), arg('view', 'whole'), 10];
const at = arg('at', '36').split(',').map(Number);
const great = JSON.parse(arg('great', '{}'));
const [w, h, LEAD] = [SKY.w, SKY.tall, Number(arg('lead', 220))];
const step = 1 / 15 / (MINUTES * 60);

/** Words over a picture, by ffmpeg: `lines` of [text, x, y, size, colour]. */
function letter(from, to, lines, head) {
  const FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf';
  const files = lines.map(([text], k) => { const f = `${to}.${k}.txt`; fs.writeFileSync(f, text); return f; });
  const draw = lines.map(([, x, y, size, colour], k) => `drawtext=fontfile=${FONT}:textfile=${files[k]}:x=${x}:y=${y}:fontsize=${size}:fontcolor=${colour}`).join(',');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', from, '-vf', `pad=iw:ih+${head}:0:${head}:color=0x202020,${draw}`, to]);
  for (const f of files) fs.rmSync(f);
}
/** Two pictures of cells side by side, `by` dots a cell. */
function beside(file, list, w, h, by, png) {
  const GAP = 4;
  const row = list.length * w + (list.length - 1) * GAP;
  const all = new Uint32Array(row * h).fill(0xff5a5a5a);
  list.forEach(({ px, GROUND }, j) => { for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) all[y * row + j * (w + GAP) + x] = px[y * w + x] || GROUND; });
  png(file, all, row, h, by);
  return row * by;
}
module.exports = { letter, beside };
if (require.main !== module) return;
fs.mkdirSync(OUT, { recursive: true });
const make = (dir, g) => VIEW === 'inside' || VIEW === 'world' ? require('./inside.cjs').inside(dir, { n: N, minutes: MINUTES, from: at[0] / 60 - 2 * LEAD * step, turn: Number(arg('turn', 0)), world: VIEW === 'world', great: g }) : side(dir, { n: N, view: VIEW, from: at[0] / 60 - 2 * LEAD * step, great: g });
const sides = [...(arg('only', '') === 'right' ? [] : [make(LEFT, {})]), make(HERE, great)];
for (const m of at) {
  for (const s of sides) for (let k = LEAD; k >= 0; k -= 1) s.at(m / 60 - k * step, null, k === LEAD ? 4 : 2);
  const name = `${N}-${VIEW}${Number(arg('turn', 0)) !== 0 ? `-turned-${arg('turn')}` : ''}-${clock(m / 60).replace(':', '_')}${arg('name', '') === '' ? '' : `-${arg('name')}`}.png`;
  const file = path.join(OUT, name);
  const wide = beside(`${file}.tmp.png`, sides.map((s) => ({ px: shown(s.px), GROUND: s.GROUND })), w, h, sides.length === 1 ? 4 : 2, sides[0].png);
  const words = [[clock(m / 60), '(w-tw)/2', 14, 72, '0xFFD82C']];
  if (sides.length === 2) words.push(['LEFT: LIVE NOW', 16, 34, 40, 'white'], ['RIGHT: FROM ONE SIDE', `${wide}-tw-16`, 34, 40, 'white']);
  if (arg('words', '') !== '') words.push([arg('words'), 16, 34, 40, 'white']);
  letter(`${file}.tmp.png`, file, words, 104);
  fs.rmSync(`${file}.tmp.png`);
  console.log(name, 'lit', sides.map((s) => s.lit()).join(' '), 'differ', sides.length === 2 ? sides[0].px.reduce((k, p, i) => k + (p !== sides[1].px[i] ? 1 : 0), 0) : '-');
}
