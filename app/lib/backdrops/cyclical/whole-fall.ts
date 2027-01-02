import { cosTurn, glowOf, heated, innerAt, litOf, luck, putDot, RING, roomAt, sheetOf, sinTurn, soft, turning, wayRound, widthOf, type Hole, type Meal } from './one-hole';
import { bendOf } from './one-hole-light';

/**
 * A GALAXY FALLS WITH ITS WHOLE BODY (2 January 2027), inside ONE BLACK HOLE. There each star of a galaxy runs along one path, ahead of it or behind by the side it stood on (`starsOf`), and all of them on the very same line: a thread. That is right
 * for most. But the side of it nearer the hole is held more tightly than the far one, and as the galaxy is torn each star keeps the way it had: the near ones swing in closer and go round sooner, the far ones are flung wide and come back late. So these are
 * MORE STARS OF THE SAME GALAXY, which settle as far apart as their ways were unlike: a bridge, a tail, and a broad ring. The thread's own stars go on as ever; none is there twice.
 *
 * ONE LAW (`unlike`): how unlike the ways are is the galaxy's size times how far off it fell from, over the square of how near it passes (the spread of its stars' energies as it is torn, against what a fall from there has). Nobody picks which: about a hole that
 * takes much from far away one in five is drawn out so, about a quiet one hardly any. Its size is its REAL one, never how large it is seen: near the eye it is seen up to four times as large, and the law must be the same wherever one looks from.
 *
 * Lengths in discs (a hole's half width) but where it says cells; times in seconds. Pure: by the galaxy, the hole and the moment alone, nothing kept, no built-in sine or power, so it is the same on every machine and in a helper.
 */
