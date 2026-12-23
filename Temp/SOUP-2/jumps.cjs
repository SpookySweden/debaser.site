/*
 * The soup however one comes to it: no picture has it come or go all at once, and it is always there after.
 *   node Temp/SOUP-2/jumps.cjs [--plant still|rise|fast|weight]     a fault put in on purpose: it must be caught
 */
'use strict';
const { start, minuteOf, luma } = require('./sky.cjs');
const run = (over) => {
  const one = start(true, over);
  return one;
};
const bright = (p) => { let sum = 0; for (const c of p) sum += luma(c); return sum / p.length / 255; };
let bad = 0;
const ok = (good, what) => { console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`); if (!good) bad += 1; };
const fresh = (at) => { const one = run(); return bright(one.frame(minuteOf(at))); };
/** `from`, held or run there, then on at the pace of ten minutes a cycle from `to`. */
function comes(name, from, to, frames = 260) {
  const one = run();
  one.frame(minuteOf(from));
  one.frame(minuteOf(from) + 1e-5);
  let [was, most] = [NaN, 0];
  for (let k = 0; k < frames; k += 1) {
    // (Held at the moment jumped to: only the soup's own coming changes it. The first is the jump itself.)
    const now = bright(one.frame(minuteOf(to)));
    if (k > 0) most = Math.max(most, Math.abs(now - was));
    was = now;
  }
  const want = fresh(to);
  ok(most < 0.06, `${name}: the most one picture changes is ${most.toFixed(3)} of full light`);
  ok(Math.abs(was - want) < 0.01, `${name}: then it is there, as on a page opened there (${was.toFixed(3)}, ${want.toFixed(3)})`);
}
comes('jumped to 3:30 from 20:00', '20:00', '3:30');
comes('jumped to 4:20 from 0:30', '0:30', '4:20');
comes('jumped to 4:46 from 9:00', '9:00', '4:46');
{
  // Time run back through it, a second of the hour a picture: no jump in light.
  const one = run();
  for (let k = 0; k < 150; k += 1) one.frame(0.045);
  let [was, most, at] = [NaN, 0, 0];
  for (let f = minuteOf('5:05'); f > minuteOf('2:50'); f -= 1 / 3600) {
    const now = bright(one.frame(f));
    if (Math.abs(now - was) > most) [most, at] = [Math.abs(now - was), f * 60];
    was = now;
  }
  ok(most < 0.06, `time run back from 5:05 to 2:50: the most one picture changes is ${most.toFixed(3)} (at ${at.toFixed(2)} min)`);
}
{
  // SANDBOX past 100 times: no soup at all (it would be a flash each turn).
  const one = run();
  const root = one.state.cosmos.root;
  root.sandbox.clock = { ...root.sandbox.clock, own: true, paused: false, pace: 0, watch: null, speed: 1000, anchorReal: one.e.moment(40, 0.07), anchorSim: one.e.moment(40, 0.07) };
  const got = bright(one.frame(0.07));
  ok(got < 0.4, `at 1,000 times the pace, 4:12 is not the soup's white (${got.toFixed(3)})`);
}
{
  // DETAIL changed in the middle of it: the same soup, no picture without.
  const one = run();
  for (let k = 0; k < 5; k += 1) one.frame(0.07);
  let [was, most] = [bright(one.frame(0.07)), 0];
  one.values.detail = 'low';
  for (let k = 0; k < 120; k += 1) { const now = bright(one.frame(0.07)); most = Math.max(most, Math.abs(now - was)); was = now; }
  ok(most < 0.06, `DETAIL from HIGH to LOW at 4:12: the most one picture changes is ${most.toFixed(3)}`);
}
{
  // Motion off: many steps and then one picture. It has the soup.
  const one = run();
  one.env.still = true;
  one.e.clock.now = one.e.moment(40, 0.07);
  for (let k = 0; k < 60; k += 1) one.e.O.omegaEngine.step(one.state, one.values, one.env);
  ok(Math.abs(bright(one.frame(0.07)) - fresh('4:12')) < 0.02, 'with motion off, the one picture at 4:12 is the soup');
}
{
  const one = run({ layer: 'weight' });
  const off = start(false, { layer: 'weight' });
  let n = 0;
  for (const t of ['3:20', '4:00', '4:30', '4:50']) { const [a, b] = [one.frame(minuteOf(t)), off.frame(minuteOf(t))]; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; }
  ok(n === 0, `WEIGHT is as it is with no soup (${n} cells differ)`);
}
process.exitCode = bad > 0 ? 1 : 0;
