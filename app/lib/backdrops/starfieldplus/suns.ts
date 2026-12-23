/**
 * CYCLICAL OMEGA's suns close up (Luke, 2026-12-11: "i like the old nimbatus sun texture better, lets get a lot of variation
 * going ... i like the solid kind of marble look of the old one and the smoother light coming out of it"). STARFIELDPLUS keeps
 * its own (`closeup.ts`, `sunClose`).
 *
 * A sun is a solid polished ball of a few big flat pieces, darker toward its edge in clean steps, with a ring of light standing
 * off it. Round that its halo, drawn by the bloom (`bloom.ts`, `bloomHalo`) so that the light is one unbroken fall from the
 * ring out to the far corners of its system. Each sun is its own, always the same one (`natureOf`): its marble, its spots, its
 * ring, its halo, its rays, now and then a second colour. Which it is like goes by what it is:
 * a dead one, a cool one, a steady one, a bright one, a giant. It turns, its pieces drift, its halo breathes, all of it slowly.
 */
import { mix, pixel } from '../engine';
import { bloomHalo, deepOf, hueTurned } from './bloom';
import { CLOSE } from './closeup';
import { seeded } from './universe';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const TURN = Math.PI * 2;

/* ------------------------------------------------------------------ what each sun is like */
/** What it is: `dead` (a dwarf a nova left), `cool`, `steady`, `bright`, or a `giant`. */
export type SunKind = 'dead' | 'cool' | 'steady' | 'bright' | 'giant';
/** Its stone: `smooth` (none), `slabs` (three or four great ones), `pieces` (up to twenty), `veined`, `banded`, `swirled`, `half` (one side dark), `rings` (a paler heart, rings round it). */
export type Marble = 'smooth' | 'slabs' | 'pieces' | 'veined' | 'banded' | 'swirled' | 'half' | 'rings';
/** One ring of light: from and to (in the sun's own radii), how bright (a tone), how far round it goes (arcs, `gap` of each dark), and how tilted (1: not). */
export type SunRing = { from: number; to: number; tone: number; arcs: number; gap: number; tilt: number; lean: number };
export type SunNature = {
  kind: SunKind;
  marble: Marble;
  /** How it is turned: a lean in the picture, a start, which way and how fast. */
  lean: number;
  shift: number;
  speed: number;
  /** Where its light falls on it, and whether it shines there. */
  litX: number;
  litY: number;
  shiny: boolean;
  /** How far apart its tones are. */
  contrast: number;
  /** Its pieces: where each is, how big, its tone (steps of the ramp), which of its two colours. */
  pieces: number;
  at: Float32Array;
  size: Float32Array;
  tone: Int8Array;
  hue: Uint8Array;
  /** The marble's own numbers: its waves' ways and phases. */
  wave: Float32Array;
  bands: number;
  thin: number;
  /** Its caps: how near the pole each begins (2: none), and their tone. */
  capUp: number;
  capDown: number;
  capTone: number;
  /** Its spots: (x, y, z, how near its middle is dark, how near its rim is). */
  spots: Float32Array;
  /** How far its second colour's hue is from its own (degrees; 0: none). */
  second: number;
  rings: SunRing[];
  /** How much of its radius the ball itself takes (the rest is the dark between it and its ring). */
  ball: number;
  /** Its halo: how far out (radii past its edge), how bright at the edge, its flat steps (0: none, smooth), how quickly it falls. */
  haloOut: number;
  haloLight: number;
  haloSteps: number;
  haloFall: number;
  /** Its rays: how many, how far out (radii), how bright, how narrow. */
  rays: number;
  rayOut: number;
  rayLight: number;
  rayThin: number;
  /** How it takes its light: flat and bright to near its edge (the old sun's way), or a rounder, polished ball. */
  flat: boolean;
};

