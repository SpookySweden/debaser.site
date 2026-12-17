/**
 * MEDIA's one key with two settings (Luke, 2026-12-17: "instead of a density slider make it a button toggle between dense and calm,
 * with dense not being particularly dense anyway"; it replaces the five stops of 2026-12-16): CALM is three cards across with
 * roomy gaps, DENSE is four across at most, a little looser than the old STANDARD. Inside a setting every card is the same size.
 * The rules alone, with no browser and no imports; what is remembered is `media-density-store.ts`.
 */
export type MediaDensity = 'calm' | 'dense';

export const DENSITIES: readonly { value: MediaDensity; label: string; line: string }[] = [
  { value: 'calm', label: 'CALM', line: 'THREE ACROSS, WITH ROOM' },
  { value: 'dense', label: 'DENSE', line: 'FOUR ACROSS, MORE ON THE PAGE' },
];

/** A browser that never chose, in a theme that says nothing. */
export const DEFAULT_DENSITY: MediaDensity = 'dense';

/** The setting a theme opens at until the reader picks one: DENSE everywhere, EDITORIAL (built later) at CALM. */
const THEME_OPENS: ReadonlyMap<string, MediaDensity> = new Map([['editorial', 'calm']]);

export function openingDensity(theme: string): MediaDensity {
  return THEME_OPENS.get(theme) ?? DEFAULT_DENSITY;
}

/** The other setting: what one press of the key does. */
export function densityOther(setting: MediaDensity): MediaDensity {
  return setting === 'calm' ? 'dense' : 'calm';
}

/**
 * A `density=` from an address or storage, or null: anything else is ignored, never an error. The five old stops carry over
 * (2026-12-17): minimal and calm are CALM, standard, rich and maximal are DENSE.
 */
export function densityFrom(value: unknown): MediaDensity | null {
  if (value === 'calm' || value === 'minimal') return 'calm';
  if (value === 'dense' || value === 'standard' || value === 'rich' || value === 'maximal') return 'dense';
  return null;
}

/** Under this many pixels the results are a narrow window. */
export const NARROW_PX = 520;

/** What is drawn: in a narrow window DENSE steps down to CALM by itself, unless the reader pressed the key there. */
export function densityDrawn(chosen: MediaDensity, narrow: boolean, pressedHere: boolean): MediaDensity {
  return narrow && !pressedHere ? 'calm' : chosen;
}

/** What storage holds: a setting per theme. Old stops are carried over; anything else in it is dropped. */
export function parseDensities(raw: string | null): Record<string, MediaDensity> {
  if (raw === null) return {};
  try {
    const kept: unknown = JSON.parse(raw);
    if (typeof kept !== 'object' || kept === null || Array.isArray(kept)) return {};
    return Object.fromEntries(Object.entries(kept).flatMap(([theme, stop]) => {
      const setting = densityFrom(stop);
      return setting === null ? [] : [[theme, setting]];
    }));
  } catch {
    return {};
  }
}
