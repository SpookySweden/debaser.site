/**
 * OLD BEDS: a river of the coarser land keeps its course in the finer one. Its bed is drawn on the finer ground before the rain begins, a hair under what lies
 * beside it, so that new water finds it; the rain does the rest. Its corners are rounded and it bends a little, by a noise fixed to the place, so the
 * coarser land's straight steps are not seen. Without this one river in six went another way on flat ground.
 */
import type { World } from '../planet';
import { snoise } from '../noise';
import { CORE, GROWS as N, ON, PAD, onFace, type Where } from './ball';
import { sizeBefore, type Coarse } from './coarse';
import type { Rim } from './doors';
import { DRY } from './rough';

/** Rivers with this much water (samples of the coarser land, full rain) keep their bed, at each fineness; how far under the ground beside it (heights a sample of the finest grid). */
const LEAST = [0, 2, 4, 4];
/** Smaller water than that is let in at the rim, down to this, but has no bed: many trickles make a river. */
const TRICKLE = 0.6;
const DIP = 0.003;
/** A greater river's bed lies deeper, up to so many times: where two run side by side, the lesser goes to the greater. */
const DEEPEST = 5;
/** How far it bends aside, and over what length (samples of the coarser land). */
const ASIDE = 0.55;
const LONG = 5;

const Q = new Float64Array(3);
/** A point of a river's course in our samples, and its bed's height. */
const AT = new Float64Array(3);
const onOurs = (p: Where, x: number, y: number, z: number, h: number): void => {
  onFace(p.f, x, y, z);
  AT[0] = ((ON[0] - p.a0) / p.side) * CORE + PAD;
  AT[1] = ((ON[1] - p.b0) / p.side) * CORE + PAD;
  AT[2] = h;
};
/** The course eased at one of its places: a quarter of it, a half of the next, a quarter of the one after; and a bend. Its mouth stays where it is. */
function eased(p: Where, w: World, land: Coarse, c: number): void {
  land.at(c, Q);
  if (land.h(c) <= 0) return onOurs(p, Q[0], Q[1], Q[2], 0);
  const d = land.down(c);
  const next = d < 0 ? c : d;
  const e = land.down(next);
  let x = Q[0] * 0.25;
  let y = Q[1] * 0.25;
  let z = Q[2] * 0.25;
  land.at(next, Q);
  x += Q[0] * 0.5;
  y += Q[1] * 0.5;
  z += Q[2] * 0.5;
  land.at(e < 0 ? next : e, Q);
  x += Q[0] * 0.25;
  y += Q[1] * 0.25;
  z += Q[2] * 0.25;
  const s = sizeBefore(p);
  const wave = 1 / (s * LONG);
  const [a, b, g] = [x * wave, y * wave, z * wave];
  x += ASIDE * s * snoise(w.warpNoise, a, b, g);
  y += ASIDE * s * snoise(w.contNoise, a, b, g);
  z += ASIDE * s * snoise(w.ridgeNoise, a, b, g);
  onOurs(p, x, y, z, Math.max(0, land.h(next)));
}

const innerOf = (x: number, y: number): number => Math.min(x, y, N - 1 - x, N - 1 - y);

/** The coarser rivers' beds drawn into `g`, and where each comes in over the rim told to `rim`. `middle` the piece's own middle on the ball, `dx` as rain has it. */
export function bedsIn(g: Float32Array, p: Where, w: World, land: Coarse, dx: number, middle: ArrayLike<number>, rim: Rim): void {
  const s = sizeBefore(p);
  const reach = p.side * 1.3;
  const least = LEAST[p.l] * s * s;
  land.each(TRICKLE * s * s, (c) => {
    land.at(c, Q);
    const ex = Q[0] - middle[0];
    const ey = Q[1] - middle[1];
    const ez = Q[2] - middle[2];
    if (ex * ex + ey * ey + ez * ez > reach * reach) return;
    const to = land.down(c);
    if (to < 0) return;
    if (land.water(c) < least) {
      onOurs(p, Q[0], Q[1], Q[2], 0);
      if (innerOf(AT[0], AT[1]) >= 1) return;
      land.at(to, Q);
      onOurs(p, Q[0], Q[1], Q[2], 0);
      const x = Math.floor(AT[0] + 0.5);
      const y = Math.floor(AT[1] + 0.5);
      if (innerOf(x, y) >= 1) rim.in(c, y * N + x, false);
      return;
    }
    eased(p, w, land, c);
    const [x0, y0, h0] = AT;
    eased(p, w, land, to);
    const [x1, y1, h1] = AT;
    const steps = Math.max(1, Math.floor(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1));
    const dip = DIP * dx * Math.min(DEEPEST, Math.sqrt(land.water(c) / least));
    let was = -1;
    for (let k = 0; k <= steps; k += 1) {
      const t = k / steps;
      const x = Math.floor(x0 + (x1 - x0) * t + 0.5);
      const y = Math.floor(y0 + (y1 - y0) * t + 0.5);
      const inner = innerOf(x, y);
      if (inner >= 0) {
        const i = y * N + x;
        // (Under the ground by `dip`, less where the land is low: it runs down all the way and never under the sea.)
        const h = h0 + (h1 - h0) * t;
        const bed = Math.max(DRY, h <= 0 ? 0 : (h * h) / (h + dip));
        if (g[i] > bed) g[i] = bed;
        if (inner === 0) rim.on(c, i);
        // (The coarser land's water at `c` is all that comes down this stretch: it comes in where the stretch does.)
        if (was < 1 && inner >= 1 && k > 0) rim.in(c, i, true);
      }
      was = inner;
    }
  });
}
