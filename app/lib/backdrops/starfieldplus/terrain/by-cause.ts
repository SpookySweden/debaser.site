/**
 * CLIMATE FIRST: what the land, its air and its colours ask of a world, in place of its name (docs/lanes/climate-first). Each answer comes from the world's own causes (`World.first`): how dry, how frozen, how much
 * open fire, how much sea. A world made without them (the switch off, a kept one) has only its name to go by, and gets what that name meant: this is the one place where the climate's five names
 * (temperate, ocean, desert, ice, volcanic) are read by anything but words on the screen. The others (eye, drowned, salt, shattered, metal, airless) say what a world is made of or has been through: causes themselves.
 */
import type { World, WorldKind } from './planet';

type Asks = Pick<World, 'kind' | 'first'>;

/** Most of its land is dry. */
export const isDry = (w: Asks): boolean => (w.first === undefined ? w.kind === 'desert' : w.first.dry > 0.55 && w.first.ice < 0.6);
/** Frozen from pole to pole, or nearly. */
export const isFrozen = (w: Asks): boolean => (w.first === undefined ? w.kind === 'ice' : w.first.ice > 0.6);
/** Most of its ground is open fire's. */
export const isBurning = (w: Asks): boolean => (w.first === undefined ? w.kind === 'volcanic' : w.first.fire > 0.5 && w.first.ice <= 0.6);
/** Rain and rivers make its land: neither frozen through nor burning. */
export const isRained = (w: Asks): boolean => (w.first === undefined ? w.kind === 'temperate' || w.kind === 'ocean' || w.kind === 'desert' : w.first.ice <= 0.6 && w.first.fire <= 0.5);
/** Mist lies in its hollows: a wet world, warm or cold. */
export const isMisty = (w: Asks): boolean => (w.first === undefined ? w.kind === 'temperate' || w.kind === 'ocean' || w.kind === 'ice' : w.first.water > 0.2 && !isDry(w)) || w.kind === 'eye' || w.kind === 'drowned';

/** Which of the tables made for the five names its ground goes by, where there is one table for each and no between (its worn shapes, what falls in its storms): by what leads in it. */
export const tableOf = (w: Asks): WorldKind => (w.first === undefined ? w.kind : isFrozen(w) ? 'ice' : isBurning(w) ? 'volcanic' : isDry(w) ? 'desert' : w.first.water > 0.8 ? 'ocean' : 'temperate');

/** What its air is full of besides a clear blue, each by its share: dust, frost, sulphur, the blue of much sea. (None by name: that is `atmosphere.ts`'s own table.) */
export function airOfWorld(w: Asks): readonly (readonly [WorldKind, number])[] {
  const { first } = w;
  if (first === undefined) return [];
  const part = (a: number, b: number, x: number): number => Math.min(1, Math.max(0, (x - a) / (b - a)));
  return [['ocean', part(0.5, 0.85, first.water)], ['desert', part(0.35, 0.8, first.dry) * (1 - part(0.4, 0.9, first.ice))], ['ice', part(0.3, 0.8, first.ice)], ['volcanic', part(0.3, 0.8, first.fire) * (1 - part(0.4, 0.9, first.ice))]];
}

/** Strings of islands its sea may have: hot places under a wide sea. */
export const stringsOf = (w: Asks): number => (w.first === undefined ? (w.kind === 'ocean' ? 5 : w.kind === 'temperate' ? 2 : 0) : Math.round(Math.min(1.5, w.first.inside) * 5 * w.first.water * w.first.water));
