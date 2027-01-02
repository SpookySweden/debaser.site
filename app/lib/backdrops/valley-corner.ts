import type { ValleyKey } from './fly-the-land';

/**
 * THE VALLEY's corner (`?valley=1`): which day it stands at and its two places to start from; folded under one line, what of it was worked out, what is only drawn, what isn't there yet and what is a guess. Short, for OMEGA's own corner lies
 * below it. Made only where the address asks for the valley. The day is the one its files were packed at (`Temp/living/pack-valley.cjs`): a new packing, new words here.
 */
export const VALLEY_WORDS = {
  name: 'THE VALLEY',
  day: 'THE DAY AFTER A GREAT STORM, IN ITS 62ND YEAR, STANDING STILL',
  fold: 'WHAT IS TRUE OF IT',
  lines: [
    ['WORKED OUT', 'Sixty-one years of rain, brooks, grass, woods, fires and herds, day by day, made it look like this.'],
    ['ONLY DRAWN', 'How trees, grass and stones look, and how dry grass lies in patches. At your feet a brook is as wide as its bed, not as on this day.'],
    ['NOT HERE YET', 'Nothing moves: no rain, no running water, no herds.'],
    ['NOT RIGHT YET', 'Its rain knows no seasons, and too few lightning strikes set a fire.'],
    ['GUESSED', 'The rock under it. Some way off, the land is as the world first grew it, without these years.'],
  ],
  places: [['1', 'FROM ABOVE'], ['brook', 'ON FOOT, BY A BROOK']],
} as const;

/** The corner, put into `parent`. `line`: its last line, for what the land's drawer has to say. */
export function valleyCorner(parent: HTMLElement, key: ValleyKey): { box: HTMLElement; line: HTMLElement } {
  const put = (into: HTMLElement, what: string, className: string, words = ''): HTMLElement => into.appendChild(Object.assign(document.createElement(what), { className, textContent: words }));
  const box = put(parent, 'section', 'fixed top-16 left-4 max-w-sm bg-paper px-3 py-2 text-ink'); box.setAttribute('aria-label', VALLEY_WORDS.name);
  put(box, 'h2', 'text-headline', VALLEY_WORDS.name); put(box, 'p', 'text-label', VALLEY_WORDS.day);
  const ways = put(box, 'p', 'mt-1 flex flex-wrap gap-3 text-label'), here = key.startsWith('valley-brook') ? 'brook' : '1', soft = key.endsWith('soft');
  for (const [at, words] of VALLEY_WORDS.places) {
    if (at === here) { put(ways, 'span', '', `${words} (HERE)`); continue; }
    const a = put(ways, 'a', 'underline', words) as HTMLAnchorElement; a.href = `?valley=${soft ? (at === 'brook' ? 'brook-soft' : 'soft') : at}`;
  }
  const fold = put(box, 'details', 'mt-1 text-label'); put(fold, 'summary', 'cursor-pointer', VALLEY_WORDS.fold);
  for (const [head, words] of VALLEY_WORDS.lines) { const p = put(fold, 'p', 'mt-1'); put(p, 'strong', '', `${head}: `); p.append(words); }
  return { box, line: put(box, 'p', 'mt-1 text-label') };
}
