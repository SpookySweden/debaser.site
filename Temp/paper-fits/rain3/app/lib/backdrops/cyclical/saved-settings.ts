import { parseValues, type BackdropDef, type Values } from '../knobs';
import { THEME_KEY } from '../theme-switch';

/**
 * CYCLICAL OMEGA's SAVED SETTINGS (Luke, 2026-12-11: "a default button and a save settings button next to it with an arrow which
 * lists saved settings, for each saved setting you can name it and choose a colour for its text ... initially says "setting (x)"
 * x for the number it is in the list, with a random colour at first").
 *
 * An entry is every setting as it was when SAVE was pressed, a name and a colour for its words. The list lives with OMEGA's other
 * settings (`store.ts`: in this browser, and in the signed-in person's one `user_aquarium` row, beside `_locks` and `_sway`, as
 * `_saved`), so nothing in the database changes: it is the same row, and the row's size limit is kept (see `rowObject`).
 *
 * Stored LEAN against the frozen default (`looks.ts`, `OMEGA_DEFAULT`), never against the def's defaults: an entry is what was saved, and a
 * default that moves later (a new starting NEBULAE, say) moves nothing in it. A copy of the default stores as a name and a colour.
 * (Before ONE LOOK, 2026-12-12, the frozen set was CLASSIC: `store.ts` still reads a list written then against it.)
 * Plain data and rules, no browser; `Temp/check-omega-looks.cjs` holds them.
 */

export type SavedSetting = { name: string; colour: string; values: Values };

/** How many an account keeps: eight whole sets of settings is well inside the row's 4 KB beside every background's own. */
export const SAVED_MAX = 8;
export const SAVED_NAME_MAX = 20;

/**
 * The colours a saved setting's words can be: the site's own dyes (`--dye-<id>` in tokens.css, `DYES` in themes.ts) that are
 * readable (4.5:1) on Black, which is what the list is drawn on in every theme. `Temp/check-omega-looks.cjs` holds the 4.5:1.
 */
export const SAVED_DYES: readonly { id: string; label: string }[] = [
  { id: 'daffodil', label: 'DAFFODIL' },
  { id: 'flavine', label: 'FLAVINE' },
  { id: 'lime', label: 'LIME' },
  { id: 'mint', label: 'MINT' },
  { id: 'emerald', label: 'EMERALD' },
  { id: 'candy', label: 'CANDY' },
  { id: 'carnation', label: 'CARNATION' },
  { id: 'salmon', label: 'SALMON' },
  { id: 'coral', label: 'CORAL' },
  { id: 'tangerine', label: 'TANGERINE' },
  { id: 'brilliant-pink', label: 'BRILLIANT PINK' },
  { id: 'light-red', label: 'LIGHT RED' },
  { id: 'light-blue', label: 'LIGHT BLUE' },
  { id: 'white', label: 'WHITE' },
];

/** The dye as a CSS value for a text colour: the token, never a colour written out. */
export const dyeVar = (id: string): string => `var(--dye-${id})`;

/** What a new entry is called: its number in the list. */
export const defaultName = (place: number): string => `SETTING (${place})`;

/** A colour from the dyes, at random. */
export function randomDye(random: () => number): string {
  return SAVED_DYES[Math.min(SAVED_DYES.length - 1, Math.floor(random() * SAVED_DYES.length))].id;
}

/** A name as it is kept: upper case like every other word of the window, trimmed, no longer than the key can hold. */
export const cleanName = (typed: string, place: number): string => {
  const name = typed.replace(/\s+/g, ' ').trim().toUpperCase().slice(0, SAVED_NAME_MAX).trim();
  return name === '' ? defaultName(place) : name;
};

/** The list with one more entry: every setting as it is now. Null when the list is full. */
export function addSaved(list: readonly SavedSetting[], values: Values, random: () => number): SavedSetting[] | null {
  if (list.length >= SAVED_MAX) return null;
  return [...list, { name: defaultName(list.length + 1), colour: randomDye(random), values: { ...values } }];
}

/** The same rule as a look's: pressed (filled) while every setting that is not locked is the entry's. */
export const matchesSaved = (def: BackdropDef, entry: SavedSetting, values: Values, locks: readonly string[]): boolean =>
  def.knobs.every((knob) => knob.key === THEME_KEY || locks.includes(knob.key) || values[knob.key] === entry.values[knob.key]);

/** The list as it is stored: each entry's name, colour and the settings that are not the frozen `base`'s. THEME is not a setting of an entry. */
export function savedObject(list: readonly SavedSetting[], def: BackdropDef, base: Values): { n: string; c: string; v: Record<string, unknown> }[] {
  return list.slice(0, SAVED_MAX).map((entry) => {
    const v: Record<string, unknown> = {};
    for (const knob of def.knobs) if (knob.key !== THEME_KEY && entry.values[knob.key] !== base[knob.key]) v[knob.key] = entry.values[knob.key];
    return { n: entry.name, c: entry.colour, v };
  });
}

/** A stored list read back through the knobs' own checks: a damaged entry is mended or left out, never trusted. */
export function parseSaved(def: BackdropDef, raw: unknown, base: Values): SavedSetting[] {
  if (!Array.isArray(raw)) return [];
  const list: SavedSetting[] = [];
  for (const item of raw.slice(0, SAVED_MAX)) {
    if (typeof item !== 'object' || item === null) continue;
    const held = item as Record<string, unknown>;
    const place = list.length + 1;
    const colour = typeof held.c === 'string' && SAVED_DYES.some((dye) => dye.id === held.c) ? held.c : SAVED_DYES[place % SAVED_DYES.length].id;
    const v = typeof held.v === 'object' && held.v !== null && !Array.isArray(held.v) ? (held.v as Record<string, unknown>) : {};
    list.push({ name: cleanName(typeof held.n === 'string' ? held.n : '', place), colour, values: parseValues(def, { ...base, ...v }) });
  }
  return list;
}
