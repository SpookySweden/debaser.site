/*
 * FEWER ROWS AT REST: ten seconds standing at the star, laid with every row in every picture, as the page does, and by fewer: how much each is combed (a row against the two beside it) and how much it flickers (a cell from one picture to the next), and how many pictures lay every row.
 *   node Temp/nebula-near/rest-rows.cjs [galaxy=0] [mode=full|page|2|3|4] [secs=10] [film=<file.rgb>] [size=600x323]
 */
const fs = require('node:fs'), { ride } = require('./ride.cjs'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), mode = opt.mode ?? 'page', [w, h] = (opt.size ?? '600x323').split('x').map(Number);
const L = 'nebula/live.ts', swaps = [[L, '  const from = begun ? held.row + 1 : 0;\n', '  const from = begun ? held.row + 1 : 0;\n  (globalThis as Record<string, unknown>).__rows = [whole ? 1 : turns, swing, slide];\n']];
if (mode === 'full') swaps.push([L, 'const ROWS = { still: 0.05, moved: 0.5, more: 1.4', 'const ROWS = { still: 0.05, moved: 0.5, more: -9'], [L, 'swing + slide > ROWS.more && !stands_', 'swing + slide > ROWS.more']);
if (/^\d$/.test(mode)) swaps.push([L, 'rest: 2 };', `rest: ${mode} };`]);
const light = (q) => 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255);
let n = 0, last = null, comb = 0, flick = 0, many = 0, every = {}, swings = [];
const p = ride({ told: '0', thin: 4, met: 'near,inside', galaxy: opt.galaxy ?? '0', every: 40, stop: 0.1, rolls: { 0: 36, 1: 40, 2: 40, 3: 40 }[opt.galaxy ?? 0], past: 99, size: opt.size ?? '600x323', swaps }, () => {});
for (let k = 0; k < 240; k += 1) p.frame();
const film = opt.film ? fs.openSync(opt.film, 'w') : null, row = Buffer.alloc(w * h * 3);
for (let k = 0; k < Number(opt.secs ?? 10) * 60; k += 1) {
  p.frame();
  const px = Float32Array.from(p.px, light), [turns, swing, slide] = globalThis.__rows;
  every[turns] = (every[turns] ?? 0) + 1; swings.push(swing + slide);
  let [c, f] = [0, 0];
  for (let j = 1; j + 1 < h; j += 1) for (let i = 0; i < w; i += 1) { const at = j * w + i; c += Math.abs(px[at] - (px[at - w] + px[at + w]) / 2); if (last !== null) f += Math.abs(px[at] - last[at]); }
  comb += c / (w * (h - 2)); if (last !== null) { flick += f / (w * (h - 2)); } many += 1; last = px;
  if (film !== null && k % 2 === 0) { p.px.forEach((q, o) => { const v = (q & 0xffffff) === 0 ? p.env.ground : q; row[o * 3] = v & 255; row[o * 3 + 1] = (v >>> 8) & 255; row[o * 3 + 2] = (v >>> 16) & 255; }); fs.writeSync(film, row); }
}
swings.sort((a, b) => a - b);
console.log(`galaxy ${opt.galaxy ?? 0}, ${mode.padEnd(4)}: combed ${(comb / many).toFixed(3)}, flickers ${(flick / many).toFixed(3)}; pictures by rows (every nth) ${JSON.stringify(every)}; moves ${swings[many >> 1].toFixed(2)} cells a picture, one in ten over ${swings[Math.floor(many * 0.9)].toFixed(2)}; off ${(p.cell(p.it).off / p.it.size).toFixed(2)}`);
process.exit(0);