type Odds<T> = ReadonlyArray<readonly [T, number]>;
const STONES: Readonly<Record<SunKind, Odds<Marble>>> = {
  dead: [['smooth', 5], ['slabs', 3], ['rings', 2]],
  cool: [['half', 4], ['pieces', 5], ['banded', 3], ['veined', 3], ['slabs', 4], ['swirled', 2]],
  steady: [['slabs', 6], ['pieces', 5], ['banded', 2.5], ['veined', 3], ['swirled', 3], ['half', 1], ['smooth', 1], ['rings', 1]],
  bright: [['slabs', 4], ['swirled', 4], ['rings', 3], ['veined', 3], ['banded', 2], ['smooth', 2], ['pieces', 2]],
  giant: [['slabs', 5], ['smooth', 2], ['rings', 3], ['swirled', 4], ['banded', 3], ['veined', 1.5]],
};
/** The ring: none, thin, thick, double, broken into arcs, tilted, far off. */
type RingKind = 'none' | 'thin' | 'thick' | 'double' | 'arcs' | 'tilted' | 'far';
const RINGS: Readonly<Record<SunKind, Odds<RingKind>>> = {
  dead: [['thin', 6], ['none', 2], ['far', 2]],
  cool: [['none', 4], ['thin', 4], ['arcs', 4], ['thick', 1], ['tilted', 1]],
  steady: [['thin', 6], ['thick', 3], ['none', 1.5], ['double', 2], ['arcs', 1.5], ['tilted', 1], ['far', 1]],
  bright: [['thin', 3], ['double', 4], ['thick', 3], ['far', 2], ['tilted', 1.5], ['none', 1]],
  giant: [['thick', 4], ['double', 3], ['far', 3], ['tilted', 2.5], ['thin', 2]],
};
type HaloKind = 'tight' | 'stepped' | 'soft' | 'vast';
const HALOS: Readonly<Record<SunKind, Odds<HaloKind>>> = {
  dead: [['tight', 6], ['soft', 2]],
  cool: [['tight', 5], ['stepped', 3], ['soft', 2]],
  steady: [['stepped', 5], ['soft', 4], ['tight', 2], ['vast', 1]],
  bright: [['soft', 4], ['stepped', 4], ['vast', 3]],
  giant: [['vast', 6], ['soft', 3], ['stepped', 2]],
};
type RayKind = 'none' | 'four' | 'few' | 'many' | 'long';
const RAYS: Readonly<Record<SunKind, Odds<RayKind>>> = {
  dead: [['four', 4], ['none', 4]],
  cool: [['none', 7], ['few', 2]],
  steady: [['none', 5], ['few', 4], ['many', 2], ['four', 1]],
  bright: [['few', 3], ['many', 3], ['long', 3], ['none', 3], ['four', 1.5]],
  giant: [['many', 3], ['long', 3], ['none', 3], ['few', 2]],
};

function pick<T>(odds: Odds<T>, roll: number): T {
  let all = 0;
  for (const [, weight] of odds) all += weight;
  let left = roll * all;
  for (const [what, weight] of odds) {
    left -= weight;
    if (left < 0) return what;
  }
  return odds[odds.length - 1][0];
}

/** What a sun is, by how hot it is (0 to 1, as its galaxy's age has left it), how big (`System.radius`), and whether it is a dead one. */
export function sunKind(heat: number, size: number, dead: boolean): SunKind {
  if (dead) return 'dead';
  if (size > 1.62) return 'giant';
  return heat < 0.22 ? 'cool' : heat < 0.55 ? 'steady' : 'bright';
}

/** A point on the unit ball, anywhere. */
function anywhere(random: () => number): [number, number, number] {
  const z = random() * 2 - 1;
  const a = random() * TURN;
  const q = Math.sqrt(1 - z * z);
  return [q * Math.cos(a), q * Math.sin(a), z];
}

