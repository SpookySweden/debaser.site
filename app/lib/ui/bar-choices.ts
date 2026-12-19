/**
 * Where the player bars float and how wide (SPEC-player-bars.md, step 3), as it rides in the saved module choices (`user_modules.choices`,
 * the one small jsonb the dock's ticks also ride in: `modules.ts`, SPEC-dock.md), so it follows a person from machine to machine and needs
 * no new table or column. Pure: types and the reader only, shared by `modules.ts` (which parses what the database sends) and `bar-float.ts`.
 */

export type BarKey = 'personal' | 'room';
export type ScreenShape = 'tall' | 'standard' | 'wide';

/** A floating bar: its left and top in the window, and its width. */
export type FloatPlace = { x: number; y: number; w: number };

export type BarFloat = { mode: 'docked' | 'floating'; places: Partial<Record<ScreenShape, FloatPlace>> };
export type BarChoices = Partial<Record<BarKey, BarFloat>>;

const SHAPES: readonly ScreenShape[] = ['tall', 'standard', 'wide'];

/** Whatever was stored, as far as it is shaped like this: a place that is not numbers is dropped, anything else unreadable is nothing. */
export function parseBarChoices(stored: unknown): BarChoices {
  const result: BarChoices = {};
  if (typeof stored !== 'object' || stored === null) return result;
  for (const name of ['personal', 'room'] as const) {
    const one = (stored as Record<string, unknown>)[name];
    if (typeof one !== 'object' || one === null) continue;
    const { mode, places } = one as { mode?: unknown; places?: unknown };
    const kept: BarFloat['places'] = {};
    if (typeof places === 'object' && places !== null) {
      for (const shape of SHAPES) {
        const place = (places as Record<string, unknown>)[shape] as Partial<FloatPlace> | undefined;
        if (place !== undefined && place !== null && Number.isFinite(place.x) && Number.isFinite(place.y) && Number.isFinite(place.w)) kept[shape] = { x: Number(place.x), y: Number(place.y), w: Number(place.w) };
      }
    }
    result[name] = { mode: mode === 'floating' ? 'floating' : 'docked', places: kept };
  }
  return result;
}

/** Whether two sets of choices say the same, so a change that arrives from outside (an account's) is told from our own. */
export function sameBarChoices(a: BarChoices | undefined, b: BarChoices | undefined): boolean {
  return JSON.stringify(a ?? {}) === JSON.stringify(b ?? {});
}
