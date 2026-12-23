/**
 * NEBULAE, WHERE AND WHEN (`starfieldplus/nebula/` makes and draws them). None is placed and nothing here is rolled (Luke,
 * 2026-12-22: "they should be emergent phenomena"): each is what gas and suns come to, and both are asked for, never decided here:
 * how much gas is where and when (`Gas`, `gas-there.ts`), and which sun is born and dies when (`Lives`, `sun-lives.ts`).
 *
 * - `dark`: where gas has gathered and no hot sun has eaten it yet; gone when its gas is, or when a sun in it has begun on it.
 * - `birth`: round a sun hot enough to tear gas apart, from when it is born till it has eaten its cloud: the more gas and the
 *   weaker the sun, the longer. (Real ones: apart 1 to 5 million years after their first great suns light, Chevance and others
 *   2020, arXiv:1911.03479.)
 * - `reflection`: round a sun that is bright and not hot enough, in the same gas.
 * - `planetary`: what a sun of middling mass breathed out as it died, thickened round its waist by what went round it.
 * - `remnant`: where a heavy one died; it runs the farther the thinner the gas round it.
 *
 * WHAT IS STILL CHOSEN: `STANDS`, how long each kind stands. A cycle runs 100 billion years in minutes, so a true one would last a
 * thousandth of a second; time is stretched, and by how much is a choice. `seed` goes only to the turbulence inside a cloud.
 *
 * PURE: no clock, no random: the same nebulae for everyone at the same moment.
 */
import { BORN_IN, BRIGHT, EATEN, HOT } from '../starfieldplus/nebula/makers';
import type { NebulaKind } from '../starfieldplus/nebula/volume';
import { GREAT_CROWD, STEPS } from './book';
import { gatherings, shapeAt, uphill, type Gas } from './gas-there';
import { END } from './sun-fate';
import type { Lives } from './sun-lives';

/** The way something goes round a sun: how far off, and its plane (two unit ways at right angles). */
type Rail = { readonly a: number; readonly px: number; readonly py: number; readonly pz: number; readonly qx: number; readonly qy: number; readonly qz: number };
export type DealSun = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly heat: number;
  readonly mass: number;
  readonly planets?: readonly (Rail & { readonly radius: number })[];
  readonly companions?: readonly { readonly role: string; readonly mass: number; readonly orbit: Rail }[];
};

export type Nebula = {
  kind: NebulaKind;
  /** The turbulence inside it, and the sun that made it (-1: none, a dark one). */
  seed: number;
  sun: number;
  x: number;
  y: number;
  z: number;
  /** Half its block, in the galaxy's units. */
  size: number;
  /** How far on in its life, 0 to 1. */
  age: number;
  /** The suns inside its block (the maker first). */
  suns: number[];
  /** Which way its gas is drawn out, how many times longer than wide it is, and how thick (0 to 1). */
  along: number;
  long: number;
  thick: number;
  /** How dusty its gas is, 0 to 1. */
  dusty: number;
  /** A planetary one: how much what went round its sun thickened its waist, and the axis it went round (its lobes lie along it). */
  waist: number;
  axis: readonly [number, number, number];
};

/** How long each kind stands, in shares of the cycle: the stretch of time (above). A star-birth or reflection cloud's is a middling one's. */
export const STANDS = { eaten: EATEN.lasts, planetary: 0.05, remnant: 0.035 };
/**
 * WHEN A DEAD SUN'S CLOUD TAKES OVER from the shell its end drew (`starfieldplus/shellnear.ts`; settled with NEBULA LOOK, 2026-12-23), in steps of the cycle from that end: before the
 * first it is all the shell, after the second all the cloud, and between them the one goes out as the other comes in. By time, so it is the same for everyone, from anywhere.
 */
