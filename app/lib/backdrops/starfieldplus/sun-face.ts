/**
 * A SUN UP CLOSE HAS A FACE OF ITS OWN, THAT MOVES (2027-01-02). One strong colour by its heat, in flat steps; what is seen on it has a cause:
 *
 * - IT BOILS where its outer gas carries its heat (under about 1.4 of ours): cells well up, spread and sink along dark lanes. Their size goes as warmth against its own pull, so a small sun's are
 *   many and tiny. (Told larger than they are, or no dot could show one.)
 * - SPOTS where there is such gas AND spin: a field holds the heat down. A young quick sun has many and large ones; ours ages, slows and keeps a few, in two belts that creep to its middle. The
 *   smallest suns boil to the heart, and theirs stand near the poles. Round a pair of them the gas is brighter, and now and then one flares.
 * - LOOPS stand from one of a pair to the other, where that field runs: thin, small, seen best at the rim. Never a wreath of flames.
 * - THE RING off its edge is the thin hot gas over such a skin: whole and broad round a young one, open at the poles of a quiet one, none round a hot one.
 * - A HEAVY SUN has a smooth skin, and its face comes of its spin and its ringing: it turns fast, so it is flattened, bright at its poles and dimmer at its waist, and slow waves go round it. One in
 *   ten has kept a field from its birth, which holds its metals in great still patches. One in five of the quickest has thrown a ring of gas off its waist.
 * - ONE SYSTEM IN FIFTY was born of gas that had been a black hole of the universe before, and keeps its colours: any of the wheel, and a second beside it, in bands or in countries that never mixed.
 *   (They gather where those holes came apart: `mix.ts`, `../cyclical/darkmatter.ts`. That gas can keep a colour so is OMEGA's own law, not physics.)
 * - A CLOSE PARTNER draws a sun out to a point toward it, as far as it fills the room its own pull holds (Roche).
 * - AN EMBER is smooth, hard and tiny; round some lies a thin ring of what was its worlds, ground to dust.
 * - ITS RIM IS DARKER: there we look slantwise into its upper, cooler gas.
 *
 * THE SAME FOR EVERYBODY: a formula of the sun and the gas's own moment. Its skin is made for whole beats of that clock (`KEY`), ahead of time and a few rows a picture, and the picture stands
 * between two of them; so how quick a computer is changes nothing. Its axis stands in space: go round the sun and its face goes round.
 */
import { mix, pixel } from '../engine';
import { bloomHalo, deepOf, hueTurned } from './bloom';
import { atWay, lot, wayOf } from './giant';
import { noise } from './nebula/volume';

export const FACE = {
  /** Places along a side of the ball unfolded; the beat it is made for (seconds of the gas's clock); and the most rows of it made in a picture (as many as the beat asks: two or three at 60 a second). */
  side: 224,
  key: 1.25,
  most: 32,
  /** How long a spot stands, from one to the next in its place; how many places there are; and how long the belts take to creep down. */
  spot: 70,
  places: 9,
  creeps: 420,
} as const;

/** What a sun's face is like. */
export type Face = {
  readonly seed: number;
  /** Its cells: how wide (its radius 1; 0: none), how long one lasts. */
  readonly cell: number;
  readonly lasts: number;
  /** How much field it makes, 0 to 1: its spots, loops, ring and rays. How large its spots are, and how far from its middle they begin and end (radians). */
  readonly active: number;
  readonly large: number;
  readonly high: number;
  readonly low: number;
  /** How fast it turns (radians a second), and how much slower its poles. */
  readonly spin: number;
  readonly shear: number;
  /** How flat its spin makes it, 0 to 1 (a fifth at most); its waves: how strong, and how many go round. */
  readonly flat: number;
  readonly waves: number;
  readonly lobes: number;
  /** Patches of metals in a field kept from its birth; a ring of gas off its waist (round an ember: of dust). */
  readonly patches: boolean;
  readonly thrown: boolean;
  /** An ember. */
  readonly ember: boolean;
  /** One born of what was a black hole of the universe before (`mix.ts`): how its two colours lie, in bands or in countries; 0: none of it. */
  readonly strange: 0 | 1 | 2;
};

const clamp = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const TAU = Math.PI * 2;
const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (n) => (n + 0.5) / 16);

