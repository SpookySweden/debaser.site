/**
 * THE LAST GULF: what one passes between the nearest sun and a galaxy's great hole, each thing at its true distance and size. On the way
 * THE HOLE IS FAR opened (`hole-far.ts`: 87 rolls, each 1.25 times nearer) there was nothing new for some twenty of them. Now, from the outside in:
 * a ring of cold gas bent up and down, suns being born in it; the thickest crowd of old suns; a small ring and three streams falling in from it;
 * a tilted sheet of young suns; the last few dozen, whirling round a point where nothing is. Then the hole, as it was.
 *
 * WHEN A THING IS SEEN goes by how far from the hole one is and by nothing else, each sun by a light of its own that grows from none: so nothing
 * comes at a stroke, and out again is in again backwards. What moves, moves by the universe's clock.
 *
 * PURE: no clock, no browser, no page. Lengths are LIGHT-YEARS, from the hole. The gas is in `last-gulf-gas.ts` (made ahead) and
 * `last-gulf-lay.ts` (laid); `last-gulf-draw.ts` puts all of it in the picture.
 */
import { LY_PER_UNIT } from '../cyclical/layout';
import { HOLE_FAR } from './hole-far';
import { seeded } from './universe';

/** The one switch. Off: every picture is as it was. */
export const LAST_GULF = { on: false as boolean };
/** (The way in as it truly is: shortened, `HOLE_FAR.way`, nothing would lie where it does.) */
export const gulfOn = (): boolean => LAST_GULF.on && HOLE_FAR.on && HOLE_FAR.way === 1;

/** Earth to Sun, in light-years. */
export const AU = 1 / 63241;
/** A black hole's own radius for one sun's mass, in light-years. */
export const LY_PER_SUN = 3.1215e-13;
export const LY = LY_PER_UNIT;

/**
 * WHERE THINGS LIE, round a hole of four million suns: our own galaxy's, as measured.
 * `cold`: the ring of the Central Molecular Zone, 100 by 60 parsecs, swinging up and down twice round (Molinari 2011; Kruijssen 2015).
 * `crowd`: the nuclear star cluster; the mass within a distance goes as its 1.18th power (Fritz 2016). Its half is told at 13 to 23 light-years.
 * `small`: the circumnuclear disc, its inner edge at 1.5 parsecs, and the streams of the "minispiral" within it.
 * `sheet`: the clockwise disc of young suns, 0.04 to 0.5 parsecs. `last`: the S stars, of which some forty have measured rounds (Gillessen 2017).
 */
export const PLACES = {
  cold: { R: 330, oval: 0.12, wide: 62, high: 26, swing: 46, births: 9 },
  crowd: { half: 13, power: 1.2, within: 1e7 },
  small: { R: 6.2, wide: 1.9, high: 0.9, from: 4.6, to: 0.33 },
  sheet: { from: 0.13, to: 1.6, many: 90 },
  last: { many: 42, from: 480 * AU, to: 9000 * AU },
} as const;
/** How the last suns' rounds and the streams' ends grow with the hole: as the root of its mass. (The rings, the crowd and the sheet stay.) */
export const rootOf = (suns: number): number => Math.sqrt(suns / 4e6);

const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const soft = (v: number): number => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
/** From none at `none` to all at `all`, evenly by the roll: a roll is as much anywhere on the way. */
export const byRolls = (d: number, none: number, all: number): number => soft(Math.log(d / none) / Math.log(all / none));

/** How much of each is seen from `d` light-years off. */
export const SEEN = {
  /** The glow of all the suns too small to be a dot. */
  gold: (d: number): number => byRolls(d, 5200, 1500),
  cold: (d: number): number => byRolls(d, 4300, 1900) * byRolls(d, 40, 130),
  small: (d: number): number => byRolls(d, 420, 150) * byRolls(d, 0.18, 1.6),
} as const;

/** How many of the crowd are shown (within four times as far as one is off): never more than so many, more where it is thickest, and right by the hole no more than there are. */
export const CROWD = { most: 900, thick: 1.2, near: 4, far: 90, share: 0.12, reach: 4 };
export function crowdAt(d: number): number {
  const thick = 1 + CROWD.thick * byRolls(d, CROWD.far * 3, CROWD.far) * byRolls(d, CROWD.near / 3, CROWD.near);
  const there = PLACES.crowd.within * CROWD.share * ((CROWD.reach * d) / PLACES.crowd.half) ** PLACES.crowd.power;
  return Math.min(CROWD.most * thick, there) * byRolls(d, 4200, 1200);
}

