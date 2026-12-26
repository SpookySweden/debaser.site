/**
 * NEBULAE, KEPT PICTURES: what a nebula looks like from one place, worked out once (`./march.ts`, a helper thread) and then only looked up by the
 * page, cell by cell, as the camera turns and moves on a little. A picture is one or more TILES:
 *
 * - from outside, one tile, flat, standing in the nebula's middle and facing the place it was looked at from. Seen from a little aside it is
 *   still right to a cell or so, and by then the next one is being made (`live.ts`);
 * - from within, 54 of them, every way round you (the six faces of a cube, each in nine), those you are looking at the finest.
 *
 * A TILE holds, for each of its dots, two of the site's inks and two shares: which of the two shows by how the cell's own dither falls, and
 * how much of what is behind it its dust hides. Colour, tone and dust are all settled by then, so the page mixes nothing.
 *
 * PURE: no clock, no browser. Both sides use it: `paint` in the helper, `lay` on the page.
 */
import { mix } from '../../engine';
import { newSeen, see, type Eye } from '../../seeing/layers';
import { onPage } from '../on-page';
import { seeded } from '../universe';
import { byKernel, gathered, LINES, lookedMany, tell } from './looking';
import { lentBy, look, newTold, OWN, paleAt, relit, type Told } from './march';
import type { Volume } from './volume';

/** Where a tile lies, in the block's own places: the way it faces (`n`), its right and its up; how far off its middle plane is (0: endlessly, a way and not a place), and which part of that plane it covers (`plane` 1 off). */
export type Frame = {
  readonly nx: number; readonly ny: number; readonly nz: number;
  readonly rx: number; readonly ry: number; readonly rz: number;
  readonly ux: number; readonly uy: number; readonly uz: number;
  readonly plane: number;
  readonly left: number; readonly low: number; readonly wide: number; readonly high: number;
  /** Its dots across and up. */
  readonly w: number;
  readonly h: number;
};
export type Tile = Frame & {
  /** The two inks of each dot (their last eight bits: from which share on the second shows; how much is hidden behind it; whole numbers with a sign, which the page reads twice as fast). */
  readonly under: Int32Array;
  readonly over: Int32Array;
  /** One over how far off (along the way the tile faces) the light at each of its KNOTS is: one every `KNOT` dots, smooth from one to the next. */
  readonly near: Float32Array;
  readonly kw: number;
  readonly kh: number;
  /** The inks of the same dots at a later hour, the lamp of a dead sun by then so much stronger or weaker (`Seen.later`): what `under` and `over` turn into as it comes. */
  readonly later?: { readonly under: Int32Array; readonly over: Int32Array };
  /** (Only till the tiles round you are joined: how much was seen at each knot.) */
  readonly much?: Float32Array;
  /** Of a picture from outside: its depths ever smoother, for when it is bent (`steady`). Made where the picture is, by the helper. */
  readonly levels?: readonly Level[];
};
/** Knots along the side of a tile round you. */
const ROUND_KNOTS = 13;
/** Dots from one knot to the next. */
export const KNOT = 4;

/** How light becomes ink: the layer it is seen through, the page's own ground, and how bright the light is taken. */
export type Inks = { eye: Eye; ground: number; expose: number };

/**
 * FROM LIGHT TO DOTS. `tones`: how many an ink has. `clear`: how much of the way from one tone to the next is one or the other outright, so a fine shape is a line of dots and only
 * the rest is two tones by turns; `even`: the same where the light hardly changes from dot to dot (by less than `steep` of a tone), or a soft slope would lie in flat patches with lines round them. `stretch`: the light of a cloud's heart is some thousand times its faintest veil's, and both are to be seen: so what an ink shows goes by the logarithm of it, as an eye's
 * and a sky photograph's does (the larger, the more of the faint is seen); `full`: the light that fills an ink; `pale`: how much light makes a place half burnt out to white; `black`: what is fainter than this share is
 * the sky's own black, so a cloud ends in the dark and not in a ring of scattered dots.
 */
export const INK = { tones: 16, clear: 0.8, even: 0.5, steep: 0.35, stretch: 2, full: 6, pale: 12, black: 0.07 };
/** Light under `LEAST` is not drawn: the sky between stays black. */
export const LEAST = 0.035;

/**
 * THE MOST A CLOUD MAY DO TO A CELL, by how far you are from its middle (its own sizes): standing in it, `light` of a full ink and `hides` of what
 * is behind it, so the suns about you and the way out are still seen; more the farther you draw off, and all of it from `to`, where it is a thing before you.
 * (It was a faint veil, 0.3 and 0.5, till 2026-12-23: gas is as bright a patch from inside as from outside, and Luke's pictures want its walls and hollows round you.)
 */
export const VEILED = { light: 0.8, hides: 0.9, eye: 0.65, deep: 1.3, from: 0.98, to: 2.4 };
const drawnOff = (off: number): number => {
  const t = Math.max(0, Math.min(1, (off - VEILED.from) / (VEILED.to - VEILED.from)));
  return t * t * (3 - 2 * t);
};
/** How far the eye has opened: with the bright gas all round it, it takes less of the light than from outside, where most of what it sees is black; and deep in a cloud's hollow, where the gas about it is thin and dark, it opens again, as eyes do in the dark (`deep`). */
export const eyeAt = (off: number): number => (off < VEILED.from ? VEILED.eye + (VEILED.deep - VEILED.eye) * (1 - Math.min(1, off / 0.8)) ** 2 : VEILED.eye + (1 - VEILED.eye) * drawnOff(off));
/** How bright a cloud's picture is on the whole from so far off, as both of those have it (a picture made from elsewhere is laid as much dimmer). */
export const shownAt = (off: number): number => lightAt(off) * (0.4 + 0.6 * eyeAt(off));
export const lightAt = (off: number): number => VEILED.light + (1 - VEILED.light) * drawnOff(off);
export const hidesAt = (off: number): number => VEILED.hides + (1 - VEILED.hides) * drawnOff(off);

const [told, seen] = [newTold(), newSeen()];
/**
 * A layer's eye set for a cloud (`layers.ts` `Eye.dusty`). From outside (`far`) it is set by the whole of the bright gas, and dust before that is dark; among the walls of a cloud
 * (`natural`) they fill the view, and the light on them is seen.
 */
export const DUSTY = { natural: 0.0016, far: 0.0012, heat: 3.5 };
const sets = new WeakMap<Eye, Eye & { dusty: { natural: number } }>();
function setFor(eye: Eye): Eye & { dusty: { natural: number } } {
  let mine = sets.get(eye);
  if (mine === undefined) {
    // (Oxygen gives one single line of light: purer than any dye. The part of its ink that is only white is taken down.)
    const [r, g, b] = eye.oxygen;
    const white = 0.6 * Math.min(r, g, b);
    const up = Math.max(r, g, b) / Math.max(1e-6, Math.max(r, g, b) - white);
    // (Starlight off dust: warm or blue, so much light is so much light. By their dyes a white sun's would be half as much again as an orange one's.)
    const suns = eye.suns.map(([p, q, s]) => {
      const even = 0.66 / Math.max(1e-6, 0.3 * p + 0.59 * q + 0.11 * s);
      return [p * even, q * even, s * even] as const;
    });
    mine = { ...eye, suns, dusty: { ...DUSTY }, oxygen: [(r - white) * up, (g - white) * up, (b - white) * up] };
    sets.set(eye, mine);
  }
  return mine;
}
/** THE LINES OF A PICTURE, MANY AT A TIME: asked for, looked along together by the kernel (`looking.ts`), cloud by cloud, and then told one by one. A cloud the kernel doesn't know is looked at when it is told, as ever. */
class Lines {
  /** How many at once (fewer where some are looked along by hand: the page's own hand has to come to rest often). */
  readonly most: number;
  private readonly ways: Float64Array;
  private many = 0;
  private readonly looked: ReturnType<typeof lookedMany>[];
  private readonly had: ReturnType<typeof lookedMany>[];
  constructor(private readonly clouds: readonly Seen[], private readonly long: number) {
    this.most = clouds.every((c) => byKernel(c.v)) ? LINES : LINES / 8;
    this.ways = new Float64Array(this.most * 6);
    this.looked = clouds.map(() => null);
    this.had = clouds.map(() => null);
  }
  ask(dx: number, dy: number, dz: number): void {
    this.ways.set([0, 0, 0, dx, dy, dz], this.many * 6);
    this.many += 1;
  }
  look(): void {
    gathered(this.clouds.map((c) => c.v));
    for (let k = 0; k < this.clouds.length; k += 1) {
      const c = this.clouds[k];
      for (let o = 0; o < this.many * 6; o += 6) [this.ways[o], this.ways[o + 1], this.ways[o + 2]] = [c.x, c.y, c.z];
      this.looked[k] = lookedMany(c.v, c.on, this.ways, this.many, 0, this.long, this.had[k]);
      this.had[k] = this.looked[k] ?? this.had[k];
    }
    this.many = 0;
  }
  /** The `k`th cloud along the `nth` of them. */
  told(k: number, nth: number, out: Told): Told {
    const its = this.looked[k];
    if (its !== null) return tell(its, nth, out);
    const [c, o] = [this.clouds[k], nth * 6];
    return look(c.v, c.on, c.x, c.y, c.z, this.ways[o + 3], this.ways[o + 4], this.ways[o + 5], 0, out, this.long);
  }
}
/** What one line of sight comes to: its colour (as light, unmeasured), how bright (0 to 1), and how much of what is behind it is hidden. */
export type Sight = { r: number; g: number; b: number; most: number; hides: number; /** One over how far off what is seen is, on the whole; and how much is seen. */ near: number; seen: number; /** How much of its light is left where dark clouds in it are paled (`sight` round): of the dots as they are made, not before, or a faint veil would be too faint for any. */ paled: number };
export const newSight = (): Sight => ({ r: 0, g: 0, b: 0, most: 0, hides: 0, near: 0, seen: 0, paled: 1 });
/**
 * Looks along the unit way (dx, dy, dz) through all of `clouds`, the farthest first. `round`: for the sky round you: there a dark cloud is paled here, it alone (`paleAt`), and a picture of one cloud where it is laid. (Till 2026-12-25 all of a sky
 * round you was paled where it was laid, if the nearest cloud in it was a dark one: a bright one beside it lost two thirds of its light as you came nearer to the dark.)
 */
