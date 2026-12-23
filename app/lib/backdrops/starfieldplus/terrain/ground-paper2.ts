/**
 * PAPER, THE SECOND ROUND (Luke, 2026-12-23, of PAPER LAND's fourth film: "definetly progress but it needs much more work"; earlier: "lacking some
 * substance", "take some more referance from pa titans"). On the bench only (ground-style.ts), off as shipped. What gives a sheet weight:
 *  - UNEQUAL STEPS. A hard bed makes one great cliff; between two of them lie low ledges. Large first, then middle, then small, each with room round it.
 *  - A SHEET HAS A WORN SIDE AND A DAMP SIDE. At its rim wind and rain leave it bare and pale; at the foot of the next wall water and soil gather.
 *  - A WALL IS MADE OF SOMETHING. Rock breaks in flat faces, soil slumps, sand leans, ice stands sheer with blue in it. Each has a lip that catches
 *    the light and a foot sunk in shade.
 *  - WATER HAS A SHORE: wet ground, a pale edge, a bright shelf, the deep.
 */
import { mix, pixel, shade } from '../../engine';
import { BIOME, BIOMES } from './biome';
import { P, R, S, hash, heightOn, noise2, noiseAt, readOn, setPre, smooth, tone, type Cell, type Look } from './ground-style';
import { FA, faceOf } from './tiles';

const white = pixel(255, 255, 255);
const GOLD = pixel(255, 186, 104);
const VIOLET = pixel(58, 48, 118);
const own = (kind: number): number => kind % BIOMES;
const GREEN: ReadonlySet<number> = new Set([BIOME.GRASS, BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE, BIOME.WETLAND, BIOME.SAVANNA, BIOME.TUNDRA]);
const COLD: ReadonlySet<number> = new Set([BIOME.ICE, BIOME.SNOW, BIOME.SEA_ICE]);
const LOOSE: ReadonlySet<number> = new Set([BIOME.DUNES, BIOME.SAND, BIOME.SALT, BIOME.HOT_DESERT]);

/** What walls are made of. */
const ROCK = 0;
const SOIL = 1;
const SAND = 2;
const ICE = 3;

type Way = {
  /** The height of a great step, and the share of it the great wall takes while the ledges show. */
  great: number;
  wall: number;
  /** How boldly rock and ice break in flat faces (0 none), and the share of blocks that stand out before a cliff. */
  carve: number;
  stacks: number;
  air: boolean;
};

/** What the last shaped point was: its land, its material, which step it stands by and how far (radians of ground) from the wall under it and the one over it. */
const AT = { h: 0, slope: 0, wet: 0, made: ROCK, tier: 0, part: 0, rim: 0, foot: 0, rimGreat: false, footGreat: false, base: 0, top: 0, great: false, ledge: 0, stone: 0, crag: 0, dune: 0, sx: 0, sy: 0, sz: 0 };

const clampOn = (v: number): number => (v > 0.99999 ? 0.99999 : v < -0.99999 ? -0.99999 : v);
/** A shore made to wander, the land with it. */
const BENT = new Float64Array(3);
const wander = (q: Float64Array): void => {
  const x = (noiseAt(q, 260, 3.1) - 0.5) * 0.0026;
  const y = (noiseAt(q, 260, 13.9) - 0.5) * 0.0026;
  const z = (noiseAt(q, 260, 29.3) - 0.5) * 0.0026;
  q[0] += x;
  q[1] += y;
  q[2] += z;
  const l = Math.hypot(q[0], q[1], q[2]);
  q[0] /= l;
  q[1] /= l;
  q[2] /= l;
};

