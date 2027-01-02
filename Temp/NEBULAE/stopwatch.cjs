/*
 * THE STOPWATCH a loader gives the site's code. Two needs that don't go together:
 *  - films, sums and dot-for-dot proofs want the same time every run: a clock that moves a thousandth of a millisecond a glance and is moved on by `tick(ms)` from picture to picture. That is the default, unchanged.
 *  - A BENCH THAT TIMES must set `globalThis.__timing = true` BEFORE it loads anything. What the page makes ahead goes by this clock, 1.2 ms a picture (workAhead, waysAhead, the web's making): with the one that hardly
 *    moves, all of it falls into ONE picture, a slow one nobody ever gets (found 2026-12-25; it had been in the clouds' ride and in the dead suns' light). It is the clouds' sense of time too (draw-gas.ts), so the bare true
 *    time is wrong as well. So: the told time from picture to picture, the true one within a picture; and after a picture that took longer than it was told it goes on from where it got to, never standing, never back.
 *   node Temp/NEBULAE/stopwatch.cjs     proves it: the four clocks on one made-up flight
 */
'use strict';
const real = () => Number(process.hrtime.bigint()) / 1e6;
function stopwatch() {
  let t = 1000, seen = 0, at = real(), held = null;
  const now = () => (held !== null ? held : globalThis.__timing === true ? (seen = Math.max(seen, t + (real() - at))) : (t += 0.001));
  return {
    now,
    tick: (ms) => { if (globalThis.__timing === true) { t = Math.max(t + ms, seen); at = real(); } else t += ms; },
    told: () => t,
    /** What is done here but not by the page (a helper that lives in the same process) stands outside the time it feels: the clock stops for it. (Looked at in between and let run, it stood still afterwards till the page had caught up, up to 25 ms.) */
    aside: (work) => { if (globalThis.__timing !== true) return void work(); const from = real(); held = now(); work(); held = null; at += real() - from; },
  };
}
module.exports = { stopwatch };
if (require.main === module) {
  const spin = (ms) => { const e = real() + ms; while (real() < e); }, of = (timing) => () => { globalThis.__timing = timing; return stopwatch(); };
  const kinds = { 'as it was (films)': of(false), 'only the true time': () => ({ now: real, tick() {} }), 'standing after a late one': () => { let t = 1000, seen = 0, at = real(); return { now: () => (seen = Math.max(seen, t + (real() - at))), tick: (ms) => { t += ms; at = real(); } }; }, '__timing': of(true) }, got = {};
  for (const [name, make] of Object.entries(kinds)) {
    const c = make(), felt = [], bites = []; let last = null, back = 0;
    for (let k = 0; k < 60; k += 1) { c.tick(1000 / 30); const n = c.now(); if (last !== null) { felt.push(n - last); if (n < last) back += 1; } last = n; spin(k % 10 === 5 ? 60 : 5); const until = c.now() + 1.2, from = real(); while (c.now() < until && real() - from < 200) spin(0.02); bites.push(real() - from); }
    const s = (l) => [...l].sort((a, b) => a - b); got[name] = [s(felt)[30], s(bites)[30], s(bites)[59], back];
    console.log(`${name.padEnd(26)} the clouds feel ${s(felt)[30].toFixed(1)} ms a picture (told 33.3); a bite of 1.2 ms takes ${s(bites)[30].toFixed(1)} in the middle, ${s(bites)[59].toFixed(1)} at the most; back ${back} times`);
  }
  globalThis.__timing = false; const c = stopwatch(); let t = 1000, same = true; for (let k = 0; k < 1000; k += 1) { if (k % 7 === 0) { c.tick(16); t += 16; } if (c.now() !== (t += 0.001)) same = false; }
  const [felt, , most, back] = got.__timing, good = same && Math.abs(felt - 33.3) < 0.5 && most < 5 && back === 0 && got['as it was (films)'][2] > 20;
  console.log(`${same ? 'ok ' : 'NO '} left off, it is the old one to the last digit\n${good ? 'ok  the timing one feels the told time and ends its bites' : 'NO  the timing one is off'}`); process.exit(good ? 0 : 1);
}