export function sight(clouds: readonly Seen[], dx: number, dy: number, dz: number, aside: number, inks: Inks, long: number, out: Sight, round = false, later: Sight | null = null, lines: Lines | null = null, nth = 0): Sight {
  const eye = setFor(inks.eye);
  begin(sums);
  if (later !== null) begin(sumsLater);
  for (let k = 0; k < clouds.length; k += 1) {
    const c = clouds[k];
    if (lines === null) look(c.v, c.on, c.x, c.y, c.z, dx, dy, dz, aside, told, long);
    else lines.told(k, nth, told);
    if (told.n === 0) continue;
    // (How much of a dark one's light a dead sun beside it can lend.)
    const dark = c.v.kind === 'dark';
    const off = Math.sqrt(c.x * c.x + c.y * c.y + c.z * c.z);
    eye.dusty.natural = DUSTY.natural + (DUSTY.far - DUSTY.natural) * drawnOff(off);
    through(sums, c, eye, off, dark ? lentBy(c.v.guests) : 0, round);
    if (later === null) continue;
    if (c.later !== undefined) relit(told, c.later);
    through(sumsLater, c, eye, off, dark ? lentBy(c.v.guests, c.later) : 0, round);
  }
  if (later !== null) seenAs(sumsLater, inks, later);
  return seenAs(sums, inks, out);
}
/** What a line of sight has come to so far, cloud by cloud. */
type Sums = { red: number; green: number; blue: number; pass: number; light: number; held: number; opened: number; left: number; nears: number; much: number };
const newSums = (): Sums => ({ red: 0, green: 0, blue: 0, pass: 1, light: 0, held: 0, opened: 0, left: 0, nears: 0, much: 0 });
const [sums, sumsLater] = [newSums(), newSums()];
function begin(s: Sums): void {
  s.red = s.green = s.blue = s.light = s.held = s.opened = s.left = s.nears = s.much = 0;
  s.pass = 1;
}
/** The cloud `told` tells of, before what is summed already. */
function through(s: Sums, c: Seen, eye: ReturnType<typeof setFor>, off: number, lent: number, round: boolean): void {
  let { red, green, blue, pass, light, held, opened, left, nears, much: much_ } = s;
  let [r, g, b, pr, pg, pb] = [0, 0, 0, 1, 1, 1];
  // (How much of what is seen along this line is its own.)
  let [mine, both] = [0, 0];
  // (Its slabs from the farthest to the nearest, each as the layer sees it.)
  for (let q = told.n - 1; q >= 0; q -= 1) {
    see(told.slab[q], eye, seen);
    r = r * seen.passR + seen.r;
    g = g * seen.passG + seen.g;
    b = b * seen.passB + seen.b;
    const there = Math.max(seen.r, seen.g, seen.b) + 0.15 * (1 - seen.passG);
    if (lent > 0) {
      const shines = Math.max(seen.r, seen.g, seen.b);
      mine = mine * seen.passG + shines * told.own[q];
      both = both * seen.passG + shines;
    }
    nears = nears * seen.passG + there / Math.max(0.02, told.at[q] * (c.size ?? 1));
    much_ = much_ * seen.passG + there;
    pr *= seen.passR;
    pg *= seen.passG;
    pb *= seen.passB;
  }
  const pale = round && c.v.kind === 'dark' ? paleAt(off) : 1;
  const most = hidesAt(off) * pale;
  const lets = 1 - most * (1 - pg);
  red = red * (1 - most * (1 - pr)) + r;
  green = green * lets + g;
  blue = blue * (1 - most * (1 - pb)) + b;
  pass *= lets;
  // (Several on one line: each has its say by how much of the light is its own.)
  const own = Math.max(r, g, b);
  light = light * lets + own;
  held = held * lets + own * lightAt(off);
  left = left * lets + own * lightAt(off) * paledBy(round, pale, off, lent, both > 0 ? mine / both : 1);
  opened = opened * lets + own * eyeAt(off);
  Object.assign(s, { red, green, blue, pass, light, held, opened, left, nears, much: much_ });
}
/** What such sums come to. */
function seenAs({ red, green, blue, pass, light, held, opened, left, nears, much: much_ }: Sums, inks: Inks, out: Sight): Sight {
  // (How bright it is goes by its logarithm, `INK`; its colour is its own till it burns out.)
  const ceiling = light <= 0 ? 1 : held / light;
  const most = Math.max(red, green, blue);
  const much = light <= 0 ? 0 : most * inks.expose * (opened / light);
  out.most = ceiling * Math.min(1, Math.max(0, (Math.log(1 + INK.stretch * much) / Math.log(1 + INK.stretch * INK.full) - INK.black) / (1 - INK.black)));
  const burnt = most <= 0 ? 0 : (0.85 * most * (much * much)) / (much * much + INK.pale * INK.pale);
  out.r = red + (most - red) * (burnt / (most || 1));
  out.g = green + (most - green) * (burnt / (most || 1));
  out.b = blue + (most - blue) * (burnt / (most || 1));
  out.hides = 1 - pass;
  out.paled = held > 0 ? left / held : 1;
  out.near = much_ > 0 ? nears / much_ : 0;
  out.seen = much_;
  return out;
}
const [sighted, sightedLater] = [newSight(), newSight()];
/**
 * What is left of a dark cloud's light on a line, `own` of it its own: that goes by the power `OWN` of how near one is, what a dead sun lends it (`lent`) as its dust does, by the first. In the sky round you all of it is reckoned here;
 * a picture from outside is laid by `strengthOf(lent)` as a whole (`live.ts`), and here only what is its own is taken down by the rest.
 */
function paledBy(round: boolean, pale: number, off: number, lent: number, own: number): number {
  if (lent === 0) return pale === 1 ? 1 : pale ** OWN;
  return round ? pale ** (OWN - (OWN - 1) * lent * (1 - own)) : paleAt(off) ** ((OWN - 1) * lent * own);
}
/** One cloud in a look: its block, which of its suns burn, and where it is looked at from, in its own places. */
export type Seen = { readonly v: Volume; readonly on: readonly boolean[]; readonly x: number; readonly y: number; readonly z: number; /** Half its block, in the measure `near` is told in (1: its own). */ readonly size?: number; /** Its guests' light at the later hour this look tells of too, as a share of now's (`march.ts` `relit`). */ readonly later?: number };
/** How unlike each other (light and what is hidden, 0 to 1) the dots round a dot may be for it to be what lies between them, and not looked at itself. */
/* (`jitter`: how far into its first step each line begins apart from the one beside it. None since 2026-12-23: a thin veil of dust was met by one dot and missed by the next, and smooth smoke broke into dark crumbs. No rings came for want of it.) */
export const ALIKE = { light: 0.09, jitter: 0 };
/** How many dots tiles have had, and how many of those were looked at (the checks and the timings read it). */
export const PAINTED = { dots: 0, looked: 0, /** ...and how many `turnSlowly` has taken a step on. */ turned: 0 };
/**
 * One tile painted, of one cloud or of several, the farthest first. A `yield` every few dots. Every second dot each way is looked at; one between them only where they differ:
 * so an edge or a thread is as fine as the dots are, and an even stretch costs a quarter (and has none of the grain of many lines each begun a little elsewhere).
 */
export function* paint(clouds: readonly Seen[], f: Frame, inks: Inks, long = 1): Generator<void, Tile, void> {
  const { w, h } = f;
  // (Four numbers a dot: its light in each colour, as much of a full ink as it is; and how much is hidden.)
  const dots = new Float32Array(w * h * 4);
  const paled = new Float32Array(w * h).fill(1);
  // (The same at a later hour, where one is asked for.)
  const two = clouds.some((c) => c.later !== undefined);
  const dotsLater = new Float32Array(two ? w * h * 4 : 0);
  const paledLater = new Float32Array(two ? w * h : 0).fill(1);
  PAINTED.dots += w * h;
  const flat = f.plane === 0;
  const [kw, kh] = flat ? [ROUND_KNOTS, ROUND_KNOTS] : [Math.ceil(w / KNOT) + 1, Math.ceil(h / KNOT) + 1];
  const [sums_, weighs] = [new Float32Array(kw * kh), new Float32Array(kw * kh)];
  const lines = ALIKE.jitter === 0 && clouds.some((c) => byKernel(c.v)) ? new Lines(clouds, long) : null;
  const one = (i: number, j: number, nth = 0): void => {
    PAINTED.looked += 1;
    const a = f.left + ((i + 0.5) / w) * f.wide;
    const b = f.low + ((j + 0.5) / h) * f.high;
    const unit = 1 / Math.sqrt(1 + a * a + b * b);
    // (Spread evenly over those that are looked at: every second one.)
    const aside = (WHICH[((((j + 1) >> 1) & (SPREAD - 1)) << 6) + (((i + 1) >> 1) & (SPREAD - 1))] / 256) * ALIKE.jitter;
    const { r, g, b: blue, most, hides } = sight(clouds, (f.nx + f.rx * a + f.ux * b) * unit, (f.ny + f.ry * a + f.uy * b) * unit, (f.nz + f.rz * a + f.uz * b) * unit, aside, inks, long, sighted, flat, two ? sightedLater : null, lines, nth);
    if (sighted.seen > 0.01) {
      const k = Math.round(((j + 0.5) / h) * (kh - 1)) * kw + Math.round(((i + 0.5) / w) * (kw - 1)), weigh = Math.min(1, sighted.seen);
      sums_[k] += flat ? weigh * sighted.near : (weigh * sighted.near) / unit;
      weighs[k] += weigh;
    }
    const by = most <= 0 ? 0 : most / Math.max(r, g, blue);
    const at = (j * w + i) * 4;
    dots[at] = r * by;
    dots[at + 1] = g * by;
    dots[at + 2] = blue * by;
    dots[at + 3] = hides;
    paled[j * w + i] = sighted.paled;
    if (!two) return;
    const s = sightedLater;
    const byLater = s.most <= 0 ? 0 : s.most / Math.max(s.r, s.g, s.b);
    dotsLater[at] = s.r * byLater;
    dotsLater[at + 1] = s.g * byLater;
    dotsLater[at + 2] = s.b * byLater;
    dotsLater[at + 3] = s.hides;
    paledLater[j * w + i] = s.paled;
  };
  const alike = (d: Float32Array, p: number, q: number): boolean => !(Math.abs(d[p] - d[q]) > ALIKE.light || Math.abs(d[p + 1] - d[q + 1]) > ALIKE.light || Math.abs(d[p + 2] - d[q + 2]) > ALIKE.light || Math.abs(d[p + 3] - d[q + 3]) > ALIKE.light * 2);
  /** What lies between two dots (so many numbers apart), if they are alike. */
  const between = (at: number, apart: number): boolean => {
    const p = at - apart;
    const q = at + apart;
    if (!alike(dots, p, q) || (two && !alike(dotsLater, p, q))) return false;
    for (let c = 0; c < 4; c += 1) dots[at + c] = (dots[p + c] + dots[q + c]) / 2;
    paled[at / 4] = (paled[p / 4] + paled[q / 4]) / 2;
    if (two) {
      for (let c = 0; c < 4; c += 1) dotsLater[at + c] = (dotsLater[p + c] + dotsLater[q + c]) / 2;
      paledLater[at / 4] = (paledLater[p / 4] + paledLater[q / 4]) / 2;
    }
    return true;
  };
  const whole = w < 24;
  if (lines !== null) yield* gone(f, lines, one, (i, j) => (j & 1) === 0 ? (i & 1) === 0 || whole || i === w - 1 || !between((j * w + i) * 4, 4) : whole || j === h - 1 || !between((j * w + i) * 4, w * 4));
  else for (let j = 0; j < h; j += 2) {
    for (let i = 0; i < w; i += 2) {
      one(i, j);
      if ((i & 15) === 14) yield;
    }
    for (let i = 1; i < w; i += 2) {
      if (whole || i === w - 1 || !between((j * w + i) * 4, 4)) one(i, j);
      if ((i & 15) === 15) yield;
    }
    yield;
  }
  if (lines === null) for (let j = 1; j < h; j += 2) {
    for (let i = 0; i < w; i += 1) {
      if (whole || j === h - 1 || !between((j * w + i) * 4, w * 4)) one(i, j);
      if ((i & 15) === 15) yield;
    }
    yield;
  }
  const { under, over } = inked(dots, paled, w, h, inks.ground);
  if (two) yield;
  const made: Tile = { ...f, under, over, near: flat ? sums_ : knotted(sums_, weighs, kw, kh, f.plane), much: flat ? weighs : undefined, kw, kh, ...(two ? { later: inked(dotsLater, paledLater, w, h, inks.ground) } : {}) };
  if (flat || kw < 2 || kh < 2) return made;
  // (Here and not on the page: there it was work in five pictures for every one that came, at rest too, and three milliseconds of the dearest of them on a laptop, 2026-12-25.)
  // (Its light of a later hour has the same depths, so the same levels.)
  const levels: Level[] = [];
  for (let n = 0; n <= SMOOTHEST; n += 1) {
    levelAt(made, levels, n);
    yield;
  }
  return { ...made, levels };
}
/**
 * The same dots gone over with the kernel: every second one of every second row, then those between them in it, then the rows between; those that `needs` a line of their own are looked along, as many at a time as `lines` takes. (All of a kind together, over all rows: so no batch is a row's short end. Which dots are looked at, and what the others lie between, is
 * the same as row by row: each kind is told by the one before it alone.)
 */