/* The flat faces: ground broken in blocks, each the plane of the land under its middle, a little higher or lower than its neighbours. */
type Block = { h: number; da: number; db: number; steep: number };
const BLOCKS = new Map<number, Block>();
let blocksOf = 0;
const NEAR = { a: 0, b: 0, id: 0, i: 0, j: 0, gap: 0 };
function nearest(face: number, a: number, b: number, k: number, salt: number): void {
  const n = 2 ** k;
  const u = a * n;
  const v = b * n;
  const i0 = Math.floor(u);
  const j0 = Math.floor(v);
  const s = Math.round(k * 2) * 31 + face * 7 + salt;
  let one = 9;
  let two = 9;
  for (let j = j0 - 1; j <= j0 + 1; j += 1) {
    for (let i = i0 - 1; i <= i0 + 1; i += 1) {
      const cu = i + 0.16 + 0.68 * hash(i, j, s);
      const cv = j + 0.16 + 0.68 * hash(j, i, s + 101);
      const d = (u - cu) * (u - cu) + (v - cv) * (v - cv);
      if (d < one) {
        two = one;
        one = d;
        NEAR.a = cu / n;
        NEAR.b = cv / n;
        NEAR.i = i;
        NEAR.j = j;
        NEAR.id = hash(i, j, s + 303);
      } else if (d < two) two = d;
    }
  }
  NEAR.gap = (Math.sqrt(two) - Math.sqrt(one)) / n;
}
function blockAt(face: number, k: number): Block {
  const key = ((face * 64 + Math.round(k * 2)) * 65536 + (NEAR.i + 32768)) * 65536 + (NEAR.j + 32768);
  const kept = BLOCKS.get(key);
  if (kept !== undefined) return kept;
  const e = 0.7 * 2 ** -k;
  const [a, b] = [NEAR.a, NEAR.b];
  const at = (x: number, y: number): number => heightOn(face, clampOn(x), clampOn(y), e);
  const da = (at(a + e, b) - at(a - e, b)) / (2 * e);
  const db = (at(a, b + e) - at(a, b - e)) / (2 * e);
  const got = { h: at(a, b), da, db, steep: Math.hypot(da, db) };
  if (BLOCKS.size > 60000) BLOCKS.clear();
  BLOCKS.set(key, got);
  return got;
}

function wetAbout(face: number, a: number, b: number, far: number, points: number, fp: number): number {
  let sum = 0;
  for (let n = 0; n < points; n += 1) {
    const r = n === 0 ? 0 : far;
    const w = (n * 2 * Math.PI) / (points - 1);
    readOn(face, clampOn(a + Math.cos(w) * r), clampOn(b + Math.sin(w) * r), fp);
    sum += R.wet * (n === 0 ? 2 : 1);
  }
  return sum / (points + 1);
}

/** Where in a great step its three rises lie: a ledge, the great wall, a ledge. */
const LOW_LEDGE = 0.15;
const CLIFF = 0.5;
const HIGH_LEDGE = 0.84;

