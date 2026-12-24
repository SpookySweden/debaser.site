import { HOME } from './home-switch';

/**
 * A KEY TO THE MARKS (Luke, 12-12, "build all five", map idea 4): `[ KEY ]` on SANDBOX's strip opens a small card saying what
 * the universe map's marks mean. PORTABLE: this is the card's content only (pure, no clock, no browser); `MapKey.tsx` draws it,
 * every colour a dye the map itself uses (`RAMP` in `sim.ts`, the sample's dye from the page's own tokens), so a theme changes
 * the card as it changes the map. A row for a mark that is not built yet is not here: it is added when the mark lands.
 */

/** What the colours are: matter's colour by what it has left, fresh to the red glow (`RAMP`'s stops, as `{ p, name }`). */
export type Stop = { p: number; name: string };

/** One mark on the card. `ink`: a dye, or none. */
export type KeyRow = { id: string; word: string; says: string; sample: 'kind' | 'ring' | 'ticks' | 'hatch' | 'disc'; ink?: string; size?: number };

/** The three kinds of galaxy, by how big they are drawn. (Counted over 20 cycles: about 51% dwarfs, 40% spirals, 10% giants, dwarfs the most in every one.) */
export const KINDS: readonly KeyRow[] = [
  { id: 'dwarf', word: 'DWARF', says: 'A SMALL GALAXY, NO HEART; THE MOST COMMON', sample: 'kind', size: 1 },
  { id: 'spiral', word: 'SPIRAL', says: 'ARMS ROUND A HEART', sample: 'kind', size: 2 },
  { id: 'giant', word: 'GIANT', says: 'THE BIGGEST, WITH A HEAVY HEART', sample: 'kind', size: 3 },
];

const HOME_ROW: KeyRow = { id: 'home', word: 'HOME', says: 'YOUR GALAXY: TWO DOTTED RINGS AND ITS NAME', sample: 'ring', size: 2 };
/** The marks that sit round a galaxy and in it. The ANCHOR ring and the UNCHARTED hatch are added by GALAXY MEANING M9 when the map draws them. */
export const MARKS: readonly KeyRow[] = [
  ...(HOME.on ? [HOME_ROW] : []),
  { id: 'visited', word: 'BEEN THERE', says: 'FOUR FAINT CORNER TICKS', sample: 'ticks' },
  { id: 'hole', word: 'BLACK HOLE', says: 'A DARK DISC THAT TAKES WHAT COMES NEAR', sample: 'disc' },
];

/** Under this much left there is no galaxy to see: the least any has is 11% (counted over 20 cycles: THE LONG RED GLOW, 2026-12-22; a hole takes it first). */
export const LEAST_LEFT = 0.1;

/** The colour rows, fresh first to the red glow last, from the ramp's own stops that a galaxy reaches (any length: the ends are named, the rest are a share). */
export function colourRows(ramp: readonly Stop[]): KeyRow[] {
  return ramp
    .filter((stop) => stop.p >= LEAST_LEFT)
    .map((stop, i, all) => ({
      id: `ramp-${i}`,
      word: i === 0 ? 'FRESH' : i === all.length - 1 ? 'RED GLOW' : `${Math.round(stop.p * 100)}% LEFT`,
      says: i === 0 ? 'ALL ITS FUEL LEFT' : i === all.length - 1 ? 'OLD: ITS SMALL RED SUNS STILL BURN' : 'WHAT IT HAS LEFT',
      sample: 'disc' as const,
      ink: stop.name,
    }));
}

/** The whole card, in order: kinds, then colours, then marks. The colours are NATURAL's: looked at through another way of seeing (`natural` false) the card says so. */
export function keyRows(ramp: readonly Stop[], natural = true): { title: string; rows: KeyRow[] }[] {
  return [
    { title: 'KINDS', rows: [...KINDS] },
    { title: natural ? 'COLOUR: WHAT IT HAS LEFT' : 'COLOUR, WHEN SEEN IN NATURAL: WHAT IT HAS LEFT', rows: colourRows(ramp) },
    { title: 'MARKS', rows: [...MARKS] },
  ];
}
