import { cosTurn, discAt, DOTS, HEATED, layDiscs, layDots, luck, ONE_HOLE, RING, roomIn, sinTurn, soft, starsOf, weightOf, type Meal, type Plane } from '../cyclical/one-hole';

/**
 * ONE BLACK HOLE, EVERYWHERE (`cyclical/one-hole.ts`), in a galaxy: the hole in its middle, and those out between the suns. The same disc, the same ring of
 * single dots by the same law, in its own plane in space, so that it opens and closes as one goes round it. What it eats here is its galaxy's gas: one
 * small cloud after another, the same for everybody (by the hole and the clock its galaxy goes by).
 *
 * From so near that the dark fills much of the sky a flat picture of it is wrong: from `NEARLY` on, `grand.ts` takes over, whose light goes the true way.
 */
/** A cloud goes in every so many seconds; a dot goes round for a share of so many seconds, as on the map of a cycle of ten minutes; how far off it is first seen (discs). */
const GAS = { every: 1.5, life: 600, falls: 6, from: 6.5 };
/** How wide the dark is as it gives way to `grand.ts` (the tangent of its half width: begins, whole). */
const NEARLY = { from: 0.28, whole: 0.5 };

/** How much of a hole is drawn here, by how wide its dark is on the sky: the rest is `grand.ts`'s. */
export const drawnHere = (tangent: number, front: boolean): number => (ONE_HOLE.on && front ? 1 - soft((tangent - NEARLY.from) / (NEARLY.whole - NEARLY.from)) : 0);

/** The plane of a ring, by two ways square to each other in space, as a camera sees it. */
export type Eye = { rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; fx: number; fy: number; fz: number };
export function planeSeen(camera: Eye, p: readonly [number, number, number], q: readonly [number, number, number]): Plane {
  const seen = (v: readonly [number, number, number]): [number, number, number] => [v[0] * camera.rx + v[1] * camera.ry + v[2] * camera.rz, -(v[0] * camera.ux + v[1] * camera.uy + v[2] * camera.uz), -(v[0] * camera.fx + v[1] * camera.fy + v[2] * camera.fz)];
  const [[ax, ay, az], [bx, by, bz]] = [seen(p), seen(q)];
  return { ax, ay, az, bx, by, bz };
}

/** A hole of a galaxy: middle and half width (cells), its ring's plane, whose it is, the clock (seconds), its colour; `part`: how much of it shows. */
export function drawOne(pixels: Uint32Array, w: number, h: number, look: { x: number; y: number; r: number; plane: Plane; id: number; clock: number; colour: number; white: number; black: number; part: number }, ink?: Set<number>): void {
  const { x, y, r, plane, id, clock, colour, white, black, part } = look;
  if (!(r > 0) || !(part > 0)) return;
  const hole = { x, y, r, plane };
  const last = Math.floor((clock + GAS.falls) / GAS.every);
  // (As many dots as a ring of its size has room for, and clouds as unlike each other as galaxies are.)
  const clouds = ((RING.life + RING.longer) * GAS.life) / GAS.every;
  const mean = (0.7 * roomIn(r, plane)) / clouds;
  DOTS.n = 0;
  // (In every way of seeing by its own heat: `grand.ts`, which takes over from near, knows no other.)
  HEATED.now = HEATED.natural;
  for (let k = last; k > last - 90; k -= 1) {
    const own = id * 100003 + k;
    const stay = mean * weightOf(own);
    const turn = luck(own, 1);
    const far = GAS.from * r * (0.8 + 0.4 * luck(own, 2));
    const [a, b] = [far * cosTurn(turn), far * sinTurn(turn)];
    // (It comes along the ring's own plane: here nothing lies on a sheet.)
    const meal: Meal = { id: own, at: k * GAS.every, fall: GAS.falls, dx: a, dy: b, size: r * 0.35, flat: 0.6, inks: [white, colour, colour], stars: Math.max(8, Math.ceil(stay) + 4), stay, beam: 0, own: true };
    starsOf(hole, meal, clock, GAS.life);
  }
  if (part < 1) for (let n = 0; n < DOTS.n; n += 1) DOTS.light[n] *= part;
  layDots(pixels, w, h, black, false, 1, 0, 0, ink);
  layDiscs(pixels, w, h, [discAt(x, y, r)]);
  layDots(pixels, w, h, black, true, 1, 0, 0, ink);
  ink?.add(black);
}
