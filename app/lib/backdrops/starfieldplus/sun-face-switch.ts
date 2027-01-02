/**
 * SUNS UP CLOSE (`sun-face.ts`), its switch by itself, so that a page can read it without carrying the faces. Off: every picture is as it was (`quiet.ts`). An address with `?faces=1` turns it on for that tab, for OMEGA alone;
 * with the name of a place instead (`?faces=young`, `SUN_PLACES`) the tab also opens at that sun, in its hour.
 */
export const SUN_FACE: { on: boolean; /** The place the tab opens at (`SUN_PLACES`), till it has. */ opens: string | null } = { on: false, opens: null };

/** A real sun of universe `cycle`, worth looking at: when (a share of the cycle), its galaxy by its seed, its number there; the world one stands on (-1: none, before the sun itself), how near, and on the ground how high the sun stands and how far up one looks (degrees, radians). */
export type SunPlace = { readonly cycle: number; readonly at: number; readonly seed: number; readonly sun: number; readonly world: number; readonly zoom: number; readonly up: number; readonly tilt: number };
/** (Found with `Temp/SUN-FACES/real.cjs find` and `ground.cjs`, at DETAIL HIGH.) */
export const SUN_PLACES: Readonly<Record<string, SunPlace>> = {
  // PLACES
};
/** What the address asks for: the faces alone ('1'), or a place by its name; null: neither. */
export function facesAsked(search: string): string | null {
  const said = new URLSearchParams(search).get('faces');
  return said === '1' || (said !== null && Object.hasOwn(SUN_PLACES, said)) ? said : null;
}
