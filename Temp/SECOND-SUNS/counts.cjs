/*
 * THE EVENING: what its stages are given in one moving picture, counted, and the same calls played again by themselves (a billionth of a second a cell or place).
 *   node Temp/SECOND-SUNS/counts.cjs [--place 0] [--size 384x216]     (alone on the machine)
 */
'use strict';
const path = require('node:path');
const { build, open, stand, PLACES, TMP } = require('./laptop.cjs');
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const G = path.join('terrain', 'globe.js');
const KEPT = globalThis.KEPT_CALLS = { on: false, litRows: [], glowsRow: [], fireRow: [], litNear: 0, litLine: 0, nearRows: 0, rest: 0, later: 0, sees: 0, dark: 0 };
const copy = (a) => a.map((x) => (ArrayBuffer.isView(x) ? x.slice() : x !== null && typeof x === 'object' && x.is ? { is: x.is.slice(), one: x.one.slice(), two: x.two.slice(), from: x.from.slice() } : x));
globalThis.KEEP = (name, f) => (...a) => { if (KEPT.on) KEPT[name].push(copy(a)); return f(...a); };
const patches = [...['litRows', 'glowsRow', 'fireRow'].map((n) => [G, `(0, sunair_1.${n})(`, `KEEP("${n}", sunair_1.${n})(`]), [G, '(0, sunair_1.litNear)(', '(KEPT_CALLS.litNear += 1, sunair_1.litNear)('], [G, '(0, sunair_1.litLine)(', '(KEPT_CALLS.litLine += 1, sunair_1.litLine)('], [G, '(0, sunair_1.nearRows)(', '(KEPT_CALLS.nearRows += 1, sunair_1.nearRows)('], [G, 'const glowRow = (bj) => {', 'const glowRow = (bj) => {\n if (rest !== null) KEPT_CALLS.rest += 1;'],
  [G, 'if (later && !blockSees && c0 !== 0) {', 'if (later) { if (blockSees) KEPT_CALLS.sees += 1; else if (c0 === 0) KEPT_CALLS.dark += 1; else KEPT_CALLS.later += 1; }\n            if (later && !blockSees && c0 !== 0) {']];
(async () => {
  const out = path.join(TMP, 'second-suns-out'), [W, H] = opt('size', '384x216').split('x').map(Number), p = PLACES[Number(opt('place', '0'))];
  await build(null, out);
  const M = open(out, patches); M.AIR.EVENING.on = true;
  const s = stand(M, p, W, H, false);
  for (let n = 0; n < 200; n += 1) s.frame(n, true);
  Object.assign(KEPT, { litNear: 0, litLine: 0, nearRows: 0, rest: 0, later: 0, sees: 0, dark: 0 }); KEPT.on = true; s.frame(200, true); KEPT.on = false;
  const say = (t) => console.log(`COUNT ${p.name} ${W}x${H}: ${t}`);
  let [cells, plainCells, rows, runs, shades, same, blocks] = [0, 0, 0, 0, new Set(), 0, 0];
  for (const [, , ys, ye, x, xe, size, , , , plain, bi, wide] of KEPT.litRows) {
    runs += 1; rows += ye - ys + 1; cells += (ye - ys + 1) * (xe - x + 1);
    for (let k = bi, q = x; q <= xe; k += 1, q += size) { blocks += 1; if (plain.is[k] !== 3) continue; plainCells += (ye - ys + 1) * Math.min(size, xe - q + 1); shades.add(plain.one[k]); shades.add(plain.two[k]); if (k > bi && plain.is[k - 1] === 3 && plain.one[k] === plain.one[k - 1] && plain.two[k] === plain.two[k - 1] && plain.from[k] === plain.from[k - 1]) same += 1; }
    void wide;
  }
  say(`${M.AIR.glows()} glows; sky blocks: ${KEPT.later} plain, ${KEPT.sees} with something showing through, ${KEPT.dark} dark; litRows: ${runs} runs, ${blocks} blocks, ${cells} cells, ${plainCells} of them plain, ${shades.size} shades, ${same} blocks as the one before; wide ${KEPT.litRows.filter((a) => a[12] > 1).length} runs; litNear ${KEPT.litNear} cells, litLine ${KEPT.litLine}, near blocks ${KEPT.nearRows}, rows with a view at rest ${KEPT.rest}; net ${KEPT.glowsRow.length} rows, ${KEPT.glowsRow.reduce((a, c) => a + Math.floor((c[3] - c[2]) / c[4]) + 1, 0)} places; clouds ${KEPT.fireRow.length} rows`);
  for (const name of ['litRows', 'glowsRow', 'fireRow']) {
    const f = M.AIR[name], calls = KEPT[name];
    if (calls.length === 0) continue;
    const nets = name === 'glowsRow' ? calls.map((c) => c[0].slice()) : null;
    let best = Infinity, first = 0;
    for (let k = 0; k < 400; k += 1) { if (nets !== null) for (const [n, c] of calls.entries()) c[0].set(nets[n]); const t = performance.now(); for (const c of calls) f(...c); const ms = performance.now() - t; if (k === 0) first = ms; best = Math.min(best, ms); }
    say(`${name} by itself: ${best.toFixed(3)} ms at its best, ${first.toFixed(3)} the first time`);
  }
})();
