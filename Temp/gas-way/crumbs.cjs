// WHITE CRUMBS: how much torn bright rim a picture has: thin runs of cells much lighter than what stands two or three cells off on BOTH sides of them.
//   node Temp/gas-way/crumbs.cjs <out folder> [seconds of the film's ride, by commas]   Each moment drawn STILL (one ring, seen from just there: no old ring bent), counted, and marked.
//   node Temp/gas-way/crumbs.cjs --of <a.raw> ...                                        Pictures as cells (moments.cjs --raw, 600 x 323), counted.
const fs = require('node:fs'), path = require('node:path'), [W, H] = [600, 323], STEPS = 13;
/** How many steps of light lighter than both sides a cell must be (the pattern itself mixes two neighbouring steps, so 1 says nothing), and how many such cells touching make a run. */
const OVER = 2.6, RUN = 6;
/** `cells`: how many cells are in such runs; `runs`: how many runs; `longest`: the longest; `mark`: 1 for each such cell. */
function crumbs(px, w = W, h = H) {
  const at = new Float32Array(w * h), thin = new Uint8Array(w * h), mark = new Uint8Array(w * h);
  for (let i = 0; i < at.length; i += 1) at[i] = Math.sqrt(Math.max(px[i] & 255, (px[i] >>> 8) & 255, (px[i] >>> 16) & 255) / 255) * STEPS;
  // (Two away, and three away for a line two cells wide: each side by the lighter of its two, so that a hole of the pattern beside a cell doesn't make a rim of it.)
  const side = (i, d) => Math.max(at[i + 2 * d], at[i + 3 * d]);
  for (let y = 3; y < h - 3; y += 1) for (let x = 3; x < w - 3; x += 1) { const i = y * w + x; for (const d of [1, w, w + 1, w - 1]) if (at[i] - side(i, d) > OVER && at[i] - side(i, -d) > OVER) { thin[i] = 1; break; } }
  const out = { cells: 0, runs: 0, longest: 0, mark };
  for (let s = 0; s < thin.length; s += 1) {
    if (thin[s] !== 1) continue;
    const list = [s]; thin[s] = 2;
    for (let n = 0; n < list.length; n += 1) for (const d of [1, -1, w, -w, w + 1, w - 1, 1 - w, -1 - w]) if (thin[list[n] + d] === 1) { thin[list[n] + d] = 2; list.push(list[n] + d); }
    if (list.length < RUN) continue;
    out.cells += list.length; out.runs += 1; out.longest = Math.max(out.longest, list.length);
    for (const i of list) mark[i] = 1;
  }
  return out;
}
const said = (name, c) => console.log(`${name}: ${c.cells} cells of torn bright rim, in ${c.runs} runs, the longest ${c.longest}`);
/** The view of the film's ride (`ride.cjs`) at each of the moments, as `drawGas` was asked for it. */
async function views(P, seconds) {
  const D = P.kit.of('starfieldplus', 'gas', 'draw.ts'), was = D.drawGas, want = seconds.map((s) => Math.round(s * 30)), out = []; let got = null;
  D.drawGas = (a, b, c, v, look, skin) => { got = { v: { ...v, frame: Array.from(v.frame) }, look, skin }; };
  try { await require('./ride.cjs').ride(P, { to: Math.max(...want) + 1, draw: (f) => want.includes(f), see: (f) => { out.push({ at: f / 30, ...got }); } }); } finally { D.drawGas = was; }
  return out;
}
/** One such view, drawn still. */
function stillOf(P, one) {
  const D = P.kit.of('starfieldplus', 'gas', 'draw.ts'), px = new Uint32Array(W * H).fill(P.kit.ground);
  D.drawGas(px, W, H, { ...one.v, still: true, clock: 0 }, one.look, one.skin, 1e9);
  return px;
}
module.exports = { crumbs, views, stillOf, W, H };
if (require.main === module) (async () => {
  setTimeout(() => process.exit(3), 120_000).unref();
  const args = process.argv.slice(2);
  if (args[0] === '--of') { for (const f of args.slice(1)) { const b = fs.readFileSync(f); said(path.basename(f), crumbs(new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)))); } return; }
  const P = require('./page.cjs'), [out, when = '7.4,9.8,12,13.5,15,17,18.2'] = args; fs.mkdirSync(out, { recursive: true });
  for (const one of await views(P, when.split(',').map(Number))) {
    const px = stillOf(P, one), c = crumbs(px), name = `s${one.at.toFixed(1)}`; said(name, c);
    await P.K.png(px, W, H, path.join(out, `${name}.png`), 2);
    await P.K.png(px.map((v, i) => (c.mark[i] ? 0xff00ff00 : (v >>> 1) & 0x7f7f7f)), W, H, path.join(out, `${name}.marks.png`), 2);
  }
  process.exit(0);
})();