function* gone(f: Frame, lines: Lines, one: (i: number, j: number, nth: number) => void, needs: (i: number, j: number) => boolean): Generator<void, void, void> {
  const { w, h } = f;
  const [is, js] = [new Int32Array(lines.most), new Int32Array(lines.most)];
  let many = 0;
  const all = (): void => {
    if (many === 0) return;
    lines.look();
    for (let q = 0; q < many; q += 1) one(is[q], js[q], q);
    many = 0;
  };
  for (const [row, first, step] of [[0, 0, 2], [0, 1, 2], [1, 0, 1]]) {
    for (let j = row; j < h; j += 2) {
      for (let i = first; i < w; i += step) {
        if (!needs(i, j)) continue;
        const a = f.left + ((i + 0.5) / w) * f.wide;
        const b = f.low + ((j + 0.5) / h) * f.high;
        const unit = 1 / Math.sqrt(1 + a * a + b * b);
        lines.ask((f.nx + f.rx * a + f.ux * b) * unit, (f.ny + f.ry * a + f.uy * b) * unit, (f.nz + f.rz * a + f.uz * b) * unit);
        [is[many], js[many]] = [i, j];
        many += 1;
        if (many < lines.most) continue;
        all();
        yield;
      }
    }
    all();
    yield;
  }
}
/** Its dots' light, and what they hide, as two inks each. */
function inked(dots: Float32Array, paled: Float32Array, w: number, h: number, ground: number): { under: Int32Array; over: Int32Array } {
  const under = new Int32Array(w * h);
  const over = new Int32Array(w * h);
  const TONES = INK.tones;
  const brightest = (at: number): number => Math.max(dots[at * 4], dots[at * 4 + 1], dots[at * 4 + 2]);
  for (let at = 0; at < w * h; at += 1) {
    const red = dots[at * 4];
    const green = dots[at * 4 + 1];
    const blue = dots[at * 4 + 2];
    const hidden = dots[at * 4 + 3];
    const most = Math.max(red, green, blue);
    const hides = Math.round(hidden * 255);
    if (most < LEAST) {
      if (hidden >= 0.03) over[at] = hides << 24;
      continue;
    }
    const tone = Math.min(TONES, most * TONES);
    const whole0 = Math.floor(tone);
    const [i, j] = [at % w, Math.floor(at / w)];
    const slope = Math.max(Math.abs(brightest(i < w - 1 ? at + 1 : at) - brightest(i > 0 ? at - 1 : at)), Math.abs(brightest(j < h - 1 ? at + w : at) - brightest(j > 0 ? at - w : at))) * TONES * 0.5;
    const clear = INK.even + (INK.clear - INK.even) * Math.min(1, slope / INK.steep);
    const hue = (0xff000000 | (Math.round((blue / most) * 255) << 16) | (Math.round((green / most) * 255) << 8) | Math.round((red / most) * 255)) >>> 0;
    // (Light adds: no less than the page in any of its three colours, `../on-page.ts`.)
    const second = onPage(mix(ground, hue, (Math.min(TONES, whole0 + 1) / TONES) * paled[at]), ground) & 0xffffff;
    under[at] = (whole0 === 0 ? 0 : onPage(mix(ground, hue, (whole0 / TONES) * paled[at]), ground) & 0xffffff) | (Math.round(Math.max(0, Math.min(1, (tone - whole0 - clear / 2) / (1 - clear))) * 255) << 24);
    over[at] = second | (hides << 24);
  }
  return { under, over };
}
/** The knots made smooth, and those with nothing at them given what their neighbours have (none has any: the cloud's middle). */
function knotted(sums: Float32Array, weighs: Float32Array, kw: number, kh: number, plane: number): Float32Array {
  let [all, much] = [0, 0];
  for (let n = 0; n < sums.length; n += 1) { all += sums[n]; much += weighs[n]; }
  const middling = much > 0 ? all / much : plane > 0 ? 1 / plane : 0;
  let [s, m] = [Float32Array.from(sums, (v) => v + middling * 1e-3), Float32Array.from(weighs, (v) => v + 1e-3)];
  for (let turn = 0; turn < 3; turn += 1) for (const step of [1, kw]) {
    const [s2, m2] = [new Float32Array(s.length), new Float32Array(s.length)];
    for (let y = 0; y < kh; y += 1) for (let x = 0; x < kw; x += 1) {
      const n = y * kw + x, [p, q] = step === 1 ? [x > 0 ? n - 1 : n, x < kw - 1 ? n + 1 : n] : [y > 0 ? n - kw : n, y < kh - 1 ? n + kw : n];
      s2[n] = s[p] + 2 * s[n] + s[q];
      m2[n] = m[p] + 2 * m[n] + m[q];
    }
    [s, m] = [s2, m2];
  }
  return s.map((v, n) => v / m[n]);
}
/**
 * The 54 tiles round you share one map of how far off things are: each knot is made smooth with those next to it in the SKY, whichever tile they are in. Were each tile's
 * its own, two that meet would not agree where the gas on their edge is, and the picture would come apart along straight lines as you move.
 */
export function joined(tiles: Tile[]): Tile[] {
  if (tiles.length < 54 || tiles[0].plane !== 0 || tiles[0].much === undefined) return tiles;
  const n = ROUND_KNOTS;
  let [all, weight] = [0, 0];
  for (const t of tiles) for (let k = 0; k < n * n; k += 1) { all += t.near[k]; weight += (t.much as Float32Array)[k]; }
  const middling = weight > 0 ? all / weight : 0;
  let s = tiles.map((t) => Float32Array.from(t.near, (v) => v + middling * 1e-3));
  let m = tiles.map((t) => Float32Array.from(t.much as Float32Array, (v) => v + 1e-3));
  // (Each has its own: one with few dots has a wider rim, `within`.)
  const steps = tiles.map((t) => t.wide / (n - 1));
  for (let turn = 0; turn < 3; turn += 1) {
    const s2 = s.map(() => new Float32Array(n * n));
    const m2 = s.map(() => new Float32Array(n * n));
    tiles.forEach((t, at) => {
      const step = steps[at];
      for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) {
        for (let y = -1; y <= 1; y += 1) for (let x = -1; x <= 1; x += 1) {
          const [a, b] = [t.left + (i + x) * step, t.low + (j + y) * step];
          const [dx, dy, dz] = [t.nx + t.rx * a + t.ux * b, t.ny + t.ry * a + t.uy * b, t.nz + t.rz * a + t.uz * b];
          const to = tileAt(tiles, dx, dy, dz);
          const o = tiles[to];
          const ahead = dx * o.nx + dy * o.ny + dz * o.nz;
          const p = Math.max(0, Math.min(n - 1, Math.round(((dx * o.rx + dy * o.ry + dz * o.rz) / ahead - o.left) / steps[to])));
          const q = Math.max(0, Math.min(n - 1, Math.round(((dx * o.ux + dy * o.uy + dz * o.uz) / ahead - o.low) / steps[to])));
          const by = (x === 0 ? 2 : 1) * (y === 0 ? 2 : 1);
          s2[at][j * n + i] += by * s[to][q * n + p];
          m2[at][j * n + i] += by * m[to][q * n + p];
        }
      }
    });
    [s, m] = [s2, m2];
  }
  // (Kept as the others are: one over how far off ALONG THE WAY THE TILE FACES.)
  return tiles.map(({ much: _, ...t }, at) => ({ ...t, near: Float32Array.from({ length: n * n }, (_v, k) => { const [a, b] = [t.left + (k % n) * steps[at], t.low + Math.floor(k / n) * steps[at]]; return (s[at][k] / m[at][k]) * Math.sqrt(1 + a * a + b * b); }) }));
}

/** The one tile a nebula is seen in from outside, from (ex, ey, ez): as many dots across as `dots`. */
export function outside(ex: number, ey: number, ez: number, dots: number): Frame {
  const off = Math.sqrt(ex * ex + ey * ey + ez * ez);
  const [nx, ny, nz] = [-ex / off, -ey / off, -ez / off];
  // (Level with the galaxy, as the camera is; straight above it any way will do.)
  const flat = Math.hypot(nx, nz);
  const [rx, rz] = flat > 1e-4 ? [nz / flat, -nx / flat] : [1, 0];
  const [ux, uy, uz] = [ny * rz, nz * rx - nx * rz, -ny * rx];
  const half = BALL / Math.sqrt(off * off - BALL * BALL);
  return { nx, ny, nz, rx, ry: 0, rz, ux, uy, uz, plane: off, left: -half, low: -half, wide: 2 * half, high: 2 * half, w: dots, h: dots };
}
/** How far from its middle anything of a nebula is (its block goes from -1 to 1). */
export const BALL = 0.98;

/** The six ways of a cube round you: which way each faces, its right and its up. */
const WAYS = [
  [0, 0, 1, 1, 0, 0, 0, 1, 0],
  [0, 0, -1, -1, 0, 0, 0, 1, 0],
  [1, 0, 0, 0, 0, -1, 0, 1, 0],
  [-1, 0, 0, 0, 0, 1, 0, 1, 0],
  [0, 1, 0, 1, 0, 0, 0, 0, -1],
  [0, -1, 0, 1, 0, 0, 0, 0, 1],
] as const;
/**
 * The 54 tiles it is seen in from within, `dots(way)` across each (the way of its middle, a unit one), and one dot more all round: wide dots run into each other as they are laid (`lay`, up to half a dot
 * aside), and at a tile's edge there was nothing to run into, so in a soft picture each edge was a straight line across the sky.
 */
