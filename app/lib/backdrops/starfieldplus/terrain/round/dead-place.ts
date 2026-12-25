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
const LOOKED = 6000, WALKED = 34, PACE = 1000, HALF = 42;
/** SO FAR OFF THAT IT STANDS SOME TEN DEGREES UP: that is six times its height; no nearer and no farther than so (metres). Nearer it fills the view and loses its top, farther it lies flat. */
const SEEN = 0.17, FROM = [2500, 28000] as const;
/** AND ONE LOOKS ALONG IT, so much aside of straight at it (its sine, and what is left for the wall): it comes from high and near on one side and runs away low and far on the other. That gives depth where no air does. */
const ASIDE = 0.68, TOWARD = 0.733;

const unit = (v: readonly number[]): Three => { const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const along = (p: Three, d: Three, metres: number): Three => unit([p[0] + (d[0] * metres) / RADIUS, p[1] + (d[1] * metres) / RADIUS, p[2] + (d[2] * metres) / RADIUS]);

/** Whether a place is open ground: no hole one would stand in, no slope, for so far round (metres). */
function open(w: World, p: Three, e: Three, n: Three): boolean {
  const z = sample(w, p[0], p[1], p[2], 2e-6, false) * METRES;
  for (const far of [60, 180, 500, 1400]) {
    let low = Infinity, high = -Infinity, sum = 0;
    for (let k = 0; k < 8; k += 1) { const q = along(along(p, e, far * ROUND[k][0]), n, far * ROUND[k][1]), h = sample(w, q[0], q[1], q[2], (far / 8) / RADIUS, false) * METRES; sum += h / 8; low = Math.min(low, h); high = Math.max(high, h); }
    if (sum - z > 0.02 * far || high - low > 0.16 * far) return false;
  }
  return true;
}
const ROUND = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]] as const;

/** HOW A PLACE LOOKS THE WAY ONE LOOKS: rays through sixty degrees ahead, out to 300 km, over the round ball. Degrees: the highest of the middle third, from the highest to the lowest of it all, and at how many distances (near, middle, far)
 * something stands up before what lies behind it. */
function skyline(w: World, p: Three, to: Three): { top: number; spread: number; depths: number } {
  const eye = sample(w, p[0], p[1], p[2], 1e-6, false) * METRES + 1.7, side: Three = [p[1] * to[2] - p[2] * to[1], p[2] * to[0] - p[0] * to[2], p[0] * to[1] - p[1] * to[0]]; let top = -9, high = -9, low = 99; const at = [0, 0, 0];
  for (let k = 0; k < RAYS.length; k += 1) {
    const [c, s] = RAYS[k], d: Three = [to[0] * c + side[0] * s, to[1] * c + side[1] * s, to[2] * c + side[2] * s]; let most = -9;
    for (let far = 260; far < 3.2e5; far *= 1.55) { const q = along(p, d, far), up = ((sample(w, q[0], q[1], q[2], (far * 0.05) / RADIUS, false) * METRES - eye - (far * far) / (2 * RADIUS)) / far) * 57.3; if (up > most) { if (up > most + 0.25 && up > 0.15) at[far < 1500 ? 0 : far < 40000 ? 1 : 2] += 1; most = up; } }
    if (k > 2 && k < RAYS.length - 3) top = Math.max(top, most); high = Math.max(high, most); low = Math.min(low, most);
  }
  return { top, spread: high - low, depths: at.filter((n) => n > 1).length };
}
/** Cosines and sines of sixty degrees in nine rays. */
const RAYS = [-30, -22.5, -15, -7.5, 0, 7.5, 15, 22.5, 30].map((a) => [Math.cos(a / 57.29578), Math.sin(a / 57.29578)] as const);
/** Whether the sun reaches a place: nothing toward it stands higher than it does. */
function inSun(w: World, p: Three, sun: Three): boolean {
  const high = dot(p, sun); if (high <= 0.01) return false; const flat = unit([sun[0] - high * p[0], sun[1] - high * p[1], sun[2] - high * p[2]]), eye = sample(w, p[0], p[1], p[2], 1e-6, false) * METRES, up = high / Math.sqrt(1 - high * high);
  for (let far = 150; far < 1.2e5; far *= 1.4) { const q = along(p, flat, far); if ((sample(w, q[0], q[1], q[2], (far * 0.05) / RADIUS, false) * METRES - eye - (far * far) / (2 * RADIUS)) / far > up) return false; }
  return true;
}
/** How good a height of the sun is (its sine): 5 to 12 degrees best of all, for then every swell throws a shade; a high sun shows no form, and by night one sees the least. */
const SUNS = (high: number): number => (high < -0.03 ? 0.2 : high < 0.06 ? 0.5 : high < 0.25 ? 1 : high < 0.5 ? 1 - (high - 0.25) * 1.4 : 0.62);

