/*
 * THE STOPWATCH OF A BENCH (THINK FAST, 2026-12-26). What the engine makes ahead it makes in bites of so many ms, and spares itself where the pictures are heavy, all by its own stopwatch. In plain node the loaders give it a PRETEND one that
 * goes on by a quarter of a millisecond each time it is ASKED: right for pictures, for the same work then falls in the same picture. For TIMES it is wrong: a bite is then so many askings, not so many ms, and the brake never holds. The middle
 * picture hardly shows it; the slow ones (one in twenty, the longest, how many over 35 ms) are another page's than a visitor's.
 *
 * So: a bench that times asks for the REAL one: `engine(null, { watch: 'real' })`, or the word --watch on its command line, or WATCH=real (which its threads and the processes it starts have too).
 * And one that forgets is told so by itself: if the bench reads the time (its own text does) and the pretend watch is still on, PRETEND STOPWATCH is written beside every line that gives slow pictures or two times by a stroke (8.1 / 14.0).
 * `engine(...)` gives back `watch()`: 'real' or 'pretend', as it stands at that moment. A bench that sets the three clocks by hand is seen as what it is.
 */
'use strict';
const fs = require('node:fs');
/** Every stopwatch of the engine that can be set from outside; all others read the machine's anyway. */
const PLACES = [['cyclical/sim.ts', 'CYCLICAL_CLOCK', 'perf'], ['starfieldplus/grand.ts', 'CARE', 'now'], ['cyclical/aim-path.ts', 'AIM_CLOCK', 'now']];
const BESIDE = ' [PRETEND STOPWATCH: only the middle counts, as a difference; --watch for the real one]';
const pretended = [];
/** Whether any engine of this process still goes by the pretend one. */
const pretending = () => pretended.some(({ holder, key, by }) => holder[key] === by);
const SLOW = /one in twenty|1 ?in ?20\b|95th|95 in 100|\bp95\b|\bover \d+\b|longest|slowest|worst/i, PAIR = /\d+\.\d+ ?\/ ?\d+\.\d+/;
/** A line as it should be said while the pretend one is on. (What another program reads, JSON, stays as it is.) */
const said = (line) => (line.includes('PRETEND STOPWATCH') || /^\s*[[{]|\{"/.test(line) || !((SLOW.test(line) && /\d/.test(line)) || PAIR.test(line)) ? line : `${line.replace(/\s+$/, '')}${BESIDE}`);
let hooked = false;
function tell() {
  if (hooked) return;
  hooked = true;
  const write = process.stdout.write.bind(process.stdout);
  process.stdout.write = (chunk, ...rest) => write(typeof chunk === 'string' && pretending() ? chunk.split('\n').map(said).join('\n') : chunk, ...rest);
}
/** Whether the bench itself reads the time: the program that was started, or what asked for the loader. */
const times = (files) => files.some((file) => { try { return typeof file === 'string' && /performance\.now\(|hrtime|threadCpuUsage/.test(fs.readFileSync(file, 'utf8')); } catch { return false; } });
/** Sets it for one engine. `lib`: gives a file's module; `clock`: where the pretend one ticks; `asked`: 'real', 'pretend' or nothing; `by`: the file that asked for the loader. */
function setWatch(lib, clock, asked, by) {
  const want = asked ?? process.env.WATCH ?? (process.argv.includes('--watch') ? 'real' : 'pretend'), own = [];
  if (want === 'real' || want === '1') process.env.WATCH = 'real';
  else {
    const tick = () => (clock.tick += 0.25);
    for (const [file, name, key] of PLACES) { const holder = lib(file)[name]; holder[key] = tick; own.push({ holder, key, by: tick }); }
    pretended.push(...own);
    if (times([require.main?.filename, by])) tell();
  }
  return () => (own.some(({ holder, key, by: tick }) => holder[key] === tick) ? 'pretend' : 'real');
}
module.exports = { setWatch, pretending, PLACES };
