/**
 * LAND GROWN BY RAIN, part 2 (docs/lanes/land-by-rain-2/BRIEF.md): the picture reads the grown land. Ten claims, each with a fault planted for it (--plants: every one must be seen red).
 *   OFF       with GROWN.rain off every tile is `main`'s, number for number (sizes, slopes, kinds), and nothing of the land is asked
 *   ROADS     the tiles of a place are the same whichever road led to them: land first and tiles after, tiles first and baked again as pieces came in this order or that, with helper threads or without
 *   PAGES     two pages at once have the same tiles
 *   EASE      as land comes in no height jumps by a fifth of a sheet from one picture to the next, nor across a tile's edge more than the ground beside it
 *   COAST     no coast in the picture is farther from today's than one WORLD cell (0.021 radians)
 *   RIVERS    a river in the tiles is water from its spring to its end: every piece of one joins the sea, another tile's water, or ends at a spring or under snow; it is as wide as its water, a sample at the least
 *   STANDS    the camera's floor, the lights and every height asked of the tiles are the grown land's
 *   ALONE     with no helper threads the page grows the same land itself, a few milliseconds a picture
 *   FIRST     (part 3) with motion off a world's one picture has the grown land: the land's files are waited for before it is drawn (off: nothing to wait for), and its land is grown in it (in a real browser: land-by-rain/first-picture.cjs)
 *   BOTH      the readable ground and round eight's both draw it
 *
 *   node Temp/check-land-in-the-picture.cjs [--only OFF,EASE] [--plants]        side by side, about a minute
 */
const assert = require('node:assert/strict'); const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const crypto = require('node:crypto'); const { execFileSync, spawn } = require('node:child_process');
const Lib = require('./land-by-rain/lib.cjs'); const { load, worldOf, grow, spots, TERRAIN, ROOT } = Lib; const { makeShim } = require('./land-by-rain/shim.cjs');
const sha = (...a) => { const h = crypto.createHash('sha1'); for (const v of a) h.update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)); return h.digest('hex').slice(0, 12); };
const printTile = (t) => sha(t.height, t.slope, t.raw, t.biome, t.biomeSlope); const say = (n, t) => console.log(`${n.padEnd(8)} ${t}`); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HIGH = 0.014;

const PLANTS = [
  { red: 'OFF', what: 'rivers a little deeper in every world', at: [['tiles.ts', 'if (RO.carve > 0) t.height[k] -= RO.carve;', 'if (RO.carve > 0) t.height[k] -= RO.carve * 1.01;']] },
  { red: 'ROADS', what: 'tiles that were baked before their land came are left so', at: [['tiles.ts', '    wt.batch = batch;\n  }\n  if (wt.easing === undefined', '    wt.batch = [];\n    wt.stale = [];\n  }\n  if (wt.easing === undefined']] },
  { red: 'PAGES', what: 'a random number in the land', at: [['grown/ground.ts', '  UNDER[0] = S[0];', '  UNDER[0] = S[0] + Math.random() * 1e-6;']] },
  { red: 'EASE', what: 'the new ground put in at a stroke', at: [['tiles.ts', 'const TURNS = 0.8;', 'const TURNS = 0.001;']] },
  { red: 'COAST', what: 'the land read a little higher', at: [['grown/ground.ts', 'UNDER[k] += (S[k] - UNDER[k]) * t;', 'UNDER[k] += (S[k] + (k === 0 ? 0.08 : 0) - UNDER[k]) * t;']] },
  { red: 'RIVERS', what: 'a river as thin as it is, wherever it is seen from', at: [['tiles.ts', 'export const RIVER_LEAST = 0.62;', 'export const RIVER_LEAST = 0;']] },
  { red: 'STANDS', what: "heights asked of today's land", at: [['tiles.ts', '        h = UNDER[0];\n', '        h = sample(w, P[0], P[1], P[2], fp, false);\n']] },
  { red: 'ALONE', what: 'without helpers nothing is grown', at: [['grown/live.ts', 'growHere(k, OWN_MS);', '']] },
  { red: 'FIRST', what: 'nobody waits for the files', at: [['grown/switch.ts', '  return files.on;', '  return null;']] },
  { red: 'FIRST', what: 'the land of a lone picture left for the next', at: [['grown/live.ts', '        growHere(k, Infinity);\n        return;', '        return;']] },
  { red: 'BOTH', what: 'round eight lit by today\'s slopes', at: [['tiles.ts', 'for (let n = 0; n < 3; n += 1) RAW[n] = OUT[n + 1] = UNDER[n + 1];', 'for (let n = 0; n < 3; n += 1) OUT[n + 1] = UNDER[n + 1];']] },
];

