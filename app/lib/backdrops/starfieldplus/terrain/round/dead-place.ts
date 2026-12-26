/**
 * LAND WITHOUT WATER: WHERE ONE COMES DOWN. An even plain is the poorest place such a world has; what one saw from space was a rim. So whoever falls is taken, if he lets himself fall, to the foot of the greatest wall within reach that
 * the sun stands on, far enough off to see its top. It is looked for in the land itself, by a helper (some 60 ms), and decides nothing but where a camera goes.
 */
import { OUT, RELIEF, sample, type World } from '../planet';
import { PAST } from '../past';
import { METRES } from './dead-square';
import { holesNear, type Hole } from './dead-stones';
import { RADIUS, dot, type Three } from './squares';

/** Where one stands, and which way one looks (both unit ways in the land's own frame); how high the wall is (metres). */
export type Stand = { at: Three; to: Three; wall: number; /** What it was chosen for, and how much of the picture's ground lies in shade (0 to 1). */ why?: 'wall' | 'hole' | 'shore'; dark?: number; /** Whether the sun reaches it when one comes. */ lit?: boolean };

/** How many places are looked at, how many of the steepest are walked over; a walk's step and half its length (metres). */
const SHORES = 14, LOOKED = 6000, WALKED = 34, PACE = 1000, HALF = 42;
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
/** Whether a place lies under a dry world's water. */
const drowned = (w: World, p: Three): boolean => w.hasSea && sample(w, p[0], p[1], p[2], 1e-5, false) < 0;
/** ...and whether water lies before one there, some hundred metres to a few thousand off. */
const overWater = (w: World, p: Three, to: Three): boolean => w.hasSea && [250, 700, 1600, 3500].some((far) => drowned(w, along(p, to, far)));
const ROUND = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]] as const;

/** HOW A PLACE LOOKS THE WAY ONE LOOKS: rays through sixty degrees ahead, out to 300 km, over the round ball. Degrees: the highest of the middle third, from the highest to the lowest of it all, and at how many distances (near, middle, far)
 * something stands up before what lies behind it. */
function skyline(w: World, p: Three, to: Three): { top: number; spread: number; depths: number } {
  const eye = sample(w, p[0], p[1], p[2], 1e-6, false) * METRES + 1.7, side: Three = [p[1] * to[2] - p[2] * to[1], p[2] * to[0] - p[0] * to[2], p[0] * to[1] - p[1] * to[0]]; let top = -9, high = -9, low = 99; const at = [0, 0, 0];
  for (let k = 0; k < RAYS.length; k += 1) {
    const [c, s] = RAYS[k], d: Three = [to[0] * c + side[0] * s, to[1] * c + side[1] * s, to[2] * c + side[2] * s]; let most = -9;
    for (let far = 110; far < 3.2e5; far *= 1.55) { const q = along(p, d, far), up = ((sample(w, q[0], q[1], q[2], (far * 0.05) / RADIUS, false) * METRES - eye - (far * far) / (2 * RADIUS)) / far) * 57.3; if (up > most) { if (up > most + 0.25 && up > 0.15) at[far < 1000 ? 0 : far < 40000 ? 1 : 2] += 1; most = up; } }
    if (k > 2 && k < RAYS.length - 3) top = Math.max(top, most); high = Math.max(high, most); low = Math.min(low, most);
  }
  return { top, spread: high - low, depths: at.filter((n) => n > 1).length };
}
/** Cosines and sines of sixty degrees in nine rays. */
const RAYS = [-30, -22.5, -15, -7.5, 0, 7.5, 15, 22.5, 30].map((a) => [Math.cos(a / 57.29578), Math.sin(a / 57.29578)] as const);
/** Whether the sun reaches a place: nothing toward it stands higher than it does. */
function inSun(w: World, p: Three, sun: Three): boolean {
  const high = dot(p, sun); if (high <= 0.01) return false; const flat = unit([sun[0] - high * p[0], sun[1] - high * p[1], sun[2] - high * p[2]]), eye = sample(w, p[0], p[1], p[2], 1e-6, false) * METRES, up = high / Math.sqrt(1 - high * high);
  for (let far = 50; far < 1.2e5; far *= 1.4) { const q = along(p, flat, far); if ((sample(w, q[0], q[1], q[2], (far * 0.05) / RADIUS, false) * METRES - eye - (far * far) / (2 * RADIUS)) / far > up) return false; }
  return true;
}
/** HOW LIGHT THE GROUND LIES AT ONE'S FEET (0.35 to 1): the sun may stand high enough, and yet a slope that leans away from it is as dark as its own shades. What the ground gets here and a little ahead, wherever it is turned, against level ground under a sun of
 * some fifteen degrees; and none so steeply lit that it shows no shade. */
