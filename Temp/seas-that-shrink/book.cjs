// THE SEAS THAT SHRINK: which seas fell, on the site's own worlds, and what the book costs.   node Temp/seas-that-shrink/book.cjs [desert=45,temperate=40,ocean=10] [worlds told one by one]
const path = require('node:path'); const lib = require('../land-by-rain/lib.cjs');
const L = lib.load(), S = L.of(path.join(lib.GROWN, 'seas.ts')); S.GROWN.seas = true; const { IS, EACH } = S;
const seasOf = (w) => Array.from({ length: w.seas.each.length / EACH }, (_, n) => Object.fromEntries(Object.entries(IS).map(([k, i]) => [k, w.seas.each[n * EACH + i]])));
module.exports = { L, S, lib, seasOf };
if (require.main === module) {
  const told = Number(process.argv[3] ?? 4);
  for (const [kind, many] of (process.argv[2] ?? 'desert=45,temperate=40,ocean=10').split(',').map((v) => v.split('='))) {
    let on = 0, n = 0, salt = 0, area = 0, left = 0; const per = [], ms = [];
    for (let k = 0; k < Number(many); k += 1) {
      let w; const t = performance.now(); try { w = lib.worldOf(L, kind, k); } catch { break; } ms.push(performance.now() - t); n += 1; const all = seasOf(w), dry = all.filter((s) => s.FELL > 0), seen = dry.filter((s) => s.AREA - s.LEFT > 0.0016);
      per.push(seen.length); if (seen.length) on += 1; if (seen.some((s) => s.LESS >= 10)) salt += 1; for (const s of all) { area += s.AREA; left += s.LEFT; }
      if (k < told) console.log(`${kind} ${k}: ${all.length} seas, ${dry.length} fell, ${seen.length} seen from orbit; the largest bare: ${seen.sort((a, b) => b.AREA - b.LEFT - a.AREA + a.LEFT).slice(0, 4).map((s) => `${s.AREA.toFixed(3)} to ${s.LEFT.toFixed(3)}, down ${s.FELL.toFixed(3)} of ${s.DEEP.toFixed(3)}, ${s.GONE ? 'gone' : s.LESS.toFixed(1) + ' x less'}`).join(' | ')}`);
    }
    per.sort((a, b) => a - b); ms.sort((a, b) => a - b);
    console.log(`${kind.toUpperCase()}: seen from orbit on ${on} of ${n}, ${per[per.length >> 1]} a world in the middle; salt on ${salt}; ${(100 * (1 - left / area)).toFixed(0)}% of the sea floor bare; making a world ${ms[ms.length >> 1].toFixed(0)} ms\n`);
  }
}
