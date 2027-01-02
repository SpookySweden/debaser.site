/*
 * HOW QUICK THE KERNEL LOOKS: pictures in depths of one cloud, flat ones from afar, and a dark one, by turns in this tree and in another.
 *   node Temp/nebula-near/look-times.cjs <folder of the other tree> [turns=12]
 */
const { ROOT, loader } = require('../nebula-body/world.cjs'), P = require('./places.json'), path = require('node:path');
const [other, ...rest] = process.argv.slice(2), turns = Number(Object.fromEntries(rest.map((a) => a.split('='))).turns ?? 12);
globalThis.__timing = true;
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const frameAt = (e, w, h, wide = 1.6) => { const [nx, ny, nz] = unit(e.map((q) => -q)), flat = Math.hypot(nx, nz), [rx, rz] = [nz / flat, -nx / flat], [ux, uy, uz] = [ny * rz, nz * rx - nx * rz, -ny * rx], high = (wide * h) / w; return { nx, ny, nz, rx, ry: 0, rz, ux, uy, uz, plane: Math.max(0.6, Math.hypot(...e)), left: -wide / 2, low: -high / 2, wide, high, w, h }; };
const made = [['this', ROOT], ['other', path.resolve(other)]].map(([name, root]) => {
  const L = loader(root), of = (n) => L.of(`starfieldplus/nebula/${n}.ts`), [V, K, MK, Q] = [of('volume'), of('kept'), of('makers'), of('looking')], E = L.of('engine.ts'), dyes = require('../NEBULAE/png.cjs').dyes();
  const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...dyes(n).map((q) => Math.round(q * 255)))])), inks = { eye: L.of('seeing/layers.ts').eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 }, law = { near: true, inside: true, dark: true, cell: 1 / 280 };
  const make = (kind, side, age, more = {}) => { const v = Object.assign(V.finish(MK.makeNebula({ ...P.bright.making, kind, side })), more); V.finish(V.lightVolume(v, age, () => true)); return v; };
  const birth = make('birth', 96, P.bright.age), dark = make('dark', 72, 0.3, { sky: [0.45, 0.1, -0.25, 6800, 0.9] }), { x, y, z } = P.bright.eye, here = [x, y, z], out = unit([0.62, 0.2, 0.75]).map((q) => q * 1.5);
  const seen = (v, e) => ({ v, on: v.lamps.map(() => true), x: e[0], y: e[1], z: e[2], size: 1 });
  return { name, Q, sheets: { within: () => V.finish(K.paintDeep(seen(birth, here), frameAt(here, 160, 86), inks, 1, law)), before: () => V.finish(K.paintDeep(seen(birth, out), frameAt(out, 160, 86), inks, 1, law)), 'dark, within': () => V.finish(K.paintDeep(seen(dark, here), frameAt(here, 160, 86), inks, 1, law)) } };
});
const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
for (const sheet of Object.keys(made[0].sheets)) {
  const took = made.map(() => []);
  for (let t = 0; t < turns + 2; t += 1) for (const k of t % 2 === 0 ? [0, 1] : [1, 0]) { made[k].Q.LOOKS.last = ''; const from = process.hrtime.bigint(); made[k].sheets[sheet](); const ms = Number(process.hrtime.bigint() - from) / 1e6; if (made[k].Q.LOOKS.last !== 'kernel') throw new Error('not by the kernel'); if (t >= 2) took[k].push(ms); }
  console.log(`${sheet.padEnd(14)} ${made.map((m, k) => `${m.name} ${mid(took[k]).toFixed(1)} ms`).join(', ')}   ${(mid(took[0]) / mid(took[1])).toFixed(2)} of the other's time`);
}
