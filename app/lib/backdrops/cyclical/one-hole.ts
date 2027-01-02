import { mix, pixel } from '../engine';
import { bendRoom } from './one-hole-bend';
import { bendOf, LIGHT, otherOf, WAYS_OF_LIGHT } from './one-hole-light';
import { ROUND, roundBoth, seenAt, turnOf, type Pair } from './one-hole-pair';

/**
 * ONE BLACK HOLE, EVERYWHERE (docs/lanes/one-hole/BRIEF.md): what a black hole looks like, by one law, at every size. `ONE_HOLE.on` is its one switch.
 *
 * WHAT ONE SEES IS MATTER OR LIGHT THAT IS REALLY THERE. A hole is a black disc and nothing else; what shows it is what falls into it and what stands
 * behind it. Three laws, and everything here is one of them:
 *
 *  - THE PATH. A galaxy falls along one path: from its place on the web, round the hole, into the ring's plane, round and slowly inward, whitening, gone.
 *    Every star of it runs along that same path at its own time: those on the near side ahead, those on the far side behind, the more so the nearer they
 *    come. So it is itself, then drawn long, then a stream, then the ring, with no change from one picture to another in between. The ring is made of
 *    nothing but these. In it a dot goes round by its own distance (a third nearer: about twice as quick). Where a hole eats much, some are not lost at
 *    the inner edge but thrown out along its axis, in lumps: the beams.
 *  - THE BEND. Light goes round a hole by one law (`one-hole-light.ts`), and all that is seen near one goes by it: the ring's far half stands up over the disc, its near half passes before it; all of the ring is seen a second time
 *    close round the disc, by light that went the long way round: the thin rim (`RIM`); and a galaxy far off splits into two arcs, or is a ring when it stands right behind.
 *  - THE MEETING. Two holes circle nearer and quicker, their rings pull at each other, the discs reach for each other and are one (`meet`).
 *
 * Lengths are in discs (a hole's half width) but where it says cells; times in seconds. Pure: no clock, no random (`luck` is seeded), and no built-in
 * sine, power or exponential: only sums, products and roots, which are the same on every machine.
 */
export { ONE_HOLE } from './one-hole-switch';

/**
 * `ring`: how far out a galaxy joins the ring, and how unevenly; `inner`: where it ends (`innerAt`: a small one's farther out); `turn`: the seconds a dot at `ring` takes to go round; `life`: how
 * long a dot goes round (a share of the cycle), the shortest and as much as is added by its luck; `lag`: how far ahead of the galaxy its nearest star is
 * on the path (a share of the fall); `away`: how bright the side that goes from us is, against the other.
 */
export const RING = { ring: 2.75, uneven: 0.6, inner: 1.2, turn: 8, life: 0.012, longer: 0.09, lag: 0.3, thick: 0.05, away: 0.45 };
/**
 * THE PIECES: a galaxy goes in in stretches of its own arms, and that is what one sees go round. `share` of its stars go by their piece: they have its distance (each `off` of the ring's unevenness from it) and its lifetime, so the
 * piece stays a lump, goes round, and is drawn out into an arc, for its inner side is quicker. Each is a stretch of ONE arm (what the two arms bring at one distance comes in on opposite sides of the ring), `many` to an arm, the first the heaviest;
 * of a galaxy seen from afar (its first `SAME.each` stars) all are one piece. `lives`: how long the longest-lived goes round, against the longest of the rest, which are the ring's body and go each by itself. `apart`: how far off its piece's own time a star
 * comes in, against one of the body.
 * And galaxies are not alike: most are light, a few heavy (`light`, and up to `heavy` more, by the sixth power of its luck: the mean is 1).
 */
export const PIECES = { share: 0.7, many: 2, off: 0.2, lives: 0.75, apart: 0.4, light: 0.2, heavy: 5.6 };
/**
 * A SMALL RING has to be round and quiet before anything can be followed in it: the smaller, the more of it is body (`share` of its stars go by their piece at the smallest), and dimmer than the pieces (by `dim`); and each star is a short stroke along
 * its own way, a cell to either side of it in rings under `one[1]` cells of half width, two under `two[1]` (all of that light at the first number and under): what goes round is drawn out so, its inner side being quicker, and a step on then changes only the stroke's ends. All of it at `full` cells of half width and under, none at `none`.
 */
export const SMALL = { full: 3, none: 16, share: 0.4, dim: 0.4, one: [6, 12], two: [4, 7] };
/** How bright the first and the second cell to either side of a star are, in a ring round a hole `r` cells half wide. */
export const strokeOne = (r: number): number => soft((SMALL.one[1] - r) / (SMALL.one[1] - SMALL.one[0]));
export const strokeTwo = (r: number): number => soft((SMALL.two[1] - r) / (SMALL.two[1] - SMALL.two[0]));
/** So wide a turn at the most from one cell of a stroke to the next: round a hole that is all but gone a cell is more than the whole ring, and the turn is reckoned as a small one. */
const WIDEST = 0.5;
/** (Less light than this is no cell of a stroke.) */
export const LEAST_STROKE = 0.12;
export const smallness = (r: number): number => soft((SMALL.none - r) / (SMALL.none - SMALL.full));
/** How many of its stars go by their piece in a ring round a hole `r` cells half wide. */
export const shareAt = (r: number): number => PIECES.share + (SMALL.share - PIECES.share) * smallness(r);
/**
 * How many stars a ring has room for, counting those already gone: `cells` for its half width squared, seen from above, `all` at most, the first where dozens of rings are on the picture, the second near by (`near`, 0 to 1); by `strokes` fewer where each is a stroke, and `always` so many, or the small ones would have gaps.
 */
export const FULL = { cells: [12, 24], all: [3000, 4400], strokes: 0.45, always: 100 };
export function roomIn(r: number, plane: { ax: number; ay: number; bx: number; by: number }, near = 1): number {
  const across = r * roomAt(r);
  return FULL.always + Math.min(FULL.all[0] + (FULL.all[1] - FULL.all[0]) * near, (FULL.cells[0] + (FULL.cells[1] - FULL.cells[0]) * near) * across * across * Math.abs(plane.ax * plane.by - plane.ay * plane.bx)) * (1 - FULL.strokes * smallness(r));
}
/** How many stars a galaxy has, against the mean. */
export function weightOf(id: number): number {
  const l = luck(id, 78);
  const l3 = l * l * l;
  return PIECES.light + PIECES.heavy * l3 * l3;
}
/** The bend: the ring of light of what stands right behind and far off, in discs; how far behind, in discs, a thing has half of it (squared); and how far out, in such rings, it is `whole` and dies away to nothing (`reach`). */
export const BEND = { ring: 2.2, half: 2.2, whole: 1.5, reach: 2.6 };
/** The beams: how fast (discs a second), how far, how often a lump goes, how wide at the foot and more the farther. */
export const BEAM = { speed: 2, far: 8, every: 1.6, foot: 0.07, wider: 0.045, grains: 5 };

const c01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const soft = (v: number): number => {
  const u = c01(v);
  return u * u * (3 - 2 * u);
};
/** A thing's own luck, 0 to 1. */
export function luck(a: number, b = 0, c = 0): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483589);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  h = Math.imul(h, 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
/** The sine of `u` turns, by sums and products alone (to seven places). */
export function sinTurn(u: number): number {
  let v = u - Math.floor(u + 0.5);
  if (v > 0.25) v = 0.5 - v;
  else if (v < -0.25) v = -0.5 - v;
  const x = v * 6.283185307179586;
  const q = x * x;
  return x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 - q / 39916800)))));
}
export const cosTurn = (u: number): number => sinTurn(u + 0.25);

/** How much of a ring's rules is a small one's: all of it at three cells of half width, none at sixteen. */
const tiny = (r: number): number => soft((16 - r) / 13);
/**
 * A small hole's ring stands farther out for its size, and its bend reaches farther, or neither could be told from its disc: so many times, by its half
 * width in cells (3 cells: 1.8 times; 30: 1.08). And its dots are never dim: as bright at the least as `faintest`.
 */
export const roomAt = (r: number): number => 1 + (1.4 + tiny(r)) / Math.max(1, r);
export const innerAt = (r: number): number => RING.inner + 0.3 * tiny(r);
export const faintest = (r: number): number => 0.72 * (1 - soft((r - 6) / 40));

/* ---------------------------------------------------------------- the bend */

/** Where what stands `beta` discs off a hole's middle and `behind` discs behind it is seen: so far out on its own side, and on the other (minus). */
export function bent(beta: number, behind: number): [near: number, other: number] {
  if (!(behind > 0)) return [beta, 0];
  const e2 = BEND.ring * BEND.ring * (behind === Infinity ? 1 : behind / (behind + BEND.half));
  const root = Math.sqrt(beta * beta + 4 * e2);
  return [(beta + root) / 2, (beta - root) / 2];
}

/* ---------------------------------------------------------------- a hole's own plane */

/** A ring's plane: two directions square to each other on it, each with its way toward us (`z`). Things run from `a` to `b`. */
export type Plane = { ax: number; ay: number; az: number; bx: number; by: number; bz: number };
/** The sheet everything lies on, as seen: run the way `p` runs. */
export const sheetOf = (p: Plane): Plane => ({ ax: 1, ay: 0, az: 0, bx: 0, by: p.by < 0 ? -1 : 1, bz: 0 });
/** Hole `id`'s own: how it leans, how flat we see it, and which way round it runs. */
export function planeOf(id: number): Plane {
  const lean = (luck(id, 7001) - 0.5) * 0.42;
  const flat = 0.24 + 0.2 * luck(id, 7002);
  const [c, s] = [cosTurn(lean), sinTurn(lean)];
  const way = luck(id, 7003) < 0.5 ? -1 : 1;
  // (The half that is lower on the picture is the near one.)
  return { ax: c, ay: s, az: 0, bx: -s * flat * way, by: c * flat * way, bz: Math.sqrt(1 - flat * flat) * way };
}
export function between(p: Plane, q: Plane, u: number): Plane {
  const m = (a: number, b: number): number => a + (b - a) * u;
  return { ax: m(p.ax, q.ax), ay: m(p.ay, q.ay), az: m(p.az, q.az), bx: m(p.bx, q.bx), by: m(p.by, q.by), bz: m(p.bz, q.bz) };
}

/* ---------------------------------------------------------------- the dots of a hole */

