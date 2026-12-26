import { WIDTH } from './cosmology';
import { STILL_FROM } from './cycle';
import { fallen, massDate, massEdge, massSide, shellAt } from './drawing-in';
import { massMiddle } from './drawing-out';
import { soft as softly, type Hole } from './one-hole';
import { behindsOf, bodiesOf, bodyAt, farOf, shownNow, type Behinds, type Body, type Great, type HolesAsk, type Shown } from './one-hole-map';
import { H, W, type Cycle, type HolePlaces } from './rails';
import { DISC, discOf } from './rim-look';

/**
 * THE DRAWING OUT's holes: where they are on a picture, how the edge of the dark draws them in, what is left where one went in, and the law at one moment (`Now`). How it all looks: `mass-draw.ts`, whose head says what is meant. In a file
 * of its own, for the helper thread works by it too (`mass-dust-hand.ts`): nothing here may lead to a file that starts a thread. Pure: no clock, no random.
 */
export const BAND_OUT = {
  /** How wide the band is, in widths of the map, once it has grown in: as wide as fits into every view beside the dark (`VIEW`, `drawing-out.ts`), the whole way at once. */
  wide: 0.2,
  /** How far each galaxy's own step may be from its neighbours', both ways together. */
  own: 0.11,
  /** Where each step begins: drawn long, reddened, its light gone, its form gone, what it was gone. */
  long: 0.04, red: 0.2, light: 0.42, form: 0.6, was: 0.8,
  /** The last flare: how strong (0: none, for the check). */
  flare: 1,
};
/**
 * The holes: a great dark's half width in widths of the map (`least` + `size` by the root of its mass), and when it is that wide; how long it takes to go
 * in at the edge. Its record there, the pale dust at the spot: how long it stays (`stays`, and as much as `longer` more by its weight), how far along the
 * edge it lies each way for the last born and the first, how many grains at most. In minutes of an hour and widths of the map.
 * `bend`: its ring of bent light, in discs; `glow`: how strongly a big meal glows (0: neither, for the check).
 */
export const GREAT_DARK = { least: 0.004, size: 0.005, grown: 8, join: 0.14, stays: 0.45, longer: 0.5, short: 0.02, long: 0.1, grains: 50, bend: 1.75, glow: 1 };
/** The map's copies: from how far off (nothing nearer is ever in a picture), and how many rows above and below. */
export const COPIES = { from: 3.6, rows: 4, up: 1.21, down: 1.63 };
export const c01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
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
/** How far the copies above and below are slid along the fall, more the farther from the map's own border: no seam, and no pattern there twice. */
export const slide = (Y: number): number => (Y > H / 2 ? COPIES.down * (Y - H / 2) : Y < -H / 2 ? COPIES.up * (Y + H / 2) : 0);

/** A great dark's half width in widths of the map. */
export const greatDark = (mass: number): number => GREAT_DARK.least + GREAT_DARK.size * Math.sqrt(mass);
/** How far a hole has grown from its size at the turn to a great dark's, 0 to 1. */
export const darkGrown = (f: number): number => c01(((f - WIDTH.turn) * 60) / GREAT_DARK.grown);

/** A hole's disc then, growing evenly from what it was at the turn (`share` of it) to a great dark's, which goes by the map's width on the screen: `s` is the size zoom's cells, the places' are `far` times as many. */
export function greatDisc(f: number, mass: number, share: number, s: number, h: number, far: number): number {
  const was = discOf(mass, s, h) * share;
  const great = greatDark(mass) * s * far;
  const most = h > 0 ? h * DISC.most : Infinity;
  return was + (Math.min(most, great) - was) * darkGrown(f);
}
/** The window onto the map: cells a unit, and how many of them left of and above the picture's corner the map begins. */
export type MassView = { s: number; ox: number; oy: number };
/** One moment of the law on one picture. */
export type Now = { f: number; t: number; side: 1 | -1; shell: number; edge: number; wide: number; at: number; down: number; s: number };
export function nowOf(cycle: Pick<Cycle, 'u' | 'n'>, f: number, w: number, { s, ox, oy }: MassView): Now {
  const t = f - WIDTH.turn;
  const side = massSide(cycle);
  const middle = massMiddle(t);
  const edge = massEdge(t);
  return { f, t, side, shell: shellAt(t), edge, wide: BAND_OUT.wide * c01(t * 60 - 9), at: side === 1 ? (W / 2 - middle) * s - ox : w + ox - (W / 2 + middle) * s, down: (H / 2) * s - oy, s };
}
/** How far a thing `r` off is through the band: 0 at its outer side, 1 at the edge. */
export const through = (now: Now, r: number): number => (now.wide > 0 ? 1 - (r - now.edge) / now.wide : -9);

/** A hole on the picture: its middle and half width in cells, which, how near the edge it feels it (0 to 1), how far in it is, how strongly its meal glows. */
export type Dark = { x: number; y: number; r: number; k: number; near: number; u: number; meal: number };
/** A record: where on the edge, its hole's half width and number, how long since (minutes) and how long it stays, how far each way it lies (cells), how many grains; `swell`: how far the dark still stands out there. */
export type Mark = { y: number; r: number; k: number; gone: number; stays: number; half: number; grains: number; swell: number };

