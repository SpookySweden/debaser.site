/* A LEAF WOVEN TWICE: what is handed over is gone (as between two threads), and the same leaf asked for again comes the same to the last byte. node --max-old-space-size=4500 Temp/THE-SEAM/again.cjs */
'use strict';
const V = require('../THE-VIEW/load.cjs');
function again({ planted = null } = {}) {
  V.engine(planted); const T = V.lib('cyclical/web-thread.ts'), h = T.makeWebHelper(false), base = { id: 0, u: 0, n: 500, spread: 0, minute: 0 }, dice = V.random(3), few = 4000, map = Float32Array.from({ length: few * 3 }, (_, i) => (i % 3 === 2 ? NaN : dice() * (i % 3 ? 0.5 : 1))); map.set([0.5, 0.25], 0); map[2] = NaN;
  /* (Handed over as a thread does it.) */
  const ask = (m) => { const { reply, transfer } = h({ ...base, ...m }); if (reply.type === 'failed') return { failed: reply.message }; return structuredClone(reply, { transfer: [...new Set(transfer)] }); };
  const b = ask({ block: true }), under = ask({ id: 1, under: { u: 0, n: 500, spread: 0, minute: 12, until: 13, depth: 1, pin: 0, by: [0, 0], anew: true, map, first: b.at, amp: b.amp } }); if (under.failed) return under;
  const [one, two] = [0, 1].map(() => ask({ leaf: { name: 1, way: 2, at: 0 } })); return { failed: one.failed ?? two.failed, same: !one.failed && !two.failed && Buffer.compare(Buffer.from(one.told.woven.parts.buffer), Buffer.from(two.told.woven.parts.buffer)) === 0, many: one.told?.many }; }
module.exports = { again };
if (require.main === module) console.log(again());
