/*
 * What a picture from inside takes, a step and its picture, beside the soup's own from the same place at 3:34 (pure node, one process, in turns).
 *   node Temp/OPENING-INSIDE/cost.cjs [--size 480x270] [--frames 60]      (run it with nothing beside it)
 */
'use strict';
const { bench } = require('./bench.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [w, h] = opt('size', '480x270').split('x').map(Number);
const frames = Number(opt('frames', '60'));
const b = bench({ w, h });
const state = b.stay();
b.go(state, b.N + 1, 0.0001);
b.makeSoup(state);
const mid = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const slow = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.95)];
const MOMENTS = [['the rush, 0:04', 0.001], ['the rush at its fullest, 0:07', 0.002], ['the colours come up, 0:12', 0.0033], ['in the colour, 0:36', 0.01], ['the colours pour, 1:48', 0.03], ['the colours, 2:52', 0.048], ['the two as one, 3:07', 0.052], ['the soup alone, 3:34', 0.05945], ['the dark, 9:00', 0.15]];
const took = new Map();
const { yaw } = state.galaxy.visit;
for (let round = -1; round < 3; round += 1) for (const [name, f] of MOMENTS) for (const turning of [false, true]) {
  const key = `${name}${turning ? ', turning' : ''}`;
  if (!took.has(key)) took.set(key, []);
  for (let k = 0; k < frames / 3; k += 1) {
    b.clock.now = b.moment(b.N + 1, f) + (k * 1000) / 60;
    if (turning) state.galaxy.visit.yaw = yaw + k * 0.02;
    const t = performance.now();
    b.E.step(state, b.values, b.env);
    b.draw(state);
    if (round >= 0 && k > 1) took.get(key).push(performance.now() - t);
  }
  state.galaxy.visit.yaw = yaw;
}
for (const [key, all] of took) console.log(`${key.padEnd(44)} ${mid(all).toFixed(1)} ms   (slow one ${slow(all).toFixed(1)})`);
