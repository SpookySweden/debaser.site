/* The cloth alone toward a galaxy, a picture at each width: node cloth.cjs <out.png> --at 1 [--suns 1.3e12] [--wides 7.8,3.9,...] */
'use strict';
const K = require('./kit.cjs'), { places } = require('../WEAVE-PAGE/ten.cjs'), T = K.L('web-throw.ts'), w = 384, h = 216;
/** Laid as the page does it: the finest patch in its ball, the one before round it; the finer set out from the coarser. */
function clothAt(g, wide, minute = 27, last = 7) {
  const depth = 1 + Math.log(2e9 / wide) / Math.log(4), fine = Math.max(5, Math.min(last, Math.ceil(depth - 0.5))), list = fine > 5 ? [fine, fine - 1] : [5], wov = K.woven(g, list, 2, minute, console.log), held = list.map((k) => K.hold(wov[k], K.wideOf(k)));
  if (held.length > 1) T.join(held[0], held[1]); const b = 0.6 * K.wideOf(fine), its = held.length > 1 ? [{ held: held[0], ball: b, gone: T.goneAt(depth, fine) }, { held: held[1], ball: -b, gone: 1 }] : [{ held: held[0] }];
  const stand = K.standAt(depth, 0), laid = K.laid(its, stand, w, h, depth, () => [0, 0, 1]); return { laid, stand, depth };
}
module.exports = { clothAt };
if (require.main === module) { const n = +K.opt('at', 1), g = { at: places()[n], suns: +K.opt('suns', 1.3e12), scale: 6e4 };
  const pics = K.opt('wides', '7.8,3.9,2.6,1.3,0.65,0.325').split(',').map((v) => { const c = clothAt(g, v * 1e6), m = Float32Array.from({ length: c.laid.far.length }, (_, i) => c.laid.lit[i * 4]).sort(); console.log(`${v}: depth ${c.depth.toFixed(2)}, ${c.laid.ms.toFixed(0)} ms, thickness ${[0.1, 0.5, 0.9, 0.99].map((q) => m[Math.floor(q * m.length)].toPrecision(2)).join(' ')}`); return K.paint(c.laid, c.stand, w, h, c.depth); });
  K.sheet(process.argv[2], [pics.slice(0, 3), pics.slice(3, 6)].filter((r) => r.length), w, h, 1); }