/** What is to be drawn of one hole, before it is laid: places in cells, how far toward us in discs, ink, how strongly (0 to 1). */
/** The picture, when it does not go round: a dot off it is not kept. (Width 0: every dot is.) */
export const CLIP = { w: 0, h: 0 };
export const DOTS = { n: 0, x: new Float64Array(8192), y: new Float64Array(8192), z: new Float32Array(8192), light: new Float32Array(8192), ink: new Uint32Array(8192), who: new Int32Array(8192) };
export function putDot(x: number, y: number, z: number, ink: number, light: number, who = 0): void {
  if (!(light > 0.03) || (CLIP.w > 0 && (x < 0 || y < 0 || x >= CLIP.w || y >= CLIP.h))) return;
  if (DOTS.n === DOTS.x.length) {
    const more = <T extends Float64Array | Float32Array | Uint32Array | Int32Array>(a: T): T => {
      const b = new (a.constructor as new (n: number) => T)(a.length * 2);
      b.set(a);
      return b;
    };
    Object.assign(DOTS, { x: more(DOTS.x), y: more(DOTS.y), z: more(DOTS.z), light: more(DOTS.light), ink: more(DOTS.ink), who: more(DOTS.who) });
  }
  const n = DOTS.n;
  DOTS.x[n] = x;
  DOTS.y[n] = y;
  DOTS.z[n] = z;
  DOTS.light[n] = light;
  DOTS.ink[n] = ink;
  DOTS.who[n] = who;
  DOTS.n = n + 1;
}

/** A pull on every dot of a hole, in cells: another hole near by, or the edge of the great dark. Gives back how much light is left. */
export type Pull = (at: { x: number; y: number }) => number;
/** One hole on the picture: middle and half width in cells, its ring's plane; `pull`, if something pulls at its ring; `still`: that moves none of its dots, it only puts out light; `shown`: how much of its ring shows (0 to 1); `hx`, `hy`: how far off its middle (cells) the hole stands that the galaxy was falling to, if that has become one with it; `feast`: how much falls into it these minutes for its weight (0 to 1): what makes its ring hot, and wide; `off`: its ring is off the picture, only its beams may reach it; `pair`: another hole so near that what goes round this one goes by both (`one-hole-pair.ts`). */
export type Hole = { x: number; y: number; r: number; plane: Plane; pull?: Pull | null; still?: boolean; shown?: number; /** THE EMBERS: the great dark's tide on it, 0 to 1. */ tide?: number; hx?: number; hy?: number; feast?: number; off?: boolean; pair?: Pair | null };
/**
 * A galaxy going in: which; when it is taken, and how long it falls before (seconds); where it stood as its fall began (cells from the hole's middle); how
 * big it was then (cells) and how flat and leaning; its stars' inks (heart, disc, arms); how many are drawn, and how many of those stay in the ring (`stay`; the rest are gone in its first round). `beam`: the share of them thrown out again. `comes`: how many of its stars have taken over from the web's drawing of it (0 to 1). `own`: it comes along the ring's own plane out of nothing (a galaxy's gas), and not off the map's sheet. `mx`, `my`: how far off that place it was seen then, for it stands at a depth of its own (cells): as it comes in, that goes.
 */
export type Meal = { id: number; at: number; fall: number; dx: number; dy: number; size: number; flat: number; inks: readonly [number, number, number] | (() => readonly [number, number, number]); stars: number; stay?: number; beam: number; own?: boolean; comes?: number; mx?: number; my?: number };

const STEPS = 32;
const ANGLE = new Float64Array(STEPS + 1);
/** How far through its way in a thing is, `u` of the way through its fall in time: slow to leave its place, quick, and gently into the ring. */
const inward = (u: number): number => soft(u * (0.45 + 0.55 * u));
/** Turns a second at a distance of `rho` discs. */
export const turning = (rho: number): number => (RING.ring * Math.sqrt(RING.ring)) / (RING.turn * rho * Math.sqrt(rho));

/** How far round a thing is that fell from `D` discs, at each step of its fall, into `ANGLE`: turns, for a fall of one second. */
function rounds(D: number): number {
  ANGLE[0] = 0;
  for (let k = 1; k <= STEPS; k += 1) {
    const v = (k - 0.5) / STEPS;
    const rho = Math.max(1.2, D + (RING.ring - D) * inward(v));
    ANGLE[k] = ANGLE[k - 1] + (turning(rho) * soft(v * 1.6)) / STEPS;
  }
  return ANGLE[STEPS];
}
/** All of it, by the root of how far off it began (`WAYS.per` steps each). */
export const WAYS = { per: 24, made: false, at: new Float64Array(24 * 24 + 2) };
export function wayRound(D: number): number {
  if (!WAYS.made) {
    for (let k = 0; k < WAYS.at.length; k += 1) WAYS.at[k] = rounds((k / WAYS.per) * (k / WAYS.per));
    WAYS.made = true;
  }
  const v = Math.min(WAYS.at.length - 2, Math.sqrt(D) * WAYS.per);
  const k = Math.floor(v);
  return WAYS.at[k] + (WAYS.at[k + 1] - WAYS.at[k]) * (v - k);
}

/** How long, at the least, every star of a galaxy has been in the ring (seconds), `u` of its fall after that began; and what it threw out is gone too. */
export const sinceAll = (u: number, fall: number, beam: number): number => (u - 1 - 1.2 * RING.lag) * fall - (beam > 0 ? BEAM.every * 1.2 + BEAM.far / (0.9 * BEAM.speed) : 0);
/** Whether its star `q` is gone by then; whether any of the first `all` is left. */
function isOver(id: number, q: number, least: number, stay: number, cycle: number, share: number): boolean {
  const l = luck(id, q, 14) < share ? livesOf(id, q) : luck(id, q, 6);
  return least > ((stay - q - luck(id, q, 8)) * 8 + 0.5 > 0 ? (RING.life + RING.longer * l * l) * cycle : 1.1 * RING.turn);
}
export function anyLeft(id: number, least: number, stay: number, all: number, cycle: number, share: number): boolean {
  for (let q = 0; q < all; q += 1) if (!isOver(id, q, least, stay, cycle, share)) return true;
  return false;
}

/** What is the same of a star at every moment (its lucks, its place in its galaxy), worked out once: for the first few stars of each of the map's galaxies. */
export const SAME = { ids: 18432, each: 8, of: 12 };
let same: Float32Array = new Float32Array(0);
let known = new Uint8Array(0);
const ONE = new Float32Array(12);
/** Which piece of its galaxy a star goes by; -1: none, it is of the ring's body. */
const pieceOf = (id: number, q: number, l1: number): number => (luck(id, q, 14) >= PIECES.share ? -1 : q < SAME.each ? 0 : Math.floor(l1 * l1 * PIECES.many) * 2 + (luck(id, q, 2) < 0.5 ? 0 : 1));
/** A star's luck in how long it goes round: its piece's, or its own. */
function livesOf(id: number, q: number, piece = pieceOf(id, q, luck(id, q, 1))): number {
  return piece < 0 ? luck(id, q, 6) : Math.sqrt(PIECES.lives) * luck(id, 100003 + piece, 6);
}
function starInto(into: Float64Array | Float32Array, at: number, id: number, q: number): number {
  const l1 = luck(id, q, 1);
  let [l2, l3] = [luck(id, q, 2), luck(id, q, 3)];
  const piece = pieceOf(id, q, l1);
  if (piece >= 0) {
    // (By its arm, and near the middle of it. Which of its galaxy's inks it has goes by `l3`: that stays on its side.)
    if (q < SAME.each) l2 *= 0.5;
    l2 = l2 < 0.5 ? 0.25 + (l2 - 0.25) * PIECES.apart : 0.75 + (l2 - 0.75) * PIECES.apart;
    l3 = 0.55 + (l3 - 0.55) * PIECES.apart;
  }
  // Two arms and a heart, thicker toward the middle.
  const out = l1 < 0.22 ? l1 * 0.9 : (l1 - 0.22) / 0.78;
  const round = l1 < 0.22 ? l2 : (l2 < 0.5 ? 0 : 0.5) + 0.42 * out + 0.13 * (l3 - 0.5) + id * 0.37;
  into[at] = l1;
  into[at + 1] = l2;
  into[at + 2] = l3;
  into[at + 3] = out * cosTurn(round);
  into[at + 4] = out * sinTurn(round);
  const off = luck(id, q, 4) + luck(id, q, 5) - 1;
  into[at + 5] = RING.uneven * (piece < 0 ? off : (luck(id, 100003 + piece, 4) + luck(id, 100003 + piece, 5) - 1) * (1 - PIECES.off) + PIECES.off * off);
  into[at + 6] = livesOf(id, q, piece);
  into[at + 7] = luck(id, q, 8);
  // (What it is in a ring where it doesn't go by its piece; and which rings those are.)
  into[at + 8] = luck(id, q, 14);
  into[at + 9] = RING.uneven * off;
  into[at + 10] = luck(id, q, 6);
  return at;
}
function sameOf(id: number): Float32Array {
  if (same.length === 0) [same, known] = [new Float32Array(SAME.ids * SAME.each * SAME.of), new Uint8Array(SAME.ids)];
  if (known[id] === 0) {
    known[id] = 1;
    for (let q = 0; q < SAME.each; q += 1) starInto(same, (id * SAME.each + q) * SAME.of, id, q);
  }
  return same;
}
/** Where they are to be kept from now on (all of it, empty); or that galaxy `id`'s are there. */
export function sameInto(where: Float32Array | null, id = 0): void {
  if (where !== null) [same, known] = [where, new Uint8Array(SAME.ids)];
  else sameOf(id);
}

const SPOT = { x: 0, y: 0 };
const OTHER = { x: 0, y: 0, r: 1 };
/** How hot the inner edge gets (over 1: nearly white well before it), and how far the ring reaches out from there, by how much falls in: a hungry one is dull red and a little narrower, one that has just taken much nearly white and wide. */
export const glowOf = (feast: number): number => 0.22 + 0.86 * feast;
export const widthOf = (feast: number): number => 0.85 + 0.3 * feast;
/** And how bright all of it is: the ring of one that eats nothing is nearly dark. What has only just come in has its own light yet. */
export const LIT = { least: 0.1, full: 0.6 };
/**
 * THE EMBERS: matter squeezed and stirred by a tide is heated, and glows though nothing new falls in. `tide`: how hard the great dark of THE DRAWING OUT pulls a ring apart against how hard it does at its own edge: by the cube of how far off it is, as every tide goes
 * (`mass-holes.ts`). `light`: how much of the light a well fed ring has such a one gets at the edge. That is our choice, by the last holes of the film that was chosen (50:12 of universe 456: nine rings together 89 there and 91 so; `Temp/ending/embers-match.cjs`). It brings light and no heat: a hungry ring glows deep red.
 */
