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

/**
 * Crumbs in a square of `side` x `side` tiles from (i0, j0), laid together as one picture, so a patch over the edge between two tiles is one patch.
 * `land`: its samples that aren't water; `bad`: those in a patch of life (one kind, corners touching) of fewer than `small` samples. A patch that
 * reaches the square's own edge may go on beyond it and isn't counted as one.
 */
function crumbs(L, g, face, level, i0, j0, side, small) {
  const B = L.T.BIOME;
  const living = new Set([B.GRASS, B.SAVANNA, B.HOT_DESERT, B.COLD_DESERT, B.FOREST, B.BOREAL, B.JUNGLE, B.WETLAND, B.TUNDRA]);
  const steps = L.TL.TILE - 1;
  const n = side * steps + 1;
  const kinds = new Uint8Array(n * n);
  for (let j = 0; j < side; j += 1) for (let i = 0; i < side; i += 1) {
    const { biome } = g.tile(face, level, i0 + i, j0 + j);
    for (let y = 0; y <= steps; y += 1) for (let x = 0; x <= steps; x += 1) kinds[(j * steps + y) * n + i * steps + x] = biome[y * (steps + 1) + x];
  }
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

module.exports = { grower, crumbs };