/** What `one-hole-map.ts` has to know of this map. */
export const GREAT: Great = { size: (mass) => greatDark(mass), grown: (f) => darkGrown(f), from: COPIES.from, slide: (Y) => slide(Y), rows: COPIES.rows };
/** The holes as one law has them: what is shown, and as `drawHoles` goes on to use them (`darks`, for the edge; `marks`, where one went in). */
export type Ones = { ask: HolesAsk; shown: Shown[]; bents: Behinds; darks: Dark[]; marks: Mark[] };
/** How far off, in its half widths, the edge begins to draw a hole's ring over to it. */
const DRAWS = 5.5;
/** The edge comes on so many half widths of a hole while that goes in by about two. */
const SLOWER = 8;
/** From when to when, against the moment the edge is at a hole (minutes of an hour), what stands behind the hole comes back to its place: over two seconds in a cycle of ten minutes. */
export const LETS_GO = { before: 0.17, after: 0.06 };
const inTo = (free: number): number => (free >= 1 ? free : 1 - (2.1 * (1 - free)) / (1 + SLOWER));
export function onesOf(cycle: Cycle & HolePlaces, now: Now, w: number, h: number, given: HolesAsk, zoom: number): Ones {
  const { s, t, edge, at, down, f, side } = now;
  const minute = 1 / 60;
  const ex = edge * s + at;
  const [darks, marks]: [Dark[], Mark[]] = [[], []];
  const real = (x: number): number => (side === 1 ? x : w - x);
  const held = (body: Body, place: { x: number; y: number }, r: number): ReturnType<NonNullable<HolesAsk['edge']>> => {
    if (!(edge > 0.2)) return { ...place, r, near: 0, bend: 1, pull: undefined, still: true, shown: 1 };
    const X = farOf(cycle, body, f);
    const since = (t - massDate(X)) / minute;
    // Where it is against the edge, in its own half widths, and nothing else, says how far in it is: so it never leaps to it. (Once they touch it goes in
    // slower than the edge comes on, or it would be gone in a moment.)
    const free = (real(place.x) - ex) / r;
    const middle = inTo(free);
    const u = c01((1 - middle) / 2.1);
    if (u >= 1) return null;
    const x = ex + middle * r;
    // (Where it went in, it stays: it goes no farther along the edge.)
    const y = since >= 0 ? bodyAt(cycle, body, WIDTH.turn + massDate(X), true, null, true).y * s + down : place.y;
    const near = soft((2.6 - middle) / 1.6);
    // (What it bends it lets go of by the clock, not by how near the edge is: that comes on in a fifth of a second. `LETS_GO`.)
    const bend = 1 - soft((since + LETS_GO.before) / (LETS_GO.before + LETS_GO.after));
    darks.push({ x, y, r, k: body.lead, near, u, meal: 0 });
    const drawn = soft((DRAWS - middle) / (DRAWS - 1.4));
    const gone = 1 - soft(u * 1.15);
    // Its ring is drawn out towards the edge before it goes in, the side that is nearer first; it has no light left at the edge.
    // (And of what falls to a hole farther off, nothing is seen in the dark either.)
    const pull: Hole['pull'] = (dot) => {
      const e = real(dot.x) - ex;
      // (Too far from the edge to be moved: only what fell into the dark is gone. `still` says so.)
      if (drawn <= 0) return e > 4 * r || e + ex - (line.length === h ? line[Math.min(h - 1, Math.max(0, Math.floor(dot.y)))] : ex) > 0 ? 1 : 0;
      const g = drawn * softly((middle * r + 2.6 * r - e) / (5.2 * r));
      const drew = e - g * Math.max(0, e) * 0.62;
      dot.x = real(ex + drew);
      dot.y += (y - dot.y) * 0.3 * g;
      const row = Math.min(h - 1, Math.max(0, Math.floor(dot.y)));
      const over = drew + ex - (line.length === h ? line[row] : ex);
      return (1 - drawn + drawn * softly(over / (1.1 * r))) * gone * (over > 0 ? 1 : 0);
    };
    return { x: real(x), y, r, near, bend, pull, still: drawn <= 0, shown: 1 };
  };
  const ask: HolesAsk = { ...given, near: false, w, h, f, s, flat: GREAT, ws: 0, hs: 0, cell: (x, y) => ({ x: real(x * s + at), y: y * s + down }), edge: held };
  const shown = shownNow(cycle, ask);
  // What has gone in: the dust where it did lies thicker for a while.
  const whole = cycle.holes.map((hole, k) => hole.mass0 + cycle.feeds[k].length * cycle.unit);
  const heaviest = Math.max(1, ...whole);
  const born = cycle.holes.map((hole) => hole.born);
  const [first, last] = [Math.min(...born), Math.max(...born)];
  const end = STILL_FROM - WIDTH.turn - 0.02 * minute;
  if (edge > 0.2) for (const body of bodiesOf(cycle, GREAT).bodies) {
    if (body.to <= f) continue;
    const X = farOf(cycle, body, f);
    const when = massDate(X);
    if (t < when || t - when > 3 * minute) continue;
    const { y: across, mass, grown } = bodyAt(cycle, body, WIDTH.turn + when, true, null, true);
    const y = across * s + down;
    const r = ask.disc(mass, grown);
    // (Since the last of it went in.)
    let [lo, hi] = [when, t];
    const deep = (at: number): boolean => ((fallen(X, at) - massEdge(at)) * s) / r <= -SLOWER * 0.97; // (A moment early: no picture without either.)
    if (!(r > 0) || !deep(t)) continue;
    for (let q = 0; q < 14; q += 1) {
      const mid = (lo + hi) / 2;
      if (deep(mid)) hi = mid;
      else lo = mid;
    }
    const gone = (t - hi) / minute;
    const heavy = Math.min(1, Math.sqrt(body.holes.reduce((sum, k) => sum + whole[k], 0) / heaviest));
    const early = 1 - (born[body.lead] - first) / Math.max(1e-6, last - first);
    const stays = Math.min(GREAT_DARK.stays + GREAT_DARK.longer * heavy, (end - hi) / minute);
    const half = (GREAT_DARK.short + (GREAT_DARK.long - GREAT_DARK.short) * early ** 1.5) * s;
    if (gone < stays && y > -half * 2 && y < h + half * 2) marks.push({ y, r, k: body.id, gone, stays, half, grains: Math.round(GREAT_DARK.grains * heavy * heavy * (zoom > 1 ? 1.5 : 1)) + 4, swell: 0.403 * r * (1 - soft(gone / 0.3)) });
  }
<<<<<<< HEAD
  // (Where the dark is swollen towards one hole, another beside it is as near as it is to THAT: or it would stand against the dark and the dark take no notice.)
  const near = darks.map((d) => Math.max(d.near, soft((2.6 - (d.x - ex - swollen(Math.floor(d.y), darks, marks, d)) / d.r) / 1.6)));
  darks.forEach((d, k) => (d.near = near[k]));
=======
>>>>>>> origin/main
  return { ask, shown, bents: behindsOf(ask, shown), darks, marks };
}

