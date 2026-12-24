import { STILL_FROM } from './cycle';
import { WIDTH, widthAt } from './cosmology';
import { CYCLICAL_SEED, FALL as FALL_IN, GW, H, LAST_SWALLOW, W, evenRailsOf, hash, patchesAt, type PatchRails, type Ripples } from './rails';

/**
 * THE DRAWING IN (docs/lanes/drawing-in-law/BRIEF.md, D1): when each galaxy is taken once the universe has stopped spreading. As
 * every distance shrinks everything falls sooner, and one dark edge spreads from the heaviest hole until nothing is left outside.
 * Two dates for a galaxy, and the earlier holds: its own hole's (the rails' `share` of the way, read on a clock that runs faster
 * as the universe narrows) and the edge's. A date is a share of the cycle, as everywhere on the rails. The edge is no circle: it
 * reaches out to each hole ahead of it (FEEDBACK.md, 2026-12-22), and a hole it has reached takes nothing more.
 *
 * The rails go by it from cycle `DRAWN.from` on (`patchRailsOf`, `makeCycle`). Pure: no clock, no random, nothing drawn (how it looks:
 * `rim-look.ts`). Everything here ends by `LAST_SWALLOW`, so POINT B, the crunch and the opening know nothing of it.
 *
 * NOTHING IS READ AS THIS FILE LOADS: it loads while the rails are still half made (they import each other), and
 * a size read then is `undefined`: every date came out empty in the first film. So the sizes are asked for when they are needed.
 */

/**
 * The switch, and the first cycle that goes by it (as `SCARS.from`): the first hour of 2026-12-24 at the default hour's count, so the web
 * people are in does not change under them. (At a shorter CYCLE the count is higher: there it is the law at once.) Off: every date is as before.
 */
export const DRAWN = { on: true, from: 456 };
/** Whether cycle `n` is drawn in by this law. */
export const drawnFrom = (n: number): boolean => DRAWN.on && n >= DRAWN.from;

/**
 * THE DARK FROM ONE SIDE (docs/lanes/great-horizon-film/BRIEF.md): a film on one branch, never on the site. The dark does not start inside the map: the
 * map is one patch of something far bigger, it slides one way (`greatWay`, `driftAt`), and over that side comes the edge of a thing wider than all of it.
 * `from`: when the edge is at the nearest side. `drift`: how far the map has slid by the last swallow, in map widths; `driftPower`: how it gathers speed (over 1:
 * none at the turn). `bow`: the edge is an arc of a circle this many map widths in radius. `tilt`: how far from straight across the way may lie, in degrees.
 * `reach`: how far ahead of itself the edge comes at a hole (stands for `REACH_OUT.share`). Off: every date and every picture is as before.
 */
export const GREAT = { on: true, from: 0.688, drift: 0.3, driftPower: 1.3, bow: 3.2, tilt: 20, reach: 0.5 };
export type Way = readonly [x: number, y: number];
/** The way a cycle's map slides, one long: the dark comes from the side it points to. */
export function greatWay({ u, n }: Pick<Ripples, 'u' | 'n'>): Way {
  const dice = hash(CYCLICAL_SEED, 61, u, n);
  const t = ((((dice >>> 1) / 0x7fffffff) * 2 - 1) * GREAT.tilt * Math.PI) / 180;
  return [(dice & 1 ? 1 : -1) * Math.cos(t), Math.sin(t)];
}
/** How far a place of the map (`z`: of its depth, which enters only the bow) is behind the edge as it sets out: 0 at the nearest side, 1 at the farthest corner of a map with a depth of `H`. */
export function depthOf(way: Way, x: number, y: number, z = 0): number {
  const [wx, wy] = way;
  const uMost = (W / 2) * Math.abs(wx) + (H / 2) * Math.abs(wy);
  const raw = (px: number, py: number, pz: number): number => {
    const [dx, dy] = [px - W / 2, py - H / 2];
    const v = dy * wx - dx * wy;
    return (uMost - (dx * wx + dy * wy)) / (2 * uMost) + (v * v + pz * pz) / (2 * GREAT.bow * W) / (2 * uMost);
  };
  return raw(x, y, z) / Math.max(raw(0, 0, H / 2), raw(W, 0, H / 2), raw(0, H, H / 2), raw(W, H, H / 2));
}
/** How much of the slide's time has passed at `f`: 0 to the turn, 1 from the last swallow on, on the falling clock. */
export function slidAt(f: number): number {
  if (f <= WIDTH.turn) return 0;
  if (f >= LAST_SWALLOW) return 1;
  const from = clockAt(WIDTH.turn);
  return (clockAt(f) - from) / (clockAt(LAST_SWALLOW) - from);
}
/** How far the map has slid at `f`, in the map's own units. */
export const driftAt = (f: number): number => GREAT.drift * W * slidAt(f) ** GREAT.driftPower;
/** The slide of everything the map draws at `f`, or null: there is none (before the turn, from POINT B on, in a cycle not drawn in). */
export function slideOf(cycle: Pick<Ripples, 'u' | 'n'>, f: number): Way | null {
  if (!GREAT.on || !(f > WIDTH.turn) || f >= STILL_FROM || !drawnFrom(cycle.n)) return null;
  const [wx, wy] = greatWay(cycle);
  const by = driftAt(f);
  return [wx * by, wy * by];
}

