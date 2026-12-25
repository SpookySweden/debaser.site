import type { EngineEnv, Palette } from '../engine';
import type { CyclicalState, View } from './sim';
import { SAYS } from './under-words';

/** INTO THE ROPE, the way in (`under-pane.ts`): what `sim.ts` calls. Nothing of the web is fetched until the page says that it is wanted; until then, and with it off, this says nothing and the map is drawn as ever. */
type Far = typeof import('./under-far');
const DOOR: { far: Far | null; wanted: boolean; coming: boolean; wide: boolean } = { far: null, wanted: false, coming: false, wide: false };
/** The page's word on it. True: it was meant for this door. */
export function underSaid(name: string): boolean {
  if (name === SAYS.off) {
    DOOR.wanted = false;
    DOOR.far?.endUnder();
    return true;
  }
  if (name !== SAYS.on) return false;
  DOOR.wanted = true;
  if (DOOR.far !== null || DOOR.coming) return true;
  DOOR.coming = true;
  const boot = typeof Worker === 'undefined' ? null : import('./web-boot').catch(() => null);
  void Promise.all([import('./under-far'), boot])
    .then(([its]) => {
      DOOR.far = its;
      its.wantWide(DOOR.wide);
    })
    .catch(() => undefined)
    .finally(() => {
      DOOR.coming = false;
    });
  return true;
}
/** ONE CLOTH: the way out past the whole map is on too (`web-door.ts`), and goes by the same patches: so what lies outside the map is made as well. */
export function underWide(yes: boolean): void {
  DOOR.wide = yes;
  DOOR.far?.wantWide(yes);
}
/** That cloth, if both are on; null: the way out has a web of its own. */
export const wideDoor = (): Pick<Far, 'wideCloth' | 'wideThere' | 'withoutWeb'> | null => (DOOR.wanted && DOOR.wide ? DOOR.far : null);
/** A step begins: from here on what a picture costs is counted. */
export const underStep = (): void => DOOR.far?.underBegins();
/** Both are asked for, whether or not their files are there yet. */
export const wideAsked = (): boolean => DOOR.wanted && DOOR.wide;
/** What lies under the map in this picture. `dust`: lays the map's own dust over the galaxies in `pixels`, as ever. */
export type Under = { lay: (pixels: Uint32Array, dust: (into: Uint32Array) => void) => void };
/** Null: the map alone, as it is without any of this. */
export const underNow = (state: CyclicalState, env: EngineEnv, palette: Palette, view: View): Under | null => (DOOR.wanted && DOOR.far !== null ? DOOR.far.underPane(state, env, palette, view) : null);
/** For the page, where it draws the sky itself: whether something is still to come, so that with motion off it asks for a picture again. */
export const underWaits = (): boolean => DOOR.wanted && (DOOR.far === null || DOOR.far.underWaits() || DOOR.far.underMakes());
