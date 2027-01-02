/*
 * WHAT IT COSTS: one ride without and one with the whole body, picture by picture in turn on the same computer, by the real stopwatch. Milliseconds for a whole picture, and what `layWhole` itself took.
 *   node Temp/whole-fall/times.cjs <universe> <minute> <zoom, or 0 for the whole map> [nth hole] [pictures 240]
 */
'use strict';
process.env.WATCH ??= 'real';
const K = require('./kit.cjs'), [, , N, M, z, nth = 1, many = 240] = process.argv;
const hook = (file, text) => (file.replace(/\\/g, '/').endsWith('/one-hole-map.ts') ? text.replace('layWhole(own, MEAL, f * seconds, whole, seconds, real);', '{ const was = performance.now(); layWhole(own, MEAL, f * seconds, whole, seconds, real); (globalThis as { LAID?: number }).LAID = ((globalThis as { LAID?: number }).LAID ?? 0) + performance.now() - was; }') : text);
const sides = [false, true].map((body) => K.open(body, +N, +M - 0.2, null, hook));
const at = (p) => { if (+z === 0) return null; const { rails } = p.state.cosmos, all = [...rails.holeMass.keys()].sort((a, b) => rails.holeMass[b] - rails.holeMass[a]), k = all[+nth]; return { x: rails.holeX[k], y: rails.holeY[k], z: +z }; };
const took = [[], []], own = [];
for (let n = -40; n < +many; n += 1) for (const k of n % 2 === 0 ? [0, 1] : [1, 0]) { const p = sides[k]; globalThis.LAID = 0; const cam = at(p), t = performance.now(); p.go(+M + n / 600, cam); const ms = performance.now() - t; if (n >= 0) { took[k].push(ms); if (k === 1) own.push(globalThis.LAID); } }
const of = (v, u) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(u * v.length))].toFixed(2);
console.log(`TIMES cycle ${N} minute ${M} ${+z === 0 ? 'whole map' : `zoom ${z}, hole ${nth}`}: without ${of(took[0], 0.5)} ms (one in twenty ${of(took[0], 0.95)}), with ${of(took[1], 0.5)} (${of(took[1], 0.95)}); the bodies themselves ${of(own, 0.5)} (one in twenty ${of(own, 0.95)}, the most ${of(own, 1)})`);