/** Makes a sun's nature from its number: always the same for the same one. */
export function makeNature(seed: number, kind: SunKind): SunNature {
  // (The number well stirred: neighbours must not come out alike.)
  let stirred = Math.imul(Math.floor(seed) + 0x9e3779b9, 0x85ebca6b);
  stirred = Math.imul(stirred ^ (stirred >>> 13), 0xc2b2ae35);
  const random = seeded((stirred ^ (stirred >>> 16)) >>> 0);
  for (let n = 0; n < 4; n += 1) random();
  const between = (a: number, b: number): number => a + (b - a) * random();
  const marble = pick(STONES[kind], random());
  const pieces = marble === 'slabs' ? 4 + Math.floor(random() * 5) : marble === 'pieces' ? 14 + Math.floor(random() ** 1.5 * 26) : 1;
  const at = new Float32Array(pieces * 3);
  const size = new Float32Array(pieces);
  const tone = new Int8Array(pieces);
  const hue = new Uint8Array(pieces);
  const contrast = kind === 'cool' ? between(1, 1.45) : kind === 'giant' ? between(0.6, 1.05) : between(0.65, 1.35);
  const second = random() < (kind === 'dead' ? 0 : 0.26) ? (random() < 0.5 ? -1 : 1) * between(17, 26) : 0;
  let before = 0;
  for (let n = 0; n < pieces; n += 1) {
    // Well apart: of a handful of places, the one farthest from the rest.
    let [bx, by, bz] = anywhere(random);
    let farthest = -2;
    for (let t = 0; t < 7; t += 1) {
      const [x, y, z] = anywhere(random);
      let nearest = 2;
      for (let k = 0; k < n; k += 1) nearest = Math.min(nearest, 1 - (x * at[k * 3] + y * at[k * 3 + 1] + z * at[k * 3 + 2]));
      if (nearest > farthest) [farthest, bx, by, bz] = [nearest, x, y, z];
    }
    at.set([bx, by, bz], n * 3);
    size[n] = (random() - 0.5) * (marble === 'slabs' ? 0.3 : 0.12);
    // Never the tone of the one before it, so neighbours seldom run together.
    let t = Math.floor(random() * 5) - 2;
    if (t === before) t = t >= 2 ? t - 2 : t + 1;
    before = t;
    // (Nearer its own colour and paler than it, oftener than darker: it is a light.)
    tone[n] = t < 0 && random() < 0.6 ? t + 1 : t;
    hue[n] = second !== 0 && random() < 0.4 ? 1 : 0;
  }
  const wave = new Float32Array(16);
  for (let n = 0; n < 4; n += 1) {
    const [x, y, z] = anywhere(random);
    wave.set([x, y, z, random() * TURN], n * 4);
  }
  // Its spots, in its middle parts.
  const spotted = kind === 'cool' ? random() < 0.75 : kind === 'giant' || kind === 'dead' ? random() < 0.12 : random() < 0.38;
  const spotCount = !spotted ? 0 : random() < 0.45 ? 1 : 2 + Math.floor(random() * (kind === 'cool' ? 4 : 2));
  const spots = new Float32Array(spotCount * 5);
  for (let n = 0; n < spotCount; n += 1) {
    const lon = random() * TURN;
    const lat = (random() < 0.5 ? -1 : 1) * between(0.1, 0.6);
    const wide = spotCount === 1 ? between(0.16, 0.3) : between(0.07, 0.17);
    spots.set([Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon), Math.cos(wide), Math.cos(wide * 1.45)], n * 5);
  }
  const capped = random() < (marble === 'half' || marble === 'rings' ? 0 : 0.2);
  const capUp = capped ? between(0.66, 0.86) : 2;
  const capDown = capped && random() < 0.7 ? between(0.66, 0.88) : 2;
  const capTone = random() < 0.65 ? 3 : -3;

  // The ring standing off it, and how much of the sun is the ball.
  const rings: SunRing[] = [];
  let ball = 1;
  const round = { arcs: 0, gap: 0, tilt: 1, lean: 0 };
  switch (pick(RINGS[kind], random())) {
    case 'thin':
      ball = between(0.84, 0.9);
      rings.push({ from: 0.965, to: 1.005, tone: 14, ...round });
      break;
    case 'thick':
      ball = between(0.78, 0.84);
      rings.push({ from: between(0.9, 0.93), to: 1.02, tone: 13, ...round });
      break;
    case 'double':
      ball = between(0.8, 0.86);
      rings.push({ from: 0.93, to: 0.965, tone: 14, ...round }, { from: 1.07, to: 1.1, tone: 10, ...round });
      break;
    case 'arcs':
      ball = between(0.82, 0.9);
      rings.push({ from: 0.96, to: 1.005, tone: 13, arcs: 2 + Math.floor(random() * 3), gap: between(0.25, 0.5), tilt: 1, lean: random() * TURN });
      break;
    case 'tilted':
      ball = between(0.82, 0.9);
      rings.push({ from: between(1.28, 1.4), to: 1.46, tone: 13, arcs: 0, gap: 0, tilt: between(0.2, 0.4), lean: between(-0.7, 0.7) });
      break;
    case 'far':
      ball = between(0.9, 0.96);
      rings.push({ from: 1.24, to: 1.265, tone: 11, ...round });
      if (random() < 0.4) rings.push({ from: 1.42, to: 1.435, tone: 8, ...round });
      break;
    default:
      ball = 1;
  }
  const halo = pick(HALOS[kind], random());
  const ray = pick(RAYS[kind], random());
  const flat = marble === 'smooth' ? false : random() < (marble === 'slabs' || marble === 'pieces' ? 0.7 : 0.45);
  return {
    kind,
    marble,
    lean: between(-0.6, 0.6),
    shift: random() * TURN,
    speed: (random() < 0.5 ? -1 : 1) * between(0.012, 0.035),
    litX: between(-0.45, 0.1) * (flat ? 0.3 : 1),
    litY: between(-0.45, -0.05) * (flat ? 0.3 : 1),
    flat,
    shiny: marble === 'smooth' || random() < (flat ? 0.15 : 0.55),
    contrast,
    pieces,
    at,
    size,
    tone,
    hue,
    wave,
    bands: marble === 'banded' ? between(2.2, 5.2) : marble === 'swirled' ? between(1.6, 3.2) : marble === 'rings' ? between(2.4, 4.6) : between(1.8, 2.8),
    thin: between(0.035, 0.085),
    capUp,
    capDown,
    capTone,
    spots,
    second,
    rings,
    ball,
    haloOut: halo === 'tight' ? between(0.35, 0.6) : halo === 'stepped' ? between(0.7, 1.1) : halo === 'soft' ? between(0.9, 1.5) : between(1.7, 2.5),
    haloLight: halo === 'tight' ? between(0.5, 0.62) : between(0.42, 0.55),
    haloSteps: halo === 'stepped' ? 3 + Math.floor(random() * 3) : halo === 'tight' && random() < 0.5 ? 2 : 0,
    haloFall: halo === 'vast' ? between(2, 2.8) : between(1.2, 2),
    rays: ray === 'none' ? 0 : ray === 'four' ? 4 : ray === 'few' ? 5 + Math.floor(random() * 4) : ray === 'many' ? 14 + Math.floor(random() * 12) : 6 + Math.floor(random() * 5),
    rayOut: ray === 'four' ? between(2, 3.2) : ray === 'few' ? between(0.9, 1.5) : ray === 'many' ? between(0.8, 1.3) : between(2, 3),
    rayLight: ray === 'four' ? 0.3 : ray === 'many' ? 0.14 : 0.2,
    rayThin: ray === 'four' ? 26 : ray === 'many' ? 3 : 7,
  };
}