export function within(dots: (x: number, y: number, z: number) => number): Frame[] {
  const out: Frame[] = [];
  for (const [nx, ny, nz, rx, ry, rz, ux, uy, uz] of WAYS) {
    for (const low of [-1, -1 / 3, 1 / 3]) {
      for (const left of [-1, -1 / 3, 1 / 3]) {
        const [a, b] = [left + 1 / 3, low + 1 / 3];
        const long = 1 / Math.sqrt(1 + a * a + b * b);
        const n = dots((nx + rx * a + ux * b) * long, (ny + ry * a + uy * b) * long, (nz + rz * a + uz * b) * long);
        const rim = 2 / 3 / n;
        out.push({ nx, ny, nz, rx, ry, rz, ux, uy, uz, plane: 0, left: left - rim, low: low - rim, wide: 2 / 3 + 2 * rim, high: 2 / 3 + 2 * rim, w: n + 2, h: n + 2 });
      }
    }
  }
  return out;
}
/** How far from its middle a corner of one of those is, at the most (radians). */
export const TILE_REACH = 0.44;

/* ------------------------------------------------------------------ the page's side */

/** Where a cell falls between two tones, and whether dust hides what is behind it (0 to 255, four cells by four). */
const BAYER = Uint8Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (n) => Math.round((n + 0.5) * 16));
/** Which of several pictures a cell shows, and how far aside it reads one coarser than the cells: noise with no pattern to it, 64 cells by 64. */
const SPREAD = 64;
const scatter = <T extends Uint8Array | Int8Array>(into: T, seed: number, less: number): T => {
  // Random numbers, each made to stand off from those beside it (what they have in common with them is taken out, three times over), then put in order: so every value is as common as any other, and none clump.
  const random = seeded(seed);
  let v = Float64Array.from({ length: into.length }, random);
  const last = SPREAD - 1;
  const order = Uint16Array.from(into, (_, n) => n);
  for (let turn = 0; turn < 3; turn += 1) {
    const was = v;
    v = was.map((own, n) => {
      const [i, j] = [n & last, n >> 6];
      let round = 0;
      for (let y = -2; y <= 2; y += 1) for (let x = -2; x <= 2; x += 1) round += was[(((j + y) & last) << 6) + ((i + x) & last)] * Math.exp(-(x * x + y * y) / 2.4);
      return own - round / 7.2;
    });
    order.sort((a, b) => v[a] - v[b]);
    order.forEach((n, at) => (v[n] = at / into.length));
  }
  for (let n = 0; n < into.length; n += 1) into[n] = Math.floor(v[n] * 256) - less;
  return into;
};
const WHICH = scatter(new Uint8Array(SPREAD * SPREAD), 11, 0);
const ASIDE_X = scatter(new Int8Array(SPREAD * SPREAD), 47, 128);
const ASIDE_Y = scatter(new Int8Array(SPREAD * SPREAD), 83, 128);
/** Cells between two places worked out exactly along a row (between them, evenly: less than a tenth of a dot out). Places are whole numbers, `FINE` to a dot. */
const RUN = 16;
const FINE = 65536;

/** The camera as `lay` reads it: where it is in the block's places, how it is turned, how many cells to a tangent of 1. */
export type From = { x: number; y: number; z: number; fx: number; fy: number; fz: number; rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; focal: number };

/**
 * ONE BUILD FOR EVERY EYE AND EVERY TILE THAT IS LAID. The browser makes `lay` and all it calls quick for the builds of the objects it has seen; one of another build, and it throws all of that away in the middle of a picture. The first time the sky round you was laid
 * (the page's own camera for an eye, tiles of whole numbers where others have fractions) one picture took two to three times as long: 50 ms on a laptop (2026-12-25). So whatever comes in is copied into one of these. Every number is a fraction first, and is kept as one.
 */
export class Stand implements From {
  x: number; y: number; z: number; fx: number; fy: number; fz: number; rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; focal: number;
  constructor() {
    this.x = 0.5; this.y = 0.5; this.z = 0.5;
    this.fx = 0.5; this.fy = 0.5; this.fz = 0.5;
    this.rx = 0.5; this.ry = 0.5; this.rz = 0.5;
    this.ux = 0.5; this.uy = 0.5; this.uz = 0.5;
    this.focal = 0.5;
  }
  as(c: From): this {
    this.x = c.x; this.y = c.y; this.z = c.z;
    this.fx = c.fx; this.fy = c.fy; this.fz = c.fz;
    this.rx = c.rx; this.ry = c.ry; this.rz = c.rz;
    this.ux = c.ux; this.uy = c.uy; this.uz = c.uz;
    this.focal = c.focal;
    return this;
  }
}
export class Piece implements Tile {
  nx: number; ny: number; nz: number; rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; plane: number; left: number; low: number; wide: number; high: number; w: number; h: number; kw: number; kh: number;
  under: Int32Array; over: Int32Array; near: Float32Array; levels: readonly Level[] | undefined;
  constructor(t: Tile, near = t.near) {
    this.nx = 0.5; this.ny = 0.5; this.nz = 0.5;
    this.rx = 0.5; this.ry = 0.5; this.rz = 0.5;
    this.ux = 0.5; this.uy = 0.5; this.uz = 0.5;
    this.plane = 0.5; this.left = 0.5; this.low = 0.5; this.wide = 0.5; this.high = 0.5;
    this.w = t.w; this.h = t.h; this.kw = t.kw; this.kh = t.kh;
    this.under = t.under; this.over = t.over; this.near = near; this.levels = near === t.near ? t.levels : undefined;
    this.nx = t.nx; this.ny = t.ny; this.nz = t.nz;
    this.rx = t.rx; this.ry = t.ry; this.rz = t.rz;
    this.ux = t.ux; this.uy = t.uy; this.uz = t.uz;
    this.plane = t.plane; this.left = t.left; this.low = t.low; this.wide = t.wide; this.high = t.high;
  }
}

/** A number that has no part in common with how many dots a tile has, so its multiples go once to every dot, in no order the eye finds. */
const HOP = 7919;
/** Turns so many of a tile's dots (the `from`th to the `to`th, in an order of its own) into another's in the same frame: one age into the next, a few dots a picture. */
export function turnInto(a: Tile, b: Tile, from: number, to: number): void {
  const all = a.over.length;
  for (let k = from; k < to; k += 1) {
    const o = (k * HOP) % all;
    a.under[o] = b.under[o];
    a.over[o] = b.over[o];
  }
}

/**
 * THE ORDER A PICTURE'S DOTS GO IN from one light to another: 64 dots by 64 in runs of so many side by side, each by its first. Eight times round, every time one run of every row, the rows and the runs of each in an order of their own: so no part of a picture is ahead of another,
 * and no row. In runs, for a dot at a time each lay somewhere else in memory: 5,700 of them took half a millisecond a picture, 90 ns each, nearly all of it waiting (2026-12-25; in runs a third of that).
 */
const RUN_OF = 8;
const RUNS = ((): Uint16Array => {
  const random = seeded(29);
  const shuffled = (n: number): number[] => {
    const out = Array.from({ length: n }, (_, k) => k);
    for (let k = n - 1; k > 0; k -= 1) {
      const o = Math.floor(random() * (k + 1));
      [out[k], out[o]] = [out[o], out[k]];
    }
    return out;
  };
  const each = Array.from({ length: SPREAD }, () => shuffled(SPREAD / RUN_OF));
  const out: number[] = [];
  for (let turn = 0; turn < SPREAD / RUN_OF; turn += 1) for (const y of shuffled(SPREAD)) out.push(y * SPREAD + each[y][turn] * RUN_OF);
  return Uint16Array.from(out);
})();
/**
 * ...BUT A COARSE PICTURE'S DOTS GO ONE BY ONE. Its dots are some five cells wide, so a run of them was a level bar forty cells long, each at another light than the one above it: close to a dead sun the red gas stood in level bands (2026-12-25; neither the
 * bending nor the cloud's own shape). A tile of up to 64 dots lies whole in the quickest memory, so there is no waiting in any order.
 * In small steps a small change is less than half a tone each time: rounded, it stood still while the great ones went on, and the red gas went grey. So they are rounded up or down by chance, each as often as it takes (`fair`).
 * `finer`: so many times the steps (0: in runs). No more than once: one kept ready catches up a fiftieth of its way in a picture, and with four times the steps that was 1.5 ms of the dearest pictures on the way in (NEBULA BODY, 2026-12-25).
 */
export const COARSE = { finer: 1 };
/** (The order of its dots, for each size there is: only those it has, so nothing is passed over on the way.) */
const orders = new Map<number, Uint16Array>();
function dotsOf(w: number, h: number): Uint16Array {
  let mine = orders.get(w * 256 + h);
  if (mine === undefined) {
    const which = (o: number): number => WHICH[Math.floor(o / w) * SPREAD + (o % w)];
    orders.set(w * 256 + h, (mine = Uint16Array.from(Array.from({ length: w * h }, (_, o) => o).sort((a, b) => which(a) - which(b) || a - b))));
  }
  return mine;
}
/** One ink on its way to another, by so many 65536ths of what is left of it. (None is the page's own ground on the way, and none again only at the end. Plain numbers: a picture made ready some ticks ago is brought to its hour in one go, every dot of it.) */
function nearer(from: number, to: number, by: number, ground: number, half = 32768): number {
  if (from === to || by >= 65536) return to;
  const none = (from & 0xffffff) === 0;
  const ends = (to & 0xffffff) === 0;
  if (none && ends) return from;
  const p = none ? ground : from;
  const q = ends ? ground : to;
  const r = p & 255;
  const g = (p >>> 8) & 255;
  const b = (p >>> 16) & 255;
  const a = from >>> 24;
  return (r + ((((q & 255) - r) * by + half) >> 16)) | ((g + ((((q >>> 8) & 255) - g) * by + half >> 16)) << 8) | ((b + ((((q >>> 16) & 255) - b) * by + half >> 16)) << 16) | ((a + (((to >>> 24) - a) * by + half >> 16)) << 24);
}
/** `turnSlowly` for a coarse tile. (Those that have as many rounds behind them lie side by side in the order, in three stretches at most: what is the same for all of one is reckoned once.) */
function dotByDot({ w, h, under, over }: Tile, { under: underTo, over: overTo }: Tile, rounds: number, from: number, to: number, ground: number): void {
  const order = dotsOf(w, h);
  const all = order.length;
  const u = Math.floor(from * rounds * all);
  const v = to >= 1 ? rounds * all : Math.floor(to * rounds * all);
  const [was, is] = [u % all, v % all];
  const [low, high] = [Math.min(was, is), Math.max(was, is)];
  for (let part = 0; part < 3; part += 1) {
    const first = part === 0 ? 0 : part === 1 ? low : high;
    const last = part === 0 ? low : part === 1 ? high : all;
    const did = Math.floor(u / all) + (first < was ? 1 : 0);
    const does = Math.floor(v / all) + (first < is ? 1 : 0);
    if (last <= first || does <= did) continue;
    const by = Math.round((65536 * (does - did)) / (rounds - did));
    for (let k = first; k < last; k += 1) {
      const o = order[k];
      const fair = (k * 40503 + does * 25717) & 0xffff;
      under[o] = nearer(under[o], underTo[o], by, ground, fair);
      over[o] = nearer(over[o], overTo[o], by, ground, fair);
    }
    PAINTED.turned += last - first;
  }
}
/**
 * As `turnInto`, where the two are far apart (a dying sun's light, some ticks on): every dot goes there in `steps` steps, one a round, and never all at once, or half a picture stood at the old light and half at the new, in stripes (2026-12-25).
 * `from`, `to`: how much of all the rounds is done and is to be done, 0 to 1. What a dot has become is where it goes on from, so nothing is kept beside it, and it must be told truly how far it has come.
 */
