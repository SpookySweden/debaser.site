/**
 * ROUND GROUND: a river's bed and banks as the function they are (METRE.md, 4), so that they are as sharp as whoever looks can see: `bedAt` and the finding of the nearest line, as `metre/lines.ts` and `metre/lists.ts` have them
 * (the check holds the two together). They stand here again because those files bring the whole of the land with them, and a page that only draws has no use for it.
 */
/** Numbers to a knot of METRE's lines: x, y, level, half, deep, turn, fall, water, next, up, bank, own. */
export const KNOT = 12;
/** METRE's layers over one of the drawer's squares: SIDE samples a side. `top`: the ground before a bed is cut in it; then metres of soil, sand and gravel on the rock; how sunny, how wet, and whether a river made it (0 to 1). `knots`: METRE's own lines, and
 *  its metric; sample (x, y) of the square is METRE's (x0 + x * per, y0 + y * per). */
export type Layers = { top: Float32Array; soil: Float32Array; sand: Float32Array; gravel: Float32Array; sun: Float32Array; wet: Float32Array; worn: Float32Array; knots: Float64Array; along: number; skew: number; over: number; x0: number; y0: number; per: number };
export const LAYERS = ['top', 'soil', 'sand', 'gravel', 'sun', 'wet', 'worn'] as const;

/** What was found: how far aside of the line (metres), half its width, its water's level, how deep, how sharply it turns. */
export const AT = { aside: 0, half: 0, level: 0, deep: 0, turn: 0 };
const smooth1 = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
function across(e: number, b: number): number {
  const straight = 1 - 1.25 * e * e, bend = e < 0.62 ? (e + 0.3) * 1.087 : 1 - (e - 0.62) * 0.9;
  return straight + (bend - straight) * smooth1(b * 1.4);
}
/** How high bed or bank stand there. */
export function bedAt(c: typeof AT): number {
  const b = Math.abs(c.turn), e = ((c.turn < 0 ? -1 : 1) * c.aside) / c.half, sharp = smooth1(b * 1.3);
  if (e > 1) { const d = (e - 1) * c.half; return c.level - c.deep * across(1, b) + (sharp < 0.3 ? d * 1.1 : Math.max(d * 1.25, (d - 0.42) * 6.5)); }
  if (e < -1) return c.level - c.deep * across(-1, b) + (-1 - e) * c.half * (1.1 + (0.26 - 1.1) * sharp);
  return c.level - c.deep * across(e, b);
}
const SQ = 16, MOST = 6, nets = new WeakMap<Float64Array, Map<number, number[]>>(), key = (a: number, b: number): number => (a + 4096) * 16384 + b + 4096;
/** The nearest line within six metres of its bank to (x, y) of METRE's samples, into `AT`; false: none. */
export function lineAt(N: Layers, x: number, y: number): boolean {
  const L = N.knots; let net = nets.get(L);
  if (net === undefined) {
    net = new Map(); const least = Math.min(N.along, N.over) * 0.85;
    for (let k = 0; k * KNOT < L.length; k += 1) { const o = k * KNOT; if (L[o + 8] < 0) continue; const q = L[o + 8] * KNOT, r = (Math.max(L[o + 3], L[q + 3]) + MOST) / least; for (let b = Math.floor((Math.min(L[o + 1], L[q + 1]) - r) / SQ); b <= Math.floor((Math.max(L[o + 1], L[q + 1]) + r) / SQ); b += 1) for (let a = Math.floor((Math.min(L[o], L[q]) - r) / SQ); a <= Math.floor((Math.max(L[o], L[q]) + r) / SQ); a += 1) { const s = net.get(key(a, b)); if (s === undefined) net.set(key(a, b), [k]); else s.push(k); } }
    nets.set(L, net);
  }
  const s = net.get(key(Math.floor(x / SQ), Math.floor(y / SQ))); if (s === undefined) return false;
  let best = MOST, bk = -1, bt = 0, bn = 0;
  for (const k of s) {
    const o = k * KNOT, q = L[o + 8] * KNOT, ux = N.along * (L[q] - L[o]) + N.skew * (L[q + 1] - L[o + 1]), uy = N.over * (L[q + 1] - L[o + 1]), px = N.along * (x - L[o]) + N.skew * (y - L[o + 1]), py = N.over * (y - L[o + 1]), l = ux * ux + uy * uy;
    const t = l > 1e-9 ? Math.min(1, Math.max(0, (px * ux + py * uy) / l)) : 0, ex = px - ux * t, ey = py - uy * t, d = Math.sqrt(ex * ex + ey * ey), half = L[o + 3] + (L[q + 9] === k ? (L[q + 3] - L[o + 3]) * t : 0);
    if (d - half < best) { best = d - half; bk = k; bt = t; bn = ux * ey - uy * ex > 0 ? d : -d; }
  }
  if (bk < 0) return false;
  const o = bk * KNOT, q = L[o + 8] * KNOT, own = L[q + 9] === bk, mix = (n: number): number => (own ? L[o + n] + (L[q + n] - L[o + n]) * bt : L[o + n]);
  AT.aside = bn; AT.half = mix(3); AT.deep = mix(4); AT.turn = mix(5); AT.level = L[o + 2] + (L[q + 2] - L[o + 2]) * bt;
  return true;
}
/** Into `h` the ground as it is seen, and into `cut` how deep a bed or bank goes under the old ground, `up` how high it lies over the water beside it (9: none there). */
export function dig(N: Layers, side: number, edge: number, h: Float32Array, cut: Float32Array, up: Float32Array): void {
  for (let r = 0; r < side; r += 1) for (let c = 0; c < side; c += 1) {
    const k = r * side + c, top = N.top[k]; h[k] = top; cut[k] = 0; up[k] = 9;
    if (N.knots.length === 0 || !lineAt(N, N.x0 + (c - edge) * N.per, N.y0 + (r - edge) * N.per)) continue;
    const bed = bedAt(AT); if (bed < top) { h[k] = bed; cut[k] = top - bed; }
    up[k] = h[k] - AT.level;
  }
}
