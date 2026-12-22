import type { Values } from '../knobs';

/**
 * FOUR WAYS OF SEEING, the switch: what each layer is called, its one true line, what it is on a hover, and which comes next
 * (Luke, 2026-12-22: "design multiple switchable layers to view everything through"). The corner words, the V key and the
 * settings row all read this. Which is on: `./seen-in.ts`.
 */
export type Way = { readonly id: 'natural' | 'gases' | 'heat' | 'weight'; readonly label: string; readonly line: string; readonly tip: string };

export const WAYS: readonly Way[] = [
  { id: 'natural', label: 'NATURAL', line: 'RED IS HYDROGEN', tip: 'WHAT A CAMERA TAKES IN A LONG EXPOSURE. YOUR EYE WOULD SEE GREY: IN THE DARK IT LOSES RED FIRST' },
  { id: 'gases', label: 'GASES', line: 'GOLD HYDROGEN, TEAL OXYGEN, RED SULPHUR', tip: 'THREE NARROW FILTERS, ONE GAS EACH. WHERE EACH GAS GLOWS IS TRUE, THE COLOURS ARE CHOSEN' },
  { id: 'heat', label: 'HEAT', line: 'DUST TURNS TO MIST', tip: 'INFRARED LIGHT: IT PASSES THROUGH DUST, AND WARM DUST GLOWS. SHORT WAVES SHOWN BLUE, LONG ONES RED' },
  { id: 'weight', label: 'WEIGHT', line: 'NO LIGHT: WHERE THE MASS IS', tip: 'A MAP, NOT A PICTURE: MASS IS FOUND BY THE LIGHT IT BENDS AND THE WAY THINGS MOVE. MOST OF IT GIVES NO LIGHT AT ALL' },
];

/** The way of seeing these settings ask for (one that is none reads as the first). */
export const wayOf = (values: Values): Way => WAYS.find((way) => way.id === values.layer) ?? WAYS[0];
/** What it is, on a hover. */
export const wayTip = (values: Values): string => (ownColours(values) ? 'OMEGA IN PICKED COLOURS, NOT A CAMERA’S. COLOURS: TRUE IN ITS SETTINGS GIVES THE CAMERA’S' : wayOf(values).tip);
const ownColours = (values: Values): boolean => wayOf(values).id === 'natural' && values.colours !== 'true';
/** The one after it, round and round. */
export const nextWay = (values: Values): Way => WAYS[(WAYS.indexOf(wayOf(values)) + 1) % WAYS.length];
/** The corner's words. NATURAL in picked COLOURS (the reader's, or a worn look's) is no camera's, so it says no more than that. */
export function seenIn(values: Values): string {
  const way = wayOf(values);
  return ownColours(values) ? 'SEEN IN PICKED COLOURS' : `SEEN IN ${way.label}. ${way.line}`;
}