const natures = new Map<number, SunNature>();
function natureOf(which: number, heat: number, size: number, dead: boolean): SunNature {
  const kind = sunKind(heat, size, dead);
  // (Its number and what it is: two galaxies' suns with the same number are not the same.)
  const key = which * 8 + (dead ? 4 : 0) + Math.floor(heat * 1e6) * 80_000;
  let nature = natures.get(key);
  if (nature === undefined) {
    if (natures.size > 200) natures.clear();
    nature = makeNature(which + Math.floor(heat * 1e6), kind);
    natures.set(key, nature);
  }
  return nature;
}

const calms = new WeakMap<SunNature, SunNature>();
/** The same sun in its long quiet life (`sun-now.ts`): its own marble, paler; a spot or two; no ring; and its light one soft fall, with no steps and no rays. */
function calmOf(nature: SunNature): SunNature {
  let calm = calms.get(nature);
  if (calm === undefined) calms.set(nature, (calm = { ...nature, contrast: nature.contrast * 0.45, spots: nature.spots.slice(0, 10), rings: [], ball: 1, haloSteps: 0, haloOut: Math.max(1.1, nature.haloOut), rays: 0 }));
  return calm;
}

/* ------------------------------------------------------------------ drawing one */
/** The cells of each row that what is drawn over it next covers whole (from, to; none where to is before from). */
export type Cover = { from: Int32Array; to: Int32Array };
/** The ramp: from its deepest tone (0) to its palest (`TONES` - 1), once for its own colour and once for its second. */
const TONES = 16;
const ramp = new Uint32Array(TONES * 2);

/** A colour's tones, from deep to pale: its own in the middle, darker toward its dark end, paler toward its core. */
function tonesOf(colour: number, core: number, into: number): void {
  const black = pixel(0, 0, 0);
  const deep = deepOf(colour);
  for (let n = 0; n < TONES; n += 1) {
    const t = n / (TONES - 1);
    ramp[into + n] = t >= 0.6 ? mix(colour, core, ((t - 0.6) / 0.4) ** 1.1) : mix(black, mix(deep, colour, t / 0.6), 0.3 + 0.7 * (t / 0.6));
  }
}

/** What the stone is at a place on the ball: its tone (steps of the ramp, up to 7 either way) plus 8, and 16 more in its second colour. */
type Look = (x: number, y: number) => number;

