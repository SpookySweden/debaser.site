/* AUTO EVERYWHERE: rolls in at many spots of the web, DETAIL AUTO stepping, looking for a throw or a frame over a second. node Temp/AUTO-EVERYWHERE/hunt.cjs <dot 4|5> <seed> [seconds 80] [tree] */
const [cell, seed, secs = '80', tree] = process.argv.slice(2).map((v, n) => (n < 3 ? Number(v) : v));
const { loader } = require('../SPLIT-OMEGA/same-sky.cjs'); const L = loader(tree ?? `${__dirname}/../..`);
const C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), E = L.of('engine.ts');
let s = seed; const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const w = Math.ceil(3840 / cell), h = Math.ceil(2160 / cell); const env = { w, h, pointer: null, solids: [], random: rnd, ground: 0 }; const v = { ...L.of('cyclical/def.ts').CYCLICAL_DEF.defaults, cell };
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, 90)])); const px = new Uint32Array(w * h);
let at = C.CYCLE_EPOCH + 425.33 * 3_600_000; S.CYCLICAL_CLOCK.now = () => at; let perf = 1000; S.CYCLICAL_CLOCK.perf = () => perf;
const st = O.omegaEngine.init(env, v); const end = Date.now() + secs * 1000; let frames = 0, dives = 0, worst = 0, last = '';
try { while (Date.now() < end) {
  O.omegaEngine.action(st, 'wide', v, env); env.pointer = { x: w * (0.2 + 0.6 * rnd()), y: h * (0.2 + 0.6 * rnd()), down: false };
  for (let n = 0; n < 40; n += 1) { O.omegaEngine.action(st, 'wheel-in', v, env); for (let k = 0; k < 4; k += 1) { const t = Date.now(); const was = st.rung; last = `${was} detail ${S.AUTO.level}`; for (let q = 0; q < 3; q += 1) O.omegaEngine.step(st, v, env); perf += rnd() < 0.7 ? 30 : 4; O.omegaEngine.render(st, v, px, palette, env); perf += 20; at += 90; frames += 1; O.omegaEngine.meters(st, v, env); O.omegaEngine.marks?.(st, v, env); worst = Math.max(worst, Date.now() - t); if (was !== 'galaxy' && st.rung === 'galaxy') dives += 1; } }
  for (let n = 0; n < 6 && st.rung !== 'cosmos'; n += 1) { O.omegaEngine.action(st, 'wide', v, env); for (let k = 0; k < 40; k += 1) O.omegaEngine.step(st, v, env); }
} console.log(`dot ${cell}, seed ${seed}: ${frames} frames, ${dives} galaxies gone in to, worst ${worst} ms, nothing thrown`); } catch (e) { console.log(`dot ${cell}, seed ${seed}: THROWN after ${frames} frames (${last}):`, e.stack.slice(0, 700)); }