export let line = new Float32Array(0);
/** The dark's edge on the picture at `now`, in every row (`layLine`); whether it is on it at all. */
export function layLineOf(now: Now, h: number, darks: readonly Dark[], marks: readonly Mark[]): boolean {
  const ex = now.edge * now.s + now.at;
  const there = now.edge > 0.02 && ex > -Math.max(8, ...darks.map((d) => d.r * 1.3));
  layLine(h, ex, there, darks, marks);
  return there;
}
<<<<<<< HEAD
/** How far the dark's edge bulges in row `y`: towards a hole that is near, about as wide as the hole; where one has just gone in it is a moment coming back. (`but`: without what it does towards that one.) */
function swollen(y: number, darks: readonly Dark[], marks: readonly Mark[], but: Dark | null = null): number {
  let v = 0;
  for (const d of darks) if (d.near > 0 && d !== but) {
    const q = (y + 0.5 - d.y) / (d.r * 1.15);
    const sink = d.u > 0.5 ? 1 - soft((d.u - 0.5) * 2) * 0.35 : 1;
    v = Math.max(v, 0.62 * d.r * d.near * sink * Math.exp(-q * q));
  }
  for (const m of marks) if (m.swell > 0) v = Math.max(v, m.swell * Math.exp(-(((y + 0.5 - m.y) / (m.r * 1.2)) ** 2)));
  return v;
}
=======
>>>>>>> origin/main
/** The dark's edge in every row of the picture (`ex`, and bulging). */
export function layLine(h: number, ex: number, there: boolean, darks: readonly Dark[], marks: readonly Mark[]): Float32Array {
  if (line.length !== h) line = new Float32Array(h);
  for (let y = 0; y < h; y += 1) {
<<<<<<< HEAD
    line[y] = ex + (there ? swollen(y, darks, marks) : 0);
=======
    let v = 0;
    if (there) {
      // It bulges towards a hole that is near, about as wide as the hole; where one has just gone in it is a moment coming back.
      for (const d of darks) if (d.near > 0) {
        const q = (y + 0.5 - d.y) / (d.r * 1.15);
        const sink = d.u > 0.5 ? 1 - soft((d.u - 0.5) * 2) * 0.35 : 1;
        v = Math.max(v, 0.62 * d.r * d.near * sink * Math.exp(-q * q));
      }
      for (const m of marks) if (m.swell > 0) v = Math.max(v, m.swell * Math.exp(-(((y + 0.5 - m.y) / (m.r * 1.2)) ** 2)));
    }
    line[y] = ex + v;
>>>>>>> origin/main
  }
  return line;
}