/** ...as a share of the most there ever are. */
export const crowdShare = (d: number): number => crowdAt(d) / (CROWD.most * (1 + CROWD.thick));

/** One roll. */
const ROLL = 1.25;
const STEP = Math.log(ROLL);
/** The suns dealt to a shell a roll thick: as many as the crowd at its thickest has in the outermost. */
const SHELL = Math.ceil(CROWD.most * (1 + CROWD.thick) * (1 - ROLL ** -PLACES.crowd.power));
/** A sun's light comes up over so many rolls, and goes over so many once it lies so much farther off than one is. */
const UP = 3 * STEP * PLACES.crowd.power;
const DOWN = 4 * STEP;

/** A sun of the last ones: its round (half its length, how long and thin, its two ways), where on it it was, its year in days, how great it is. */
export type Round = { readonly a: number; readonly e: number; readonly p: readonly [number, number, number]; readonly q: readonly [number, number, number]; readonly at: number; readonly year: number; readonly great: number; readonly from: number };
export type Gulf = {
  readonly seed: number;
  readonly suns: number;
  /** The hole's own radius. */
  readonly rs: number;
  readonly root: number;
  /** The shells of the crowd in view, by how many rolls out: x, y, z, warmth, luck. */
  readonly shells: Map<number, Float32Array>;
  readonly sheet: readonly Round[];
  readonly last: readonly Round[];
};

/** Two ways at right angles in the plane that is tipped `tip` towards `turn`, the first `spin` round in it. */
function ways(tip: number, turn: number, spin: number): Pick<Round, 'p' | 'q'> {
  const [ct, st, co, so, cw, sw] = [Math.cos(tip), Math.sin(tip), Math.cos(turn), Math.sin(turn), Math.cos(spin), Math.sin(spin)];
  const along = (x: number, y: number): [number, number, number] => [x * co - y * ct * so, y * st, x * so + y * ct * co];
  return { p: along(cw, sw), q: along(-sw, cw) };
}
const yearOf = (a: number, suns: number): number => 365.25 * Math.sqrt((a / AU) ** 3 / suns);

/** A galaxy's last gulf, from its seed and its hole's mass. */
export function makeGulf(seed: number, suns: number): Gulf {
  const random = seeded((seed ^ 0x1a57901f) >>> 0);
  const root = rootOf(suns);
  const { sheet, last } = PLACES;
  const [tip, turn] = [0.45 + 0.5 * random(), random() * Math.PI * 2];
  const young = Array.from({ length: sheet.many }, (): Round => {
    // (One sheet, each a little off it.)
    const a = sheet.from * (sheet.to / sheet.from) ** random() ** 0.8;
    return { a, e: 0.35 * random(), ...ways(tip + 0.12 * (random() - 0.5), turn + 0.12 * (random() - 0.5), random() * Math.PI * 2), at: random() * Math.PI * 2, year: yearOf(a, suns), great: random(), from: 28 + 45 * random() };
  });
  const nearest = Array.from({ length: last.many }, (): Round => {
    const a = last.from * (last.to / last.from) ** (random() ** 1.25) * root;
    return { a, e: Math.min(0.97, Math.sqrt(random()) * 0.98), ...ways(Math.acos(2 * random() - 1), random() * Math.PI * 2, random() * Math.PI * 2), at: random() * Math.PI * 2, year: yearOf(a, suns), great: random(), from: (0.9 + 0.8 * random()) * root };
  });
  return { seed, suns, rs: LY_PER_SUN * suns, root, shells: new Map(), sheet: young, last: nearest };
}

/** How far round its round (from its near end, as Kepler has it) a sun is on `day`. */
export function roundAt(o: Round, day: number): number {
  const turns = o.at / (Math.PI * 2) + day / o.year;
  const mean = (turns - Math.floor(turns)) * Math.PI * 2;
  let e = o.e > 0.8 ? Math.PI : mean;
  for (let n = 0; n < 12; n += 1) {
    const step = (e - o.e * Math.sin(e) - mean) / (1 - o.e * Math.cos(e));
    e -= step;
    if (Math.abs(step) < 1e-9) break;
  }
  return e;
}
/** Where that is. */
export function placeOf(o: Round, e: number, out: { x: number; y: number; z: number }): void {
  const p = o.a * (Math.cos(e) - o.e);
  const q = o.a * Math.sqrt(1 - o.e * o.e) * Math.sin(e);
  out.x = p * o.p[0] + q * o.q[0];
  out.y = p * o.p[1] + q * o.q[1];
  out.z = p * o.p[2] + q * o.q[2];
}
/** How much of its round a sun's trail shows, seen from `d` off: about a quarter of the way there long, two fifths of the round at the most. */
export const trailOf = (o: Round, d: number): number => Math.min(0.4, (0.24 * d) / (Math.PI * 2 * o.a));