/** A sun of this weight (ours: 1), that has shone so long (`old`, 0 to 1, as `sun-now.ts` has it). */
export function faceOf(seed: number, weight: number, old: number, ember = false, strange = false): Face {
  const own = (n: number): number => lot(seed, n, 900);
  const gas = ember ? 0 : 1 - smooth(1.25, 1.6, weight);
  const small = 1 - smooth(0.3, 0.45, weight);
  // (Warmth against pull, `T R / M`, along the line of steady suns: R as M^0.85, T as M^0.55.)
  const scale = weight ** 0.4;
  // (A sun's wind slows it as the root of its years: Skumanich 1972. The smallest take far longer over it.)
  const aged = Math.sqrt(clamp(old)) * (1 - 0.55 * small);
  const active = gas * clamp((1 - 0.82 * aged) * (0.8 + 0.4 * own(1)));
  const turnsIn = gas > 0.5 ? 46 + 190 * aged + 30 * own(2) : 34 + 40 * own(2);
  const hot = ember ? 0 : 1 - gas;
  const quick = hot * (0.35 + 0.65 * own(3));
  const patches = hot > 0.5 && weight < 9 && own(4) < 0.14;
  const two = !strange || ember ? 0 : own(10) < 0.5 ? 1 : 2;
  return {
    seed,
    cell: gas <= 0.02 || two === 1 ? 0 : 0.125 * scale * (0.9 + 0.2 * own(5)),
    lasts: 7 + 5 * scale,
    active,
    large: (0.075 + 0.075 * active) * (1 + 0.7 * small),
    high: small > 0.5 ? 1.25 : 0.62 + 0.25 * (1 - aged),
    low: small > 0.5 ? 0.75 : 0.14,
    spin: ember ? TAU / 90 : TAU / turnsIn,
    shear: 0.22 * (1 - small),
    flat: patches ? 0 : quick,
    waves: patches ? 0 : hot * (0.55 + 0.45 * own(6)),
    lobes: 2 + Math.floor(own(7) * 4),
    patches,
    thrown: ember ? own(9) < 0.4 : hot > 0.5 && weight > 2.6 && weight < 18 && own(3) > 0.72 && !patches,
    ember,
    strange: two,
  };
}

