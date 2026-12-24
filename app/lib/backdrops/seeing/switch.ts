import type { Values } from '../knobs';
import { HEARTH } from '../starfieldplus/hearth';
import type { LensId } from './layers';

/**
 * FOUR WAYS OF SEEING, the switch: what each layer is called, its one true line, what it is on a hover, and which comes next
 * (Luke, 2026-12-22: "design multiple switchable layers to view everything through"). The corner words, the V key and the
 * settings row all read this. Which is on: `./seen-in.ts`.
 */
export type Way = { readonly id: 'natural' | 'gases' | 'heat' | 'weight' | LensId; readonly label: string; readonly line: string; readonly tip: string };

export const WAYS: readonly Way[] = [
  { id: 'natural', label: 'NATURAL', line: 'RED IS HYDROGEN', tip: 'WHAT A CAMERA TAKES IN A LONG EXPOSURE. YOUR EYE WOULD SEE GREY: IN THE DARK IT LOSES RED FIRST' },
  { id: 'gases', label: 'GASES', line: 'GOLD HYDROGEN, TEAL OXYGEN, RED SULPHUR', tip: 'THREE NARROW FILTERS, ONE GAS EACH. WHERE EACH GAS GLOWS IS TRUE, THE COLOURS ARE CHOSEN' },
  { id: 'heat', label: 'HEAT', line: 'DUST TURNS TO MIST', tip: 'INFRARED LIGHT: IT PASSES THROUGH DUST, AND WARM DUST GLOWS. SHORT WAVES SHOWN BLUE, LONG ONES RED' },
  { id: 'weight', label: 'WEIGHT', line: 'NO LIGHT: WHERE THE MASS IS', tip: 'A MAP, NOT A PICTURE: MASS IS FOUND BY THE LIGHT IT BENDS AND THE WAY THINGS MOVE. MOST OF IT GIVES NO LIGHT AT ALL' },
];

/**
 * WHAT A GALAXY IS (docs/lanes/hearth-ways/BRIEF.md): five more, on the key I, for one seen whole from outside (HEARTH). `none`: what is said where there is nothing of it to
 * show; `near`: what one sees nearer than that, where today's four have it.
 */