function lookOf(nature: SunNature, clock: number, grown: number, r: number): Look {
  const { marble, at, size, tone, hue, wave, pieces, bands, thin, capUp, capDown, capTone, spots, second, contrast } = nature;
  // How it is turned: round its own axis (leaning in the picture), from the screen's frame to the sun's.
  const turn = nature.shift + clock * nature.speed;
  const ct = Math.cos(turn);
  const st = Math.sin(turn);
  const cl = Math.cos(nature.lean);
  const sl = Math.sin(nature.lean);
  const m00 = cl * ct;
  const m01 = sl * ct;
  const m20 = -cl * st;
  const m21 = -sl * st;
  // Its pieces drift, each its own slow way.
  const now = new Float32Array(pieces * 3);
  for (let n = 0; n < pieces; n += 1) {
    let x = at[n * 3] + 0.09 * Math.sin(clock * 0.05 + n * 2.4);
    let y = at[n * 3 + 1] + 0.09 * Math.sin(clock * 0.043 + n * 4.1 + 1);
    let z = at[n * 3 + 2] + 0.09 * Math.sin(clock * 0.047 + n * 3.3 + 2);
    const long = 1 / Math.sqrt(x * x + y * y + z * z);
    now[n * 3] = x *= long;
    now[n * 3 + 1] = y *= long;
    now[n * 3 + 2] = z *= long;
  }
  const flow = clock * 0.03;
  const of = (t: number, other: boolean): number => Math.max(-7, Math.min(7, Math.round(t * grown))) + 8 + (other && second !== 0 ? 16 : 0);
  const pieceAt = new Uint8Array(pieces);
  for (let n = 0; n < pieces; n += 1) pieceAt[n] = of(tone[n] * 1.9 * contrast, hue[n] === 1);
  const light1 = of(2.2 * contrast, false);
  const light2 = of(0.9 * contrast, false);
  const plain = of(0, false);
  const dark1 = of(-1.6 * contrast, true);
  const dark2 = of(-3.2 * contrast, false);
  const darker = of(-5, true);
  const vein = of((capTone > 0 ? 3.4 : -3.6) * contrast, true);
  const cap = of(capTone * contrast, true);
  const spotDark = of(-6.5, false);
  const spotRim = of(-3.4, false);
  const fine = r >= 44;
  return (x, y) => {
    const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
    const px = m00 * x + m01 * y + st * z;
    const py = -sl * x + cl * y;
    const pz = m20 * x + m21 * y + ct * z;
    if (fine) {
      for (let k = 0; k < spots.length; k += 5) {
        const d = px * spots[k] + py * spots[k + 1] + pz * spots[k + 2];
        if (d > spots[k + 4]) return d > spots[k + 3] ? spotDark : spotRim;
      }
    }
    // (A slow bend in everything that is not a straight cut.)
    if (py < -capUp || py > capDown) {
      const bend = 0.035 * Math.sin(px * 4 + pz * 3 + wave[3]);
      if (py + bend < -capUp || py + bend > capDown) return cap;
    }
    switch (marble) {
      case 'slabs':
      case 'pieces': {
        let best = -9;
        let which = 0;
        for (let n = 0, k = 0; n < pieces; n += 1, k += 3) {
          const d = px * now[k] + py * now[k + 1] + pz * now[k + 2] + size[n];
          if (d > best) {
            best = d;
            which = n;
          }
        }
        return pieceAt[which];
      }
      case 'banded': {
        const v = py * bands + 0.22 * Math.sin(px * 2.6 + wave[3] + flow) + 0.14 * Math.sin(pz * 4.3 + px * 2 + wave[7]);
        const f = v - Math.floor(v);
        const odd = (Math.floor(v) & 1) === 0;
        return f < 0.16 ? dark2 : f < 0.5 ? (odd ? light1 : plain) : f < 0.62 ? light2 : odd ? dark1 : plain;
      }
      case 'swirled': {
        const a = px * wave[0] + py * wave[1] + pz * wave[2];
        const b = px * wave[4] + py * wave[5] + pz * wave[6];
        const c = px * wave[8] + py * wave[9] + pz * wave[10];
        const v = Math.sin(bands * 2 * a + 1.9 * Math.sin(2.6 * b + wave[3] + flow) + 0.9 * Math.sin(4.7 * c + wave[7] - flow));
        return v > 0.72 ? light1 : v > 0.25 ? light2 : v > -0.2 ? plain : v > -0.7 ? dark1 : dark2;
      }
      case 'veined': {
        const a = px * wave[0] + py * wave[1] + pz * wave[2];
        const b = px * wave[4] + py * wave[5] + pz * wave[6];
        const c = px * wave[8] + py * wave[9] + pz * wave[10];
        const v = Math.sin(bands * 1.8 * a + 1.5 * Math.sin(3.1 * b + wave[3]) + 0.7 * Math.sin(6.3 * c + wave[7] + flow));
        // (Never thinner than a cell or so, or it would break into dots.)
        const wide = Math.max((2.6 * bands) / r, thin * (1.2 + 0.9 * Math.sin(5 * b + wave[11])));
        if (v < wide && v > -wide) return vein;
        const u = Math.sin(bands * 2.4 * c + 1.3 * Math.sin(3.7 * a + wave[11] - flow) + wave[15]);
        if (r >= 60 && u < wide * 0.7 && u > -wide * 0.7 && v > 0) return vein;
        return v > 0.2 ? light2 : v > -0.6 ? plain : dark1;
      }
      case 'half': {
        const v = px * wave[0] + py * wave[1] * 0.5 + pz * wave[2] + 0.07 * Math.sin(py * 5 + wave[3] + flow) + 0.04 * Math.sin(py * 11 - px * 4 + wave[7]);
        return v > 0.34 ? light1 : v > 0.06 ? plain : v > -0.02 ? dark1 : darker;
      }
      case 'rings': {
        const v = (1 - (px * wave[0] + py * wave[1] + pz * wave[2])) * bands * 0.5 + 0.13 * Math.sin(4 * px + 3 * py + wave[3] + flow) + 0.08 * Math.sin(7 * pz - 3 * px + wave[7]);
        if (v < 0.34) return light1;
        const f = v - Math.floor(v);
        return f < 0.34 ? plain : f < 0.5 ? dark2 : f < 0.72 ? light2 : dark1;
      }
      default:
        return plain;
    }
  };
}

