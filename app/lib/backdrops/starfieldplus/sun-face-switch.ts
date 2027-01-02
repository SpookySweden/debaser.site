/**
 * SUNS UP CLOSE (`sun-face.ts`), its switch by itself, so that a page can read it without carrying the faces. Off: every picture is as it was (`quiet.ts`). An address with `?faces=1` turns it on for that tab, for OMEGA alone;
 * with the name of a place instead (`?faces=young`, `SUN_PLACES`) the tab also opens at that sun, in its hour.
 */
export const SUN_FACE: { on: boolean; /** The place the tab opens at (`SUN_PLACES`), till it has. */ opens: string | null } = { on: false, opens: null };

/** A real sun of universe `cycle`, worth looking at: when (a share of the cycle), its galaxy by its seed, its number there; the world one stands on (-1: none, before the sun itself), how near, and on the ground how high the sun stands and how far up one looks (degrees, radians). */
export type SunPlace = { readonly cycle: number; readonly at: number; readonly seed: number; readonly sun: number; readonly world: number; readonly zoom: number; readonly up: number; readonly tilt: number };
/** (Found with `Temp/SUN-FACES/real.cjs find` and `ground.cjs`, at DETAIL HIGH.) */
export const SUN_PLACES: Readonly<Record<string, SunPlace>> = {
  /** Like ours, just lit (KEL-53). */
  young: { cycle: 2520, at: 0.34917, seed: 113155273, sun: 226, world: -1, zoom: 0.003018, up: 0, tilt: 0 },
  /** Two thirds of ours, in the middle of its life (KELCY-43). */
  middle: { cycle: 2520, at: 0.48333, seed: 113155273, sun: 274, world: -1, zoom: 0.001747, up: 0, tilt: 0 },
  /** The same one, old. */
  old: { cycle: 2520, at: 0.6, seed: 113155273, sun: 274, world: -1, zoom: 0.001747, up: 0, tilt: 0 },
  /** Swelling, at its end (DAN-56). */
  giant: { cycle: 2520, at: 0.44333, seed: 113155273, sun: 212, world: -1, zoom: 0.11, up: 0, tilt: 0 },
  /** What is left of a great one (EN ZEVEX). */
  ember: { cycle: 2520, at: 0.56667, seed: 1760692476, sun: 280, world: -1, zoom: 0.00305, up: 0, tilt: 0 },
  /** One of the strange ones, in bands (GAL-38). */
  stripes: { cycle: 2520, at: 0.56667, seed: 113155273, sun: 45, world: -1, zoom: 0.002774, up: 0, tilt: 0 },
  /** Another, in countries (DRANAR KORIRI). */
  rainbow: { cycle: 2520, at: 0.56667, seed: 2527930277, sun: 62, world: -1, zoom: 0.005143, up: 0, tilt: 0 },
  /** On the bare rock of its second world, as KELMIR-29 swells over it. */
  ground: { cycle: 2520, at: 0.57917, seed: 2527930277, sun: 310, world: 1, zoom: 0.02, up: 4, tilt: 0.3 },
  /** On the sea of its second world, as OSCY GALRA does. */
  sea: { cycle: 2520, at: 0.55333, seed: 1760692476, sun: 288, world: 1, zoom: 0.02, up: 4, tilt: 0.3 },
};
/** What the address asks for: the faces alone ('1'), or a place by its name; null: neither. */
export function facesAsked(search: string): string | null {
  const said = new URLSearchParams(search).get('faces');
  return said === '1' || (said !== null && Object.keys(SUN_PLACES).includes(said)) ? said : null;
}
