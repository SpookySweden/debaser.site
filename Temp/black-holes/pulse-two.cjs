/*
 * THE SHARED PULSE, TWO WAYS, on the whole map at its height: toward one cream (its first day) above, each dot up its own fire below; and how bright and colourful the rings are in each.
 *   node Temp/black-holes/pulse-two.cjs <out.png> [universe 3950] [minute after which the next pulse is taken 32]
 */
'use strict';
const L = require('../THE-VIEW/load.cjs');
const { page, png, w, h } = require('./kit.cjs');
const [out, N, AT] = [process.argv[2], Number(process.argv[3] ?? 3950), Number(process.argv[4] ?? 32)];
const CREAM = (file, text) => (file.replace(/\\/g, '/').endsWith('cyclical/one-hole-map.ts') ? text.replace('const to = hotter(ink, much, ground);', 'const to = mix(ink, 0xffdaf6ff, much);').replace('lighter(was, OUTWARD.much * strength * near)', 'mix(was, 0xffffffff, OUTWARD.much * strength * near)') : text);
const draw = (planted, when) => {
  const p = page(true, N, AT, planted), { S, C } = p.own, from = p.own.moment(N, AT / 60, 10) - C.CYCLE_EPOCH;
  let begins = 0;
  for (let slot = Math.floor(from / S.REALM.slot); begins < from + 15_000; slot += 1) begins = S.realmStart(slot);
  const minute = (ms) => ((begins + ms) / 600_000 - N) * 60;
  let px = null;
  for (const ms of [when - 50, when - 33, when - 17, when]) px = p.go(minute(ms), { x: 0.5, y: 0.25, z: 1 / 3 });
  return Uint32Array.from(px, (v) => v || p.ground);
};
const shots = [draw(null, -200), draw(CREAM, 167), draw(null, 167)];
const both = new Uint32Array(w * (h * 3 + 12)).fill(0xffffffff);
shots.forEach((px, k) => both.set(px, k * w * (h + 6)));
png(out, both, w, h * 3 + 12, 2);
void L;
