import { ageOf, gasAt } from './fate';
import type { Form } from './form-look';
import type { Meeting } from './great';
import { discLeft } from './pair-make';
import { KIND_IDS, type KindId } from './places';
import { SURROUND } from './surroundings';

/**
 * GALAXIES THAT LIVE: what shape a galaxy has at a moment, by what has happened to it. Nobody chooses it and nothing is kept: it is worked out from the moment alone, so it is the same for everybody and runs back
 * when time does.
 *
 *   SMALL    one sees suns, not gas: its disc is as large as the suns made so far fill, equally thick (so its width goes by their root).
 *   UNTIDY   a disc that is mostly gas falls together into a few great lumps; as the gas turns into suns the lumps grow smaller, sink to the middle and make its heart, and the disc lies even.
 *   ARMS     are drawn by cold gas: they come as the lumps go, and fade with the last of the gas, and what is left is a plain disc.
 *   ROUND    every meeting leaves less of the disc (`pair-make.ts` `discLeft`, the one rule for it): what it takes goes round as a swarm.
 * A dwarf is too light to lie down as a disc: it grows, and stays untidy. A giant begins as lumps too, and they run together.
 *
 * PURE: no clock, no screen, no random.
 */
export const FORM = {
  /** How small it is with its first suns, against what it grows to. An ESTIMATE: real galaxies of the first billions of years are seen at a third to a half of the width of today's. */
  least: 0.42,
  /** All lumps while more than the first of it is gas, none under the second. ESTIMATES: real discs are seen lumpy where about half or more of them is gas. */
  lumps: [0.75, 0.25] as const,
  /** Its arms are whole while this much of its gas is left, and gone at the second. ESTIMATES. */
  arms: [0.08, 0.01] as const,
  /** How untidy a pass makes it, at its height. An estimate. */
  stirred: 0.6,
};

const ease = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A cycle's meetings by galaxy, made once for a list. */
const BY_PATCH = new WeakMap<readonly Meeting[], Map<number, Meeting[]>>();
const NONE: readonly Meeting[] = [];
export function meetingsOfPatch(meetings: readonly Meeting[] | null, patch: number): readonly Meeting[] {
  if (meetings === null) return NONE;
  let by = BY_PATCH.get(meetings);
  if (by === undefined) {
    by = new Map();
    for (const m of meetings) for (const p of [m.i, m.j]) {
      const own = by.get(p);
      if (own === undefined) by.set(p, [m]);
      else own.push(m);
    }
    BY_PATCH.set(meetings, by);
  }
  return by.get(patch) ?? NONE;
}

/** A galaxy's life, as the law needs it: its kind, when its first suns came and how long it burns (shares of the cycle), who it meets, and how heavy a kind the other one is. */
export type Life = { readonly kind: KindId; readonly patch: number; readonly ignite: number; readonly tau: number; readonly meetings: readonly Meeting[]; readonly kindOf: (patch: number) => KindId };

/** The shape of a galaxy that lives such a life, at the moment `f`, written into `out`. */
export function formInto(out: Form, life: Life, f: number): Form {
  const { kind, patch, ignite, tau, meetings, kindOf } = life;
  const burnt = (at: number): number => Math.max(0, at - ignite) / Math.max(1e-6, tau);
  const gas = gasAt(burnt(f));
  let disc = 1;
  let stirred = 0;
  for (const m of meetings) {
    const since = (f - m.start) / Math.max(1e-6, m.len);
    if (since <= 0) continue;
    const ratio = SURROUND.weights[kindOf(m.i === patch ? m.j : m.i)] / SURROUND.weights[kind];
    const x = burnt(m.start);
    const stays = discLeft({ ratio, gas: gasAt(x), spin: 0, gap: 1, age: ageOf(x) });
    disc *= 1 + (stays - 1) * ease(0, 1, since);
    // (Most in its middle, and over when it is.)
    stirred = Math.max(stirred, FORM.stirred * Math.min(1, ratio) * 4 * since * (1 - since));
  }
  const untidy = ease(FORM.lumps[1], FORM.lumps[0], gas);
  out.size = Math.sqrt(FORM.least * FORM.least + (1 - FORM.least * FORM.least) * (1 - gas));
  out.rag = kind === 'dwarf' ? 1 : 1 - (1 - untidy) * (1 - stirred);
  out.arms = kind === 'spiral' ? ease(FORM.arms[1], FORM.arms[0], gas) : 0;
  out.round = kind === 'spiral' ? 1 - disc : 0;
  return out;
}