export const EMBER = { light: 0.7 };
export const litOf = (feast: number, tide = 0): number => {
  const fed = LIT.least + (1 - LIT.least) * Math.min(1, feast / LIT.full);
  return tide > 0 ? fed + (1 - fed) * Math.min(1, EMBER.light * tide) : fed;
};
/** THE HEAT: what a thing glows like the hotter it is, from deep red to nearly white, in even steps. */
const HEATS: readonly (readonly [number, number, number, number])[] = [[0, 118, 24, 26], [0.25, 196, 52, 28], [0.5, 244, 128, 36], [0.75, 255, 200, 84], [1, 255, 246, 218]];
const HEAT = Uint32Array.from({ length: 65 }, (_, n) => {
  const v = n / 64;
  let k = 0;
  while (k < HEATS.length - 2 && v > HEATS[k + 1][0]) k += 1;
  const [a, b] = [HEATS[k], HEATS[k + 1]];
  return mix(pixel(a[1], a[2], a[3]), pixel(b[1], b[2], b[3]), (v - a[0]) / (b[0] - a[0]));
});
/** The run of heat every ring is drawn by now, and the one it has by itself: a way of seeing has another (`ring-inks.ts`). */
export const HEATED: { readonly natural: Uint32Array; now: Uint32Array } = { natural: HEAT, now: HEAT };
/** A thing's own colour, giving way to the glow of its heat (0 to 1) as it is `pressed`: near a hole that is hungry it gives way too, but to a dull red. */
export function heated(ink: number, heat: number, pressed = heat): number {
  const step = Math.round(64 * c01(heat));
  const gives = soft(pressed * 3.2);
  if (gives >= 1) return HEATED.now[step];
  if (!LATER.on) return mix(ink, HEATED.now[step], gives);
  LATER.code.push(ink);
  LATER.heat.push(step);
  LATER.share.push(gives);
  return LATER.from + LATER.code.length - 1;
}
/**
 * Inks left open, for the helper that works a ring out beside the picture (`mass-rings-hand.ts`): a galaxy's own colour now is known to the picture alone, so that what is laid never has a colour that is old. With it `on` a galaxy's inks are
 * no inks but which they are (galaxy x 4, and which of its three), and `heated` keeps what it would have mixed: that ink, the step of the heat, how far it gives way to it. Either is under `done`, where every true ink is.
 */
export const LATER = { on: false, from: 0x01000000, done: 0xff000000, code: [] as number[], heat: [] as number[], share: [] as number[] };
export type Later = { readonly code: Uint32Array; readonly heat: Uint8Array; readonly share: Float64Array };
export const heatedLater = (ink: number, { heat, share }: Later, n: number): number => mix(ink, HEATED.now[heat[n]], share[n]);
/**
 * The stars of one galaxy at `now` (seconds), laid into `DOTS`: `cycle`, the seconds a cycle has (a dot's life is a share of it). `each`: draw only every
 * star whose luck is under this (a small hole shows fewer).
 */
export function starsOf(hole: Hole, meal: Meal, now: number, cycle: number): void {
  const { r, plane } = hole;
  const inner = innerAt(r);
  const u = (now - meal.at) / meal.fall + 1;
  if (u < 0 || !(r > 0)) return;
  if (u - 1 - RING.lag > ((RING.life + RING.longer) * cycle + (BEAM.every * 1.2 + BEAM.far / BEAM.speed)) / meal.fall) return;
  if (SHORT.on && u - 1.3 * RING.lag >= 1 && settled(hole, meal, now, cycle, u)) return;
  const sheet = meal.own === true ? plane : sheetOf(plane);
  const D = Math.max(0.3, Math.sqrt(meal.dx * meal.dx + meal.dy * meal.dy) / r);
  const [c0, s0] = [meal.dx / r / D, (meal.dy / r / D) * (meal.own === true ? 1 : sheet.by)];
  const falling = u - 1.3 * RING.lag < 1;
  const stretch = soft(u * 1.1);
  const shown = hole.shown ?? 1;
  const stay = meal.stay ?? meal.stars;
  const [room, away] = [roomAt(r), Math.max(RING.away, faintest(r))];
  const feast = hole.feast ?? 0.7;
  const broad = widthOf(feast);
  const lit = litOf(feast, hole.tide);
  // (Once those that don't stay are gone, only the others are asked.)
  const brief = 1.1 * RING.turn;
  const all = (u - 1 - 1.2 * RING.lag) * meal.fall > brief ? Math.min(meal.stars, Math.ceil(stay + 0.1)) : meal.stars;
  // (Those long gone, and what they threw out, are not worked out at all: most of what a hole has ever taken.)
  const least = sinceAll(u, meal.fall, meal.beam);
  const rim = rimAt(r);
  const [share, small, one, two] = [shareAt(r), smallness(r), strokeOne(r), strokeTwo(r)];
  if (least > 0 && !anyLeft(meal.id, least, stay, all, cycle, share)) return;
  // How far round it is at each step of the fall: it takes up the ring's own pace as it comes near.
  // (Once all of it is in the ring only the sum of it counts, and that is read from a table.)
  const came = wayRound(D) * meal.fall;
  if (falling) {
    rounds(D);
    const scale = ANGLE[STEPS] > 0 ? came / ANGLE[STEPS] : 0;
    for (let k = 1; k <= STEPS; k += 1) ANGLE[k] *= scale;
  }
  const [hx, hy] = [(hole.hx ?? 0) / r, (hole.hy ?? 0) / r];
  const pair = hole.pair ?? null;
  const t0 = pair === null ? 0 : turnOf(c0, s0);
  const [mx, my] = [meal.mx ?? 0, meal.my ?? 0];
  const lean = luck(meal.id, 77);
  const table = meal.id < SAME.ids && all <= SAME.each ? sameOf(meal.id) : null;
  const [lc, ls] = [cosTurn(lean), sinTurn(lean)];
  for (let q = 0; q < all; q += 1) {
    if (meal.comes !== undefined && meal.comes < 1 && luck(meal.id, q, 10) >= meal.comes) continue;
    if (least > 0 && isOver(meal.id, q, least, stay, cycle, share)) continue;
    const at = table === null ? starInto(ONE, 0, meal.id, q) : (meal.id * SAME.each + q) * SAME.of;
    const from = table ?? ONE;
    const [l1, l2, l3] = [from[at], from[at + 1], from[at + 2]];
    if (shown < 1 && luck(meal.id, q, 9) >= shown) continue;
    const [gx, gy0] = [from[at + 3], from[at + 4] * meal.flat];
    const [ox, oy] = [(gx * lc - gy0 * ls) * meal.size, (gx * ls + gy0 * lc) * meal.size];
    // Ahead of its galaxy or behind it, by which side of it it is on.
    const ahead = -(ox * meal.dx + oy * meal.dy) / (Math.max(1e-6, meal.size) * D * r);
    const own = u + stretch * RING.lag * (0.8 * ahead + 0.4 * (l2 + l3 - 1));
    const body = from[at + 8] >= share;
    const rho0 = RING.ring + from[body ? at + 9 : at + 5];
    let strokes = 0;
    let rho: number;
    let turns: number;
    let hot = 0;
    let light = 1;
    let on = 1;
    if (own < 1) {
      const v = Math.max(0, own);
      rho = D + (inner + (rho0 - inner) * broad - D) * inward(v);
      const k = Math.min(STEPS - 1, Math.floor(v * STEPS));
      turns = ANGLE[k] + (ANGLE[k + 1] - ANGLE[k]) * (v * STEPS - k);
      on = soft(v * 1.25);
      if (meal.own === true) light = soft(v * 2.5);
    } else {
      const age = (own - 1) * meal.fall;
      const l = from[body ? at + 10 : at + 6];
      // (Each its own share of being one that stays: few whole dots, never many faint ones.)
      const kept = c01((stay - q - from[at + 7]) * 8 + 0.5);
      const life = kept > 0 ? (RING.life + RING.longer * l * l) * cycle : brief * (0.5 + 0.5 * l);
      const [p0, p1] = [Math.sqrt(rho0), Math.sqrt(inner)];
      const pace = (p0 - p1) / life;
      if (age >= life) {
        // The inner edge: gone; or, of a big meal, thrown out.
        if (kept > 0 && luck(meal.id, q, 7) < meal.beam) thrown(hole, meal, q, now - (age - life), now);
        continue;
      }
      if (hole.off === true && (own - 1) * meal.fall > 1.5) continue;
      const p = p0 - pace * age;
      rho = p * p;
      // (Its pace goes by its distance to the power of minus three halves; along this way in that sums up to this.)
      turns = came + ((turning(1) / (2 * pace)) * (1 / rho - 1 / rho0));
      // How near the inner edge, from the farthest a ring goes: there things are pressed and rubbed most.
      hot = c01((RING.ring + RING.uneven - rho) / (RING.ring + RING.uneven - inner)) * soft(age / (0.4 * RING.turn));
      rho = inner + (rho - inner) * broad;
      light = soft((life - age) / (0.1 * life));
      if (kept > 0 && kept < 1 && age > brief * 0.5) light *= kept;
      if (body) light *= 1 - SMALL.dim * small;
      strokes = soft(age / (0.4 * RING.turn));
      light *= 1 + (lit - 1) * strokes;
    }
    // (Itself first, then the rest of its stroke, a cell apart.)
    const apart = Math.min(WIDEST, 1 / (rho * r * room));
    const [own1, thin] = [light, strokes * light];
    const [c1, s1] = [cosTurn(turns), sinTurn(turns)];
    const many = thin * two > LEAST_STROKE ? 4 : thin * one > LEAST_STROKE ? 2 : 0;
    for (let e = 0; e <= many; e += 1) {
      // (The rest of a stroke by a small turn of the first: its sine and cosine from the angle itself.)
      const v = e === 0 ? 0 : (e & 1) === 1 ? -((e + 1) >> 1) * apart : ((e + 1) >> 1) * apart;
      const [cv, sv] = [1 - v * v * (0.5 - (v * v) / 24), v * (1 - (v * v) / 6)];
      light = e === 0 ? own1 : thin * (e > 2 ? two : one);
      const [c, s] = [c1 * cv - s1 * sv, s1 * cv + c1 * sv];
      let [a, b] = [rho * (c0 * c - s0 * s), rho * (s0 * c + c0 * s)];
      let at: { x: number; y: number; r: number } = hole;
      if (pair !== null && on > 0) {
        // (By the pull of both: where it goes round the other one, it is seen as that one bends it.)
        roundBoth(rho, a / rho, b / rho, turns + t0, pair.dx / (r * room), (pair.dy / (r * room)) * sheet.by, pair.faces, pair.r / r, pair.pulls * on * on, pair.settles);
        light *= ROUND.light;
        let as = 1;
        if (ROUND.other) {
          OTHER.x = hole.x + pair.dx;
          OTHER.y = hole.y + pair.dy;
          OTHER.r = pair.r;
          at = OTHER;
          as = (r * room) / (pair.r * roomAt(pair.r));
        }
        [a, b] = [ROUND.a * as, ROUND.b * as];
      }
      const f = on >= 1 ? plane : on <= 0 ? sheet : between(sheet, plane, on);
      // (Not quite flat: a little above the plane or under it.)
      const lift = RING.thick * (l3 - 0.5) * rho * on;
      const keep = 1 - soft(own * 1.15);
      let x = a * f.ax + b * f.bx + ((ox + mx) * keep) / r - lift * f.bx * 0.4 + hx * (1 - on);
      let y = a * f.ay + b * f.by + ((oy + my) * keep) / r + lift + hy * (1 - on);
      const z = a * f.az + b * f.bz;
      const beta = Math.max(1e-4, Math.sqrt(x * x + y * y));
      const R = Math.sqrt(beta * beta + z * z);
      const t = 0.5 - (0.5 * z) / R;
      const [ex, ey] = [x / beta, y / beta];
      const far = ((beta + Math.sqrt(beta * beta + 4 * on * bendOf(t, R))) / 2) * (1 + ((at === hole ? room : roomAt(at.r)) - 1) * on);
      x = ex * far;
      y = ey * far;
      // The side that comes toward us is brighter.
      const toward = pair === null ? -(-s * (c0 * f.az + s0 * f.bz) + c * (c0 * f.bz - s0 * f.az)) : (b * f.az - a * f.bz) / Math.max(1e-6, Math.sqrt(a * a + b * b));
      light *= Math.min(1, meal.stars - q);
      if (rim > 0 && e === 0 && on >= 1) rimDot(at, hole.pull, ex, ey, t, R, light * rim, toward, away, hot, feast, meal, l1, l3);
      // (Coming toward us, a touch hotter to see as well as brighter.)
      const glows = hot > 0 ? hot * glowOf(feast) * (1.08 - 0.2 * toward) : 0;
      light *= 1 + on * on * on * ((0.5 - 0.5 * toward) * (0.5 - 0.5 * toward) * (1 - away) * 1.2 + away - 1);
      SPOT.x = at.x + x * at.r;
      SPOT.y = at.y + y * at.r;
      if (hole.pull != null) light *= hole.pull(SPOT);
      const inks = typeof meal.inks === 'function' ? meal.inks() : meal.inks;
      const ink = l1 < 0.22 ? inks[0] : l3 < 0.55 ? inks[1] : inks[2];
      putDot(SPOT.x, SPOT.y, z, glows > 0 ? heated(ink, glows, hot) : ink, Math.min(1, light), meal.id);
    }
  }
}

