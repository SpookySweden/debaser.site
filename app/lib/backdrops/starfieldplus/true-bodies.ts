/**
 * TRUE WORLDS, `size` (from the lane TRUE SIZES, 2026-12-24): a world as big against its sun as it truly is. The engine's numbers have a world's radius in units of 12.5 Earths and a sun's in units of one Sun
 * (109.2 Earths: `cyclical/edit-model.ts` UNITS), and drew both alike: every world nine times too big for its sun.
 *
 * Here everything about a world is drawn `worldShare` as big, about its own middle: its disc, its rings, its moons and how far out they go, and how near the camera stands to it and may come. So what is seen AT a world is
 * the picture it always was; what changes is the way there and how small it is from everywhere else. The numbers bodies move by are untouched: only the drawing asks here, as with the true sun's and moons' distances (`stretch.ts`).
 */
import { NEAR_AS_MADE, setNearPlane } from './universe';
import { RATIOS } from './stretch';
import { raysOf } from './one-light';
import type { StarState } from './state';
import { truly } from './true-worlds';

/** 12.5 Earths over 109.2. */
export const WORLD_TRUE = 12.5 / 109.2;

/** How big a world and all about it is drawn, against how it was: 1 with the switch off, in STARFIELDPLUS, and with the orbits not at their true width. */
export const worldShare = (state: StarState): number => (truly('size') && state.features.omega === true && RATIOS.SUN !== 1 ? WORLD_TRUE : 1);

/** Following a world the camera comes that much nearer to all of it, and so does the nearest thing it can see (`NEAR_PLANE`). Asked before each step and each picture. */
export function setNear(state: StarState): void {
  const share = state.visit !== null && state.visit.planet >= 0 ? worldShare(state) : 1;
  setNearPlane(NEAR_AS_MADE * share);
}

/** How much of the light that falls on it a world throws back (the mean of ours). */
const THROWN = 0.3;
/**
 * The sunlight a world too small to see throws at the eye, in Suns at the earth's distance: weaker the farther it is from its sun, stronger the nearer one is to it, and none from its night side.
 * `seen` its radius over how far off it is, `au` how far from its sun, `sun` that sun's light, `toward` the cosine between the way to its sun and the way to the eye, from it (1: its whole day is seen).
 */
export const lightOff = (seen: number, au: number, sun: number, toward: number): number => (THROWN * daySeen(toward) * seen * seen * sun) / Math.max(1e-6, au * au);
/** How much of its day is seen of it, by its light: 1 from its sun's side, 0 from its night's. */
export function daySeen(toward: number): number {
  const turned = Math.acos(Math.max(-1, Math.min(1, toward)));
  return Math.max(0, (Math.sin(turned) + (Math.PI - turned) * Math.cos(turned)) / Math.PI);
}
/** A thin crescent has its sun close beside it, whose glare drowns its rays: under so much of its day they go. */
const CRESCENT = 0.1;
/**
 * How far its rays go (cells of a picture 600 wide): by the logarithm of its light, as the suns' do (`one-light.ts`), so by as much with every roll. The eye is open to the light there is: under a faint
 * `sun` (Suns) it sees a fainter world, though not as well as under a bright one (`opens`).
 */
const RAYS = { ten: 1.5, from: 12.7, most: 11, opens: 0.7 };
export const worldRays = (light: number, sun: number, toward: number, w: number): number =>
  light <= 0 || sun <= 0 ? 0 : Math.min(1, daySeen(toward) / CRESCENT) * Math.max(0, Math.min(RAYS.most, RAYS.ten * (Math.log10(light) - RAYS.opens * Math.log10(sun) + RAYS.from))) * (w / 600);
/** Before the band of a galaxy a cross alone is lost among its thousand suns, all fainter than a sunlit world: so as the suns' its light has a hot middle (so much of its rays' length across) and a thin veil round it. */
const LIT = { core: 0.17, veil: 0.75, light: 0.5 };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16 - 0.5);
/** Its light round the cell it is in, its rays `long` cells: `put` a cell from there, how much of its ink, and how far toward white. */
export function lightOfWorld(long: number, put: (dx: number, dy: number, part: number, hot: number) => void): void {
  const core = long * LIT.core, reach = Math.max(1, long * LIT.veil), far = Math.ceil(reach);
  for (let dy = -far; dy <= far; dy += 1) for (let dx = -far; dx <= far; dx += 1) {
    const off = Math.sqrt(dx * dx + dy * dy);
    if (off <= core) put(dx, dy, 1, 0.5);
    else if (off < reach) {
      // (In eight steps, their edges broken into dots.)
      const part = Math.round(LIT.light * (1 - off / reach) ** 1.5 * 8 + BAYER[(dx & 3) + ((dy & 3) << 2)]) / 8;
      if (part > 0) put(dx, dy, part, 0);
    }
  }
  raysOf(long, (dx, dy, part) => { if (part > 0.04) put(dx, dy, Math.min(1, part * 1.3), 0.4 * part); });
}
/** How much of its rays a world drawn `disc` cells across its radius still has: its own disc takes over from them. */
export const raysLeft = (disc: number): number => {
  const t = Math.max(0, Math.min(1, (disc - 6) / 7));
  return 1 - t * t * (3 - 2 * t);
};
