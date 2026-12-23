/**
 * A GALAXY'S BOOK, HANDED OUT IN ONE PLACE (`book.ts` is the rule): whoever asks (the sparkle, the suns as they are now, the clouds) reads
 * the same one. Written once from the galaxy as it was dealt and its fate, a little at a time by whoever asks, and kept as long as the galaxy is.
 */
import type { StarState } from '../starfieldplus/state';
import type { VariedSystem } from './variety';
import { type Book, pairOf, writing } from './book';
import type { Fate } from './fate';
import type { Field } from './field';
import { PURSE } from './purse';
import { passesAt, spinOf } from './sun-fate';

/** The book's story stops here, wherever the galaxy is (a share of the cycle: the last act, when all holds still). */
export const STORY_TO = 0.85;

type Held = { readonly name: string; book: Book | null; readonly run: Generator<void, Book, void> };
const HELD = new WeakMap<object, Held>();

/** (One that has only come by is no partner it was born with: `wander-play.ts` asCompanion; else the book would hang on when you came.) A galaxy as the book reads it: its suns as dealt, with their close partners, and the gas they stand in. */
export function bookInput(systems: StarState['systems'], field: Pick<Field, 'at' | 'radius' | 'kind'>, seed: number, fate: Fate): Parameters<typeof writing>[0] {
  const { radius } = field;
  const suns = systems.map((s) => ({ x: s.x, y: s.y, z: s.z, mass: s.mass, heat: s.heat, pair: pairOf(s as VariedSystem), spin: spinOf(s.planets.length, (s as VariedSystem).companions?.some((c) => c.role === 'wide' && c.shows === undefined) === true), passes: passesAt(Math.hypot(s.x, s.y, s.z), radius) }));
  return { seed, suns, gas: (s) => field.at(s.x, s.y, s.z).gas, from: fate.ignite, tau: fate.tau, until: Math.min(fate.swallow, STORY_TO), lives: 'true', keeps: 1 - PURSE.thrown[field.kind] };
}

/** The book of `sky`'s galaxy, a piece at a time (one already written is there at once). */
export function* readingBook(sky: StarState, seed: number, fate: Fate): Generator<void, Book, void> {
  const name = `${seed}/${fate.ignite}/${fate.tau}/${fate.swallow}`;
  let held = HELD.get(sky.systems);
  if (held === undefined || held.name !== name) {
    const field = sky.portrait?.field as unknown as Field;
    held = { name, book: null, run: writing(bookInput(sky.systems, field, seed, fate)) };
    HELD.set(sky.systems, held);
  }
  while (held.book === null) {
    const step = held.run.next();
    if (step.done === true) held.book = step.value;
    else yield;
  }
  return held.book;
}