/** The best stand within `wide` (radians) of a place, with the sun toward `sun` when one gets there and toward `later` when one has looked round: so a morning is better than an evening. Null: there is no wall worth it. */
export function standNear(w: World, at: Three, sun: Three, wide: number, later: Three = sun): Stand | null {
  const light_ = (p: Three): number => 0.55 * SUNS(dot(p, sun)) + 0.45 * SUNS(dot(p, later));
  const e = unit(Math.abs(at[1]) < 0.9 ? [at[2], 0, -at[0]] : [0, -at[2], at[1]]), n: Three = [at[1] * e[2] - at[2] * e[1], at[2] * e[0] - at[0] * e[2], at[0] * e[1] - at[1] * e[0]];
  const steep: { p: Three; d: Three; much: number }[] = [];
  for (let k = 0; k < LOOKED; k += 1) {
    const r = wide * Math.sqrt((k + 0.5) / LOOKED), a = k * 2.399963229728653, x = r * Math.cos(a), y = r * Math.sin(a), p = unit([0, 1, 2].map((c) => at[c] + e[c] * x + n[c] * y)); sample(w, p[0], p[1], p[2], 8e-4, true); const l = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]); if (l <= 0) continue;
    const d: Three = [OUT[1] / l, OUT[2] / l, OUT[3] / l], high = dot(p, sun), flat = unit([0, 1, 2].map((c) => sun[c] - high * p[c])), across = dot(d, flat);
    // (LIT FROM ALONG IT, or a little from before: then each spur throws its shade over the next. Straight on is the flattest light there is, and from behind it is dark.)
    steep.push({ p, d, much: l * light_(p) * (across > 0.35 ? 0.4 : across < -0.75 ? 0.7 : 1) * (1 - (0.4 * r) / wide) });
  }
  steep.sort((a, b) => b.much - a.much);
  let best: Stand | null = null, most = 0; const h = new Float64Array(HALF * 2 + 1);
  for (const o of steep.slice(0, WALKED)) {
    for (let k = -HALF; k <= HALF; k += 1) { const q = along(o.p, o.d, k * PACE); h[k + HALF] = sample(w, q[0], q[1], q[2], 4e-5, false) * METRES; }
    // Its steepest seven kilometres; then down to where it begins and up to where it ends.
    let foot = 0, rise = -1; for (let k = 0; k + 7 < h.length; k += 1) if (h[k + 7] - h[k] > rise) { rise = h[k + 7] - h[k]; foot = k; }
    while (foot < h.length - 5 && h[foot + 1] - h[foot] < rise / 25) foot += 1; let top = foot; while (top < h.length - 1 && h[top + 1] > h[top] + rise / 40) top += 1;
    const wall = h[top] - h[foot]; if (wall < 250) continue; const back = Math.min(FROM[1], Math.max(FROM[0], wall / SEEN)), s: Three = [o.p[1] * o.d[2] - o.p[2] * o.d[1], o.p[2] * o.d[0] - o.p[0] * o.d[2], o.p[0] * o.d[1] - o.p[1] * o.d[0]];
    // The open place nearest to where one would stand, a little nearer or farther or aside; and in the light, just outside the great shade, if there is one.
    let p: Three | null = null, light = false; for (let k = 0; k < 26 && !light; k += 1) { const q = along(along(o.p, o.d, (foot - HALF) * PACE - back * (1 + (((k * 7) % 11) - 5) * 0.08)), s, (((k * 5) % 9) - 4) * 0.25 * back); if (!open(w, q, o.d, s)) continue; const lit = inSun(w, q, sun); if (p === null || lit) p = q; light = lit; }
    if (p === null) continue; const at_ = p;
    for (const turn of [-ASIDE, ASIDE]) {
      const way = [0, 1, 2].map((c) => o.d[c] * TOWARD + s[c] * turn), m = way[0] * at_[0] + way[1] * at_[1] + way[2] * at_[2], to = unit(way.map((v, c) => v - m * at_[c])), high = dot(at_, sun), flat = unit([0, 1, 2].map((c) => sun[c] - high * at_[c])), ahead = dot(to, flat), sky = skyline(w, at_, to);
      // (Eight degrees of wall and more, five from the highest to the lowest, something near, something far; the sun from the side.)
      const good = (Math.min(12, sky.top) / 8 + Math.min(8, sky.spread) / 7 + sky.depths * 0.35) * light_(at_) * (light ? 1.25 : 1) * (Math.abs(ahead + 0.1) < 0.55 ? 1.2 : 0.85) * (sky.top > 16 ? 0.7 : 1); if (good > most) { most = good; best = { at: at_, to, wall }; }
    }
  }
  return best;
}