export const WHOLE_FALL = {
  on: true as boolean,
  /** How unlike its sides' ways must be for a body of its own to be told from the thread, whose ring is uneven by itself (`RING.uneven` of `RING.ring`, about 0.22): from where it begins, and from where all of it is there. */
  from: 0.08,
  full: 0.22,
  /** Under so many cells of the hole's half width there is none: no body can be told there, and the whole map has hundreds. */
  least: [3.2, 7] as readonly [number, number],
  /** Stars of a whole body: so many, and so many more for each cell of its picture, at the most `most`. */
  stars: 120,
  cell: 1.4,
  most: 520,
  /** How much farther out or in a star settles by the side it stood on (that is the law itself: as many times the ring's distance as the ways are unlike), and how far off round its ring goes. */
  wide: 2.75,
  flung: 2.4,
  /** How much more than a thread's stars its near side runs ahead and its far side stays behind, by its size: the bridge and the tail. */
  tail: 2.7,
  /** How long it is seen in the ring, the shortest and as much as its luck adds (shares of a cycle). */
  life: 0.012,
  longer: 0.028,
};
/** How unlike the ways of a galaxy's two sides are, torn at the ring. `size`: its real half width; `off`: how far off it fell from; both in the hole's discs. */
export const unlike = (size: number, off: number): number => (size * off) / (RING.ring * RING.ring);
/** How much of a galaxy falls as a body: 0 a thread alone, 1 all of it. */
export function fallsWhole(size: number, off: number): number {
  const s = unlike(size, off);
  return WHOLE_FALL.on && s > WHOLE_FALL.from ? soft((s - WHOLE_FALL.from) / (WHOLE_FALL.full - WHOLE_FALL.from)) : 0;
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
/** What is a star's own for good: six lucks, and where it stands in a galaxy that neither leans nor is flat (two arms and a heart, as its thread's stars stand). Worked out once; each galaxy reads them from a place of its own on. */
const OWN = { stars: 4096, each: 8, made: false, of: new Float64Array(4096 * 8) };
function ownOf(): Float64Array {
  if (OWN.made) return OWN.of;
  for (let n = 0; n < OWN.stars; n += 1) {
    const [l1, l2, l3] = [luck(1, FIRST + n, 1), luck(1, FIRST + n, 2), luck(1, FIRST + n, 3)];
    const out = l1 < 0.22 ? l1 * 0.9 : (l1 - 0.22) / 0.78;
    const turn = l1 < 0.22 ? l2 : (l2 < 0.5 ? 0 : 0.5) + 0.42 * out + 0.22 * (l3 - 0.5);
    OWN.of.set([l1, l2, l3, luck(1, FIRST + n, 4), luck(1, FIRST + n, 6), luck(1, FIRST + n, 10), out * cosTurn(turn), out * sinTurn(turn)], n * OWN.each);
  }
  OWN.made = true;
  return OWN.of;
}
/** (As the thread's: `starsOf` in `one-hole.ts`.) */
const inward = (u: number): number => soft(u * (0.45 + 0.55 * u));

/** The body of galaxy `meal` as it falls into `hole` at `now` (seconds), `share` of it whole, into `DOTS`. `size`: its real half width in discs (`meal.size`: as it is seen, in cells, where its fall begins). */
export function layWhole(hole: Hole, meal: Meal, now: number, share: number, cycle: number, size: number): void {
  const { r, plane } = hole;
  const u = (now - meal.at) / meal.fall + 1;
  const all = starsIn(size * r, share * wholeAt(r));
  const longest = (WHOLE_FALL.life + WHOLE_FALL.longer) * cycle;
  if (!(r > 0) || u < 0 || !(all > 0.5) || (u - 1 - RING.lag * (1.2 + 0.72 * WHOLE_FALL.tail)) * meal.fall > longest) return;
  const sheet = meal.own === true ? plane : sheetOf(plane);
  const D = Math.max(0.3, Math.sqrt(meal.dx * meal.dx + meal.dy * meal.dy) / r);
  const S = Math.min(0.6, unlike(size, D));
  const drawn = 0.8 + WHOLE_FALL.tail * S;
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
  const of = ownOf();
  const first = Math.floor(luck(meal.id, FIRST, 1) * OWN.stars);
  const [tc, ts] = [cosTurn(meal.id * 0.37), sinTurn(meal.id * 0.37)];
  const inks = typeof meal.inks === 'function' ? meal.inks() : meal.inks;
  for (let n = 0; n < all; n += 1) {
    const at = ((first + n) % OWN.stars) * OWN.each;
    if (meal.comes !== undefined && meal.comes < 1 && of[at + 5] >= meal.comes) continue;
    const l1 = of[at], l2 = of[at + 1], l3 = of[at + 2], l4 = of[at + 3];
    const gx = of[at + 6] * tc - of[at + 7] * ts, gy = (of[at + 6] * ts + of[at + 7] * tc) * meal.flat;
    const ox = (gx * lc - gy * ls) * meal.size, oy = (gx * ls + gy * lc) * meal.size;
    const ahead = -(ox * meal.dx + oy * meal.dy) / (Math.max(1e-6, meal.size) * D * r);
    const side = (ox * nx + oy * ny) / Math.max(1e-6, meal.size);
    const own = u + stretch * RING.lag * (drawn * ahead + 0.25 * (l2 + l3 - 1));
    // Where it settles: the near side nearer, the far side farther, by how large it was.
    const rest = Math.max(inner + 0.25, RING.ring + WHOLE_FALL.wide * S * (0.75 * side - 0.55 * ahead) + 0.65 * S * (l4 - 0.5));
    let rho: number;
    let turns: number;
    let light = 1;
    let on = 1;
    let hot = 0;
    let { ax, ay, az, bx, by, bz } = plane;
    if (own < 1) {
      const v = Math.max(0, own), k = Math.min(STEPS - 1, Math.floor(v * STEPS));
      rho = D + (inner + (rest - inner) * broad - D) * inward(v);
      turns = (ROUND[k] + (ROUND[k + 1] - ROUND[k]) * (v * STEPS - k)) * scale;
      on = soft(v * 1.25);
      if (on < 1) {
        ax = sheet.ax + (plane.ax - sheet.ax) * on;
        ay = sheet.ay + (plane.ay - sheet.ay) * on;
        az = sheet.az + (plane.az - sheet.az) * on;
        bx = sheet.bx + (plane.bx - sheet.bx) * on;
        by = sheet.by + (plane.by - sheet.by) * on;
        bz = sheet.bz + (plane.bz - sheet.bz) * on;
      }
    } else {
      const age = (own - 1) * meal.fall;
      const l = of[at + 4], life = (WHOLE_FALL.life + WHOLE_FALL.longer * l * l) * cycle;
      if (age >= life) continue;
      // Flung out and back, a little less each time round: a broad ring by and by.
      const flung = Math.min(0.5, WHOLE_FALL.flung * S * (0.25 + Math.abs(ahead))) * soft(age / (0.35 * RING.turn)) * (1 - soft(age / (0.8 * life)));
      const round = age * turning(rest);
      rho = (inner + (rest - inner) * broad) * (1 + flung * (1 - cosTurn(round)) * (ahead < 0 ? 1 : 0.45));
      turns = came + round * (1 - 0.35 * flung);
      hot = 0.45 * c01((RING.ring + RING.uneven - rho) / (RING.ring + RING.uneven - inner)) * soft(age / (0.4 * RING.turn));
      light = soft((life - age) / (0.35 * life)) * (1 + (lit - 1) * soft(age / RING.turn));
    }
    const c = cosTurn(turns), s = sinTurn(turns);
    const a = rho * (c0 * c - s0 * s), b = rho * (s0 * c + c0 * s);
    const lift = RING.thick * (1 + 5.5 * S) * (l3 - 0.5) * rho * on;
    const keep = 1 - soft(own * 1.15);
    const x = a * ax + b * bx + ((ox + mx) * keep) / r - lift * bx * 0.4 + hx * (1 - on);
    const y = a * ay + b * by + ((oy + my) * keep) / r + lift + hy * (1 - on);
    const z = a * az + b * bz;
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
