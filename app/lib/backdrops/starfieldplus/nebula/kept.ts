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
import { look, newTold } from './march';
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
};

/** How light becomes ink: the layer it is seen through, the page's own ground, and how bright the light is taken. */
export type Inks = { eye: Eye; ground: number; expose: number };

/**
 * FROM LIGHT TO DOTS. `tones`: how many an ink has. `clear`: how much of the way from one tone to the next is one or the other outright, so a fine shape is a line of dots and only
 * the rest is two tones by turns. `stretch`: the light of a cloud's heart is some thousand times its faintest veil's, and both are to be seen: so what an ink shows goes by the logarithm of it, as an eye's
 * and a sky photograph's does (the larger, the more of the faint is seen); `full`: the light that fills an ink; `pale`: how much light makes a place half burnt out to white; `black`: what is fainter than this share is
 * the sky's own black, so a cloud ends in the dark and not in a ring of scattered dots.
 */
export const INK = { tones: 16, clear: 0.8, stretch: 5, full: 5, pale: 6, black: 0.07 };
/** Light under `LEAST` is not drawn: the sky between stays black. */
export const LEAST = 0.035;

/**
 * THE MOST A CLOUD MAY DO TO A CELL, by how far you are from its middle (its own sizes): standing in it, `light` of a full ink and `hides` of what
 * is behind it, so the suns about you and the way out are still seen; more the farther you draw off, and all of it from `to`, where it is a thing before you.
 * (It was a faint veil, 0.3 and 0.5, till 2026-12-23: gas is as bright a patch from inside as from outside, and Luke's pictures want its walls and hollows round you.)
 */
export const VEILED = { light: 0.8, hides: 0.9, eye: 0.65, from: 0.98, to: 2 };
const drawnOff = (off: number): number => {
  const t = Math.max(0, Math.min(1, (off - VEILED.from) / (VEILED.to - VEILED.from)));
  return t * t * (3 - 2 * t);
};
/** How far the eye has opened: with the bright gas all round it, it takes less of the light than from outside, where most of what it sees is black. */
export const eyeAt = (off: number): number => VEILED.eye + (1 - VEILED.eye) * drawnOff(off);
/** How bright a cloud's picture is on the whole from so far off, as both of those have it (a picture made from elsewhere is laid as much dimmer). */
export const shownAt = (off: number): number => lightAt(off) * (0.4 + 0.6 * eyeAt(off));
export const lightAt = (off: number): number => VEILED.light + (1 - VEILED.light) * drawnOff(off);
export const hidesAt = (off: number): number => VEILED.hides + (1 - VEILED.hides) * drawnOff(off);

const [told, seen] = [newTold(), newSeen()];
/**
 * A layer's eye set for a cloud (`layers.ts` `Eye.dusty`). From outside (`far`) it is set by the whole of the bright gas, and dust before that is dark; among the walls of a cloud
 * (`natural`) they fill the view, and the light on them is seen.
 */