/* ------------------------------------------------------------------ what stands on it at a moment */
const stir = (a: number, b: number, c: number, d: number): number => {
  let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b) ^ Math.imul(c, 0xc2b2ae35) ^ Math.imul(d, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
  return (h ^ (h >>> 16)) >>> 0;
};
/** A pair of spots: the one that leads and the one that follows (x, y, z on its ball), how wide each, how far it has come up (0 to 1), and a flare over it (0 to 1). */
export type Pair = { readonly a: readonly [number, number, number]; readonly b: readonly [number, number, number]; readonly wideA: number; readonly wideB: number; readonly up: number; readonly flare: number; readonly high: number };
const on = (lat: number, lon: number): [number, number, number] => [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
export function pairsOf(face: Face, clock: number): Pair[] {
  const pairs: Pair[] = [];
  // (One in bands has none: its gas lies in layers and does not boil, and spots on stripes would be a planet's.)
  if (face.active <= 0.02 || face.strange === 1) return pairs;
  const { seed } = face;
  for (let j = 0; j < FACE.places; j += 1) {
    const t = clock / FACE.spot + lot(seed, j, 60);
    const which = Math.floor(t);
    const roll = (n: number): number => lot(seed, j, which * 16 + n);
    if (roll(1) >= 0.16 + 0.84 * face.active) continue;
    const since = t - which;
    const up = smooth(0, 0.16, since) * (1 - smooth(0.68, 1, since));
    if (up <= 0) continue;
    // (Each belt begins high and creeps toward its middle, then the next begins: ours takes eleven years over it.)
    const creep = ((clock - since * FACE.spot) / FACE.creeps + lot(seed, 1, 61)) % 1;
    const from = face.high + (face.low - face.high) * (creep < 0 ? creep + 1 : creep);
    const lat = (roll(2) < 0.5 ? -1 : 1) * Math.max(0.06, from + 0.26 * (roll(3) - 0.5));
    const lon = TAU * roll(4) - face.shear * face.spin * FACE.spot * since * Math.sin(lat) ** 2;
    const wide = face.large * (0.6 + 0.8 * roll(5) ** 2);
    const apart = (wide * 2.6) / Math.max(0.3, Math.cos(lat));
    // (It bursts once in its life, if it is strong enough: a moment.)
    const bursts = 0.25 + 0.4 * roll(6);
    const flare = roll(7) < face.active * 0.6 ? smooth(bursts - 0.012, bursts, since) * (1 - smooth(bursts, bursts + 0.05, since)) : 0;
    pairs.push({ a: on(lat, lon), b: on(lat * 1.12 + Math.sign(lat) * 0.02, lon + apart), wideA: wide, wideB: wide * (0.45 + 0.3 * roll(8)), up, flare, high: 0.3 + 0.6 * roll(9) ** 2 });
  }
  return pairs;
}

/* ------------------------------------------------------------------ its skin: at each place, how many steps lighter or darker than its own colour */
const way = new Float32Array(3);
const PATCHES = 14;
const shares = new Float32Array(PATCHES);
function rowOf(face: Face, clock: number, pairs: readonly Pair[], side: number, row: number, into: Float32Array): void {
  const { seed, cell, lasts } = face;
  const beat = clock / lasts;
  const [ox, oy] = [(seed % 89) * 0.37, (seed % 61) * 0.53];
  for (let i = 0; i < side; i += 1) {
    wayOf(i, row, side, way);
    const [x, y, z] = way;
    let v = 0;
    if (cell > 0) {
      const [gx, gy, gz] = [x / cell + 50, y / cell + 50, z / cell + 50];
      const [ix, iy, iz] = [Math.floor(gx), Math.floor(gy), Math.floor(gz)];
      let near = 9;
      let next = 9;
      let strong = 0;
      for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) for (let c = -1; c <= 1; c += 1) {
        // (Each is born, swells and is gone by itself; the next one stands a little elsewhere.)
        const own = stir(ix + a, iy + b, iz + c, seed);
        const t = beat + (own & 1023) / 1024;
        const which = Math.floor(t);
        const at = stir(own, which, 7, 11);
        const live = 4 * (t - which) * (1 - t + which);
        const dx = ix + a + (at & 1023) / 1024 - gx;
        const dy = iy + b + ((at >>> 10) & 1023) / 1024 - gy;
        const dz = iz + c + ((at >>> 20) & 1023) / 1024 - gz;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.5 * (1 - live);
        if (d < near) {
          next = near;
          near = d;
          strong = live;
        } else if (d < next) next = d;
      }
      const lane = smooth(0.02, 0.3, next - near);
      // (Deeper down far larger cells turn over, and lift whole countries of the small ones.)
      const deep = noise(x * 1.7 + ox, y * 1.7 + clock * 0.006, z * 1.7 + oy) - 0.5;
      v = -2.3 * (1 - lane) + lane * (1.5 * strong * smooth(0.75, 0.2, near) + 0.2) + (4 + 2 * face.active) * deep;
    }
    if (face.waves > 0) {
      // Flattened by its spin it is hotter at its poles, and it rings: waves go round it.
      const flat = Math.sqrt(Math.max(0, 1 - y * y));
      const round = Math.atan2(z, x);
      const bend = noise(x * 1.3 + ox, y * 1.3 + oy, z * 1.3) - 0.5;
      const wave = Math.cos(face.lobes * round + 2.2 * bend + clock * (0.1 + 0.05 * lot(seed, 2, 62)) + y * 2.4) * flat ** 2 * (0.55 + 0.9 * Math.abs(Math.sin(2.1 * y + 1.5 * bend)));
      v += 6.5 * face.flat * (y * y - 0.3) + 4 * face.waves * wave + 2 * bend;
    }
    if (face.patches) {
      let best = -9;
      for (let n = 0; n < PATCHES; n += 1) {
        const zz = 1 - (2 * (n + 0.5)) / PATCHES;
        const a = n * 2.39996 + TAU * lot(seed, 3, 63);
        const r = Math.sqrt(1 - zz * zz);
        const d = x * r * Math.cos(a) + y * zz + z * r * Math.sin(a) + 0.22 * lot(seed, n, 64) + 0.2 * (noise(x * 2.6 + ox + n * 7, y * 2.6 + clock * 0.01, z * 2.6) - 0.5);
        shares[n] = d;
        if (d > best) best = d;
      }
      // (Gas has no cut edge: from one patch to the next is a slope, a few steps wide.)
      let [sum, all] = [0, 0];
      for (let n = 0; n < PATCHES; n += 1) {
        const near = shares[n] - best + 0.16;
        if (near <= 0) continue;
        sum += near * near * (((n * 2) % 5) - 2);
        all += near * near;
      }
      v += (2.1 * sum) / all;
    }
    if (face.strange === 1) v += 2.7 * Math.sin(y * 11 + 1.1 * Math.sin(2.1 * x + ox) + 0.7 * Math.sin(3.3 * z + oy + clock * 0.03)) + 1.6 * (noise(x * 2 + ox, y * 2, z * 2 + clock * 0.02) - 0.5);
    for (const p of pairs) {
      const da = Math.hypot(x - p.a[0], y - p.a[1], z - p.a[2]);
      const db = Math.hypot(x - p.b[0], y - p.b[1], z - p.b[2]);
      const reach = p.wideA * 3.4;
      if (da > reach && db > reach) continue;
      const rough = noise(x * 15 + ox, y * 15, z * 15 + oy) - 0.5;
      // The gas round them is brighter.
      const bright = smooth(1, 0.55, Math.min(da / (p.wideA * 3), db / (p.wideA * 2.4)) + 0.5 * rough);
      v += 2.4 * p.up * bright;
      const [ka, kb] = [da / (p.wideA * p.up) + 0.34 * rough, db / (p.wideB * p.up) + 0.34 * rough];
      const k = Math.min(ka, kb);
      if (k < 1) v = k < 0.56 ? -8.5 : -4.6;
      if (p.flare > 0) v += 11 * p.flare * smooth(1, 0.3, Math.hypot(x - (p.a[0] + p.b[0]) / 2, y - (p.a[1] + p.b[1]) / 2, z - (p.a[2] + p.b[2]) / 2) / (p.wideA * 2.2) + 0.6 * rough);
    }
    into[row * side + i] = v;
  }
}