function groundIn(w: World, p: Three, to: Three, sun: Three): number {
  let sum = 0; for (const [far, wide] of [[0, 12], [25, 12], [70, 25], [180, 50]]) { const q = along(p, to, far); sample(w, q[0], q[1], q[2], wide / RADIUS, true); const a = [0, 1, 2].map((c) => q[c] - OUT[c + 1] * RELIEF), l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); sum += Math.max(0, (a[0] * sun[0] + a[1] * sun[1] + a[2] * sun[2]) / l) / 4; }
  return sum < 0.27 ? 0.35 + 0.65 * (sum / 0.27) ** 2 : sum < 0.48 ? 1 : Math.max(0.6, 1 - 1.5 * (sum - 0.48));
}
/** HOW MUCH OF THE GROUND ONE SEES LIES IN SHADE (0 to 1): what each stretch of five rays takes of the picture, from twenty degrees down to the skyline, and whether the sun reaches it or it is turned away from it. */
function inShade(w: World, p: Three, to: Three, sun: Three): number {
  const eye = sample(w, p[0], p[1], p[2], 1e-6, false) * METRES + 1.7, side: Three = [p[1] * to[2] - p[2] * to[1], p[2] * to[0] - p[0] * to[2], p[0] * to[1] - p[1] * to[0]]; let all = 0, dark = 0;
  for (let k = 0; k < RAYS.length; k += 2) {
    const [c, s] = RAYS[k], d: Three = [to[0] * c + side[0] * s, to[1] * c + side[1] * s, to[2] * c + side[2] * s]; let most = -20;
    for (let far = 6; far < 1.2e5; far *= 1.9) { const q = along(p, d, far), up = ((sample(w, q[0], q[1], q[2], (far * 0.05) / RADIUS, false) * METRES - eye - (far * far) / (2 * RADIUS)) / far) * 57.3; if (up <= most) continue; const part = up - most; most = up; all += part; if (!inSun(w, q, sun)) dark += part; }
  }
  return all > 0 ? dark / all : 0;
}
/** ...between a quarter and a half is best: one great piece of blue beside land in the light. */
const SHADES = (dark: number): number => (dark < 0.22 ? 0.4 + 2.7 * dark : dark <= 0.5 ? 1 : Math.max(0.4, 1 - 2.2 * (dark - 0.5)));

/** A YOUNG HOLE of 200 to 800 m across the best of those near a place, for one who looks `to`: its rim before one, the wall behind it. One stands on what it threw out, 1.8 of its radii from its middle. */
const HOLES = [10, 12] as const, REACHED = 7000;
function holeBy(w: World, p: Three): Hole | null {
  if (w.past === undefined || !w.past.dead) return null; let best: Hole | null = null, much = 0, s = 6.6; for (let k = 0; k < HOLES[0]; k += 1) s *= 1.9;
  for (let layer = HOLES[0]; layer <= HOLES[1]; layer += 1, s *= 1.9) holesNear(w.past, layer, p[0], p[1], p[2], Math.min(9, Math.ceil((REACHED * s) / RADIUS)), (h) => { const r = h.r * RADIUS; if (r < 100 || r > 420) return; const far = Math.sqrt((h.x - p[0]) ** 2 + (h.y - p[1]) ** 2 + (h.z - p[2]) ** 2) * RADIUS, m = (h.young - 0.8) * (1 - (0.5 * far) / REACHED) * Math.min(1, r / 200); if (far < REACHED && m > much) { much = m; best = h; } });
  return best;
}
/** THE GREAT SCARPS ARE THE STRAIGHTEST THINGS THERE ARE, pieces and all: whether a wall belongs to one. */
const ofScarp = (w: World, p: Three): boolean => w.past?.list.some((e) => e.what === 'scarp' && e.reach > 0.05 && Math.abs(dot(p, [e.px, e.py, e.pz])) < 0.004 && dot(p, [e.x, e.y, e.z]) > 1 - e.reach * e.reach * 0.6) ?? false;

/** HOW GOOD A HEIGHT OF THE SUN IS (its sine): 12 to 25 degrees best of all: shades still two to five times as long as what throws them, and the ground in the light so much lighter than they are that any eye parts the two. Under seven they
 * lie close together; a high sun shows no form; by night one sees the least, and nothing there is worth a place by day, however steep. */