/**
 * GAS: what a hole takes where no galaxy falls to it: one small cloud after another, `every` so many seconds; a dot goes round for a share of `life` seconds; how long a cloud falls, and from how far off (discs).
 */
export const GAS = { every: 1.5, life: 600, falls: 6, from: 6.5 };
/**
 * The ring of a hole that eats gas alone, at `clock` seconds, into `DOTS`. `since`: when it came to be there (seconds of the same clock; none: it was always there): all the gas round it begins to fall then, and the nearest comes first, from as far
 * off as it falls in that time (the time goes by the way to the power of three halves; here the way by the time to five eighths: near enough to two thirds, and made of roots alone).
 */
export function gasInto(hole: Hole, id: number, clock: number, inks: readonly [number, number, number], since = -Infinity): void {
  const { r, plane } = hole;
  const last = Math.floor((clock + GAS.falls) / GAS.every);
  // (As many dots as a ring of its size has room for, and clouds as unlike each other as galaxies are.)
  const mean = (0.7 * roomIn(r, plane)) / (((RING.life + RING.longer) * GAS.life) / GAS.every);
  for (let k = last; k > last - 90; k -= 1) {
    const at = k * GAS.every;
    const fall = Math.min(GAS.falls, at - since);
    if (!(fall > 0)) break;
    const own = id * 100003 + k;
    const stay = mean * weightOf(own);
    const turn = luck(own, 1);
    const root = Math.sqrt(fall / GAS.falls);
    const far = GAS.from * r * (0.8 + 0.4 * luck(own, 2)) * root * Math.sqrt(Math.sqrt(root));
    // (It comes along the ring's own plane: here nothing lies on a sheet.)
    starsOf(hole, { id: own, at, fall, dx: far * cosTurn(turn), dy: far * sinTurn(turn), size: r * 0.35, flat: 0.6, inks, stars: Math.max(8, Math.ceil(stay) + 4), stay, beam: 0, own: true }, clock, GAS.life);
  }
}

/**
 * THE RIM: everything in a ring is seen a second time close round the disc, on the other side, by light that went the long way round (`otherOf`): a thin bright line all the way round the shadow, widest under its foot, where the far half shows. It is
 * the ring's own light: a hungry hole has a dull one, one that eats nothing none. Round a small hole there is no room for it: none under `from` cells of half width, all of it at `full`. `light`: how bright against the ring itself; `least`: never nearer to the disc than so many cells.
 */
export const RIM = { from: 4, full: 8, light: 0.9, least: 0.7 };
export const rimAt = (r: number): number => RIM.light * soft((r - RIM.from) / (RIM.full - RIM.from));
function rimDot({ x, y, r }: { x: number; y: number; r: number }, pull: Hole['pull'], ex: number, ey: number, t: number, R: number, light: number, toward: number, away: number, hot: number, feast: number, meal: Meal, l1: number, l3: number): void {
  // (Never on the disc, which is laid over it: where it is thinner than a cell it is a cell.)
  const far = Math.max(r * otherOf(t, R), r + RIM.least);
  // (That light set off the other way: what comes toward us goes from it.)
  const from = -toward;
  const glows = hot > 0 ? hot * glowOf(feast) * (1.08 - 0.2 * from) : 0;
  const inks = typeof meal.inks === 'function' ? meal.inks() : meal.inks;
  const ink = l1 < 0.22 ? inks[0] : l3 < 0.55 ? inks[1] : inks[2];
  // (At the edge of a great dark it goes as the ring does: no bright line is left lying in there.)
  SPOT.x = x - ex * far;
  SPOT.y = y - ey * far;
  if (pull != null) light *= pull(SPOT);
  if (pull != null && !(light > 0.03)) return;
  putDot(SPOT.x, SPOT.y, -1, glows > 0 ? heated(ink, glows, hot) : ink, Math.min(1, light * (away + (0.5 - 0.5 * from) * (0.5 - 0.5 * from) * (1 - away) * 1.2)), meal.id);
}

/** (Off: every star by the long way, for the check.) */
export const SHORT = { on: true };
/**
 * As `starsOf`, the same dots to the last bit, for a galaxy all of whose stars are in the ring already: nearly all of what is drawn, so nothing is worked out
 * here that no longer counts, and its own colour (`inks`) is asked for only where the heat has left something of it.
 */
function settled(hole: Hole, meal: Meal, now: number, cycle: number, u: number): boolean {
  const { r, plane } = hole;
  const inner = innerAt(r);
  const stay = meal.stay ?? meal.stars;
  const all = (u - 1 - 1.2 * RING.lag) * meal.fall > 1.1 * RING.turn ? Math.min(meal.stars, Math.ceil(stay + 0.1)) : meal.stars;
  if (hole.pair != null || (hole.shown ?? 1) < 1 || (meal.comes ?? 1) < 1 || meal.own === true || meal.id >= SAME.ids || all > SAME.each) return false;
  const least = sinceAll(u, meal.fall, meal.beam);
  if (least > (RING.life + RING.longer) * cycle) return true;
  const D = Math.max(0.3, Math.sqrt(meal.dx * meal.dx + meal.dy * meal.dy) / r);
  const c0 = meal.dx / r / D;
  const s0 = (meal.dy / r / D) * (plane.by < 0 ? -1 : 1);
  const room = roomAt(r);
  const away = Math.max(RING.away, faintest(r));
  const feast = hole.feast ?? 0.7;
  const broad = widthOf(feast);
  const lit = litOf(feast, hole.tide);
  const { ax, ay, az, bx, by, bz } = plane;
  const { id, fall, dx, dy, flat, stars, beam } = meal;
  const from = sameOf(id);
  const brief = 1.1 * RING.turn;
  const lean = luck(id, 77);
  const [lc, ls] = [cosTurn(lean), sinTurn(lean)];
  const size = meal.size;
  const over = Math.max(1e-6, size) * D * r;
  const p1 = Math.sqrt(inner);
  const outer = RING.ring + RING.uneven;
  const rim = rimAt(r);
  const [share, small, one, two] = [shareAt(r), smallness(r), strokeOne(r), strokeTwo(r)];
  let came = -1;
  for (let q = 0; q < all; q += 1) {
    const at = (id * SAME.each + q) * SAME.of;
    const body = from[at + 8] >= share;
    const l = from[body ? at + 10 : at + 6];
    const part = (stay - q - from[at + 7]) * 8 + 0.5;
    if (least > (part > 0 ? (RING.life + RING.longer * l * l) * cycle : brief)) continue;
    const l3 = from[at + 2];
    const gx = from[at + 3];
    const gy = from[at + 4] * flat;
    const ox = (gx * lc - gy * ls) * size;
    const oy = (gx * ls + gy * lc) * size;
    const own = u + RING.lag * (0.8 * (-(ox * dx + oy * dy) / over) + 0.4 * (from[at + 1] + l3 - 1));
    const age = (own - 1) * fall;
    const kept = c01(part);
    const life = kept > 0 ? (RING.life + RING.longer * l * l) * cycle : brief * (0.5 + 0.5 * l);
    if (age >= life) {
      if (kept > 0 && luck(id, q, 7) < beam) thrown(hole, meal, q, now - (age - life), now);
      continue;
    }
    if (hole.off === true && age > 1.5) continue;
    if (came < 0) came = wayRound(D) * fall;
    const rho0 = RING.ring + from[body ? at + 9 : at + 5];
    const p0 = Math.sqrt(rho0);
    const pace = (p0 - p1) / life;
    const p = p0 - pace * age;
    const near = p * p;
    const turns = came + (turning(1) / (2 * pace)) * (1 / near - 1 / rho0);
    const hot = c01((outer - near) / (outer - inner)) * soft(age / (0.4 * RING.turn));
    const rho = inner + (near - inner) * broad;
    let light = soft((life - age) / (0.1 * life));
    if (kept > 0 && kept < 1 && age > brief * 0.5) light *= kept;
    if (body) light *= 1 - SMALL.dim * small;
    const strokes = soft(age / (0.4 * RING.turn));
    light *= 1 + (lit - 1) * strokes;
    const apart = Math.min(WIDEST, 1 / (rho * r * room));
    const [own1, thin] = [light, strokes * light];
    const [c1, s1] = [cosTurn(turns), sinTurn(turns)];
    const many = thin * two > LEAST_STROKE ? 4 : thin * one > LEAST_STROKE ? 2 : 0;
    for (let e = 0; e <= many; e += 1) {
      // (The rest of a stroke by a small turn of the first: its sine and cosine from the angle itself.)
      const v = e === 0 ? 0 : (e & 1) === 1 ? -((e + 1) >> 1) * apart : ((e + 1) >> 1) * apart;
      const [cv, sv] = [1 - v * v * (0.5 - (v * v) / 24), v * (1 - (v * v) / 6)];
      light = e === 0 ? own1 : thin * (e > 2 ? two : one);
      const c = c1 * cv - s1 * sv;
      const s = s1 * cv + c1 * sv;
      const a = rho * (c0 * c - s0 * s);
      const b = rho * (s0 * c + c0 * s);
      const lift = RING.thick * (l3 - 0.5) * rho;
      let x = a * ax + b * bx - lift * bx * 0.4;
      let y = a * ay + b * by + lift;
      const z = a * az + b * bz;
      const beta = Math.max(1e-4, Math.sqrt(x * x + y * y));
      const R = Math.sqrt(beta * beta + z * z);
      const t = 0.5 - (0.5 * z) / R;
      const [ex, ey] = [x / beta, y / beta];
      const far = ((beta + Math.sqrt(beta * beta + 4 * bendOf(t, R))) / 2) * (1 + (room - 1));
      x = ex * far;
      y = ey * far;
      const toward = -(-s * (c0 * az + s0 * bz) + c * (c0 * bz - s0 * az));
      light *= Math.min(1, stars - q);
      if (rim > 0 && e === 0) rimDot(hole, hole.pull, ex, ey, t, R, light * rim, toward, away, hot, feast, meal, from[at], l3);
      const glows = hot > 0 ? hot * glowOf(feast) * (1.08 - 0.2 * toward) : 0;
      light *= 1 + ((0.5 - 0.5 * toward) * (0.5 - 0.5 * toward) * (1 - away) * 1.2 + away - 1);
      SPOT.x = hole.x + x * r;
      SPOT.y = hole.y + y * r;
      if (hole.pull != null) light *= hole.pull(SPOT);
      const off = !(light > 0.03) || (CLIP.w > 0 && (SPOT.x < 0 || SPOT.y < 0 || SPOT.x >= CLIP.w || SPOT.y >= CLIP.h));
      if (off) continue;
      let ink = 0;
      if (hot * 3.2 < 1) {
        const inks = typeof meal.inks === 'function' ? meal.inks() : meal.inks;
        ink = from[at] < 0.22 ? inks[0] : l3 < 0.55 ? inks[1] : inks[2];
      }
      putDot(SPOT.x, SPOT.y, z, glows > 0 ? heated(ink, glows, hot) : ink, Math.min(1, light), id);
    }
  }
  return true;
}

