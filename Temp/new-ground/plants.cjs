// THE NEW GROUND: the faults planted in the net, each in memory only (Temp/terrain-readable/lib.cjs `load`): every one must be seen red (Temp/check-new-ground.cjs).
const N = 'ground-net.ts';
module.exports = {
  // The patches in order from the place under the camera, not from where the picture's columns run from. (Not flown by the check any more: a column's open gap heals it, the three flights come out the same.)
  'order from under us': [[N, 'const x = M[0] + t * M[6], y = M[1] + t * M[7], z = M[2] + t * M[8];', 'const x = M[0] + t * 0, y = M[1], z = M[2];']],
  // The cube's faces in order from under us (the ice world at 1.05, where two meet near by).
  'faces from under us': [[N, 'FACE_NEAR[n] = cn;', 'FACE_NEAR[n] = M[0] * f[0] + M[1] * f[1] + M[2] * f[2];']],
  // A column's gap closed for good by whatever comes first (a line through sea and land from orbit).
  'gap closed at once': [[N, '  if (gapEnd[x] >= 0 && gapEnd[x] - gapTop[x] >= end - top) {', '  if (x >= 0) return;\n  if (gapEnd[x] >= 0 && gapEnd[x] - gapTop[x] >= end - top) {'], [N, '  if (x > 0 && rowOf[x - 1] < r) return px[i - 1];', '  if (x >= 0) return ink;']],
  // A wall's light by where it stands on the screen.
  'light by the screen': [[N, 'PATCH.tone = Math.round((b.tone[p] * m + b.upTone[p] * (1 - m)) * 8);', 'PATCH.tone = ((((((x * M[3] + y * M[4] + z * M[5]) / (x * M[9] + y * M[10] + z * M[11])) * M[12] + M[13]) / 24) | 0) & 1) * 16 - 8;']],
  // A new edge leaves an old one and walks to its place (paper's `split`).
  'split back': [
    [N, 'snip(B, n, HEIGHT, s * thin, 1, ROOM[deep])', 'snip(B, n, HEIGHT, (s - (s & 1) * (1 - (globalThis as any).RISES)) * thin, 1, ROOM[deep])'],
    [N, 'snip(B, n, HEIGHT, (s + 1) * thin, 0, ROOM[deep + 1])', 'snip(B, n, HEIGHT, (s + 1 - ((s + 1) & 1) * (1 - (globalThis as any).RISES)) * thin, 0, ROOM[deep + 1])'],
    [N, '  const key = mq |', '  (globalThis as any).RISES = 0.02 + 0.98 * (1 - (L - whole));\n  if (wide === 2) b.key[p] = -1;\n  const key = mq |'],
  ],
  // One map in the other's place at once.
  'maps swapped at once': [[N, 'const m = smooth((tL[n] - level - 0.2) / 0.6);', 'const m = tL[n] - level > 0.5 ? 1 : 0;']],
  // The light's crumbs left lying.
  'crumbs left': [[N, '    if (whole && n <= most) for', '    if (whole && n < 0) for']],
  // A tone to every so much of height: the rings back.
  'rings back': [[N, 'const ink = inkFor(what, k, what === 0 ? PLAIN : tint, shaded, sun);', 'const ink = inkFor(what, k, what === 0 ? Math.max(0, Math.min(9, (z / 0.12 + 1) | 0)) : tint, shaded, sun);'],
    // (With D a sheet's ink goes by its kind alone: the tone must be let in again too.)
    [N, 'if (kind < BIOMES * 2) return inks[kind];', 'if (kind < BIOMES * 2) return C.blend(inks[kind], 0xff000000, (((at / PARTS) | 0) % TINTS) * 0.06);']],
  'not asked ahead': [[N, 'const AHEAD = 0.3;', 'const AHEAD = 0;']],
  // C. A great step stands by how tall it is SEEN, and where the ground's own map happens to be fine enough: cliffs sink into the plain as one comes down toward them.
  'steps by the slant': [[N, 'smooth((cells - GREAT_NONE) / (GREAT_WHOLE - GREAT_NONE)) : 0;', 'smooth((GREAT * tTall[n] - 2.5) / 2.5) * smooth((tL[n] - 5.6) / 0.6) : 0;'], [N, 'if (GROUND.great && GROUND.light) tL[n] = Math.max(', 'if (n < 0) tL[n] = Math.max(']],
  // C. Each map by its own samples alone: past its edges it knows nothing, and two tiles say two things of the wall they share.
  'maps alone': [['ground-great.ts', 'const x = i - REACH, y = j - REACH;', 'const x = Math.min(TILE - 1, Math.max(0, i - REACH)), y = Math.min(TILE - 1, Math.max(0, j - REACH));']],
  // C. A step wherever a height is passed, on level ground too. (Since D2: every wall as tall as a whole step, whatever the land does.)
  'steps everywhere': [['ground-great.ts', '    up = Math.min(1, (up * TO_HEIGHTS) / half, (0.85 * high) / half);', '    up = 1;'], ['ground-great.ts', '    down = Math.min(1, (down * TO_HEIGHTS) / half, (-0.85 * low) / half);', '    down = 1;']],
  // D2. Every wall as tall as a whole step, however little the land climbs there; and cut off at its ends.
  'every wall whole': [['ground-great.ts', '    up = Math.min(1, (up * TO_HEIGHTS) / half, (0.85 * high) / half);', '    up = up > 0 ? 1 : 0;'], ['ground-great.ts', '    down = Math.min(1, (down * TO_HEIGHTS) / half, (-0.85 * low) / half);', '    down = down > 0 ? 1 : 0;']],
  'ends cut off': [['ground-great.ts', 'const least = smooth(0.3, 0.6, (up + down) / 2)', 'const least = ((up + down) / 2 > 0.6 ? 1 / Math.max(up, down) : 0)']],
  // D2. One block for all the rock: its bands run on from end to end.
  'no joints': [['ground-great.ts', 'const n = 170,', 'const n = 0.5,']],
  // D2. Grass and wood on ground as steep as rock.
  'grass on cliffs': [['ground-kinds.ts', 'const HOLDS = 16;', 'const HOLDS = 1e9;']],
  // D2. The list's broad maps from the land asked broadly, and nothing held from one to the next.
  'broad maps ask by themselves': [['ground-kinds.ts', '  sides(full, n);\n  // 2. THE BROADER MAPS', '  sides(full, n);\n  for (let l = 0; l < LISTED; l += 1) for (let f = 0; f < 6; f += 1) for (let j = 0; j < 2 ** l; j += 1) for (let i = 0; i < 2 ** l; i += 1) { const c = makeTile(f, l, i, j, null, w.eight); bakeTile(w, c, 0, net); for (let y = 0; y < TILE; y += 1) for (let x = 0; x < TILE; x += 1) raw[l][f][(j * steps + y) * across(l) + i * steps + x] = c.biome[y * TILE + x]; }\n  if (raw.length > 0) return { maps: raw, shown: raw };\n  // 2. THE BROADER MAPS']],
  // D2. Each broad map asks the land by itself again, and none holds to the one over it.
  'no list': [['ground-kinds.ts', 'const list = wt.listing?.list ?? null, {', 'const list = null as List | null, {'], ['ground-kinds.ts', 'SETTLE.on ? (wt.listing?.list ?? null) : null', '(null as List | null)']],
  // D. Fresh water one blue for every world, whatever its leaves.
  'one water for all': [['ground-inks.ts', 'fresh: at(FRESH, best)', 'fresh: FRESH']],
  // D. Every world's leaves as under our own sun.
  'one sun for all': [['ground-inks.ts', 'const h = Math.min(1, Math.max(SUNS[0].heat, heat));', 'const h = 0.4 + 0 * heat;']],
  // The land's light read off the tile's own fine slope.
  'light read finely': [[N, 'const LIGHT_UP = 1;', 'const LIGHT_UP = -1;'], [N, 'const LIGHT_FINEST = 6;', 'const LIGHT_FINEST = 14;']],
  // The night by a switch.
  'night by a switch': [[N, 'const dark = starIn > 0 ? blend(nightPal[kind], starPal[kind * stars + (tone < stars ? tone : stars - 1)], starIn) : nightPal[kind];', 'const dark = starIn > 0 ? starPal[kind * stars + (tone < stars ? tone : stars - 1)] : nightPal[kind];']],
};