function shellOf(g: Gulf, k: number): Float32Array {
  const kept = g.shells.get(k);
  if (kept !== undefined) return kept;
  const random = seeded((g.seed ^ Math.imul(k + 400, 0x9e3779b1)) >>> 0);
  const own = new Float32Array(SHELL * 5);
  for (let n = 0; n < SHELL; n += 1) {
    const r = ROLL ** (k + random());
    const up = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const flat = Math.sqrt(1 - up * up);
    own.set([r * flat * Math.cos(turn), r * up * 0.8, r * flat * Math.sin(turn), random(), random()], n * 5);
  }
  g.shells.set(k, own);
  return own;
}

/**
 * The crowd as it is seen from `d` off: each sun's place, warmth and luck (0 to 1), and how much of its light is there. So many within a distance as
 * its 1.2th power: of a shell a share as that power has it, the same ones always first. Shells no more in view are let go.
 */
export function eachOfCrowd(g: Gulf, d: number, each: (x: number, y: number, z: number, warm: number, luck: number, light: number) => void): void {
  const all = crowdShare(d);
  if (all <= 0) {
    g.shells.clear();
    return;
  }
  const { power } = PLACES.crowd;
  const outer = Math.ceil(Math.log(CROWD.reach * d) / STEP + DOWN / STEP);
  // (Farther in than this a shell shows less than one.)
  const inner = Math.floor(Math.log(CROWD.reach * d) / STEP + Math.log(1 / (all * SHELL)) / (STEP * power)) - 1;
  for (const k of g.shells.keys()) if (k < inner || k > outer) g.shells.delete(k);
  for (let k = inner; k <= outer; k += 1) {
    const middle = ROLL ** (k + 0.5) / (CROWD.reach * d);
    const share = all * Math.min(1, middle) ** power;
    const far = clamp(1 - Math.log(middle) / DOWN);
    if (far <= 0 || share * SHELL < 0.5) continue;
    const own = shellOf(g, k);
    const many = Math.min(SHELL, Math.ceil(share * SHELL));
    for (let n = 0; n < many; n += 1) {
      const o = n * 5;
      each(own[o], own[o + 1], own[o + 2], own[o + 3], own[o + 4], far * clamp(Math.log((share * SHELL) / (n + 0.5)) / UP));
    }
  }
}

/** A thing of the way: which it is, how far from the hole it is, and how much of it is seen (the checks count these). */
export type Kind = 'cold' | 'crowd' | 'small' | 'stream' | 'sheet' | 'last';
/** What one comes past between `was` and `d` (each sun one; a ring or a stream, one while one is among it), and what of it comes into sight. */
export function newBetween(g: Gulf, was: number, d: number, day = 0): Record<Kind, number> {
  const out: Record<Kind, number> = { cold: 0, crowd: 0, small: 0, stream: 0, sheet: 0, last: 0 };
  const among = (from: number, to: number): number => (d < to && was > from ? 1 : 0);
  const { cold, small } = PLACES;
  // (Seen first, or come among.)
  const first = (seen: (at: number) => number): number => (seen(d) > 0.02 && seen(was) <= 0.02 ? 1 : 0);
  out.cold = Math.max(first(SEEN.cold), among(cold.R - cold.wide * 1.5, cold.R + cold.wide * 1.5));
  out.small = Math.max(first(SEEN.small), among(small.R - small.wide * 1.5, small.R + small.wide * 1.5));
  out.stream = 3 * among(small.to * g.root, small.from);
  eachOfCrowd(g, was, (x, y, z, _warm, _luck, light) => {
    const r = Math.hypot(x, y, z);
    if (light > 0.1 && r >= d && r < was) out.crowd += 1;
  });
  const at = { x: 0, y: 0, z: 0 };
  for (const kind of ['sheet', 'last'] as const) for (const o of g[kind]) {
    placeOf(o, roundAt(o, day), at);
    const r = Math.hypot(at.x, at.y, at.z);
    if ((r >= d && r < was) || (o.from >= d && o.from < was)) out[kind] += 1;
  }
  return out;
}
