/*
 * HOW FINE THE EDGES ARE where one stands within a cloud: the page's own pictures (`nebula-near/ride.cjs`) against what they should be, so many seconds after the wheel stops.
 *   node Temp/nebulae-live/edges.cjs <out folder> [galaxy=0] [law=now|name of LAWS] [at=0.62,0.3] [after=1,2,4,8]
 * Says, for each place and moment: how many of the truth's edges (a leap of 24 in any colour from a cell to the next but one) have one of the page's within a cell of them, how many of the page's are none of the truth's (boxes), and how far the page is from the truth on the whole.
 */
const fs = require('node:fs'), path = require('node:path'), { ride, truthOf } = require('../nebula-near/ride.cjs'), { png } = require('../NEBULAE/png.cjs');
const [dir, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), [W, H] = [600, 323], LIVE = 'starfieldplus/nebula/live.ts', KEPT = 'starfieldplus/nebula/kept.ts';
const RED = [KEPT, 'const much = (roughAt(red, at) + roughAt(green, at) + roughAt(blue, at)) * Math.max(red[at], green[at], blue[at]);', 'const much = roughAt(red, at) * red[at];'];
const MORE = [LIVE, 'most: [0.07, 0.14, 0.2]', 'most: [0.07, 0.14, 0.2, 0.3, 0.42]'], SOONER = [LIVE, 'comes: 0.8, lasts: 1.5 }', 'comes: 0.5, lasts: 0.7 }'];
const CALM = [LIVE, 'calm: 0.3, calms', 'calm: 0, calms'], shares = (q) => [CALM, [LIVE, 'most: [0.07, 0.14, 0.2]', `most: [${q}]`]];
const LAWS = { now: [], two: shares('0.2, 0.45'), three: shares('0.12, 0.3, 0.6'), one: shares('0.3'), was: [[LIVE, 'calm: 0.3, calms', 'calm: 0, calms']], calmer: [[LIVE, 'calm: 0.3, calms: 1.4, ', 'calm: 0.45, calms: 2.2, '], [LIVE, 'calmest: 0.72', 'calmest: 0.9']], red: [RED], more: [MORE], sooner: [SOONER], both: [MORE, SOONER] }, law = opt.law ?? 'now', places = (opt.at ?? '0.62,0.3').split(',').map(Number), after = (opt.after ?? '1,2,4,8').split(',').map(Number);
if (LAWS[law] === undefined) throw new Error(`no law ${law}`);
const from = Date.now(), cards = [];
const edges = (px) => { const e = new Uint8Array(W * H); for (let y = 0; y + 2 < H; y += 1) for (let x = 0; x + 2 < W; x += 1) { const a = px[y * W + x]; for (const d of [2, 2 * W]) { const b = px[y * W + x + d]; if (Math.abs((a & 255) - (b & 255)) > 24 || Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)) > 24 || Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255)) > 24) e[y * W + x + d / 2] = 1; } } return e; };
const by = (e, f) => { let [all, hit] = [0, 0]; for (let y = 1; y + 1 < H; y += 1) for (let x = 1; x + 1 < W; x += 1) { if (!e[y * W + x]) continue; all += 1; let near = false; for (let q = -1; q <= 1; q += 1) for (let p = -1; p <= 1; p += 1) near ||= f[(y + q) * W + x + p] === 1; if (near) hit += 1; } return [all, hit]; };
let next = 0;
const stand = (p) => {
  let gone = 0;
  for (const s of after) {
    for (; gone < s * 60; gone += 1) p.frame();
    const ground = (q) => ((q & 0xffffff) === 0 ? p.env.ground : q), mine = Uint32Array.from(p.px, ground), truth = Uint32Array.from(truthOf(p), ground), e = p.eyeAt(), [E, T] = [edges(mine), edges(truth)], [all, hit] = by(T, E), [its, right] = by(E, T);
    let d = 0;
    for (let k = 0; k < W * H; k += 1) d += Math.abs((mine[k] & 255) - (truth[k] & 255)) + Math.abs(((mine[k] >>> 8) & 255) - ((truth[k] >>> 8) & 255)) + Math.abs(((mine[k] >>> 16) & 255) - ((truth[k] >>> 16) & 255));
    console.log(`EDGE cloud ${opt.galaxy ?? 0} ${law.padEnd(6)} ${Math.hypot(e.x, e.y, e.z).toFixed(2)} off, ${s} s: of the truth's ${all} edges ${((100 * hit) / Math.max(1, all)).toFixed(0)}%, of its own ${its} false ${(100 - (100 * right) / Math.max(1, its)).toFixed(0)}%, off the truth ${(d / (W * H * 3)).toFixed(1)}   ${p.Y.STANDS_NOW(p.it.name)} had ${p.Y.stagesNow(p.it.name)}`);
    if (s === after[after.length - 1] || s === 2) cards.push(mine);
    if (s === after[after.length - 1]) cards.push(truth);
  }
};
ride({ told: '0', galaxy: opt.galaxy ?? '0', every: 34, rest: 0, stop: 0.01, past: 999, rolls: 90, thin: 7, met: 'near,inside', dark: '1', road: '1', swaps: LAWS[law] }, (p, i) => {
  while (next + 1 < places.length && i.off <= places[next + 1]) next += 1;
  if (next < places.length && i.off <= places[next]) { stand(p); next += 1; }
  if (next >= places.length) done();
});
function done() { fs.mkdirSync(dir, { recursive: true }); png(path.join(dir, `edges-${opt.galaxy ?? 0}-${law}.png`), cards, 3, W, H, 1); console.log(`${law}: ${((Date.now() - from) / 1000).toFixed(0)} s`); process.exit(0); }
done();
