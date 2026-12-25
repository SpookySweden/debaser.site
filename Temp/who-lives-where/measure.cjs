// WHO LIVES WHERE's measure (written again 2026-12-23, BRIEF-2: the first one never left its machine). Nothing here judges: it bakes the site's own
// tiles with the site's own `bakeTile` and reads them. Used by Temp/check-who-lives-where.cjs.

/** Tiles kept at once (about 8 KB each); past it the longest kept go. */
const MOST = 6000;

/**
 * A world's ground as the page would hold it: `tile(face, level, i, j)` baked, its parents before it (a child reads its parent's slope), and
 * `at(x, y, z, level)`: the kind of ground at the sample nearest to a point, on the tiles `level` deep.
 */
function grower(L, w, net) {
  const { bakeTile, makeTile, faceOf, FA, TILE } = L.TL;
  const kept = new Map();
  const tile = (face, level, i, j) => {
    const key = `${face}:${level}:${i}:${j}`;
    const had = kept.get(key);
    if (had !== undefined) return had;
    const t = makeTile(face, level, i, j, level > 0 ? tile(face, level - 1, i >> 1, j >> 1) : null, w.eight);
    bakeTile(w, t, 0, net);
    if (kept.size >= MOST) kept.delete(kept.keys().next().value);
    kept.set(key, t);
    return t;
  };
  const at = (x, y, z, level) => {
    faceOf(x, y, z);
    const [face, a, b] = FA;
    const n = 1 << level;
    const steps = TILE - 1;
    // (The sample's place on the whole face, then the tile that holds it: a point on a tile's edge may come out a hair to either side.)
    const [gi, gj] = [a, b].map((v) => Math.min(n * steps, Math.max(0, Math.round(((v + 1) / 2) * n * steps))));
    const [i, j] = [gi, gj].map((g) => Math.min(n - 1, Math.floor(g / steps)));
    return tile(face, level, i, j).biome[(gj - j * steps) * TILE + gi - i * steps];
  };
  return { tile, at };
}

/** The crumbs in one picture of `n` x `n` kinds of ground: a patch (one kind of life, corners touching) of fewer than `small` samples. One that reaches the picture's edge may go on beyond it and isn't counted. */
function count(L, kinds, n, small) {
  const B = L.T.BIOME;
  const living = new Set([B.GRASS, B.SAVANNA, B.HOT_DESERT, B.COLD_DESERT, B.FOREST, B.BOREAL, B.JUNGLE, B.WETLAND, B.TUNDRA, ...(L.G_BELTS ?? []).map((r) => r[0])]);
  const seen = new Uint8Array(n * n);
  let [land, bad] = [0, 0];
  for (let s = 0; s < n * n; s += 1) {
    if (!L.T.isSea(kinds[s])) land += 1;
    if (seen[s] === 1 || !living.has(kinds[s])) continue;
    seen[s] = 1;
    const patch = [s];
    let edge = false;
    for (let k = 0; k < patch.length; k += 1) {
      const x = patch[k] % n;
      const y = (patch[k] - x) / n;
      if (x === 0 || y === 0 || x === n - 1 || y === n - 1) edge = true;
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
        if (x + dx < 0 || y + dy < 0 || x + dx >= n || y + dy >= n) continue;
        const c = (y + dy) * n + x + dx;
        if (seen[c] === 1 || kinds[c] !== kinds[s]) continue;
        seen[c] = 1;
        patch.push(c);
      }
    }
    if (!edge && patch.length < small) bad += patch.length;
  }
  return { land, bad };
}

/**
 * Crumbs in a square of `side` x `side` tiles from (i0, j0), TILE BY TILE, as life.ts `tidy` sweeps them: `land` samples that aren't water, `bad` those
 * in crumbs, with or without other life beside them (the sweep can only mend those with). BLIND TO THE SEAMS: `tidy` leaves whatever reaches a tile's
 * edge, as those samples are the neighbour's too, and so does this. `laid` sees them, and finds more than the check's limits allow:
 * docs/lanes/who-lives-where/REPORT-2.md. (`node Temp/who-lives-where/measure.cjs` prints both.)
 */
function crumbs(L, g, face, level, i0, j0, side, small) {
  let [land, bad] = [0, 0];
  for (let j = 0; j < side; j += 1) for (let i = 0; i < side; i += 1) {
    const r = count(L, g.tile(face, level, i0 + i, j0 + j).biome, L.TL.TILE, small);
    land += r.land;
    bad += r.bad;
  }
  return { land, bad };
}

/** The same square laid together as one picture, so a patch over the edge between two tiles is one patch, and counted. */
function laid(L, g, face, level, i0, j0, side, small) {
  const steps = L.TL.TILE - 1;
  const n = side * steps + 1;
  const kinds = new Uint8Array(n * n);
  for (let j = 0; j < side; j += 1) for (let i = 0; i < side; i += 1) {
    const { biome } = g.tile(face, level, i0 + i, j0 + j);
    for (let y = 0; y <= steps; y += 1) for (let x = 0; x <= steps; x += 1) kinds[(j * steps + y) * n + i * steps + x] = biome[y * (steps + 1) + x];
  }
  return count(L, kinds, n, small);
}

module.exports = { grower, crumbs, laid };

if (require.main === module) {
  const { load, worldOf } = require('../terrain-readable/lib.cjs');
  const { places } = require('./places.cjs');
  const L = load();
  L.LIFE.GROWN.on = true;
  // (The check's own worlds and squares.)
  const worlds = [['temperate', 0], ['temperate', 1], ['ocean', 0]].map(([kind, nth]) => { const { w } = worldOf(L, kind, nth); return grower(L, w, places(L, w).net); });
  for (const level of [3, 5, 7]) {
    const said = [crumbs, laid].map((of) => {
      let [land, bad] = [0, 0];
      const n = 1 << level;
      for (const g of worlds) for (let f = 0; f < 6; f += 1) { const r = level === 3 ? of(L, g, f, 3, 0, 0, 8, L.LIFE.CRUMB) : of(L, g, f, level, (n >> 1) - 2, n >> 2, 4, L.LIFE.CRUMB); land += r.land; bad += r.bad; }
      return `${((100 * bad) / land).toFixed(2)}% of ${land}`;
    });
    console.log(`tiles ${level} deep: crumbs tile by tile ${said[0]}, laid together ${said[1]}`);
  }
}
