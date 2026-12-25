import { ageOf, GLOW as LONG } from './fate';
import type { Meeting } from './great';
import { expOf } from './hearth-sums';
import { discLeft, ease } from './pair-make';
import { KIND_IDS, placesOf, type KindId } from './places';
import { lifePatchOf, patchRailsOf, type Cycle, type HolePlaces } from './rails';
import { countAround, SURROUND } from './surroundings';

/**
 * DOTS AND GLOW (docs/lanes/dots-and-glow/BRIEF.md): how misty a galaxy is, by its own gas and dust. Nobody chooses it.
 *
 * The glow between suns is their light thrown back by dust. Dust is the ash of dead suns, held in the gas: none in a newborn, the most when 37 in 100 of the gas is left, gone with the last of it. What isn't
 * glow is suns, each a dot: the same light, only gathered. Gas and dust are lost to a crowd and to every meeting alike; how much dust there is besides goes by the galaxy's kind.
 *
 * PURE, and one place: the drawing and the check ask it, and whoever else wants to know (the map, the hover). By patch, so the same at every DETAIL; a moment's answer hangs on nothing before it, so it runs back
 * when time does.
 */
export const GLOW = {
  /** The one switch. Off: every picture is as it was. */
  on: false as boolean,
  /**
   * FOUR ESTIMATES, NOT MEASURED. `thick`: how much light so much dust throws back (the glow is `1 - e^(-thick x dust)`). `holds`: how much of its dust a kind can hold: a dwarf is too light to keep its ash, a
   * giant's gas is too hot for dust. `crowd`: what the thickest knot tears out of a galaxy.
   * How much hangs on them: with dust half as thick (1.5) no galaxy is full (over 80 in 100 glow); twice as thick (6), 41 to 43 in 100 are. As they stand, 16.
   */
  thick: 3,
  holds: { spiral: 1, dwarf: 0.35, giant: 0.08 } as Readonly<Record<KindId, number>>,
  crowd: 0.8,
};

/** `gas`: of what it was born with, still there. `dust`: against the most a spiral can hold. `glow`: the share of its light that meets dust. Each 0 to 1. */
export type Glow = { readonly gas: number; readonly dust: number; readonly glow: number };
/** How a meeting's pass lies for a galaxy: `spin` and `gap` as `discLeft` has them. */
export type Pass = { readonly spin: number; readonly gap: number };
const MIDDLE: Pass = { spin: 0, gap: 1 };

/** The gas its suns have not used up, `x` burn times after its first light: `gasAt`'s (`fate.ts`), the same to the last place in every browser. */
const gasBy = (x: number): number => (x > 0 ? expOf(-x / LONG.gasLong) : 1);
/** The ash held in so much gas: `e g ln(1 / g)`, 1 at the most. */
const ashBy = (x: number): number => (x > 0 ? (2.718281828459045 * gasBy(x) * x) / LONG.gasLong : 0);

/** A cycle's meetings by galaxy, made once for a list. */
const BY_PATCH = new WeakMap<readonly Meeting[], Map<number, Meeting[]>>();
function meetingsBy(meetings: readonly Meeting[], patch: number): readonly Meeting[] {
  let by = BY_PATCH.get(meetings);
  if (by === undefined) {
    by = new Map();
    for (const m of meetings) for (const me of [m.i, m.j]) {
      const own = by.get(me);
      if (own === undefined) by.set(me, [m]);
      else own.push(m);
    }
    BY_PATCH.set(meetings, by);
  }
  return by.get(patch) ?? [];
}

/** What the meetings begun by `f` have left it of its gas: each takes its own share, by how much heavier the other is, evenly over the meeting's length. */
function leftBy(cycle: Cycle & HolePlaces, patch: number, f: number, burnt: (at: number) => number, meetings: readonly Meeting[], passOf: (m: Meeting, patch: number) => Pass | null): number {
  const { kind } = placesOf(cycle);
  const weight = (p: number): number => SURROUND.weights[KIND_IDS[kind[p]]];
  let left = 1;
  for (const m of meetingsBy(meetings, patch)) {
    if (f <= m.start) continue;
    const x = burnt(m.start);
    const stays = discLeft({ ratio: weight(m.i === patch ? m.j : m.i) / weight(patch), gas: gasBy(x), age: ageOf(x), ...(passOf(m, patch) ?? MIDDLE) });
    left *= 1 + (stays - 1) * ease((f - m.start) / Math.max(1e-6, m.len));
  }
  return left;
}

const rounded = (v: number): number => Math.round(v * 1e6) / 1e6;
/**
 * The law, for the galaxy of patch `own` at the moment `f` of its cycle (once a hole has it: as it was then). `meetings`: all of the cycle's (`meetingsOf`), or null while they are not known: then none is
 * counted. `passOf`: how the pass of one lies, where that is known (`pair-map.ts` `passOf`); else the middle one.
 */
export function glowOf(cycle: Cycle & HolePlaces, own: number, f: number, meetings: readonly Meeting[] | null, passOf: (m: Meeting, patch: number) => Pass | null = () => null): Glow {
  const patch = lifePatchOf(own);
  const rails = patchRailsOf(cycle);
  const at = Math.min(f, rails.swallow[patch]);
  const burnt = (g: number): number => Math.max(0, (g - rails.ignite[patch]) / Math.max(1e-6, rails.tau[patch]));
  const x = burnt(at);
  const c = Math.min(1, countAround(cycle, at, patch) / SURROUND.full);
  const held = (1 - GLOW.crowd * c * c) * (meetings === null ? 1 : leftBy(cycle, patch, at, burnt, meetings, passOf));
  const dust = GLOW.holds[KIND_IDS[placesOf(cycle).kind[patch]]] * ashBy(x) * held;
  // (To a millionth: what is counted from sums of the browser's own must not differ by their last place.)
  return { gas: rounded(gasBy(x) * held), dust: rounded(dust), glow: rounded(1 - expOf(-GLOW.thick * dust)) };
}

/** The law's numbers as a galaxy's values carry them to its drawing (as `gasValues` its clouds'; not knobs), and read back: null where there are none. */
export const glowValues = ({ gas, dust, glow }: Glow): { glowGas: number; glowDust: number; glowShare: number } => ({ glowGas: gas, glowDust: dust, glowShare: glow });
export function glowIn(values: Readonly<Record<string, unknown>>): Glow | null {
  const { glowGas: gas, glowDust: dust, glowShare: glow } = values;
  return GLOW.on && typeof gas === 'number' && typeof dust === 'number' && typeof glow === 'number' ? { gas, dust, glow } : null;
}
