/*
 * AFAR IS THE SAME, against the code as it was: three clouds, each looked at from five places (outside and in), painted by both trees with the law at 0 and 0: every dot and every distance the same?
 *   node Temp/nebula-near/same.cjs <folder of the other tree>     (git worktree add <folder> <commit>)
 */
const { loader, ROOT } = require('../nebula-body/world.cjs'), { createHash } = require('node:crypto'), path = require('node:path');
const print = (root) => { const L = loader(root), M = L.of('starfieldplus/nebula/makers.ts'), V = L.of('starfieldplus/nebula/volume.ts'), K = L.of('starfieldplus/nebula/kept.ts'), { inksOf } = require('./cloud.cjs'), inks = inksOf(L), said = [];
  for (const [kind, seed] of [['birth', 3], ['birth', 71], ['dark', 9]]) { const v = V.finish(M.makeNebula({ kind, seed, along: seed * 0.7, long: 1.4, thick: 0.6, lamps: kind === 'birth' ? [{ x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }] : [], side: 56 })); V.finish(V.lightVolume(v, 0.4, () => true));
    for (const [x, y, z] of [[0, 1, 4], [3, 0.5, 1], [0.4, 1.2, 0.9]]) { const t = V.finish(K.paint([{ v, on: [true], x, y, z }], K.outside(x, y, z, 90), inks)), h = createHash('sha256'); for (const a of [t.under, t.over, t.near]) h.update(Buffer.from(a.buffer)); said.push(`${kind} ${seed} from ${x}/${y}/${z} ${h.digest('hex')}`); }
    for (const [x, y, z] of [[0.2, 0.1, 0.1], [-0.4, 0, 0.3]]) { const h = createHash('sha256'); for (const f of K.within(() => 10).filter((_, n) => n % 5 === 0)) { const t = V.finish(K.paint([{ v, on: [true], x, y, z }], f, inks)); for (const a of [t.under, t.over, t.near]) h.update(Buffer.from(a.buffer)); } said.push(`${kind} ${seed} inside ${x}/${y}/${z} ${h.digest('hex')}`); } }
  return said; };
const [a, b] = [print(path.resolve(process.argv[2])), print(ROOT)], other = a.filter((q, k) => q !== b[k]);
console.log(other.length === 0 ? `SAME: ${a.length} pictures, ${new Set(a.map((q) => q.split(' ').pop())).size} different ones among them` : `FAIL, other dots: ${other.map((q) => q.slice(0, 40)).join(', ')}`);
process.exit(other.length === 0 ? 0 : 1);
