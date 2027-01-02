import { between, cosTurn, glowOf, heated, innerAt, litOf, luck, putDot, RING, roomAt, sheetOf, sinTurn, soft, turning, wayRound, widthOf, type Hole, type Meal } from './one-hole';
import { bendOf } from './one-hole-light';

/**
 * A GALAXY FALLS WITH ITS WHOLE BODY (2 January 2027), inside ONE BLACK HOLE. There each star of a galaxy runs along one path, ahead of it or behind by the side it stood on (`starsOf`), and all of them on the very same line: a thread. That is right
 * for what is small against its hole. One that is large against it is pulled unlike on its two sides: the near side falls in closer and runs on, the far side is flung wide and comes back. So these are MORE STARS OF THE SAME GALAXY, which keep the width
 * they had: they leave with it, are drawn into a bridge and a tail, swing round and settle into a broad ring. The thread's own stars go on as ever; none is there twice.
 *
 * ONE LAW: how wide the stream is follows from how large the galaxy is against the hole it passes (`fallsWhole`), for a hole pulls a thing apart by its size over its distance. Nobody picks which.
 *
 * Lengths in discs (a hole's half width) but where it says cells; times in seconds. Pure: by the galaxy, the hole and the moment alone, nothing kept, no built-in sine or power, so it is the same on every machine and in a helper.
 */
export const WHOLE_FALL = {
  on: true as boolean,
  /** From which size (its half width in discs) a galaxy has a body of its own as it falls, and from which all of it. */
  size: [0.14, 0.5] as readonly [number, number],
  /** From how far off it is drawn out so long on the way that less of it holds together (discs), and how much is lost so. */
  far: [7, 16] as readonly [number, number],
  lost: 0.5,
  /** Under so many cells of the hole's half width there is none: no body can be told there, and the whole map has hundreds. */
  least: [3.2, 7] as readonly [number, number],
  /** Stars of a whole body: so many, and so many more for each cell of its picture, at the most `most`. */
  stars: 60,
  cell: 1.4,
  most: 520,
  /** How much farther out or in a star settles by the side it stood on, and how far off round its ring goes, each by its galaxy's size. */
  wide: 1.5,
  flung: 1.3,
  /** How much more than a thread's stars its near side runs ahead and its far side stays behind, by its size: the bridge and the tail. */
  tail: 1.5,
  /** How long it is seen in the ring, the shortest and as much as its luck adds (shares of a cycle). */
  life: 0.012,
  longer: 0.028,
};
/** How much of a galaxy falls as a body: 0 a thread alone, 1 all of it. `size`: its half width; `from`: how far off it fell from; both in the hole's discs. */
export function fallsWhole(size: number, from: number): number {
  const { on, size: [least, full], far: [near, far], lost } = WHOLE_FALL;
  if (!on || !(size > least)) return 0;
  return soft((size - least) / (full - least)) * (1 - lost * soft((from - near) / (far - near)));
}
/** How much of it a hole so many cells across its radius shows. */
export const wholeAt = (r: number): number => soft((r - WHOLE_FALL.least[0]) / (WHOLE_FALL.least[1] - WHOLE_FALL.least[0]));
/** How many stars a body has. `size`: cells. */
export const starsIn = (size: number, share: number): number => share * Math.min(WHOLE_FALL.most, WHOLE_FALL.stars + WHOLE_FALL.cell * 4 * size * size);

const c01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Its stars are numbered from here on: the thread's own are under it. */
const FIRST = 4096;
const STEPS = 32;
const ROUND = new Float64Array(STEPS + 1);
/** (As the thread's: `starsOf` in `one-hole.ts`.) */
const inward = (u: number): number => soft(u * (0.45 + 0.55 * u));

