/*
 * SAME FOR ALL, the measure: the resting map at one moment, come to seven ways, each beside the one that came a minute before (60 pictures a second).
 *   node Temp/same-for-all/measure.cjs --minutes 10 --at 32 [--out <folder>] [--plants <name,...>] [--root <commit>]     one moment, about two minutes; run several side by side
 * A long wait is drawn at 2 pictures a second until 20 s before the moment (`--whole`: every picture of it).
 */
const B = require('./bench.cjs');
const fs = require('node:fs');
const path = require('node:path');
const arg = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or);
const root = arg('--root', undefined);
const minutes = Number(arg('--minutes', 10));
const at = Number(arg('--at', 32));
const out = arg('--out', path.join(__dirname, 'out'));
const near = process.argv.includes('--whole') ? Infinity : 20;
// (The same universe in both lengths of cycle: number 2484 is the hour 414 in cycles of ten minutes.)
const t = B.moment(2484, at, minutes);
const { LEAVE = {} } = fs.existsSync(path.join(__dirname, 'leave.cjs')) ? require('./leave.cjs') : {};
const plants = (arg('--plants', '') || '').split(',').filter(Boolean).flatMap((n) => LEAVE[n]);
const WAYS = {
  'a minute before': {},
  'the same again': {},
  'other dice, slower machine': { seed: 7, tick: 0.09 },
  'ten minutes before': { before: 600 },
  'thirty minutes before': { before: 1800 },
  '30 pictures a second': { fps: 30 },
  '144 pictures a second': { fps: 144 },
  'hidden from 40 s to 10 s before': { hidden: [40, 10] },
};
const only = arg('--ways', null);
let first = null;
const rows = [];
for (const [name, how] of Object.entries(WAYS)) {
  if (only !== null && first !== null && !only.split(',').some((o) => name.startsWith(o))) continue;
  const r = B.come({ t, before: 60, minutes, ...(root === undefined ? {} : { root }), far: near, farFps: 2, plants, ...how });
  if (r.at !== t) throw new Error(`the bench's clock: ${r.at - t} ms off`);
  if (first === null) { first = r; continue; }
  const d = B.differ(first.px, r.px, r.w, r.h);
  rows.push({ minutes, at, way: name, ...d, zoom: [first, r].map((x) => +x.state.cosmos.root.cam.z.toFixed(4)) });
  console.log(`${minutes} min, ${at}:00  ${name.padEnd(34)} ${String(d.cells).padStart(6)} differ of ${d.lit} lit; middle step ${d.mean.toFixed(1)}, most ${d.most.toFixed(0)}; zoom ${rows.at(-1).zoom.join(' / ')}`);
  if (d.cells > 0) B.png(path.join(out, `${minutes}-${at}-${name.replace(/\W+/g, '-')}.png`), B.difference(first.px, r.px), r.w, r.h, 2);
}
B.png(path.join(out, `${minutes}-${at}-picture.png`), first.px, first.w, first.h, 2);
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, `${minutes}-${at}.json`), JSON.stringify(rows));
