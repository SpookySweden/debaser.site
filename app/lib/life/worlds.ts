import { greenAt, habitability, HABIT, LIFE_YEARS, type WorldFacts } from './where';

/**
 * PORTABLE: THE LIVING WORLDS OF ONE GALAXY. `where.ts` says what life needs; this reads it for each world of a galaxy under its own sun's own life, once, as years of the universe's age: when it stirs, when it turns green, when it is over,
 * and if it never lives, why not. Who asks for a moment (`stageOf`, `greenOf`, `whyOf`) gives the age. Pure: no clock, no Math.random, nothing kept, inputs never changed.
 *
 * The one shape of a living world: the sky colours and names them by it, and whoever lives there is hung on its `id`.
 */

/** Why a world never bears life. The first that holds, in the order it would stop anything. */
export type Never = 'ground' | 'air' | 'sun' | 'water' | 'frozen' | 'burning' | 'dry' | 'locked' | 'torn' | 'short';
export type LivingWorld = {
  /** The sky's own name for the body (`s16p0`), its system and its place there. */
  readonly id: string;
  readonly system: number;
  readonly planet: number;
  readonly kind: string;
  readonly facts: WorldFacts;
  /** What else of it may tell who comes to live there: its sunlight (about 1 for a mild world), how many moons it has, and how many suns. */
  readonly light: number;
  readonly moons: number;
  readonly suns: number;
  /** The years its sun lights, life stirs, the ground is green, and it is over (its sun swells); null: never. */
  readonly litAt: number | null;
  readonly stirsAt: number | null;
  readonly greenAt: number | null;
  readonly endsAt: number | null;
  readonly never: Never | null;
};
/** A world as the sky has it, and its sun's quiet life in years (null: it never lights; it never ends). */
export type WorldAsk = { id: string; system: number; planet: number; kind: string; seed: number; water: number; air: number; living: number; light: number; moons: number; suns: number; litAt: number | null; outAt: number | null };

/** What stops life on a kind of world that has air and too little mild, wet ground. */
const STOPS: Readonly<Record<string, Never>> = { ice: 'frozen', volcanic: 'burning', desert: 'dry', salt: 'dry', eye: 'locked', shattered: 'torn' };
const GROUNDLESS: ReadonlySet<string> = new Set(['gas', 'anomaly']);

/**
 * How long life takes over a world's land, from its first wet ground to its last dry one: on Earth some 450 million years, from the first plants on a shore to the grasslands (and which ground comes when: `terrain/alive.ts`). Once its sun
 * swells it all goes again, the last to come first, in a third of that.
 */
export const SPREAD = { green: 450e6, fades: 150e6 } as const;

export function livingWorld(ask: WorldAsk): LivingWorld {
  const { id, system, planet, kind, light, moons, suns, litAt, outAt } = ask;
  const facts: WorldFacts = { seed: ask.seed, litAt, outAt, water: ask.water, living: ask.living, thick: ask.air > 0 };
  const none = (never: Never): LivingWorld => ({ id, system, planet, kind, facts, light, moons, suns, litAt, stirsAt: null, greenAt: null, endsAt: null, never });
  if (GROUNDLESS.has(kind)) return none('ground');
  if (!facts.thick) return none('air');
  if (litAt === null) return none('sun');
  if (facts.water <= 0) return none('water');
  // (What its ground is, asked of a sun that burns: how long it burns is the next question.)
  if (habitability({ ...facts, outAt: null }, litAt) < HABIT.line) return none(STOPS[kind] ?? 'dry');
  const green = greenAt(facts);
  const stirsAt = Math.max(litAt, LIFE_YEARS.igniteFrom);
  if (green === null || (outAt !== null && stirsAt >= outAt)) return none('short');
  return { id, system, planet, kind, facts, light, moons, suns, litAt, stirsAt, greenAt: outAt !== null && green >= outAt ? null : green, endsAt: outAt, never: null };
}

export type Stage = 'BARE' | 'STIRRING' | 'GREEN' | 'OVER';
export function stageOf(w: LivingWorld, years: number): Stage {
  if (w.never !== null || w.stirsAt === null || years < w.stirsAt) return 'BARE';
  if (w.endsAt !== null && years >= w.endsAt) return 'OVER';
  return w.greenAt !== null && years >= w.greenAt ? 'GREEN' : 'STIRRING';
}

const held = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u);
/** How far life has come over its land, 0 to 1: over `SPREAD.green` years, and back over `SPREAD.fades` once its sun swells. */
export function greenOf(w: LivingWorld, years: number): number {
  if (w.never !== null || w.greenAt === null || years < w.greenAt) return 0;
  const up = (at: number): number => held((at - (w.greenAt as number)) / SPREAD.green);
  if (w.endsAt === null || years < w.endsAt) return up(years);
  return up(w.endsAt) * (1 - held((years - w.endsAt) / SPREAD.fades));
}
/** How far life has come in its shallow seas, 0 to 1: first of all, from the day it stirs until the land begins (or a hundred million years, where it never does); gone with its land. */
export function seaOf(w: LivingWorld, years: number): number {
  if (w.never !== null || w.stirsAt === null || years < w.stirsAt) return 0;
  const until = w.greenAt ?? w.stirsAt + 100e6;
  const up = (at: number): number => held((at - (w.stirsAt as number)) / Math.max(1, until - (w.stirsAt as number)));
  if (w.endsAt === null || years < w.endsAt) return up(years);
  return up(w.endsAt) * (1 - held((years - w.endsAt) / SPREAD.fades));
}

const NEVER: Readonly<Record<Never, string>> = {
  ground: 'NO GROUND TO STAND ON', air: 'NO AIR', sun: 'NO SUN YET', water: 'NO WATER', frozen: 'FROZEN, TOO FAR FROM ITS SUN', burning: 'FIRE, TOO NEAR ITS SUN', dry: 'TOO DRY', locked: 'ONE SIDE ALWAYS DAY, ONE ALWAYS NIGHT',
  torn: 'ITS GROUND IS TORN UP STILL', short: 'ITS SUN WENT TOO SOON',
};
/** A span of years in round words. */
export function spanWords(years: number): string {
  const [n, unit] = years >= 1e9 ? [years / 1e9, 'BILLION'] : [years / 1e6, 'MILLION'];
  const text = n >= 10 ? String(Math.round(n)) : n.toFixed(1);
  return years < 1e6 ? 'UNDER A MILLION YEARS' : `${text.replace(/\.0$/, '')} ${unit} YEARS`;
}
/** What a world is now and why, in one line. */
export function whyOf(w: LivingWorld, years: number): string {
  if (w.never !== null) return `BARE: ${NEVER[w.never]}`;
  const stage = stageOf(w, years);
  if (stage === 'BARE') return 'BARE: ITS SUN IS NOT ALIGHT YET';
  if (stage === 'STIRRING') return `LIFE STIRS: ITS SUN HAS BURNT FOR ${spanWords(years - (w.litAt as number))}`;
  if (stage === 'OVER') return `LIFE IS OVER: ITS SUN SWELLED ${spanWords(years - (w.endsAt as number))} AGO`;
  return `GREEN FOR ${spanWords(years - (w.greenAt as number))}: AIR, ${Math.round(w.facts.water * 100)}% SEA, A MILD SUN`;
}
