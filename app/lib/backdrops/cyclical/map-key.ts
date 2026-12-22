import { HOME } from './home-switch';

/**
 * A KEY TO THE MARKS (Luke, 12-12, "build all five", map idea 4): `[ KEY ]` on SANDBOX's strip opens a small card saying what
 * the universe map's marks mean. PORTABLE: this is the card's content only (pure, no clock, no browser); `MapKey.tsx` draws it,
 * every colour a dye the map itself uses (`RAMP` in `sim.ts`, the sample's dye from the page's own tokens), so a theme changes
 * the card as it changes the map. A row for a mark that is not built yet is not here: it is added when the mark lands.
 */

/** What the colours are: matter's colour by what it has left, fresh to spent (`RAMP`'s stops, as `{ p, name }`). */
export type Stop = { p: number; name: string };

/** One mark on the card. `ink`: a dye, or none. */
export type KeyRow = { id: string; word: string; says: string; sample: 'kind' | 'ring' | 'ticks' | 'hatch' | 'disc'; ink?: string; size?: number };

/** The three kinds of galaxy, by how big they are drawn. */
export const KINDS: readonly KeyRow[] = [
  { id: 'dwarf', word: 'DWARF', says: 'A SMALL GALAXY, NO GREAT HEART', sample: 'kind', size: 1 },
  { id: 'spiral', word: 'SPIRAL', says: 'ARMS ROUND A HEART; MOST OF THE SKY', sample: 'kind', size: 2 },
  { id: 'giant', word: 'GIANT', says: 'THE BIGGEST, WITH A HEAVY HEART', sample: 'kind', size: 3 },
];

const HOME_ROW: KeyRow = { id: 'home', word: 'HOME', says: 'YOUR GALAXY: TWO DOTTED RINGS AND ITS NAME', sample: 'ring', size: 2 };
/** The marks that sit round a galaxy and in it. The ANCHOR ring and the UNCHARTED hatch are added by GALAXY MEANING M9 when the map draws them. */
export const MARKS: readonly KeyRow[] = [
  ...(HOME.on ? [HOME_ROW] : []),
  { id: 'visited', word: 'BEEN THERE', says: 'FOUR FAINT CORNER TICKS', sample: 'ticks' },
  { id: 'hole', word: 'BLACK HOLE', says: 'A DARK DISC THAT TAKES WHAT COMES NEAR', sample: 'disc' },
];

/** The colour rows, fresh first to spent last, from the ramp's own stops (any length: the ends are named, the rest are a share). */
export function colourRows(ramp: readonly Stop[]): KeyRow[] {
  return ramp.map((stop, i) => ({
    id: `ramp-${i}`,
    word: i === 0 ? 'FRESH' : i === ramp.length - 1 ? 'SPENT' : `${Math.round(stop.p * 100)}% LEFT`,
    says: i === 0 ? 'ALL ITS FUEL LEFT' : i === ramp.length - 1 ? 'BURNT OUT' : 'WHAT IT HAS LEFT',
    sample: 'disc' as const,
    ink: stop.name,
  }));
}

/** The whole card, in order: kinds, then colours, then marks. */
export function keyRows(ramp: readonly Stop[]): { title: string; rows: KeyRow[] }[] {
  return [
    { title: 'KINDS', rows: [...KINDS] },
    { title: 'COLOUR: WHAT IT HAS LEFT', rows: colourRows(ramp) },
    { title: 'MARKS', rows: [...MARKS] },
  ];
}
