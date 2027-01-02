/**
 * INTO A GAS WORLD, the way: its one switch, and how high the camera stands for a roll. From SKYLINE (1.1 radii) down each roll takes the same share off the height over the dark at the
 * way's end, so one glides down on the clouds, in among them, and ever slower into the deep; there is no ground and no wall, only no more light.
 */
export const GAS_WAY = { on: false as boolean };
/** An address with `?gas=1` turns it on for that tab, for OMEGA alone. */
export const gasAsked = (search: string): boolean => new URLSearchParams(search).get('gas') === '1';
/** How large the gas world followed stands in the picture being drawn (0: small, or none; 1: some 50 cells across its radius): the page keeps no afterglow of it (`draw-last.ts`, which puts it back to 0). */
export const GAS_NEAR = { part: 0 };

/** The small world of no name that the page practises its drawing on, among those the helper makes (`hand.ts`, `ahead.ts`). */
export const PRACTICE_KEY = 'practice';

/** Where the light ends, under the tops of the clouds, in the world's radii (Jupiter's 140 km would be 0.002: drawn three times as deep, so the decks stand apart). */
export const DEEP = 0.0062;
const FROM = 0.1;
/** The share of SKYLINE's zoom at which the way ends: what is left of the height over the dark. */
export const SHARE_LEAST = 0.0025;

/** The height over the clouds' middle top, in radii (under it: less than nothing), at a share `share` of SKYLINE's zoom. */
export const heightAt = (share: number): number => (FROM + DEEP) * Math.max(SHARE_LEAST, Math.min(1, share)) - DEEP;
/** The share of SKYLINE's zoom that puts the camera so high. */
export const shareAt = (height: number): number => (height + DEEP) / (FROM + DEEP);
/** How far down the decks one is: 0 over them, 1 where the light ends. */
export const depthOf = (height: number): number => Math.min(1, Math.max(0, -height / DEEP));
/** The nearest the rest of the page's camera (moons, stars, the ring's dots) comes: it can't look out from inside a ball. */
export const PAGE_LEAST = 1.004;
/** How much of a ring is drawn as a band (`draw.ts` drawGasRing), by how many cells its world is across its radius; under that the page's own dots stand for it. */
export const ringPart = (cells: number): number => Math.min(1, Math.max(0, (cells - 12) / 10));