export const HAND: Readonly<Partial<Record<NebulaKind, readonly [number, number]>>> = { planetary: [30, 42], remnant: [12, 20] };
/** It is asked for so many steps sooner, so that its pictures are there when it is wanted. */
export const SOONER = 12;
/** How much of a cloud is there `since` steps after its beginning, 0 to 1. */
export function cameIn(kind: NebulaKind, since: number): number {
  const over = HAND[kind];
  if (over === undefined) return 1;
  const t = hold((since - over[0]) / (over[1] - over[0]), 0, 1);
  return t * t * (3 - 2 * t);
}
/** How far out such a cloud is seen, as a share of its `size`, so many steps after its beginning (measured by NEBULA LOOK, 2026-12-23; a waist of 0, of 1, of 9: two lobes). */
const SEEN_TO: Readonly<Record<'planetary' | 'remnant', readonly (readonly [number, readonly (readonly [number, number])[]])[]>> = {
  planetary: [[0, [[20, 0.435], [30, 0.54], [36, 0.64], [42, 0.71], [54, 0.81]]], [1, [[20, 0.47], [30, 0.655], [36, 0.735], [42, 0.79], [54, 0.85]]], [9, [[20, 0.8], [30, 0.835], [54, 0.85]]]],
  remnant: [[0, [[9, 0.89], [12, 0.915], [16, 0.96], [20, 0.985], [42, 1]]]],
};
export function seenTo(kind: 'planetary' | 'remnant', waist: number, since: number): number {
  const at = (list: readonly (readonly [number, number])[]): number => {
    let n = 1;
    while (n < list.length - 1 && list[n][0] < since) n += 1;
    const [[a, va], [b, vb]] = [list[n - 1], list[n]];
    return va + (vb - va) * hold((since - a) / (b - a), 0, 1);
  };
  const rows = SEEN_TO[kind];
  let n = 1;
  if (rows.length === 1) return at(rows[0][1]);
  while (n < rows.length - 1 && rows[n][0] < waist) n += 1;
  const part = hold((waist - rows[n - 1][0]) / (rows[n][0] - rows[n - 1][0]), 0, 1);
  return at(rows[n - 1][1]) * (1 - part) + at(rows[n][1]) * part;
}
/** The mass from which a sun ends in a blast (this galaxy's suns go from 0.6 to 3.2: its heaviest tenth stand for the real ones over 8). */
export const HEAVY = 2.75;
/** The least gas that makes a cloud thick enough to be dark. */
const GATHERED = 0.12;

/** How many times wider than the gathering of gas it stands in a star-birth cloud is, cold walls and all: what its sun has torn is hot, and pushes the rest out before it (and so it fills the sky of the stars beside it, as a great nebula does). */
export const BIRTH = { wide: 1.3 };

const hold = (v: number, least: number, most: number): number => Math.max(least, Math.min(most, v));

/** What a sun of this heat gives, 1 at the hottest. */
export const lightOf = (heat: number): number => 0.04 + 0.96 * heat ** 3;

/** How a sun's last breath is shaped: by the greatest thing near round it (a close second sun most, a big near planet a little), along the axis that went round. */
export function waistOf(sun: DealSun): { waist: number; axis: readonly [number, number, number] } {
  const close = sun.companions?.find((c) => c.role === 'close');
  let waist = 0;
  let rail: Rail | null = null;
  if (close !== undefined) {
    waist = 4 + 9 * Math.min(1, close.mass / sun.mass);
    rail = close.orbit;
  } else {
    for (const p of sun.planets ?? []) {
      const pull = 3.4 * Math.min(1, p.radius / 0.8) ** 2 * Math.min(1, 7 / p.a);
      if (pull > waist) [waist, rail] = [pull, p];
    }
  }
  if (rail === null) return { waist: 0, axis: [0, 1, 0] };
  return { waist, axis: [rail.py * rail.qz - rail.pz * rail.qy, rail.pz * rail.qx - rail.px * rail.qz, rail.px * rail.qy - rail.py * rail.qx] };
}

/** What stands somewhere for a while: everything of a nebula that doesn't change with the moment, and when it comes and goes. */
export type Standing = Omit<Nebula, 'age' | 'suns' | 'dusty'> & { from: number; to: number; lasts: number };

