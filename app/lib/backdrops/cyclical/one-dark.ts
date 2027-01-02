/**
 * THE ONE DARK, its law, for whoever shows it: the map (a cut through it) and the whole (the ball itself, from outside and from within). Nothing is drawn here and nothing else is asked for, so the two cannot differ.
 *
 * Everything falls to one place, the heaviest knot of the WHOLE universe, which lies off the map's sheet. From the turn on the dark there grows by what it takes. The whole is a box two map widths each way that closes on itself, so at last the dark meets
 * itself on every side round the place farthest off, and there the last light is. A map is a sheet in that box: one edge crosses it, nearly straight, for it is a cut through a very large ball, and then it is dark.
 *
 * Places: map widths from the map's middle, `x` along it, `y` down it, `z` off its sheet. Times: minutes of the hour, as the corner counts them.
 */
export type Spot = readonly [number, number, number];
export const ONE = {
  /** How wide the whole is before it repeats. */
  box: 2,
  /** How much of everything is in the dark by a minute: the pace of December's law (`massIn(shellAt(t))` in `drawing-in.ts`), which the pictures he chose were made with. */
  taken: [[36, 0], [36.5, 0.02], [42, 0.114], [44, 0.194], [46, 0.307], [47, 0.381], [47.467, 0.421], [47.8, 0.452], [48, 0.472], [49, 0.588], [50, 0.754], [50.2, 0.801], [50.45, 0.875], [50.6, 0.936], [50.7, 1]] as readonly (readonly [number, number])[],
  /** So near its edge a thing is drawn in (map widths), and has lost so much of the way left to it when it is right there. */
  falls: 0.1, pull: 0.55,
  /** The band before its edge in which things are seen to go: so much of its reach, and of what is left up to the last place no more than `leaves`, so that to the very end something in there is as it was. */
  band: 0.18, /** (The gold begins a fifth of a band before it, and in a room most lies near its walls: with 0.45 all that was left at 50:30 was gold at once.) */ leaves: 0.25,
};
/**
 * The place everything falls to, by universe: THE DEEPEST of its gravity (`Temp/WHOLE-UNIVERSE/centre.cjs`, from the run that makes its matter). Always the deepest: that is the law. What is ours to choose is where in the whole a map's sheet is laid, and it is to
 * lie some 0.7 of a map or more from that place, or it would be dark minutes before everything else.
 */
export const CENTRES: Record<number, Spot> = {
  // (OURS, until the matter of these two is made again with their sheets laid farther off: the SECOND deepest, 0.89 and 0.92 as deep as the first, which lies 0.35 and 0.55 of a map from the sheet.)
  674: [0.023, -0.711, -0.617],
  679: [-0.227, -0.258, -0.742],
  678: [0.352, -0.914, 0.648],
};
/** Of these it is our choice and not the law: to be said on the page. */
export const CHOSEN: ReadonlySet<number> = new Set([674, 679]);

/** Through points that only rise, without a corner and without going back (Fritsch and Carlson). */
function rising(points: readonly (readonly [number, number])[]): (at: number) => number {
  const n = points.length;
  const slope = Array.from({ length: n - 1 }, (_, k) => (points[k + 1][1] - points[k][1]) / (points[k + 1][0] - points[k][0]));
  const lean = points.map((_, k) => (k === 0 ? slope[0] : k === n - 1 ? slope[n - 2] : slope[k - 1] * slope[k] <= 0 ? 0 : (2 * slope[k - 1] * slope[k]) / (slope[k - 1] + slope[k])));
  return (at) => {
    if (at <= points[0][0]) return points[0][1];
    if (at >= points[n - 1][0]) return points[n - 1][1];
    let k = 0;
    while (at > points[k + 1][0]) k += 1;
    const wide = points[k + 1][0] - points[k][0];
    const t = (at - points[k][0]) / wide;
    const [a, b] = [points[k][1], points[k + 1][1]];
    return a * (1 + 2 * t) * (1 - t) ** 2 + b * t * t * (3 - 2 * t) + wide * (lean[k] * t * (1 - t) ** 2 - lean[k + 1] * t * t * (1 - t));
  };
}
const taken = rising(ONE.taken);
/** How much of everything is in it, 0 to 1. */
export const takenBy = (minute: number): number => taken(minute);

