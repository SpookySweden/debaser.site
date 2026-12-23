import { seeded, type StarSystem, type Vec } from '../starfieldplus/universe';
import type { FatedEvent } from './fated';
import type { Companion } from './variety';

/**
 * V4b THE SECOND SUNS, played (docs/lanes/second-suns/BRIEF.md; OMEGA-STRUCTURE SCALE-STRETCH.md section 22). Luke, 2026-12-12:
 * "imagine tattoine with two suns ... these things may also happen only briefly in the simulation as things continue to occur,
 * but i want these things to happen". A wanderer V4a dealt (`fated.ts`: its system, the way it comes from, how wide, its
 * minutes, its end) is played here, from the event and the moment alone:
 *
 * - A PASS takes its 3 minutes: a star that brightens for a minute where it is seen first, swells to its own small disc, goes by
 *   in a straight line outside every world (nearest half way, at its dealt width) and fades to a star again.
 * - A CAUGHT one starts the same, falls in on a curve that turns faster the nearer it is, and stays on a round orbit as wide as
 *   it was dealt. At the end of its minutes it LEAVES the way it came (and fades), or STAYS where it is to the end of the cycle,
 *   or SINKS to a close pair.
 * - A sinking one has to pass the worlds: it goes over them, not through (it climbs to SINK_OVER from their plane before it is
 *   as near as the outermost, and comes down again only inside the innermost), and ends exactly as far out as the list says is
 *   safe (`pair`), never nearer.
 *
 * HOW IT IS DRAWN: as a `companion` of its system (`variety.ts`), written each step on a rail with no turning of its own, so
 * the drawing and the light of a system born with two suns do the rest. Such a sun is always drawn as at least one whole cell
 * of its colour, so its BRIGHTENING (`light`) is laid over the picture by the hook-up (`fated-hookup.ts`), as is its glow; and
 * while it is still a star its size is 0, so it lights no world until it is as bright as it gets.
 *
 * IT PULLS NOTHING. The worlds are on rails and stay on them; with a system off its rails (POWERS, EDIT) the wanderer goes by
 * just the same and no pull of it is ever added, so no world is lost to one and RESET has nothing of it to undo.
 *
 * PURE: no clock (the caller gives the seconds since `at`, of the shared clock), no random number but the event's own id's. A
 * galaxy's own TIME is never read, so two readers, a reload and a clock dragged back agree to the last bit.
 */

/** Seconds a wanderer takes to brighten from nothing to a whole star, and to fade again. */
export const BRIGHTEN_S = 60;
/** Then its disc swells from a point to its own size (and back to a point before it fades). */
export const SWELL_S = 15;
/** A PASS starts and ends this many times its nearest off, along its line. */
export const PASS_FAR = 4;
/** A CAUGHT one's falling in, its leaving, and its sinking to a pair (seconds). */
export const FALL_S = 120;
export const LEAVE_S = 120;
export const SINK_S = 180;
/** It comes from (and leaves to) 1 + CAUGHT_FAR times its orbit. */
export const CAUGHT_FAR = 4;
/** Once round its wide orbit, and once round as a close pair (seconds of the shared clock: so an 8-minute stay is most of a turn, seen to move). */
export const ROUND_S = 600;
export const PAIR_ROUND_S = 120;
/** A sinking one goes this far over the worlds' plane (radians), and where it climbs and comes down (in outermost, innermost orbits). */
export const SINK_OVER = (75 * Math.PI) / 180;
export const SINK_CLIMB: readonly [number, number] = [2.2, 1.25];
export const SINK_DOWN = 0.85;
/** In a system born with other suns it keeps this many times as far out as the farthest of them ever goes. */
export const PAST_OTHERS = 1.6;
/**
 * The list's safe pair is worked out from how far the innermost world is on the whole; one on a stretched orbit comes much
 * nearer. So one sinks only where every world's NEAREST stands this many partings out or more (else it stays where it is held).
 */
