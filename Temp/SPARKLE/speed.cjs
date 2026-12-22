/**
 * What THE SPARKLE costs a picture: the same galaxy at its busiest, with it and without it, in turns in one run, at full screen (480 x 270 cells). Says the
 * time inside the sparkle itself (the sure figure) and the whole picture's middle time both ways. Never on SERVER.
 */
const os = require('node:os');
if (os.hostname().toUpperCase() === 'SERVER') { console.log('speed is never measured on SERVER'); process.exit(2); }
const { load } = require('./kit.cjs');
const { galaxy, enter } = require('./sky.cjs');
const K = load();
const Sp = K.at('cyclical/sparkle');
const Dr = K.at('starfieldplus/draw-sparkle');
const { dot } = galaxy(K);
const med = (v, at = 0.5) => [...v].sort((a, b) => a - b)[Math.floor(v.length * at)];
let inside = 0;
const draw = Dr.drawSparkle;
Dr.drawSparkle = (f) => { const t = performance.now(); draw(f); inside += performance.now() - t; };
console.log(`${os.hostname()}, ${os.cpus()[0].model.trim()}, node ${process.version}`);
for (const [name, view, zoom, pitch] of [['the whole galaxy', 'whole', 0.72, -0.95], ['half of it', 'whole', 0.55, -0.95], ['among its suns', 'within', 0.2, -0.5]]) {
  const v = enter(K, { dot, at: 20.5, w: 480, h: 270, view, zoom, pitch, fps: 60 });
  const [on, off, own] = [[], [], []];
  let points = 0;
  for (let k = 0; k < 1500; k += 1) {
    inside = 0;
    // (By a deal and not in turns: the sky has work of its own every other picture, which would be counted for one of them.)
    const hide = (Math.imul(k + 1, 0x9e3779b1) >>> 31) === 1;
    Sp.SPARKLE.on = !hide;
    const t = performance.now();
    v.frame();
    const took = performance.now() - t;
    if (k < 100) continue;
    if (hide) off.push(took);
    else { on.push(took); own.push(inside); points = Math.max(points, Dr.sparkleSeen.points); }
  }
  console.log(`${name} (${v.g.outer.p.toFixed(2)} of the way out): the sparkle itself ${med(own).toFixed(3)} ms a picture (slow 1 in 20: ${med(own, 0.95).toFixed(3)}), up to ${points} points; the whole picture ${med(off).toFixed(2)} without, ${med(on).toFixed(2)} with`);
}
// Making it, once a galaxy (spread over steps, so no picture waits).
Sp.SPARKLE.on = true;
const { g, state } = enter(K, { dot, at: 20.5, w: 60, h: 40, zoom: 0.5 });
const { making } = K.at('cyclical/sparkle-hookup');
const { fateOf } = K.at('cyclical/fate');
const [made, longest] = [[], []];
for (let n = 0; n < 7; n += 1) {
  const run = making(g, state.seed, 2520, fateOf(state.phase.life.fate));
  let [all, most] = [0, 0];
  for (let done = false; !done; ) { const t = performance.now(); done = run['next']().done; const took = performance.now() - t; all += took; most = Math.max(most, took); }
  made.push(all);
  longest.push(most);
}
console.log(`making it, once a galaxy: ${med(made).toFixed(1)} ms in all, in small pieces, the longest ${med(longest).toFixed(2)} ms`);