/** A star of a big meal, thrown out along the hole's axis with the next lump after it reached the inner edge at `from`. */
export function thrown(hole: Hole, meal: Meal, q: number, from: number, now: number): void {
  const { r, plane: p } = hole;
  const lump = Math.ceil(from / BEAM.every);
  const age = now - (lump + 0.22 * luck(meal.id, q, 11)) * BEAM.every;
  if (age <= 0) return;
  const along = 0.7 + BEAM.speed * age * (0.9 + 0.2 * luck(meal.id, q, 12));
  const u = along / BEAM.far;
  if (u >= 1) return;
  // The axis: square to both of the plane's ways.
  const [nx, ny, nz] = [p.ay * p.bz - p.az * p.by, p.az * p.bx - p.ax * p.bz, p.ax * p.by - p.ay * p.bx];
  const side = luck(meal.id, q, 13) < 0.5 ? -1 : 1;
  // (It lights up as it comes clear of the ring: nearer in it is a fleck beside the disc.)
  const all = 1.5 * (1 - u) * (1 - u) * (nz * side > 0 ? 1 : 0.6) * soft((along - 1.2) / 1.6);
  if (!(all > 0.03)) return;
  // (Come so near, a star is torn into grains.)
  for (let e = 0; e < BEAM.grains; e += 1) {
    const at = along + 0.5 * (luck(meal.id, q, 20 + e) - 0.5) * (1 + along * 0.12);
    const wide = BEAM.foot + BEAM.wider * at + 0.12 / r;
    const [g, d] = [wide * (luck(meal.id, q, 30 + e) + luck(meal.id, q, 40 + e) - 1), wide * (luck(meal.id, q, 50 + e) + luck(meal.id, q, 60 + e) - 1)];
    const [bx, by] = [nx * side * at + p.ax * g + p.bx * d, ny * side * at + p.ay * g + p.by * d];
    // (Clear of the disc: that is quite black.)
    if (bx * bx + by * by < 1.2) continue;
    SPOT.x = hole.x + r * bx;
    SPOT.y = hole.y + r * by;
    const light = all * (hole.pull != null ? hole.pull(SPOT) : 1);
    putDot(SPOT.x, SPOT.y, nz * side * at, heated(1 - 0.75 * u < 0.3125 ? (typeof meal.inks === 'function' ? meal.inks() : meal.inks)[1] : 0, 1 - 0.75 * u), light, meal.id);
  }
}

const BLACK = pixel(0, 0, 0);
const luma = (p: number): number => 3 * (p & 255) + 6 * ((p >>> 8) & 255) + ((p >>> 16) & 255);
/** A table of cells, by a number made of where they are: which round it was last written in, the cell, the dot. Large enough for a ring's cells to seldom meet. */
const BEST = { bits: 13, round: 0, at: new Int32Array(1 << 13), cell: new Float64Array(1 << 13), dot: new Int32Array(1 << 13) };
/** Of the dots in `DOTS` only what is seen of them is left: the brightest in each cell, of those behind their hole and of those before it. (More of them than the table has room for: they stay as they are, and are laid one by one.) `fine`: in each half cell across and up, and where it truly is: of a ring that is to be drawn a little wider yet. */
export function onlySeen(ground: number, fine = false): void {
  const { at, cell, dot, bits } = BEST;
  if (DOTS.n > at.length / 2) return;
  const { x, y, z, ink, light, who } = DOTS;
  const round = (BEST.round += 1);
  const last = at.length - 1;
  let n = 0;
  for (let k = 0; k < DOTS.n; k += 1) {
    const a = Math.floor(fine ? x[k] * 2 : x[k]);
    const b = Math.floor(fine ? y[k] * 2 : y[k]);
    const own = light[k] >= 1 ? ink[k] : mix(ground, ink[k], light[k]);
    const name = ((a + 8192) * 16384 + b + 8192) * 2 + (z[k] >= 0 ? 1 : 0);
    let h = Math.imul(name | 0, 0x9e3779b1) >>> (32 - bits);
    while (at[h] === round && cell[h] !== name) h = (h + 1) & last;
    let to = dot[h];
    if (at[h] !== round) {
      at[h] = round;
      cell[h] = name;
      dot[h] = to = n;
      n += 1;
    } else if (luma(own) <= luma(ink[to])) continue;
    // (Never past the one that is being read: there are no more of them than were read.)
    x[to] = fine ? x[k] : a + 0.5;
    y[to] = fine ? y[k] : b + 0.5;
    z[to] = z[k];
    light[to] = 1;
    ink[to] = own;
    who[to] = who[k];
  }
  DOTS.n = n;
}
/** Lays the dots kept in `DOTS` that are behind their hole (`front` false) or before it; the brighter of two in one cell is seen. `size`: cells across a dot; `mx`, `my`: moved by so many cells; `seen` gets every ink laid. */
export function layDots(pixels: Uint32Array, w: number, h: number, ground: number, front: boolean, size = 1, mx = 0, my = 0, seen?: Set<number>): void {
  if (size === 1 && seen === undefined) return layCells(pixels, w, h, ground, front, mx, my);
  for (let n = 0; n < DOTS.n; n += 1) {
    if (DOTS.z[n] >= 0 !== front) continue;
    const [x0, y0] = [Math.floor(DOTS.x[n] + mx), Math.floor(DOTS.y[n] + my)];
    if (x0 <= -size || y0 <= -size || x0 >= w || y0 >= h) continue;
    const ink = DOTS.light[n] >= 1 ? DOTS.ink[n] : mix(ground, DOTS.ink[n], DOTS.light[n]);
    seen?.add(ink);
    for (let e = 0; e < size * size; e += 1) {
      const [x, y] = [x0 + (e % size), y0 + Math.floor(e / size)];
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const i = y * w + x;
      if (pixels[i] === 0 || pixels[i] === BLACK || luma(ink) > luma(pixels[i])) pixels[i] = ink;
    }
  }
}

/** The same for dots of one cell, which nearly all are, and there are tens of thousands a picture: no more is done for each than it needs. */
function layCells(pixels: Uint32Array, w: number, h: number, ground: number, front: boolean, mx: number, my: number): void {
  const { n: many, x: xs, y: ys, z: zs, ink: inks, light: lights } = DOTS;
  for (let n = 0; n < many; n += 1) {
    if (zs[n] >= 0 !== front) continue;
    const x = Math.floor(xs[n] + mx);
    const y = Math.floor(ys[n] + my);
    if (!(x >= 0 && x < w && y >= 0 && y < h)) continue;
    const i = y * w + x;
    const was = pixels[i];
    const light = lights[n];
    const ink = light >= 1 ? inks[n] : mix(ground, inks[n], light);
    if (was === 0 || was === BLACK || luma(ink) > luma(was)) pixels[i] = ink;
  }
}

/** Dots of one cell each whose cells are known already, as `layDots` lays them: those from `a` to `b` of the list that are there at `now` (`comes` to `leaves`). `luma`: how bright each is. */
export type Laid = { cell: Int32Array; ink: Uint32Array; luma: Int32Array; comes: Float32Array; leaves: Float32Array };
export function layList(pixels: Uint32Array, { cell, ink, luma: bright, comes, leaves }: Laid, a: number, b: number, now: number): void {
  for (let k = a; k < b; k += 1) {
    if (comes[k] > now || leaves[k] <= now) continue;
    const i = cell[k];
    const was = pixels[i];
    if (was === 0 || was === BLACK || bright[k] > luma(was)) pixels[i] = ink[k];
  }
}
export const brightOf = luma;

