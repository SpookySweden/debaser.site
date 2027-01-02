/**
 * LAND GROWN BY RAIN, part 1 (docs/lanes/land-by-rain/BRIEF.md): the land by itself, before any picture reads it (terrain/grown/). Twenty-one claims, each with a fault
 * planted for it (--plants: every one must be seen red).
 *   SAME      a piece is the same to the bit whichever is asked for first, on one thread or grown by two helpers; its fingerprints, on three worlds, are written down here
 *   BROWSER   ... and in a browser whose powers, sines and arcs differ in their last digit; and no law of the land uses any of them
 *   CHOICE    water on a slope goes the same way in whatever order its ways are looked at
 *   JOINTS    two neighbours' land on the line between them, before any blend: THE LAW (part 3): a step may be 0.02 on flat land, and on a steep slope four times what the slope falls in a sample (the blend lays it out over twenty samples, so it adds under a third to what the side falls there anyway): two places in a hundred may be over it, none by more than 0.08; a joint's mean under the mean of what it may, and in meadows under 0.005. And the blend itself makes no step steeper than it is in the steeper of the two lands, by 0.02 or, but for one in a thousand, by half the slope there (part 2 held the steepest step of all to the steepest in open ground beside it: on a range that measured where the cliffs stand). As it is read, blended, no step across a joint steeper than the steepest in open ground beside it; over a cube's edge too
 *   RIVERS    every river a parent draws is in its child with at least half its water, within two of the parent's samples (two places in a thousand
 *             may be three off, where a hairpin is cut), and 97% of the trickles
 *             too small to draw (but where a finer bay ends it sooner)
 *   DOWN      no water runs up: every bed falls at every step
 *   DOORS     no water is lost: all that rains and comes in goes out at the sea or the rim, and none by the rim beside the door it came in at (but a river that only cuts a corner of the
 *             margin, as its parent has it)
 *   COAST     sea stays sea and land land: not a cell of WORLD changes, and the finer coasts lie within one WORLD cell (0.021 radians) of today's
 *   GULLIES   (part 2) the small beds are no scratches: hardly a bed one sample wide that runs straight along the grid, no rows of separate dents, and ridges and side valleys on most of the ground between two rivers
 *   RANGE     (part 3) a range stands at the world's own height: its peaks (nine in ten at four fifths of today's height or more, half at all of it; those too narrow for the coarsest net too), its ridge lines where today's land has them; between them valleys are cut; hill country stands at two thirds, and nothing between jumps
 *   VALLEYS   (part 3) from standing height beside a river, in the site's own drawing, a side valley with one side in light and one in shade over a tenth of the picture's height or more, at three places in four; a great river among higher ground has a floor and two sides
 *   HEIGHTS   (part 3; Luke: "when zooming in a lot of structure changes and pops in") one land at every height: from one level of tiles to the next, which is what takes a second in a fall, nothing wider than six cells is another ground, no more than a fifth of the ground is, and a river once seen is there at the next
 *   GEOGRAPHY (part 3; Luke: "the geography is not very intelligent yet") a river rises in high or wet land (nine in ten), is joined and never crossed, grows on its way, and ends in water; on ten worlds
 *   KINDS     temperate, ocean and desert worlds are grown; ice, eye, volcanic, metal and airless ones keep today's land
 *   DROP      a piece let go half way leaves nothing, says nothing, and grows the same again afterwards
 *   SHARE     a helper takes the tiles that have come in between two short slices of a piece: never more than a slice's steps in a row
 *   WANT      coarse before fine, a child only once its parents are in, never more than one out; what is no longer wanted is let go
 *   FALL      while one looks from orbit REGION and COUNTRY are grown, so that straight down nothing is left to do; in a fall aside one helper alone grows, one piece at a time, with a rest after each, and nothing
 *             it will not see; in the first moment on the ground only what lies under him; from orbit both helpers, in a fall and after it one alone
 *   LIMIT     kept land stays under its limit in number and in bytes, the farthest going first
 *   ASK       a place answers with the finest land that is in, the coarser where it is not, the whole world's always; from one fineness to the next without a jump
 *   OFF       shipped off; off, a drawn world asks for nothing, and the pages' own code holds none of it but the switches (`frost.ts`: ICE's, with the rock of its worlds, which the palette asks)
 *
 *   node Temp/check-land-by-rain.cjs                     everything, side by side (half a minute)
 *   ... --only SAME,DOORS                                some of it, in this process
 *   ... --plants                                         the faults, each seen red (a minute)
 *   ... --prints                                         the fingerprints as they are now
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const Lib = require('./land-by-rain/lib.cjs');
const { grow, load, placeOf, printPiece, printWorld, spots, worldOf, TERRAIN, GROWN, ROOT } = Lib;

/** World by world: WORLD, then a REGION and a COUNTRY piece at its best spot. */
const PRINTS = {
  'temperate 11': ['d1ee67ff7188', 'dce03aef52f0', '93832e7e6f9b'],
  'desert 1': ['17561202cca0', '16db057a132c', '26de54815241'],
  'ocean 1': ['3eb6d3d61f4a', 'e994b9d9f46c', 'fca14728c310'],
};
const TEN = [['temperate', 0], ['temperate', 3], ['temperate', 7], ['temperate', 11], ['temperate', 20], ['ocean', 1], ['ocean', 2], ['desert', 1], ['desert', 4], ['desert', 6]];
/** The sweep's worlds are gone through in this many parts, side by side. */
const PARTS = 4;

