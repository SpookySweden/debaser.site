import { AQUARIUM } from '../aquarium/settings';
import { CYCLICAL_DEF } from './cyclical/def';
import { FLUID_DEF } from './fluid/def';
import type { BackdropDef } from './knobs';
import { MYSTIFY_DEF } from './mystify/def';
import { SAND_DEF } from './sand/def';
import { STARFIELD_DEF } from './starfield/def';
import { STARFIELD_PLUS_DEF } from './starfieldplus/def';
import { withThemeSwitch } from './theme-switch';

/**
 * Every background that has settings (SPEC-backgrounds.md), by the id it has in `../ui/backdrop-slot.ts`. TILE has none and is
 * not here. A new background adds its `BackdropDef` to this list, its row to `BACKDROPS`, and its component to `layout.tsx`.
 * Each is given the `[ THEME ]` switch here (`./theme-switch.ts`, Luke 2026-11-16), so no background's own list has to carry it.
 */
export const BACKDROP_DEFS: readonly BackdropDef[] = [AQUARIUM, SAND_DEF, FLUID_DEF, STARFIELD_DEF, STARFIELD_PLUS_DEF, MYSTIFY_DEF, CYCLICAL_DEF].map(withThemeSwitch);

export function backdropDef(id: string): BackdropDef | null {
  return BACKDROP_DEFS.find((def) => def.id === id) ?? null;
}