/** How strongly a fall hurries as the width shrinks: the clock runs at `widthAt ^ -power`. 0: an even clock. */
export const FALL = { power: 1.5 };
/** How far ahead of its plain round rim the edge reaches at another hole, as a share of the holes' spacing. 0: a circle. */
export const REACH_OUT = { share: 1 };
/** Where the clock starts: before anything falls (a hole's first take is after f 0.2). */
const CLOCK_FROM = 0.1;
const CLOCK_STEPS = 4000;
/** How far the edge has to go (`FAR` in the brief, 0.612): half the diagonal of the map with a depth of `H`, so no date moves when the map gets one. The flat map's own far corner (0.559) is reached a little sooner. */
export const farOf = (): number => Math.hypot(W / 2, H / 2, H / 2);

/** The clock and its inverse, each at even steps; made on the first question, and again only if `FALL.power` is changed. */
let on: Float64Array | null = null;
let back = new Float64Array(0);
let madeFor = NaN;
function clock(): Float64Array {
  if (on !== null && madeFor === FALL.power) return on;
  const step = (STILL_FROM - CLOCK_FROM) / CLOCK_STEPS;
  const sums = new Float64Array(CLOCK_STEPS + 1);
  for (let k = 0; k < CLOCK_STEPS; k += 1) sums[k + 1] = sums[k] + step * widthAt(CLOCK_FROM + (k + 0.5) * step) ** -FALL.power;
  const most = sums[CLOCK_STEPS];
  back = new Float64Array(CLOCK_STEPS + 1);
  for (let j = 0, k = 0; j <= CLOCK_STEPS; j += 1) {
    const v = (most * j) / CLOCK_STEPS;
    while (k < CLOCK_STEPS - 1 && sums[k + 1] < v) k += 1;
    back[j] = CLOCK_FROM + (k + Math.min(1, (v - sums[k]) / (sums[k + 1] - sums[k]))) * step;
  }
  on = sums;
  madeFor = FALL.power;
  return sums;
}

/** A table of even steps read at `u` (0 to 1 along it), straight between two steps. */
function readAt(table: Float64Array, u: number): number {
  const x = Math.min(1, Math.max(0, u)) * CLOCK_STEPS;
  const k = Math.min(CLOCK_STEPS - 1, Math.floor(x));
  return table[k] + (table[k + 1] - table[k]) * (x - k);
}

/** How much falling time has passed by `f` (0 at `CLOCK_FROM`, held from POINT B on). Always rising between. */
export const clockAt = (f: number): number => readAt(clock(), (f - CLOCK_FROM) / (STILL_FROM - CLOCK_FROM));
/** The share of the cycle at which the clock says `v`. */
export function clockBack(v: number): number {
  const most = clock()[CLOCK_STEPS];
  return readAt(back, v / most);
}

/** `share` of the way from `start` to the last swallow, on the falling clock: what stands for the rails' `start + (LAST_SWALLOW - start) * share`. */
export function byClock(start: number, share: number): number {
  const from = clockAt(start);
  return clockBack(from + (clockAt(LAST_SWALLOW) - from) * share);
}

/** How far a hole reaches: the holes' mean spacing. Anything this far or farther has no hole's date, only the edge's. */
export const reachOf = (holes: number): number => Math.sqrt((W * H) / Math.max(1, holes));

/** When the edge sets out. */
const edgeFrom = (): number => (GREAT.on ? GREAT.from : WIDTH.turn);
/** When the edge has come `d` along its way (`edgeWay`): it sets out at the turn, where the universe is widest. */
export const edgeDate = (d: number, side = GREAT.on): number => (side ? byClock(GREAT.from, Math.min(1, d / farOf())) : byClock(WIDTH.turn, Math.min(1, d / farOf())));
/** How far the edge's plain round rim is out at `f` (before it reaches out to any hole): 0 to the turn, `farOf()` from the last swallow on. */
export function edgeAt(f: number): number {
  if (f <= edgeFrom()) return 0;
  if (f >= LAST_SWALLOW) return farOf();
  const from = clockAt(edgeFrom());
  return (farOf() * (clockAt(f) - from)) / (clockAt(LAST_SWALLOW) - from);
}