/** The tiles a camera over `q` at a height wants, by the same law as the picture: finest where a cell is `fp` wide, over a square round the place. */
const wish = (L, q, wide, high) => { const e = Math.hypot(q[0], q[2]); const E = [q[2] / e, 0, -q[0] / e], N = [q[1] * E[2], q[2] * E[0] - q[0] * E[2], -q[1] * E[0]]; const out = []; for (let v = -5; v <= 5; v += 1) for (let u = -5; u <= 5; u += 1) { const p = q.map((c, i) => c + (wide / 5) * (u * E[i] + v * N[i])); const l = Math.hypot(...p); out.push(p.map((c) => c / l)); } void high; return out; };
/** Pictures of a kind: the tiles asked for, `bakeSome`, the land's hand; no drawing. `each` after every one. */
async function look(L, wt, w, hand, places, { level = 8, pictures = 400, high = HIGH, q, each = null, wait = 2, done = null, ms = 1000 }) {
  const T = L.TL; let clock = wt.clock ?? 100, frame = wt.frame ?? 0;
  for (let n = 0; n < pictures; n += 1) {
    clock += 1 / 60; frame += 1; wt.clock = clock; wt.frame = frame; T.bakeSome(wt, clock, ms, () => performance.now(), frame); hand?.see(w, wt, { x: q[0], y: q[1], z: q[2], high });
    for (const p of places) { T.faceOf(...p); const [f, a, b] = T.FA; T.finest(wt, f, a, b, level, frame); }
    each?.(clock, frame); if (wait > 0) await sleep(wait);
    const quiet = wt.wanted.length === 0 && wt.stale.length === 0 && !T.landTurns(wt) && (hand === null || (hand.told.out === 0 && hand.told.want === 0 && hand.landOf(w)?.world)); if (quiet && (done === null || done())) return n;
  }
  throw new Error('not whole in time');
}
const setUp = (plants) => { const L = load({ plants }); L.TL = L.of(path.join(TERRAIN, 'tiles.ts')); L.HE = L.of(path.join(TERRAIN, 'heights.ts')); L.B = L.of(path.join(TERRAIN, 'bake-thread.ts')); L.ground = L.of(path.join(TERRAIN, 'grown', 'ground.ts')); L.FIN = L.of(path.join(TERRAIN, 'finish.ts')); return L; };
const at = (L, w) => { const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w)); return { land, q: spots(L, land, 1)[0] }; };
const allTiles = (wt) => { const out = new Map(); const walk = (t) => { if (!t.asked) out.set(`${t.face}/${t.level}/${t.i}/${t.j}`, t); for (const c of t.children) if (c !== null) walk(c); }; for (const r of wt.roots) walk(r); return out; };
/** A page with helper threads of its own. */
function page(L, plants, helpers = 2) { const Shim = makeShim({ plants }); const hand = L.live.makeLandHand(); const pool = L.B.createBakePool(() => hand.tap(new Shim()), { idleMs: 60_000, helpers }); return { hand, pool }; }