/** The body of galaxy `meal` as it falls into `hole` at `now` (seconds), `share` of it whole, into `DOTS`. */
export function layWhole(hole: Hole, meal: Meal, now: number, share: number, cycle: number): void {
  const { r, plane } = hole;
  const u = (now - meal.at) / meal.fall + 1;
  const all = starsIn(meal.size, share * wholeAt(r));
  const longest = (WHOLE_FALL.life + WHOLE_FALL.longer) * cycle;
  if (!(r > 0) || u < 0 || !(all > 0.5) || (u - 1 - RING.lag * (1.2 + 1.2 * WHOLE_FALL.tail)) * meal.fall > longest) return;
  const S = Math.min(1.2, meal.size / r);
  const drawn = 0.8 + WHOLE_FALL.tail * S;
  const sheet = meal.own === true ? plane : sheetOf(plane);
  const D = Math.max(0.3, Math.sqrt(meal.dx * meal.dx + meal.dy * meal.dy) / r);
  const [c0, s0] = [meal.dx / r / D, (meal.dy / r / D) * (meal.own === true ? 1 : sheet.by)];
  // (Across the way in, on the picture: which side of it is the near one goes by which way round the ring runs.)
  const [nx, ny] = [-meal.dy / (D * r), meal.dx / (D * r)];
  const stretch = soft(u * 1.1);
  const inner = innerAt(r);
  const feast = hole.feast ?? 0.7;
  const [broad, lit, room] = [widthOf(feast), litOf(feast), roomAt(r)];
  const shown = (hole.shown ?? 1) * (hole.pair == null ? 1 : 1 - c01(hole.pair.pulls));
  if (!(shown > 0)) return;
  // How far round it is at each step of its fall: as the thread's, so that the two run together.
  const came = wayRound(D) * meal.fall;
  ROUND[0] = 0;
  for (let k = 1; k <= STEPS; k += 1) {
    const v = (k - 0.5) / STEPS;
    ROUND[k] = ROUND[k - 1] + (turning(Math.max(1.2, D + (RING.ring - D) * inward(v))) * soft(v * 1.6)) / STEPS;
  }
  const scale = ROUND[STEPS] > 0 ? came / ROUND[STEPS] : 0;
  const [hx, hy] = [(hole.hx ?? 0) / r, (hole.hy ?? 0) / r];
  const [mx, my] = [meal.mx ?? 0, meal.my ?? 0];
  const lean = luck(meal.id, 77);
  const [lc, ls] = [cosTurn(lean), sinTurn(lean)];
  const inks = typeof meal.inks === 'function' ? meal.inks() : meal.inks;
  for (let n = 0; n < all; n += 1) {
    const q = FIRST + n;
    if (meal.comes !== undefined && meal.comes < 1 && luck(meal.id, q, 10) >= meal.comes) continue;
    const [l1, l2, l3, l4] = [luck(meal.id, q, 1), luck(meal.id, q, 2), luck(meal.id, q, 3), luck(meal.id, q, 4)];
    // Two arms and a heart, as its thread's stars stand.
    const out = l1 < 0.22 ? l1 * 0.9 : (l1 - 0.22) / 0.78;
    const turn = l1 < 0.22 ? l2 : (l2 < 0.5 ? 0 : 0.5) + 0.42 * out + 0.22 * (l3 - 0.5) + meal.id * 0.37;
    const [gx, gy] = [out * cosTurn(turn), out * sinTurn(turn) * meal.flat];
    const [ox, oy] = [(gx * lc - gy * ls) * meal.size, (gx * ls + gy * lc) * meal.size];
    const ahead = -(ox * meal.dx + oy * meal.dy) / (Math.max(1e-6, meal.size) * D * r);
    const side = (ox * nx + oy * ny) / Math.max(1e-6, meal.size);
    const own = u + stretch * RING.lag * (drawn * ahead + 0.25 * (l2 + l3 - 1));
    // Where it settles: the near side nearer, the far side farther, by how large it was.
    const rest = Math.max(inner + 0.25, RING.ring + WHOLE_FALL.wide * S * (0.75 * side - 0.55 * ahead) + 0.35 * S * (l4 - 0.5));
    let rho: number;
    let turns: number;
    let light = 1;
    let on = 1;
    let hot = 0;
    if (own < 1) {
      const v = Math.max(0, own), k = Math.min(STEPS - 1, Math.floor(v * STEPS));
      rho = D + (inner + (rest - inner) * broad - D) * inward(v);
      turns = (ROUND[k] + (ROUND[k + 1] - ROUND[k]) * (v * STEPS - k)) * scale;
      on = soft(v * 1.25);
    } else {
      const age = (own - 1) * meal.fall;
      const l = luck(meal.id, q, 6), life = (WHOLE_FALL.life + WHOLE_FALL.longer * l * l) * cycle;
      if (age >= life) continue;
      // Flung out and back, a little less each time round: a broad ring by and by.
      const flung = Math.min(0.5, WHOLE_FALL.flung * S * (0.25 + Math.abs(ahead))) * soft(age / (0.35 * RING.turn)) * (1 - soft(age / (0.8 * life)));
      const round = age * turning(rest);
      rho = (inner + (rest - inner) * broad) * (1 + flung * (1 - cosTurn(round)) * (ahead < 0 ? 1 : 0.45));
      turns = came + round * (1 - 0.35 * flung);
      hot = 0.45 * c01((RING.ring + RING.uneven - rho) / (RING.ring + RING.uneven - inner)) * soft(age / (0.4 * RING.turn));
      light = soft((life - age) / (0.35 * life)) * (1 + (lit - 1) * soft(age / RING.turn));
    }
    const [c, s] = [cosTurn(turns), sinTurn(turns)];
    const [a, b] = [rho * (c0 * c - s0 * s), rho * (s0 * c + c0 * s)];
    const f = on >= 1 ? plane : on <= 0 ? sheet : between(sheet, plane, on);
    const lift = RING.thick * (1 + 3 * S) * (l3 - 0.5) * rho * on;
    const keep = 1 - soft(own * 1.15);
    const x = a * f.ax + b * f.bx + ((ox + mx) * keep) / r - lift * f.bx * 0.4 + hx * (1 - on);
    const y = a * f.ay + b * f.by + ((oy + my) * keep) / r + lift + hy * (1 - on);
    const z = a * f.az + b * f.bz;
    // Its light goes round the hole as the ring's does.
    const beta = Math.max(1e-4, Math.sqrt(x * x + y * y)), R = Math.sqrt(beta * beta + z * z);
    const far = ((beta + Math.sqrt(beta * beta + 4 * on * bendOf(0.5 - (0.5 * z) / R, R))) / 2) * (1 + (room - 1) * on);
    light *= Math.min(1, all - n) * shown;
    SPOT.x = hole.x + (x / beta) * far * r;
    SPOT.y = hole.y + (y / beta) * far * r;
    if (hole.pull != null) light *= hole.pull(SPOT);
    const ink = l1 < 0.22 ? inks[0] : l3 < 0.55 ? inks[1] : inks[2];
    putDot(SPOT.x, SPOT.y, z, hot > 0 ? heated(ink, hot * glowOf(feast), hot) : ink, Math.min(1, light), meal.id);
  }
}
const SPOT = { x: 0, y: 0 };