export const PAIR_NEAREST = 2;
/**
 * A small, dim sun: 0.1 to 0.4 of the first sun's kind of mass, so 0.59 to 0.72 across (`sunRadiusOf`), and never more than
 * WANDER_OF_HOST of its host. The smallest, coolest stars are by far the commonest, so they are what would wander by; and a
 * small one stays the second sun: the first is still the one that lights the day.
 * (At a host that has burnt out it is the bigger of the two, and left so: a white dwarf is what is left of a sun's middle, about as big as the
 * Earth, and the smallest red dwarf is ten times that across. `WANDER_OF_HOST` is of the sun its host WAS.)
 */
export const WANDER_MASS: readonly [number, number] = [0.1, 0.4];
export const WANDER_OF_HOST = 0.8;
/** Its heat: red, the coolest of the suns' six colours, and never hotter than its host: so it gives at most two thirds of its host's light, whatever the host. */
export const WANDER_RED: readonly [number, number] = [0.02, 0.15];

/** What a wanderer is and the way it goes, worked out once from its event and its system as made. */
export type Wander = {
  event: FatedEvent;
  mass: number;
  radius: number;
  heat: number;
  /** Its nearest (PASS) or its orbit (CAUGHT), units. */
  near: number;
  /** The outermost world's orbit, and the nearest any world comes to its sun. */
  outer: number;
  inner: number;
  /** Its end, after what its system allows. */
  end: 'leaves' | 'stays' | 'sinks';
  pair: number;
  /** The plane it goes in (`p` the way it comes from), and the worlds' own up. */
  p: Vec;
  q: Vec;
  up: Vec;
};

/** Where it is `t` seconds after `at`, from its system's first sun. */
export type WanderNow = Vec & {
  /** How much of it shows (0 to 1), and its size now. */
  light: number;
  radius: number;
  /** How much of its wide orbit is there to be drawn (0 to 1): its dotted rail comes as it is caught and goes as it ends. */
  rail: number;
  doing: 'comes' | 'held' | 'leaves' | 'sinks' | 'pair';
};

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const smooth = (x: number): number => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const between = (random: () => number, [a, b]: readonly [number, number]): number => a + random() * (b - a);
const cross = (a: Vec, b: Vec): Vec => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y + a.z * b.z;
/** `v` made one long; `or` where it has no length to speak of. */
const unitOf = (v: Vec, or: Vec): Vec => {
  const d = Math.hypot(v.x, v.y, v.z);
  return d < 1e-6 ? or : { x: v.x / d, y: v.y / d, z: v.z / d };
};
/** Any way square to `n`. */
const squareTo = (n: Vec): Vec => unitOf(Math.abs(n.x) < 0.9 ? cross(n, { x: 1, y: 0, z: 0 }) : cross(n, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 });

export const isWanderer = (e: FatedEvent): boolean => e.kind === 'pass' || e.kind === 'caught';