export function turnSlowly(a: Tile, b: Tile, steps: number, from: number, to: number, ground: number): void {
  if (COARSE.finer > 0 && a.w <= SPREAD && a.h <= SPREAD) return dotByDot(a, b, steps * COARSE.finer, from, to, ground);
  const rounds = steps;
  const all = RUNS.length;
  const [u, v] = [Math.floor(from * rounds * all), to >= 1 ? rounds * all : Math.floor(to * rounds * all)];
  let turned = 0;
  const { w, h, under, over } = a;
  const { under: underTo, over: overTo } = b;
  for (let n = v - u >= all ? 0 : u, last = v - u >= all ? all : v; n < last; n += 1) {
    const k = n % all;
    // (How many rounds this one has behind it, then and now.)
    const [did, does] = [Math.max(0, Math.ceil((u - k) / all)), Math.max(0, Math.ceil((v - k) / all))];
    if (does <= did) continue;
    const by = Math.round((65536 * (does - did)) / (rounds - did));
    for (let y = Math.floor(RUNS[k] / SPREAD); y < h; y += SPREAD) for (let x = RUNS[k] % SPREAD; x < w; x += SPREAD) {
      const end = y * w + Math.min(w, x + RUN_OF);
      for (let o = y * w + x; o < end; o += 1) {
        under[o] = nearer(under[o], underTo[o], by, ground);
        over[o] = nearer(over[o], overTo[o], by, ground);
      }
      turned += end - y * w - x;
    }
  }
  PAINTED.turned += turned;
}

/** How a picture is laid: how much of its light and of what it hides is left (1: all), over which ground; `big` 1: in dots two cells wide and high (rows drawn double). */
export type Laid = { /** Its dust thins what is behind it by a scatter with no pattern in it, and reddens some of what it lets through: the glow of a galaxy is a pattern of dots itself, and by another as even as that whole rows of it went at once, in steps. */ readonly scattered?: boolean;  readonly light: number; readonly hides: number; readonly ground: number; readonly big: 0 | 1; /** Light fainter than this (of 255) is none: dust is seen by what it hides alone. */ readonly floor?: number; /** You stand in the cloud it is of: there is gas whichever way you look. */ readonly full?: boolean };
const AS_IT_IS: Laid = { light: 1, hides: 1, ground: 0, big: 0 };
/** On a sheet's cell: dust stands there, and hides what is behind it whatever that is; or lets it through, reddened; and both. */
export const VEIL = 0x01000000;
const REDS = 0x02000000;
const MARKS = VEIL | REDS;
/* ------------------------------------------------------------------ laid as a body: every dot where its own gas is */

/** Which of the 54 round you a way is in (the order `within` makes them in); a picture from outside is one tile. */
function tileAt(tiles: readonly Tile[], x: number, y: number, z: number): number {
  if (tiles[0].plane !== 0) return 0;
  const ax = x < 0 ? -x : x;
  const ay = y < 0 ? -y : y;
  const az = z < 0 ? -z : z;
  const face = az >= ax && az >= ay ? (z > 0 ? 0 : 9) : ax >= ay ? (x > 0 ? 18 : 27) : y > 0 ? 36 : 45;
  const t = tiles[face];
  const third = (x * t.nx + y * t.ny + z * t.nz) / 3;
  const a = x * t.rx + y * t.ry + z * t.rz;
  const b = x * t.ux + y * t.uy + z * t.uz;
  return face + (b < -third ? 0 : b < third ? 3 : 6) + (a < -third ? 0 : a < third ? 1 : 2);
}
function nearAt(t: Tile, u: number, v: number): number {
  const w = t.kw;
  let x = (u / t.w) * (w - 1);
  let y = (v / t.h) * (t.kh - 1);
  x = x < 0 ? 0 : x > w - 1.001 ? w - 1.001 : x;
  y = y < 0 ? 0 : y > t.kh - 1.001 ? t.kh - 1.001 : y;
  const i = x | 0;
  const j = y | 0;
  const f = x - i;
  const o = j * w + i;
  const n = t.near;
  const top = n[o] + (n[o + 1] - n[o]) * f;
  return top + (n[o + w] + (n[o + w + 1] - n[o + w]) * f - top) * (y - j);
}
/** The place of a cell in the kept picture, as `placed` leaves it: which tile (-1: none), and how far across and up it, in dots. */
let putK = -1;
/**
 * NO LOOSE NUMBERS. Every fraction handed from one of these to another, or kept in a name of the file, was a small object of its own: a gigabyte of them in the seventeen seconds of one way out of a cloud (by the engine's own count in Node; in a browser clearing them away was no more than a hundredth of the long pictures' time, so it is no cure for those)
 * (the engine's own count, 2026-12-25). So they lie in these: `PUT`: how far across and up it is, in dots; `AT`: the cell asked for, from the middle of the screen; `WAY`: the way looked; `LINE`: where a run begins in its tile, and how far it goes a cell.
 */
const PUT = new Float64Array(2);
const AT = new Float64Array(2);
const WAY = new Float64Array(3);
const LINE = new Float64Array(4);
/** Gas you are now nearer to than this share of what it was off is gone by; and how unlike (a share) a line's place and the gas's own may be for them to meet. */
const PASSED = 0.3;
const MISSES = 0.3;
/** The same two for a picture from outside, in the cloud's own size. */
const BY = 0.08;
const ASIDE = 0.6;
const flight = { Dx: 0.5, Dy: 0.5, Dz: 0.5, focal: 0.5, full: false };
/** From where the picture was looked at (ex, ey, ez) to the eye. */
function fly(c: From, ex: number, ey: number, ez: number, full: boolean): void {
  flight.Dx = c.x - ex;
  flight.Dy = c.y - ey;
  flight.Dz = c.z - ez;
  flight.focal = c.focal;
  flight.full = full;
}
/**
 * A PICTURE IS BENT NO FARTHER THAN IT STAYS WHOLE. Laid as seen from too far off the place it was looked at from, its near folds run over its far ones, and what lay behind them it never saw: it ran like wax, and tore in straight-edged holes (live from 2026-12-24
 * till 25; SHIPPER). So past `from` it goes along less and less, and never past `to`: whole, and a little old, till a new one has come, however late that is. `aside`: of a cloud from outside, how far round it (radians); its place and its size on the
 * screen are right all the same. `near`: how near its middle (its own
 * sizes), and nearer than that it only grows: its near folds would pass you, and it knows nothing of what is behind them. `within`: of the sky round you, how far off, as a share of how far off its gas is on the whole.
 */
export const BENDS = { aside: [0.26, 0.42], near: [1.25, 1.08], within: [0.35, 0.6] };
const eased = (much: number, [from, to]: readonly number[]): number => (much <= from ? much : to - (to - from) * Math.exp(-(much - from) / (to - from)));
/** How far off the gas of a picture round you is, on the whole. */
const depths = new WeakMap<readonly Tile[], number>();
function depthOf(tiles: readonly Tile[]): number {
  let mine = depths.get(tiles);
  if (mine === undefined) {
    let [all, n] = [0, 0];
    for (const t of tiles) for (const v of t.near) if (v > 0) [all, n] = [all + 1 / v, n + 1];
    depths.set(tiles, (mine = n > 0 ? all / n : Infinity));
  }
  return mine;
}
type Bent = { c: From | null; x: number; y: number; z: number; fx: number; fy: number; fz: number; rx: number; ry: number; ux: number; uy: number; focal: number; ex: number; ey: number; ez: number; as: From | null };
/** (One for each picture: the suns behind two of them ask now the one and now the other, some five hundred times a picture.) */
const bents = new WeakMap<readonly Tile[], Bent>();
/** Where a picture looked at from (ex, ey, ez) is laid as seen from, for one who is at `c`: there, as long as it can be bent so far. (Kept for the rows of one picture. `c` is one object filled anew each picture, so its tilt and its focal length are asked for too.) */
function asFrom(c: From, tiles: readonly Tile[], ex: number, ey: number, ez: number): From {
  let last = bents.get(tiles);
  if (last === undefined) bents.set(tiles, (last = { c: null, x: NaN, y: NaN, z: NaN, fx: NaN, fy: NaN, fz: NaN, rx: NaN, ry: NaN, ux: NaN, uy: NaN, focal: NaN, ex: NaN, ey: NaN, ez: NaN, as: null }));
  if (last.as !== null && last.c === c && last.x === c.x && last.y === c.y && last.z === c.z && last.fx === c.fx && last.fy === c.fy && last.fz === c.fz && last.rx === c.rx && last.ry === c.ry && last.ux === c.ux && last.uy === c.uy && last.focal === c.focal && last.ex === ex && last.ey === ey && last.ez === ez) return last.as;
  Object.assign(last, { c, x: c.x, y: c.y, z: c.z, fx: c.fx, fy: c.fy, fz: c.fz, rx: c.rx, ry: c.ry, ux: c.ux, uy: c.uy, focal: c.focal, ex, ey, ez, as: bentAs(c, tiles, ex, ey, ez) });
  return last.as as unknown as From;
}
function bentAs(at: From, tiles: readonly Tile[], ex: number, ey: number, ez: number): From {
  let c = at;
  if (tiles[0].plane === 0) {
    const [dx, dy, dz] = [c.x - ex, c.y - ey, c.z - ez];
    const off = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const deep = depthOf(tiles);
    if (!(off > BENDS.within[0] * deep)) return c;
    const by = (eased(off / deep, BENDS.within) * deep) / off;
    return Object.assign(new Stand().as(c), { x: ex + dx * by, y: ey + dy * by, z: ez + dz * by });
  }
  let p = Math.sqrt(c.x * c.x + c.y * c.y + c.z * c.z);
  const q = Math.sqrt(ex * ex + ey * ey + ez * ez);
  const [far, least] = BENDS.near;
  if (p < far && p > 1e-6) {
    const as = least + (far - least) * Math.exp((p - far) / (far - least));
    c = Object.assign(new Stand().as(c), { x: (c.x * as) / p, y: (c.y * as) / p, z: (c.z * as) / p, focal: (c.focal * as) / p });
    p = as;
  }
  // (The cloud turned under your eye, so far as you have gone round it more than that.)
  const round = Math.acos(Math.max(-1, Math.min(1, (c.x * ex + c.y * ey + c.z * ez) / Math.max(1e-9, p * q))));
  if (!(round > BENDS.aside[0])) return c;
  let [nx, ny, nz] = [c.y * ez - c.z * ey, c.z * ex - c.x * ez, c.x * ey - c.y * ex];
  // (Right opposite: any way round is as good.)
  if (Math.hypot(nx, ny, nz) < 1e-6 * p * q) [nx, ny, nz] = Math.abs(c.y) < 0.9 * p ? [c.z, 0, -c.x] : [0, -c.z, c.y];
  const l = 1 / Math.hypot(nx, ny, nz);
  [nx, ny, nz] = [nx * l, ny * l, nz * l];
  const turn = round - eased(round, BENDS.aside);
  const [s, k] = [Math.sin(turn), Math.cos(turn)];
  const to = (x: number, y: number, z: number): [number, number, number] => {
    const on = (nx * x + ny * y + nz * z) * (1 - k);
    return [x * k + (ny * z - nz * y) * s + nx * on, y * k + (nz * x - nx * z) * s + ny * on, z * k + (nx * y - ny * x) * s + nz * on];
  };
  const [[x, y, z], [fx, fy, fz], [rx, ry, rz], [ux, uy, uz]] = [to(c.x, c.y, c.z), to(c.fx, c.fy, c.fz), to(c.rx, c.ry, c.rz), to(c.ux, c.uy, c.uz)];
  return Object.assign(new Stand().as(c), { x, y, z, fx, fy, fz, rx, ry, rz, ux, uy, uz });
}
/**
 * ...AND KEEPS ITS SHAPE IN EVERY CORNER. Where a near fold meets a far one, the one goes along much farther than the other as you move: the patch between them was blown up and its rim squeezed, and the gas stood in boxes with bright rims (SHIPPER's flights, 2026-12-25;
 * stopping farther off hardly helped). How far a place is drawn out is how steep its depths are there, times how far it is moved: so a picture that is moved so far that any place of it would be drawn out by more than `most` has its depths made as
 * much smoother as that takes, and no more. Its dots stay as sharp as they are: only how they are moved is smoother. Seen from where it was made, it is what it was.
 */
