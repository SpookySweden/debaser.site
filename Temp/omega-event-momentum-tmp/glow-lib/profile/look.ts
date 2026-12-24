import { THEMES, type ThemeId } from '../ui/themes';
import { CONSTITUTIONS, type ConstitutionId } from '../ui/constitution-slot';
import { BACKDROPS, type BackdropId } from '../ui/backdrop-slot';
import { backdropDef } from '../backdrops/registry';
import { parseValues, type Values } from '../backdrops/knobs';

/*
 * A profile's own look (SPEC-profile-pages.md, part 2, "Whose look"): the theme, material and background its owner saved
 * in the customiser's LOOK tab, with that background's knobs. Stored as `profiles.profile_look` (an object under 3 KB,
 * migration 20261205115353). A viewer whose choice is THEIR LOOK wears it while the profile is open; it is never saved
 * as the viewer's own (`borrowed-look.ts`).
 *
 * Read back part by part: a theme, material or background this site no longer has is simply not worn (the viewer's own
 * stays), and knobs pass the background's own checks (`parseValues`), so a hand-written row cannot put anything odd on
 * a visitor's screen.
 */

export type ProfileLookParts = {
  theme: ThemeId | null;
  constitution: ConstitutionId | null;
  backdrop: BackdropId | null;
  /** The background's knobs, checked; `null` for a background with none (TILE) or when none were saved. */
  values: Values | null;
};

/** The stored shape. `v` lets a later push change it without misreading old rows. */
export type StoredProfileLook = {
  v: 1;
  theme: ThemeId;
  constitution: ConstitutionId;
  backdrop: BackdropId;
  values?: Values;
};

const known = <T extends string>(list: readonly { id: T }[], value: unknown): T | null =>
  typeof value === 'string' ? (list.find((entry) => entry.id === value)?.id ?? null) : null;

/** A stored look read back, or `null` when there is nothing in it to wear. Never throws. */
export function parseLook(raw: unknown): ProfileLookParts | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const held = raw as Record<string, unknown>;
  if (held.v !== 1) return null;
  const theme = known(THEMES, held.theme);
  const constitution = known(CONSTITUTIONS, held.constitution);
  const backdrop = known(BACKDROPS, held.backdrop);
  const def = backdrop === null ? null : backdropDef(backdrop);
  const values = def !== null && held.values !== undefined ? parseValues(def, held.values) : null;
  if (theme === null && constitution === null && backdrop === null) return null;
  return { theme, constitution, backdrop, values };
}

/** What the LOOK tab saves. Knobs only for a background that has them. */
export function storedLook(theme: ThemeId, constitution: ConstitutionId, backdrop: BackdropId, values: Values | null): StoredProfileLook {
  const def = backdropDef(backdrop);
  return def !== null && values !== null
    ? { v: 1, theme, constitution, backdrop, values: parseValues(def, values) }
    : { v: 1, theme, constitution, backdrop };
}

/** Two looks the same, for the LOOK tab's unsaved-work ask. */
export function sameLook(a: unknown, b: unknown): boolean {
  return JSON.stringify(parseLook(a)) === JSON.stringify(parseLook(b));
}

/*
 * The viewer's one setting (Luke, 2026-12-05: "The owner's look (Recommended)"): THEIR LOOK unless they chose MY LOOK.
 * Follows the account as `profileLook` in `../settings/settings-bus.ts`; a guest's browser keeps its own.
 */
export const LOOK_CHOICE_KEY = 'debaser.profile.look.v1';

export type LookChoice = 'theirs' | 'mine';

/** On `<html>` while the profile page's first-paint script (`./look-boot.ts`) has put a look on and the page has not yet taken it into its slots. */
export const LOOK_BOOT_MARK = 'data-look-boot';

/** Missing or anything else is THEIR LOOK, the default. */
export function lookChoiceFrom(stored: string | null): LookChoice {
  return stored === 'mine' ? 'mine' : 'theirs';
}