/** Two beats of its skin and the one being made; `rough`: the two that stand were made from every fourth place, and are being made again whole. */
type Skin = { face: Face; key: number; a: Float32Array; b: Float32Array; c: Float32Array; row: number; rough: number; fa: Float32Array; fb: Float32Array; now: Float32Array; at: number };
const skins = new Map<number, Skin>();
const pairsAt = { seed: -1, key: NaN, active: -1, pairs: [] as Pair[] };
function pairsFor(face: Face, key: number): Pair[] {
  if (pairsAt.seed !== face.seed || pairsAt.key !== key || pairsAt.active !== face.active) Object.assign(pairsAt, { seed: face.seed, key, active: face.active, pairs: pairsOf(face, key * FACE.key) });
  return pairsAt.pairs;
}
const COARSE = FACE.side / 4;
const few = new Float32Array(COARSE * COARSE);
function roughOf(face: Face, key: number, into: Float32Array): void {
  const { side } = FACE;
  const pairs = pairsFor(face, key);
  for (let row = 0; row < COARSE; row += 1) rowOf(face, key * FACE.key, pairs, COARSE, row, few);
  for (let j = 0; j < side; j += 1) for (let i = 0; i < side; i += 1) {
    wayOf(i, j, side, way);
    into[j * side + i] = atWay(few, COARSE, way[0], way[1], way[2]);
  }
}
/** How many pictures the whole one takes to come up through the rough one. */
const COMES = 6;

/** Its skin at `clock`, as steps from its own colour. */
function skinOf(given: Face, clock: number, still: boolean): Float32Array {
  const { side, key: beat, most } = FACE;
  const key = Math.floor(clock / beat);
  let skin = skins.get(given.seed);
  const size = side * side;
  const fresh = skin === undefined;
  if (skin === undefined) {
    if (skins.size > 4) skins.delete(skins.keys().next().value as number);
    const made = (): Float32Array => new Float32Array(size);
    skin = { face: given, key, a: made(), b: made(), c: made(), row: 0, rough: 0, fa: made(), fb: made(), now: made(), at: NaN };
    skins.set(given.seed, skin);
  }
  if (still) {
    if (!fresh) return skin.now;
    for (let row = 0; row < side; row += 1) rowOf(given, clock, pairsOf(given, clock), side, row, skin.now);
    return skin.now;
  }
  let changed = fresh;
  // On to the next beat, if that one is ready; else (time was dragged, or runs too fast for it) at once and rough.
  if (!fresh && key === skin.key + 1 && skin.rough === 0 && skin.row >= side - most) {
    for (; skin.row < side; skin.row += 1) rowOf(skin.face, (key + 1) * beat, pairsFor(skin.face, key + 1), side, skin.row, skin.c);
    [skin.a, skin.b, skin.c] = [skin.b, skin.c, skin.a];
    skin.key = key;
    skin.row = 0;
    skin.face = given; // (It ages a little: what is made from now on is of it as it is now.)
  } else if (!fresh && key === skin.key + 1) {
    // (Overtaken by the clock while it was being made, as on a slow computer after a jump: what is done is kept, and only the newest beat is rough.)
    if (skin.rough === 0) {
      skin.fb.set(skin.b);
      [skin.fa, skin.fb, skin.c] = [skin.fb, skin.c, skin.fa];
      skin.row += side;
    } else {
      [skin.fa, skin.fb] = [skin.fb, skin.fa];
      skin.row = Math.max(0, skin.row - side);
    }
    [skin.a, skin.b] = [skin.b, skin.a];
    Object.assign(skin, { face: given, key, rough: 1 });
    roughOf(given, key + 1, skin.b);
    changed = true;
  } else if (fresh || key !== skin.key) {
    Object.assign(skin, { face: given, key, row: 0, rough: 1 });
    roughOf(given, key, skin.a);
    roughOf(given, key + 1, skin.b);
    changed = true;
  }
  const { face } = skin;
  const share = clock / beat - key;
  if (skin.rough > 0) {
    if (skin.row < side * 2) {
      for (let k = 0; k < most && skin.row < side * 2; k += 1, skin.row += 1) {
        const second = skin.row >= side;
        const of = key + (second ? 1 : 0);
        rowOf(face, of * beat, pairsFor(face, of), side, skin.row % side, second ? skin.fb : skin.fa);
      }
    } else {
      const part = 1 / (COMES + 1 - skin.rough);
      for (let n = 0; n < size; n += 1) {
        skin.a[n] += (skin.fa[n] - skin.a[n]) * part;
        skin.b[n] += (skin.fb[n] - skin.b[n]) * part;
      }
      changed = true;
      skin.rough += 1;
      if (skin.rough > COMES) {
        skin.rough = 0;
        skin.row = 0;
      }
    }
  } else {
    const want = Math.min(side, Math.ceil(side * share * 1.12), skin.row + most);
    for (; skin.row < want; skin.row += 1) rowOf(face, (key + 2) * beat, pairsFor(face, key + 2), side, skin.row, skin.c);
  }
  if (changed || skin.at !== clock) {
    const { a, b, now } = skin;
    for (let n = 0; n < size; n += 1) now[n] = a[n] + (b[n] - a[n]) * share;
    skin.at = clock;
  }
  return skin.now;
}

