/**
 * CYCLICAL OMEGA's clock and its phases (SPEC-starfield-2.md; Luke, 2026-12-05). Luke's cosmology, Cyclical Omega (his
 * philosophy project, claims B1-B9), as a background: one cycle runs on the REAL clock, the same moment for everyone (his
 * answer "Real clock, same for all (Recommended)"), about an hour by default ("About an hour").
 *
 * The phase words are his own (his glossary and his confirmed claims), and the readout shows only them. Plain numbers: no
 * browser, so the checks run the same code the site does.
 */

import { momentAt, PACE } from '../starfieldplus/shared-pace';

/** The moment cycle 0 began: every visitor counts cycles from here, so everyone is at the same point of the same cycle. */
export const CYCLE_EPOCH = Date.UTC(2026, 11, 5, 0, 0, 0);

/**
 * A universe kept for looking (THE TRUE MAP, `?truemap=1`): this tab's clock starts `at` (in cycles: the whole part is the universe's number, the rest how far through it is) at the real moment `from`, and runs on at a cycle of
 * `minutes`. Null, as everywhere else: the one clock of everybody.
 */
export type Pin = { readonly at: number; readonly from: number; readonly minutes: number };
export const PINNED: { by: Pin | null } = { by: null };
/** How long a cycle is, in ms, by the CYCLE knob. */
const lengthOf = (minutes: number): number => Math.max(CYCLE_MINUTES.least, Math.min(CYCLE_MINUTES.most, minutes)) * 60_000;
const pinnedMs = ({ at, from, minutes }: Pin, real: number): number => CYCLE_EPOCH + at * lengthOf(minutes) + real - from;
/** The CYCLE knob turned: a pinned universe stays, as far through as it is, and only goes quicker or slower from here. */
export function keepPin(minutes: number, real: number): void {
  const { by } = PINNED;
  if (by === null || lengthOf(minutes) === lengthOf(by.minutes)) return;
  PINNED.by = { at: (pinnedMs(by, real) - CYCLE_EPOCH) / lengthOf(by.minutes), from: real, minutes };
}

/** ONE SHARED UNIVERSE: how far SERVER's clock is ahead of this computer's (ms; 0 unless it is asked for), and the real time by it. */
export const HOUR = { off: 0 };
export const realNow = (): number => Date.now() + HOUR.off;

/** THE SHARED PACE (`starfieldplus/shared-pace.ts`): the universe's moment at a real one, both in ms. Switched off it is the real clock's own. */
export const universeMs = (real: number): number => (PINNED.by !== null ? pinnedMs(PINNED.by, real) : PACE.on ? CYCLE_EPOCH + momentAt((real - CYCLE_EPOCH) / 1000) * 1000 : real);

/** One cycle, in minutes, as it comes (CYCLE knob: 10 minutes to 3 hours). */
export const CYCLE_MINUTES = { least: 10, most: 180, default: 60 }; /* REAL B1 */

export type PhaseId = 'open' | 'pbh' | 'dark' | 'friction' | 'horizon' | 'pointb' | 'rescale';

export type Phase = { id: PhaseId; word: string; from: number; to: number };

/**
 * The seven phases, as shares of one cycle (SPEC "What Luke sees, phase by phase"). `word` is on no screen: what is shown is `cosmology.ts`'s acts (one set of names).
 * OPEN MOMENT: his B7 ("the open moment"). THE GOO: his word (2026-12-22; the id stays `pbh`). DARK MATTER, FRICTION, EVENT
 * HORIZON, POINT B: his glossary. THAT IS THIS AND THIS IS THAT: his phrase (B4), shown while the zoom carries one cycle into the next.
 */
export const PHASES: readonly Phase[] = [
  { id: 'open', word: 'OPEN MOMENT', from: 0, to: 0.02 },
  { id: 'pbh', word: 'THE GOO', from: 0.02, to: 0.08 },
  { id: 'dark', word: 'DARK MATTER', from: 0.08, to: 0.25 },
  { id: 'friction', word: 'FRICTION', from: 0.25, to: 0.6 },
  { id: 'horizon', word: 'EVENT HORIZON', from: 0.6, to: 0.85 },
  { id: 'pointb', word: 'POINT B', from: 0.85, to: 0.92 },
  { id: 'rescale', word: 'THAT IS THIS AND THIS IS THAT', from: 0.92, to: 1 },
];

