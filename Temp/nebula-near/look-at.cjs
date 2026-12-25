/*
 * ONE STOP BY ITSELF (`four.cjs scene`): the cloud as it is there, painted by the site's own `kept.ts` in any way one likes, with no ride: { K, V, v(side), eye, law, inks, lay(tiles, from, eye) }.
 */
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), { ROOT, loader } = require('../nebula-body/world.cjs');
const OUT = path.join(ROOT, 'Temp', 'shots', 'near', 'four'), [W, H] = [600, 323];
const dirOf = (g) => path.join(OUT, fs.readdirSync(OUT).filter((d) => d.startsWith(`truth-${g}-`)).sort((a, b) => fs.statSync(path.join(OUT, b)).mtimeMs - fs.statSync(path.join(OUT, a)).mtimeMs)[0]);
function stop(g, n, swaps = [], root = ROOT) {
  const s = v8.deserialize(fs.readFileSync(path.join(dirOf(g), 'scene.v8')))[n], L = loader(root, swaps), of = (f) => L.of(`starfieldplus/nebula/${f}.ts`), K = of('kept'), V = of('volume'), MK = of('makers'), sides = {};
  const v = (side = 96) => (sides[side] ??= (() => { const q = V.finish(MK.makeNebula({ ...s.making, side })); V.finish(V.lightVolume(q, s.age, (k) => s.on[k])); return q; })());
  const law = { near: true, inside: true, dark: false, cell: 1 / s.eye.focal }, ground = s.ground & 0xffffff;
  const seen = (side, at = s.eye) => ({ v: v(side), on: s.on, x: at.x, y: at.y, z: at.z });
  const lay = (tiles, from, eye = s.eye, how = {}) => { const sheet = new Int32Array(W * H); K.lay(sheet, W, H, eye, tiles, from.x, from.y, from.z, 0, 256, 0, 1, { light: 1, hides: 1, scattered: true, ground, big: 0, full: true, ...how }); return Uint32Array.from(sheet, (q) => ((q & 0xffffff) === 0 ? s.ground : (q & 0xffffff) | 0xff000000) >>> 0); };
  const truth = () => { const b = fs.readFileSync(path.join(dirOf(g), `${n}.px`)); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
  return { ...s, L, K, V, of, v, law, seen, lay, truth, done: V.finish, W, H, hides: () => JSON.parse(fs.readFileSync(path.join(dirOf(g), `${n}.json`), 'utf8')).hides };
}
module.exports = { stop, dirOf, OUT, W, H };
