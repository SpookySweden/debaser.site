import type { ValleyKey } from './fly-the-land';

/**
 * THE VALLEY's corner (`?valley=1`): which day it stands at, what of it was worked out, what isn't there yet and what is a guess, and its two places to start from. Made only where the address asks for the valley.
 * The day is the one its files were packed at (`Temp/living/pack-valley.cjs`): a new packing, new words here.
 */
export const VALLEY_WORDS = {
  name: 'THE VALLEY',
  day: 'THE DAY AFTER A GREAT STORM, IN ITS 62ND YEAR, STANDING STILL',
  lines: [
    ['WORKED OUT', 'Sixty-one years of rain, brooks, grass, woods, fires and herds, day by day, made it look like this. The brooks are as full as the storm left them.'],
    ['NOT HERE YET', 'Nothing moves: no rain falls, no water runs, no herds are seen. That comes next.'],
    ['NOT RIGHT YET', 'Its rain knows no seasons, and too few lightning strikes set a fire.'],
    ['GUESSED', 'The rock under it. Far past its hills the land is as the world first grew it, without these years.'],
  ],
  places: [['1', 'FROM ABOVE'], ['brook', 'ON FOOT, BY A BROOK']],
} as const;

/** The corner, put into `parent`. `line`: its last line, for what the land's drawer has to say. */
export function valleyCorner(parent: HTMLElement, key: ValleyKey): { box: HTMLElement; line: HTMLElement } {
  const put = (into: HTMLElement, what: string, className: string, words = ''): HTMLElement => into.appendChild(Object.assign(document.createElement(what), { className, textContent: words }));
  const box = put(parent, 'section', 'fixed top-16 left-4 max-w-sm bg-paper p-3 text-ink'); box.setAttribute('aria-label', VALLEY_WORDS.name);
  put(box, 'h2', 'text-headline', VALLEY_WORDS.name); put(box, 'p', 'text-title', VALLEY_WORDS.day);
  for (const [head, words] of VALLEY_WORDS.lines) { const p = put(box, 'p', 'mt-2 text-prose'); put(p, 'strong', '', `${head}: `); p.append(words); }
  const ways = put(box, 'p', 'mt-3 flex flex-wrap gap-3 text-prose'), here = key.startsWith('valley-brook') ? 'brook' : '1', soft = key.endsWith('soft');
  for (const [at, words] of VALLEY_WORDS.places) {
    if (at === here) { put(ways, 'span', '', `${words} (HERE)`); continue; }
    const a = put(ways, 'a', 'underline', words) as HTMLAnchorElement; a.href = `?valley=${soft ? (at === 'brook' ? 'brook-soft' : 'soft') : at}`;
  }
  return { box, line: put(box, 'p', 'mt-2 text-label') };
}