export const STEEP = { most: 0.5 };
type Level = { near: Float32Array; /** How steep it is at each knot, by a tangent of 1. */ steep: Float32Array; /** Of each `PATCH` by `PATCH` of them: the steepest, and the least and the most of their depths. */ top: Int32Array; low: Float32Array; high: Float32Array };
const PATCH = 8;
type Steadied = { levels: Level[]; x: number; y: number; z: number; tiles: readonly Tile[]; own: Tile[] };
const steadied = new WeakMap<readonly Tile[], Steadied>();
/** A picture's depths, each time twice as widely smoothed as the last (the first: as they are). */
const WIDEST = 8;
const SMOOTHEST = 4;
/** (How many of those were made, all told: the checks read how many come in one picture.) */
export const LEVELS = { made: 0 };
function levelAt(t: Tile, levels: Level[], n: number): Level {
  const { kw, kh } = t;
  while (levels.length <= n) {
    LEVELS.made += 1;
    let near = levels.length === 0 ? t.near : levels[levels.length - 1].near;
    if (levels.length > 0) {
      const step = 2 ** (levels.length - 1);
      const across = new Float32Array(near.length);
      for (let j = 0; j < kh; j += 1) for (let i = 0; i < kw; i += 1) across[j * kw + i] = (near[j * kw + Math.max(0, i - step)] + 2 * near[j * kw + i] + near[j * kw + Math.min(kw - 1, i + step)]) / 4;
      near = new Float32Array(near.length);
      for (let j = 0; j < kh; j += 1) for (let i = 0; i < kw; i += 1) near[j * kw + i] = (across[Math.max(0, j - step) * kw + i] + 2 * across[j * kw + i] + across[Math.min(kh - 1, j + step) * kw + i]) / 4;
    }
    const [pw, ph] = [Math.ceil(kw / PATCH), Math.ceil(kh / PATCH)];
    const steep = new Float32Array(near.length);
    const top = new Int32Array(pw * ph).fill(-1);
    const low = new Float32Array(pw * ph).fill(Infinity);
    const high = new Float32Array(pw * ph).fill(-Infinity);
    const [a, b] = [(kw - 1) / t.wide, (kh - 1) / t.high];
    for (let j = 0; j < kh; j += 1) {
      for (let i = 0; i < kw; i += 1) {
        const at = j * kw + i;
        const right = (i < kw - 1 ? near[at + 1] - near[at] : near[at] - near[at - 1]) * a;
        const up = (j < kh - 1 ? near[at + kw] - near[at] : near[at] - near[at - kw]) * b;
        steep[at] = Math.sqrt(right * right + up * up);
        const p = ((j / PATCH) | 0) * pw + ((i / PATCH) | 0);
        if (top[p] < 0 || steep[at] > steep[top[p]]) top[p] = at;
        if (near[at] < low[p]) low[p] = near[at];
        if (near[at] > high[p]) high[p] = near[at];
      }
    }
    levels.push({ near, steep, top, low, high });
  }
  return levels[n];
}
/** The farthest anything of depths from `n0` to `n1` between `u0` and `u1` across can go, moved by `d` across and `dz` ahead: at one of the four corners, for between them it goes one way only. */
function farthest(d: number, dz: number, u0: number, u1: number, n0: number, n1: number): number {
  if (1 - dz * n1 < BY || 1 - dz * n0 < BY) return Infinity;
  const a = (dz * (u0 - d * n0)) / (1 - dz * n0) - d;
  const b = (dz * (u1 - d * n0)) / (1 - dz * n0) - d;
  const e = (dz * (u0 - d * n1)) / (1 - dz * n1) - d;
  const f = (dz * (u1 - d * n1)) / (1 - dz * n1) - d;
  return Math.max(Math.abs(a), Math.abs(b), Math.abs(e), Math.abs(f));
}
/**
 * The most any place of it is drawn out, moved by (dx, dy, dz) in its own right, up and ahead. The steepest knot of each patch first; then only the patches that by their depths and their place could hold a greater one are gone over, knot by knot: the same number as with every knot asked
 * (some 15,000 of them, five times a picture: 2 ms of the dearest pictures on the way in, 2026-12-25).
 */
function drawnOut(t: Tile, { near, steep, top, low, high }: Level, dx: number, dy: number, dz: number): number {
  const { kw, kh } = t;
  const outAt = (i: number, j: number): number => {
    const at = j * kw + i;
    const n = near[at];
    const left = 1 / Math.max(BY, 1 - dz * n);
    const x = dz * (t.left + (i / (kw - 1)) * t.wide - dx * n) * left - dx;
    const y = dz * (t.low + (j / (kh - 1)) * t.high - dy * n) * left - dy;
    return steep[at] * steep[at] * (x * x + y * y);
  };
  const pw = Math.ceil(kw / PATCH);
  let most = 0;
  for (let p = 0; p < top.length; p += 1) most = Math.max(most, outAt(top[p] % kw, (top[p] / kw) | 0));
  for (let p = 0; p < top.length; p += 1) {
    const [i0, j0] = [(p % pw) * PATCH, ((p / pw) | 0) * PATCH];
    const [i1, j1] = [Math.min(kw, i0 + PATCH) - 1, Math.min(kh, j0 + PATCH) - 1];
    const x = farthest(dx, dz, t.left + (i0 / (kw - 1)) * t.wide, t.left + (i1 / (kw - 1)) * t.wide, low[p], high[p]);
    const y = farthest(dy, dz, t.low + (j0 / (kh - 1)) * t.high, t.low + (j1 / (kh - 1)) * t.high, low[p], high[p]);
    // (A hair more, for what is rounded.)
    if (steep[top[p]] * steep[top[p]] * (x * x + y * y) * 1.0001 <= most) continue;
    for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) most = Math.max(most, outAt(i, j));
  }
  return Math.sqrt(most);
}
function steadiedOf(tiles: readonly Tile[]): Steadied {
  let mine = steadied.get(tiles);
  // (Its own levels, if they are of these depths. Without any they are made as they are wanted.)
  const its = tiles[0].levels;
  if (mine === undefined) steadied.set(tiles, (mine = { levels: its !== undefined && its[0].near === tiles[0].near ? [...its] : [], x: NaN, y: NaN, z: NaN, tiles, own: [] }));
  return mine;
}
function steady(c: From, tiles: readonly Tile[], ex: number, ey: number, ez: number): readonly Tile[] {
  const t = tiles[0];
  if (t.plane === 0 || t.kw < 2 || t.kh < 2) return tiles;
  const [x, y, z] = [c.x - ex, c.y - ey, c.z - ez];
  const mine = steadiedOf(tiles);
  if (mine.x === x && mine.y === y && mine.z === z) return mine.tiles;
  Object.assign(mine, { x, y, z, tiles });
  const [dx, dy, dz] = [x * t.rx + y * t.ry + z * t.rz, x * t.ux + y * t.uy + z * t.uz, x * t.nx + y * t.ny + z * t.nz];
  let last = drawnOut(t, levelAt(t, mine.levels, 0), dx, dy, dz);
  if (last <= STEEP.most) return tiles;
  // (Between two of them as far as it takes, so it comes on as slowly as you move.)
  let n = 1;
  let now = last;
  for (; 2 ** (n - 1) <= WIDEST; n += 1) {
    now = drawnOut(t, levelAt(t, mine.levels, n), dx, dy, dz);
    if (now <= STEEP.most) break;
    last = now;
  }
  if (mine.own.length === 0) mine.own = [new Piece(t, new Float32Array(t.near.length))];
  const to = mine.own[0].near;
  if (now <= STEEP.most) {
    const [a, b] = [mine.levels[n - 1].near, mine.levels[n].near];
    const part = (last - STEEP.most) / Math.max(1e-9, last - now);
    for (let k = 0; k < to.length; k += 1) to[k] = a[k] + (b[k] - a[k]) * part;
  } else {
    // (Smooth as it is, still too steep for so long a way: less depth in it.)
    const { near } = mine.levels[n - 1];
    const middling = near.reduce((sum, v) => sum + v, 0) / near.length;
    for (let k = 0; k < to.length; k += 1) to[k] = middling + ((near[k] - middling) * STEEP.most) / now;
  }
  mine.tiles = mine.own;
  return mine.own;
}
/** The way itself, as it was seen from where the picture round you was looked at. */
function asSeen(tiles: readonly Tile[]): void {
  const dx = WAY[0];
  const dy = WAY[1];
  const dz = WAY[2];
  putK = tileAt(tiles, dx, dy, dz);
  const t = tiles[putK];
  const on = dx * t.nx + dy * t.ny + dz * t.nz;
  PUT[0] = (((dx * t.rx + dy * t.ry + dz * t.rz) / on - t.left) / t.wide) * t.w;
  PUT[1] = (((dx * t.ux + dy * t.uy + dz * t.uz) / on - t.low) / t.high) * t.h;
}
/**
 * The same for one who stands in the cloud: there is gas whichever way you look, so every way has an answer, and two ways side by side have two that lie side by side. (Three steps, each a smooth one: where
 * the way meets a ball as large as the gas was off that way. With a rule for what is near and another for what is gone by, the picture cracked along the line between them as it grew old.)
 */