/** How much of the box lies within so far of any place in it, in steps of a 200th; on so large a scale matter lies even. */
const STEPS = 200;
let within: Float64Array | null = null;
function withinOf(): Float64Array {
  if (within !== null) return within;
  const side = 64;
  const sum = new Float64Array(Math.ceil(Math.sqrt(3) * STEPS) + 2);
  for (let z = 0; z < side; z += 1) for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1) {
    const at = Math.sqrt((x + 0.5) ** 2 + (y + 0.5) ** 2 + (z + 0.5) ** 2) / side;
    sum[Math.floor(at * STEPS) + 1] += 1 / side ** 3;
  }
  for (let i = 1; i < sum.length; i += 1) sum[i] += sum[i - 1];
  return (within = sum);
}
/** How far the dark reaches when so much is in it. */
export function reachOf(share: number): number {
  if (share <= 0) return 0;
  // (A small one is a ball, and no counting of squares.)
  const ball = Math.cbrt((share * ONE.box ** 3 * 3) / (4 * Math.PI));
  if (ball <= 0.6) return ball;
  const sum = withinOf();
  let i = 1;
  while (i < sum.length - 1 && sum[i] < share) i += 1;
  return Math.min(Math.sqrt(3), (i - 1 + (share - sum[i - 1]) / Math.max(1e-12, sum[i] - sum[i - 1])) / STEPS);
}
export const reachBy = (minute: number): number => reachOf(takenBy(minute));

/** Where the last light is: the place farthest from the centre. */
export const lastOf = ([x, y, z]: Spot): Spot => [x + ONE.box / 2, y + ONE.box / 2, z + ONE.box / 2];
/** The shortest way from a place to the centre, round the box if that is nearer; `off`: how far that is. */
export function wayTo(centre: Spot, place: Spot): { way: Spot; off: number } {
  const way = [0, 1, 2].map((c) => {
    const d = centre[c] - place[c];
    return d - ONE.box * Math.round(d / ONE.box);
  }) as unknown as Spot;
  return { way, off: Math.sqrt(way[0] ** 2 + way[1] ** 2 + way[2] ** 2) };
}
/** When the edge has what stands `off` from the centre (the minute). */
export function minuteAt(off: number): number {
  let [a, b] = [ONE.taken[0][0], ONE.taken[ONE.taken.length - 1][0]];
  for (let k = 0; k < 40; k += 1) {
    const mid = (a + b) / 2;
    if (reachBy(mid) < off) a = mid;
    else b = mid;
  }
  return b;
}
/** How far off a thing is now that stood `off` from the centre, while the dark reaches `reach`: drawn in near the edge, and never over it. (Under `reach`: it is in.) */
export function fallenTo(off: number, reach: number): number {
  const gap = off - reach;
  if (gap <= 0 || gap >= ONE.falls || reach <= 0) return off;
  const t = 1 - gap / ONE.falls;
  return off - gap * ONE.pull * t * t;
}
/** The one dark of a universe at a minute; null: there is none yet, or nobody has worked out where its centre is. */
export function oneDarkOf(n: number, minute: number): { centre: Spot; reach: number; inside: number } | null {
  const centre = CENTRES[n];
  const inside = takenBy(minute);
  return centre === undefined || inside <= 0 ? null : { centre, reach: reachOf(inside), inside };
}

/** How wide the band is where the dark reaches so far. */
export const bandAt = (reach: number): number => Math.max(0.01, Math.min(ONE.band * reach, ONE.leaves * (Math.sqrt(3) - reach)));
/** How far through the band a thing is: 0 at its outer side, 1 at the edge; under 0: not in it yet. */
export const throughAt = (off: number, reach: number): number => 1 - (off - reach) / bandAt(reach);
/** GOING IN IS A CHANGE OF STATE, NOT A LINE. Where in the band each step begins (`BAND_OUT` in `mass-holes.ts`, the order he chose): one last flare of gold where much is pressed together, from before the band; drawn long; red; its light gone; its form gone; what it was gone, one pale speck. */
export const BELTS = { gold: -0.2, full: 0, goldEnds: 0.13, goldGone: 0.24, long: 0.04, red: 0.2, light: 0.42, form: 0.6, was: 0.8 };
