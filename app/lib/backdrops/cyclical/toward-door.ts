import type { EngineEnv, Palette } from '../engine';
import type { OmegaState } from './dive';
import { COMPANIONS, placeStand } from './deepfield';
import { placeDots as placeOnMap, refocus, zoomOf, type Lifted, type LiftView } from './lift';
import type { Cycle, RailState } from './rails';
import { dotAt, ZOOM, type CyclicalState, type Followed } from './sim';
import type { Way } from './toward-way';
import { TOWARD_SAYS } from './toward-words';

/**
 * FROM THE ROPE TO ONE GALAXY, the way in (`toward-way.ts`, `toward-pane.ts`): what `sim.ts`, `dive.ts` and `survey.ts` call. Nothing of it is fetched until the page says that it is wanted; until its files are there, and with
 * it off, each of these answers what those files did by themselves before there was any of this.
 */
/** What `toward-pane.ts` may have besides its picture: begun ahead of the way, whether more is being made, let go. */
type Makes = { towardSoon?: (state: OmegaState, env: EngineEnv, palette: Palette, way: Way) => void; towardMakes?: () => boolean; endToward?: () => void };
type Far = typeof import('./toward-far') & Makes;
const DOOR: { far: Far | null; wanted: boolean; coming: boolean } = { far: null, wanted: false, coming: false };
/** The page's word on it. True: it was meant for this door. */
export function towardSaid(name: string): boolean {
  if (name === TOWARD_SAYS.off) {
    DOOR.wanted = false;
    DOOR.far?.endToward?.();
    return true;
  }
  if (name !== TOWARD_SAYS.on) return false;
  DOOR.wanted = true;
  if (DOOR.far !== null || DOOR.coming) return true;
  DOOR.coming = true;
  void import('./toward-far')
    .then((its) => {
      DOOR.far = its;
    })
    .catch(() => undefined)
    .finally(() => {
      DOOR.coming = false;
    });
  return true;
}
const far = (): Far | null => (DOOR.wanted ? DOOR.far : null);
/** For the page, where it draws the sky itself: whether something is still to come, so that with motion off it asks for a picture again. */
export const towardWaits = (): boolean => DOOR.wanted && (DOOR.far === null || DOOR.far.towardMakes?.() === true);
/** Whether the wheel goes on past the map. */
export const towardOn = (): boolean => far() !== null;

// The wheel.
/** How near the wheel goes to galaxy `i`: where its own sky takes over. */
export const deepestOf = (state: CyclicalState, i: number): number => far()?.deepestOf(state, i) ?? ZOOM.most;
/** How near it goes now: to the galaxy steered at; with none, as near as the map goes. */
export const mostNow = (state: CyclicalState): number => far()?.mostNow(state) ?? ZOOM.most;
/** The web's zoom from which a roll in goes on into a galaxy: as far as it goes; past the map, from less than a roll short of that. */
export const lastRoll = (state: CyclicalState): number => far()?.lastRoll(state) ?? ZOOM.most * 0.999;
/** Coming to a galaxy, not yet before it whole: a roll in goes to its middle, wherever the pointer is; which of its stars, he picks from there. */
export const beforeIt = (state: OmegaState): boolean => far()?.beforeIt(state) ?? false;
/** The galaxy steered at once one is past the map, while it is on the screen (`env`) or at all; -1: none. */
export const steeredTo = (state: CyclicalState, env: EngineEnv | null = null): number => far()?.steeredTo(state, env) ?? -1;
export const steerAt = (state: CyclicalState, dot: number): void => far()?.steerAt(state, dot);
/** Followed on, whatever the hand does. */
export const heldThere = (state: CyclicalState): Followed | null => far()?.heldThere(state) ?? null;
/** Each step, after the galaxies moved. */
export const towardStep = (state: CyclicalState): void => (far() ?? DOOR.far)?.towardStep(state, DOOR.wanted);
/** Past the map a roll goes about the galaxy there: the cell it is on its way to, which it keeps, and its place. */
export const about = (state: CyclicalState, env: EngineEnv): { at: { x: number; y: number }; place: { x: number; y: number } } | null => far()?.about(state, env) ?? null;
/** The cell galaxy `i` is on its way to. */
export const sentAt = (state: CyclicalState, i: number, env: EngineEnv): { x: number; y: number } => far()?.sentAt(state, i, env) ?? dotAt(state, i, env, state.root.camTo);

// Places and sizes: past zoom 8 a galaxy's place goes on spreading with the zoom, its size waits till it is true.
/** The share of its place's zoom galaxy `i` is drawn at. */
export const shareNow = (state: CyclicalState, i: number): number => far()?.shareNow(state, i) ?? 1;
/** `lift.ts` `placeDots`, each at the zoom it is drawn at. */
export const placeDots: typeof placeOnMap = (...all) => (far()?.placeDots ?? placeOnMap)(...all);
export const placeCompanions = (out: Lifted, cycle: Cycle, rails: RailState, view: LiftView): void => (towardOn() ? placeDots(out, cycle, rails, view, COMPANIONS.margin, COMPANIONS.from) : placeStand(out, cycle, rails, view));
/** `lift.ts` `refocus`; `seen`: the zoom the picture reads. */
export const refocusAt = (z: number, lift: number, to: number, seen: number): number | null => far()?.refocusAt(z, lift, to, seen) ?? refocus(z, lift, to);
/** `lift.ts` `zoomOf`: the zoom galaxy `i`'s place is at; zero, gone by. */
export const placeAt = (state: CyclicalState, i: number, height: number, lift: number): number => far()?.placeAt(state, i, height, lift) ?? zoomOf(height, lift);
/** The far galaxies painted behind the web: how much of the picture's zoom they come nearer by. */
export const behindBy = (seen: number): number => far()?.behindBy(seen) ?? 1;
/** And how much of them is left: none where the galaxy's own sky, which has none, takes over. */
export const behindLeft = (state: CyclicalState, seen: number): number => far()?.behindLeft(state, seen) ?? 1;
/** The ruler's web, by the corner's own measure. */
export const rulerShare = (state: CyclicalState): number => far()?.rulerShare(state) ?? 1;

/** After the picture and before the marks and words: what lies between the map and the galaxy (`toward-pane.ts`). */
export function towardOver(pixels: Uint32Array, state: OmegaState, env: EngineEnv, palette: Palette): void {
  const its = far();
  if (its === null) return;
  const way = its.wayNow(state);
  if (way !== null) {
    its.towardPane(pixels, state, env, palette, way);
    return;
  }
  its.towardAway();
  const soon = its.towardSoon === undefined ? null : its.waySoon(state);
  if (soon !== null) its.towardSoon?.(state, env, palette, soon);
}
