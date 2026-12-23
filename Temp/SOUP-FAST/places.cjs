/*
 * The brief's five places, timed: main's own picture (the soup off) and the soup's, in turns, in one process. Plain node, no browser.
 *   node Temp/SOUP-FAST/places.cjs [--place 0..4] [--frames 200] [--turn 0.004]
 * 1920 by 1080 at DOT SIZE 4, DETAIL HIGH, a ten-minute cycle, sixty pictures a second. `--turn`: how far the head turns a picture (radians).
 */
'use strict';
if (!process.argv.includes('--size')) process.argv.push('--size', '480x270');
const { opt, CW, CH, N, start, minuteOf } = require('../SOUP-2/sky.cjs');
const frames = Number(opt('frames') ?? 200);
const PLACES = [['map 3:09', '3:09', 0], ['map 3:34', '3:34', 0], ['map 4:50', '4:50', 0], ['star 3:34', '3:34', 1], ['star 4:47', '4:47', 1]];
const at = (a, q) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)];
for (const [k, [name, when, inside]] of PLACES.entries()) {
  if (opt('place') !== null && !opt('place').split(',').includes(String(k))) continue;
  // (Two skies, each in an engine of its own, the soup off in one.)
  const runs = [0, 1].map((on) => {
    const run = inside ? require('../SOUP-2/close.cjs').close() : start(true);
    run.e.lib('cyclical/soup.ts').SOUP.on = on === 1;
    if (!inside) for (let n = 0; n < 150; n += 1) run.frame(0.045);
    return run;
  });
  const f0 = minuteOf(when);
  const turn = Number(opt('turn') ?? 0);
  const took = [[], []];
  // (The same second again and again, by turns.)
  for (let round = 0; round < frames / 50; round += 1) for (const on of [0, 1]) for (let n = -10; n < 50; n += 1) {
    const f = f0 + n / 60 / 600;
    const t = performance.now();
    runs[on].frame(f, turn ? { yaw: turn * (round * 50 + n) } : {});
    if (n >= 0) took[on].push(performance.now() - t);
  }
  const [a, b] = took;
  console.log(`${name.padEnd(10)} main ${at(a, 0.5).toFixed(1)} (${at(a, 0.95).toFixed(1)})   soup ${at(b, 0.5).toFixed(1)} (${at(b, 0.95).toFixed(1)})   its own part ${(at(b, 0.5) - at(a, 0.5)).toFixed(1)}`);
}
