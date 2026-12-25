/**
 * THE GREAT SHADOW (docs/lanes/great-shadow/BRIEF.md): how far the eye opens to what lies in shade.
 *
 * Who stands in a hill's shade sees into it, for his eye has opened; who stands on lit ground sees the same shade darker. So the sky's light on the land counts for more, the more of the land round the eye lies in shade: `SHADED` times where all of it
 * does, `LIT` where none does. Where the sun falls the sky gets `LIT` in any case, and the sun's own light a share, `GOLD`, of what the sky was spared: else the sky's blue would wash the low sun's gold off the lit half (`opened` in shade-words.ts). The edge between the two stays where it is. One number a picture. (1.88 and not the 1.6 that level open shade would want: in a valley the land itself hides a part of the sky.) Which places lie in shade is told here on the thread, by walking the ladder's own heights toward the sun: nothing is asked of the card.
 */
import { CORE, EDGE, FACES, RADIUS, SIDE, dot, nameOf, type Square, type Three } from './squares';

export const SHADED = 1.88, LIT = 1.1;
export const GOLD = 0.4;
/** Places asked, how far round the eye they lie (metres; from higher up as far as it is high), how many of them in a picture; seconds the eye takes. */
const PLACES = 16, ROUND = 500, TURN = 2, SECONDS = 1;
/** The levels a walk reads its heights from: near the place, and farther along. */
const CLOSE = [6, 5, 4, 3] as const, ALONG = [5, 4, 3] as const;
type Get = (l: number, f: number, i: number, j: number) => Square | null;

/** The ladder's square of a level that a place lies in (`p`: any length), and where in it, in samples. */
export function squareAt(l: number, p: Three): { f: number; i: number; j: number; u: number; v: number; name: string } {
  let f = 0, top = -1e99; for (let k = 0; k < 6; k += 1) { const d = dot(p, FACES[k]); if (d > top) { top = d; f = k; } }
  const F = FACES[f], t = 4 ** l, a = (((p[0] * F[3] + p[1] * F[4] + p[2] * F[5]) / top + 1) / 2) * t, b = (((p[0] * F[6] + p[1] * F[7] + p[2] * F[8]) / top + 1) / 2) * t, i = Math.min(t - 1, Math.max(0, Math.floor(a))), j = Math.min(t - 1, Math.max(0, Math.floor(b)));
  return { f, i, j, u: (a - i) * CORE + EDGE, v: (b - j) * CORE + EDGE, name: nameOf(l, f, i, j) };
}
/** The ground's height there, out of the first of these levels that has come; null: none has. */
export function groundAt(get: Get, p: Three, levels: readonly number[]): number | null {
  for (const l of levels) { const q = squareAt(l, p), S = get(l, q.f, q.i, q.j); if (S === null) continue; const c = Math.min(SIDE - 2, Math.floor(q.u)), r = Math.min(SIDE - 2, Math.floor(q.v)), x = q.u - c, y = q.v - r, k = r * SIDE + c; return (S.h[k] * (1 - x) + S.h[k + 1] * x) * (1 - y) + (S.h[k + SIDE] * (1 - x) + S.h[k + SIDE + 1] * x) * y; }
  return null;
}
/** Does the land take the sun from a man's height over that place (a unit way)? `sun`: toward it, in the ball's ways. */
export function inShade(get: Get, p: Three, sun: Three, tall = 1): boolean | null {
  const h = groundAt(get, p, CLOSE); if (h === null) return null; const r = RADIUS + h * tall + 2, q: Three = [0, 0, 0];
  for (let s = 60; s < 24_000; s *= 1.22) { for (let c = 0; c < 3; c += 1) q[c] = p[c] * r + sun[c] * s; const l = Math.sqrt(dot(q, q)), g = groundAt(get, q, s < 700 ? CLOSE : ALONG); if (g !== null && g * tall > l - RADIUS) return true; if (l - RADIUS > 9000 * tall) break; }
  return false;
}

export class Opening {
  /** What the sky's light is taken times. */
  now = 1;
  /** What share of the places round the eye lies in shade. */
  share = 0;
  private readonly dark = new Float32Array(PLACES); private next = 0; private begun = false;
  /** One picture's share: `at` the eye (metres from the world's middle), `dt` seconds since the last. */
  step(get: Get, at: Three, sun: Three, dt: number, up = 0, tall = 1): void {
    const l = Math.hypot(at[0], at[2]) || 1e-9, r = Math.sqrt(dot(at, at)), e: Three = [at[2] / l, 0, -at[0] / l], u: Three = [at[0] / r, at[1] / r, at[2] / r], n: Three = [u[1] * e[2], u[2] * e[0] - u[0] * e[2], -u[1] * e[0]], turn = this.begun ? TURN : PLACES; let some = false;
    for (let k = 0; k < turn; k += 1) { const w = this.next, a = w * 2.399963, d = (Math.max(ROUND, up) * Math.sqrt((w + 0.5) / PLACES)) / RADIUS, x = d * Math.cos(a), y = d * Math.sin(a), s = inShade(get, [u[0] + x * e[0] + y * n[0], u[1] + y * n[1], u[2] + x * e[2] + y * n[2]].map((v) => v / Math.sqrt(1 + d * d)) as Three, sun, tall); this.next = (w + 1) % PLACES; if (s === null) continue; some = true; this.dark[w] = s ? 1 : 0; }
    if (!some && !this.begun) return; let sum = 0; for (const v of this.dark) sum += v; this.share = sum / PLACES;
    // (Under the ground's edge the sun has set for everybody: what the eye does at night isn't told here.)
    const day = Math.min(1, Math.max(0, (dot(sun, u) + 0.12) / 0.1)), want = 1 + (LIT - 1 + (SHADED - LIT) * this.share) * day; if (!this.begun) { this.begun = true; this.now = want; return; }
    const most = ((SHADED - LIT) * dt) / SECONDS; this.now += Math.min(most, Math.max(-most, want - this.now));
  }
}