export const DUSTY = { natural: 7, far: 3.6, heat: 3.5, shadow: 840 };
const sets = new WeakMap<Eye, Eye & { dusty: { natural: number } }>();
function setFor(eye: Eye): Eye & { dusty: { natural: number } } {
  let mine = sets.get(eye);
  if (mine === undefined) {
    // (Oxygen gives one single line of light: purer than any dye. The part of its ink that is only white is taken down.)
    const [r, g, b] = eye.oxygen;
    const white = 0.6 * Math.min(r, g, b);
    const up = Math.max(r, g, b) / Math.max(1e-6, Math.max(r, g, b) - white);
    mine = { ...eye, dusty: { ...DUSTY }, oxygen: [(r - white) * up, (g - white) * up, (b - white) * up] };
    sets.set(eye, mine);
  }
  return mine;
}
/** What one line of sight comes to: its colour (as light, unmeasured), how bright (0 to 1), and how much of what is behind it is hidden. */
export type Sight = { r: number; g: number; b: number; most: number; hides: number };
export const newSight = (): Sight => ({ r: 0, g: 0, b: 0, most: 0, hides: 0 });
/** Looks along the unit way (dx, dy, dz) through all of `clouds`, the farthest first. */
export function sight(clouds: readonly Seen[], dx: number, dy: number, dz: number, aside: number, inks: Inks, long: number, out: Sight): Sight {
  let [red, green, blue, pass, light, held, opened] = [0, 0, 0, 1, 0, 0, 0];
  const eye = setFor(inks.eye);
  for (let k = 0; k < clouds.length; k += 1) {
    const c = clouds[k];
    look(c.v, c.on, c.x, c.y, c.z, dx, dy, dz, aside, told, long);
    if (told.n === 0) continue;
    let [r, g, b, pr, pg, pb] = [0, 0, 0, 1, 1, 1];
    const off = Math.sqrt(c.x * c.x + c.y * c.y + c.z * c.z);
    eye.dusty.natural = DUSTY.natural + (DUSTY.far - DUSTY.natural) * drawnOff(off);
    // (Its slabs from the farthest to the nearest, each as the layer sees it.)
    for (let q = told.n - 1; q >= 0; q -= 1) {
      see(told.slab[q], eye, seen);
      r = r * seen.passR + seen.r;
      g = g * seen.passG + seen.g;
      b = b * seen.passB + seen.b;
      pr *= seen.passR;
      pg *= seen.passG;
      pb *= seen.passB;
    }
    const most = hidesAt(off);
    const through = 1 - most * (1 - pg);
    red = red * (1 - most * (1 - pr)) + r;
    green = green * through + g;
    blue = blue * (1 - most * (1 - pb)) + b;
    pass *= through;
    // (Several on one line: each has its say by how much of the light is its own.)
    const own = Math.max(r, g, b);
    light = light * through + own;
    held = held * through + own * lightAt(off);
    opened = opened * through + own * eyeAt(off);
  }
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
  return out;
}
const sighted = newSight();
/** One cloud in a look: its block, which of its suns burn, and where it is looked at from, in its own places. */
export type Seen = { readonly v: Volume; readonly on: readonly boolean[]; readonly x: number; readonly y: number; readonly z: number };
/** How unlike each other (light and what is hidden, 0 to 1) the dots round a dot may be for it to be what lies between them, and not looked at itself. */
export const ALIKE = { light: 0.09, jitter: 0.4 };
/** How many dots tiles have had, and how many of those were looked at (the checks and the timings read it). */
export const PAINTED = { dots: 0, looked: 0 };
/**
 * One tile painted, of one cloud or of several, the farthest first. A `yield` every few rows. Every second dot each way is looked at; one between them only where they differ:
 * so an edge or a thread is as fine as the dots are, and an even stretch costs a quarter (and has none of the grain of many lines each begun a little elsewhere).
 */