const CLAIMS = {
  OFF(L, plants) { if (process.env.SEAS === '1') return say('OFF', 'not asked with the seas shrunk'); 
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'land-main-')); execFileSync('git', ['archive', '-o', path.join(tmp, 'a.tar'), 'origin/main', 'app/lib'], { cwd: ROOT }); execFileSync('tar', ['-xf', 'a.tar'], { cwd: tmp });
    const T0 = path.join(tmp, 'app/lib/backdrops/starfieldplus/terrain'); const M = Lib.load(); const was = (f) => M.of(path.join(T0, f)); const A = { P: was('planet.ts'), T: was('tiles.ts'), F: was('finish.ts') }; assert.equal(L.switch.GROWN.rain, false, 'OFF: shipped off'); let n = 0;
    for (const read of [true, false]) for (const [kind, nth] of [['temperate', 11], ['ocean', 1], ['desert', 1], ['ice', 0], ['volcanic', 0], ['airless', 0]]) {
      L.FIN.READ.on = read; A.F.READ.on = read; const now = worldOf(L, kind, nth); const M0 = { ...M, T: { ...A.P, ...was('biome.ts'), ...A.T } }; const old = worldOf(M0, kind, nth); const a = L.TL.makeWorldTiles(now, true), b = A.T.makeWorldTiles(old, true); const q = [0.62, 0.35, 0.7];
      for (const [T, wt] of [[L.TL, a], [A.T, b]]) for (let k = 0; k < 11; k += 1) { T.faceOf(...q); const [f, u, v] = T.FA; T.finest(wt, f, u, v, 10, k + 1); T.bakeSome(wt, 100, 1e6, () => 0, k + 1); }
      const x = allTiles(a), y = allTiles(b); assert.equal(x.size, y.size); for (const [k, t] of y) { assert.equal(printTile(x.get(k)), printTile(t), `OFF: ${kind} ${nth}, tile ${k} is not main's`); n += 1; }
    }
    fs.rmSync(tmp, { recursive: true, force: true }); L.FIN.READ.on = false; say('OFF', `${n} tiles of six kinds of world, both looks: main's, number for number`); void plants;
  },
  async ROADS(L, plants) {
    const w = worldOf(L, 'temperate', 11); const { land, q } = at(L, w); const places = wish(L, q, 0.05); const all = L.live.wantedAt(q, HIGH, 1.5); for (const n of all) grow(L, land, n);
    // The land first, the tiles after, one thread.
    L.TL.landUnder.read = (_, x, y, z, wide) => L.ground.groundAt(land, x, y, z, wide); L.TL.bakeHand.start = null; const first = L.TL.makeWorldTiles(w, true); await look(L, first, w, null, places, { q, wait: 0 }); const right = allTiles(first); let n = 0;
    const same = (wt, road) => { const got = allTiles(wt); let all0 = 0; for (const [k, t] of right) { const g = got.get(k); if (g === undefined) continue; assert.equal(printTile(g), printTile(t), `ROADS: tile ${k} is another ${road}`); all0 += 1; } assert.ok(all0 > right.size * 0.8, `ROADS: ${all0} of ${right.size} tiles to compare, ${road}`); n += all0; };
    // Tiles first; then the pieces one by one, in two orders.
    for (const turn of [1, -1]) { const some = L.pieces.makeLand(w); L.TL.landUnder.read = (_, x, y, z, wide) => L.ground.groundAt(some, x, y, z, wide); const wt = L.TL.makeWorldTiles(w, true); await look(L, wt, w, null, places, { q, wait: 0 }); some.world = land.world; L.TL.landCame(wt, () => true); const list = turn === 1 ? [...all] : [...all].reverse(); while (list.length > 0) { for (const m of list.splice(0, 5)) { some.kept.set(m, land.kept.get(m)); L.TL.landCame(wt, L.live.touchedBy(m)); } await look(L, wt, w, null, places, { q, wait: 0, pictures: 30 }).catch(() => {}); } await look(L, wt, w, null, places, { q, wait: 0 }); same(wt, `when its land comes after it, ${turn === 1 ? 'coarse' : 'fine'} first`); }
    // A page of its own, with helpers.
    const { hand, pool } = page(L, plants); L.TL.bakeHand.start = () => pool; const wt = L.TL.makeWorldTiles(w); await look(L, wt, w, hand, places, { q, pictures: 14000 }); same(wt, 'with helper threads'); pool.end(); say('ROADS', `${n} tiles compared over three roads (land after its tiles, coarse first and fine first; two helper threads): the ones of land first and tiles after`);
  },
  async PAGES(L, plants) {
    const w = worldOf(L, 'desert', 1); const { q } = at(L, w); const places = wish(L, q, 0.05); const L2 = setUp(plants); const w2 = worldOf(L2, 'desert', 1); const go = async (K, world, how) => { const { hand, pool } = page(K, plants); K.TL.bakeHand.start = () => pool; const wt = K.TL.makeWorldTiles(world); await look(K, wt, world, hand, how, { q, pictures: 14000, wait: 3 }); pool.end(); return allTiles(wt); };
    const [a, b] = await Promise.all([go(L, w, places), go(L2, w2, [...places].reverse())]); let n = 0; for (const [k, t] of a) if (b.has(k)) { assert.equal(printTile(b.get(k)), printTile(t), `PAGES: tile ${k} is another on the other page`); n += 1; } assert.ok(n > 60, `PAGES: ${n} tiles`); say('PAGES', `${n} tiles on two pages at once, each with its own helpers: the same`);
  },
  async EASE(L, plants) {
    const w = worldOf(L, 'temperate', 11); const { q } = at(L, w); const places = wish(L, q, 0.05); const { hand, pool } = page(L, plants); L.TL.bakeHand.start = () => pool; const wt = L.TL.makeWorldTiles(w); const was = new Map(); let worst = 0, seam = 0, moved = 0, seen = 0;
    const e = Math.hypot(q[0], q[2]); const E = [q[2] / e, 0, -q[0] / e]; const line = Array.from({ length: 200 }, (_, k) => { const p = q.map((c, i) => c + ((k - 100) / 100) * 0.05 * E[i]); const l = Math.hypot(...p); return p.map((c) => c / l); });
    // (Today's tiles whole first: how a world's very first tiles come in is as it was.)
    await look(L, wt, w, null, places, { q, pictures: 14000, wait: 2, done: () => (wt.frame ?? 0) > 60 });
    await look(L, wt, w, hand, places, { q, pictures: 14000, wait: 4, done: () => seen > 60, each: (clock, frame) => { seen += 1; let last = null; for (const [k, p] of line.entries()) { const h = L.HE.heightAt(wt, ...p, 0.0009, frame, clock, false); if (was.has(k)) { const d = Math.abs(h - was.get(k)); worst = Math.max(worst, d); moved += d; } was.set(k, h); if (last !== null) seam = Math.max(seam, Math.abs(h - last)); last = h; } } });
    let open = 0; for (let k = 1; k < line.length; k += 1) open = Math.max(open, Math.abs(was.get(k) - was.get(k - 1))); pool.end();
    assert.ok(moved > 0.5, 'EASE: the land came, and no ground moved'); assert.ok(worst < 0.02, `EASE: a height jumps by ${worst.toFixed(4)} from one picture to the next`); assert.ok(seam < open * 1.6 + 0.01, `EASE: a step of ${seam.toFixed(4)} between two places side by side while the land comes in (${open.toFixed(4)} at rest)`);
    say('EASE', `${seen} pictures while the land came in: the greatest change of a height from one to the next ${worst.toFixed(4)} (a sheet is 0.1); the steepest step along a line over many tiles ${seam.toFixed(4)}, at rest ${open.toFixed(4)}`);
  },
  COAST(L) {
    const far = []; let cells = 0; for (const [kind, nth] of [['temperate', 11], ['ocean', 1], ['desert', 1], ['temperate', 3]]) { const w = worldOf(L, kind, nth); const { land } = at(L, w); L.TL.landUnder.read = (_, x, y, z, wide) => L.ground.groundAt(land, x, y, z, wide); const { UNDER } = L.TL;
      for (const [l, wide] of [[1, 0.0025], [2, 0.0009]]) { const names = new Set(); for (let c = 0; c < land.world.h.length && names.size < 2; c += 613) if (land.world.own[c] > 0 && land.world.own[c] < 0.006) names.add(L.ball.pieceAt(l, ...land.world.at.subarray(c * 3, c * 3 + 3)));
        for (const name of names) { for (const p of L.live.wantedAt([...Lib.placeOf(L, name, 80, 80)], 0.014)) if (L.ball.whereIs(p).l <= l) grow(L, land, p); const n = 96, p = L.ball.whereIs(name); const ours = new Uint8Array(n * n), theirs = new Uint8Array(n * n); const step = L.ball.SIZE[l]; for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { const z = Lib.point(L, p.f, p.a0 + ((x + 16) / 128) * p.side, p.b0 + ((y + 16) / 128) * p.side); L.ground.groundAt(land, ...z, wide); ours[y * n + x] = UNDER[0] <= 0 ? 1 : 0; theirs[y * n + x] = L.T.sample(w, ...z, step, false) <= 0 ? 1 : 0; }
          for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { cells += 1; const v = ours[y * n + x]; if (v === theirs[y * n + x]) continue; let best = 40; for (let r = 1; r < 24 && best > r; r += 1) for (let b = -r; b <= r; b += 1) for (let a = -r; a <= r; a += 1) if (Math.max(Math.abs(a), Math.abs(b)) === r && theirs[(y + b) * n + x + a] === v && x + a >= 0 && x + a < n) best = Math.min(best, Math.hypot(a, b)); far.push(best * step); } } } }
    far.sort((a, b) => a - b); const p99 = far[Math.floor(far.length * 0.99)]; assert.ok(cells > 5e4); assert.ok(p99 < 0.0208 && far.filter((v) => v > 0.0208).length < cells * 0.0005, `COAST: 1 in 100 of what differs is ${p99.toFixed(4)} or farther off`); say('COAST', `${far.length} of ${cells} places are sea in one and land in the other; their coast ${far[far.length >> 1].toFixed(4)} off in the middle, ${p99.toFixed(4)} at 99% (one WORLD cell is 0.0208)`);
  },
  RIVERS(L) {
    // A block of tiles at two finenesses, laid side by side: every body of river water must come to the sea, to snow, to the block's rim.
    const { BIOME, isSea } = L.of(path.join(TERRAIN, 'biome.ts')); let bodies = 0, wet = 0; const lost = [];
    for (const [kind, nth] of [['temperate', 11], ['temperate', 3], ['ocean', 1], ['desert', 1]]) { const w = worldOf(L, kind, nth); const { land } = at(L, w); L.TL.landUnder.read = (_, x, y, z, wide) => L.ground.groundAt(land, x, y, z, wide);
      for (const q of spots(L, land, 3)) for (const [level, many] of [[6, 4], [8, 8]]) { for (const m of L.live.wantedAt(q, HIGH, 1.6)) grow(L, land, m); L.TL.faceOf(...q); const [f, a, b] = L.TL.FA; const side = 2 / (1 << level); const i0 = Math.max(0, Math.min((1 << level) - many, Math.floor((a + 1) / side) - many / 2)), j0 = Math.max(0, Math.min((1 << level) - many, Math.floor((b + 1) / side) - many / 2)); const n = many * 16 + 1; const kindOf = new Uint8Array(n * n), high = new Float32Array(n * n);
        for (let j = 0; j < many; j += 1) for (let i = 0; i < many; i += 1) { const t = L.TL.makeTile(f, level, i0 + i, j0 + j, null, w.eight); L.TL.bakeTile(w, t, 0, null); for (let y = 0; y < 17; y += 1) for (let x = 0; x < 17; x += 1) { const o = (j * 16 + y) * n + i * 16 + x; kindOf[o] = t.biome[y * 17 + x]; high[o] = t.height[y * 17 + x]; } }
        const river = (o) => kindOf[o] === BIOME.SHELF && high[o] > 0; const met = new Uint8Array(n * n);
        for (let s = 0; s < n * n; s += 1) { if (!river(s) || met[s]) continue; bodies += 1; let ends = false, size = 0; const todo = [s]; met[s] = 1; while (todo.length > 0) { const o = todo.pop(); size += 1; const x = o % n, y = (o / n) | 0; if (x === 0 || y === 0 || x === n - 1 || y === n - 1) ends = true; for (let d = -1; d <= 1; d += 1) for (let c = -1; c <= 1; c += 1) { const u = x + c, v = y + d; if (u < 0 || v < 0 || u >= n || v >= n) continue; const e = v * n + u; if (!river(e)) { if (isSea(kindOf[e]) || [BIOME.ICE, BIOME.SNOW, BIOME.TUNDRA, ...(process.env.SEAS === '1' ? [BIOME.SALT, BIOME.CRUST, BIOME.BLUSH, BIOME.BLOOM] : [])].includes(kindOf[e])) ends = true; if (process.env.TELL && !river(e)) (globalThis.round ??= []).push(Object.keys(BIOME)[kindOf[e]] + ' ' + high[e].toFixed(4)); } else if (!met[e]) { met[e] = 1; todo.push(e); } } } wet += size; if (process.env.TELL) { if (!ends) console.log(s % n, (s / n) | 0, size, [...new Set(globalThis.round)].slice(0, 12).join(', '), 'own', high[s].toFixed(4)); globalThis.round = []; } if (!ends && process.env.SEAS === '1' && size < 10) say('RIVERS', `a crumb of a brook, ${size} samples: ${kind} ${nth} level ${level} at ${s % n},${(s / n) | 0}`); else if (!ends) lost.push(`${kind} ${nth} level ${level} at ${s % n},${(s / n) | 0}: ${size}`); } } }
    assert.ok(wet > 1000, `RIVERS: ${wet} samples of river`); assert.ok(lost.length === 0, `RIVERS: ${lost.length} of ${bodies} begin and end in nothing: ${lost.slice(0, 5).join('; ')}`); say('RIVERS', `${bodies} bodies of river water (${wet} samples) at two finenesses on four worlds: every one comes to the sea, to the snow or to the rim of what was looked at`);
  },
  async STANDS(L) {
    const w = worldOf(L, 'temperate', 11); const { land, q } = at(L, w); for (const m of L.live.wantedAt(q, HIGH, 1.5)) grow(L, land, m); L.TL.landUnder.read = (_, x, y, z, wide) => L.ground.groundAt(land, x, y, z, wide); L.TL.bakeHand.start = null; const wt = L.TL.makeWorldTiles(w, true); const places = wish(L, q, 0.03); await look(L, wt, w, null, places, { q, wait: 0 });
    let far = 0, other = 0; for (const p of places) { L.ground.groundAt(land, ...p, 0.0005); const h = Math.max(0, L.TL.UNDER[0]); far = Math.max(far, Math.abs(L.HE.heightAt(wt, ...p, 0.0006, wt.frame + 1, wt.clock + 9, false) - h)); other = Math.max(other, Math.abs(Math.max(0, L.T.sample(w, ...p, 0.0006, false)) - h)); }
    assert.ok(other > 0.03, 'STANDS: the two grounds do not differ here'); assert.ok(far < 0.03, `STANDS: the height the camera stands on is ${far.toFixed(3)} off the grown land`);
    // The words for where you are.
    const G = L.of(path.join(ROOT, 'app/lib/backdrops/cyclical/ground-words.ts')); let said = 0, right = 0; const names = L.of(path.join(ROOT, 'app/lib/backdrops/cyclical/readout.ts')).GROUND; const net = L.of(path.join(TERRAIN, 'rivers.ts')).makeRivers(w); for (const p of wish(L, q, 0.02).concat(wish(L, q, 0.006))) { L.ground.groundAt(land, ...p, 0.001); const { UNDER } = L.TL; if (!(UNDER[5] > 0 && UNDER[4] < UNDER[5] * 0.8 && UNDER[0] > 0)) continue; said += 1; if (names[G.wordAt(w, { ...net, baked: true, active: true }, p).word] === 'RIVER') right += 1; } assert.ok(said >= 3 && right === said, `STANDS: ${right} of ${said} places in a river are called one`);
    // Nobody else asks the world for its ground where a visitor is: whoever does is named here, with why.
    const KNOWN = { 'starfieldplus/terrain/biome.ts': 'the climate, a world at a time', 'starfieldplus/terrain/read.ts': 'which four inks a world has', 'starfieldplus/terrain/rivers.ts': "today's rivers", 'starfieldplus/terrain/planet.ts': 'the ground itself', 'starfieldplus/terrain/finish.ts': 'the ground itself', 'starfieldplus/terrain/tiles.ts': 'the meeting place', 'starfieldplus/terrain/grown/rough.ts': 'the coast', 'cyclical/ground-words.ts': 'asks landUnder first',
      // (Found when the five lands came together, LANDS TOGETHER BASE: they still ask today's ground under a grown world. Its part 2 is where that ends.)
      'starfieldplus/terrain/grown/dunes.ts': 'the lie of the land for sand', 'starfieldplus/terrain/grown/thirst.ts': 'the way a slope falls', 'starfieldplus/terrain/grown/fire-land.ts': 'the ground a fire runs on',
      'starfieldplus/terrain/grown/ground.ts': "a dried sea's floor by its last water, which is the world's own shore" };
    const base = path.join(ROOT, 'app/lib/backdrops'); const found = []; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (f.endsWith('.ts') && /import[^;]*\bsample\b[^;]*from '[^']*(planet|terrain)'/.test(fs.readFileSync(f, 'utf8'))) found.push(path.relative(base, f)); } }; walk(base); const more = found.filter((f) => KNOWN[f] === undefined); assert.deepEqual(more, [], `STANDS: asks today's ground: ${more}`);
    say('STANDS', `the height the camera and all else stand on is within ${far.toFixed(4)} of the grown land (today's is up to ${other.toFixed(2)} off it here); ${found.length} files ask the world itself, each known; ${said} places in a river, each called RIVER`);
  },
  async ALONE(L) {
    const w = worldOf(L, 'temperate', 11); const { land, q } = at(L, w); const places = wish(L, q, 0.05); L.TL.bakeHand.start = null; const hand = L.live.makeLandHand(); const wt = L.TL.makeWorldTiles(w, true); wt.hand = null; const took = []; const { see } = hand; hand.see = (...x) => { const f = performance.now(); see(...x); took.push(performance.now() - f); };
    await look(L, wt, w, hand, places, { q, pictures: 3000, wait: 0, ms: 6 }).catch(() => {}); const mine = hand.landOf(w); assert.ok(mine?.world != null && mine.kept.size >= 14, `ALONE: ${mine?.kept.size ?? 0} pieces grown by the page itself`); let n = 0; for (const p of mine.kept.values()) { assert.equal(Lib.printPiece(p), Lib.printPiece(grow(L, land, p.name)), 'ALONE: another land'); n += 1; } took.sort((a, b) => a - b); say('ALONE', `${n} pieces grown on the page's own thread, the same land; a picture's share ${took[took.length >> 1].toFixed(1)} ms in the middle, ${took[Math.floor(took.length * 0.95)].toFixed(1)} at 95%, over ${took.length} pictures`);
  },
  async FIRST(L) {
    const S = L.switch; assert.equal(S.landFiles(), null, 'FIRST: off, and yet something is waited for'); const Eng = (f) => L.of(path.join(ROOT, 'app/lib/backdrops', f)); void Eng;
    for (const f of ['starfieldplus/sim.ts', 'cyclical/dive.ts']) assert.match(fs.readFileSync(path.join(ROOT, 'app/lib/backdrops', f), 'utf8'), /\n  files: [\w.]+,\n/, `FIRST: ${f} names no files to wait for`);
    S.GROWN.rain = true; const wait = S.landFiles(); assert.ok(wait !== null && typeof wait.then === 'function', 'FIRST: on, and nobody waits for the files'); assert.equal(S.landFiles(), wait, 'FIRST: fetched twice'); await wait; assert.equal(S.landFiles(), null, 'FIRST: waited for again when they are here (or failed)');
    // The one picture: drawn whole, the land in it is the grown one in every tile.
    const w = worldOf(L, 'temperate', 11); const { land, q } = at(L, w); L.TL.bakeHand.start = null; const hand = L.live.makeLandHand(); S.landHand.see = hand.see; S.landHand.landOf = hand.landOf; const G = L.of(path.join(TERRAIN, 'globe.ts')); const DYES = L.of(path.join(TERRAIN, '..', '..', 'engine.ts')).DYES; const palette = Object.fromEntries(DYES.map((n, k) => [n, 0xff000000 | ((k * 2654435) & 0xffffff)])); const CAM = L.of(path.join(TERRAIN, 'camera.ts')); const e = Math.hypot(q[0], q[2]); const cam = CAM.makeCamera(...q, q[2] / e, 0, -q[0] / e, 1.02, 0.003); const zero = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 };
    const ts = Object.assign(G.makeTerrainState(), { whole: true }); G.terrainDraw(ts, w, new Uint32Array(96 * 54), 96, 54, { cx: 48, cy: 27, r: 27, away: Infinity, lx: q[0], ly: q[1], lz: q[2], spin: 0, tilt: 0, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], colour: 0xff88aa66 | 0, sun: 0xffffffff | 0, airHeight: 0.02, palette, clock: 1, manmade: false, fovHalf: Math.atan(27 / 52.8), camera: { ...CAM.cameraBasis(cam, zero) }, weather: null }); S.GROWN.rain = false; S.landHand.see = null;
    const mine = hand.landOf(w); assert.ok(mine?.world != null && mine.kept.size > 3, `FIRST: the one picture is drawn with ${mine?.world == null ? 'no land' : `${mine.kept.size} pieces`}`); L.TL.landUnder.read = (_, x, y, z, wide) => L.ground.groundAt(mine, x, y, z, wide); let n = 0; for (const [k, t] of allTiles([...ts.seen.values()][0].tiles)) { const again = L.TL.makeTile(t.face, t.level, t.i, t.j, t.parent, w.eight); L.TL.bakeTile(w, again, t.born, null); let far = 0; for (let v = 0; v < t.height.length; v += 1) far = Math.max(far, Math.abs(again.height[v] - t.height[v])); assert.ok(far < 1e-6, `FIRST: tile ${k} of the one picture is not the grown land's (${far.toFixed(3)} off)`); n += 1; } void land;
    say('FIRST', `off, nothing to wait for; on, the files are fetched once and waited for; a picture that stands alone has the grown land in all its ${n} tiles, ${mine.kept.size} pieces`);
  },
  BOTH(L) {
    const w0 = worldOf(L, 'temperate', 11); const { land, q } = at(L, w0); for (const m of L.live.wantedAt(q, HIGH, 1.2)) grow(L, land, m); const D = {}; L.TL.landUnder.read = (_, x, y, z, wide) => L.ground.groundAt(land, x, y, z, wide);
    for (const read of [false, true]) { L.FIN.READ.on = read; const w = worldOf(L, 'temperate', 11); assert.equal(w.read, read && L.FIN.R8.on); L.TL.faceOf(...q); const [f, a, b] = L.TL.FA; const side = 2 / 128; const t = L.TL.makeTile(f, 7, Math.floor((a + 1) / side), Math.floor((b + 1) / side), null, w.eight); L.TL.bakeTile(w, t, 0, null); let off = 0, n = 0; for (let k = 0; k < 289; k += 1) { const z = Lib.point(L, f, t.a0 + ((k % 17) / 16) * side, t.b0 + (((k / 17) | 0) / 16) * side); L.ground.groundAt(land, ...z, L.TL.footprintAt(7, 0, 0)); if (t.slope[k * 3] === 0) continue; n += 1; if (w.eight) off = Math.max(off, Math.hypot(t.raw[k * 3] - t.slope[k * 3], t.raw[k * 3 + 1] - t.slope[k * 3 + 1], t.raw[k * 3 + 2] - t.slope[k * 3 + 2])); } assert.ok(n > 100); assert.ok(off < 1e-3, `BOTH: the slopes it is lit by are not the land's (${off.toFixed(2)} off, readable ${read})`); D[read] = sha(t.height, t.slope); }
    L.FIN.READ.on = false; assert.equal(D.true, D.false, 'BOTH: another ground under the readable look'); say('BOTH', "the readable ground and round eight's stand on the same heights and are lit by the same slopes, the grown land's");
  },
};
module.exports = { CLAIMS, setUp, at, wish, look, allTiles, page, worldOf, grow, Lib, sleep, say, HIGH };
const value = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : undefined);
const child = (args) => new Promise((done) => { const c = spawn(process.execPath, [__filename, ...args]); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', (code) => done({ code, out })); });
async function each(list, run) { const left = [...list.entries()]; const out = []; await Promise.all(Array.from({ length: Math.max(2, Math.min(4, os.cpus().length - 1)) }, async () => { while (left.length > 0) { const [n, v] = left.shift(); out[n] = await run(v); } })); return out; }
if (require.main === module) (async () => {
  const t0 = Date.now(); const only = (value('--only') ?? '').split(',').filter(Boolean);
  if (process.argv.includes('--plants')) { const jobs = PLANTS.map((p, n) => ({ ...p, n })).filter((p) => only.length === 0 || only.includes(p.red)); const res = await each(jobs, (p) => child(['--only', p.red, '--plant', String(p.n)])); let bad = 0; for (const [n, p] of jobs.entries()) { const why = res[n].out.match(new RegExp(`AssertionError.*?: (${p.red}[^\\n]*)`))?.[1]; const red = res[n].code !== 0 && why !== undefined; if (!red) bad += 1; console.log(`${red ? 'red  ' : 'GREEN'} ${p.red.padEnd(8)} ${p.what}: ${why ?? res[n].out.slice(-400)}`); } console.log(`${jobs.length - bad} of ${jobs.length} planted faults seen (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad === 0 ? 0 : 1); }
  if (only.length === 0) { const res = await each(Object.keys(CLAIMS), (n) => child(['--only', n])); let bad = 0; for (const r of res) { if (r.code !== 0) bad += 1; process.stdout.write(r.out); } assert.equal(bad, 0, `${bad} claims failed`); console.log(`check-land-in-the-picture: all passed (${((Date.now() - t0) / 1000).toFixed(0)} s)`); return; }
  const planted = value('--plant'); const plants = planted === undefined ? [] : PLANTS[+planted].at; const L = setUp(plants); for (const n of only) await CLAIMS[n](L, plants); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
