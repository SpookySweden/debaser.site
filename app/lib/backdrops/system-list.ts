/**
 * THE PICKER's list (docs/lanes/picker/REPORT.md): what the sky says of the system one is at, and the words the page's list sends back. Plain data and plain words; no sky, no page.
 * The sky says it only when something in it has changed (`cyclical/system-says.ts`); `SystemList.tsx` draws it.
 */
export type ListedWorld = {
  /** Its number in its system, as `Visit.planet` has it. */ p: number;
  name: string;
  /** What it is, and its moons if any. */ line: string;
  /** How far out, how warm, its year, each as the EDIT card has it. */ facts: readonly { label: string; text: string }[];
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
export const pageTells = (action: string): boolean => action === PICKER_ON || action.startsWith(WORLD_OVER) || action.startsWith(WORLD_HUSH);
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

/** The EDIT card's line without what a picker need not say: that a body is on its rails, or stands still, or has no moons. */
const UNSAID: ReadonlySet<string> = new Set(['ON RAILS', 'STILL', '0 MOONS']);
export const plainLine = (line: string): string => line.split(' · ').filter((part) => !UNSAID.has(part)).join(' · ');