/** The hole that weighs most when all is taken, by the galaxies' patches alone, so the same at every DETAIL; -1 with no holes. */
export function heaviestOf(cycle: Ripples): number {
  const rails = evenRailsOf(cycle);
  const weight = Float64Array.from(cycle.holes, (hole) => hole.mass0);
  if (weight.length > 0) for (let i = 0; i < rails.n; i += 1) weight[rails.owner[i]] += rails.unit;
  let best = -1;
  for (let h = 0; h < weight.length; h += 1) if (best < 0 || weight[h] > weight[best]) best = h;
  return best;
}

/** The shortest way round between two places. */
export function apart(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  const nx = dx - W * Math.round(dx / W);
  const ny = dy - H * Math.round(dy / H);
  return Math.sqrt(nx * nx + ny * ny);
}

/** What the edge is read by: where every hole ends, which is the heaviest (-1: no holes, so no edge), and the holes' spacing. */
/** `way`: THE DARK FROM ONE SIDE's (then `heaviest` says only that there are holes: none is spared). */
export type Coast = { x: Float32Array; y: Float32Array; heaviest: number; spacing: number; way?: Way };

/**
 * How far the edge has to come before it is at a place (its END place): the shortest way from the heaviest hole, less the reach
 * towards the nearest other hole. Never less than half the way, so nothing beside the heaviest hole goes the moment the turn comes.
 */
export function edgeWay(coast: Coast, x: number, y: number): number {
  const { heaviest, spacing } = coast;
  if (heaviest < 0) return Infinity;
  const { way } = coast;
  const d = way !== undefined ? farOf() * depthOf(way, x, y) : apart(x, y, coast.x[heaviest], coast.y[heaviest]);
  // (Asked for every grain of dust: `apart`, squared, and one root at the end.)
  let near = Infinity;
  for (let h = 0; h < coast.x.length; h += 1) {
    if (h === heaviest && way === undefined) continue;
    let dx = Math.abs(x - coast.x[h]);
    let dy = Math.abs(y - coast.y[h]);
    // (From one side, the map is a plain oblong: nothing is near round its edge.)
    if (way === undefined && dx > W / 2) dx = W - dx;
    if (way === undefined && dy > H / 2) dy = H - dy;
    const off = dx * dx + dy * dy;
    if (off < near) near = off;
  }
  const pull = (1 - Math.min(1, Math.sqrt(near) / spacing)) ** 2;
  if (way !== undefined) return d - Math.min(GREAT.reach * spacing * pull, 0.5 * d);
  return d - Math.min(REACH_OUT.share * spacing * pull, 0.5 * d);
}

/** When the edge is at a place. */
export const edgeDateAt = (coast: Coast, x: number, y: number): number => (coast.heaviest < 0 ? Infinity : edgeDate(edgeWay(coast, x, y), coast.way !== undefined));
/** Whether a place is inside the dark at `f`. */
export const insideAt = (coast: Coast, x: number, y: number, f: number): boolean => edgeDateAt(coast, x, y) <= f;

/** The way the edge runs at a place, one long: square to the way it is coming, read a ripple's cell apart. */
export function coastWay(coast: Coast, x: number, y: number): [number, number] {
  const cell = W / GW;
  const here = edgeWay(coast, x, y);
  const across = edgeWay(coast, x + cell, y) - here;
  const down = edgeWay(coast, x, y + cell) - here;
  const long = Math.hypot(across, down);
  return long > 0 ? [-down / long, across / long] : [1, 0];
}

/** How much of a thing the edge takes at `date` is still drawn at `f`: all of it until `lead` before, none from the date on. */
export const shownAt = (date: number, lead: number, f: number): number => Math.min(1, Math.max(0, (date - f) / lead));

export const BY_HOLE = 0;
export const BY_EDGE = 1;
/** Every galaxy's date (by patch, as `patchRailsOf` numbers them), which law gave it, and when each hole joins the heaviest (its own: Infinity). */
export type DrawnIn = { heaviest: number; coast: Coast; date: Float32Array; by: Uint8Array; joins: Float32Array };