const PLANTS = [
  { red: 'SAME', what: "a piece's unevenness by its own rows, not by the place", at: [['grown/pieces.ts', '^ (f * 7 + l);', '^ (land.kept.size * 7 + l);']] },
  { red: 'BROWSER', what: "the world's own numbers taken as they come", at: [['grown/rough.ts', 'Math.floor(v * 1048576 + 0.5) / 1048576', 'v']] },
  { red: 'CHOICE', what: 'the first looked at wins', at: [['grown/way.ts', 'if (v > best) {', 'if (best === 0) {']] },
  { red: 'JOINTS', what: 'many more rounds, each piece its own way, and no bound on what they change', at: [['grown/rain.ts', '    if (far <= 0) continue;', '    if (far > -9) continue;'], ['grown/pieces.ts', 'const WORTH = [6, 9, 9]', 'const WORTH = [6, 60, 60]'], ['grown/pieces.ts', 'const LIFT_ON = 0.18', 'const LIFT_ON = 1']] },
  { red: 'JOINTS', what: 'a step of 0.05 between one piece and the next: hidden on a steep side, seen in a meadow', at: [['grown/pieces.ts', '      p.h[k] = g[c];', '      p.h[k] = g[c] <= 0 ? g[c] : g[c] + ((i + j) & 1) * 0.05;']] },
  { red: 'RANGE', what: "part 2's land: ranges at two thirds, smoothed with the hills", at: [['grown/rough.ts', 'smooth(RANGE_FROM, RANGE_FULL, own);', '0 * own;']] },
  { red: 'RANGE', what: 'a range left whole, no valley cut into it', at: [['grown/pieces.ts', 'const bed = smooth(GORGE_FROM, GORGE_FULL, area[c]);', 'const bed = 0;'], ['grown/rain.ts', 'const DEEPER = 3;', 'const DEEPER = -1;']] },
  { red: 'RANGE', what: 'rivers through the narrow peaks, and their valleys as wide as in low hills', at: [['grown/pieces.ts', 'const ROUND_IT = 2;', 'const ROUND_IT = 0;'], ['grown/beds.ts', 'const STEEPER = 3;', 'const STEEPER = 0;'], ['grown/pieces.ts', 'crest[c] += (top - own[c]) / 2;', '']] },
  { red: 'VALLEYS', what: 'the ground between two rivers smooth', at: [['grown/rough.ts', 'const STRONG = 0.32;', 'const STRONG = 0;'], ['grown/rough.ts', 'const STRONG_RANGE = 1.1;', 'const STRONG_RANGE = 0;'], ['grown/rough.ts', 'const RIBS = 0.05;', 'const RIBS = 0;'], ['grown/rough.ts', 'const RIBS_RANGE = 0.15;', 'const RIBS_RANGE = 0;']] },
  { red: 'HEIGHTS', what: "today's ground and its river net", at: [['tiles.ts', 'const grown = landUnder.read !== null &&', 'const grown = w.seed === -1.5 && landUnder.read !== null &&']] },
  { red: 'GEOGRAPHY', what: 'a river that crosses another', at: [['grown/pieces.ts', 'p.rec[k] = wayOut(rec[c] - c);', 'p.rec[k] = k % 5 === 0 ? 1 : k % 5 === 1 ? 3 : wayOut(rec[c] - c);']] },
  { red: 'RIVERS', what: "no water let in", at: [['grown/doors.ts', 'inflow[d.at] += water / cell;', '']] },
  { red: 'DOWN', what: 'beds left as the soil left them', at: [['grown/pieces.ts', '  downhill(way, g);\n  yield;\n  const stream', '  yield;\n  const stream']] },
  { red: 'DOORS', what: 'the rim left open beside a door', at: [['grown/doors.ts', 'const SHUT = 11', 'const SHUT = -1'], ['grown/doors.ts', 'const SHUT_SMALL = 1', 'const SHUT_SMALL = -1']] },
  { red: 'COAST', what: 'the finer coast wherever the coarse land has got to', at: [['grown/rough.ts', '(own <= 0 ? Math.min(to, own) : Math.max(to, DRY) + hills) - g', 'to + hills - g']] },
  { red: 'GULLIES', what: "part 1's way: water by the steepest of eight, all of it cutting, on ground with no hills of its own", at: [['grown/rain.ts', 'const wet = (spread[i] - least) * dx * dx;', 'const wet = w.area[i] * dx * dx - RAIN.least;'], ['grown/rough.ts', 'const HILLS = [0, 0.22, 0.17];', 'const HILLS = [0, 0, 0];'], ['grown/rain.ts', '  const s = BANKS_RISE[l];', '  if (l > 0) return;\n  const s = BANKS_RISE[l];'], ['grown/rain.ts', 'for (let r = 0; r < times; r += 1) {', 'for (let r = times; r < times; r += 1) {'], ['grown/rain.ts', 'const most = MOST[l] / 2;', 'const most = 0;']] },
  { red: 'KINDS', what: 'ice worlds grown too', at: [['grown/pieces.ts', "'temperate', 'ocean', 'desert'", "'temperate', 'ocean', 'desert', 'ice'"]] },
  { red: 'DROP', what: 'a piece let go is finished all the same', at: [['grown/helper.ts', 'if (doing !== null && doing.id === msg.id) doing = null;', '']] },
  { red: 'SHARE', what: 'a piece grown in one go', at: [['grown/helper.ts', 'SLICE_MS = 5', 'SLICE_MS = 5000']] },
  { red: 'WANT', what: 'a child asked for before its parents', at: [['grown/live.ts', 'for (const name of k.want) {\n      if (k.land', 'for (const name of [...k.want].reverse()) {\n      if (k.land'], ['grown/live.ts', ' || parentsOf(name).some((p) => !k.land.kept.has(p))', '']] },
  { red: 'FALL', what: 'no COUNTRY from orbit', at: [['grown/live.ts', 'export const HIGH = [0, 8, 8];', 'export const HIGH = [0, 8, 0.25];']] },
  { red: 'FALL', what: 'no rest after a piece', at: [['grown/live.ts', 'if (t < k.rest) return undefined;', '']] },
  { red: 'LIMIT', what: 'nothing ever let go', at: [['grown/live.ts', 'if (over <= 0) break;', 'break;']] },
  { red: 'ASK', what: 'one fineness for another at a stroke', at: [['grown/ask.ts', 'const t = l < want || l === 0 ? 1 : 1 - (l - want);', 'const t = 1;']] },
  { red: 'OFF', what: 'called whatever the switch says', at: [['globe.ts', 'if (GROWN.rain && ', 'if (']] },
];

const say = (name, text) => console.log(`${name.padEnd(8)} ${text}`);
const worldLand = (L, w) => { const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w)); return land; };
const M = require('./land-by-rain/measure.cjs');

/** THE LAW of a joint: how many of its places are over it, by how much the worst; and its places in meadows. */
const FLAT = 0.02, HIDES = 4;
const lawOf = (at) => { let beyond = 0, by = 0, meadow = 0, meadows = 0; for (const [d, s] of at) { const over = d - Math.max(FLAT, HIDES * s); if (over > 0) { beyond += 1; by = Math.max(by, over); } if (s < 0.006) { meadow += d; meadows += 1; } } return { n: at.length, beyond, by, meadow, meadows, may: at.reduce((s, [, p]) => s + Math.max(FLAT, HIDES * p), 0) / at.length }; };