/* ------------------------------------------------------------------ its colour */
export const TONES = 16;
/** Its own tone among them, and its ring's. */
const OWN = 9;
/** A colour with no less than `least` of it colour (a white one stays white). */
function strong(colour: number, least: number): number {
  const [r, g, b] = [colour & 255, (colour >>> 8) & 255, (colour >>> 16) & 255];
  const top = Math.max(r, g, b);
  const span = top - Math.min(r, g, b);
  if (span < top * 0.05) return colour;
  const by = Math.max(1, (top * least) / span);
  const part = (c: number): number => Math.round(Math.max(0, top - (top - c) * by) * (255 / top));
  return pixel(part(r), part(g), part(b));
}
/** A sun's colour close up by its heat: the order a glowing thing goes through, strong and clean (from afar its light washes it paler). */
const BY_HEAT: ReadonlyArray<readonly [number, number, number, number]> = [[0, 226, 34, 20], [0.07, 246, 62, 20], [0.16, 255, 104, 18], [0.25, 255, 150, 22], [0.33, 255, 198, 34], [0.41, 255, 226, 104], [0.47, 255, 244, 206], [0.52, 232, 240, 255], [0.6, 196, 218, 255], [0.72, 128, 178, 255], [0.86, 70, 128, 255], [1, 58, 92, 255]];
function glowing(heat: number): number {
  let n = 1;
  while (n < BY_HEAT.length - 1 && BY_HEAT[n][0] < heat) n += 1;
  const [a, b] = [BY_HEAT[n - 1], BY_HEAT[n]];
  const t = clamp((heat - a[0]) / (b[0] - a[0]));
  return pixel(Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t), Math.round(a[3] + (b[3] - a[3]) * t));
}
/** Its own colour: by its heat (`byHeat`), growing out of the paler one it has from afar (`grown`); in another way of seeing, or another set of colours, what that makes of it. */
export function ownColour(seen: number, heat: number, byHeat: boolean, grown: number): number {
  return byHeat ? mix(seen, glowing(heat), grown) : mix(seen, strong(seen, 0.62), grown);
}
/** How far its face has come up at this size, 0 to 1. */
export const grownAt = (r: number, from: number): number => smooth(from * 0.6, from * 2.4, r);
/** Its tones, all of one hue: from the dark of a spot (which still shines: under a world's sky nothing may look through it) through its own to the white of its hottest gas. */
export function faceInks(own: number, ground: number): Uint32Array {
  const deep = deepOf(own);
  const pale = mix(own, pixel(255, 253, 244), 0.86);
  return Uint32Array.from({ length: TONES }, (_, n) => (n <= OWN ? mix(mix(ground, deep, 0.5), mix(deep, own, (n / OWN) ** 1.15), 0.3 + 0.7 * (n / OWN) ** 0.7) : mix(own, pale, ((n - OWN) / (TONES - 1 - OWN)) ** 1.15)));
}

/** The same in its second colour, for one of the strange ones: a neighbour on the wheel. */
export const secondInks = (face: Face, own: number, ground: number): Uint32Array | null => (face.strange === 0 ? null : faceInks(hueTurned(own, (lot(face.seed, 11, 900) < 0.5 ? -1 : 1) * (28 + 34 * lot(face.seed, 12, 900))), ground));

