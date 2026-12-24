/**
 * SHOW VIEW's corner (docs/lanes/show-and-true/BRIEF-2.md): only what a room reads. The time and age, the width with NOT TO SCALE,
 * the sky's temperature, and inside a galaxy or on a world what that place is. Short lines, so that the panel covers at most a
 * tenth of the screen (`Temp/check-show-corner.cjs`). Pure: the corner's own words, cut and laid out.
 */
import { measuresAt, NO_SCALE } from './cosmology';
import { cycleAt } from './cycle';
import { STAGES, stageWord } from './fate';
import { auWords, groundLine, KINDS, readoutAt, widthReadout } from './readout';
import { skyLine } from './sky-temperature';

/** The most letters a line holds: what two joined facts must fit in, and a longer width is cut at. */
export const SHOW_LINE = 26;

export type ShowLine = { kind: 'time' | 'width' | 'sky' | 'place'; text: string };

/** Two facts on one line where they fit, else one under the other. */
const joined = (a: string, b: string): string[] => (`${a} · ${b}`.length <= SHOW_LINE ? [`${a} · ${b}`] : [a, b]);

/** The corner's width line without its phase word, cut before `OF` or before `LIGHT-YEARS`. */
function widthParts(line: string): string[] {
  const [figure, ...rest] = line.split(' · ');
  const of = figure.indexOf(' OF ');
  const cut = of > 0 ? of : figure.length > SHOW_LINE ? figure.indexOf(' LIGHT-YEAR') : -1;
  const parts = cut > 0 ? [figure.slice(0, cut), figure.slice(cut + 1)] : [figure];
  if (!rest.includes('NOT TO SCALE')) return parts;
  return [...parts.slice(0, -1), ...joined(parts[parts.length - 1], 'NOT TO SCALE')];
}

/** What the place is, inside a galaxy (`scale` 1 to 3: a galaxy, a system, a world); none on the web. */
function placeParts(of: (id: string) => number | undefined, measured: boolean): string[] {
  const scale = of('scale');
  if (scale === undefined || scale < 1) return [];
  // (Not lit yet: nothing of a galaxy is said, as in the corner.)
  if (STAGES[of('galaxy-stage') ?? -1] === 'unlit') return ['NO GALAXY HERE YET'];
  const kind = KINDS[of('kind') ?? -1];
  const galaxy = kind === undefined ? 'A GALAXY' : `A ${kind} GALAXY`;
  if (scale === 1) {
    const stage = STAGES[of('galaxy-stage') ?? -1];
    return stage === undefined ? [galaxy] : joined(galaxy, stageWord(stage));
  }
  if (scale === 2) return ['A SYSTEM IN', galaxy];
  // (Low over its ground: what is under you.)
  const ground = groundLine((id) => of(id) ?? null, measured);
  if (ground !== null) return [ground.split(' · ')[0], `IN ${galaxy}`];
  const au = of('sun-au');
  return ['A WORLD', ...(measured && au !== undefined && au >= 0 ? [`${auWords(au)} FROM ITS SUN`] : []), `IN ${galaxy}`];
}

export function showCornerLines(nowMs: number, minutes: number, meters: readonly { id: string; value: number }[]): ShowLine[] {
  const { f } = cycleAt(nowMs, minutes);
  const { clock, age } = readoutAt(nowMs, minutes, null, 1, false, false);
  const { size, noScale } = measuresAt(f);
  const width = widthReadout(nowMs, minutes, meters);
  const lines = (kind: ShowLine['kind'], texts: string[]): ShowLine[] => texts.map((text) => ({ kind, text }));
  return [
    ...lines('time', joined(clock, age)),
    ...lines('width', noScale ? [NO_SCALE] : width === null ? [] : widthParts(width)),
    ...lines('place', placeParts((id) => meters.find((meter) => meter.id === id)?.value, size)),
    ...lines('sky', [skyLine(f)]),
  ];
}
