/* THE SHAPE'S CENTRE MUST NOT HANG ON HOW FINELY ONE READS: chosen from the box's long waves alone, once gathered on 128 squares each way (as the helper does) and once on 256; and, to hold against it, from the finest cloth.
   node --max-old-space-size=5000 Temp/ONE-MORE-ROLL/centres.cjs [--cycles 456,457] [--finest: that as well] [--json] */
'use strict';
const view = require('../THE-VIEW/load.cjs'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
/** `planted`: as `check-omega-out.cjs` has it. Hands { n, near, fine, finest }: a centre each. */
function centresOf(n, finest = false, planted = null) {
  const e = view.engine(planted), lib = (f) => e.lib(`cyclical/${f}`), W = lib('web-ripples.ts'), C = lib('web-cloth.ts'), M = lib('web-moment.ts'), half = M.makeHalf({ u: 0, n, spread: 0 }), near = half.centre;
  // The same waves on twice as many squares: each square between is what lies about it, by a curve through the four nearest each way (they are long against a square).
  const m = 128, up = (a, dims, way) => { const d = [...dims]; d[way] *= 2; const out = new Float32Array(d[0] * d[1] * d[2]), s = [1, dims[0], dims[0] * dims[1]], t = [1, d[0], d[0] * d[1]], [p, q] = [0, 1, 2].filter((k) => k !== way); for (let j = 0; j < dims[q]; j += 1) for (let i = 0; i < dims[p]; i += 1) { const o = i * s[p] + j * s[q], g = i * t[p] + j * t[q], L = dims[way], at = (k) => a[o + (((k % L) + L) % L) * s[way]]; for (let k = 0; k < L; k += 1) { out[g + 2 * k * t[way]] = at(k); out[g + (2 * k + 1) * t[way]] = (9 * (at(k) + at(k + 1)) - at(k - 1) - at(k + 2)) / 16; } } return [out, d]; };
  let [a, d] = [half.begun.coarse.at[0], [m, m, m]]; for (const way of [0, 1, 2]) [a, d] = up(a, d, way); const fine = C.chooseCentre({ ...half.begun.coarse, at: [a, half.begun.coarse.at[1]] });
  return { n, near, fine, finest: finest ? C.chooseCentre(W.endRipples(half.begun)) : null };
}
module.exports = { centresOf };
const P = opt('plant') === undefined ? null : JSON.parse(opt('plant')), planted = P === null ? null : (file, source) => { if (!file.replace(/\\/g, '/').endsWith(`/${P[1]}`)) return source; if (!source.includes(P[2])) throw new Error('the plant finds nothing to change'); return source.replace(P[2], P[3]); };
if (require.main === module && process.argv.includes('--json')) for (const n of opt('cycles').split(',').map(Number)) { const { near, fine } = centresOf(n, false, planted); console.log(JSON.stringify({ n, near, fine })); }
else if (require.main === module) for (const n of opt('cycles', '480').split(',').map(Number)) { const { near, fine, finest } = centresOf(n, process.argv.includes('--finest')), say = (c) => (c === null ? '' : c.place.map((v) => v.toFixed(3)).join(' ')), off = (a, b) => (b === null ? 0 : Math.hypot(...a.middle.map((v, q) => v - b.middle[q]))); console.log(`${n}: 128 ${say(near)} | 256 ${say(fine)} (${off(near, fine).toFixed(3)} apart)${finest ? ` | finest ${say(finest)} (${off(near, finest).toFixed(3)})` : ''}`); }
