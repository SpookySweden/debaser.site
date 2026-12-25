/*
 * HEARTH and the nebulae (`gone`, starfieldplus/nebula/live.ts): while the disc has the galaxy they go on unseen. Two pages side by side on the same way out and back in, one told `gone` for the middle of it:
 * meanwhile it lays nothing, and in its very first picture back every row is there, as on the page that never stopped.   node Temp/hearth/gone-nebulae.cjs [--plant]   (planted, it must be red)
 */
'use strict';
const path = require('node:path'), { loader } = require('../no-hitch/kit.cjs'), ROOT = path.join(__dirname, '..', '..'), [W, H] = [160, 90];
const PLANT = [['starfieldplus/nebula/live.ts', 'gives || held.bare || held.sheet', 'gives || held.sheet']];
function page() {
  const L = loader(ROOT, process.argv.includes('--plant') ? PLANT : []), Y = L('starfieldplus/nebula/live.ts'), HP = L('starfieldplus/nebula/helper.ts'), E = L('engine.ts'), LY = L('seeing/layers.ts'), line = [], sky = {};
  HP.nebulaThread.start = () => { const said = [], helper = HP.makeHelper((m) => said.push(m), () => 0), it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => line.push(() => { helper.take(structuredClone(m)); while (helper.more()) helper.goOn(); while (said.length) it.onmessage?.({ data: said.shift() }); }) }; return it; };
  Y.NEBULAE.on = true;
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(120 + ((n * 97) % 136), 60 + ((n * 57) % 196), 60 + ((n * 151) % 196))])), how = { eye: LY.eyeOf('natural', palette), inks: 'natural', ground: E.pixel(3, 7, 5), expose: 1, still: false };
  const cloud = { name: 'a', made: '8', making: { kind: 'birth', seed: 3, along: 0.5, long: 1.5, thick: 0.5, lamps: [{ x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }] }, x: 0, y: 0, z: 0, size: 150, ageAt: (f) => f, changes: true, on: [true] };
  Y.standNebulae(sky, () => ({ f: 0.4, clouds: [cloud] }));
  let now = 100;
  return { Y, draw(z, gone) { now += 1 / 60; const px = new Uint32Array(W * H); Y.drawNebulae(sky, px, W, H, { x: 0, y: 20, z, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, focal: 88 }, { ...how, now, gone }); while (line.length) line.shift()(); return px; } };
}
const [a, b] = [page(), page()]; let bad = 0; const ok = (good, said) => { if (!good) bad += 1; console.log(`${good ? 'ok  ' : 'FAIL'} ${said}`); };
const lit = (px) => px.reduce((n, c) => n + Number(c !== 0), 0), apart = (p, q) => p.reduce((n, c, i) => n + Number(c !== q[i]), 0);
for (let k = 0; k < 300; k += 1) { a.draw(-260, false); b.draw(-260, false); }
ok(lit(a.draw(-260, false)) > 500 && apart(a.draw(-260, false), (b.draw(-260, false), b.draw(-260, false))) === 0, 'before: two pages, the same picture');
// (Out, a wait, in again, and standing still when it is back: a picture there goes over a quarter of its rows only.)
let laid = 0, cells = 0; const way = [...Array.from({ length: 80 }, (_, k) => -260 - 3 * k), ...Array(30).fill(-500), ...Array.from({ length: 160 }, (_, k) => -500 + 1.2 * k), ...Array(100).fill(-308)], END = way.length - 40;
way.forEach((z, k) => { const gone = k > 20 && k < END, [p, q] = [a.draw(z, false), b.draw(z, gone)]; if (gone) { laid += lit(q); cells += b.Y.NEBULAE_SEEN.cells; } if (k === END) { const share = apart(p, q) / lit(p); ok(lit(q) > 0.97 * lit(p) && lit(q) < 1.03 * lit(p), `the first picture back: ${lit(q)} dots of it, ${lit(p)} on the page that never stopped (${(100 * share).toFixed(1)} in 100 are another)`); } if (k === way.length - 1) ok(apart(p, q) / lit(p) < 0.05, `forty pictures on: ${(100 * apart(p, q) / lit(p)).toFixed(1)} in 100 are another`); });
ok(laid === 0 && cells === 0, `while it is gone: ${laid} dots laid, ${cells} worked out`);
process.exit(bad ? 1 : 0);