/** How far a sun of `mass` and `radius` is drawn out toward a partner of `other`, `apart` from it: 0 while it stands well inside the room its own pull holds (Eggleton 1983), 1 where it fills it. */
export function pulledBy(mass: number, radius: number, other: number, apart: number): number {
  const q = Math.cbrt(mass / other);
  const room = (apart * 0.49 * q * q) / (0.6 * q * q + Math.log(1 + q));
  return smooth(0.45, 1, radius / room);
}

/* ------------------------------------------------------------------ drawing it */
type Ways = { readonly rx: number; readonly ry: number; readonly rz: number; readonly ux: number; readonly uy: number; readonly uz: number; readonly fx: number; readonly fy: number; readonly fz: number };
/** How light it is from its middle to its rim, in clean steps: (from this much of facing us, this tone). */
const LIGHT: ReadonlyArray<readonly [number, number]> = [[0.93, 10.4], [0.8, 9.9], [0.62, 9], [0.45, 7.9], [0.3, 6.7], [0.17, 5.4], [0, 4.2]];
const HOT: ReadonlyArray<readonly [number, number]> = [[0.9, 10.6], [0.7, 10], [0.42, 9.1], [0.2, 8], [0, 6.6]];
const table = (steps: ReadonlyArray<readonly [number, number]>): Float32Array => Float32Array.from({ length: 64 }, (_, n) => (steps.find(([from]) => (n + 0.5) / 64 >= from) ?? steps[steps.length - 1])[1]);
const [LIT, LIT_HOT] = [table(LIGHT), table(HOT)];
const put = (pixels: Uint32Array, w: number, h: number, x: number, y: number, ink: number): void => {
  if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = ink;
};

/** From its picture (right, down, toward us) into its own frame (its axis the second), as nine numbers by rows; and turned as far as it is at `clock`. */
export function frameOf(face: Face, axis: readonly [number, number, number], ways: Ways, clock: number): Float64Array {
  const l = Math.hypot(...axis) || 1;
  const [x, y, z] = [axis[0] / l, axis[1] / l, axis[2] / l];
  // (Any way square to it, always the same one.)
  let e = Math.abs(y) < 0.9 ? [z, 0, -x] : [0, -z, y];
  const m = Math.hypot(e[0], e[1], e[2]);
  e = [e[0] / m, e[1] / m, e[2] / m];
  const g = [e[1] * z - e[2] * y, e[2] * x - e[0] * z, e[0] * y - e[1] * x];
  const turn = clock * face.spin + TAU * lot(face.seed, 2, 2);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const first = [c * e[0] + s * g[0], c * e[1] + s * g[1], c * e[2] + s * g[2]];
  const third = [c * g[0] - s * e[0], c * g[1] - s * e[1], c * g[2] - s * e[2]];
  const into = new Float64Array(9);
  [first, [x, y, z], third].forEach((v, n) => into.set([v[0] * ways.rx + v[1] * ways.ry + v[2] * ways.rz, -(v[0] * ways.ux + v[1] * ways.uy + v[2] * ways.uz), -(v[0] * ways.fx + v[1] * ways.fy + v[2] * ways.fz)], n * 3));
  return into;
}

/**
 * Draws one: `r` its radius on the picture (cells), `from` the radius its face begins to show at, `bright` how much of its light it shows; `axis` what it turns round, in space; `toward`, `drawn`: where a near partner is
 * on the picture (radians), and how far it draws the gas out to it (0 to 1).
 */