export function* paint(clouds: readonly Seen[], f: Frame, inks: Inks, long = 1): Generator<void, Tile, void> {
  const { w, h } = f;
  const under = new Int32Array(w * h);
  const over = new Int32Array(w * h);
  // (Four numbers a dot: its light in each colour, as much of a full ink as it is; and how much is hidden.)
  const dots = new Float32Array(w * h * 4);
  PAINTED.dots += w * h;
  const one = (i: number, j: number): void => {
    PAINTED.looked += 1;
    const a = f.left + ((i + 0.5) / w) * f.wide;
    const b = f.low + ((j + 0.5) / h) * f.high;
    const unit = 1 / Math.sqrt(1 + a * a + b * b);
    // (Spread evenly over those that are looked at: every second one.)
    const aside = ((52.9829189 * ((0.06711056 * ((i + 1) >> 1) + 0.00583715 * ((j + 1) >> 1)) % 1)) % 1) * ALIKE.jitter;
    const { r, g, b: blue, most, hides } = sight(clouds, (f.nx + f.rx * a + f.ux * b) * unit, (f.ny + f.ry * a + f.uy * b) * unit, (f.nz + f.rz * a + f.uz * b) * unit, aside, inks, long, sighted);
    const by = most <= 0 ? 0 : most / Math.max(r, g, blue);
    const at = (j * w + i) * 4;
    dots[at] = r * by;
    dots[at + 1] = g * by;
    dots[at + 2] = blue * by;
    dots[at + 3] = hides;
  };
  /** What lies between two dots (so many numbers apart), if they are alike. */
  const between = (at: number, apart: number): boolean => {
    const p = at - apart;
    const q = at + apart;
    const most = ALIKE.light;
    if (Math.abs(dots[p] - dots[q]) > most || Math.abs(dots[p + 1] - dots[q + 1]) > most || Math.abs(dots[p + 2] - dots[q + 2]) > most || Math.abs(dots[p + 3] - dots[q + 3]) > most * 2) return false;
    for (let c = 0; c < 4; c += 1) dots[at + c] = (dots[p + c] + dots[q + c]) / 2;
    return true;
  };
  const whole = w < 40;
  for (let j = 0; j < h; j += 2) {
    for (let i = 0; i < w; i += 2) one(i, j);
    for (let i = 1; i < w; i += 2) if (whole || i === w - 1 || !between((j * w + i) * 4, 4)) one(i, j);
    if ((j & 3) === 2) yield;
  }
  for (let j = 1; j < h; j += 2) {
    for (let i = 0; i < w; i += 1) if (whole || j === h - 1 || !between((j * w + i) * 4, w * 4)) one(i, j);
    if ((j & 3) === 3) yield;
  }
  const { ground } = inks;
  const TONES = INK.tones;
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
    const hue = (0xff000000 | (Math.round((blue / most) * 255) << 16) | (Math.round((green / most) * 255) << 8) | Math.round((red / most) * 255)) >>> 0;
    // (Light adds: no less than the page in any of its three colours, `../on-page.ts`.)
    const second = onPage(mix(ground, hue, Math.min(TONES, whole0 + 1) / TONES), ground) & 0xffffff;
    under[at] = (whole0 === 0 ? 0 : onPage(mix(ground, hue, whole0 / TONES), ground) & 0xffffff) | (Math.round(Math.max(0, Math.min(1, (tone - whole0 - INK.clear / 2) / (1 - INK.clear))) * 255) << 24);
    over[at] = second | (hides << 24);
  }
  return { ...f, under, over };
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
/** The 54 tiles it is seen in from within, `dots(way)` across each (the way of its middle, a unit one). */
export function within(dots: (x: number, y: number, z: number) => number): Frame[] {
  const out: Frame[] = [];
  for (const [nx, ny, nz, rx, ry, rz, ux, uy, uz] of WAYS) {
    for (const low of [-1, -1 / 3, 1 / 3]) {
      for (const left of [-1, -1 / 3, 1 / 3]) {
        const [a, b] = [left + 1 / 3, low + 1 / 3];
        const long = 1 / Math.sqrt(1 + a * a + b * b);
        const n = dots((nx + rx * a + ux * b) * long, (ny + ry * a + uy * b) * long, (nz + rz * a + uz * b) * long);
        out.push({ nx, ny, nz, rx, ry, rz, ux, uy, uz, plane: 0, left, low, wide: 2 / 3, high: 2 / 3, w: n, h: n });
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

/** How much of what is behind it a picture looked at from (ex, ey, ez) hides (0 to 1) at the place (sx, sy) of the screen: one cell's worth, for a sun there. */
export function hiddenAt(w: number, h: number, c: From, tiles: readonly Tile[], ex: number, ey: number, ez: number, sx: number, sy: number): number {
  const [a, b] = [sx - w / 2, h / 2 - sy];
  const x = c.fx * c.focal + c.rx * a + c.ux * b;
  const y = c.fy * c.focal + c.ry * a + c.uy * b;
  const z = c.fz * c.focal + c.rz * a + c.uz * b;
  let t = tiles[0];
  let share = 1;
  let [p, q] = [0, 0];
  if (t.plane === 0) {
    // (Of the 54 round you, the one it is in: which face, then which of its nine: the order `within` makes them in.)
    const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
    const face = az >= ax && az >= ay ? (z > 0 ? 0 : 1) : ax >= ay ? (x > 0 ? 2 : 3) : y > 0 ? 4 : 5;
    t = tiles[face * 9];
    const ahead = x * t.nx + y * t.ny + z * t.nz;
    const third = (v: number): number => Math.max(0, Math.min(2, Math.floor(((v / ahead + 1) * 3) / 2)));
    t = tiles[face * 9 + third(x * t.ux + y * t.uy + z * t.uz) * 3 + third(x * t.rx + y * t.ry + z * t.rz)];
  } else {
    const [dx, dy, dz] = [c.x - ex, c.y - ey, c.z - ez];
    share = (t.plane - (dx * t.nx + dy * t.ny + dz * t.nz)) / t.plane;
    if (share <= 0.02) return 0;
    p = (dx * t.rx + dy * t.ry + dz * t.rz) / t.plane;
    q = (dx * t.ux + dy * t.uy + dz * t.uz) / t.plane;
  }
  const ahead = x * t.nx + y * t.ny + z * t.nz;
  if (ahead <= 0) return 0;
  const i = Math.floor(((((x * t.rx + y * t.ry + z * t.rz) / ahead) * share + p - t.left) / t.wide) * t.w);
  const j = Math.floor(((((x * t.ux + y * t.uy + z * t.uz) / ahead) * share + q - t.low) / t.high) * t.h);
  // (On a tile of those round you a hair past its edge is its edge.)
  if (t.plane > 0 && (i < 0 || j < 0 || i >= t.w || j >= t.h)) return 0;
  return (t.over[Math.max(0, Math.min(t.h - 1, j)) * t.w + Math.max(0, Math.min(t.w - 1, i))] >>> 24) / 255;
}

/** How a picture is laid: how much of its light and of what it hides is left (1: all), over which ground; `big` 1: in dots two cells wide and high (rows drawn double). */
export type Laid = { readonly light: number; readonly hides: number; readonly ground: number; readonly big: 0 | 1 };
const AS_IT_IS: Laid = { light: 1, hides: 1, ground: 0, big: 0 };
/** On a sheet's cell: dust stands there, and hides what is behind it whatever that is. */
const VEIL = 0x01000000;
/**
 * Lays a kept picture, looked at from (ex, ey, ez), on a SHEET (a cell's ink, and `VEIL`), over what is on it, for the cells whose own
 * `WHICH` is from `least` up to `most` (0 to 256): so several pictures share the cells between them, and one can come in as another goes,
 * a few cells at a time. Only every `every`th row from `first` on; `how`: dimmer than it was looked at, or in bigger dots. Says how many cells it looked up.
 */
export function lay(sheet: Int32Array, w: number, h: number, c: From, tiles: readonly Tile[], ex: number, ey: number, ez: number, least: number, most: number, first = 0, every = 1, how: Laid = AS_IT_IS): number {
  if (most <= least) return 0;
  const { ground, big } = how;
  const page = ground & 0xffffff;
  const light = Math.round(how.light * 256);
  const dust = Math.round(how.hides * 256);
  const dims = light < 256 || dust < 256;
  const [groundRB, groundG] = [(ground & 0xff00ff) * (256 - light), (ground & 0xff00) * (256 - light)];
  // (Toward the page's own ground, as every tone of it is; nothing stays nothing.)
  const dimmed = (ink: number): number => (ink === 0 ? 0 : ((((ink & 0xff00ff) * light + groundRB) >>> 8) & 0xff00ff) | ((((ink & 0xff00) * light + groundG) >>> 8) & 0xff00));
  const all = least <= 0 && most >= 256;
  let looked = 0;
  for (const t of tiles) {
    const S1 = c.rx * t.nx + c.ry * t.ny + c.rz * t.nz;
    const Sf = (c.fx * t.nx + c.fy * t.ny + c.fz * t.nz) * c.focal;
    const Su = c.ux * t.nx + c.uy * t.ny + c.uz * t.nz;
    // (All of it behind you.)
    if (Sf + Math.abs(Su) * (h / 2) + Math.abs(S1) * (w / 2) <= 0) continue;
    const P1 = c.rx * t.rx + c.ry * t.ry + c.rz * t.rz;
    const Pf = (c.fx * t.rx + c.fy * t.ry + c.fz * t.rz) * c.focal;
    const Pu = c.ux * t.rx + c.uy * t.ry + c.uz * t.rz;
    const Q1 = c.rx * t.ux + c.ry * t.uy + c.rz * t.uz;
    const Qf = (c.fx * t.ux + c.fy * t.uy + c.fz * t.uz) * c.focal;
    const Qu = c.ux * t.ux + c.uy * t.uy + c.uz * t.uz;
    // (Its place along the row, times how far ahead: a straight line in the cell's number, so where the row goes in and out of the tile is one division each.)
    let shareP = 1;
    let shiftP = -t.left;
    let shiftQ = -t.low;
    if (t.plane > 0) {
      const [dx, dy, dz] = [c.x - ex, c.y - ey, c.z - ez];
      shareP = (t.plane - (dx * t.nx + dy * t.ny + dz * t.nz)) / t.plane;
      if (shareP <= 0.02) continue;
      shiftP += (dx * t.rx + dy * t.ry + dz * t.rz) / t.plane;
      shiftQ += (dx * t.ux + dy * t.uy + dz * t.uz) / t.plane;
    }
    const tw = t.w;
    const th = t.h;
    const kx = tw / t.wide;
    const ky = th / t.high;
    // (Coarser than the cells: each cell reads a little aside of its place, so its dots run into each other.)
    // (The nearer you have come since it was looked at, the wider its dots are: by `shareP`, which shrinks.)
    const blur = Math.round((Math.min(1, Math.max(0, c.focal / (kx * shareP) - 1.02) * 1.6) * FINE) / 256);
    const { under, over } = t;
    const plain = blur === 0;
    // (Its dots are wider than a cell: two cells side by side share one look.)
    const many = blur > 100 ? 2 : 1;
    const X1 = (P1 * shareP + S1 * shiftP) * kx * FINE;
    const Y1 = (Q1 * shareP + S1 * shiftQ) * ky * FINE;
    const [W, H] = [tw * FINE, th * FINE];
    for (let j = first; j < h; j += every) {
      const b = h / 2 - j - 0.5;
      const S0 = Sf + Su * b;
      const X0 = ((Pf + Pu * b) * shareP + S0 * shiftP) * kx * FINE;
      const Y0 = ((Qf + Qu * b) * shareP + S0 * shiftQ) * ky * FINE;
      let from = 0.5 - w / 2;
      let to = w / 2 - 0.5;
      // Where along the row all five of these are above nothing.
      for (let q = 0; q < 5; q += 1) {
        const k0 = q === 0 ? S0 - 1e-3 : q === 1 ? X0 : q === 2 ? W * S0 - X0 : q === 3 ? Y0 : H * S0 - Y0;
        const k1 = q === 0 ? S1 : q === 1 ? X1 : q === 2 ? W * S1 - X1 : q === 3 ? Y1 : H * S1 - Y1;
        if (k1 > 1e-12) from = Math.max(from, -k0 / k1);
        else if (k1 < -1e-12) to = Math.min(to, -k0 / k1);
        else if (k0 < 0) to = -Infinity;
      }
      let i = Math.ceil(from + w / 2 - 0.5);
      const end = Math.floor(to + w / 2 - 0.5);
      if (i > end) continue;
      looked += end - i + 1;
      const row = j * w;
      const tones = ((j >> big) & 3) << 2;
      const veils = (((j >> big) + 2) & 3) << 2;
      const noise = ((j >> big) & (SPREAD - 1)) * SPREAD;
      let a = i + 0.5 - w / 2;
      let s = 1 / (S0 + S1 * a);
      let x = ((X0 + X1 * a) * s) | 0;
      let y = ((Y0 + Y1 * a) * s) | 0;
      while (i <= end) {
        const stop = Math.min(end + 1, i + RUN);
        a = stop + 0.5 - w / 2;
        s = 1 / (S0 + S1 * a);
        const n = 1 / (stop - i);
        const dx = (((X0 + X1 * a) * s - x) * n) | 0;
        const dy = (((Y0 + Y1 * a) * s - y) * n) | 0;
        for (; i < stop; i += many, x = (x + dx * many) | 0, y = (y + dy * many) | 0) {
          let tx = x;
          let ty = y;
          if (!plain) {
            const z = noise + (i & (SPREAD - 1));
            tx += ASIDE_X[z] * blur;
            ty += ASIDE_Y[z] * blur;
          }
          tx >>= 16;
          ty >>= 16;
          if (tx >>> 0 >= tw) tx = tx < 0 ? 0 : tw - 1;
          if (ty >>> 0 >= th) ty = ty < 0 ? 0 : th - 1;
          const o = ty * tw + tx;
          let second = over[o];
          if (second === 0) continue;
          let lower = under[o];
          if (dims) {
            second = dimmed(second & 0xffffff) | ((((second >>> 24) * dust) >> 8) << 24);
            lower = dimmed(lower & 0xffffff) | (lower & 0xff000000);
          }
          const last = i + many < stop ? i + many : stop;
          for (let k = i; k < last; k += 1) {
            if (!all) {
              const mine = WHICH[noise + ((k >> big) & (SPREAD - 1))];
              if (mine < least || mine >= most) continue;
            }
            // (The same way from here: each is all ones or nothing, and no cell's own dither is asked a question.)
            const upper = (BAYER[((k >> big) & 3) + tones] - (lower >>> 24)) >> 31;
            const ink = ((second & upper) | (lower & ~upper)) & 0xffffff;
            const at = row + k;
            const was = sheet[at];
            const veil = (BAYER[(((k >> big) + 1) & 3) + veils] - (second >>> 24)) >> 31;
            if ((was & 0xffffff) === 0) {
              sheet[at] = ink | (was & VEIL) | (VEIL & veil);
              continue;
            }
            // (Another cloud behind this one: its dust dims that one's light, evenly and not in dots, or it would be full of black specks; and its own light is added.)
            const keeps = 256 - (second >>> 24);
            // (Toward the page, never under it: `../on-page.ts`. No ink of its own is the page's. Just after the theme changes a picture may still be the old page's: never under nothing.)
            const own = ink === 0 ? page : ink;
            const red = ((((was & 255) - (page & 255)) * keeps) >> 8) + (own & 255);
            const green = ((((was >>> 8) & 255) - ((page >>> 8) & 255)) * keeps >> 8) + ((own >>> 8) & 255);
            const blue = ((((was >>> 16) & 255) - (page >>> 16)) * keeps >> 8) + (own >>> 16);
            sheet[at] = (red > 255 ? 255 : red < 0 ? 0 : red) | ((green > 255 ? 255 : green < 0 ? 0 : green) << 8) | ((blue > 255 ? 255 : blue < 0 ? 0 : blue) << 16) | (was & VEIL) | (VEIL & veil);
          }
        }
      }
    }
  }
  return looked;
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
    } else if (mine >= VEIL) picture[at] = ink === 0 ? 0 : ink | 0xff000000;
    else if ((was & 255) + ((was >>> 8) & 255) + (was >>> 16) < (ink & 255) + ((ink >>> 8) & 255) + (ink >>> 16)) picture[at] = ink | 0xff000000;
  }
}