/**
 * A big sun. `core` is its brightest tone; `glow` (the GLOW knob) is how bright its halo is: none at 0. `heat`, `size` and
 * `dead` are what it is (`sunKind`), `which` its number.
 */
export function sunBurn(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, glow: number, colour: number, core: number, clock: number, which: number, heat: number, size: number, dead: boolean, cover?: Cover, calm = false): void {
  const nature = calm ? calmOf(natureOf(which, heat, size, dead)) : natureOf(which, heat, size, dead);
  drawMarble(pixels, w, h, cx, cy, r, glow, colour, core, clock, which, nature, cover);
}

export function drawMarble(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, glow: number, colour: number, core: number, clock: number, which: number, nature: SunNature, cover?: Cover): void {
  tonesOf(colour, core, 0);
  if (nature.second !== 0) {
    const other = hueTurned(colour, nature.second);
    tonesOf(other, mix(other, core, 0.8), TONES);
  }
  // While it is small on the screen it is nearly the plain disc, so it grows out of that.
  const grown = Math.min(1, Math.max(0, (r - CLOSE.sun) / (CLOSE.sun * 1.5)));
  const ball = r * (1 - (1 - nature.ball) * grown);
  drawBall(pixels, w, h, cx, cy, ball, grown, clock, nature, cover);
  if (grown > 0.3) {
    for (const ring of nature.rings) drawRing(pixels, w, h, cx, cy, r, ball, ring, clock);
  }
  if (glow > 0) {
    const breath = 1 + 0.035 * Math.sin(clock * 0.45 + nature.shift);
    bloomHalo(which, cx, cy, ball, r * (1 + nature.haloOut * breath), nature.haloLight * Math.min(1, glow * 1.8) * grown, nature.haloSteps, nature.haloFall, colour, nature.rays, r * (1 + nature.rayOut * breath), nature.rayLight * Math.min(1, glow * 1.8) * grown, nature.rayThin, nature.shift + clock * nature.speed * 0.6);
  }
}

/** The steps of the ball's own light across it: over this much of facing the light, this tone. */
const STEPS: ReadonlyArray<readonly [number, number]> = [[0.94, 12], [0.8, 11], [0.6, 9.4], [0.4, 7.6], [0.22, 6], [0.09, 4.4], [-2, 3.2]];
/** And how much of the stone's own tones shows there: its dark edge is one clean rim. */
const SHOWS: ReadonlyArray<readonly [number, number]> = [[0.22, 1], [0.09, 0.45], [-2, 0]];
const FLAT_STEPS: typeof STEPS = [[0.6, 9.6], [0.37, 7.4], [0.16, 5], [-2, 3.4]];
const FLAT_SHOWS: typeof SHOWS = [[0.37, 1], [0.16, 0.7], [-2, 0]];
const stepOf = [new Float32Array(65), new Float32Array(65)];
const showsAt = [new Float32Array(65), new Float32Array(65)];
(() => {
  const last = (steps: ReadonlyArray<readonly [number, number]>, at: number): number => (steps.find(([from]) => at >= from) ?? steps[steps.length - 1])[1];
  for (let n = 0; n <= 64; n += 1) {
    stepOf[0][n] = last(STEPS, n / 64);
    stepOf[1][n] = last(FLAT_STEPS, n / 64);
    showsAt[0][n] = last(SHOWS, n / 64);
    showsAt[1][n] = last(FLAT_SHOWS, n / 64);
  }
})();