/** How near a place is to the dark of a list of discs that reach for each other: under 0 inside. `neck`: cells. */
export function darkAt(x: number, y: number, discs: readonly Disc[], neck: number): number {
  let all = Infinity;
  for (const d of discs) {
    const [dx, dy] = [x - d.x, y - d.y];
    const u = (dx * d.c + dy * d.s) / d.long;
    const v = (dy * d.c - dx * d.s) * d.long;
    const own = Math.sqrt(u * u + v * v) - d.r;
    if (all === Infinity) all = own;
    else if (!(neck > 0)) all = Math.min(all, own);
    else {
      const q = Math.max(0, neck - Math.abs(all - own)) / neck;
      all = Math.min(all, own) - (q * q * neck) / 4;
    }
  }
  return all;
}
/** A disc: middle and half width in cells; `long`: how far out of round (1: round), along (`c`, `s`). */
export type Disc = { x: number; y: number; r: number; long: number; c: number; s: number };
export const discAt = (x: number, y: number, r: number): Disc => ({ x, y, r, long: 1, c: 1, s: 0 });
/** The discs, quite black. */
export function layDiscs(pixels: Uint32Array, w: number, h: number, discs: readonly Disc[], neck = 0): void {
  if (discs.length === 0) return;
  if (discs.length === 1 && discs[0].long === 1) {
    const { x: mx, y: my, r } = discs[0];
    for (let y = Math.max(0, Math.floor(my - r)); y <= Math.min(h - 1, my + r); y += 1) {
      const dy = y + 0.5 - my;
      const left = r * r - dy * dy;
      if (left < 0) continue;
      const half = Math.sqrt(left);
      for (let x = Math.max(0, Math.ceil(mx - half - 0.5)); x <= Math.min(w - 1, mx + half - 0.5); x += 1) pixels[y * w + x] = BLACK;
    }
    return;
  }
  const reach = Math.max(...discs.map((d) => d.r * Math.max(d.long, 1 / d.long))) + neck / 4 + 1;
  const [x0, x1] = [Math.min(...discs.map((d) => d.x)) - reach, Math.max(...discs.map((d) => d.x)) + reach];
  const [y0, y1] = [Math.min(...discs.map((d) => d.y)) - reach, Math.max(...discs.map((d) => d.y)) + reach];
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(h - 1, y1); y += 1) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(w - 1, x1); x += 1) {
    if (darkAt(x + 0.5, y + 0.5, discs, neck) <= 0) pixels[y * w + x] = BLACK;
  }
}

/* ---------------------------------------------------------------- what stands behind */

/** What bends: a hole's middle and half width in cells (`r`: 0, nothing). */
export type Lens = { x: number; y: number; r: number };
/**
 * A dot `size` cells wide that stands far behind, at (`x`, `y`), as it is seen: moved out by every hole near it, drawn into a short arc on its own side, and
 * into another beyond each hole, as long and as bright as the bend makes them; laid cell by cell with `put`. Well off to the side it is one cell, where it is.
 */
export function behind(x: number, y: number, holes: readonly Lens[], size: number, put: (x: number, y: number, share: number) => void): void {
  let sx = 0;
  let sy = 0;
  let nearest = -1;
  let least = BENDS;
  for (let k = 0; k < holes.length; k += 1) {
    const { x: hx, y: hy, r } = holes[k];
    if (!(r > 0)) continue;
    const dx = x - hx;
    const dy = y - hy;
    if (dx * dx + dy * dy > BENDS * BENDS * r * r * 1.0001) continue;
    const beta = Math.max(1e-3, Math.sqrt(dx * dx + dy * dy) / r);
    if (beta >= BENDS) continue;
    const out = ((beta + Math.sqrt(beta * beta + 4 * BEND.ring * BEND.ring)) / 2 / beta - 1) * bends(beta);
    sx += dx * out;
    sy += dy * out;
    if (beta < least) {
      least = beta;
      nearest = k;
    }
  }
  if (nearest < 0) {
    put(x, y, 1);
    return;
  }
  arc(x + sx, y + sy, holes[nearest], least, size, 1, put);
  for (let k = 0; k < holes.length; k += 1) {
    const { x: hx, y: hy, r } = holes[k];
    if (!(r > 0)) continue;
    const dx = x - hx;
    const dy = y - hy;
    if (dx * dx + dy * dy > BENDS * BENDS * r * r * 1.0001) continue;
    const beta = Math.max(1e-3, Math.sqrt(dx * dx + dy * dy) / r);
    if (beta >= BENDS) continue;
    const root = Math.sqrt(beta * beta + 4 * BEND.ring * BEND.ring);
    const near = (beta + root) / 2;
    const other = (beta - root) / 2;
    // (Hidden by the disc: nearly all of them.)
    if (-other <= (holes.length === 1 ? 1 : 0.8)) continue;
    // How much light it brings, against the dot itself. (Laid by the root of it: a screen's half is a fifth of the light.)
    const e = BEND.ring / other;
    const bright = 1 / Math.max(0.02, Math.abs(1 - e * e * e * e));
    if (bright < 0.05) continue;
    // (Moved by the other holes as the first one is.)
    const own = (near / beta - 1) * bends(beta);
    arc(hx + (dx / beta) * other + sx - dx * own, hy + (dy / beta) * other + sy - dy * own, holes[k], beta, size, Math.min(1, Math.sqrt(bright)), put);
  }
}
/** How far out, in discs, a hole bends what is behind it, and how much of it is left so far out. */
export const BENDS = BEND.ring * BEND.reach;
/** (As `bendSky`, which bends what is already on the picture by the same law.) */
const bends = (beta: number): number => 1 - soft((beta - BEND.ring * BEND.whole) / (BEND.ring * (BEND.reach - BEND.whole)));
/** An arc round `hole` through (`x`, `y`), as long as what stands `beta` off is drawn out there. None of it on the disc. */
function arc(x: number, y: number, hole: Lens, beta: number, size: number, share: number, put: (x: number, y: number, share: number) => void): void {
  const [dx, dy] = [x - hole.x, y - hole.y];
  const far = Math.sqrt(dx * dx + dy * dy);
  if (far <= hole.r * 1.03) return;
  const long = Math.min(0.9 * far, (size * far) / (beta * hole.r));
  const steps = Math.max(1, Math.round(long));
  if (steps === 1) {
    put(x, y, share);
    return;
  }
  for (let k = 0; k < steps; k += 1) {
    const turn = (((k + 0.5) / steps - 0.5) * long) / (6.283185307179586 * far);
    const [c, s] = [cosTurn(turn), sinTurn(turn)];
    // (Brightest in its middle, and it thins out to its ends, cell by cell: never an even line.)
    const end = Math.abs((k + 0.5) / steps - 0.5) * 2;
    if (steps > 6 && luck(k, steps, Math.floor(hole.r * 4) + 83) < end * 0.7) continue;
    put(hole.x + dx * c - dy * s, hole.y + dy * c + dx * s, share * (1 - 0.65 * end * end));
  }
}

let sky = new Uint32Array(0);
/**
 * What is on the picture already (threads, dust, galaxies with a shape) bent round a hole at (`cx`, `cy`) whose ring of light is `ring` cells out: `bendSky`'s
 * law, but every cell by its own place, and NO LIGHT IS MADE. Drawn out over more cells, a cell's light lights fewer of them: dust stays as thin as it was,
 * and what stands right behind breaks up into arcs with gaps, never a whole circle (`WHOLE`: how much of the way round one thing may go). `thins`: the dust near it is mostly in it already:
 * it thins out towards the hole, in uneven wisps, where a map has it in a clump there.
 */
export const WHOLE = { sectors: 24, share: 0.42 };
export function bendCells(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, ring: number, thins = false): void {
  bendOne(w, h, cx, cy, ring, thins);
  bendAll(pixels, w, h);
}
/** One hole's bend: its middle's cell, its ring of light, and the box it is in, columns and rows from and to. */
type Bend = { mx: number; my: number; ring: number; thins: boolean; a0: number; a1: number; b0: number; b1: number };
/**
 * How far off each cell of the picture has its light from, of all holes together (`wayAt`: added up). They stand from one picture to the next: `was` says whose they are, `now` whose are asked for, and `bendAll` works out anew only those of a hole that is
 * another, by a cell or by its size. So at rest nearly nothing is worked out. (`now` is one for all; what stands, each universe on show has of its own: `sumsFor`.)
 */
export type Sums = { of: Int32Array; how: Uint8Array; w: number; h: number; was: Bend[]; pairs: Pairs | null; /** For how many pictures they have stood. */ still: number };
/** The same as a list, once the sums have stood for a picture: `n` cells that have their light from elsewhere, and from which each (-1: from nowhere; -2 and under: from cell -2 - that, if something with a shape stands there); `stands`: it is of these sums; `light`: what each gets, in the picture being drawn. */
type Pairs = { stands: boolean; n: number; to: Int32Array; from: Int32Array; light: Uint32Array };
export const sumsFor = (): Sums => ({ of: new Int32Array(0), how: new Uint8Array(0), w: 0, h: 0, was: [], pairs: null, still: 0 });
/** So many pictures they have to stand before that list is made: it costs as much as a few pictures without it, and where the holes go slowly (the ending) they stand for one picture and go on in the next. */
const LISTED = 4;
const SUMS = { now: [] as Bend[], any: sumsFor() };
/**
 * One more hole that bends: how far it moves each cell is added to what the others do (so light goes by several holes in one plane), and `bendAll` then looks
 * each cell up once, however many holes there are.
 */