function placedWithin(tiles: readonly Tile[]): void {
  const dx = WAY[0];
  const dy = WAY[1];
  const dz = WAY[2];
  const { Dx, Dy, Dz } = flight;
  const by = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
  const [ux, uy, uz] = [dx * by, dy * by, dz * by];
  const on = Dx * ux + Dy * uy + Dz * uz;
  const aside = Dx * Dx + Dy * Dy + Dz * Dz - on * on;
  let [x, y, z] = [ux, uy, uz];
  for (let turn = 0; ; turn += 1) {
    const k = tileAt(tiles, x, y, z);
    const t = tiles[k];
    const ahead = x * t.nx + y * t.ny + z * t.nz;
    const u = (((x * t.rx + y * t.ry + z * t.rz) / ahead - t.left) / t.wide) * t.w;
    const v = (((x * t.ux + y * t.uy + z * t.uz) / ahead - t.low) / t.high) * t.h;
    const near = turn < 3 ? nearAt(t, u, v) : 0;
    if (near <= 0) {
      putK = k;
      PUT[0] = u;
      PUT[1] = v;
      return;
    }
    const far = Math.sqrt(x * x + y * y + z * z) / (ahead * near);
    const s = Math.max(PASSED * far, Math.sqrt(Math.max(0, far * far - aside)) - on);
    x = Dx + ux * s;
    y = Dy + uy * s;
    z = Dz + uz * s;
  }
}
/** (For the cell in `AT`.) */
function placed(c: From, tiles: readonly Tile[]): void {
  const a = AT[0];
  const b = AT[1];
  const { Dx, Dy, Dz, focal } = flight;
  const dx = c.fx * focal + c.rx * a + c.ux * b;
  const dy = c.fy * focal + c.ry * a + c.uy * b;
  const dz = c.fz * focal + c.rz * a + c.uz * b;
  let x = dx;
  let y = dy;
  let z = dz;
  putK = -1;
  const flat = tiles[0].plane === 0;
  WAY[0] = dx;
  WAY[1] = dy;
  WAY[2] = dz;
  if (flat && flight.full) return placedWithin(tiles);
  // (Hardly moved since: every way is a good one.)
  const still = Dx * Dx + Dy * Dy + Dz * Dz;
  if (!flat) {
    // (From outside: first as if all of it stood in the plane through its middle.)
    const t = tiles[0];
    const along = dx * t.nx + dy * t.ny + dz * t.nz;
    const far = t.plane - (Dx * t.nx + Dy * t.ny + Dz * t.nz);
    if (along <= 0 || far <= 0) return;
    const s = far / along;
    x = Dx + dx * s;
    y = Dy + dy * s;
    z = Dz + dz * s;
  }
  for (let turn = 0; ; turn += 1) {
    const k = tileAt(tiles, x, y, z);
    const t = tiles[k];
    const ahead = x * t.nx + y * t.ny + z * t.nz;
    if (ahead <= 0) return;
    const u = (((x * t.rx + y * t.ry + z * t.rz) / ahead - t.left) / t.wide) * t.w;
    const v = (((x * t.ux + y * t.uy + z * t.uz) / ahead - t.low) / t.high) * t.h;
    const near = nearAt(t, u, v);
    if (turn < 3) {
      const along = dx * t.nx + dy * t.ny + dz * t.nz;
      if (near > 0 && along > 0) {
        let left = 1 / near - (Dx * t.nx + Dy * t.ny + Dz * t.nz);
        // (Come into the cloud with its picture from outside still up: what is right before you stays there till the sky round you has come, and is no hole.)
        if (!flat && flight.full) left = Math.max(BY, left);
        if (flat ? left * near < PASSED : left < BY) {
          // (You have gone by this gas. In the sky round you, what was behind it is not known: the way itself, as it was seen; of a picture from outside, nothing.)
          if (!flat) return;
          return asSeen(tiles);
        }
        const s = left / along;
        x = Dx + dx * s;
        y = Dy + dy * s;
        z = Dz + dz * s;
        continue;
      }
    }
    // Is there gas THERE? This line comes by at `ahead`, the gas seen that way was 1 / `near` off: unlike, and the line misses the cloud.
    if (near > 0 && still * near * near > 0.02 && Math.abs(ahead - 1 / near) > (flat ? MISSES / near : ASIDE) && !flight.full) return;
    putK = k;
    PUT[0] = u;
    PUT[1] = v;
    return;
  }
}
/** How much of what is behind it a picture looked at from (ex, ey, ez) hides (0 to 1) at the place (sx, sy) of the screen: one cell's worth, for a sun there; by the same sum its dots are laid by. */
export function hiddenAt(w: number, h: number, at: From, kept: readonly Tile[], ex: number, ey: number, ez: number, sx: number, sy: number, full = false): number {
  if (kept.length === 0) return 0;
  const c = asFrom(at, kept, ex, ey, ez);
  const tiles = steady(c, kept, ex, ey, ez);
  fly(c, ex, ey, ez, full);
  AT[0] = sx - w / 2;
  AT[1] = h / 2 - sy;
  placed(c, tiles);
  if (putK < 0) return 0;
  const t = tiles[putK];
  const i = Math.floor(PUT[0]);
  const j = Math.floor(PUT[1]);
  // (On a tile of those round you a hair past its edge is its edge.)
  if (t.plane > 0 && (i < 0 || j < 0 || i >= t.w || j >= t.h)) return 0;
  return (t.over[Math.max(0, Math.min(t.h - 1, j)) * t.w + Math.max(0, Math.min(t.w - 1, i))] >>> 24) / 255;
}
/** The places at every `RUN`th cell of two rows `BAND` apart; a row between them goes evenly from the one to the other. */
const BAND = 8;
let netK = new Int32Array(0);
let netX = new Float64Array(0);
let netY = new Float64Array(0);
/**
 * Lays a kept picture, looked at from (ex, ey, ez), on a SHEET (a cell's ink, and `VEIL`), over what is on it, for the cells whose own
 * `WHICH` is from `least` up to `most` (0 to 256): so several pictures share the cells between them, and one can come in as another goes,
 * a few cells at a time. Only every `every`th row from `first` on; `how`: dimmer than it was looked at, or in bigger dots. Says how many cells it looked up.
 *
 * Each part of the picture is laid where ITS OWN GAS is seen from here, by how far off that gas was (`near`): near folds pass before far
 * ones as you go, and a picture from within and one from outside have every fold in the same place, so one can go over into the other unseen.
 * The place is worked out at the ends of short runs along a row and goes evenly between them; where the two ends are in different tiles the run is halved.
 */