function drawBall(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, grown: number, clock: number, nature: SunNature, cover?: Cover): void {
  const look = lookOf(nature, clock, grown, r);
  const lights = stepOf[nature.flat ? 1 : 0];
  const shows = showsAt[nature.flat ? 1 : 0];
  const rr = r * r;
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(w - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(h - 1, Math.ceil(cy + r));
  if (x0 > x1 || y0 > y1) return;
  // Toward where its light falls on it: near its middle, up and to one side, so it is a ball and not a plate.
  const litZ = Math.sqrt(1 - nature.litX * nature.litX - nature.litY * nature.litY);
  const lx = nature.litX / r;
  const ly = nature.litY / r;
  const lz = litZ / r;
  const shine = nature.shiny && r >= 20;
  // Where it shines: a small pale ellipse, half way out that way.
  const hx = cx + nature.litX * r * 1.15 - r * 0.12;
  const hy = cy + nature.litY * r * 1.15 - r * 0.16;
  const hw = r * 0.2;
  const hh = r * 0.13;
  const inkAt = (x: number, y: number, seen: number): number => {
    const dx = x + 0.5 - cx;
    const dy = y + 0.5 - cy;
    const dz = Math.sqrt(Math.max(0, rr - dx * dx - dy * dy));
    const light = dx * lx + dy * ly + dz * lz;
    const at = light <= 0 ? 0 : (light * 64) | 0;
    let t = lights[at] + ((seen & 15) - 8) * shows[at];
    if (shine) {
      const ex = (x + 0.5 - hx) / hw;
      const ey = (y + 0.5 - hy) / hh;
      const e = ex * ex + ey * ey + ex * ey * 0.6;
      if (e < 1) t += e < 0.45 ? 5 : 2.2;
    }
    const n = t < 0 ? 0 : t > 15 ? 15 : (t + 0.5) | 0;
    return ramp[seen >= 16 ? n + TONES : n];
  };
  const fill = (x: number, y: number, side: number): void => {
    const right = Math.min(x1 + 1, x + side);
    const down = Math.min(y1 + 1, y + side);
    for (let yy = Math.max(y, y0); yy < down; yy += 1) {
      const dy = yy + 0.5 - cy;
      const room = rr - dy * dy;
      if (room <= 0) continue;
      const half = Math.sqrt(room);
      const from = Math.max(x, x0, Math.ceil(cx - half - 0.5));
      const to = Math.min(right - 1, Math.floor(cx + half - 0.5));
      for (let xx = from, at = yy * w + from; xx <= to; xx += 1, at += 1) pixels[at] = inkAt(xx, yy, flatSeen);
    }
  };
  let flatSeen = 8;
  const seenAt = (x: number, y: number): number => {
    let ux = (x + 0.5 - cx) / r;
    let uy = (y + 0.5 - cy) / r;
    const d = ux * ux + uy * uy;
    if (d > 1) {
      const k = 1 / Math.sqrt(d);
      ux *= k;
      uy *= k;
    }
    return look(ux, uy);
  };
  /** A square of it: whole where its corners and its middle are of one piece, or else its four quarters. */
  const square = (x: number, y: number, side: number): void => {
    // Wholly off the ball: nothing.
    const nx = cx < x ? x - cx : cx > x + side ? cx - x - side : 0;
    const ny = cy < y ? y - cy : cy > y + side ? cy - y - side : 0;
    if (nx * nx + ny * ny > rr) return;
    if (x > x1 || y > y1 || x + side <= 0 || y + side <= 0) return;
    if (cover !== undefined) {
      const top = Math.max(0, y);
      const end = Math.min(h - 1, y + side - 1);
      if (cover.from[top] <= x && cover.to[top] >= x + side - 1 && cover.from[end] <= x && cover.to[end] >= x + side - 1) return;
    }
    const a = seenAt(x, y);
    if (side === 1) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      if (x >= x0 && y >= y0 && dx * dx + dy * dy < rr) pixels[y * w + x] = inkAt(x, y, a);
      return;
    }
    // (Near its edge everything crowds: looked at every other cell.)
    const ex = Math.max(Math.abs(x - cx), Math.abs(x + side - cx));
    const ey = Math.max(Math.abs(y - cy), Math.abs(y + side - cy));
    if ((side <= 2 || ex * ex + ey * ey < rr * 0.72) && a === seenAt(x + side - 1, y) && a === seenAt(x, y + side - 1) && a === seenAt(x + side - 1, y + side - 1) && (side <= 2 || a === seenAt(x + (side >> 1), y + (side >> 1)))) {
      flatSeen = a;
      fill(x, y, side);
      return;
    }
    const half = side >> 1;
    square(x, y, half);
    square(x + half, y, half);
    square(x, y + half, half);
    square(x + half, y + half, half);
  };
  const thin = nature.marble === 'veined';
  const side = r < 30 || thin ? 4 : r < 110 ? 8 : 16;
  const left = Math.floor(x0 / side) * side;
  for (let y = Math.floor(y0 / side) * side; y <= y1; y += side) for (let x = left; x <= x1; x += side) square(x, y, side);
}