const CLAIMS = {
  async SAME(L, plants) {
    const { fall } = require('./land-by-rain/fall.cjs'); const now = {};
    for (const key of Object.keys(PRINTS)) {
      const [kind, nth] = key.split(' '); const w = worldOf(L, kind, +nth); const a = worldLand(L, w); const [q] = spots(L, a, 1);
      const names = [1, 2].map((l) => L.ball.pieceAt(l, ...q)); for (const n of names) grow(L, a, n);
      now[key] = [printWorld(a.world), ...names.map((n) => printPiece(a.kept.get(n)))];
      // Another land of the same world, asked for the finest first, after others round about.
      const b = worldLand(L, worldOf(L, kind, +nth)); const near = L.ball.whereIs(names[1]);
      for (const [u, v] of [[1.5, 0.5], [-0.5, 1.5], [0.5, -0.5]]) grow(L, b, L.ball.pieceAt(2, ...Lib.point(L, near.f, near.a0 + near.side * u, near.b0 + near.side * v)));
      for (const n of [...names].reverse()) grow(L, b, n);
      assert.deepEqual([printWorld(b.world), ...names.map((n) => printPiece(b.kept.get(n)))], now[key], `SAME: ${key}: asked for in another order`);
      if (kind === 'temperate') {
        let far = null; const see = L.live.makeLandHand; L.live.makeLandHand = (...x) => { const h = see(...x); far = h; return h; };
        const r = await fall(L, w, q, 1, { cold: true, plants }); L.live.makeLandHand = see;
        const land = far.landOf(w); let n = 0; for (const p of land.kept.values()) { assert.equal(printPiece(p), printPiece(grow(L, a, p.name)), `SAME: ${key}: piece ${p.name} grown by a helper thread`); n += 1; }
        assert.ok(n >= 8 && n >= r.count[0] + r.count[1], `SAME: ${n} pieces grown by the helpers, ${r.count} wanted`); assert.ok(r.whole.slice(1).every((v) => v !== null)); say('SAME', `${n} pieces of ${key} grown by two helper threads are the ones grown here`);
      }
    }
    if (process.argv.includes('--prints')) { console.log(JSON.stringify(now, null, 2)); return; }
    if (process.env.SEAS === '1') { say('SAME', 'with the seas shrunk: the same in two orders and by two helpers (the fingerprints are of the land without)'); return; }
    assert.deepEqual(now, PRINTS, 'SAME: the fingerprints written down'); say('SAME', `three worlds, asked for in two orders: ${Object.values(now).map((v) => v.join(' ')).join(' | ')}`);
  },
  BROWSER(L, plants) {
    // Every function whose last digit a browser may choose, up or down by its own number: by a thousand steps and not one, so that these few pieces stand for many worlds.
    const other = Object.create(Math); for (const k of Object.getOwnPropertyNames(Math)) other[k] = Math[k];
    const f = new Float64Array(1), b = new BigInt64Array(f.buffer); let moved = 0;
    for (const k of ['pow', 'exp', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'log', 'log2', 'log10', 'hypot', 'cbrt']) other[k] = (...a) => { f[0] = Math[k](...a); if (f[0] !== 0 && f[0] !== 1 && Number.isFinite(f[0])) { b[0] += (b[0] & 4n) === 0n ? 1000n : -1000n; moved += 1; } return f[0]; };
    const O = load({ plants, math: other });
    for (const [kind, nth] of [['temperate', 11], ['desert', 1]]) {
      const a = worldLand(L, worldOf(L, kind, nth)), z = worldLand(O, worldOf(O, kind, nth)); const [q] = spots(L, a, 1);
      assert.equal(printWorld(z.world), printWorld(a.world), `BROWSER: ${kind} ${nth}: WORLD hangs on a last digit`);
      for (const l of [1, 2]) { const n = L.ball.pieceAt(l, ...q); assert.equal(printPiece(grow(O, z, n)), printPiece(grow(L, a, n)), `BROWSER: ${kind} ${nth}: ${L.ball.NAMES[l]} hangs on a last digit`); }
    }
    assert.ok(moved > 1000, 'BROWSER: the other browser is another');
    const LAND = ['grid', 'way', 'rain', 'beds', 'doors', 'coarse', 'rough', 'lines', 'ball', 'pieces', 'seas', 'seas-book', 'floor'];
    for (const n of LAND) { const text = fs.readFileSync(path.join(GROWN, `${n}.ts`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''); const bad = [...text.matchAll(/Math\.(\w+)/g)].map((m) => m[1]).filter((m) => !['floor', 'ceil', 'round', 'sqrt', 'min', 'max', 'abs', 'imul', 'SQRT2'].includes(m)); assert.deepEqual(bad, [], `BROWSER: ${n}.ts uses ${bad}`); assert.ok(!text.includes('**') && !text.includes('Math.random') && !/\bstream\(/.test(text), `BROWSER: ${n}.ts: a power, or a draw`); }
    say('BROWSER', `the same land with ${moved} last digits moved a thousandfold; ${LAND.length} files of laws use only + - * /, floor and sqrt`);
  },
  CHOICE(L, plants) {
    // Hills on a slope: every place has a true fall. The eight ways looked at in another order. (Over a drowned hollow the flood's own order has a say: that order is the same on every machine, and what it does to a joint is for JOINTS.)
    const turn = [6, 5, 4, 3, 2, 1, 0, 7]; const text = fs.readFileSync(path.join(GROWN, 'grid.ts'), 'utf8'); const line = (n) => text.match(new RegExp(`export const ${n} = \\[(.*)\\];`));
    const O = load({ plants: [...plants, ...['DX', 'DY', 'DD'].map((n) => { const [all, list] = line(n); const v = list.split(', '); return ['grown/grid.ts', all, `export const ${n} = [${turn.map((k) => v[k]).join(', ')}];`]; })] });
    const n = 96; const h = new Float32Array(n * n); for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) h[y * n + x] = 0.05 + 0.01 * y + 0.03 * (1 + Math.sin(x / 9) * Math.cos(y / 7));
    const go = (Q) => { const w = Q.way.makeWay(n); for (let i = 0; i < n * n; i += 1) w.id[i] = Math.imul(i + 7, 73856093); const out = new Uint8Array(n * n); for (let k = 0; k < n; k += 1) out[k] = 1; Q.way.wayOver(w, h, out, new Float32Array(n * n).fill(1), new Float64Array(n * n)); return w; };
    const a = go(L), b = go(O); let other = 0; for (let i = 0; i < n * n; i += 1) if (a.rec[i] !== b.rec[i] && i % n > 0 && i % n < n - 1 && i < n * n - n) other += 1;
    assert.equal(other, 0, `CHOICE: ${other} of ${n * n} places send their water another way when looked at in another order`); say('CHOICE', `${n * n} places on a hilly slope: the same ways in two orders of looking`);
  },
  /** JOINTS, RIVERS, DOWN, DOORS and COAST: one sweep over ten worlds. */
  sweep(L, only, part) {
    const got = { joints: [], rivers: [0, 0, 0, 0, 0], lost: [], steps: 0, up: 0, doors: 0, doorWater: 0, leaked: 0, corner: 0, off: 0, flips: 0, coast: [], beyond: 0, shores: 0, wide: 0, pieces: 0 }; const wants = (n) => only.includes(n);
    for (const [n, [kind, nth]] of TEN.entries()) {
      if (part !== null && n % PARTS !== part) continue;
      const w = worldOf(L, kind, nth); const land = worldLand(L, w); const { world } = land; const B = L.ball; const WIDE = B.SIZE[0];
      if (wants('DOWN')) for (let c = 0; c < world.h.length; c += 1) if (world.h[c] > 0 && world.rec[c] >= 0) { got.steps += 1; if (world.h[world.rec[c]] > world.h[c]) got.up += 1; }
      const qs = spots(L, land, 2);
      // (And a place on a cube's edge: the two nets lie askew there.)
      edge: for (let f = 0; f < 6; f += 1) for (let b = -0.8; b < 0.9; b += 0.2) { const q = Lib.point(L, f, 0.995, b); B.netAt(...q); if (B.onNet(world.h) > 0.05) { qs.push(q); break edge; } }
      if (['JOINTS', 'RIVERS', 'DOWN', 'DOORS'].some(wants)) for (const q of qs) for (const l of [1, 2]) {
        const name = B.pieceAt(l, ...q); for (const p of L.pieces.parentsOf(name)) grow(L, land, p); if (land.kept.has(name)) land.kept.delete(name);
        const p = grow(L, land, name); got.pieces += 1; const { way, inflow, rain, g } = land.spare.at(-1); const N = B.GROWS;
        if (wants('DOWN')) for (let i = 0; i < N * N; i += 1) if (way.rec[i] >= 0 && g[i] > 1e-5) { got.steps += 1; if (g[way.rec[i]] > g[i] || way.filled[way.rec[i]] > way.filled[i]) got.up += 1; }
        if (wants('DOORS')) {
          let into = 0, outOf = 0; for (let i = 0; i < N * N; i += 1) { into += rain[i] + inflow[i]; if (way.rec[i] < 0) outOf += way.area[i]; }
          got.off = Math.max(got.off, Math.abs(into - outOf) / into);
          for (let i = 0; i < N * N; i += 1) { if (inflow[i] <= 0) continue; got.doors += 1; got.doorWater += inflow[i]; let c = i; for (let m = 0; m < 12 && way.rec[c] >= 0; m += 1) c = way.rec[c]; const x = c % N, y = (c / N) | 0; if (way.rec[c] < 0 && g[c] > 0 && Math.min(x, y, N - 1 - x, N - 1 - y) === 0) { if (M.cuts(L, land, name, i)) got.corner += inflow[i]; else { got.leaked += inflow[i]; if (process.env.LEAKS) console.log(`leak ${kind} ${nth} ${B.NAMES[l]} ${name} at ${i % N},${(i / N) | 0} to ${x},${y}: ${inflow[i].toFixed(0)} ground ${g[c].toFixed(4)}`); } } }
        }
        if (wants('RIVERS')) { const r = M.rivers(L, land, name); got.rivers[0] += r.had; got.rivers[1] += r.all; got.rivers[2] += r.gone; got.rivers[3] += r.big; got.rivers[4] += r.bigLost; if (r.bigGone > 0) got.lost.push(`${kind} ${nth} ${B.NAMES[l]} ${name}: ${r.bigGone} of ${r.big}`); }
        if (wants('JOINTS')) got.joints.push(...M.joints(L, land, l, q).map(({ at, ...j }) => ({ ...j, ...lawOf(at), of: `${kind} ${nth}` })));
        void p;
      }
      if (wants('COAST')) {
        for (let c = 0; c < world.h.length; c += 1) if ((world.h[c] <= 0) !== (L.T.sample(w, ...world.at.subarray(c * 3, c * 3 + 3), B.SIZE[0], false) <= 0) && Math.abs(world.own[c]) > 2e-6) got.flips += 1;
        for (const l of [1, 2]) { const names = new Set(); for (let c = 0; c < world.h.length && names.size < (l === 1 ? 3 : 2); c += 613) if (world.own[c] > 0 && world.own[c] < 0.006) names.add(B.pieceAt(l, ...world.at.subarray(c * 3, c * 3 + 3))); for (const m of names) { const r = M.coast(L, land, l, m); got.shores += r.all; for (const d of r.far) { const far = d * B.SIZE[l]; got.coast.push(far); if (far > WIDE) got.beyond += 1; } } }
      }
    }
    return got;
  },
  GULLIES(L) {
    const { gullies } = require('./land-by-rain/gullies.cjs'); const sum = { land: 0, notch: 0, straight: 0, dent: 0, ridges: 0 };
    for (const [kind, nth] of [['temperate', 11], ['temperate', 3], ['desert', 1], ['ocean', 1]]) { const w = worldOf(L, kind, nth); const land = worldLand(L, w); for (const q of spots(L, land, 2)) for (const l of [1, 2]) { const name = L.ball.pieceAt(l, ...q); for (const p of L.pieces.parentsOf(name)) grow(L, land, p); const r = gullies(L, land, name); for (const k of Object.keys(sum)) sum[k] += r[k]; } }
    const in1000 = (v) => (1000 * v) / sum.land; say('GULLIES', `of a thousand samples ${in1000(sum.straight).toFixed(1)} lie in a straight scratch and ${in1000(sum.dent).toFixed(2)} are dents; ${((100 * sum.ridges) / sum.land).toFixed(0)}% of the land is ridge or side valley`);
    assert.ok(in1000(sum.straight) < 12 && in1000(sum.dent) < 0.8, `GULLIES: ${in1000(sum.straight).toFixed(1)} straight and ${in1000(sum.dent).toFixed(2)} dents in a thousand`); assert.ok(sum.ridges / sum.land > 0.58, 'GULLIES: bare slopes');
  },
  async RANGE(L) {
    // The whole world's land on ten worlds, then the finest at their highest peaks.
    let peaks = 0, low = [], ridges = 0, kept = 0, was = 0, is = 0, jump = 0; const fine = [], deep = [], narrow = []; const own1 = value('--world');
    if (own1 === undefined) for (const r of await worlds('RANGE', TEN.length)) { peaks += r.peaks; ridges += r.ridges; kept += r.kept; was += r.was; is += r.is; for (const v of r.low) low.push(v); for (const v of r.fine) fine.push(v); for (const v of r.deep) deep.push(v); for (const v of r.narrow) narrow.push(v); }
    else for (const [kind, nth] of [TEN[+own1]]) { const w = worldOf(L, kind, nth); const land = worldLand(L, w); const { h, own, at } = land.world; const NET = L.ball.NET; let a = 0, b = 0; const top = [];
      for (let c = 0; c < h.length; c += 1) { const x = c % NET, y = Math.floor(c / NET) % NET; if (own[c] <= 0) continue; if (own[c] < 0.14) { a += own[c]; b += h[c]; } if (own[c] < 0.4 || x < 2 || y < 2 || x > NET - 3 || y > NET - 3) continue; const ways = [[1, NET], [1 + NET, 1 - NET]].flat(); const crest = ways.some((d) => own[c] > own[c + d] && own[c] > own[c - d]); if (crest) { ridges += 1; if (ways.some((d) => h[c] > h[c + d] && h[c] > h[c - d])) kept += 1; } if (ways.every((d) => own[c] > own[c + d] && own[c] > own[c - d])) { peaks += 1; low.push(h[c] / own[c]); top.push([own[c], c]); } }
      was += a; is += b; top.sort((p, q) => q[0] - p[0]); for (const [, c] of top.slice(0, 3)) { const q = [...at.subarray(c * 3, c * 3 + 3)]; let best = 0, today = 0; for (let v = -7; v <= 7; v += 1) for (let u = -7; u <= 7; u += 1) { const z = Lib.near(q, u * 0.0025, v * 0.0025); best = Math.max(best, Lib.heightAt(L, land, 2, z)); today = Math.max(today, L.rough.ownHeight(w, ...z, L.ball.SIZE[2])); } fine.push([best / today, `${kind} ${nth}`]); }
      // (Peaks too narrow for a cell of the whole world's net: today's ground half as high again as the net has it, or more. Rivers used to run through them.)
      for (let c = 0, n = 0; c < h.length && n < 12; c += 7) { if (own[c] < 0.1 || own[c] > 0.9) continue; let b = 0, z0 = null; for (let v = -2; v <= 2; v += 1) for (let u = -2; u <= 2; u += 1) { const z = Lib.near([...at.subarray(c * 3, c * 3 + 3)], u * 0.0045, v * 0.0045); const o = L.rough.ownHeight(w, ...z, L.ball.SIZE[1]); if (o > b) { b = o; z0 = z; } } if (b < own[c] * 1.5 || b < 0.45) continue; n += 1; narrow.push(Lib.heightAt(L, land, 2, z0) / b); }
      // (Its valleys: the brooks and rivers of the finest pieces there, how deep they lie under the ground round them.)
      for (const [, c] of top.slice(0, 2)) { const name = L.ball.pieceAt(2, ...at.subarray(c * 3, c * 3 + 3)); const p = grow(L, land, name); const K = L.ball.KEEPS; const cell = L.ball.SIZE[2] ** 2; for (let y = 12; y < K - 12; y += 1) for (let x = 12; x < K - 12; x += 1) { const i = y * K + x; if (p.area[i] < 25 * cell || p.h[i] < 0.2) continue; let round = 0; for (const [a, b2] of [[8, 0], [6, 6], [0, 8], [-6, 6], [-8, 0], [-6, -6], [0, -8], [6, -6]]) round += p.h[i + a + b2 * K] / 8; deep.push(round - p.h[i]); } } }
    if (own1 !== undefined) return hand({ peaks, ridges, kept, was, is, low, fine, narrow, deep: deep.map((v) => +v.toFixed(5)) });
    for (let v = 0; v < 1; v += 0.005) jump = Math.max(jump, Math.abs(L.rough.rangeOf(v + 0.005) - L.rough.rangeOf(v))); low.sort((p, q) => p - q); const tenth = low[Math.floor(low.length * 0.1)]; fine.sort((p, q) => p[0] - q[0]); const [least, middle, most] = [fine[Math.floor(fine.length * 0.1)], fine[fine.length >> 1], fine.at(-1)]; deep.sort((p, q) => p - q); const bed = deep[deep.length >> 1]; narrow.sort((p, q) => p - q); const thin = narrow[Math.floor(narrow.length * 0.1)], half = narrow[narrow.length >> 1];
    say('RANGE', `${peaks} peaks on ten worlds: nine in ten of them at ${tenth.toFixed(2)} of today's height or more; seen finely the three highest of each world at ${middle[0].toFixed(2)} in the middle, nine in ten at ${least[0].toFixed(2)} or more, the lowest ${fine[0][0].toFixed(2)} (${fine[0][1]}), none over ${most[0].toFixed(2)}; ${((100 * kept) / ridges).toFixed(0)}% of ${ridges} places on today's ridge lines are one; of ${narrow.length} narrow peaks half stand at ${half.toFixed(2)} or more and nine in ten at ${thin.toFixed(2)}; its brooks lie ${bed.toFixed(3)} under the ground round them in the middle (${deep.length} places); low hills at ${(is / was).toFixed(2)}`);
    assert.ok(peaks > 50 && tenth >= 0.9, `RANGE: one peak in ten is under ${tenth.toFixed(2)} of today's height`); assert.ok(least[0] >= 0.8 && fine[0][0] > 0.6 && most[0] < 1.6 && middle[0] < 1.25, `RANGE: peaks seen finely stand at ${fine[0][0].toFixed(2)} (${fine[0][1]}), ${least[0].toFixed(2)}, ${middle[0].toFixed(2)}, ${most[0].toFixed(2)} (${most[1]}) of today's`); assert.ok(kept > ridges * 0.85, `RANGE: only ${((100 * kept) / ridges).toFixed(0)}% of today's ridge lines are left`); assert.ok(narrow.length > 50 && thin > 0.6 && half > 0.85, `RANGE: narrow peaks stand at ${thin.toFixed(2)} and ${half.toFixed(2)} of today's`); assert.ok(bed > 0.08, `RANGE: its brooks lie only ${bed.toFixed(3)} under the ground round them`); assert.ok(is / was > 0.5 && is / was < 0.9, `RANGE: low hills at ${(is / was).toFixed(2)} of today's`); assert.ok(jump < 0.04, 'RANGE: a jump between hill and range');
  },
  async VALLEYS(L, plants) {
    const V = require('./land-by-rain/valleys.cjs'); const { withLand, bench } = require('./land-by-rain/view.cjs'); void L; const got = []; const own1 = value('--world'); const THREE = [['temperate', 3], ['temperate', 11], ['desert', 4]];
    if (own1 === undefined) got.push(...(await worlds('VALLEYS', 3)).flat());
    const P = own1 === undefined ? null : withLand({ plants }); if (P !== null) P.FIN.READ.on = true;
    if (P !== null) for (const [kind, nth] of [THREE[+own1]]) { const { w } = bench.worldOf(P, kind, nth); const land = P.pieces.makeLand(w); land.world = P.pieces.whole(P.pieces.worldSteps(w)); for (const r of V.look(P, land, { kind, nth })) got.push({ ...r, of: `${kind} ${nth} ${r.at}` }); }
    if (own1 !== undefined) return hand(got);
    const seen = got.filter((g) => g.wide >= V.H / 10).length; const sided = got.filter((g) => Math.min(...g.rises) >= V.SIDE && g.floor >= 0.002).length;
    say('VALLEYS', `at ${seen} of ${got.length} places beside a river a side valley is seen from the ground, lit on one side and shaded on the other, over a tenth of the picture or more (dots of ${V.H}: ${got.map((g) => g.wide).join(' ')}); at ${sided} the river has a floor and two sides`);
    assert.ok(seen >= got.length * 0.75, `VALLEYS: seen at only ${seen} of ${got.length} places`); assert.ok(sided >= got.length * 0.75, `VALLEYS: a floor and two sides at only ${sided} of ${got.length}`);
  },
  async HEIGHTS(L, plants) {
    void L; const FOUR = [['temperate', 3], ['temperate', 11], ['desert', 4], ['ocean', 1]]; const own1 = value('--world'); const got = [];
    if (own1 === undefined) got.push(...(await worlds('HEIGHTS', 4)).flat());
    else { const { withLand, readBy, bench } = require('./land-by-rain/view.cjs'); const { places } = require('./land-by-rain/stand.cjs'); const { steps } = require('./land-by-rain/heights.cjs'); const P = withLand({ plants }); P.FIN.READ.on = true; const [kind, nth] = FOUR[+own1]; const { w } = bench.worldOf(P, kind, nth); const land = P.pieces.makeLand(w); land.world = P.pieces.whole(P.pieces.worldSteps(w)); const net = P.R.makeRivers(w); P.R.bakeRiversSome(net, Infinity);
      for (const p of [...places(P, land, 'valley', 2), ...places(P, land, 'range', 1)]) { for (const m of P.live.wantedAt(p.g, 0.003, 2.2)) P.pieces.whole(P.pieces.pieceSteps(land, m)); readBy(P, land); got.push(...steps(P, w, net, p.g).map((s) => ({ ...s, of: `${kind} ${nth}` }))); } return hand(got); }
    const wide = got.reduce((a, b) => (a.wide > b.wide ? a : b)), much = got.reduce((a, b) => (a.share > b.share ? a : b)); const had = got.reduce((s, g) => s + g.had, 0), kept = got.reduce((s, g) => s + g.kept, 0);
    say('HEIGHTS', `${got.length} steps from tiles to tiles twice as fine, 12 places from orbit to the ground: the widest thing that is another ground at once ${wide.wide} cells (${wide.what}, ${wide.of}), the most of the ground that is ${(100 * much.share).toFixed(0)}% (${much.of}); ${kept} of ${had} samples of river are there at the next`);
    assert.ok(got.length > 60 && had > 5000); assert.ok(much.share <= 0.2, `HEIGHTS: ${(100 * much.share).toFixed(0)}% of the ground is another at once (${much.of}, ${much.what})`); assert.ok(wide.wide <= 6, `HEIGHTS: ${wide.wide} cells of ${wide.what} at once (${wide.of})`); assert.ok(kept > had * 0.97, `HEIGHTS: ${had - kept} of ${had} samples of river gone`);
  },
  async GEOGRAPHY(L) {
    const own1 = value('--world'); if (own1 !== undefined) return hand(require('./land-by-rain/geography.cjs').geography(L, worldLand(L, worldOf(L, ...TEN[+own1])))); const g = (await worlds('GEOGRAPHY', TEN.length)).reduce((a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + b[k]])));
    say('GEOGRAPHY', `${g.rivers} rivers of ten worlds, ${g.joins} places where two join: ${g.ends} end in the sea, ${g.rivers - g.dry} rise in high or wet land; with ${g.places} places of river seen finely, ${g.crossed} crossings, ${g.shrinks} where one shrinks`);
    assert.ok(g.rivers > 200 && g.places > 5000); assert.equal(g.crossed, 0, `GEOGRAPHY: ${g.crossed} places where one river crosses another`); assert.equal(g.shrinks, 0, 'GEOGRAPHY: a river shrinks on its way'); assert.equal(g.ends, g.rivers, 'GEOGRAPHY: a river ends in nothing'); assert.ok(g.dry < g.rivers * 0.12, `GEOGRAPHY: ${g.dry} of ${g.rivers} rivers rise in low dry land`);
  },
  KINDS(L) {
    const is = {}; for (const kind of ['temperate', 'ocean', 'desert', 'ice', 'eye', 'volcanic', 'metal', 'airless']) { let w; try { w = worldOf(L, kind, 0); } catch { w = { ...worldOf(L, 'temperate', 0), kind }; } is[kind] = L.pieces.isGrown(w); }
    assert.deepEqual(is, { temperate: true, ocean: true, desert: true, ice: false, eye: false, volcanic: false, metal: false, airless: false }, 'KINDS'); say('KINDS', 'temperate, ocean and desert are grown; ice, eye, volcanic, metal and airless keep today\'s');
  },
  DROP(L) {
    const w = worldOf(L, 'temperate', 11); const whole = worldLand(L, w); const [q] = spots(L, whole, 1); const name = L.ball.pieceAt(1, ...q); const right = printPiece(grow(L, whole, name));
    const said = []; const waits = []; let clock = 0; const tell = L.helper.makeLandHelper((m) => said.push(m), (run) => waits.push(run), () => (clock += 1));
    const run = (n) => { for (let k = 0; k < n && waits.length > 0; k += 1) waits.shift()(); };
    tell({ type: 'init', epoch: 1, world: w, net: { baked: true } }); tell({ type: 'land-have', world: whole.world, pieces: [] }); said.length = 0;
    for (const half of [1, 2, 4]) { tell({ type: 'land-grow', id: half, name }); run(half); assert.equal(said.length, 0, 'DROP: not done yet'); tell({ type: 'land-drop', id: half }); run(1000); assert.equal(said.length, 0, `DROP: a piece let go after ${half} slices was told of all the same`); }
    tell({ type: 'land-grow', id: 9, name }); run(1000); assert.equal(said.length, 1); assert.equal(said[0].type, 'land-piece'); assert.equal(printPiece(said[0].piece), right, 'DROP: grown again after being let go: another land'); say('DROP', 'let go after one, two and four slices: nothing said, nothing kept, and the same land when it is asked for again');
  },
  SHARE(L) {
    const w = worldOf(L, 'temperate', 11); const whole = worldLand(L, w); const [q] = spots(L, whole, 1); const name = L.ball.pieceAt(1, ...q);
    let steps = 0, longest = 0, t = performance.now(); for (const s = L.pieces.pieceSteps(whole, name); !s.next().done; ) { steps += 1; const n = performance.now(); longest = Math.max(longest, n - t); t = n; }
    const net = L.T.makeRivers === undefined ? L.of(path.join(TERRAIN, 'rivers.ts')).makeRivers(w) : null; const order = []; const waits = []; let clock = 0, looks = 0;
    const tell = L.helper.makeLandHelper((m) => order.push(m.type), (run) => waits.push(run), () => { looks += 1; return (clock += 1); });
    tell({ type: 'init', epoch: 1, world: w, net }); tell({ type: 'rivers', epoch: 1 }); tell({ type: 'land-have', world: whole.world, pieces: [] }); order.length = 0;
    tell({ type: 'land-grow', id: 1, name }); let most = 0, slices = 0, id = 100;
    // (The browser's own way: messages that have come in go before the rest of a piece.)
    while (waits.length > 0) { tell({ type: 'job', id: (id += 1), face: 0, level: 0, i: 0, j: 0, clock: 0, parentSlope: new Float32Array(0) }); const before = looks; waits.shift()(); most = Math.max(most, looks - before); slices += 1; }
    assert.ok(steps >= 18, `SHARE: a piece is ${steps} steps`); assert.ok(slices >= 4 && most <= 9, `SHARE: ${slices} slices, up to ${most} looks at the clock in one: tiles wait behind a whole piece`); assert.equal(order.filter((o) => o === 'done').length, slices, 'SHARE: a tile baked before every slice'); say('SHARE', `a piece is ${steps} steps (the longest ${longest.toFixed(0)} ms here), ${slices} slices, a tile baked before each`);
  },
  async WANT(L) { await handed(L, 'WANT'); },
  async FALL(L) { await handed(L, 'FALL'); },
  async LIMIT(L) { await handed(L, 'LIMIT'); },
  ASK(L) {
    const w = worldOf(L, 'temperate', 11); const land = worldLand(L, w); const { ask, ball } = L; const [q] = spots(L, land, 1); const { PLACE } = ask; const S = ball.SIZE;
    const near = (k) => { const a = k * 2.399963, r = 0.012 * Math.sqrt(k / 60); const v = [q[0] + r * Math.cos(a), q[1] + r * Math.sin(a), q[2]]; const l = Math.hypot(...v); return v.map((x) => x / l); };
    assert.equal(ask.landAt(L.pieces.makeLand(w), ...q, 0.001), false, 'ASK: no land yet, and yet an answer');
    assert.ok(ask.landAt(land, ...q, 1e-5)); assert.equal(PLACE.level, 0, 'ASK: only WORLD is in'); assert.ok(Math.abs(PLACE.h - Lib.heightAt(L, land, 0, q)) < 1e-9, "ASK: WORLD's own height");
    for (const l of [1, 2]) {
      for (let k = 0; k < 60; k += 1) Lib.heightAt(L, land, l, near(k));
      for (let k = 0; k < 60; k += 1) { const z = near(k); assert.ok(ask.landAt(land, ...z, 1e-5)); assert.equal(PLACE.level, l, 'ASK: the finest that is in answers'); assert.ok(Math.abs(PLACE.h - Lib.heightAt(L, land, l, z)) < 1e-6, `ASK: ${ball.NAMES[l]}'s own height`); assert.ok(PLACE.rain >= 0 && PLACE.rain <= 1 && PLACE.heat > -80 && PLACE.heat < 80 && PLACE.up >= 0 && PLACE.water >= 0); }
    }
    // Coming down: the cells of the picture grow finer by a hundredth at a time, and no height jumps by a fifth of a sheet.
    let worst = 0, wet = 0; for (let k = 0; k < 60; k += 1) { const z = near(k); let was = null; for (let wide = 0.03; wide > 1e-4; wide *= 0.99) { ask.landAt(land, ...z, wide); if (was !== null) worst = Math.max(worst, Math.abs(PLACE.h - was)); was = PLACE.h; } if (PLACE.river > 0) { wet += 1; assert.ok(PLACE.water > 100 * S[2] ** 2 / 16, 'ASK: a river with no water'); } }
    assert.ok(worst < 0.02, `ASK: a height jumps by ${worst.toFixed(3)} as the picture grows finer`); say('ASK', `60 places: each fineness answers for itself, the coarser where it is not in; coming down, the greatest step ${worst.toFixed(4)} (a sheet is 0.1); ${wet} of them in a river, with its water`);
  },
  OFF(L) {
    assert.equal(L.switch.GROWN.rain, false, 'OFF: shipped off');
    L.of(path.join(TERRAIN, 'tiles.ts')).bakeHand.start = null; const G = L.of(path.join(TERRAIN, 'globe.ts')); const w = worldOf(L, 'temperate', 11); let asked = 0; L.switch.landHand.see = () => { asked += 1; };
    const DYES = L.of(path.join(TERRAIN, '..', '..', 'engine.ts')).DYES; const palette = Object.fromEntries(DYES.map((n, k) => [n, 0xff000000 | ((k * 2654435) & 0xffffff)]));
    const view = { cx: 32, cy: 32, r: 28, away: 3, lx: 0.5, ly: -0.3, lz: -0.8, spin: 1, tilt: 0.2, colour: 0xff88aa66 | 0, sun: 0xffffffff | 0, airHeight: 0.02, palette, clock: 1, manmade: false, weather: null };
    const draw = () => { const ts = G.makeTerrainState(); G.terrainDraw(ts, w, new Uint32Array(64 * 64), 64, 64, view); }; draw(); assert.equal(asked, 0, 'OFF: a world drawn with the switch off asked for land');
    L.switch.GROWN.rain = true; draw(); L.switch.GROWN.rain = false; assert.equal(asked, 1, 'OFF: with the switch on it asks');
    const seen = new Set(); const go = (f) => { if (seen.has(f)) return; seen.add(f); for (const m of fs.readFileSync(f, 'utf8').matchAll(/^(?:import|export)\s+(?!type\b)(?:[^'"]*?\sfrom\s+)?['"](\.[^'"]+)['"]/gm)) { const b = path.resolve(path.dirname(f), m[1]); const c = [`${b}.ts`, `${b}.tsx`, path.join(b, 'index.ts'), b].find((x) => fs.existsSync(x) && fs.statSync(x).isFile()); if (c) go(c); } };
    go(path.join(ROOT, 'app/layout.tsx')); go(path.join(ROOT, 'app/BackdropThreads.tsx')); go(path.join(ROOT, 'app/lib/backdrops/backdrop.worker.ts')); const held = [...seen].filter((f) => f.startsWith(GROWN + path.sep)).map((f) => path.basename(f)).filter((n) => !['life.ts', 'water.ts', 'thirst.ts', 'dunes.ts', 'dry.ts', 'reefs.ts', 'fire.ts', 'fire-thread.ts', 'fire-land.ts', 'fire-past.ts', 'seas.ts', 'seas-book.ts', 'seas-switch.ts', 'floor.ts', 'bedded.ts', 'deltas.ts'].includes(n)); // (Those are the other lands', each with a switch of its own.)
    assert.ok(seen.size > 100); assert.deepEqual(held, ['by-rain.ts', 'frost.ts', 'switch.ts'], `OFF: the pages' own code holds ${held}`); say('OFF', `off, nothing is asked for; of its files the pages' code (${seen.size} files) holds the switch alone`);
  },
};

/** The page's side with helpers of straw: each grows at once, but answers only when told. */
async function handed(L, claim) {
  const w = worldOf(L, 'temperate', 11); const { live, ball } = L; let t = 0; const hand = live.makeLandHand(() => t); const world = { h: new Float32Array(0) }; const helpers = [0, 1].map(() => { const got = []; const raw = { postMessage: (m) => got.push(m), terminate() {}, onmessage: null }; const face = hand.tap(raw); face.postMessage({ type: 'init', world: w }); return { got, raw, face, todo: [] }; });
  const Tiles = L.of(path.join(TERRAIN, 'tiles.ts')); Tiles.bakeHand.start = () => ({ alive: () => true, ready: () => true }); const wt = {}; const dropped = new Set(); const sent = [];
  const take = () => { for (const h of helpers) for (const m of h.got.splice(0)) { if (m.type === 'land-grow') { h.todo.push(m); sent.push(m.name); if (claim === 'WANT' && m.name >= 0) { const kept = hand.landOf(w).kept; for (const p of L.pieces.parentsOf(m.name)) assert.ok(kept.has(p), `WANT: ${ball.NAMES[ball.whereIs(m.name).l]} ${m.name} asked for before its parent ${p} is in`); } } else if (m.type === 'land-drop') { dropped.add(m.id); h.todo = h.todo.filter((j) => j.id !== m.id); } } };
  const answer = (h) => { const j = h.todo.shift(); if (j === undefined) return; h.raw.onmessage({ data: j.name < 0 ? { type: 'land-world', id: j.id, world, ms: 1 } : { type: 'land-piece', id: j.id, piece: { name: j.name }, ms: 1 } }); };
  const at = (a, high) => { t += 100; hand.see(w, wt, { x: Math.cos(a), y: 0.1, z: Math.sin(a), high }); take(); };
  // (Standing where it is: every piece answered, and time for the helper's rests to go by.)
  const out = () => helpers.reduce((n, h) => n + h.todo.length, 0); let here = [0, 3];
  const rest = (looks = 120) => { for (let k = 0; k < looks; k += 1) { for (const h of helpers) answer(h); take(); const far = here[1] > 1; /* (From out in space both helpers grow, with hardly a rest: a picture is cheap there.) */ if (!far) assert.equal(out(), 0, 'FALL: no rest between two pieces'); at(...here); assert.ok(out() <= (far ? 2 : 1), 'WANT: more pieces out than helpers may grow'); if (out() === 0 && hand.told.want === 0) return; } };
  const go = (a, high) => { here = [a, high]; at(a, high); };
  if (claim === 'FALL') {
    go(0, 3); rest(); const before = sent.filter((n) => n >= 0); const by = [1, 2].map((l) => before.filter((n) => ball.whereIs(n).l === l).length); assert.ok(by[0] >= 4 && by[1] >= 9, `FALL: ${by} grown while one looks from orbit`);
    // Straight down where he looked: nothing is left to grow. Then aside, over land that is not there yet.
    sent.length = 0; let high = 3; while (high > 0.014) { high *= 0.95; go(0, high); for (const h of helpers) answer(h); take(); } assert.equal(sent.length, 0, 'FALL: straight down from where he looked, and yet something is grown in the fall');
    high = 3; for (let k = 0; k < 3; k += 1) go(1.2, 3); sent.length = 0; let most = 0, done = -Infinity; const inFall = [];
    while (high > 0.014) { high *= 0.95; const had = sent.length; go(1.2, high); if (sent.length > had) assert.ok(t - done >= live.REST_MS, 'FALL: no rest between two pieces'); most = Math.max(most, out()); assert.ok(most <= 1, `FALL: ${most} pieces out in a fall`); for (const h of helpers) if (h.todo.length > 0) { answer(h); done = t; } take(); assert.equal(out(), 0, 'FALL: no rest between two pieces'); }
    inFall.push(...sent); const l = Math.hypot(1, 0.1); const seen = new Set(live.wantedAt([Math.cos(1.2) / l, 0.1 / l, Math.sin(1.2) / l], 0.001)); assert.ok(inFall.length > 5 && inFall.every((n) => seen.has(n)), 'FALL: a piece that will not be seen');
    // Down at a place not grown at all: the first second only what lies under him.
    go(2.6, 0.03); go(2.6, 0.02); go(2.6, 0.014); go(2.6, 0.014); sent.length = 0; const q = [Math.cos(2.6) / l, 0.1 / l, Math.sin(2.6) / l]; const from = t; while (t - from < 300) { go(2.6, 0.014); for (const h of helpers) answer(h); take(); } for (const n of sent) { const p = ball.whereIs(n), m = Lib.point(L, p.f, p.a0 + p.side / 2, p.b0 + p.side / 2); assert.ok(Math.hypot(...m.map((v, i) => v - q[i])) < p.side * 0.5 + 0.031, 'FALL: more than what is under him in the first second down'); }
    const few = sent.length; rest(); assert.ok(sent.length > few + 5, 'FALL: the rest after that'); say('FALL', `${by[0]} REGION and ${by[1]} COUNTRY from orbit, then nothing on the way straight down; aside, ${inFall.length} pieces in the fall, never more than one out, with a rest after each; ${few} in the first moment down, ${sent.length - few} after`); return;
  }
  go(0, 0.014); assert.deepEqual(sent, [-1], 'WANT: the whole world first, by one helper'); rest(); const kept = hand.landOf(w).kept;
  const names = sent.slice(1); const levels = names.map((n) => ball.whereIs(n).l); const by = [1, 2].map((l) => levels.filter((v) => v === l).length); assert.ok(by.every((v) => v > 0)); const want = live.wantedAt([Math.cos(0) / Math.hypot(1, 0.1), 0.1 / Math.hypot(1, 0.1), 0], 0.014); assert.ok(want.every((n) => kept.has(n)), 'WANT: all that was wanted is in');
  if (claim === 'WANT') {
    for (let k = 1; k < levels.length; k += 1) assert.ok(levels[k] >= levels[k - 1] - 1, 'WANT: fine before coarse');
    go(2, 0.014); const many = out(); assert.ok(many > 0); go(4, 0.014); assert.ok(dropped.size >= many, `WANT: ${many} out, ${dropped.size} let go when the camera went elsewhere`); rest(); assert.equal(hand.told.out, 0); say('WANT', `to land: ${by.map((v, l) => `${v} ${ball.NAMES[l + 1]}`).join(', ')}, each after its parents; ${dropped.size} let go when they were no longer wanted`); return;
  }
  let most = 0; for (let a = 0; a < 6.2; a += 0.08) { go(a, 0.014); rest(); most = Math.max(most, kept.size); assert.ok(kept.size <= live.KEPT_MOST && kept.size * L.pieces.PIECE_BYTES <= live.KEPT_BYTES && hand.told.bytes <= live.KEPT_BYTES, `LIMIT: ${kept.size} pieces kept, ${(kept.size * L.pieces.PIECE_BYTES / 1e6).toFixed(0)} MB`); }
  const mid = (n) => { const p = ball.whereIs(n); return Lib.point(L, p.f, p.a0 + p.side / 2, p.b0 + p.side / 2); }; const end = [Math.cos(6.16), 0.1, Math.sin(6.16)]; const far = [...kept.keys()].map((n) => Math.hypot(...mid(n).map((v, i) => v - end[i]))); assert.ok(most > live.KEPT_MOST * 0.8, 'LIMIT: the way was long enough'); assert.ok(Math.max(...far) < 1.85, `LIMIT: a piece ${Math.max(...far).toFixed(2)} away is kept while nearer ones went`);
  say('LIMIT', `once round the world: never more than ${most} pieces, ${(most * L.pieces.PIECE_BYTES / 1e6).toFixed(0)} MB; the farthest kept is ${Math.max(...far).toFixed(2)} radii off`);
}

const SWEPT = ['JOINTS', 'RIVERS', 'DOWN', 'DOORS', 'COAST'];
function judge(got, only) {
  const f = (v) => v.toFixed(4);
  if (only.includes('JOINTS')) { assert.ok(got.joints.length > 0, 'JOINTS: none'); const mean = got.joints.reduce((s, j) => s + j.mean, 0) / got.joints.length; const worst = got.joints.reduce((a, b) => (a.worst > b.worst ? a : b)); const top = got.joints.reduce((a, b) => (a.mean > b.mean ? a : b)); const edge = got.joints.filter((j) => j.over); const most = (l, k) => Math.max(...got.joints.filter((j) => j.l === l).map((j) => j[k])); const blended = [1, 2].map((l) => `the steepest step across a joint ${f(most(l, 'step'))}, in open ground beside it ${f(most(l, 'open'))}`); say('JOINTS', `${got.joints.length} joints (${edge.length} over a cube's edge): ${f(mean)} apart in the mean, the worst joint's mean ${f(top.mean)} (${top.of}), the worst place ${f(worst.worst)} (${worst.of}); as it is read, blended: ${blended.join(', ')}`); const sum = (k) => got.joints.reduce((s, j) => s + j[k], 0); const by = got.joints.reduce((p, q) => (p.by > q.by ? p : q)); say('JOINTS', `the law (0.02, or four times what the slope falls in a sample): ${sum('beyond')} of ${sum('n')} places over it, the farthest by ${f(by.by)} (${by.of}); in meadows ${f(sum('meadow') / sum('meadows'))} apart in the mean over ${sum('meadows')} places`); assert.ok(sum('meadows') > 100, 'JOINTS: no meadow'); assert.ok(sum('meadow') / sum('meadows') < 0.005, `JOINTS: in meadows ${f(sum('meadow') / sum('meadows'))} apart in the mean`); for (const j of got.joints) assert.ok(j.mean < j.may, `JOINTS: ${j.of} level ${j.l} mean ${f(j.mean)}, where its ground hides ${f(j.may)}`); assert.ok(sum('beyond') < sum('n') * 0.02 && by.by < 0.08, `JOINTS: ${sum('beyond')} of ${sum('n')} places over the law, the farthest by ${f(by.by)} (${by.of})`); const adds = got.joints.reduce((p, q) => (p.adds > q.adds ? p : q)); say('JOINTS', `the blend makes a step steeper than it is in the steeper of the two lands by ${f(adds.adds)} at the most (${adds.of}); by more than a half of the slope there at ${sum('added')} of ${sum('steps')}`); assert.ok(adds.adds < 0.02 && sum('added') < sum('steps') * 0.001, `JOINTS: the blend adds ${f(adds.adds)} to a step (${adds.of}), too much at ${sum('added')} of ${sum('steps')}`); }
  if (only.includes('RIVERS')) { say('RIVERS', `${got.rivers[3] - got.rivers[4]} of ${got.rivers[3]} places on the rivers a parent draws have the river in the child within two of its samples${got.rivers[4] > 0 ? ` (the other ${got.rivers[4]} between two and three, where a hairpin is cut)` : ''}; with the trickles too small to draw, ${got.rivers[0]} of ${got.rivers[1]} (${got.rivers[2]} more end sooner, in a finer bay)`); assert.ok(got.rivers[0] > got.rivers[1] * 0.97, 'RIVERS: trickles lost'); assert.ok(got.rivers[1] > 100); assert.ok(got.rivers[4] <= got.rivers[3] * 0.002, `RIVERS: ${got.rivers[4]} of ${got.rivers[3]} farther than two samples`); assert.deepEqual(got.lost, [], `RIVERS: lost: ${got.lost.join('; ')}`); }
  if (only.includes('DOWN')) { say('DOWN', `${got.steps} steps of water, ${got.up} up`); assert.ok(got.steps > 5e4); assert.equal(got.up, 0, 'DOWN: water runs up'); }
  if (only.includes('DOORS')) { say('DOORS', `${got.doors} doors; in and out differ by ${got.off.toExponential(1)} at the most; ${((100 * got.leaked) / got.doorWater).toFixed(3)}% of their water goes out again beside them (and ${((100 * got.corner) / got.doorWater).toFixed(1)}% that only cuts a corner, as the parent has it)`); assert.ok(got.doors > 20 && got.off < 1e-6, 'DOORS: water made or lost'); assert.ok(got.leaked < got.doorWater * 0.002, `DOORS: ${((100 * got.leaked) / got.doorWater).toFixed(2)}% leaks beside its door`); }
  if (only.includes('COAST')) { const c = [...got.coast].sort((a, b) => a - b); const at = (s) => c[Math.floor(c.length * s)] ?? 0; say('COAST', `WORLD: ${got.flips} cells changed; finer: ${c.length} of ${got.shores} samples differ, their coast ${f(at(0.5))} off in the middle, ${f(at(0.95))} at 95%, ${f(at(0.99))} at 99%; ${got.beyond} samples (specks of water or land under a cell) farther than one WORLD cell`); assert.equal(got.flips, 0, 'COAST: WORLD cells changed'); assert.ok(at(0.99) < 0.021 && got.beyond < got.shores * 0.001 && c.length < got.shores * 0.06, `COAST: 99% within ${f(at(0.99))}, ${got.beyond} beyond, ${c.length} of ${got.shores} differ`); }
}
const add = (all) => all.reduce((a, b) => { for (const k of Object.keys(b)) a[k] = Array.isArray(b[k]) ? (k === 'rivers' ? a[k].map((v, i) => v + b[k][i]) : [...a[k], ...b[k]]) : k === 'off' ? Math.max(a[k], b[k]) : a[k] + b[k]; return a; });

const value = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : undefined);
const child = (args) => new Promise((done) => { const c = spawn(process.execPath, [__filename, ...args]); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', (code) => done({ code, out })); });
/** A claim's worlds side by side, each in a process of its own with the same fault planted: what each hands back. (By a file: a long line is cut off when a process ends.) */
const hand = (v) => fs.writeFileSync(value('--hand'), JSON.stringify(v));
async function worlds(claim, many) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-')); const planted = value('--plant'); const res = await each(Array.from({ length: many }, (_, k) => k), (k) => child(['--only', claim, '--world', String(k), '--hand', path.join(dir, `${k}.json`), ...(planted === undefined ? [] : ['--plant', planted])])); for (const r of res) assert.equal(r.code, 0, r.out.slice(-600)); const got = res.map((_, k) => JSON.parse(fs.readFileSync(path.join(dir, `${k}.json`), 'utf8'))); fs.rmSync(dir, { recursive: true, force: true }); return got; }
/** Side by side, as many as there are processors, less one. */
async function each(list, run) { const left = [...list.entries()]; const out = []; await Promise.all(Array.from({ length: Math.max(2, Math.min(4, os.cpus().length - 1)) }, async () => { while (left.length > 0) { const [n, v] = left.shift(); out[n] = await run(v); } })); return out; }

(async () => {
  const t0 = Date.now(); const planted = value('--plant'); const plants = planted === undefined ? [] : PLANTS[+planted].at;
  if (process.argv.includes('--plants')) {
    const jobs = PLANTS.map((p, n) => ({ ...p, n })).filter((p) => value('--only') === undefined || value('--only').split(',').includes(p.red)); const res = await each(jobs, (p) => child(['--only', p.red, '--plant', String(p.n), ...(SWEPT.includes(p.red) ? ['--part', '1', '--judge'] : [])])); let bad = 0;
    for (const [n, p] of jobs.entries()) { const why = res[n].out.match(new RegExp(`AssertionError.*?: (${p.red}[^\\n]*)`))?.[1]; const red = res[n].code !== 0 && why !== undefined; if (!red) bad += 1; console.log(`${red ? 'red  ' : 'GREEN'} ${p.red.padEnd(8)} ${p.what}: ${why ?? res[n].out.slice(-400)}`); }
    console.log(`${jobs.length - bad} of ${jobs.length} planted faults seen (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad === 0 ? 0 : 1);
  }
  const only = (value('--only') ?? '').split(',').filter(Boolean);
  if (only.length === 0) {
    const alone = Object.keys(CLAIMS).filter((n) => n !== 'sweep'); const jobs = [['--only', 'VALLEYS'], ...Array.from({ length: PARTS }, (_, k) => ['--only', SWEPT.join(','), '--part', String(k)]), ['--only', 'SAME'], ['--only', 'BROWSER'], ['--only', 'GULLIES'], ['--only', 'RANGE'], ['--only', 'HEIGHTS'], ['--only', 'GEOGRAPHY'], ['--only', alone.filter((n) => !['SAME', 'BROWSER', 'GULLIES', 'VALLEYS', 'RANGE', 'HEIGHTS', 'GEOGRAPHY'].includes(n)).join(',')]];
    const res = await each(jobs, child); const parts = []; let bad = 0; for (const r of res) { if (r.code !== 0) bad += 1; for (const line of r.out.split('\n')) { if (line.startsWith('PART ')) parts.push(JSON.parse(line.slice(5))); else if (line.trim() !== '') console.log(line); } }
    if (parts.length === PARTS) judge(add(parts), SWEPT); assert.equal(bad, 0, `${bad} parts failed`); assert.equal(parts.length, PARTS); console.log(`check-land-by-rain: all passed (${((Date.now() - t0) / 1000).toFixed(0)} s)`); return;
  }
  const L = load({ plants }); const part = value('--part') === undefined ? null : +value('--part'); const swept = only.filter((n) => SWEPT.includes(n));
  if (swept.length > 0) { const got = CLAIMS.sweep(L, swept, part); if (part === null || process.argv.includes('--judge')) judge(got, swept); else { const line = Buffer.from(`PART ${JSON.stringify(got, (_, v) => (typeof v === 'number' && !Number.isInteger(v) ? +v.toPrecision(5) : v))}\n`); let at = 0; while (at < line.length) try { at += fs.writeSync(1, line, at); } catch (e) { if (e.code !== 'EAGAIN') throw e; } }; }
  for (const n of only.filter((v) => !SWEPT.includes(v))) await CLAIMS[n](L, plants);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