/** The wanderer of event `e` at `system` (as made, with the `others` suns it was born with). */
export function wanderOf(e: FatedEvent, system: StarSystem, others: readonly Companion[] = []): Wander {
  let h = 2166136261;
  for (let i = 0; i < e.id.length; i += 1) h = Math.imul(h ^ e.id.charCodeAt(i), 16777619);
  const random = seeded(h >>> 0);
  const mass = between(random, WANDER_MASS);
  const heat = Math.min(between(random, WANDER_RED), system.heat);
  const radius = Math.min(0.55 + 0.42 * mass, WANDER_OF_HOST * system.radius);
  const outer = system.planets.reduce((far, p) => Math.max(far, p.a), 0);
  const inner = system.planets.reduce((least, p) => Math.min(least, p.a * (1 - p.e)), Infinity);
  // Its dealt width; and clear outside any other sun the system was born with (their orbits are not to cross).
  const apart = others.reduce((far, c) => Math.max(far, c.orbit.a * (1 + c.orbit.e)), 0);
  const near = Math.max((e.wide ?? 0) * outer, PAST_OTHERS * apart);
  // (With another sun already there, or a world that comes in near the pair, there is no room for a close one: it stays wide.)
  const end = e.kind === 'pass' ? 'leaves' : e.end === 'sinks' && (others.length > 0 || inner < PAIR_NEAREST * (e.pair ?? 0)) ? 'stays' : (e.end ?? 'leaves');
  const first = system.planets[0];
  const up = first === undefined ? { x: 0, y: 1, z: 0 } : unitOf(cross({ x: first.px, y: first.py, z: first.pz }, { x: first.qx, y: first.qy, z: first.qz }), { x: 0, y: 1, z: 0 });
  const from: Vec = { x: e.from[0], y: e.from[1], z: e.from[2] };
  // The way it comes from is in its plane, the plane otherwise as near the worlds' as it can be, and it goes round as they do.
  // (One that will sink comes in along the worlds' own plane, so it ends in it.)
  const rise = dot(from, up);
  const p = end === 'sinks' ? unitOf({ x: from.x - rise * up.x, y: from.y - rise * up.y, z: from.z - rise * up.z }, squareTo(up)) : from;
  const q = unitOf(cross(up, p), squareTo(p));
  return { event: e, mass, radius, heat, near, outer, inner, end, pair: e.pair ?? 0, p, q, up };
}

/** Seconds since the event's moment, at share `s` of a cycle of `minutes`. */
export const wanderSeconds = (e: FatedEvent, s: number, minutes: number): number => (s - e.at) * Math.max(1, minutes) * 60;

/** How long it is there at all, in seconds from its moment (one that stays: to the end of the cycle). */
export function wanderEnds(w: Wander): number {
  const held = (w.event.minutes ?? 0) * 60;
  return w.event.kind === 'pass' ? held : w.end === 'leaves' ? held + LEAVE_S : Infinity;
}

const turnRate = (seconds: number): number => (Math.PI * 2) / seconds;
/** How far a body turns as it falls from 1 + CAUGHT_FAR orbits to its orbit, for what is left of the fall (`x`, 1 to 0): its turning goes as 1 over its distance squared, as anything falling past a sun turns. */
const swept = (x: number): number => {
  const c = Math.sqrt(CAUGHT_FAR);
  return x / (2 * (1 + c * c * x * x)) + Math.atan(c * x) / (2 * c);
};

const out: WanderNow = { x: 0, y: 0, z: 0, light: 0, radius: 0, rail: 0, doing: 'comes' };

/** The place `r` out, `turn` round its plane and `over` up from it, into `now`. */
function put(w: Wander, r: number, turn: number, over: number, now: WanderNow): void {
  const [c, s, u] = [Math.cos(turn) * Math.cos(over) * r, Math.sin(turn) * Math.cos(over) * r, Math.sin(over) * r];
  now.x = w.p.x * c + w.q.x * s + w.up.x * u;
  now.y = w.p.y * c + w.q.y * s + w.up.y * u;
  now.z = w.p.z * c + w.q.z * s + w.up.z * u;
}

/** A place on its wide orbit's own plane, `r` out and `turn` round (for the dotted rail). */
export const wanderPlace = (w: Wander, r: number, turn: number): Vec => {
  const [c, s] = [Math.cos(turn) * r, Math.sin(turn) * r];
  return { x: w.p.x * c + w.q.x * s, y: w.p.y * c + w.q.y * s, z: w.p.z * c + w.q.z * s };
};

/** How bright (0 to 1) and how big (a share of its size) one that is there for `ends` seconds is, `t` seconds in. */
const showing = (t: number, ends: number): [number, number] => {
  const near = Math.min(t, ends - t);
  return [smooth(near / BRIGHTEN_S), smooth((near - BRIGHTEN_S) / SWELL_S)];
};