/** Where POINT B begins: from here to the end of the cycle the universe itself does not change (B3, B7: no change, no time). */
export const STILL_FROM = 0.85;
/** Where the zoom into the next cycle begins. */
export const RESCALE_FROM = 0.92;
/** Where the new cycle has spread out to its full size (the end of THE GOO). */
export const SPREAD_TO = 0.08;

/**
 * How far the zoom goes, as a natural log: at the turn of the cycle the universe is shown 1/16 of its size, tiled (it is
 * periodic), so the screen stays full and the black holes are the size of dust. The new cycle starts at the same size and
 * spreads back out, so the join has no cut (B7: "Dispersal is rescaling, not splitting"). Push 3 drew it: at 1/64 the
 * whole universe was 8 by 4 squares, and the screen a wallpaper of one small tile; at 1/16 (32 by 16) the holes are
 * already smaller than a square and the repeat is too big to read as a pattern.
 */
export const ZOOM_LN = Math.log(16);

/**
 * Where the next cycle starts to show through the zoom's dust, square by square, until at the turn it is all there: the
 * zoom's last frame is the next cycle's first (B4, "That is this and this is that").
 */
export const DISSOLVE_FROM = 0.985;

/** Which cycle it is and how far through (0 to 1), at this real time. `offset` (in cycles) puts a sibling at its own point. */
export function cycleAt(nowMs: number, minutes: number, offset = 0): { n: number; f: number } {
  const length = lengthOf(minutes);
  const t = (nowMs - CYCLE_EPOCH) / length + offset;
  const n = Math.floor(t);
  return { n, f: t - n };
}

/** The phase at this point of a cycle. */
export function phaseAt(f: number): Phase {
  for (const phase of PHASES) if (f < phase.to) return phase;
  return PHASES[PHASES.length - 1];
}

/** The moment the universe itself is at: the cycle's point, held at POINT B's start from then to the end (nothing changes). */
export function universeTime(f: number): number {
  return Math.min(f, STILL_FROM);
}

/** A smooth 0-to-1 ease (zero slope at both ends), so nothing starts or stops with a jolt. */
export function ease(u: number): number {
  const t = Math.min(1, Math.max(0, u));
  return t * t * (3 - 2 * t);
}

/**
 * How big the universe is shown, 1 at full size. During the zoom it shrinks from 1 to e^-ZOOM_LN; through OPEN MOMENT and
 * THE GOO the new cycle grows back from e^-ZOOM_LN to 1. So the last frame of one cycle and the first of the
 * next are drawn at the same size.
 */
export function scaleAt(f: number): number {
  if (f >= RESCALE_FROM) return Math.exp(-ZOOM_LN * ease((f - RESCALE_FROM) / (1 - RESCALE_FROM)));
  if (f < SPREAD_TO) return Math.exp(-ZOOM_LN * (1 - ease(f / SPREAD_TO)));
  return 1;
}

/** Where the web starts to grow, the growth curve's steepness, and where it is full. */
const GROW_FROM = 0.06;
const GROW_TO = STILL_FROM;
const GROW_PACE = 0.16;
/** The faint first ripples before the web grows (the old holes' pattern, faintly there at the OPEN MOMENT). */
const RIPPLE = 0.04;

/**
 * How far the web has grown, 0 to 1 (the Zel'dovich growth factor, in units of its value at POINT B). A faint `RIPPLE` while
 * the new cycle spreads, then fast growth through DARK MATTER that slows through FRICTION and EVENT HORIZON, as the real
 * universe's did. Held at 1 from POINT B on. Always rising.
 */
export function growthAt(f: number): number {
  const t = universeTime(f);
  if (t <= GROW_FROM) return (RIPPLE * Math.max(0, t)) / GROW_FROM;
  const whole = 1 - Math.exp(-(GROW_TO - GROW_FROM) / GROW_PACE);
  const part = (1 - Math.exp(-(t - GROW_FROM) / GROW_PACE)) / whole;
  return RIPPLE + (1 - RIPPLE) * Math.min(1, part);
}

/** The point of the cycle at which the web has grown to `g` (the inverse of `growthAt`); Infinity if it never does. */
export function timeOfGrowth(g: number): number {
  if (!(g <= 1)) return Infinity;
  if (g <= RIPPLE) return (Math.max(0, g) * GROW_FROM) / RIPPLE;
  const whole = 1 - Math.exp(-(GROW_TO - GROW_FROM) / GROW_PACE);
  const part = (g - RIPPLE) / (1 - RIPPLE);
  const inside = 1 - part * whole;
  return inside <= 0 ? GROW_TO : Math.min(GROW_TO, GROW_FROM - GROW_PACE * Math.log(inside));
}