/** A ring of light round it (or, tilted, across it: its far half behind the ball). */
function drawRing(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, ball: number, ring: SunRing, clock: number): void {
  const wide = Math.max(1.2, (ring.to - ring.from) * r);
  const out = ring.to * r;
  const from = out - wide;
  const ink = ramp[ring.tone];
  const y0 = Math.max(0, Math.floor(cy - out));
  const y1 = Math.min(h - 1, Math.ceil(cy + out));
  const x0 = Math.max(0, Math.floor(cx - out));
  const x1 = Math.min(w - 1, Math.ceil(cx + out));
  const tilted = ring.tilt < 1;
  const c = Math.cos(ring.lean);
  const s = Math.sin(ring.lean);
  const spun = clock * 0.06 + ring.lean;
  for (let y = y0; y <= y1; y += 1) {
    const dy = y + 0.5 - cy;
    // (The hollow of an upright ring is skipped.)
    const hollow = tilted || dy * dy >= from * from ? -1 : Math.sqrt(from * from - dy * dy) - 1;
    for (let x = x0; x <= x1; x += 1) {
      const dx = x + 0.5 - cx;
      if (hollow > 0 && dx > -hollow && dx < hollow) {
        x = Math.max(x, Math.min(x1, Math.floor(cx + hollow - 0.5)));
        continue;
      }
      if (tilted) {
        const u = dx * c + dy * s;
        const v = (dy * c - dx * s) / ring.tilt;
        const e = u * u + v * v;
        if (e < from * from || e > out * out) continue;
        if (v < 0 && dx * dx + dy * dy < ball * ball) continue;
        // (Its far side a little dimmer.)
        pixels[y * w + x] = v < 0 ? ramp[Math.max(0, ring.tone - 4)] : ink;
        continue;
      }
      const d = dx * dx + dy * dy;
      if (d < from * from || d > out * out) continue;
      if (ring.arcs > 0) {
        const a = ((Math.atan2(dy, dx) + spun) / TURN) * ring.arcs;
        if (a - Math.floor(a) < ring.gap) continue;
      }
      pixels[y * w + x] = ink;
    }
  }
}

/* ------------------------------------------------------------------ what it shines on */
/** THE BLOOM: a planet's lit edge takes its sun's colour, dithered in over its last few cells (its lit side only). */
const EDGE = 0.08;
export function sunEdge(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lx: number, ly: number, lz: number, colour: number): void {
  const wide = Math.max(1, r * EDGE);
  const inner = (r - wide) * (r - wide);
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(h - 1, Math.ceil(cy + r));
  const red = (colour & 255) * 0.62;
  const green = ((colour >>> 8) & 255) * 0.62;
  const blue = ((colour >>> 16) & 255) * 0.62;
  for (let y = y0; y <= y1; y += 1) {
    const dy = y + 0.5 - cy;
    const room = r * r - dy * dy;
    if (room <= 0) continue;
    const half = Math.sqrt(room);
    const skip = inner - dy * dy > 0 ? Math.sqrt(inner - dy * dy) : 0;
    const from = Math.max(0, Math.ceil(cx - half - 0.5));
    const to = Math.min(w - 1, Math.floor(cx + half - 0.5));
    for (let x = from; x <= to; x += 1) {
      const dx = x + 0.5 - cx;
      if (dx > -skip && dx < skip) {
        x = Math.max(x, Math.min(to, Math.floor(cx + skip - 0.5)));
        continue;
      }
      const d2 = dx * dx + dy * dy;
      const z = Math.sqrt(Math.max(0, 1 - d2 / (r * r)));
      const facing = (dx / r) * lx + (dy / r) * ly - z * lz;
      if (facing <= 0.05) continue;
      const k = (1 - (r - Math.sqrt(d2)) / wide) * Math.min(1, facing * 1.8);
      if (k <= BAYER[(x & 3) + ((y & 3) << 2)]) continue;
      const i = y * w + x;
      const was = pixels[i];
      pixels[i] = pixel(Math.round(Math.max(was & 255, red)), Math.round(Math.max((was >>> 8) & 255, green)), Math.round(Math.max((was >>> 16) & 255, blue)));
    }
  }
}
