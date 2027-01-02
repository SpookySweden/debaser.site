import { STILL_FROM } from './cycle';
import { WIDTH, widthAt } from './cosmology';
import { centreDate, falling, reachAt, takenAt } from './ending';
import { ONE_CENTRE } from './ending-switch';
import { CYCLICAL_SEED, FALL as FALL_IN, GW, H, LAST_SWALLOW, W, evenRailsOf, hash, patchesAt, type Ripples } from './rails';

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

/** When the edge has come `d` along its way (`edgeWay`): it sets out at the turn, where the universe is widest. */
export const edgeDate = (d: number): number => byClock(WIDTH.turn, Math.min(1, d / farOf()));
/** How far the edge's plain round rim is out at `f` (before it reaches out to any hole): 0 to the turn, `farOf()` from the last swallow on. */
export function edgeAt(f: number): number {
  if (f <= WIDTH.turn) return 0;
  if (f >= LAST_SWALLOW) return farOf();
  const from = clockAt(WIDTH.turn);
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

/** What the edge is read by: where every hole ends, which is the heaviest (-1: no holes, so no edge), and the holes' spacing. `side` (THE DRAWING OUT): the edge comes from there, and from no hole. */
export type Coast = { x: Float32Array; y: Float32Array; heaviest: number; spacing: number; side?: 1 | -1; /** THE ONE CENTRE (`ending.ts`): all falls to the heaviest hole, and its dark comes to meet it. */ centre?: true };

/**
 * How far the edge has to come before it is at a place (its END place): the shortest way from the heaviest hole, less the reach
 * towards the nearest other hole. Never less than half the way, so nothing beside the heaviest hole goes the moment the turn comes.
 */
export function edgeWay(coast: Coast, x: number, y: number): number {
  const { heaviest, spacing } = coast;
  if (heaviest < 0) return Infinity;
  const d = apart(x, y, coast.x[heaviest], coast.y[heaviest]);
  // (Asked for every grain of dust: `apart`, squared, and one root at the end.)
  let near = Infinity;
  for (let h = 0; h < coast.x.length; h += 1) {
    if (h === heaviest) continue;
    let dx = Math.abs(x - coast.x[h]);
    let dy = Math.abs(y - coast.y[h]);
    if (dx > W / 2) dx = W - dx;
    if (dy > H / 2) dy = H - dy;
    const off = dx * dx + dy * dy;
    if (off < near) near = off;
  }
  const pull = (1 - Math.min(1, Math.sqrt(near) / spacing)) ** 2;
  return d - Math.min(REACH_OUT.share * spacing * pull, 0.5 * d);
}

/** When the edge is at a place. */
export const edgeDateAt = (coast: Coast, x: number, y: number): number => (coast.centre === true ? centreMeets(coast, x, y) : coast.side !== undefined ? WIDTH.turn + massDate(massFar(coast.side, x)) : coast.heaviest < 0 ? Infinity : edgeDate(edgeWay(coast, x, y)));
/** THE ONE CENTRE: when its dark is at what stood at a place. (It does not reach out to the holes ahead of it: they fall to it like all else, and how the two edges meet is drawn, `ending-draw.ts`.) */
function centreMeets({ x: xs, y: ys, heaviest }: Coast, x: number, y: number): number {
  if (heaviest < 0) return Infinity;
  const [dx, dy] = [x - xs[heaviest], y - ys[heaviest]];
  return centreDate(dx - W * Math.round(dx / W), dy - H * Math.round(dy / H));
}
/** Whether a place is inside the dark at `f`. */
export const insideAt = (coast: Coast, x: number, y: number, f: number): boolean => edgeDateAt(coast, x, y) <= f;

/** The way the edge runs at a place, one long: square to the way it is coming, read a ripple's cell apart. */
export function coastWay(coast: Coast, x: number, y: number): [number, number] {
  if (coast.side !== undefined) return [1, 0];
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
export type DrawnIn = { heaviest: number; coast: Coast; date: Float32Array; by: Uint8Array; joins: Float32Array;
  /** THE DRAWING OUT: the law without it, for what falls right after the turn (`byEdgeOrHole`). */
  before?: DrawnIn;
};

/** THE ONE CENTRE: from how long before its joining till how long before it a hole has its last meal, in shares of the cycle (72 seconds and 7 of the hour). */
const LAST_MEAL = { from: 0.02, to: 0.002 };

/** The first of a thing's two dates, and which it is. `distance` from its hole `h`, at its end place (`x`, `y`), and its own `share` of the way from `start`. */
export function byEdgeOrHole({ coast, joins, before }: Pick<DrawnIn, 'coast' | 'joins' | 'before'>, h: number, x: number, y: number, distance: number, start: number, share: number): [date: number, by: number] {
  const edge = edgeDateAt(coast, x, y);
  // Past a hole's reach it has no hold, and a hole that has joined takes no more.
  let own = distance < coast.spacing ? byClock(start, share) : Infinity;
  // (THE DRAWING OUT: what a hole has now that the edge had before sets out for it at the turn, not in the moments before: until then every picture is as it was.)
  if (before !== undefined && own > WIDTH.turn && own < WIDTH.turn + FALL_IN && byEdgeOrHole(before, h, x, y, distance, start, share)[1] === BY_EDGE) own = WIDTH.turn + FALL_IN;
  if (coast.centre === true) {
    // (What was setting out as the turn came goes as it would have: until then every picture is as it was.)
    const was = edgeDate(edgeWay(coast, x, y));
    if (Math.min(own, was) < WIDTH.turn + FALL_IN) return was < own ? [was, BY_EDGE] : [own, BY_HOLE];
    // (And what would be the centre's own is taken by its dark as it gets there: it is the same hole.)
    // (So is what another hole does not hold closely: with space spreading out round the centre, it never falls that far.)
    if (h === coast.heaviest || distance > ONE_CENTRE.holds * coast.spacing) own = Infinity;
    // (But for its last meal: as the dark comes near, what is about it is pressed in on it, the nearest first.)
    const near = distance / (ONE_CENTRE.meal * coast.spacing);
    if (h !== coast.heaviest && own === Infinity && near < 1) {
      const last = joins[h] - LAST_MEAL.from + (LAST_MEAL.from - LAST_MEAL.to) * near;
      if (last > WIDTH.turn + FALL_IN && last < edge) own = last;
    }
  }
  return own > edge || own > joins[h] ? [edge, BY_EDGE] : [own, BY_HOLE];
}

/** Kept by the cycle's ripples, for the `FALL.power` and `REACH_OUT.share` it was worked out with. */
const KEPT = [0, 1, 2].map(() => new WeakMap<Float64Array, { power: number; share: number; drawn: DrawnIn }>());

/** `mass`: by THE DRAWING OUT's law, or as it is without it. */
export function drawnIn(cycle: Ripples, mass = massFrom(cycle.n)): DrawnIn {
  const centre = !mass && centreFrom(cycle.n);
  const keep = KEPT[mass ? 1 : centre ? 2 : 0];
  const kept = keep.get(cycle.ripples);
  if (kept !== undefined && kept.power === FALL.power && kept.share === REACH_OUT.share) return kept.drawn;
  const rails = evenRailsOf(cycle);
  const { holes } = cycle;
  // (THE DRAWING OUT: no hole is the edge's own; all of them go into it.)
  const heaviest = mass ? -1 : heaviestOf(cycle);
  // Where everything would end with nothing taken: the places the rails pick a galaxy's hole by.
  const end = patchesAt(cycle, { ...rails, swallow: new Float32Array(rails.n).fill(Infinity) }, STILL_FROM);
  const reach = reachOf(holes.length);
  const coast: Coast = { x: end.holeX, y: end.holeY, heaviest, spacing: reach, ...(mass ? { side: massSide(cycle) } : {}), ...(centre ? { centre } : {}) };
  const joins = Float32Array.from(holes, (_, h) => (h === heaviest ? Infinity : edgeDateAt(coast, end.holeX[h], end.holeY[h])));
  const out: DrawnIn = { heaviest, coast, date: new Float32Array(rails.n).fill(Infinity), by: new Uint8Array(rails.n), joins };
  if (mass) out.before = drawnIn(cycle, false);
  keep.set(cycle.ripples, { power: FALL.power, share: REACH_OUT.share, drawn: out });
  if (heaviest < 0 && !mass) return out;
  for (let i = 0; i < rails.n; i += 1) {
    const h = rails.owner[i];
    // The rails' own share of the way, read back from their date.
    const start = Math.max(0, holes[h].fall + FALL_IN);
    [out.date[i], out.by[i]] = byEdgeOrHole(out, h, end.x[i], end.y[i], apart(end.x[i], end.y[i], end.holeX[h], end.holeY[h]), start, (rails.swallow[i] - start) / (LAST_SWALLOW - start));
  }
  return out;
}

/** Whether cycle `n` ends by THE ONE CENTRE (`ending.ts`). */
export const centreFrom = (n: number): boolean => ONE_CENTRE.on && !MASS.on && drawnFrom(n);
/** Where everything of a cycle is falling to at `f`, and which hole that is; null while nothing is, and where the switch is off. */
export function centreAt(cycle: Ripples, f: number): { x: number; y: number; hole: number } | null {
  if (!falling(f) || !centreFrom(cycle.n) || cycle.holes.length === 0) return null;
  const { coast, heaviest } = drawnIn(cycle);
  return { x: coast.x[heaviest], y: coast.y[heaviest], hole: heaviest };
}

/**
 * THE ONE DARK, for whoever shows it, from inside the map or from outside all of it: one centre, one size at one minute. `hole`, `x`, `y`: the heaviest hole (`heaviestOf`) and where it is on the map; `reach`: how far
 * the dark is out from there, in map widths; `inside`: how much of everything is in it, 0 to 1 (what a whole of another shape goes by: its dark holds the same share at the same minute); `last`: the place it closes
 * round. Null: there is none (before the turn, from POINT B on, and where the switch is off).
 */
export type OneDark = { hole: number; x: number; y: number; reach: number; inside: number; last: { x: number; y: number } };
export function darkAt(cycle: Ripples, f: number): OneDark | null {
  const centre = centreAt(cycle, f);
  return centre === null ? null : { ...centre, reach: reachAt(f), inside: takenAt(f), last: { x: (centre.x + W / 2) % W, y: (centre.y + H / 2) % H } };
}

/** The drawing in's moments: the first other hole joins the heaviest, half of the galaxies are inside, 97 in 100 are. Infinity: never. */
export type Moments = { firstJoin: number; half: number; most: number };
export function momentsOf(cycle: Ripples): Moments {
  const { date, joins } = drawnIn(cycle);
  const sorted = date.slice().sort();
  const by = (share: number): number => sorted[Math.ceil(share * sorted.length) - 1];
  return { firstJoin: joins.reduce((least, at) => Math.min(least, at), Infinity), half: by(0.5), most: by(0.97) };
}

/**
 * THE DRAWING OUT (docs/lanes/drawing-out/BRIEF.md; the why: docs/cosmology.md, "The ending"): from the turn the whole map falls towards one
 * side, so it is drawn out long along the fall and together across it, and one straight edge of dark comes in from there. Lengths are widths of
 * the map as it stands at the turn, counted from where the fall goes to: `far`, how far off the map's middle is; `end`, the farthest there is
 * anything; `share`, how much of its own fall that has done by the last swallow; `first`, the edge's weight before anything is in it.
 * Off: every date and every picture is as before. (None of these numbers is ever said on the screen.)
 * OFF FOR GOOD since 2 January 2027: the mass lies on the map now, at its heaviest hole (`ONE_CENTRE`, ending.ts), and with this one on that one stays out (`centreFrom`). Kept, because parts of it are in use:
 * the steps at the edge (`BAND_OUT`, mass-holes.ts), `mapSpread` and `massPlace` (drawing-out.ts).
 */
export const MASS = { on: false, far: 5, end: 6.5, share: 0.74, first: 0.02 };
/** Whether cycle `n` is drawn out by this law. */
export const massFrom = (n: number): boolean => MASS.on && drawnFrom(n);
/** Whether the map of cycle `n` stands drawn out at `f`: from the turn to POINT B. */
export const massAt = (n: number, f: number): boolean => f > WIDTH.turn && f < STILL_FROM && massFrom(n);
/** Which side the dark comes from: 1, the map's left; -1, its right. */
export const massSide = ({ u, n }: { u: number; n: number }): 1 | -1 => ((hash(CYCLICAL_SEED, 61, u, n) >>> 16) % 2 === 0 ? -1 : 1);
/** How far off a place `x` along the map is at the turn (from the near side: never the short way round). */
export const massFar = (side: 1 | -1, x: number): number => MASS.far - 0.5 + (side === 1 ? x : W - x);

const FALL_STEPS = 4000;
const SHELL_STEPS = 1600;
type MassLaw = { of: number; falls: Float64Array; time: number; kappa: number; shells: Float64Array; to: number };
let massLaw: MassLaw | null = null;
/** The law's tables, made on the first question, the same for every cycle. */
function massTables(): MassLaw {
  // (Asked for thousands of times a picture: told by a sum of its numbers, no words made.)
  const of = MASS.far * 1e6 + MASS.end * 1e4 + MASS.share * 100 + MASS.first;
  if (massLaw !== null && massLaw.of === of) return massLaw;
  const falls = new Float64Array(FALL_STEPS + 1);
  for (let k = 0; k <= FALL_STEPS; k += 1) {
    const want = (Math.PI * k) / FALL_STEPS;
    let [lo, hi] = [0, Math.PI];
    for (let n = 0; n < 40; n += 1) {
      const mid = (lo + hi) / 2;
      if (mid + Math.sin(mid) < want) lo = mid;
      else hi = mid;
    }
    falls[k] = (1 + Math.cos((lo + hi) / 2)) / 2;
  }
  falls[FALL_STEPS] = 0;
  const all = LAST_SWALLOW - WIDTH.turn;
  // (A little past the last swallow, so that the date of the farthest place is inside the table.)
  const law: MassLaw = { of, falls, time: all / MASS.share, kappa: 0, shells: new Float64Array(SHELL_STEPS + 1), to: all * 1.02 };
  massLaw = law;
  law.kappa = fallen(MASS.end, all) / massIn(MASS.end);
  const over = (X: number, t: number): boolean => fallen(X, t) > law.kappa * massIn(X) + 1e-9;
  // (The edge only ever goes outward: each search begins where the last one ended.)
  let X = 0;
  for (let k = 1; k <= SHELL_STEPS; k += 1) {
    const t = (law.to * k) / SHELL_STEPS;
    let from = X;
    while (X < MASS.end + 0.01 && !over(X, t)) [from, X] = [X, X + 0.002];
    let [lo, hi] = [from, X];
    for (let n = 0; n < 24 && hi > lo; n += 1) {
      const mid = (lo + hi) / 2;
      if (over(mid, t)) hi = mid;
      else lo = mid;
    }
    X = hi;
    law.shells[k] = X;
  }
  return law;
}
/** Where a place `X` off at the turn is `t` after it (a share of the cycle): it falls by `X` alone, so what lies side by side stays so, and the edge is straight. */
export function fallen(X: number, t: number): number {
  if (t <= 0) return X;
  const { falls, time } = massTables();
  const v = (t / (time * (X / MASS.end) ** 1.5)) * FALL_STEPS;
  if (!(v < FALL_STEPS)) return 0;
  const k = Math.floor(v);
  return X * (falls[k] + (falls[k + 1] - falls[k]) * (v - k));
}
/**
 * A place `t` after the turn, by its way ALONG the fall (`X`, at the turn) and nothing else: where along it stands (`along`), and what is left of its
 * way ACROSS (`across`: a share of it). However many ways across a map has (a sheet one, a room two), each is drawn in by that same share.
 */
export function drawnOut(X: number, t: number): { along: number; across: number } {
  const along = fallen(X, t);
  return { along, across: X > 0 ? along / X : 0 };
}
/** How heavy the dark is once everything out to `X` is in it, against the whole. */
export const massIn = (X: number): number => MASS.first + (1 - MASS.first) * (Math.min(X, MASS.end) / MASS.end) ** 3;
/** How far out at the turn stood what the edge reaches `t` after it. */
export function shellAt(t: number): number {
  const { shells, to } = massTables();
  const v = Math.min(1, Math.max(0, t / to)) * SHELL_STEPS;
  const k = Math.min(SHELL_STEPS - 1, Math.floor(v));
  return shells[k] + (shells[k + 1] - shells[k]) * (v - k);
}
/** Where the edge stands `t` after the turn. */
export const massEdge = (t: number): number => (t <= 0 ? 0 : massTables().kappa * massIn(shellAt(t)));
/** When the edge is at what stood `X` off at the turn: a share of the cycle after it (Infinity: never). */
export function massDate(X: number): number {
  const { shells, to } = massTables();
  if (!(X <= shells[SHELL_STEPS])) return Infinity;
  let [lo, hi] = [0, SHELL_STEPS];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (shells[mid] >= X) hi = mid;
    else lo = mid + 1;
  }
  if (lo === 0) return 0;
  const [a, b] = [shells[lo - 1], shells[lo]];
  return ((lo - 1 + (b > a ? (X - a) / (b - a) : 1)) / SHELL_STEPS) * to;
}
