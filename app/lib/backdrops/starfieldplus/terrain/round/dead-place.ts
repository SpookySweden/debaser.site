/**
 * LAND WITHOUT WATER: WHERE ONE COMES DOWN. An even plain is the poorest place such a world has; what one saw from space was a rim. So whoever falls is taken, if he lets himself fall, to the foot of the greatest wall within reach that
 * the sun stands on, far enough off to see its top. It is looked for in the land itself, by a helper (some 60 ms), and decides nothing but where a camera goes.
 */
import { OUT, sample, type World } from '../planet';
import { METRES } from './dead-square';
import { RADIUS, dot, type Three } from './squares';

/** Where one stands, and which way one looks (both unit ways in the land's own frame); how high the wall is (metres). */
export type Stand = { at: Three; to: Three; wall: number };

/** How many places are looked at, how many of the steepest are walked over; a walk's step and half its length (metres). */
const LOOKED = 7000, WALKED = 70, PACE = 1000, HALF = 30;
/** The wall is seen under so much of a rise (its height to its distance), from so near and so far at the most (metres). */
const SEEN = 0.24, FROM = [2500, 11000] as const;

const unit = (v: readonly number[]): Three => { const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const along = (p: Three, d: Three, metres: number): Three => unit([p[0] + (d[0] * metres) / RADIUS, p[1] + (d[1] * metres) / RADIUS, p[2] + (d[2] * metres) / RADIUS]);

/** The best stand within `wide` (radians) of a place, with the sun toward `sun`; null: there is no wall worth it. */
export function standNear(w: World, at: Three, sun: Three, wide: number): Stand | null {
  const e = unit(Math.abs(at[1]) < 0.9 ? [at[2], 0, -at[0]] : [0, -at[2], at[1]]), n: Three = [at[1] * e[2] - at[2] * e[1], at[2] * e[0] - at[0] * e[2], at[0] * e[1] - at[1] * e[0]];
  const steep: { p: Three; d: Three; much: number }[] = [];
  for (let k = 0; k < LOOKED; k += 1) {
    const r = wide * Math.sqrt((k + 0.5) / LOOKED), a = k * 2.399963229728653, x = r * Math.cos(a), y = r * Math.sin(a), p = unit([0, 1, 2].map((c) => at[c] + e[c] * x + n[c] * y));
    sample(w, p[0], p[1], p[2], 8e-4, true); const l = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]); if (l <= 0) continue; const d: Three = [OUT[1] / l, OUT[2] / l, OUT[3] / l], high = dot(p, sun);
    // (A wall that faces the sun, and a sun that is up: 3 to 35 degrees is best, for such a world has a shape only then.)
    const flat = unit([0, 1, 2].map((c) => sun[c] - high * p[c])), lit = -dot(d, flat), day = high < -0.05 ? 0.25 : high < 0.05 ? 0.6 : high < 0.57 ? 1 : 0.7;
    steep.push({ p, d, much: l * day * (0.45 + 0.55 * Math.max(0, lit)) * (1 - (0.4 * r) / wide) });
  }
  steep.sort((a, b) => b.much - a.much);
  let best: Stand | null = null, most = 0; const h = new Float64Array(HALF * 2 + 1);
  for (const o of steep.slice(0, WALKED)) {
    for (let k = -HALF; k <= HALF; k += 1) { const q = along(o.p, o.d, k * PACE); h[k + HALF] = sample(w, q[0], q[1], q[2], 4e-5, false) * METRES; }
    // Its steepest seven kilometres; then down to where it begins and up to where it ends.
    let foot = 0, rise = -1; for (let k = 0; k + 7 < h.length; k += 1) if (h[k + 7] - h[k] > rise) { rise = h[k + 7] - h[k]; foot = k; }
    while (foot < h.length - 5 && h[foot + 1] - h[foot] < rise / 25) foot += 1; let top = foot; while (top < h.length - 1 && h[top + 1] > h[top] + rise / 40) top += 1;
    const wall = h[top] - h[foot], back = Math.min(FROM[1], Math.max(FROM[0], wall / SEEN)), from = Math.max(0, foot - Math.round(back / PACE)); if (wall < 250) continue;
    // Nothing in between may hide it, and one doesn't stand in a hole.
    const eye = h[from] + 2, up = (h[top] - eye) / ((top - from) * PACE); let hidden = false; for (let k = from + 1; k < foot; k += 1) if ((h[k] - eye) / ((k - from) * PACE) > up * 0.35) hidden = true; if (hidden || up <= 0.02) continue;
    const good = wall * (o.much / steep[0].much + 0.25); if (good <= most) continue; most = good;
    const p = along(o.p, o.d, (foot - HALF) * PACE - back), s: Three = [p[1] * o.d[2] - p[2] * o.d[1], p[2] * o.d[0] - p[0] * o.d[2], p[0] * o.d[1] - p[1] * o.d[0]], way = [0, 1, 2].map((c) => o.d[c] * 0.92 + s[c] * 0.39), m = way[0] * p[0] + way[1] * p[1] + way[2] * p[2];
    best = { at: p, to: unit(way.map((v, c) => v - m * p[c])), wall };
  }
  return best;
}
