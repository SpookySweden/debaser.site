/*
 * Stills of several rides (`ride.cjs`) one row each, as large as they are, or some of them.
 *   node Temp/nebula-near/ride-look.cjs <folder> <name,name> [n=24,26,28 (rolls)] [as=sheet] [big=1]
 */
const fs = require('node:fs'), path = require('node:path'), { png } = require('../NEBULAE/png.cjs');
const [dir, names, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), cards = [];
let size = [0, 0], cols = 0;
for (const name of names.split(',')) {
  const { w, h, stills } = JSON.parse(fs.readFileSync(path.join(dir, `${name}.ride.json`))), b = fs.readFileSync(path.join(dir, `${name}.ride.rgb`)), want = opt.n === undefined ? null : opt.n.split(',').map(Number);
  size = [w, h];
  let mine = 0;
  stills.forEach((s, k) => { if (want !== null && !want.includes(s.n)) return; const px = new Uint32Array(w * h); for (let i = 0, o = k * w * h * 3; i < px.length; i += 1, o += 3) px[i] = (0xff000000 | (b[o + 2] << 16) | (b[o + 1] << 8) | b[o]) >>> 0; cards.push(px); mine += 1; });
  cols = mine;
}
png(path.join(dir, `${opt.as ?? 'sheet'}.png`), cards, Number(opt.cols ?? cols), ...size, Number(opt.big ?? 1), 0xff202020);