/** The first of a thing's two dates, and which it is. `distance` from its hole `h`, at its end place (`x`, `y`), and its own `share` of the way from `start`. */
export function byEdgeOrHole({ coast, joins }: Pick<DrawnIn, 'coast' | 'joins'>, h: number, x: number, y: number, distance: number, start: number, share: number): [date: number, by: number] {
  const edge = edgeDateAt(coast, x, y);
  // Past a hole's reach it has no hold, and a hole that has joined takes no more.
  let own = distance < coast.spacing ? byClock(start, share) : Infinity;
  // (From one side the map does not go round after the turn: a hold across its edge is none. What had begun to fall before the turn, falls.)
  if (coast.way !== undefined && own > WIDTH.turn + FALL_IN && (Math.abs(x - coast.x[h]) > W / 2 || Math.abs(y - coast.y[h]) > H / 2)) own = Infinity;
  return own > edge || own > joins[h] ? [edge, BY_EDGE] : [own, BY_HOLE];
}

/** Kept by the cycle's ripples, for the `FALL.power` and `REACH_OUT.share` it was worked out with. */
const KEPT = new WeakMap<Float64Array, { power: number; share: number; great: string; drawn: DrawnIn }>();

/** (`one`: false, the law without THE DARK FROM ONE SIDE, whatever its switch says; not kept.) */
export function drawnIn(cycle: Ripples, one = true): DrawnIn {
  const from = GREAT.on && one;
  const kept = one ? KEPT.get(cycle.ripples) : undefined;
  const great = GREAT.on ? JSON.stringify(GREAT) : '';
  if (kept !== undefined && kept.great === great && kept.power === FALL.power && kept.share === REACH_OUT.share) return kept.drawn;
  const rails = evenRailsOf(cycle);
  const { holes } = cycle;
  const heaviest = from ? Math.min(0, holes.length - 1) : heaviestOf(cycle);
  // Where everything would end with nothing taken: the places the rails pick a galaxy's hole by.
  const end = patchesAt(cycle, { ...rails, swallow: new Float32Array(rails.n).fill(Infinity) }, STILL_FROM);
  const reach = reachOf(holes.length);
  const coast: Coast = { x: end.holeX, y: end.holeY, heaviest, spacing: reach, ...(from ? { way: greatWay(cycle) } : {}) };
  const joins = Float32Array.from(holes, (_, h) => (h === heaviest && !from ? Infinity : edgeDateAt(coast, end.holeX[h], end.holeY[h])));
  const out: DrawnIn = { heaviest, coast, date: new Float32Array(rails.n).fill(Infinity), by: new Uint8Array(rails.n), joins };
  if (one) KEPT.set(cycle.ripples, { power: FALL.power, share: REACH_OUT.share, great, drawn: out });
  if (heaviest < 0) return out;
  for (let i = 0; i < rails.n; i += 1) {
    const h = rails.owner[i];
    // The rails' own share of the way, read back from their date.
    const start = Math.max(0, holes[h].fall + FALL_IN);
    [out.date[i], out.by[i]] = byEdgeOrHole(out, h, end.x[i], end.y[i], apart(end.x[i], end.y[i], end.holeX[h], end.holeY[h]), start, (rails.swallow[i] - start) / (LAST_SWALLOW - start));
  }
  return out;
}

/**
 * The lives by which a cycle's meetings are found. With THE DARK FROM ONE SIDE those of the law without it, so that what is seen before the turn is the same
 * with it and without; a meeting begun after the turn that the dark now cuts short is left out at the end (`fitsIn`).
 */
export function meetingRails(cycle: Ripples, own: PatchRails): PatchRails {
  if (!GREAT.on || own.drawn === null) return own;
  const drawn = drawnIn(cycle, false);
  return { ...own, swallow: drawn.date, by: drawn.by, drawn };
}
export const fitsIn = (own: PatchRails, { i, j, start, end }: { i: number; j: number; start: number; end: number }): boolean =>
  !GREAT.on || own.drawn === null || start < WIDTH.turn || end <= Math.min(own.swallow[i], own.swallow[j]);

/** The drawing in's moments: the first other hole joins the heaviest, half of the galaxies are inside, 97 in 100 are. Infinity: never. */
export type Moments = { firstJoin: number; half: number; most: number };
export function momentsOf(cycle: Ripples): Moments {
  const { date, joins } = drawnIn(cycle);
  const sorted = date.slice().sort();
  const by = (share: number): number => sorted[Math.ceil(share * sorted.length) - 1];
  return { firstJoin: joins.reduce((least, at) => Math.min(least, at), Infinity), half: by(0.5), most: by(0.97) };
}
