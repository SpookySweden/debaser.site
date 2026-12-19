import { mix, pixel, shade } from '../engine';
import { hash } from './rails';
import { patchIndexOf, placesOf } from './places';
import type { Cycle } from './rails';

/**
 * UV1b DWARFS, TWO WAYS (GALAXY-LIFE 16.6): a dwarf galaxy is not a steady cell. One that still burns sparkles, lit blue-white for a
 * few seconds at a time and dimmer between (the harder it burns the more often, a void's dwarfs longest but faintly); a spent one is a
 * steady dim cell in its own red. Pure: the moment comes from the caller, never from chance, so two visitors at the same moment see
 * the same cells lit. Giants and spirals are never touched. Cost: a hash and a few multiplies for each dwarf, nothing allocated.
 */
export const DWARFS = {
  on: true,
  /** Potential (what it has left, 0 to 1) under which a dwarf is spent: salmon and redder on the ramp. */
  spentBelow: 0.25,
  /** A lit spell is one slot long (ms); the slot's own hash says whether it is lit. */
  slotMs: 4000,
  /** How long the light takes to come up or go down at a slot's edge (ms): a slow swell, so the field never flickers. */
  swellMs: 1500,
  /** The share of slots lit: from a dwarf barely burning to one burning fully. */
  chance: { least: 0.12, most: 0.7 },
  /** What a void dwarf's light reaches (of a knot's or thread's): dark, twinkling faintly. */
  voidLight: 0.45,
  /** The brightness a lit-less burning dwarf rests at, a spent one's steady dim, and a lit one's lift. */
  rest: 0.62,
  spentDim: 0.7,
  lift: 1.35,
  /** The colour a lit dwarf goes toward, and how far at full light. */
  blueWhite: pixel(200, 222, 255),
  toward: 0.55,
};

/** 0 not a dwarf, 1 a dwarf in a void, 2 any other dwarf: each matter dot of a cycle, made once. */
const CLASSES = new WeakMap<object, Uint8Array>();
export function dwarfClassOf(cycle: Cycle): Uint8Array {
  const kept = CLASSES.get(cycle);
  if (kept) return kept;
  const places = placesOf(cycle);
  const m = cycle.matter;
  const out = new Uint8Array(m.n);
  for (let i = 0; i < m.n; i += 1) {
    const patch = patchIndexOf(m.qx[i], m.qy[i]);
    if (places.home[patch] === 1 || places.kind[patch] !== 0) continue;
    out[i] = places.place[patch] === 0 ? 1 : 2;
  }
  CLASSES.set(cycle, out);
  return out;
}

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/**
 * How lit a burning dwarf `dot` is at `moment` (ms), 0 to 1: its slot's hash against its chance, swelling into the next slot's over
 * `swellMs` at the slot's end. `burn` is its burning, 0 to 1. Same inputs, same answer.
 */
export function litAt(dot: number, burn: number, moment: number): number {
  const chance = DWARFS.chance.least + (DWARFS.chance.most - DWARFS.chance.least) * Math.min(1, Math.max(0, burn));
  // Each dwarf has its own offset, so the slots do not change together.
  const at = moment / DWARFS.slotMs + (hash(dot, 91) & 1023) / 1024;
  const slot = Math.floor(at);
  const now = hash(dot, slot, 17) / 4294967296 < chance ? 1 : 0;
  const into = (at - slot) * DWARFS.slotMs - (DWARFS.slotMs - DWARFS.swellMs);
  if (into <= 0) return now;
  const next = hash(dot, slot + 1, 17) / 4294967296 < chance ? 1 : 0;
  return now + (next - now) * smooth(into / DWARFS.swellMs);
}

/**
 * A dwarf's ink: `ink` is its steady colour by what it has left and how hard it burns. A spent one (or one not burning at all) is that
 * colour a little dimmer, steady. A burning one rests dimmer and comes up blue-white while lit. `calm` (reduced motion, or the clock
 * running too fast to read) gives the steady dim cell. `klass` from `dwarfClassOf`.
 */
export function dwarfInk(ink: number, klass: number, dot: number, potential: number, burn: number, moment: number, calm: boolean): number {
  if (!DWARFS.on || klass === 0) return ink;
  if (potential < DWARFS.spentBelow || burn <= 0.02 || calm) return shade(ink, DWARFS.spentDim);
  const light = litAt(dot, burn, moment) * (klass === 1 ? DWARFS.voidLight : 1);
  const base = shade(ink, DWARFS.rest);
  if (light <= 0) return base;
  return mix(base, shade(DWARFS.blueWhite, DWARFS.lift), light * DWARFS.toward);
}