/** The wanderer `t` seconds after its moment, into `now` (reused unless given); null before it, and once it is gone. */
export function wanderAt(w: Wander, t: number, now: WanderNow = out): WanderNow | null {
  const ends = wanderEnds(w);
  if (!(t > 0) || t >= ends) return null;
  const [light, size] = showing(t, ends);
  now.light = light;
  now.radius = w.radius * size;
  now.rail = 0;
  if (w.event.kind === 'pass') {
    const along = w.near * PASS_FAR * (1 - (2 * t) / ends);
    now.x = w.q.x * w.near + w.p.x * along;
    now.y = w.q.y * w.near + w.p.y * along;
    now.z = w.q.z * w.near + w.p.z * along;
    now.doing = t * 2 < ends ? 'comes' : 'leaves';
    return now;
  }
  const rate = turnRate(ROUND_S);
  const held = (w.event.minutes ?? 0) * 60;
  const fell = rate * FALL_S * swept(1);
  if (t < FALL_S) {
    const x = 1 - t / FALL_S;
    put(w, w.near * (1 + CAUGHT_FAR * x * x), rate * FALL_S * (swept(1) - swept(x)), 0, now);
    now.rail = smooth((t - BRIGHTEN_S) / (FALL_S - BRIGHTEN_S));
    now.doing = 'comes';
    return now;
  }
  if (t < held || w.end === 'stays') {
    put(w, w.near, fell + rate * (t - FALL_S), 0, now);
    now.rail = 1;
    now.doing = 'held';
    return now;
  }
  const round = fell + rate * (held - FALL_S);
  if (w.end === 'leaves') {
    const x = (t - held) / LEAVE_S;
    put(w, w.near * (1 + CAUGHT_FAR * x * x), round + rate * LEAVE_S * swept(x), 0, now);
    now.rail = 1 - smooth((t - held) / BRIGHTEN_S);
    now.doing = 'leaves';
    return now;
  }
  const k = clamp01((t - held) / SINK_S);
  const r = w.near * Math.pow(w.pair / w.near, smooth(k));
  const over = SINK_OVER * smooth((SINK_CLIMB[0] * w.outer - r) / ((SINK_CLIMB[0] - SINK_CLIMB[1]) * w.outer)) * smooth((r - w.pair) / Math.max(1e-9, SINK_DOWN * w.inner - w.pair));
  const fast = turnRate(PAIR_ROUND_S);
  // (Its turning quickens smoothly from the wide orbit's to the pair's: the sum of `smooth` along the way.)
  put(w, k < 1 ? r : w.pair, round + SINK_S * (rate * k + (fast - rate) * (k * k * k - (k * k * k * k) / 2)) + fast * Math.max(0, t - held - SINK_S), over, now);
  now.rail = 1 - smooth(k * 3);
  now.doing = k < 1 ? 'sinks' : 'pair';
  return now;
}

// ---- One the reader took hold of, or pushed ----

/** Let go this far outside its orbit or more, a CAUGHT one leaves; nearer, it goes back to it. */
export const LET_GO = 1.1;
/** How far out it may be pulled. */
export const PULLED_MOST = 4;
/** This near its system's worlds (outermost orbits) one let go goes off over them, straight up from their plane, not out through them. */
export const LOOSE_OVER = 1.25;
/** A loose one's fading (seconds of the shared clock), and its least speed outwards, in its orbits a second. */
export const LOOSE_S = 90;
export const LOOSE_SPEED = 0.02;

/** A wanderer on its own way, in this reader's copy only: how long ago it was let go (seconds of the clock, whichever way that has run since), where, how fast it goes (units a second), how bright and big it was. */
export type Loose = { age: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; light: number; radius: number };

