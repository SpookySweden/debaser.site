// THE NEW GROUND: the faults planted in the net, each in memory only (Temp/terrain-readable/lib.cjs `load`): every one must be seen red (Temp/check-new-ground.cjs).
const N = 'ground-net.ts';
module.exports = {
  // The patches in order from the place under the camera, not from where the picture's columns run from. (Not flown by the check any more: a column's open gap heals it, the three flights come out the same.)
  'order from under us': [[N, 'const x = M[0] + t * M[6], y = M[1] + t * M[7], z = M[2] + t * M[8];', 'const x = M[0] + t * 0, y = M[1], z = M[2];']],
  // The cube's faces in order from under us (the ice world at 1.05, where two meet near by).
  'faces from under us': [[N, 'FACE_NEAR[n] = cn;', 'FACE_NEAR[n] = M[0] * f[0] + M[1] * f[1] + M[2] * f[2];']],
  // A column's gap closed for good by whatever comes first (a line through sea and land from orbit).
  'gap closed at once': [[N, '  if (gapEnd[x] - gapTop[x] >= end - top) return;', '  if (x >= 0) return;'], [N, '  if (x > 0 && rowOf[x - 1] < r) return px[i - 1];', '  if (x >= 0) return ink;']],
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
  'rings back': [[N, 'const ink = inkFor(what, k, what === 0 ? PLAIN : tint, shaded, sun);', 'const ink = inkFor(what, k, what === 0 ? Math.max(0, Math.min(9, (z / 0.12 + 1) | 0)) : tint, shaded, sun);']],
  'not asked ahead': [[N, 'const AHEAD = 0.3;', 'const AHEAD = 0;']],
  // NOT A FAULT, A MEASUREMENT (FEEDBACK.md, B's point 6): great steps, one to every 0.36 of height, only where the land falls (slope 2.1, whole at 3.6) and from 2.5 cells tall on (whole at 5). By whole patches, without their lip, foot or peaks: for the clock and the count, not for the eye.
  'great steps': [
    [N, 'const stand = above ? 0 : tStand[n], flat = stand <= 0;', 'const stand = above ? 0 : smooth((b.broad[p] * m + b.upBroad[p] * (1 - m) - 2.1) / 1.5) * smooth((0.36 * tTall[n] - 2.5) / 2.5), flat = stand <= 0;'],
    [N, '  if (!flat && (how !== 1 || b.lake[p] > 0)) {', '  if (flat && !flat) {'],
    [N, 'const thin = flat ? SMOOTH : POWER[whole + 20];', 'const thin = flat ? SMOOTH : 0.36;'],
    [N, 'const rise = flat ? 0 :', 'const rise = flat ? 0 : 1 > 0 ? 1 :'],
    [N, 'const stepped = (): boolean => !GROUND.light || GROUND.steps;', 'const stepped = (): boolean => true;'],
    [N, '  if (stepped()) return one > 1;', ''],
  ],
  // The land's light read off the tile's own fine slope.
  'light read finely': [[N, 'const LIGHT_UP = 1;', 'const LIGHT_UP = -1;'], [N, 'const LIGHT_FINEST = 6;', 'const LIGHT_FINEST = 14;']],
  // The night by a switch.
  'night by a switch': [[N, 'const dark = starIn > 0 ? blend(nightPal[kind], starPal[kind * stars + (tone < stars ? tone : stars - 1)], starIn) : nightPal[kind];', 'const dark = starIn > 0 ? starPal[kind * stars + (tone < stars ? tone : stars - 1)] : nightPal[kind];']],
};