export function bendOne(w: number, h: number, cx: number, cy: number, ring: number, thins: boolean): void {
  if (!(ring >= 1)) return;
  const [mx, my] = [Math.floor(cx), Math.floor(cy)];
  const far = Math.ceil(ring * BEND.reach) + 1;
  if (mx + far < 0 || mx - far >= w || my + far < 0 || my - far >= h) return;
  // (How far out its ring of light is goes in steps of a hundredth or so, but very near one.)
  let half = far;
  if (4 * (ring * BEND.reach) * (ring * BEND.reach) <= 3 * w * h) {
    let step = 1 / 64;
    while (step * 128 <= ring) step *= 2;
    ring = Math.max(1, Math.round(ring / step) * step);
    half = Math.ceil(ring * BEND.reach);
  }
  const [a0, a1] = [Math.max(0, mx - half), Math.min(w, mx + half + 1)];
  const [b0, b1] = [Math.max(0, my - half), Math.min(h, my + half + 1)];
  if (a0 >= a1 || b0 >= b1) return;
  SUMS.now.push({ mx, my, ring, thins, a0, a1, b0, b1 });
}
const sameBend = (a: Bend, b: Bend): boolean => a.mx === b.mx && a.my === b.my && a.ring === b.ring && a.thins === b.thins;
const meetBoxes = (a: Bend, b: Bend): boolean => a.a0 < b.a1 && b.a0 < a.a1 && a.b0 < b.b1 && b.b0 < a.b1;
/** (The very same, one after another, as they were asked for last.) */
const alike = (was: readonly Bend[], now: readonly Bend[]): boolean => was.length === now.length && was.every((one, n) => sameBend(one, now[n]));
/** The sums from what they were to what is asked for now; true: they are the same. */
function sumsNow(sums: Sums, w: number, h: number): boolean {
  const { now } = SUMS;
  const room = bendRoom(w, h, BACK, SIX);
  if (room === null) {
    if (sums.w !== w || sums.h !== h) Object.assign(sums, { of: new Int32Array(w * h), how: new Uint8Array(w * h), w, h, was: [] });
  } else if (room.owner !== sums || sums.of !== room.of) {
    // (Another had the room, or there was none of this size: all of it anew.)
    room.owner = sums;
    room.of.fill(0);
    room.how.fill(0);
    Object.assign(sums, { of: room.of, how: room.how, w, h, was: [] });
  }
  const { was } = sums;
  // (Each that is asked for again stands for itself: two may be the very same.)
  const stands: Bend[] = [];
  const goes = [...was];
  const comes: Bend[] = [];
  for (const one of now) {
    const at = goes.findIndex((other) => sameBend(one, other));
    if (at < 0) comes.push(one);
    else {
      goes.splice(at, 1);
      stands.push(one);
    }
  }
  // Where one goes its box is emptied, and whoever has cells in that is laid anew.
  for (let n = 0; n < goes.length; n += 1) for (let k = stands.length - 1; k >= 0; k -= 1) if (meetBoxes(goes[n], stands[k])) {
    goes.push(stands[k]);
    comes.push(stands[k]);
    stands.splice(k, 1);
  }
  for (const { a0, a1, b0, b1 } of goes) for (let y = b0; y < b1; y += 1) {
    sums.of.fill(0, y * w + a0, y * w + a1);
    sums.how.fill(0, y * w + a0, y * w + a1);
  }
  for (const one of comes) addWays(sums, w, h, one);
  sums.was = now;
  SUMS.now = [];
  return goes.length === 0 && comes.length === 0;
}
function addWays({ of, how }: Sums, w: number, h: number, { mx, my, ring, thins, a0, a1, b0, b1 }: Bend): void {
  wayOf(ring);
  const room = bendRoom(w, h, BACK, SIX);
  if (room !== null) {
    room.ways(WAY, b0 * w + a0, a0 - mx, a1 - mx, b0 - my, b1 - my, thins);
    return;
  }
  for (let y = b0; y < b1; y += 1) for (let x = a0, i = y * w + x; x < a1; x += 1, i += 1) {
    of[i] = (of[i] + wayAt(x - mx, y - my, thins)) | 0;
    how[i] |= HOW.is;
  }
}
/** Sums made ahead for one picture by a helper thread (`mass-rings-hand.ts`): `of` and `how` as `Sums` has them, and whose they are (`list`: eight numbers a bend, as they were asked for). */
export type BendMade = { readonly of: Int32Array; readonly how: Uint8Array; readonly list: Float64Array };
/** The switch of it; in how many pictures they were taken, and in how many the sums were worked out on the spot, for a hole had moved (the checks). */
export const BEND_AHEAD = { on: true, taken: 0, here: 0, /** How often the list of a map at rest was made. */ lists: 0 };
/** Of all that is asked for (`bendOne`): its sums, into lists of their own, or those of `spare`. `own`: what stood for the picture before. */
export function bendMade(w: number, h: number, own: Sums, spare: Pick<BendMade, 'of' | 'how'> | null): BendMade {
  const list = Float64Array.from(SUMS.now.flatMap(({ mx, my, ring, thins, a0, a1, b0, b1 }) => [mx, my, ring, thins ? 1 : 0, a0, a1, b0, b1]));
  sumsNow(own, w, h);
  const fits = spare !== null && spare.of.length === w * h && spare.how.length === w * h;
  const [of, how] = fits ? [spare.of, spare.how] : [new Int32Array(w * h), new Uint8Array(w * h)];
  of.set(own.of);
  how.set(own.how);
  return { of, how, list };
}
/**
 * Takes sums that were made ahead in place of working them out, when they are of the very bends that are asked for: so it is the same picture to the last bit. False: one hole at least stands on another cell or is of another size, and nothing is changed.
 */
function takeMade(sums: Sums, w: number, h: number, { of, how, list }: BendMade): boolean {
  const { now } = SUMS;
  if (!BEND_AHEAD.on || of.length !== w * h || list.length !== now.length * 8) return false;
  for (let n = 0; n < now.length; n += 1) {
    const [one, k] = [now[n], n * 8];
    if (one.mx !== list[k] || one.my !== list[k + 1] || one.ring !== list[k + 2] || (one.thins ? 1 : 0) !== list[k + 3]) return false;
  }
  const room = bendRoom(w, h, BACK, SIX);
  if (room !== null) {
    room.owner = sums;
    Object.assign(sums, { of: room.of, how: room.how, w, h });
  } else if (sums.w !== w || sums.h !== h) Object.assign(sums, { of: new Int32Array(w * h), how: new Uint8Array(w * h), w, h });
  sums.of.set(of);
  sums.how.set(how);
  sums.was = now;
  SUMS.now = [];
  BEND_AHEAD.taken += 1;
  return true;
}
/** (`shapes`: galaxies have a shape on this picture, and are drawn out whole: `hasShape`. `made`: its sums made ahead, if there are any.) */
export function bendAll(pixels: Uint32Array, w: number, h: number, own = SUMS.any, shapes = false, made: BendMade | null = null): void {
  if (SUMS.now.length === 0) return;
  // (At rest: all that is moved is read first, and written then. No copy of the whole picture, and no box gone through.)
  const rests = own.w === w && own.h === h && alike(own.was, SUMS.now);
  const stands = rests && own.pairs?.stands === true;
  own.still = rests ? own.still + 1 : 0;
  if (stands) SUMS.now = [];
  const taken = !rests && made !== null && takeMade(own, w, h, made);
  if (!rests && !taken) BEND_AHEAD.here += 1;
  const moved = !taken && !stands && !sumsNow(own, w, h) && !rests;
  if (taken || moved || (!stands && own.still < LISTED)) {
    if (own.pairs !== null) own.pairs.stands = false;
  } else {
    if (own.pairs === null || !own.pairs.stands) own.pairs = pairsOf(own);
    const { n, to, from, light } = own.pairs;
    for (let k = 0; k < n; k += 1) light[k] = from[k] >= 0 ? pixels[from[k]] : shapes && from[k] < -1 && hasShape(pixels, -2 - from[k], w) ? pixels[-2 - from[k]] : 0;
    for (let k = 0; k < n; k += 1) pixels[to[k]] = light[k];
    return;
  }
  const { of: sums, how: hows, was: boxes } = own;
  const room = bendRoom(w, h, BACK, SIX);
  if (room !== null) {
    room.sky.set(pixels.subarray(0, w * h));
    for (const { a0, a1, b0, b1 } of boxes) {
      room.look(a0, a1, b0, b1, shapes);
      for (let y = b0; y < b1; y += 1) pixels.set(room.out.subarray(y * w + a0, y * w + a1), y * w + a0);
    }
    return;
  }
  if (sky.length < w * h) sky = new Uint32Array(w * h);
  sky.set(pixels.subarray(0, w * h));
  // (Box by box: a cell that is in two is looked up twice, and is the same.)
  for (const { a0, a1, b0, b1 } of boxes) for (let y = b0; y < b1; y += 1) for (let x = a0, i = y * w + x; x < a1; x += 1, i += 1) {
    const v = sums[i];
    const how = hows[i];
    if (v === 0 && how === 0) continue;
    const across = (v << 18) >> 18;
    const up = (v - across) >> 14;
    const down = (up << 18) >> 18;
    const sx = x + across;
    const sy = y + down;
    const a = sy * w + sx;
    pixels[i] = how >= NONE || up !== down || sx < 0 || sx >= w || sy < 0 || sy >= h || (how === THIN && !(shapes && hasShape(sky, a, w))) ? 0 : sky[a];
  }
}
/** That list, in the room of the last one if there is enough. */
function pairsOf({ of: sums, how: hows, was: boxes, w, h, pairs }: Sums): Pairs {
  BEND_AHEAD.lists += 1;
  let many = 0;
  for (const { a0, a1, b0, b1 } of boxes) for (let y = b0; y < b1; y += 1) for (let i = y * w + a0, end = y * w + a1; i < end; i += 1) if (sums[i] !== 0 || hows[i] !== 0) many += 1;
  const room = pairs !== null && pairs.to.length >= many ? pairs : { stands: true, n: 0, to: new Int32Array(many), from: new Int32Array(many), light: new Uint32Array(many) };
  const { to, from } = room;
  let n = 0;
  for (const { a0, a1, b0, b1 } of boxes) for (let y = b0; y < b1; y += 1) for (let x = a0, i = y * w + x; x < a1; x += 1, i += 1) {
    const v = sums[i];
    const how = hows[i];
    if (v === 0 && how === 0) continue;
    const across = (v << 18) >> 18;
    const up = (v - across) >> 14;
    const down = (up << 18) >> 18;
    const sx = x + across;
    const sy = y + down;
    to[n] = i;
    const a = sy * w + sx;
    from[n] = how >= NONE || up !== down || sx < 0 || sx >= w || sy < 0 || sy >= h ? -1 : how === THIN ? -2 - a : a;
    n += 1;
  }
  room.n = n;
  room.stands = true;
  return room;
}
/** What else is known of a cell's light: `THIN`: a single point's light would be too little for it, drawn out over so many; `NONE`: it has none, by one hole at the least. */
const [THIN, NONE] = [1, 2];
/**
 * Whether what stands in cell `a` is a thing with a shape, a galaxy of some cells and no single point, grain or thread: three of the eight round it are lit too. Such a one is as bright bent as it was (light keeps its brightness on its way, it only covers
 * more), so it is drawn out whole: two arcs, and right behind a hole a ring.
 */
