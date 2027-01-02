/*
 * NO STRAIGHT EMPTY LINES THROUGH THE THREADS (`darkmatter.ts`). Zoomed in just past the place where a cell of the threads' grid is a cell of the screen, some columns and rows of the screen had no speck at all: black lines through every thread, evenly apart.
 * A line: a column (or row) where at least nine in ten of the cells that have a thread's speck on both sides are empty themselves, and there are twenty such cells or more.
 *   node Temp/check-omega-threads-no-lines.cjs --look [universe] [minute] [<folder>]: how many there are by zoom, and a picture of the worst
 */
'use strict';
const path = require('node:path'), K = require('./black-holes/kit.cjs'), { w, h } = K;
/** Of a picture: the threads' specks are dim and of a few inks; a galaxy or a ring is not (`lit`: which cells count). */
function linesOf(px) {
  const lit = (i) => { const p = px[i]; if (p === 0) return 0; const l = 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255); return l < 95 ? 1 : 0; }, out = { across: [], down: [] };
  for (let x = 1; x < w - 1; x += 1) { let all = 0, none = 0; for (let y = 1; y < h - 1; y += 1) { const i = y * w + x; if (lit(i - 1) && lit(i + 1)) { all += 1; if (px[i] === 0) none += 1; } } if (all >= 20 && none >= 0.9 * all) out.down.push(x); }
  for (let y = 1; y < h - 1; y += 1) { let all = 0, none = 0; for (let x = 1; x < w - 1; x += 1) { const i = y * w + x; if (lit(i - w) && lit(i + w)) { all += 1; if (px[i] === 0) none += 1; } } if (all >= 20 && none >= 0.9 * all) out.across.push(y); }
  return out;
}
module.exports = { linesOf };
if (require.main === module && process.argv.includes('--look')) {
  const [N = 456, M = 32.8, folder = 'Temp/shots'] = process.argv.slice(process.argv.indexOf('--look') + 1), p = K.page(true, +N, +M - 0.2), { rails } = p.state.cosmos, D = p.own.lib('cyclical/darkmatter.ts');
  let worst = null; const hole = () => { const by = [...rails.holeMass.keys()].sort((a, b) => rails.holeMass[b] - rails.holeMass[a]), k = by[1]; return { x: rails.holeX[k], y: rails.holeY[k] }; };
  for (let z = 0.34; z < 4; z *= 1.03) {
    let px; for (let k = 0; k < 12; k += 1) px = p.go(+M + k / 600, { ...hole(), z });
    const { across, down } = linesOf(px), many = across.length + down.length, apart = down.slice(1).map((v, k) => v - down[k]);
    console.log(`LINES ${N} minute ${M} zoom ${z.toFixed(3)}: ${down.length} down, ${across.length} across${apart.length ? `, ${apart.slice(0, 8).join(' ')} apart` : ''}; specks ${D.DREW?.specks ?? '-'}, grid ${D.DREW?.grid ?? '-'}`);
    if (worst === null || many > worst.many) worst = { many, z, px: px.slice() };
  }
  const f = path.join(folder, `lines-cycle-${N}-minute-${M}-zoom-${worst.z.toFixed(3)}.png`); require('node:fs').mkdirSync(folder, { recursive: true }); K.png(f, worst.px, w, h, 3, p.ground); console.log(f);
}
