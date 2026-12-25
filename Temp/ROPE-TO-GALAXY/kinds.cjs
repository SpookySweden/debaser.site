/* STEP 2: a young one, an old one, one in a hollow, a dwarf; at 7.8, 2.6 million and 650,000 (a dwarf 325,000). One process a kind: node kinds.cjs one <kind> <out.cells>; then: node kinds.cjs sheet <out.png> <folder> */
'use strict';
const fs = require('node:fs'), { K, picture, unit } = require('./view.cjs'), { places } = require('../WEAVE-PAGE/ten.cjs'), P = places();
const KINDS = {
  young: { at: P[1], minute: 15, suns: 6e11, disc: 3.6e4, old: 0.05, kind: 'spiral', age: 'young', seed: 5974, up: unit([0.35, 0.62, -0.7]) },
  old: { at: P[3], minute: 34, suns: 4e12, disc: 7e4, old: 0.95, kind: 'spiral', age: 'old', seed: 811, up: unit([-0.5, 0.3, -0.81]) },
  hollow: { at: P[5], minute: 27, suns: 1.3e12, disc: 5e4, old: 0.4, kind: 'spiral', age: 'grown', seed: 77, up: unit([0.1, -0.8, -0.6]) },
  dwarf: { at: P[2], minute: 27, suns: 5e10, disc: 1e4, old: 0.3, kind: 'dwarf', age: 'grown', seed: 4242, up: unit([0.5, 0.2, -0.84]) },
};
module.exports = { KINDS };
const galaxy = ({ at, suns, ...rest }) => ({ ...rest, suns, web: { at, suns, scale: 6e4 * Math.cbrt(suns / 1.3e12) } });
if (process.argv[2] === 'one') { const k = KINDS[process.argv[3]], out = [7.8, 2.6, 0.65].map((v) => { const p = picture(galaxy(k), v * 1e6, { minute: k.minute }); console.log(`${process.argv[3]}: ${p.says}`); return p.px; }); fs.writeFileSync(process.argv[4], Buffer.concat(out.map((p) => Buffer.from(p.buffer)))); }
if (process.argv[2] === 'sheet') K.sheet(process.argv[3], Object.keys(KINDS).map((k) => { const b = fs.readFileSync(`${process.argv[4]}/${k}.cells`), a = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); return [0, 1, 2].map((i) => a.subarray(i * 82944, (i + 1) * 82944)); }), 384, 216, 1);