function hasShape(cells: Uint32Array, a: number, w: number): boolean {
  if (cells[a] === 0) return false;
  let n = 0;
  for (let j = -w; j <= w; j += w) for (let k = -1; k <= 1; k += 1) if ((j !== 0 || k !== 0) && (cells[a + j + k] | 0) !== 0) n += 1;
  return n >= 3;
}
/**
 * Where a cell has its light from goes by single-precision numbers, every step of it rounded to one (`F`): so the kernel (`one-hole-bend.ts`), which does four cells at a time in them, and this plain way say the same to the last bit, on every machine.
 */
const F = Math.fround;
const BACK = Float32Array.from(WAYS_OF_LIGHT.behind);
const soft32 = (v: number): number => {
  const u = v < 0 ? 0 : v > 1 ? 1 : v;
  return F(F(u * u) * F(3 - F(2 * u)));
};
/** (A luck by its first 24 bits.) */
const luck32 = (a: number, b: number, c: number): number => Math.floor(luck(a, b, c) * 0x1000000) / 0x1000000;
/** The wisps lie on a lattice, one every six cells: how far over from one to the next each of the six is. */
const SIX = Float32Array.from({ length: 6 }, (_, k) => soft32(F((k + 0.5) / 6)));
/** One bend's own numbers, by how far out its ring of light is: how far it reaches and how far out it is whole (each squared), the ring squared, and what goes with them. */
const WAY = new Float32Array(12);
function wayOf(ring: number): void {
  const r = F(ring);
  const [reach, from] = [F(r * BEND.reach), F(r * BEND.whole)];
  const reach2 = F(reach * reach);
  WAY.set([reach2, from, F(from * from), F(r * r), F(1 / F(reach - from)), F(reach2 * 1.21), F(1.25 / reach), LIGHT.LAST, LIGHT.STEPS / LIGHT.LAST, WHOLE.share, LIGHT.STEPS - 0.001, WHOLE.sectors]);
}
/** Where the cell `x` across and `y` down from a hole's has its light from: how far off that is (across, and down times 16384); 0: itself. `HOW.is`: `THIN`, `NONE` or 0. (The hole stands in the middle of its cell; its numbers are in `WAY`.) */
const HOW = { is: 0 };
function wayAt(x: number, y: number, thins: boolean): number {
  HOW.is = 0;
  const t2 = x * x + y * y;
  if (t2 >= WAY[0] || t2 === 0) return 0;
  const q = F(WAY[3] / t2);
  const far = F(Math.sqrt(t2));
  const Q = Math.min(WAY[10], F(q * WAY[8]));
  const step = Math.floor(Q);
  const bends = F(BACK[step] + F(F(BACK[step + 1] - BACK[step]) * F(Q - step)));
  const fades = t2 <= WAY[2] ? 1 : F(1 - soft32(F(F(far - WAY[1]) * WAY[4])));
  const k = F(1 - F(F(q * bends) * fades));
  const sx = Math.floor(F(0.5 + F(x * k)));
  const sy = Math.floor(F(0.5 + F(y * k)));
  if (q > WAY[7] || F(F(sx * sx) + F(sy * sy)) > WAY[5]) {
    HOW.is = NONE;
    return 0;
  }
  // So many cells of the picture show this one: as many times fewer are lit.
  let part = Math.min(1, F(1.25 * Math.max(F(0.02), Math.abs(F(1 - F(q * q))))));
  // (Of single points, that is: a galaxy with a shape keeps all of it.)
  if (thins) part = F(part * soft32(F(F(F(far * WAY[6]) - F(0.62)) + F(F(0.85) * wisp(x, y)))));
  if ((part < 1 && luck32(x, y, 71) >= part) || (Math.abs(k) < F(1 / 3) && gap(x, y, sx, k))) HOW.is = THIN;
  return sx - x + (sy - y) * 16384;
}
/** Smooth luck over the cells round a hole, 0 to 1. */
function wisp(x: number, y: number): number {
  const [c, r] = [Math.floor(x / 6), Math.floor(y / 6)];
  const [u, v] = [SIX[x - c * 6], SIX[y - r * 6]];
  const [u1, v1] = [F(1 - u), F(1 - v)];
  const a = F(F(luck32(c, r, 81) * v1) + F(luck32(c, r + 1, 81) * v));
  const b = F(F(luck32(c + 1, r, 81) * v1) + F(luck32(c + 1, r + 1, 81) * v));
  return F(F(a * u1) + F(b * u));
}
/** Right behind a hole: only some of the ways round, each thing its own; whether this is one of the others. */
function gap(x: number, y: number, sx: number, k: number): boolean {
  const slant = Math.abs(x) + Math.abs(y);
  const part = F(x / slant);
  const round = y >= 0 ? F(1 - part) : F(3 + part);
  return luck32(Math.floor(F(F(round * 0.25) * WHOLE.sectors)), sx >> 2, 72 + Math.floor(F(F(y * k) * 0.25))) >= WAY[9];
}

/* ---------------------------------------------------------------- two holes */

/** The meeting: how long they circle before they touch, how long the discs flow together, how long it takes to settle after (seconds of a 10-minute cycle); how many turns; how near they come before they flow together (of both half widths). */
export const MEET_HOLES = { circle: 5, flow: 1.4, settle: 3, turns: 1.6, near: 1.15, out: 0.14 };
/** A meeting: the two as it began, `left`: seconds until they flow together; `whole`: the one they make, its half width in cells. `pace`: how many times as long everything takes; `share`: how much of their weight is `b`'s (by their discs, if not said). */
export type Meeting = { a: Hole; b: Hole; whole: number; left: number; pace: number; share?: number };
/** The two at that moment, each with its ring; the discs to draw, and the neck. When it is over: the one hole, still settling. */
export type Met = { a: Hole; b: Hole; discs: Disc[]; neck: number; lenses: [Lens, Lens]; settles: number };
/**
 * Two holes that become one. `a` and `b`: where each is, of itself (they may go on moving); `gx`, `gy`: how `b` stood from `a` as it began. They circle their common
 * middle, nearer by the fourth root of the time left and quicker by the law of the ring; then the discs flow together and are one.
 */
export function meet({ a, b, whole, left, pace, share = (b.r * b.r) / Math.max(1e-9, a.r * a.r + b.r * b.r) }: Meeting, gx: number, gy: number): Met {
  const T = MEET_HOLES.circle * pace;
  const [ma, mb] = [1 - share, share];
  const [mx, my] = [a.x + (b.x - a.x) * share, a.y + (b.y - a.y) * share];
  const start = Math.max(1e-6, Math.sqrt(gx * gx + gy * gy));
  const end = Math.min(start, MEET_HOLES.near * (a.r + b.r));
  const k = end / start;
  const e = (k * k * k * k * T) / Math.max(0.05, 1 - k * k * k * k);
  const x8 = Math.sqrt(Math.sqrt(Math.sqrt((Math.max(0, Math.min(T, left)) + e) / (T + e))));
  const l8 = Math.sqrt(Math.sqrt(Math.sqrt(e / (T + e))));
  const five = (v: number): number => v * v * v * v * v;
  const all = 1 - five(l8);
  const way = (ma >= mb ? a : b).plane.by < 0 ? -1 : 1;
  let turns = (MEET_HOLES.turns * (1 - five(x8))) / Math.max(1e-6, all);
  let far = start * x8 * x8;
  // Flowing together: from the last pace, slower and slower.
  const flow = MEET_HOLES.flow * pace;
  const u = left < 0 ? c01(-left / flow) : 0;
  if (u > 0) {
    const last = Math.min(1.1 / pace, (MEET_HOLES.turns * 0.625 * five(l8)) / Math.max(1e-6, all * e));
    turns += last * flow * (u - u * u * 0.5);
    far = end * (1 - soft(u));
  }
  const [c, s] = [cosTurn(turns * way), sinTurn(turns * way)];
  const [lc, ls] = [(gx * c - gy * s) / start, (gx * s + gy * c) / start];
  const [dx, dy] = [lc * far, ls * far];
  const grown = soft(u * 1.1);
  const [ra, rb] = [a.r + (whole - a.r) * grown, b.r + (whole - b.r) * grown];
  const [ax, ay, bx, by] = [mx - dx * share, my - dy * share, mx + dx * (1 - share), my + dy * (1 - share)];
  // The rings lie in the plane the two circle in, and then settle on the heavier's.
  const settled = soft((-left / pace - 0.3) / MEET_HOLES.settle);
  const heavy = ma >= mb ? a.plane : b.plane;
  const flat = sheetOf(heavy);
  // Out of round for a moment, along the line they came by.
  const after = c01((-left - flow * 0.55) / (MEET_HOLES.settle * pace));
  const rings = u > 0.5 ? 1 + MEET_HOLES.out * soft((u - 0.5) * 2) * (1 - after) * (1 - after) * (after === 0 ? 1 : cosTurn(after * 2)) : 1;
  const discs: Disc[] = u >= 1 ? [{ x: mx, y: my, r: whole, long: rings, c: lc, s: ls }] : [{ x: ax, y: ay, r: ra, long: rings, c: lc, s: ls }, { x: bx, y: by, r: rb, long: rings, c: lc, s: ls }];
  const neck = Math.max(0.01, Math.min(a.r, b.r) * 1.5 * soft(1 - (far - end) / (0.8 * (a.r + b.r))) * (1 - soft(u)) * soft((T - left) / (0.3 * T)));
  // (Small ones, of which nothing was seen before, feel each other as they begin to circle.)
  const comes = soft((T - left) / (0.5 * T));
  const [pa, pb] = [Math.max(comes, seenAt(a.r)), Math.max(comes, seenAt(b.r))];
  // (Which way they stood last is kept when they are one.)
  const [ex, ey] = [lc * Math.max(far, 0.01), ls * Math.max(far, 0.01)];
  const settles = soft((-left / pace - MEET_HOLES.flow) / (MEET_HOLES.settle * 0.95));
  const faces = turnOf(gx, gy * flat.by);
  const planeOf1 = (own: Plane, p: number): Plane => (settled > 0 ? between(flat, heavy, settled) : between(own, flat, p));
  return {
    a: { ...a, x: ax, y: ay, r: ra, plane: planeOf1(a.plane, pa), pair: { dx: ex, dy: ey, r: rb, pulls: pa, faces: faces + turns, settles } },
    b: { ...b, x: bx, y: by, r: rb, plane: planeOf1(b.plane, pb), pair: { dx: -ex, dy: -ey, r: ra, pulls: pb, faces: faces + 0.5 + turns, settles } },
    // (The heavier's bend grows to the whole one's as the lighter's goes into it.)
    settles, discs, neck, lenses: [{ x: ax, y: ay, r: a.r + ((ma >= mb ? whole : 0) - a.r) * soft(u) }, { x: bx, y: by, r: b.r + ((ma >= mb ? 0 : whole) - b.r) * soft(u) }],
  };
}
