/* NEBULA BODY: what laying a kept picture costs, today's way (`lay`) and where its own gas is (`layDeep`), the screen full of cloud. node Temp/nebula-body/cost.cjs   (laptop, alone) */
const os = require('node:os');
const { loader } = require('./world.cjs');
const root = require('./proto.cjs')(), L = loader(root), K = L.of('starfieldplus/nebula/kept.ts'), M = L.of('starfieldplus/nebula/makers.ts'), V = L.of('starfieldplus/nebula/volume.ts'), E = L.of('engine.ts'), LY = L.of('seeing/layers.ts');
const D = require('../NEBULAE/png.cjs').dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))]));
const now = () => Number(process.hrtime.bigint()) / 1e6, mid = (v, at = 0.5) => [...v].sort((a, b) => a - b)[Math.floor(v.length * at)];
const lamps = [{ x: 0.1, y: 0.05, z: -0.1, heat: 0.95, power: 1 }, { x: -0.2, y: 0.1, z: 0.15, heat: 0.8, power: 0.5 }];
const v = V.finish(M.makeNebula({ kind: 'birth', seed: 8, along: 0.4, long: 1, thick: 1, dusty: 1, lamps, side: 56 }));
const on = lamps.map(() => true);
V.finish(V.lightVolume(v, 0.5, (k) => on[k]));
const inks = { eye: LY.eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 };
console.log(`${os.cpus()[0].model.trim()}`);
for (const [w, h] of [[480, 270], [600, 322]]) {
  const focal = Math.max(w, h) * 0.8, cam = (x, y, z) => ({ x, y, z, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, focal });
  const views = { inside: [K.within(() => 90), 0.1, 0.05, -0.3], outside: [[K.outside(0, 0, -1.4, 320)], 0, 0, -1.4] };
  for (const [name, [frames, x, y, z]] of Object.entries(views)) {
    const tiles = K.joined(frames.map((f) => V.finish(K.paint([{ v, on, x, y, z }], f, inks, 2))));
    const sheet = new Int32Array(w * h), how = { light: 1, hides: 1, ground: inks.ground, big: 0 }, at = { lay: [], layDeep: [] }, half = { lay: [], layDeep: [] };
    for (let k = 0; k < 160; k += 1) for (const f of ['lay', 'layDeep']) { sheet.fill(0); const c = cam(x + 0.03 * Math.sin(k / 9), y, z + 0.04 * Math.cos(k / 11)), t = now(); K[f](sheet, w, h, c, tiles, x, y, z, 0, 256, 0, 1, how); if (k > 40) at[f].push(now() - t); const t2 = now(); K[f](sheet, w, h, c, tiles, x, y, z, 0, 256, 0, 2, { ...how, big: 1 }); if (k > 40) half[f].push(now() - t2); }
    let lit = 0; for (const s of sheet) lit += Number(s !== 0);
    console.log(`${w}x${h} ${name}: ${(100 * lit / sheet.length).toFixed(0)}% of the cells lit | today ${mid(at.lay).toFixed(2)} ms (slowest one in 20: ${mid(at.lay, 0.95).toFixed(2)}) | by its own gas ${mid(at.layDeep).toFixed(2)} (${mid(at.layDeep, 0.95).toFixed(2)}) | as the page does it while you move (half the rows): today ${mid(half.lay).toFixed(2)}, by its own gas ${mid(half.layDeep).toFixed(2)} (${mid(half.layDeep, 0.95).toFixed(2)})`);
  }
}
process.exit(0);