const SUNS = (high: number): number => (high < -0.03 ? 0.02 : high < 0.06 ? 0.1 : high < BEST[0] ? 0.1 + 0.9 * ((high - 0.06) / (BEST[0] - 0.06)) ** 2 : high <= BEST[1] ? 1 : Math.max(0.25, 1 - (high - BEST[1]) * 5));
/** (From 14.5 to 22, not 12 to 25: where the sun will be is told ahead, and comes out some degrees less as often as more.) */
const BEST = [0.25, 0.375] as const;
/** What counts of it: the hour one gets there, and the one when one has looked round for a good while (on the ground the sun goes on by some seven degrees a minute). */
const NOW = 0.6, LIT = [0.15, 0.75, 1] as const;

/** The best stand within `wide` (radians) of a place, with the sun toward `sun` when one gets there and toward `later` when one has looked round: so a morning is better than an evening. Null: there is no wall worth it. */
export function standNear(w: World, at: Three, sun: Three, wide: number, later: Three = sun): Stand | null {
  /** 2: in the light when one gets there and when one has looked round; 1: only at first; 0: not then. */
  const litAt = (p: Three): number => (!inSun(w, p, sun) ? 0 : inSun(w, p, later) ? 2 : 1);
  const light_ = (p: Three): number => NOW * SUNS(dot(p, sun)) + (1 - NOW) * SUNS(dot(p, later));
  const e = unit(Math.abs(at[1]) < 0.9 ? [at[2], 0, -at[0]] : [0, -at[2], at[1]]), n: Three = [at[1] * e[2] - at[2] * e[1], at[2] * e[0] - at[0] * e[2], at[0] * e[1] - at[1] * e[0]];
  const steep: { p: Three; d: Three; much: number }[] = [], low: { p: Three; d: Three; much: number }[] = [];
  for (let k = 0; k < LOOKED; k += 1) {
    // (So far round the ball: laid on the flat ground at one's feet 77 degrees came to 53, and from the night's middle the day was out of reach.)
    const r = wide * Math.sqrt((k + 0.5) / LOOKED), a = k * 2.399963229728653, off = Math.tan(r), x = off * Math.cos(a), y = off * Math.sin(a), p = unit([0, 1, 2].map((c) => at[c] + e[c] * x + n[c] * y)), z = sample(w, p[0], p[1], p[2], 8e-4, true); const l = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]); if (l <= 0) continue;
    const d: Three = [OUT[1] / l, OUT[2] / l, OUT[3] / l], high = dot(p, sun), flat = unit([0, 1, 2].map((c) => sun[c] - high * p[c])), across = dot(d, flat);
    if (w.hasSea && z > 0 && z < 0.06) low.push({ p, d, much: light_(p) * (1 - (0.4 * r) / wide) }); if (w.hasSea && z < 0) continue;
    // (LIT FROM ALONG IT, or a little from behind: then each spur throws its shade over the next, and the wall its own over the floor. Straight on is the flattest light there is; from right behind all of it is dark.)
    steep.push({ p, d, much: l * light_(p) * (across > 0.8 ? 0.6 : across < -0.6 ? 0.55 : 1) * (1 - (0.4 * r) / wide) });
  }
  steep.sort((a, b) => b.much - a.much);
  const found: (Stand & { good: number })[] = [], h = new Float64Array(HALF * 2 + 1);
  for (const o of steep.slice(0, WALKED)) {
    for (let k = -HALF; k <= HALF; k += 1) { const q = along(o.p, o.d, k * PACE); h[k + HALF] = sample(w, q[0], q[1], q[2], 4e-5, false) * METRES; }
    // Its steepest seven kilometres; then down to where it begins and up to where it ends.
    let foot = 0, rise = -1; for (let k = 0; k + 7 < h.length; k += 1) if (h[k + 7] - h[k] > rise) { rise = h[k + 7] - h[k]; foot = k; }
    while (foot < h.length - 5 && h[foot + 1] - h[foot] < rise / 25) foot += 1; let top = foot; while (top < h.length - 1 && h[top + 1] > h[top] + rise / 40) top += 1;
    const wall = h[top] - h[foot]; if (wall < 250) continue; const back = Math.min(FROM[1], Math.max(FROM[0], wall / SEEN)), s: Three = [o.p[1] * o.d[2] - o.p[2] * o.d[1], o.p[2] * o.d[0] - o.p[0] * o.d[2], o.p[0] * o.d[1] - o.p[1] * o.d[0]];
    // The open place nearest to where one would stand, a little nearer or farther or aside; and in the light, just outside the great shade, if there is one.
    let p: Three | null = null, light = 0; for (let k = 0; k < 26 && light < 2; k += 1) { const q = along(along(o.p, o.d, (foot - HALF) * PACE - back * (1 + (((k * 7) % 11) - 4) * 0.12)), s, (((k * 5) % 9) - 4) * 0.25 * back); if (drowned(w, q) || !open(w, q, o.d, s)) continue; const lit = litAt(q); if (p === null || lit > light) { p = q; light = lit; } }
    if (p === null) continue; const foot_ = p, hole = holeBy(w, p), scarp = ofScarp(w, o.p) ? 0.85 : 1;
    sample(w, p[0], p[1], p[2], 1e-5, true); const shore = PAST[4] > 0 && w.past !== undefined;
    for (const turn of [-ASIDE, ASIDE]) for (const by of hole === null ? [null] : [null, hole]) {
      const flatten = (v: readonly number[], q: Three): Three => { const m = v[0] * q[0] + v[1] * q[1] + v[2] * q[2]; return unit(v.map((x, c) => x - m * q[c])); }, way = [0, 1, 2].map((c) => o.d[c] * TOWARD + s[c] * turn); let at_ = foot_, lit = light;
      // (Before the hole, a little to one side, so that its rim goes up beside what lies behind.)
      if (by !== null) { const m: Three = [by.x, by.y, by.z], t = flatten(way, m), r = by.r * RADIUS, b: Three = [m[1] * t[2] - m[2] * t[1], m[2] * t[0] - m[0] * t[2], m[0] * t[1] - m[1] * t[0]]; at_ = along(along(m, t, -1.75 * r), b, turn > 0 ? 0.35 * r : -0.35 * r); lit = litAt(at_); if (lit === 0) continue; }
      const to = flatten(way, at_), high = dot(at_, sun), flat = unit([0, 1, 2].map((c) => sun[c] - high * at_[c])), ahead = dot(to, flat), sky = skyline(w, at_, to);
      // (Eight degrees of wall and more, five from the highest to the lowest, something near, something far; the sun from the side. Best round a young hole, where blocks say how large all is; then where a flood ends.)
      const good = (Math.min(12, sky.top) / 8 + Math.min(8, sky.spread) / 7 + sky.depths * 0.35) * light_(at_) * LIT[lit] * (Math.abs(ahead - 0.3) < 0.55 ? 1.2 : 0.85) * (sky.top > 16 ? 0.7 : 1) * scarp * Math.min(1.3, 0.7 + wall / 4000) * (by !== null ? 1.2 : shore ? 1.15 : 1) * groundIn(w, at_, to, sun) * (overWater(w, at_, to) ? 1.35 : 1); found.push({ at: at_, to, wall, why: by !== null ? 'hole' : shore ? 'shore' : 'wall', lit: lit > 0, good });
    }
  }
  // A DRY WORLD'S LAKE is the best of its places: one stands some way up from the water, looking along the shore with the lake to one side.
  if (w.hasSea) { let many = 0; for (const o of low.sort((a, b) => b.much - a.much)) {
    if (many >= SHORES) break; let wet: Three | null = null, dry = o.p; for (let far = 400; far < 90000; far *= 1.6) { const q = along(o.p, o.d, -far); if (drowned(w, q)) { wet = q; break; } dry = q; } if (wet === null) continue; many += 1;
    for (let k = 0; k < 18; k += 1) { const m = unit([wet[0] + dry[0], wet[1] + dry[1], wet[2] + dry[2]]); if (drowned(w, m)) wet = m; else dry = m; }
    const e_ = dry, d = o.d, s: Three = [e_[1] * d[2] - e_[2] * d[1], e_[2] * d[0] - e_[0] * d[2], e_[0] * d[1] - e_[1] * d[0]];
    for (const back of [35, 140]) { const at_ = along(dry, d, back); if (drowned(w, at_) || inSun(w, at_, sun) === false) continue; for (const turn of [-1, 1]) {
      const way = [0, 1, 2].map((c) => -0.42 * d[c] + turn * 0.9 * s[c]), m = way[0] * at_[0] + way[1] * at_[1] + way[2] * at_[2], to = unit(way.map((v, c) => v - m * at_[c])), sky = skyline(w, at_, to); if (!overWater(w, at_, to)) continue;
      found.push({ at: at_, to, wall: Math.max(0, sky.top * 100), why: 'shore', lit: true, good: (1 + Math.min(12, sky.top) / 8 + Math.min(8, sky.spread) / 7 + sky.depths * 0.35) * light_(at_) * groundIn(w, at_, to, sun) * 1.6 });
    } }
  } }
  // (How it is shaded takes longest to say: it is asked of the sixteen best alone.)
  found.sort((a, b) => b.good - a.good); let best: Stand | null = null, most = 0;
  for (const o of found.slice(0, 16)) { const dark = 0.5 * (inShade(w, o.at, o.to, sun) + inShade(w, o.at, o.to, later)), good = o.good * SHADES(dark); if (good > most) { most = good; best = { at: o.at, to: o.to, wall: o.wall, why: o.why, dark, lit: o.lit }; } }
  return best;
}
