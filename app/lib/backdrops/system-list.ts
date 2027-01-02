/**
 * THE PICKER's list (docs/lanes/picker/REPORT.md): what the sky says of the system one is at, and the words the page's list sends back. Plain data and plain words; no sky, no page.
 * The sky says it only when something in it has changed (`cyclical/system-says.ts`); `SystemList.tsx` draws it.
 */
import { DOTS_TOLD } from './cyclical/dots-kept';
import { CARD_AT } from './cyclical/edit-words';
export type ListedWorld = {
  /** Its number in its system, as `Visit.planet` has it. */ p: number;
  name: string;
  /** How far out, and its moons if any; a gas giant is called one. */ line: string;
  /** Its year and its size, as the EDIT card has them. */ facts: readonly { label: string; text: string }[];
  /** Its moons that can be found, by their letter. */ moons: readonly { m: number; letter: string }[];
  /** Off its rails and not to be followed: listed, no key. */ still: boolean;
};
export type SystemSays = {
  /** The system's number (-1: one is at none, and the list goes). */ k: number;
  name: string;
  line: string;
  worlds: readonly ListedWorld[];
  /** What one is at, or on the way to: a world, -1 the sun. */ picked: number;
  /** The moon ringed in the sky (-1: none). */ moon: number;
  /** Whether it is to be seen yet. Before that only its room is kept, so that the view settles once. */ up: boolean;
};
export const NOWHERE: SystemSays = { k: -1, name: '', line: '', worlds: [], picked: -1, moon: -1, up: false };

/** A card pressed: this world (-1: the sun). One pointed at, or none any more. A moon's key. The page set out for a room, or not. */
export const WORLD_PICK = 'world-pick:';
export const WORLD_OVER = 'world-over:';
export const WORLD_MOON = 'world-moon:';
export const WORLD_HUSH = 'world-hush:';
/** `?picker=1`: all of it for this tab, told to the sky so. */
export const PICKER_ON = 'world-picker-on';
/** What the page tells of itself, and no hand did: it ends nothing that is going on. */
export const pageTells = (action: string): boolean => action === PICKER_ON || action.startsWith(WORLD_OVER) || action.startsWith(WORLD_HUSH) || action.startsWith(DOTS_TOLD) || action.startsWith(CARD_AT);
export const pickerAsked = (search: string): boolean => new URLSearchParams(search).get('picker') === '1';

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'] as const;
export const numeral = (p: number): string => ROMAN[p] ?? String(p + 1);
export const MOON_LETTERS = 'ABCDEFGHIJKLMNOP';

/** A sun in plain words, by how hot its skin is and what has become of it. */
const COLOURS = { B: 'BLUE', A: 'WHITE', F: 'PALE YELLOW', G: 'YELLOW', K: 'ORANGE', M: 'RED' } as const;
export type SunLook = 'shining' | 'swelling' | 'dwarf' | 'hole' | 'gone';
export function sunWords(classed: string, look: SunLook): string {
  if (look === 'dwarf') return 'WHITE DWARF';
  if (look === 'hole') return 'BLACK HOLE';
  if (look === 'gone') return 'A SUN THAT HAS GONE OUT';
  const colour = COLOURS[classed as keyof typeof COLOURS] ?? 'RED';
  return look === 'swelling' ? `SWOLLEN ${colour} STAR` : `${colour} STAR`;
}
export const worldsWords = (n: number): string => (n === 0 ? 'NO WORLDS' : `${n} ${n === 1 ? 'WORLD' : 'WORLDS'}`);

/**
 * Of the EDIT card's line only what nobody can see otherwise: that it is a gas giant, its moons, that it is off its rails. Not the kind of its ground: that word is true of what it is made of, but three worlds in ten wear one
 * colour of their own all over (`terrain/hue.ts`), and a VOLCANIC world that stands there green reads as a mistake (docs/lanes/picker/REPORT.md).
 */
const SAID = /^(GAS GIANT|LOOSE|[1-9]\d* MOONS?)$/;
export const plainLine = (line: string, out: string): string => {
  const parts = line.split(' · ').filter((part) => SAID.test(part));
  parts.splice(parts[0] === 'GAS GIANT' ? 1 : 0, 0, `${out} OUT`);
  return parts.join(' · ');
};
