/**
 * OVER THE CROWNS (docs/lanes/over-the-crowns/BRIEF.md), the lists: which trees stand on a square of level 8, for whoever draws them from afar. They are METRE's own (`Stands.trees`), the very ones `things-made.ts` grows branch by branch close by:
 * the same place, height, width, kind and number. Nothing is strewn here, and nothing is left out but what lies on the ground.
 */
import { CORE, EDGE, FACES, RADIUS, SIDE, dot, facePoint, type Square, type Three } from './squares';

/** Numbers a tree: east and north in the frame (metres), the ground's height there, how high it is; how wide (its crown's half), its kind (4 more: dead and standing; 8 more: the country calls the wood there needle wood), its own number (24 bits), how high the crown begins (a share). */
export const EACH = 8;
/** The frame all places are told in: a unit way and its east and north. Places are where the way to them goes through the plane there, in metres. */
export type Frame = readonly [Three, Three, Three];
export const frameAt = (q: Three): Frame => { const l = Math.hypot(q[0], q[2]), e: Three = [q[2] / l, 0, -q[0] / l]; return [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]], [q[0], q[1], q[2]]]; };
/** Where a crown begins, as a share of its tree's height, by kind: counted on 244 grown trees (`Temp/over-the-crowns/shape.cjs`). */
export const FROM = [0.24, 0.42, 0.25, 0.45] as const;

export type Crowns = { rows: Float32Array; n: number; /** The box round them in the frame: middle, half its width; the lowest foot and the highest top; the widest crown. */ x: number; y: number; r: number; lo: number; hi: number; wide: number; /** Half how wide each is: they lie by that, the widest first, so whoever draws takes only those a form is for. */ wides: Float32Array };
/** The trees whose foot stands in the square itself. Its margin's are the neighbour's: none stands twice. */
export function crownsOf(S: Square, F: Frame): Crowns {
  const T = S.stands?.trees, side = 2 / 4 ** S.l, P: Three = [0, 0, 0], own = FACES[S.f], out = new Float32Array(((T?.length ?? 0) / 10) * EACH); let n = 0, lo = 1e9, hi = -1e9, wide = 0;
  const at = (u: number, v: number): [number, number] => { const a = -1 + (S.i + u / CORE) * side, b = -1 + (S.j + v / CORE) * side; for (let c = 0; c < 3; c += 1) P[c] = own[c] + a * own[3 + c] + b * own[6 + c]; const d = dot(P, F[2]); return [(dot(P, F[0]) / d) * RADIUS, (dot(P, F[1]) / d) * RADIUS]; };
  const high = (u: number, v: number): number => { const x = Math.min(SIDE - 1.001, Math.max(0, u + EDGE)), y = Math.min(SIDE - 1.001, Math.max(0, v + EDGE)), c = x | 0, r = y | 0, s = x - c, t = y - r, k = r * SIDE + c; return (S.h[k] * (1 - s) + S.h[k + 1] * s) * (1 - t) + (S.h[k + SIDE] * (1 - s) + S.h[k + SIDE + 1] * s) * t; };
  /** What the country calls the wood there (`countryOf`); where it says nothing, the tree itself. */
  const { calm } = S, needle = (u: number, v: number, kind: number): boolean => (calm === undefined ? kind === 2 : calm[(Math.min(SIDE - 1, Math.round(v + EDGE)) * SIDE + Math.min(SIDE - 1, Math.round(u + EDGE))) * 4 + 1] > 127);
  if (T !== undefined) for (let k = 0; k < T.length; k += 10) {
    const u = T[k] - 16, v = T[k + 1] - 16; if (u < 0 || v < 0 || u >= CORE || v >= CORE || T[k + 7] === 2) continue; const [x, y] = at(u, v), z = high(u, v), o = n * EACH;
    out[o] = x; out[o + 1] = y; out[o + 2] = z; out[o + 3] = T[k + 3]; out[o + 4] = T[k + 4]; out[o + 5] = T[k + 6] + (T[k + 7] > 0 ? 4 : 0) + (needle(u, v, T[k + 6]) ? 8 : 0); out[o + 6] = T[k + 9] % 16777213; out[o + 7] = FROM[T[k + 6]] ?? 0.3; n += 1; if (z < lo) lo = z; if (z + T[k + 3] > hi) hi = z + T[k + 3]; if (T[k + 4] > wide) wide = T[k + 4];
  }
  const order = Array.from({ length: n }, (_, k) => k).sort((a, b) => out[b * EACH + 4] - out[a * EACH + 4] || a - b), rows = new Float32Array(n * EACH); order.forEach((from, k) => rows.set(out.subarray(from * EACH, (from + 1) * EACH), k * EACH));
  const [mx, my] = at(CORE / 2, CORE / 2), [cx, cy] = at(0, 0), [dx, dy] = at(CORE, 0); return { rows, wides: Float32Array.from(order, (k) => out[k * EACH + 4]), n, x: mx, y: my, r: Math.max(Math.hypot(cx - mx, cy - my), Math.hypot(dx - mx, dy - my)) + wide, lo, hi, wide };
}
/** The squares of level 8 round a place of the frame, each with how far its middle is, the nearest first. */
export function squaresRound(F: Frame, x: number, y: number, reach: number): { name: string; f: number; i: number; j: number; far: number }[] {
  const t = 65536, half = (RADIUS / t) * 1.02, P: Three = [0, 0, 0], out: { name: string; f: number; i: number; j: number; far: number }[] = [], p = [0, 1, 2].map((c) => F[2][c] + (F[0][c] * x + F[1][c] * y) / RADIUS) as Three;
  for (let f = 0; f < 6; f += 1) {
    const G = FACES[f], d = p[0] * G[0] + p[1] * G[1] + p[2] * G[2]; if (d < 0.5) continue; const a = (p[0] * G[3] + p[1] * G[4] + p[2] * G[5]) / d, b = (p[0] * G[6] + p[1] * G[7] + p[2] * G[8]) / d, m = 1 + a * a + b * b; if (Math.max(Math.abs(a), Math.abs(b)) > 1 + (3 * reach) / RADIUS) continue;
    const w = ((reach / RADIUS) * m * t) / 2 + 1, i0 = Math.max(0, Math.floor(((a + 1) / 2) * t - w)), i1 = Math.min(t - 1, Math.floor(((a + 1) / 2) * t + w)), j0 = Math.max(0, Math.floor(((b + 1) / 2) * t - w)), j1 = Math.min(t - 1, Math.floor(((b + 1) / 2) * t + w));
    for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) { facePoint(f, -1 + (2 * i + 1) / t, -1 + (2 * j + 1) / t, P); const u = dot(P, F[2]), far = Math.hypot((dot(P, F[0]) / u) * RADIUS - x, (dot(P, F[1]) / u) * RADIUS - y); if (far - half < reach) out.push({ name: `8/${f}/${i}/${j}`, f, i, j, far }); }
  }
  return out.sort((q, r) => q.far - r.far);
}