export function drawFace(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, from: number, face: Face, inks: Uint32Array, clock: number, bright: number, axis: readonly [number, number, number], ways: Ways, toward = 0, drawn = 0, still = false, second: Uint32Array | null = null): void {
  const { side } = FACE;
  const [o1, o2, flow] = [(face.seed % 71) * 0.4, (face.seed % 53) * 0.7, clock * 0.02];
  const now = skinOf(face, clock, still);
  const f = frameOf(face, axis, ways, clock);
  const grown = grownAt(r, from);
  // (A cell narrower than two dots is not drawn: it would be sand. Its gas is there, and its light the same.)
  const shows = grown * (face.cell > 0 ? 0.35 + 0.65 * smooth(1.6, 4, face.cell * r) : 1);
  const light = face.cell > 0 ? LIT : LIT_HOT;
  // How its axis lies on the picture: it is flattened along that, by how far it is seen from the side.
  const [px, py] = [f[3], f[4]];
  const tilt = Math.hypot(px, py);
  const squash = 1 / (1 - 0.19 * face.flat * tilt * tilt) - 1;
  const [qx, qy] = tilt > 1e-6 ? [px / tilt, py / tilt] : [0, 1];
  const [tx, ty] = [Math.cos(toward), Math.sin(toward)];
  const far = r * (1 + 0.5 * drawn) + 1;
  const [x0, x1] = [Math.max(0, Math.floor(cx - far)), Math.min(w - 1, Math.ceil(cx + far))];
  const [y0, y1] = [Math.max(0, Math.floor(cy - far)), Math.min(h - 1, Math.ceil(cy + far))];
  const dim = (1 - bright) * 5;
  for (let y = y0; y <= y1; y += 1) {
    const dy = (y + 0.5 - cy) / r;
    const line = (y & 3) << 2;
    for (let x = x0; x <= x1; x += 1) {
      let vx = (x + 0.5 - cx) / r;
      let vy = dy;
      if (squash > 0) {
        const along = (vx * qx + vy * qy) * squash;
        vx += along * qx;
        vy += along * qy;
      }
      if (drawn > 0) {
        const at = vx * tx + vy * ty;
        if (at > 0) {
          const d = Math.hypot(vx, vy);
          const less = 1 / (1 + 0.45 * drawn * (at / Math.max(1e-6, d)) ** 6);
          vx *= less;
          vy *= less;
        }
      }
      const m2 = 1 - vx * vx - vy * vy;
      if (m2 <= 0) continue;
      const mu = Math.sqrt(m2);
      const [bx, by, bz] = [f[0] * vx + f[1] * vy + f[2] * mu, f[3] * vx + f[4] * vy + f[5] * mu, f[6] * vx + f[7] * vy + f[8] * mu];
      const v = atWay(now, side, bx, by, bz);
      const tone = light[(mu * 63.99) | 0] + v * shows * (0.45 + 0.55 * Math.min(1, mu * 2.2)) - dim;
      const low = Math.floor(tone);
      // (Flat steps, and only the narrowest dithered seam between two.)
      const n = tone - low > 0.44 + 0.12 * BAYER[line + (x & 3)] ? low + 1 : low;
      const other = second !== null && (face.strange === 1 ? Math.sin(by * 5.5 + 0.9 * Math.sin(2.1 * bx + o1) + flow) : Math.sin(2.3 * bx + 1.5 * Math.sin(2 * by + o1 + flow) + o2) + 0.6 * Math.sin(3.1 * bz + 1.2 * by - flow)) > 0.42;
      pixels[y * w + x] = (other ? second : inks)[n < 0 ? 0 : n >= TONES ? TONES - 1 : n];
    }
  }
  if (r >= 16 && face.active > 0) loops(pixels, w, h, cx, cy, r, face, f, inks, clock);
  if (grown > 0.25) ring(pixels, w, h, cx, cy, r, face, f, inks, grown, tx, ty, drawn);
}

/** The loops: from one of a pair to the other, standing off its ball; on its face only their light tops, at the rim the whole of them against the dark. */
function loops(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, face: Face, f: Float64Array, inks: Uint32Array, clock: number): void {
  for (const p of pairsOf(face, clock)) {
    const from = smooth(0.25, 0.8, p.up);
    if (from <= 0) continue;
    const [ax, ay, az] = p.a;
    const [bx, by, bz] = p.b;
    const wide = Math.hypot(ax - bx, ay - by, az - bz);
    for (let strand = 0; strand < 3; strand += 1) {
      const tall = Math.min(0.17, wide * p.high) * from * (1.15 - 0.3 * strand) * (1 + 0.6 * p.flare);
      const steps = Math.ceil(r * (wide + 2 * tall) * 1.5) + 4;
      let last = -1;
      for (let n = 0; n <= steps; n += 1) {
        const s = n / steps;
        const e = 0.5 + (s - 0.5) * (1 - 0.16 * strand);
        let [x, y, z] = [ax + (bx - ax) * e, ay + (by - ay) * e, az + (bz - az) * e];
        const up = (1 + tall * Math.sin(Math.PI * s) ** 0.8) / Math.hypot(x, y, z);
        [x, y, z] = [x * up, y * up, z * up];
        // (Out of its own frame, onto the picture.)
        const [sx, sy, sz] = [f[0] * x + f[3] * y + f[6] * z, f[1] * x + f[4] * y + f[7] * z, f[2] * x + f[5] * y + f[8] * z];
        const d2 = sx * sx + sy * sy;
        if (d2 < 1 && sz < 0) continue;
        const at = Math.floor(cy + sy * r) * w + Math.floor(cx + sx * r);
        if (at === last) continue;
        last = at;
        // (On its face it is seen only as it nears the rim: from above it is a thread before a fire.)
        if (d2 < 1 && (strand > 0 || (d2 < 0.72 && p.flare <= 0.05))) continue;
        put(pixels, w, h, Math.floor(cx + sx * r), Math.floor(cy + sy * r), inks[d2 < 1 ? 13 : p.flare > 0.2 ? 15 : 12 - strand]);
      }
    }
  }
}