export type Lens = Way & { readonly id: LensId; readonly none: string; readonly near: string };
export const LENSES: readonly Lens[] = [
  { id: 'left', label: 'WHAT IS LEFT', line: 'BLUE IS FULL, RED IS SPENT', tip: 'BLUE: GAS AND YOUNG SUNS, STILL TO BURN. RED: OLD SUNS AND NO GAS, NEARLY DONE', none: '', near: 'ONLY A GALAXY SEEN WHOLE SHOWS IT. HERE AS NATURAL' },
  { id: 'happening', label: 'WHAT IS HAPPENING', line: 'BRIGHT IS NOW', tip: 'WHERE SUNS ARE BEING BORN AND GAS RUNS INTO GAS, FROM EMBER TO WHITE. WHERE NOTHING HAPPENS IT IS DARK', none: 'NEXT TO NOTHING: NO GAS LEFT TO MAKE SUNS OF', near: 'HERE, THE GAS THAT GLOWS: AS GASES' },
  { id: 'goo', label: 'THE GOO', line: 'THE DARK PART ALONE, FAR WIDER', tip: 'THE DARK MATTER THE GALAXY HANGS IN, ROUND AND FAR WIDER THAN ITS LIGHT, WHICH IS ONLY A GHOST HERE', none: '', near: 'HERE, WHAT WEIGHS: AS WEIGHT' },
  { id: 'sealed', label: 'WHAT IS SEALED', line: 'KEPT FOR GOOD. THE RINGS SHOW WEIGHT, NOT SIZE', tip: 'ITS BLACK HOLES, AS MARKS ON A CHART. A RING STANDS FOR HOW HEAVY ONE IS: AT TRUE SIZE NONE COULD BE SEEN', none: 'NOTHING: IT HAS NO BLACK HOLE', near: 'ONLY A GALAXY SEEN WHOLE SHOWS IT. HERE AS NATURAL' },
  { id: 'hot', label: 'HOW HOT', line: 'BLUE COLD, GOLD AND WHITE HOT', tip: 'COLD GAS BLUE, NEW SUNS GOLD AND WHITE, AND ROUND IT ALL A THIN GAS HOTTER THAN ANY SUN, TOO THIN TO SHOW BUT RED', none: '', near: 'HERE, WHAT IS WARM: AS HEAT' },
];
const lensIn = (values: Values): Lens | undefined => (HEARTH.on ? LENSES.find((lens) => lens.id === values.layer) : undefined);
/** All there are to choose from: the four, and with HEARTH the five. */
export const allWays = (): readonly Way[] => (HEARTH.on ? [...WAYS, ...LENSES] : WAYS);
/** The way of seeing these settings ask for (one that is none reads as the first). */
export const wayOf = (values: Values): Way => lensIn(values) ?? WAYS.find((way) => way.id === values.layer) ?? WAYS[0];
/** OMEGA's quiet readings, with HEARTH: how much of the galaxy is seen as one from outside (0 to 1); and above 0 where the way it is seen in has nothing to show. */
export const OUTSIDE_READING = 'seen-whole';
export const NOTHING_READING = 'seen-nothing';
const readingOf = (meters: readonly { id: string; value: number }[], id: string): number => meters.find((meter) => meter.id === id)?.value ?? 0;
/** What it is, on a hover. */
export const wayTip = (values: Values, meters: readonly { id: string; value: number }[] = []): string => (nothingToWeigh(values, meters) ? 'STANDING ON A WORLD, EVERYTHING PULLS YOU THE SAME WAY: DOWN. RISE BACK INTO ORBIT AND THE MAP RETURNS' : ownColours(values) ? 'OMEGA IN PICKED COLOURS, NOT A CAMERA’S. COLOURS: TRUE IN ITS SETTINGS GIVES THE CAMERA’S' : wayOf(values).tip);
const ownColours = (values: Values): boolean => wayOf(values).id === 'natural' && values.colours !== 'true';
/** The next of the five, round and round (the key I): the first of them, from any of the four. */
export const nextLens = (values: Values): Way => LENSES[(LENSES.findIndex((lens) => lens.id === wayOf(values).id) + 1) % LENSES.length];
/** The one after it, round and round (from one of the five, home to the first). */
export const nextWay = (values: Values): Way => WAYS[(WAYS.indexOf(wayOf(values)) + 1) % WAYS.length];
/** OMEGA's quiet reading: above 0 while you are down on a world (`../cyclical/dive.ts`, `onWorld`), where WEIGHT has nothing to map and shows what NATURAL does. */
export const ON_WORLD_READING = 'on-world';
/** WEIGHT is on and there is nothing for it to map: you are down on a world. */
export const nothingToWeigh = (values: Values, meters: readonly { id: string; value: number }[]): boolean => wayOf(values).id === 'weight' && meters.some((meter) => meter.id === ON_WORLD_READING && meter.value > 0);
/** The short line under a way's name, as it is just now: what it shows, that there is nothing of it here, or what one sees instead so near. */
export function lineNow(values: Values, meters: readonly { id: string; value: number }[] = []): string {
  const level = nothingToWeigh(values, meters);
  if (level) return 'ALL ONE PULL DOWN HERE. SHOWN AS NATURAL';
  if (ownColours(values)) return 'IN PICKED COLOURS';
  const lens = lensIn(values);
  if (readingOf(meters, NOTHING_READING) > 0) return lens?.none || 'HARDLY ANY GAS LEFT TO GLOW';
  if (lens !== undefined && readingOf(meters, OUTSIDE_READING) < 0.5) return lens.near;
  return wayOf(values).line;
}
/** The corner's words. NATURAL in picked COLOURS (the reader's, or a worn look's) is no camera's, so it says no more than that. */
export function seenIn(values: Values, meters: readonly { id: string; value: number }[] = []): string {
  const way = wayOf(values);
  if (lensIn(values) !== undefined) return `${way.label}. ${lineNow(values, meters)}`;
  if (nothingToWeigh(values, meters)) return 'WEIGHT: ALL ONE PULL DOWN HERE. SHOWN AS NATURAL';
  return ownColours(values) ? 'SEEN IN PICKED COLOURS' : `SEEN IN ${way.label}. ${way.line}`;
}