const KEPT = new WeakMap<Lives, { gas: Gas; suns: readonly DealSun[]; seed: number; made: Standing[] }>();
/** All a galaxy will ever have: worked out once from its gas and its suns' lives (a fifth of a second: on the site the helper thread does it). */
export function allOf(suns: readonly DealSun[], gas: Gas, seed: number, lives: Lives): Standing[] {
  const known = KEPT.get(lives);
  if (known !== undefined && known.gas === gas && known.suns === suns && known.seed === seed) return known.made;
  const made: Standing[] = [];
  const own = (a: number, b: number): number => (Math.imul(seed ^ 0x3b9ac9ff, 31) + Math.imul(a + 1, 0x9e3779b1) + Math.imul(b, 0x27d4eb2f)) >>> 0;
  const plain = { waist: 0, axis: [0, 1, 0] as const };
  // (By THE BOOK it is the crowd a sun was born with that lights a cloud, not the one listed sun: so in the order they were born, and one born inside a cloud that stands joins it.)
  const { crowd, end, late } = lives;
  const order = suns.map((_, k) => k);
  if (crowd !== undefined) order.sort((a, b) => (lives.of(a)[0]?.born ?? 9) - (lives.of(b)[0]?.born ?? 9) || a - b);
  const joins = (s: DealSun, at: number): boolean => made.some((m) => m.kind === 'birth' && m.from <= at && at < m.to && Math.hypot(s.x - m.x, s.y - m.y, s.z - m.z) < (0.95 * m.size) / BIRTH.wide);
  order.forEach((k) => {
    const s = suns[k];
    lives.of(k).forEach((life, n) => {
      const there = crowd === undefined ? gas.cold(s.x, s.y, s.z, life.born) : crowd(k);
      const kind = crowd !== undefined ? (there >= GREAT_CROWD / 1000 && !joins(s, life.born) ? 'birth' : null) : s.heat >= HOT && there >= BORN_IN.hot ? 'birth' : s.heat >= BRIGHT && s.heat < HOT && there >= BORN_IN.bright ? 'reflection' : null;
      if (kind !== null) {
        // Its cloud is the gas it stands in: as big as that reaches, its middle up the slope from the sun, toward the thick of it.
        const shape = shapeAt(gas, s.x, s.z, life.born);
        const reach = Math.sqrt(shape.long * shape.wide);
        const size = kind === 'birth' ? BIRTH.wide * hold(1.15 * reach, 90, 180) : hold(0.62 * reach, 50, 100);
        const middle = uphill(gas, s.x, s.z, life.born, size * 0.4);
        const thick = Math.min(1, gas.cold(middle.x, 0, middle.z, life.born));
        // (A sun that dies first leaves off: nothing lights its cloud any more.) How long it takes to eat: all the gas there is, by the light there is to eat it.
        const lasts = crowd !== undefined ? STANDS.eaten * hold(thick / Math.max(0.05, there), 0.4, EATEN.most) : STANDS.eaten * hold(((thick / 0.4) * (size / BIRTH.wide / 130) ** 3 * 0.6) / lightOf(s.heat), 0.4, EATEN.most);
        made.push({ kind, seed: own(k, n), sun: k, x: middle.x, y: s.y * 0.7, z: middle.z, size, along: shape.along, long: shape.long / shape.wide, thick, ...plain, from: life.born, to: crowd !== undefined ? life.born + lasts : Math.min(life.born + lasts, life.dies), lasts });
      }
      if (!Number.isFinite(life.dies)) return;
      // (By the book: only what sheds a shell that is lit, or blows up, leaves a cloud.)
      const ends = end?.(k);
      if (ends === END.outlives || ends === END.fades || ends === END.dark) return;
      const heavy = ends === undefined ? s.mass >= HEAVY : ends === END.blast || ends === END.bare;
      const thin = gas.cold(s.x, s.y, s.z, life.dies);
      // (A blast runs the farther the thinner the gas; a sun breathes out the more the heavier it was.)
      const size = heavy ? hold(56 * (0.3 / (0.04 + thin)) ** 0.25, 48, 100) : 20 + 20 * hold((s.mass - 0.6) / 2.1, 0, 1);
      const lasts = heavy ? STANDS.remnant : STANDS.planetary;
      made.push({ kind: heavy ? 'remnant' : 'planetary', seed: own(k, n + 64), sun: k, x: s.x, y: s.y, z: s.z, size, along: 0, long: 1, thick: thin, ...(heavy ? plain : waistOf(s)), from: life.dies, to: life.dies + lasts, lasts });
      // (And an ember its partner fed too much, long after.)
      const again = late?.(k) ?? Infinity;
      if (!heavy && Number.isFinite(again)) {
        const thinned = gas.cold(s.x, s.y, s.z, again);
        made.push({ kind: 'remnant', seed: own(k, n + 128), sun: k, x: s.x, y: s.y, z: s.z, size: hold(56 * (0.3 / (0.04 + thinned)) ** 0.25, 48, 100), along: 0, long: 1, thick: thinned, ...plain, from: again, to: again + STANDS.remnant, lasts: STANDS.remnant });
      }
    });
  });
  // Where gas has gathered: dark, till a sun in it begins to eat it.
  const eaten = made.filter((m) => m.kind === 'birth');
  gatherings(gas, lives.from, GATHERED).forEach((g, n) => {
    const size = hold(1.05 * Math.sqrt(g.long * g.wide), 75, 165);
    const first = eaten.reduce((least, m) => (Math.hypot(m.x - g.x, m.z - g.z) < (size + m.size) * 0.6 ? Math.min(least, m.from) : least), Infinity);
    made.push({ kind: 'dark', seed: own(n, 4096), sun: -1, x: g.x, y: 0, z: g.z, size, along: g.along, long: g.long / g.wide, thick: Math.min(1, gas.cold(g.x, 0, g.z, lives.from)), ...plain, from: lives.from, to: first, lasts: Infinity });
  });
  KEPT.set(lives, { gas, suns, seed, made });
  return made;
}