/** The ring off its edge: the thin hot gas over a boiling skin, open at the poles of a quiet sun; round a quick hot one, what it threw off its waist. */
function ring(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, face: Face, f: Float64Array, inks: Uint32Array, grown: number, tx: number, ty: number, drawn: number): void {
  if (face.cell > 0 || face.strange === 1) {
    const out = r * (1 + 0.1 * grown + 0.02 * lot(face.seed, 4, 90));
    const wide = Math.max(1, r * (0.012 + 0.05 * face.active ** 2));
    const [px, py] = [f[3], f[4]];
    const open = smooth(0.5, 0.12, face.active) * 0.5;
    const reach = out + wide, far = reach * (1 + 0.45 * drawn);
    const ink = inks[11 + Math.round(2 * face.active)];
    for (let y = Math.max(0, Math.floor(cy - far)); y <= Math.min(h - 1, Math.ceil(cy + far)); y += 1) {
      const dy = y + 0.5 - cy;
      const half = Math.sqrt(Math.max(0, far * far - dy * dy));
      const hollow = Math.sqrt(Math.max(0, out * out - dy * dy));
      for (let x = Math.max(0, Math.floor(cx - half)); x <= Math.min(w - 1, Math.ceil(cx + half)); x += 1) {
        const dx = x + 0.5 - cx;
        if (dx > 1 - hollow && dx < hollow - 1) {
          x = Math.max(x, Math.min(w, Math.floor(cx + hollow - 1.5)));
          continue;
        }
        // (Drawn out with its sun.)
        const at = drawn > 0 ? Math.max(0, dx * tx + dy * ty) : 0;
        const d = at > 0 ? Math.hypot(dx, dy) / (1 + 0.45 * drawn * (at / Math.hypot(dx, dy)) ** 6) : Math.hypot(dx, dy);
        if (d < out || d >= reach) continue;
        if (open > 0 && Math.abs(dx * px + dy * py) > d * (1 - open)) continue;
        pixels[y * w + x] = ink;
      }
    }
    return;
  }
  if (!face.thrown) return;
  // (In the plane of its waist, seen as it lies: its far half behind the ball.)
  const steps = Math.ceil(r * 14);
  for (let band = 0; band < Math.max(2, Math.round(r * 0.07)); band += 1) {
    const out = (face.ember ? 2.1 : 1.5) + band / r;
    for (let n = 0; n < steps; n += 1) {
      const a = (n / steps) * TAU;
      const [x, z] = [Math.cos(a) * out, Math.sin(a) * out];
      const [sx, sy, sz] = [f[0] * x + f[6] * z, f[1] * x + f[7] * z, f[2] * x + f[8] * z];
      if (sz < 0 && sx * sx + sy * sy < 1.02) continue;
      put(pixels, w, h, Math.floor(cx + sx * r), Math.floor(cy + sy * r), inks[sz < 0 ? 8 : 12]);
    }
  }
}

/** Its light round it: flat steps, farther out the more it shines for its size; and its rays where its field is open: all round a young one, off the waist of a quiet one. */
export function faceGlow(which: number, cx: number, cy: number, r: number, glow: number, face: Face, own: number, light: number, clock: number, axis: readonly [number, number, number], ways: Ways): void {
  const own8 = lot(face.seed, 8, 900);
  const hot = face.cell <= 0 && !face.ember;
  const much = Math.min(1, glow * 1.8) * light;
  const out = r * (face.ember ? 3.4 : hot ? 2.5 + 0.8 * own8 : 1.75 + 0.5 * face.active + 0.25 * own8);
  const quiet = face.active < 0.45;
  const rays = face.ember || face.patches ? 4 : hot ? 0 : quiet ? 2 : 9 + Math.floor(own8 * 9);
  // (A quiet one's two streamers lie along its waist as it is seen.)
  const px = axis[0] * ways.rx + axis[1] * ways.ry + axis[2] * ways.rz;
  const py = -(axis[0] * ways.ux + axis[1] * ways.uy + axis[2] * ways.uz);
  // (Its light begins at its edge: of a flattened one, at its poles.)
  const ball = r * (0.96 - 0.19 * face.flat * (px * px + py * py));
  const lies = Math.atan2(py, px) + Math.PI / 2;
  const turn = rays === 2 ? -lies : rays === 4 ? -lies : face.seed % 7 + clock * face.spin * 0.25;
  const thin = rays === 2 ? 9 : rays === 4 ? 26 : 5;
  bloomHalo(which, cx, cy, ball, out, (hot ? 0.62 : 0.54) * much, face.ember ? 2 : 3 + Math.floor(3 * own8), 1.7, mix(own, deepOf(own), 0.75), rays, r * (rays === 4 ? 3.6 : rays === 2 ? 2.8 : 2.1), (rays === 4 ? 0.3 : 0.22) * much, thin, turn);
}