/** One let loose at `at` with the speed (`vx`, `vy`, `vz`) it had: that speed, but always outwards, so it never comes in among the worlds. */
export function letLoose(w: Wander, at: Pick<WanderNow, 'x' | 'y' | 'z' | 'light' | 'radius'>, v: Vec): Loose {
  const d = Math.hypot(at.x, at.y, at.z) || 1;
  if (d < LOOSE_OVER * w.outer) {
    const up = w.near * LOOSE_SPEED * (dot(at, w.up) < 0 ? -1 : 1);
    return { age: 0, x: at.x, y: at.y, z: at.z, vx: w.up.x * up, vy: w.up.y * up, vz: w.up.z * up, light: at.light, radius: at.radius };
  }
  const [ux, uy, uz] = [at.x / d, at.y / d, at.z / d];
  const most = w.near * LOOSE_SPEED * 5;
  const fast = Math.hypot(v.x, v.y, v.z);
  const cut = fast > most ? most / fast : 1;
  const [x, y, z] = [v.x * cut, v.y * cut, v.z * cut];
  const outwards = x * ux + y * uy + z * uz;
  const more = Math.max(outwards, w.near * LOOSE_SPEED) - outwards;
  return { age: 0, x: at.x, y: at.y, z: at.z, vx: x + ux * more, vy: y + uy * more, vz: z + uz * more, light: at.light, radius: at.radius };
}

/** A loose one `t` seconds after it was let go; null once it is gone. */
export function looseAt(l: Loose, t: number, now: WanderNow = out): WanderNow | null {
  if (!(t >= 0) || t >= LOOSE_S) return null;
  now.x = l.x + l.vx * t;
  now.y = l.y + l.vy * t;
  now.z = l.z + l.vz * t;
  // (A point first, then it fades: as one that leaves by itself.)
  now.radius = l.radius * (1 - smooth(t / (LOOSE_S / 3)));
  now.light = l.light * (1 - smooth((t - LOOSE_S / 3) / ((LOOSE_S * 2) / 3)));
  now.rail = 0;
  now.doing = 'leaves';
  return now;
}

// ---- What the sky is handed, and the words ----

/** The wanderer as one of its system's suns: on a rail that starts where it is now and does not turn, so the galaxy's own TIME never moves it. */
export function asCompanion(w: Wander, now: WanderNow, into?: Companion): Companion {
  const a = Math.hypot(now.x, now.y, now.z);
  const d = a || 1;
  const p = { x: now.x / d, y: now.y / d, z: now.z / d };
  const q = squareTo(p);
  const sun = into ?? { role: 'wide' as const, mass: w.mass, radius: 0, heat: w.heat, apart: 0, orbit: { a: 0, e: 0, px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, m0: 0, n: 0 }, planets: [] };
  sun.radius = now.radius;
  sun.shows = now.radius / w.radius;
  sun.apart = a;
  Object.assign(sun.orbit, { a, px: p.x, py: p.y, pz: p.z, qx: q.x, qy: q.y, qz: q.z });
  return sun;
}

/** What it is doing, in the marks' words (minutes of the shared clock): `CAUGHT 6 MIN AGO · LEAVES IN 9`; '' when it is not there. */
export function wanderWords(w: Wander, t: number): string {
  if (!(t > 0) || t >= wanderEnds(w)) return '';
  const inMin = (s: number): string => `${Math.max(1, Math.ceil(s / 60))}`;
  if (w.event.kind === 'pass') return `PASSING NOW · GONE IN ${inMin(wanderEnds(w) - t)}`;
  const ago = `CAUGHT ${Math.floor(t / 60)} MIN AGO`;
  const held = (w.event.minutes ?? 0) * 60;
  if (t < held) return `${ago} · ${w.end === 'stays' ? 'IT STAYS' : `${w.end === 'sinks' ? 'SINKS' : 'LEAVES'} IN ${inMin(held - t)}`}`;
  if (w.end === 'leaves') return `${ago} · LEAVING`;
  if (w.end === 'stays') return `${ago} · IT STAYED`;
  return t < held + SINK_S ? `${ago} · SINKING IN` : `${ago} · A CLOSE PAIR NOW`;
}
