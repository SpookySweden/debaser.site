/*
 * What the soup works out for a picture, counted, not timed (a machine's milliseconds say as much of the machine).
 *   node Temp/SOUP-FAST/work.cjs [--plant net|wide|turn|eighth|loose|stops|pairs]     a saving taken out: it must be caught
 * Before these savings a cell from beside a star was read up to eight times over and its row aimed three times.
 */
'use strict';
if (!process.argv.includes('--size')) process.argv.push('--size', '480x270');
const { CW, CH, start, minuteOf } = require('../SOUP-2/sky.cjs');
let bad = 0;
const ok = (good, what) => { console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`); if (!good) bad += 1; };
const cells = CW * CH;
/** One picture's, a cell. */
const count = (run, f, look) => {
  const { WORKED } = run.e.lib('cyclical/soup-grid.ts');
  Object.assign(WORKED, { aimed: 0, read: 0, made: 0 });
  run.frame(f, look);
  return { aimed: WORKED.aimed / cells, read: WORKED.read / cells, made: WORKED.made };
};
{
  const run = require('../SOUP-2/close.cjs').close();
  for (const [at, most] of [['3:09', 0.7], ['3:34', 0.7], ['4:05', 0.9], ['4:47', 1.4]]) {
    count(run, minuteOf(at), { yaw: 0 });
    const still = count(run, minuteOf(at), { yaw: 0 });
    const turning = count(run, minuteOf(at), { yaw: 0.01 });
    ok(turning.aimed > 0 && turning.aimed < 0.03, `beside a star at ${at}, turning: where one looks is worked out for ${(turning.aimed * 100).toFixed(1)} of a hundred cells (under 3)`);
    ok(still.aimed === 0, `beside a star at ${at}, looking still: for none (${(still.aimed * 100).toFixed(1)})`);
    ok(turning.read > 0 && turning.read < most, `beside a star at ${at}: a field is read ${turning.read.toFixed(2)} times a cell (under ${most})`);
  }
}
{
  const run = start(true);
  for (let k = 0; k < 150; k += 1) run.frame(0.045);
  for (const [at, most] of [['3:09', 5.3], ['3:34', 8.4], ['4:20', 6.9], ['4:50', 5.8]]) {
    const { read } = count(run, minuteOf(at));
    ok(read > 0 && read < most, `the map at ${at}: a field is read ${read.toFixed(2)} times a cell (under ${most})`);
  }
  // The fields themselves, made again only while they change: half a second at the ten minutes' pace.
  const made = (at) => { run.frame(minuteOf(at)); let n = 0; for (let k = 1; k <= 30; k += 1) n += count(run, minuteOf(at) + k / 36000).made; return n; };
  ok(made('3:06') > 10, 'while the colours come loose the fields are made again as they go');
  ok(made('3:34') === 0, 'all of it loose: they are not made again');
  ok(made('4:12') > 10, 'while sound runs they are made as it goes');
  ok(made('4:50') === 0, 'while it clears, sound over: they are not made again');
}
process.exitCode = bad > 0 ? 1 : 0;