export function lay(sheet: Int32Array, w: number, h: number, at: From, kept: readonly Tile[], ex: number, ey: number, ez: number, least: number, most: number, first = 0, every = 1, how: Laid = AS_IT_IS): number {
  if (most <= least || kept.length === 0) return 0;
  const c = asFrom(at, kept, ex, ey, ez);
  const tiles = steady(c, kept, ex, ey, ez);
  fly(c, ex, ey, ez, how.full === true);
  const flat = tiles[0].plane === 0;
  const { ground, big } = how;
  const scattered = how.scattered === true;
  const page = ground & 0xffffff;
  const light = Math.round(how.light * 256);
  const dust = Math.round(how.hides * 256);
  const floor = how.floor ?? 0;
  const dims = light < 256 || dust < 256 || floor > 0;
  const [groundRB, groundG] = [(ground & 0xff00ff) * (256 - light), (ground & 0xff00) * (256 - light)];
  const lit = (ink: number): number => (ink === 0 ? 0 : ((((ink & 0xff00ff) * light + groundRB) >>> 8) & 0xff00ff) | ((((ink & 0xff00) * light + groundG) >>> 8) & 0xff00));
  const dimmed = floor <= 0 ? lit : (ink: number): number => {
    const all3 = lit(ink);
    const most3 = Math.max(all3 & 255, (all3 >>> 8) & 255, all3 >>> 16);
    if (most3 >= floor * 2) return all3;
    if (most3 <= floor) return 0;
    const by = most3 / floor - 1;
    return (((all3 & 255) * by) & 255) | ((((all3 >>> 8) & 255) * by & 255) << 8) | (((all3 >>> 16) * by & 255) << 16);
  };
  const all = least <= 0 && most >= 256;
  const across = Math.ceil(w / RUN) + 1;
  // (One seen from outside covers a circle and no more: only that is gone over.)
  let [n0, n1, j0, j1] = [0, across - 1, 0, h - 1];
  if (!flat) {
    const ahead = -(c.x * c.fx + c.y * c.fy + c.z * c.fz);
    if (ahead < -1) return 0;
    if (ahead > 1.05) {
      const right = -(c.x * c.rx + c.y * c.ry + c.z * c.rz) / ahead;
      const up = -(c.x * c.ux + c.y * c.uy + c.z * c.uz) / ahead;
      const reach = (c.focal * Math.sqrt(1 + right * right + up * up)) / (ahead - 1) + 2;
      const sx = w / 2 + right * c.focal;
      const sy = h / 2 - up * c.focal;
      if (sx + reach < 0 || sx - reach > w || sy + reach < 0 || sy - reach > h) return 0;
      n0 = Math.max(0, Math.floor((sx - reach) / RUN));
      n1 = Math.min(across - 1, Math.ceil((sx + reach) / RUN));
      j0 = Math.max(0, Math.floor(sy - reach));
      j1 = Math.min(h - 1, Math.ceil(sy + reach));
    }
  }
  if (netK.length < across * 2) {
    netK = new Int32Array(across * 2);
    netX = new Float64Array(across * 2);
    netY = new Float64Array(across * 2);
  }
  const net = (into: number, y: number): void => {
    for (let n = n0; n <= n1; n += 1) {
      AT[0] = n * RUN + 0.5 - w / 2;
      AT[1] = h / 2 - y - 0.5;
      placed(c, tiles);
      netK[into + n] = putK;
      netX[into + n] = PUT[0];
      netY[into + n] = PUT[1];
    }
  };
  let band = -1;
  let looked = 0;
  const run = (t: Tile, i0: number, i1: number, j: number): void => {
    const px = LINE[2];
    const py = LINE[3];
    const { under, over, w: tw, h: th } = t;
    const row = j * w;
    const tones = ((j >> big) & 3) << 2;
    const veils = (((j >> big) + 2) & 3) << 2;
    const noise = ((j >> big) & (SPREAD - 1)) * SPREAD;
    let x = (LINE[0] * FINE) | 0;
    let y = (LINE[1] * FINE) | 0;
    const dx = (px * FINE) | 0;
    const dy = (py * FINE) | 0;
    // (Its dots wider than the cells: each cell reads a little aside of its place, so they run into each other; and two cells side by side share one look.)
    const step = Math.max(Math.abs(px), Math.abs(py), 0.05);
    const blur = Math.round((Math.min(1, Math.max(0, 1 / step - 1.02) * 1.6) * FINE) / 256);
    // (In big dots two cells side by side are one dot, and are looked up once.)
    const many = blur > 100 || big > 0 ? 2 : 1;
    // (And so do the two rows of a pair: each row scattered by itself drew an edge as a comb of level hairs.)
    const pairs = many === 2 ? ((j >> 1) & (SPREAD - 1)) * SPREAD : noise;
    for (let i = i0; i < i1; i += many, x = (x + dx * many) | 0, y = (y + dy * many) | 0) {
      let tx = x;
      let ty = y;
      if (blur > 0) {
        const q = pairs + ((many === 2 ? i >> 1 : i) & (SPREAD - 1));
        tx += ASIDE_X[q] * blur;
        ty += ASIDE_Y[q] * blur;
      }
      tx >>= 16;
      ty >>= 16;
      if (tx >>> 0 >= tw) {
        if (!flat) continue;
        tx = tx < 0 ? 0 : tw - 1;
      }
      if (ty >>> 0 >= th) {
        if (!flat) continue;
        ty = ty < 0 ? 0 : th - 1;
      }
      const o = ty * tw + tx;
      let second = over[o];
      if (second === 0) continue;
      let lower = under[o];
      if (dims) {
        second = dimmed(second & 0xffffff) | ((((second >>> 24) * dust) >> 8) << 24);
        lower = dimmed(lower & 0xffffff) | (lower & 0xff000000);
      }
      const last = i + many < i1 ? i + many : i1;
      for (let k = i; k < last; k += 1) {
        // (In big dots the two cells of one are the same, if the same lay beneath them: inked once, and copied.)
        const twin = big === 1 && (k & 1) === 0 && k + 1 < last && sheet[row + k] === sheet[row + k + 1] ? 1 : 0;
        if (!all) {
          const mine = WHICH[noise + ((k >> big) & (SPREAD - 1))];
          if (mine < least || mine >= most) {
            k += twin;
            continue;
          }
        }
        const upper = (BAYER[((k >> big) & 3) + tones] - (lower >>> 24)) >> 31;
        const ink = ((second & upper) | (lower & ~upper)) & 0xffffff;
        const at = row + k;
        const was = sheet[at];
        let veil = (BAYER[(((k >> big) + 1) & 3) + veils] - (second >>> 24)) >> 31;
        let marks = VEIL & veil;
        if (scattered) {
          const luck = WHICH[noise + ((k >> big) & (SPREAD - 1))];
          veil = (luck - (second >>> 24)) >> 31;
          marks = (VEIL & veil) | (REDS & ((luck - 2 * (second >>> 24)) >> 31));
        }
        if ((was & 0xffffff) === 0) {
          sheet[at] = ink | (was & MARKS) | marks;
          sheet[at + twin] = sheet[at];
          k += twin;
          continue;
        }
        const keeps = 256 - (second >>> 24);
        const own = ink === 0 ? page : ink;
        const red = ((((was & 255) - (page & 255)) * keeps) >> 8) + (own & 255);
        const green = ((((was >>> 8) & 255) - ((page >>> 8) & 255)) * keeps >> 8) + ((own >>> 8) & 255);
        const blue = ((((was >>> 16) & 255) - (page >>> 16)) * keeps >> 8) + (own >>> 16);
        sheet[at] = (red > 255 ? 255 : red < 0 ? 0 : red) | ((green > 255 ? 255 : green < 0 ? 0 : green) << 8) | ((blue > 255 ? 255 : blue < 0 ? 0 : blue) << 16) | (was & MARKS) | marks;
        sheet[at + twin] = sheet[at];
        k += twin;
      }
    }
  };
  for (let j = first; j <= j1; j += every) {
    if (j < j0) continue;
    const b = h / 2 - j - 0.5;
    if ((j / BAND | 0) !== band) {
      const next = (j / BAND) | 0;
      if (next === band + 1 && band >= 0) {
        netK.copyWithin(0, across, across * 2);
        netX.copyWithin(0, across, across * 2);
        netY.copyWithin(0, across, across * 2);
      } else net(0, next * BAND);
      net(across, (next + 1) * BAND);
      band = next;
    }
    const down = (j - band * BAND) / BAND;
    for (let n = n0; n < n1; n += 1) {
      const start = n * RUN;
      const stop = start + RUN < w ? start + RUN : w;
      const k = netK[n];
      const o = n + across;
      if (k === netK[n + 1] && k === netK[o] && k === netK[o + 1]) {
        if (k < 0) continue;
        const x0 = netX[n] + (netX[o] - netX[n]) * down;
        const y0 = netY[n] + (netY[o] - netY[n]) * down;
        const x1 = netX[n + 1] + (netX[o + 1] - netX[n + 1]) * down;
        const y1 = netY[n + 1] + (netY[o + 1] - netY[n + 1]) * down;
        looked += stop - start;
        LINE[0] = x0;
        LINE[1] = y0;
        LINE[2] = (x1 - x0) / RUN;
        LINE[3] = (y1 - y0) / RUN;
        run(tiles[k], start, stop, j);
        continue;
      }
      // (Over the seam between two tiles: worked out where it is, the run cut in halves till each half is in one.)
      let i = start;
      AT[0] = i + 0.5 - w / 2;
      AT[1] = b;
      placed(c, tiles);
      let k0 = putK;
      let x0 = PUT[0];
      let y0 = PUT[1];
      while (i < stop) {
        let long = stop - i;
        AT[0] = i + long + 0.5 - w / 2;
        placed(c, tiles);
        while (long > 1 && putK !== k0) {
          long >>= 1;
          AT[0] = i + long + 0.5 - w / 2;
          placed(c, tiles);
        }
        if (k0 >= 0) {
          looked += long;
          const same = putK === k0;
          LINE[0] = x0;
          LINE[1] = y0;
          LINE[2] = same ? (PUT[0] - x0) / long : 0;
          LINE[3] = same ? (PUT[1] - y0) / long : 0;
          run(tiles[k0], i, i + long, j);
        }
        i += long;
        k0 = putK;
        x0 = PUT[0];
        y0 = PUT[1];
      }
    }
  }
  return looked;
}

/** So much brighter than the page (its three colours together, of 765) and it is seen; on the whole, each cell having its own (or all that are as bright would come in one picture). */
const FAINT = 14;
/** A part of the screen: from and to across, from and to down. */
export type Box = readonly [number, number, number, number];
/** The part of the screen a cloud seen from outside can be on (all of it from close by). */
export function boxOf(w: number, h: number, c: From): Box {
  const ahead = -(c.x * c.fx + c.y * c.fy + c.z * c.fz);
  if (ahead < 1.05) return [0, w, 0, h];
  const right = -(c.x * c.rx + c.y * c.ry + c.z * c.rz) / ahead;
  const up = -(c.x * c.ux + c.y * c.uy + c.z * c.uz) / ahead;
  const reach = (c.focal * Math.sqrt(1 + right * right + up * up)) / (ahead - 1) + 2 + RUN;
  const [sx, sy] = [w / 2 + right * c.focal, h / 2 - up * c.focal];
  const within = (v: number, most: number): number => Math.max(0, Math.min(most, Math.round(v)));
  return [within(sx - reach, w), within(sx + reach, w), within(sy - reach, h), within(sy + reach, h)];
}
/**
 * ONE PICTURE GIVES WAY TO ANOTHER in its brightness: `other` (the same sky with the new one laid) is let into `sheet` (with the old one), `much` of it (0 to 1), on every `every`th row from `first` on. Both keep the
 * dots they have; only how bright each cell is goes over from one to the other. (Cell by cell, some already the new one's and some still the old's, it was a storm of loose dots.)
 */
export function crossOver(sheet: Int32Array, other: Int32Array, w: number, h: number, much: number, first: number, every: number, ground: number, box: Box = [0, w, 0, h]): void {
  const t = Math.round(Math.max(0, Math.min(1, much)) * 256);
  if (t === 0) return;
  const page = ground & 0xffffff;
  const [i0, i1, j0, j1] = box;
  for (let j = first + Math.max(0, Math.ceil((j0 - first) / every)) * every; j < j1; j += every) {
    const veils = (j & 3) << 2;
    for (let at = j * w + i0, end = j * w + i1; at < end; at += 1) {
      const a = sheet[at];
      const b = other[at];
      if (a === b) continue;
      // (Where only one of the two hides what is behind, that goes over dot by dot, always the same ones: a star is there or not.)
      const veil = (BAYER[(at & 3) + veils] < t ? b : a) & MARKS;
      const p = a & 0xffffff;
      const q = b & 0xffffff;
      if (p === q) {
        sheet[at] = p | veil;
        continue;
      }
      const x = p === 0 ? page : p;
      const y = q === 0 ? page : q;
      const ink = ((((x & 0xff00ff) * (256 - t) + (y & 0xff00ff) * t) >>> 8) & 0xff00ff) | ((((x & 0xff00) * (256 - t) + (y & 0xff00) * t) >>> 8) & 0xff00);
      // (Come from the empty sky or gone into it, what is hardly brighter than the page is the page: so it goes from its faint parts to its bright ones, and not all of it in the last picture.)
      sheet[at] = (p === 0 || q === 0) && (ink & 255) - (page & 255) + (((ink >>> 8) & 255) - ((page >>> 8) & 255)) + ((ink >>> 16) - (page >>> 16)) < (FAINT * BAYER[((at >> 1) & 3) + (((j >> 1) & 3) << 2)]) >> 7 ? veil : ink | veil;
    }
  }
}

/** The sheet over the picture: dust hides what is behind it, in dots; light shows on the empty sky and over what is fainter than it. */
export function putSheet(picture: Uint32Array, sheet: Int32Array): void {
  for (let at = 0; at < sheet.length; at += 1) {
    const mine = sheet[at];
    if (mine === 0) continue;
    const ink = mine & 0xffffff;
    const was = picture[at] & 0xffffff;
    if (was === 0) {
      if (ink !== 0) picture[at] = ink | 0xff000000;
    } else if ((mine & VEIL) !== 0) picture[at] = ink === 0 ? 0 : ink | 0xff000000;
    else if ((mine & REDS) !== 0) {
      // (Never darker than the dust before it, in any colour.)
      const red = Math.max(ink & 255, ((was & 255) * 232) >> 8), green = Math.max((ink >>> 8) & 255, (((was >>> 8) & 255) * 182) >> 8), blue = Math.max(ink >>> 16, ((was >>> 16) * 146) >> 8);
      picture[at] = red | (green << 8) | (blue << 16) | 0xff000000;
    } else if ((was & 255) + ((was >>> 8) & 255) + (was >>> 16) < (ink & 255) + ((ink >>> 8) & 255) + (ink >>> 16)) picture[at] = ink | 0xff000000;
  }
}