/** The nebulae of a galaxy at the moment `f` of the cycle: what its gas and its suns' lives come to. `seed`: the turbulence, nothing else. */
export const nebulaeAt = (suns: readonly DealSun[], gas: Gas, seed: number, lives: Lives, f: number): Nebula[] => standingAt(allOf(suns, gas, seed, lives), suns, gas, f);

const IN = new WeakMap<Standing, number[]>();
/** The suns in a cloud's block, its maker first (they stand still: found once). */
function sunsIn(m: Standing, suns: readonly DealSun[]): number[] {
  let mine = IN.get(m);
  if (mine === undefined) {
    mine = suns.map((_, k) => k).filter((k) => k !== m.sun && Math.hypot(suns[k].x - m.x, suns[k].y - m.y, suns[k].z - m.z) < m.size * 0.95);
    if (m.sun >= 0) mine.unshift(m.sun);
    IN.set(m, mine);
  }
  return mine;
}

/** Which of `all` stand at `f`, and how old each is. */
export function standingAt(all: readonly Standing[], suns: readonly DealSun[], gas: Gas, f: number): Nebula[] {
  const dusty = gas.dusty(f);
  const out: Nebula[] = [];
  for (const m of all) {
    if (f < m.from || f >= m.to) continue;
    // (A dark one is there while its gas is still thick, and has the dust in it to hide anything; a reflection one shines by its dust.)
    if (m.kind === 'dark' && gas.cold(m.x, 0, m.z, f) * Math.min(1, dusty * 4) < GATHERED) continue;
    if (m.kind === 'reflection' && dusty <= 0) continue;
    out.push({ kind: m.kind, seed: m.seed, sun: m.sun, x: m.x, y: m.y, z: m.z, size: m.size, age: (f - m.from) / m.lasts, suns: sunsIn(m, suns), along: m.along, long: m.long, thick: m.thick, dusty, waist: m.waist, axis: m.axis });
  }
  return out;
}