function shaped(q: Float64Array, fp: number, way: Way): number {
  if (blocksOf !== S.frame * 100 + way.great * 10) {
    blocksOf = S.frame * 100 + way.great * 10;
    BLOCKS.clear();
  }
  BENT.set(q);
  wander(BENT);
  faceOf(BENT[0], BENT[1], BENT[2]);
  const [face, a, b] = FA;
  let h = heightOn(face, a, b, Math.max(fp * 2.8, 2.2e-4));
  readOn(face, a, b, Math.max(fp * 8, 1.4e-3));
  const slope = Math.max(0.4, Math.hypot(R.sx, R.sy, R.sz));
  AT.sx = R.sx;
  AT.sy = R.sy;
  AT.sz = R.sz;
  // (How far this is seen as a globe: there are no blocks and no crags there, only the land's broad lie to the light.)
  const globe = smooth(0.16, 0.5, S.out);
  const kind = R.biome;
  AT.slope = slope;
  // (Loose land is read broad: the small dunes already in its heights would show as teeth through the ones made here.)
  if (LOOSE.has(kind) && h > 0) h = Math.max(0.001, heightOn(face, a, b, Math.max(fp * 2.8, 1.5e-3)));
  AT.stone = 0;
  // Broken in flat faces the more the steeper (never at a line: a line of it stood slivers up); up high the whole mountain is crags.
  const sharp = (1 - globe) * (COLD.has(kind) ? 1 : GREEN.has(kind) ? smooth(3.6, 6, slope) : smooth(3, 6.5, slope));
  const crag = (1 - globe) * smooth(0.42, 0.72, h) * smooth(3.5, 8, slope);
  AT.crag = crag;
  AT.made = COLD.has(kind) ? ICE : LOOSE.has(kind) && slope < 7 ? SAND : slope > 4.6 || kind === BIOME.ROCK || !GREEN.has(kind) ? ROCK : SOIL;
  const stream = wetAbout(face, a, b, Math.max(fp * 1.5, 1.3e-4), 5, Math.max(fp, 6e-5));
  const lake = stream > 0 || slope < 3 ? wetAbout(face, a, b, Math.max(fp * 3, 3.6e-4), 9, Math.max(fp, 1.2e-4)) : 0;
  const wet = stream + (lake - stream) * smooth(0.3, 0.42, lake);
  // (A lake is level: its own height, never the land's beside it.)
  if (wet > 0.35) h = Math.min(h, heightOn(face, a, b, Math.max(fp, 6e-5)));
  AT.wet = wet;
  AT.h = h;
  if (h <= 0) {
    AT.rim = 1;
    AT.foot = 1;
    AT.base = 0;
    AT.top = 0;
    setPre(h / way.great);
    return 0;
  }
  // Rock and ice break in flat faces: a big block and, near, the smaller ones it is broken into.
  if (way.carve > 0 && sharp > 0 && wet < 0.2) {
    // Blocks of fixed sizes, each two and a half times the next: the ones that stand some fourteen to forty cells wide here (wider from high up), and the
    // next finer ones growing into them as we come closer. Never one size for another at a line.
    const want = Math.max(4, Math.min(8.49, -Math.log2(fp * (14 + 24 * smooth(0.01, 0.04, S.out)))));
    const step = Math.floor((want - 4) / 1.5);
    const finer = smooth(0.66, 1, (want - 4) / 1.5 - step);
    const seen = sharp * (1 - smooth(0, 0.2, wet));
    if (seen > 0) {
      const broken = (k: number): number => {
        nearest(face, a, b, k, 5);
        const block = blockAt(face, k);
        const size = 2 ** -k * block.steep;
        const odd = hash(NEAR.i, NEAR.j, 717);
        return block.h + (a - NEAR.a) * block.da + (b - NEAR.b) * block.db + (NEAR.id - 0.5) * 0.85 * size + (odd < way.stacks ? 1.25 * size : 0);
      };
      const one = broken(4 + 1.5 * step);
      const plane = finer > 0 && step < 3 ? one + (broken(5.5 + 1.5 * step) - one) * finer : one;
      h += (plane - h) * seen * way.carve;
    }
    if (h < 0.004) h = 0.004;
  }
  // (Water always lies at the foot of the step it stands by, never half way up it.)
  if (wet > 0.35) h = Math.max(0.001, h - 0.06 * way.great);
  const f = h / way.great;
  const n = Math.floor(f);
  const g = f - n;
  setPre(f);
  // How much ground a wall takes: rock and ice stand sheer, soil slumps, sand leans at its own angle.
  const loose = LOOSE.has(kind) ? 4.2e-4 : 1e-4;
  const half = wet > 0.35 ? 1.1 * fp : Math.max(1.1 * fp, loose * (1 - sharp));
  const sheer = Math.min(0.15, Math.max(0.0035, (half * slope) / way.great));
  // The ledges come in once they stand three cells tall and lie five cells apart; until then the great wall is the whole step.
  const side = (1 - way.wall) / 2;
  const tallCells = (side * way.great * S.tall) / fp;
  const apart = (0.3 * way.great) / (slope * fp);
  // (None in sand: it lies in folds, never in steps.)
  const near = (1 - smooth(0.12, 0.25, S.out)) * (LOOSE.has(kind) ? 0 : 1) * smooth(2.2, 4, tallCells) * smooth(4, 7, apart);
  // (Here and there a ledge dies out into a slope: nothing in the land goes on for ever.)
  const kept = smooth(0.32, 0.5, noiseAt(BENT, 90, 21.7));
  const ledge = side * near;
  // (By lying down, not by growing thin: a thin one is a stray stroke.)
  const lies = sheer + 0.13 * (1 - kept);
  AT.ledge = ledge;
  const at1 = LOW_LEDGE + 0.09 * (noiseAt(BENT, 60, 4.4) - 0.5);
  const at2 = HIGH_LEDGE + 0.09 * (noiseAt(BENT, 60, 9.4) - 0.5);
  const s1 = smooth(at1 - lies, at1 + lies, g);
  const s2 = smooth(CLIFF - sheer, CLIFF + sheer, g);
  const s3 = smooth(at2 - lies, at2 + lies, g);
  const wall = 1 - 2 * ledge;
  const stepped = (n + ledge * (s1 + s3) + wall * s2) * way.great;
  // A great mountain is no pile of tables: its flat faces go up to a point, a ledge here and there still in them.
  let top = stepped + (h - stepped) * 0.86 * crag;
  // Which wall is under this place and which over it, and how far off, along the ground.
  const has = ledge > 0.02;
  const steps = has ? [at2 - 1, at1, CLIFF, at2, at1 + 1, CLIFF + 1] : [CLIFF - 1, CLIFF, CLIFF + 1];
  let m = 0;
  while (m < steps.length - 2 && g > steps[m + 1]) m += 1;
  const isGreat = (x: number): boolean => Math.abs(((x % 1) + 1) % 1 - CLIFF) < 0.01;
  AT.rim = ((g - steps[m] - sheer) * way.great) / slope;
  AT.foot = ((steps[m + 1] - sheer - g) * way.great) / slope;
  AT.rimGreat = isGreat(steps[m]);
  AT.footGreat = isGreat(steps[m + 1]);
  // The wall this place would be on, foot to lip.
  const close = g - steps[m] < steps[m + 1] - g ? steps[m] : steps[m + 1];
  AT.great = isGreat(close);
  const level = (x: number): number => (Math.floor(x) + ledge * ((x - Math.floor(x) > at1 ? 1 : 0) + (x - Math.floor(x) > at2 ? 1 : 0)) + wall * (x - Math.floor(x) > CLIFF ? 1 : 0)) * way.great + n * way.great;
  AT.base = level(close - sheer - 0.002);
  AT.top = level(close + sheer + 0.002);
  AT.tier = n;
  AT.part = g;
  // Fallen blocks at the foot of a great rock wall: stones with a cause, few, and only where they can be told.
  if (AT.footGreat && AT.made !== SAND && AT.made !== SOIL && AT.foot > 1.5 * fp && AT.foot < 9e-4) {
    const k = 11;
    const wide = 2 ** -k / fp;
    const seen = smooth(8, 13, wide);
    if (seen > 0) {
      nearest(face, a, b, k, 9);
      if (hash(NEAR.i, NEAR.j, 919) < 0.3 * (1 - AT.foot / 1.1e-3) && NEAR.gap > 0.24 * 2 ** -k) {
        top += seen * (0.018 + 0.03 * NEAR.id);
        AT.stone = seen;
      }
    }
  }
  // Sand is heaped by the wind: long backs that rise slowly on its side and fall short on the other, in fields with bare ground between.
  AT.dune = 0;
  if (LOOSE.has(kind) && wet < 0.05 && slope < 9) {
    for (const [size, tall] of [[0.0052, 0.036], [0.019, 0.085]] as const) {
      const wide = size / fp;
      const seen = smooth(34, 52, wide) * (1 - smooth(230, 420, wide)) * (1 - smooth(3.5, 6.5, slope)) * (1 - sharp);
      if (seen <= 0) continue;
      const field = smooth(0.4, 0.62, noiseAt(BENT, 0.32 / size, 41.3));
      if (field <= 0) continue;
      const bend = 1.5 * (noiseAt(BENT, 0.4 / size, 51.9) - 0.5) + 0.12 * (noiseAt(BENT, 0.9 / size, 61.1) - 0.5);
      const run = (BENT[0] * 0.62 + BENT[1] * 0.31 - BENT[2] * 0.72) / size + bend;
      const p = run - Math.floor(run);
      const back = p < 0.76 ? smooth(0, 1, p / 0.76) : 1 - (p - 0.76) / 0.24;
      top += seen * field * tall * back * Math.min(1, Math.max(0, AT.rim / (0.35 * size))) * Math.min(1, Math.max(0, AT.foot / (0.35 * size)));
      AT.dune = seen * field;
    }
  }
  // Water lies half a ledge down in the land.
  return Math.max(0, top - 0.04 * smooth(0.4, 0.6, wet));
}

/** How near water is: its share of a round patch `wide` cells across. */
function shoreOf(c: Cell, wide: number, least = 0): number {
  const far = Math.min(0.05, Math.max(least, c.fp * wide * 0.8));
  let sum = 0;
  for (let n = 0; n < 15; n += 1) {
    const r = far * Math.sqrt((n + 0.4) / 15);
    readOn(c.face, clampOn(c.a + Math.cos(n * 2.39996) * r), clampOn(c.b + Math.sin(n * 2.39996) * r), Math.max(c.fp, far * 0.3));
    sum += R.wet;
  }
  return sum / 15;
}

function lookOf(name: string, law: string, way: Way): Look {
  return {
    name,
    law,
    tall: 1.5,
    trueSun: true,
    tidy: 14,
    haze: way.air ? 0 : 1,
    shape: (q, fp) => shaped(q, fp, way),
    bend: wander,
    ink: (c) => {
      shaped(c.q, c.fp, way);
      const at = { ...AT };
      const globe = smooth(0.16, 0.5, S.out);
      const shady = c.dark > 0 && globe < 0.5;
      const day = smooth(0.05, 0.6, c.mu);
      const dusk = smooth(-0.1, 0.06, c.mu);
      const kind = c.kind;
      const cold = COLD.has(own(kind));
      const loose = LOOSE.has(own(kind));
      /** `base` in the hour's light: `face` 1 toward the sun to -1 from it, 0 level ground; shade takes the sky's blue. */
      const lighted = (base: number, face: number, wet = false): number => {
        let ink = base;
        if (wet) ink = shade(base, 0.86 + 0.14 * day);
        else if (face > 0) ink = mix(mix(base, white, 0.2 * face), GOLD, (0.12 + 0.42 * (1 - day)) * face);
        else if (face < 0) ink = mix(shade(base, 1 + 0.42 * face), VIOLET, (0.12 + 0.2 * (1 - day)) * -face);
        else ink = mix(shade(base, 0.82 + 0.18 * day), GOLD, 0.2 * (1 - day));
        if (shady) {
          const strong = smooth(0.004, 0.07, c.mu);
          ink = face > 0 ? mix(shade(base, 0.68), VIOLET, 0.28) : mix(ink, mix(shade(ink, face < 0 ? 0.78 : 0.62), VIOLET, 0.28 + 0.12 * (1 - day)), Math.round(strong * 40) / 40);
        }
        return dusk >= 1 ? ink : mix(mix(shade(ink, 0.12), VIOLET, 0.12), ink, Math.round(dusk * 60) / 60);
      };
      /** The air between: thick low down and far off, thin on the heights; gold on the sun's side as evening comes. */
      const aired = (ink: number): number => {
        if (!way.air) return ink;
        const low = Math.exp(-Math.max(0, c.met) / 0.34);
        // (By how far toward the horizon a place is, not how far off: from every height the near is clear and the far lies in the air.)
        const haze = c.high ? 0.2 * low : 1 - Math.exp(-((c.t / Math.sqrt(2 * S.out)) ** 1.3) * (0.35 + 2.1 * low));
        const sunny = smooth(0.1, 0.95, c.toSun) * (0.2 + 0.6 * (1 - day));
        // Mist: at the ends of the day it lies in the hollows, up to one level.
        // (In two flat layers with an edge to each: nothing here is a smudge.)
        const mist = c.high ? 0 : (1 - day) * (-c.riseWide > 0.045 ? 0.3 : -c.riseWide > 0.02 ? 0.15 : 0);
        const part = Math.min(0.82, haze + mist) * dusk;
        const veil = mix(c.high ? mix(tone(BIOME.SHELF, 3), white, 0.4) : c.air, GOLD, sunny);
        return mix(ink, veil, Math.round(part * 40) / 40);
      };

      const steepHere = Math.hypot(c.g[0], c.g[1], c.g[2]) * S.tall;
      if ((at.wet > 0.5 && steepHere < 0.3) || at.h <= 0) {
        // Shore, shelf, deep: each a band as wide as the water lets it be.
        // Frozen water is a sheet of ice: pale and level, bluer the deeper the water under it, a white rim where it has pushed against the shore.
        if (own(c.biome) === BIOME.SEA_ICE || S.w.kind === 'ice') {
          const thin = mix(tone(BIOME.ICE, 3), tone(BIOME.SHELF, 3), 0.3);
          const thick = mix(tone(BIOME.ICE, 2.4), tone(BIOME.SEA, 2), 0.3);
          const at1 = shoreOf(c, globe > 0.5 ? 5 : 14, globe > 0.5 ? 0 : 7e-4);
          const push = globe < 0.5 && shoreOf(c, 5, 2.2e-4) < 0.72;
          return aired(lighted(push ? mix(tone(BIOME.SNOW, 3), white, 0.24) : at1 > 0.97 ? thick : thin, 0, true));
        }
        // (From orbit two bands only, the deep and a wide pale shelf that draws every coast.)
        if (globe > 0.5) return aired(lighted(at.h <= 0 && (c.deep > 0.2 || shoreOf(c, 5) > 0.97) ? mix(tone(BIOME.SEA, 1), tone(BIOME.SHELF, 2), c.deep > 0.32 ? 0 : 0.2) : mix(tone(BIOME.SHELF, 3), white, 0.12), 0, true));
        const near = shoreOf(c, 6, 2.2e-4);
        const out = shoreOf(c, 16, 7e-4);
        const shelf = mix(tone(BIOME.SHELF, 3), white, 0.08);
        const deep = tone(BIOME.SEA, 1);
        let ink = at.h <= 0 && c.deep > 0.32 ? deep : at.h <= 0 && c.deep > 0.13 ? mix(shelf, deep, 0.66) : out > 0.985 ? mix(shelf, deep, 0.44) : mix(shelf, deep, 0.2);
        if (near < 0.62) ink = mix(mix(tone(BIOME.SHELF, 4), white, 0.36), tone(BIOME.SAND, 3), 0.12);
        else if (near < 0.9) ink = mix(shelf, white, 0.16);
        return aired(lighted(ink, 0, true));
      }

      const cellsTall = ((at.top - at.base) * S.tall) / c.fp;
      const lean = Math.hypot(c.g[0], c.g[1], c.g[2]) * S.tall;
      const wall = lean > (at.made === SAND ? 0.22 : 0.34) && at.stone === 0 && at.crag < 0.5 && globe < 0.5;
      // (A bank by the water is of the rock beside it.)
      const rockAt = (v: number): number => c.water ? mix(tone(BIOME.ROCK, v), tone(BIOME.SHELF, v), 0.14) : mix(tone(BIOME.ROCK, v), tone(kind, v), GREEN.has(own(kind)) ? 0.16 : loose ? 0.5 : 0.3);
      // (By the way the land's own flat face lies, not by each cell's: a wall is one tone from end to end.)
      const steep = Math.max(1e-6, Math.hypot(c.gp[0], c.gp[1], c.gp[2]));
      const turned = -(c.gp[0] * S.sun[0] + c.gp[1] * S.sun[1] + c.gp[2] * S.sun[2]) / steep;
      const face = turned > 0.62 ? 1 : turned > 0.18 ? 0.6 : turned > -0.3 ? -0.35 : -1;

      if (at.crag >= 0.5 && lean > 0.035) {
        // A crag: flat faces of rock, snow lying where they lean back.
        const snowy = cold || own(kind) === BIOME.SNOW || at.h > 0.95;
        const ink = snowy ? (face > 0 ? mix(tone(BIOME.SNOW, 3), white, 0.2) : mix(tone(BIOME.SNOW, 2), rockAt(2), 0.3)) : rockAt(face > 0.6 ? 3 : face > 0 ? 2.5 : 1.9);
        return aired(lighted(ink, face * 0.85));
      }
      if (wall && !(c.water && at.made === SAND)) {
        const u = Math.min(1, Math.max(0, (c.met - at.base) / Math.max(1e-6, at.top - at.base)));
        const lip = 1 - u < 2.3 / Math.max(2.3, cellsTall);
        let ink: number;
        if (at.made === SAND) ink = tone(kind, face > 0 ? 3 : 1.7);
        else if (at.made === SOIL) ink = lip ? tone(kind, 3.2) : u < 0.34 && cellsTall > 9 ? shade(rockAt(1.4), 0.86) : mix(rockAt(1.9), tone(kind, 1.3), 0.45);
        else if (at.made === ICE) {
          // Pale at the lip, bluer the deeper in: old ice, pressed hard.
          const blue = mix(tone(BIOME.SEA_ICE, 2), tone(BIOME.SEA, 2), 0.42);
          ink = lip ? mix(tone(BIOME.SNOW, 3), white, 0.3) : mix(tone(BIOME.ICE, 2.6), blue, u > 0.62 ? 0.16 : u > 0.3 ? 0.46 : 0.78);
          if (cellsTall > 11 && !lip && u > 0.8) ink = mix(blue, tone(BIOME.SEA, 1), 0.4);
        } else {
          // Rock: a hard bed over a softer, darker one; the foot sunk in its own shade.
          const seam = 0.52 + 0.16 * (noiseAt(c.q, 420, 2.2) - 0.5);
          ink = u > seam ? rockAt(2.5) : mix(rockAt(1.9), tone(BIOME.RUST, 2), 0.2);
          if (at.great && u < 0.2 && cellsTall > 10) ink = shade(ink, 0.76);
          if (lip) ink = mix(rockAt(3.4), white, 0.16);
        }
        return aired(lighted(ink, lip && face < 0 ? face * 0.45 : face));
      }
      if (at.stone > 0) return aired(lighted(cold ? mix(tone(BIOME.ICE, 3), white, 0.1) : rockAt(2.6), c.lit > 0.2 ? 0.8 : c.lit < -0.2 ? -0.9 : 0));

      if (at.dune > 0.3 && lean > 0.045) {
        const s = -(c.g[0] * S.sun[0] + c.g[1] * S.sun[1] + c.g[2] * S.sun[2]) / Math.max(1e-6, Math.hypot(c.g[0], c.g[1], c.g[2]));
        return aired(lighted(tone(kind, s > 0.1 ? 3.1 : 2), s > 0.1 ? 0.6 : s < -0.1 ? -0.7 : 0));
      }
      /* A sheet: its own ground, paler with height; worn at its rim, damp at its foot. */
      const high = globe > 0.5 ? (at.h > 0.55 ? 0.6 : 0) : Math.min(1, Math.max(0, at.top / 1.15));
      const ragged = 0.62 + 0.76 * noise2(c.q, 330, 6.6);
      const broad = globe > 0.5 ? noiseAt(c.q, 7, 3.3) : noise2(c.q, 30, 3.3);
      let base = tone(kind, 2.35 + 0.5 * high);
      if (GREEN.has(own(kind))) base = mix(base, tone(BIOME.SAVANNA, 3), 0.1 + 0.32 * high);
      const worn = cold ? mix(tone(BIOME.SNOW, 3), white, 0.24) : mix(tone(kind, 3.3), loose ? tone(BIOME.SALT, 3) : tone(BIOME.SAND, 3), loose ? 0.34 : 0.38);
      const damp = cold ? mix(tone(BIOME.ICE, 2), tone(BIOME.SHELF, 2), 0.34) : loose ? mix(tone(kind, 1.9), tone(BIOME.RUST, 2), 0.2) : mix(tone(kind, 1.7), tone(BIOME.WETLAND, 1.6), 0.3);
      if (broad > 0.56) base = mix(base, worn, 0.26);
      else if (broad < 0.4) base = mix(base, damp, 0.3);
      // (Old land is worn far in from its rims, young land hardly.)
      const rimWide = (at.rimGreat ? 8.5e-4 : 3.6e-4) * ragged * (0.6 + 0.8 * Math.min(1, S.w.age));
      const footWide = (at.footGreat ? 1.25e-3 : 4.4e-4) * ragged;
      const told = (wide: number): boolean => wide > 3.2 * c.fp;
      let ink = base;
      if (told(footWide) && at.foot < footWide) ink = mix(base, damp, at.foot < footWide * 0.42 ? 0.95 : 0.55);
      if (told(rimWide) && at.rim < rimWide && at.wet < 0.02) ink = mix(base, at.rim < rimWide * 0.34 ? mix(worn, rockAt(3), cold ? 0 : 0.3) : worn, at.rim < rimWide * 0.34 ? 0.92 : 0.5);
      // Where wall and sheet meet it is always dark: what gives a wall its weight.
      if (globe < 0.5 && at.foot < 2.6 * c.fp && at.footGreat) ink = shade(mix(ink, VIOLET, 0.16), 0.74);
      if (globe > 0.5) {
        // The land's own lie to the light, read broad, in three flat tones: ranges and great valleys, no rings.
        const lie = -(at.sx * S.sun[0] + at.sy * S.sun[1] + at.sz * S.sun[2]);
        const up = lie > 1.5 ? 0.75 : lie < -1.5 ? -0.8 : 0;
        const stone = at.h > 0.5 && !cold && Math.abs(lie) > 1.5 ? mix(ink, rockAt(2.6), 0.4) : ink;
        return aired(lighted(stone, up));
      }
      // From high up a great edge is a line of light or shade, two cells wide.
      if (c.fp > 1.2e-4 && at.rimGreat && at.rim < 2.1 * c.fp) return aired(lighted(cold ? white : rockAt(3.2), c.gp[0] * S.sun[0] + c.gp[1] * S.sun[1] + c.gp[2] * S.sun[2] < 0 ? 0.7 : -0.8));
      // By the water: wet ground, then a pale beach.
      // (One band, never several side by side: a wide shore on low land, none at all where a stream has cut its bed.)
      if (!cold && at.slope < 7 && globe < 0.5) {
        const water = shoreOf(c, 5, 5.5e-4);
        if (water > 0.09) ink = mix(tone(BIOME.SAND, 3), ink, 0.2);
      }
      return aired(lighted(ink, 0));
    },
  };
}

export const PAPERS: Look[] = [
  lookOf('MATTER', 'one great wall and low ledges; every sheet worn pale at its rim and damp at its foot; walls of rock, soil, sand or ice', { great: 0.3, wall: 0.62, carve: 0.75, stacks: 0, air: false }),
  lookOf('CARVED', 'hard rock breaks in flat faces: big cut blocks, some standing out before the cliff', { great: 0.42, wall: 0.74, carve: 1, stacks: 0.2, air: false }),
  lookOf('AIR', 'the air between the sheets: the lowlands lie in it, the heights stand out of it, and it takes the hour\'s light', { great: 0.3, wall: 0.62, carve: 0.75, stacks: 0, air: true }),
];
void P;
