/**
 * THE NEAR GROUND (Luke, 2026-12-23: "at the very ground level the geometry has become hard to make out again, it is a problem if we are going to be
 * interacting with life on the ground"). On the bench only (ground-style.ts), off as shipped. Its first duty: from the picture alone one can say where one
 * could walk, where water would run, and what a wall is made of.
 *  - A GREAT STEP stands only where the land truly falls, by its slope over a tile's breadth; sharp in rock and ice, worn round in soil, snow and sand.
 *  - THREE LIGHTS on everything else, by the land's broad lie. A wall's dark side, a slope's shade and a thrown shadow are ONE tone.
 *  - AIR: each thing farther off is a step paler, so what stands before what is never in doubt.
 *  - What lies there tints the ground (PAPER FITS' inks) and never outshouts its shape. Woods stand as low patches where damp gathers: no tree is drawn.
 */
import { mix, pixel, shade } from '../../engine';
import { BIOME, BIOMES } from './biome';
import { R, S, STYLE, hash, heightOn, noise2, noiseAt, readOn, setPre, smooth, type Cell, type Look } from './ground-style';
import { FA, faceOf } from './tiles';

const white = pixel(255, 255, 255);
/** PAPER FITS' inks, by what lies there (thinkers/PAPER-FITS/FOR-THE-ONE-BRIEF.md, 2). */
const INK = {
  deep: pixel(22, 42, 92), sea: pixel(34, 70, 136), rim: pixel(112, 174, 208), fresh: pixel(58, 118, 178), needle: pixel(26, 68, 64), rock: pixel(86, 82, 92), wood: pixel(50, 110, 52),
  soil: pixel(146, 98, 72), marsh: pixel(112, 118, 44), moss: pixel(140, 142, 112), grass: pixel(112, 158, 66), straw: pixel(168, 156, 78), crust: pixel(196, 176, 116), ice: pixel(140, 180, 214),
  sand: pixel(226, 203, 157), snow: pixel(206, 214, 230), salt: pixel(242, 230, 222),
};
const GOLD = pixel(255, 196, 120);
const VIOLET = pixel(52, 44, 104);
const own = (kind: number): number => kind % BIOMES;
const GREEN: ReadonlySet<number> = new Set([BIOME.GRASS, BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE, BIOME.WETLAND, BIOME.SAVANNA, BIOME.TUNDRA]);
const COLD: ReadonlySet<number> = new Set([BIOME.ICE, BIOME.SNOW, BIOME.SEA_ICE]);
const LOOSE: ReadonlySet<number> = new Set([BIOME.DUNES, BIOME.SAND, BIOME.SALT, BIOME.HOT_DESERT]);
const lies = (b: number): number =>
  b === BIOME.BOREAL ? INK.needle : b === BIOME.FOREST || b === BIOME.JUNGLE ? INK.wood : b === BIOME.WETLAND ? INK.marsh : b === BIOME.TUNDRA ? INK.moss : b === BIOME.GRASS ? INK.grass : b === BIOME.SAVANNA ? INK.straw : b === BIOME.COLD_DESERT ? INK.crust : b === BIOME.ICE || b === BIOME.SEA_ICE ? INK.ice : b === BIOME.SNOW ? INK.snow : b === BIOME.SALT ? INK.salt : LOOSE.has(b) ? INK.sand : INK.rock;

const GREAT = 0.36;
/**
 * THE ROCK'S BEDS, by the world's seed, as THINK LIVING GROUND found them (`bedsOf` in Temp/living-ground/canyon.cjs): never one like the next. A great
 * hard bed after much soft rock, then a low one after little, by turns. A stand-in until CANYONS' `bedAt` lands; its colour shows in a cliff alone.
 */
type Bed = { soft: number; whole: number; ink: number };
const BEDS: Bed[] = [];
let bedsFor = -1;
function hardBed(h: number, q: Float64Array, least: number): number {
  const seed = S.w.seed & 65535;
  if (bedsFor !== seed) {
    bedsFor = seed;
    BEDS.length = 0;
    for (let k = 0; k < 6; k += 1) {
      const great = k % 2 === 0;
      const soft = great ? 0.1 + 0.06 * hash(seed, k, 21) : 0.05 + 0.04 * hash(seed, k, 21);
      BEDS.push({ soft, whole: soft + (great ? 0.034 + 0.016 * hash(seed, k, 22) : 0.008 + 0.006 * hash(seed, k, 22)), ink: Math.floor(4 * hash(seed, k, 24)) });
    }
  }
  let all = 0;
  for (const b of BEDS) all += b.whole;
  // (All beds tilt together, very slowly over the ground.)
  const z = h + 0.06 + 0.1 * (noiseAt(q, 1.6, 3.1) - 0.5);
  let r = z - all * Math.floor(z / all);
  for (let k = 0; k < BEDS.length; k += 1) {
    const b = BEDS[k];
    // (One too thin to be drawn two cells tall is left out. The soft rock between is of two kinds by turns, -1 and -2.)
    if (r < b.whole) return r >= b.soft && b.whole - b.soft > least ? b.ink : -1 - (k % 2);
    r -= b.whole;
  }
  return -1;
}
/** What the last point was found to be. */
const AT = { h: 0, slope: 0, sx: 0, sy: 0, sz: 0, wet: 0, falls: 0, crag: 0, hard: 0, wood: 0, dune: 0, shore: 0, rim: 9, foot: 9, base: 0, top: 0 };
const on = (v: number): number => (v > 0.99999 ? 0.99999 : v < -0.99999 ? -0.99999 : v);
const B = new Float64Array(3);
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
function wetAbout(face: number, a: number, b: number, far: number, points: number, fp: number): number {
  let sum = 0;
  for (let n = 0; n < points; n += 1) {
    const r = n === 0 ? 0 : far;
    const w = (n * 2 * Math.PI) / (points - 1);
    readOn(face, on(a + Math.cos(w) * r), on(b + Math.sin(w) * r), fp);
    sum += R.wet * (n === 0 ? 2 : 1);
  }
  return sum / (points + 1);
}

/** Whether water covers a place, by the same reading `landed` has of it. */
function isWet(face: number, a: number, b: number, fp: number): boolean {
  const [x, y] = [on(a), on(b)];
  const stream = wetAbout(face, x, y, Math.max(fp * 2, 1.9e-4), 9, Math.max(fp, 9e-5));
  const lake = wetAbout(face, x, y, Math.max(fp * 3, 3.6e-4), 9, Math.max(fp, 1.2e-4));
  return stream + (lake - stream) * smooth(0.3, 0.42, lake) > 0.5;
}

/* Rock breaks along its joints, in uneven widths: a net of blocks in which some stay whole and others are broken again. */
type Block = { h: number; da: number; db: number };
const KEPT = new Map<number, Block>();
let keptFor = -1;
const N = { a: 0, b: 0, i: 0, j: 0, id: 0 };
function nearest(face: number, a: number, b: number, k: number): void {
  const n = 2 ** k;
  const u = a * n;
  const v = b * n;
  const s = Math.round(k * 2) * 31 + face * 7;
  let one = 9;
  for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j += 1) {
    for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i += 1) {
      const cu = i + 0.1 + 0.8 * hash(i, j, s);
      const cv = j + 0.1 + 0.8 * hash(j, i, s + 101);
      const d = (u - cu) * (u - cu) + (v - cv) * (v - cv);
      if (d >= one) continue;
      one = d;
      N.a = cu / n;
      N.b = cv / n;
      N.i = i;
      N.j = j;
      N.id = hash(i, j, s + 303);
    }
  }
}
function broken(face: number, a: number, b: number, odd: number): number {
  let k = 7;
  nearest(face, a, b, k);
  if (N.id > 0.36) nearest(face, a, b, (k = 8.5));
  const key = ((face * 64 + Math.round(k * 2)) * 65536 + (N.i + 32768)) * 65536 + (N.j + 32768);
  let block = KEPT.get(key);
  if (block === undefined) {
    const e = 0.7 * 2 ** -k;
    const at = (x: number, y: number): number => heightOn(face, on(x), on(y), e);
    block = { h: at(N.a, N.b), da: (at(N.a + e, N.b) - at(N.a - e, N.b)) / (2 * e), db: (at(N.a, N.b + e) - at(N.a, N.b - e)) / (2 * e) };
    if (KEPT.size > 60000) KEPT.clear();
    KEPT.set(key, block);
  }
  return block.h + (a - N.a) * block.da + (b - N.b) * block.db + (hash(N.i, N.j, 515) - 0.5) * odd * 2 ** -k * Math.hypot(block.da, block.db);
}

/**
 * WHERE THE LAND IS WIDE ENOUGH FOR A STEP (the coordinator's idea): the dry land shrunk by a radius and grown back by the same. Strips between two bends, spits and small islands don't come
 * back; broad country does, right to its shore. Worked out on a net fixed to the ground, 1/1024 of a face apart, from one reading of the water: so it is the same from every height. 0 broad dry land, 1 water or land too narrow.
 */
const NET = 1024;
const ROOM = 4;
const WATER = new Map<number, number>();
const SHRUNK = new Map<number, number>();
const GROWN = new Map<number, number>();
const DISC: [number, number][] = [];
for (let j = -ROOM; j <= ROOM; j += 1) for (let i = -ROOM; i <= ROOM; i += 1) if (i * i + j * j <= ROOM * ROOM + 1) DISC.push([i, j]);
const nodeOf = (face: number, i: number, j: number): number => (face * 4096 + i + 2048) * 4096 + j + 2048;
function kept(map: Map<number, number>, face: number, i: number, j: number, make: () => number): number {
  const key = nodeOf(face, i, j);
  let v = map.get(key);
  if (v === undefined) map.set(key, (v = make()));
  return v;
}
const waterAt = (face: number, i: number, j: number): number =>
  kept(WATER, face, i, j, () => {
    readOn(face, on(i / NET), on(j / NET), 4.4e-4);
    return R.wet;
  });
const shrunkAt = (face: number, i: number, j: number): number =>
  kept(SHRUNK, face, i, j, () => {
    let most = 0;
    for (const [x, y] of DISC) most = Math.max(most, waterAt(face, i + x, j + y));
    return most;
  });
const grownAt = (face: number, i: number, j: number): number =>
  kept(GROWN, face, i, j, () => {
    let least = 1;
    for (const [x, y] of DISC) least = Math.min(least, shrunkAt(face, i + x, j + y));
    return least;
  });
function tooNarrow(face: number, a: number, b: number): number {
  const u = a * NET;
  const v = b * NET;
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [x, y] = [u - i, v - j];
  return (grownAt(face, i, j) * (1 - x) + grownAt(face, i + 1, j) * x) * (1 - y) + (grownAt(face, i, j + 1) * (1 - x) + grownAt(face, i + 1, j + 1) * x) * y;
}
/** Steps whole or not at all (look 22), or fading toward water (21). */
let whole22 = false;

function landed(q: Float64Array, fp: number): number {
  if (keptFor !== S.frame) {
    keptFor = S.frame;
    KEPT.clear();
    WATER.clear();
    SHRUNK.clear();
    GROWN.clear();
  }
  B.set(q);
  wander(B);
  faceOf(B[0], B[1], B[2]);
  const [face, a, b] = FA;
  let h = heightOn(face, a, b, Math.max(fp * 2.8, 2.2e-4));
  readOn(face, a, b, Math.max(fp * 8, 1.4e-3));
  const slope = Math.max(0.3, Math.hypot(R.sx, R.sy, R.sz));
  const kind = R.biome;
  const loose = LOOSE.has(kind);
  const cold = COLD.has(kind);
  AT.slope = slope;
  AT.sx = R.sx;
  AT.sy = R.sy;
  AT.sz = R.sz;
  AT.dune = 0;
  AT.wood = 0;
  AT.rim = 9;
  AT.foot = 9;
  if (loose && h > 0) h = Math.max(0.001, heightOn(face, a, b, Math.max(fp * 2.8, 1.5e-3)));
  const stream = wetAbout(face, a, b, Math.max(fp * 2, 1.9e-4), 9, Math.max(fp, 9e-5));
  const lake = wetAbout(face, a, b, Math.max(fp * 3, 3.6e-4), 9, Math.max(fp, 1.2e-4));
  const wet = stream + (lake - stream) * smooth(0.3, 0.42, lake);
  AT.wet = wet;
  // (Evenly: read broad here and finely there, a pond stood in a fence of posts.)
  if (wet > 0.04) h += (Math.min(h, heightOn(face, a, b, Math.max(fp, 6e-5))) - h) * smooth(0.04, 0.42, wet);
  // (How near water is, in one smooth reading: asked in jumps, walls and woods came and went along every shore as posts.)
  readOn(face, a, b, 7e-4);
  const broad = R.wet;
  // (A pond is narrower than those samples stand apart: asked once more, nearer.)
  readOn(face, a, b, 2.6e-4);
  const shore = Math.max(broad, R.wet, wet);
  AT.shore = shore;
  AT.h = h;
  if (h <= 0) {
    AT.falls = 0;
    AT.crag = 0;
    setPre(h / GREAT);
    return 0;
  }
  // How hard the ground is: bare rock and ice break, soil slumps, sand runs. By how steep the land lies, read broad.
  const hard = cold ? smooth(2.4, 4, slope) : loose ? smooth(3.4, 6.5, slope) : smooth(5, 8, slope);
  AT.hard = hard;
  // A step stands where the land truly falls; and only near: farther off it sinks into the slope's own shade (PAPER FITS: whole to 0.0001 a cell, gone by 0.0004).
  // (ONE LAND AT EVERY HEIGHT: a step grows in by its size, none at 2.5 cells tall, whole at 5. Its breaks are smaller and come later.)
  const near = smooth(2.5, 5, (GREAT * S.tall) / fp);
  const breaks = 1 - smooth(1e-4, 4e-4, fp);
  // (Not at the water's edge: there the land lies as it is, or a step could stand lower than the lake beside it.)
  // (A step lifts the land it stands on; toward water it has to come down again. So it stands back from water by a good way: a strip of meadow between two bends of a brook was lifted by
  // half a step in its middle and not at its sides, and stood there as a tower.)
  let about = shore;
  for (let k = 0; k < 8; k += 1) {
    const w = (k * Math.PI) / 4;
    readOn(face, on(a + Math.cos(w) * 1.7e-3), on(b + Math.sin(w) * 1.7e-3), 7e-4);
    if (R.wet > about) about = R.wet;
  }
  const sided = heightOn(face, a, b, 1.4e-3);
  // (A knob or a pit narrower than a step or two keeps the land's own shape: cut, it stood alone in a meadow as a tower.)
  const lone = smooth(0.1, 0.2, Math.abs(sided - heightOn(face, a, b, 5e-3)));
  const steepEnough = near * (1 - lone) * smooth(2.1, 3.6, slope) * (loose ? hard : 1);
  // (Whole or not at all: where there is room for it a step stands at full strength to its own border, and that border is a wall. But it only ever LIFTS there: land let down beside a lake would lie under it.)
  const lifts = sided / GREAT - Math.floor(sided / GREAT) > 0.5;
  const falls = steepEnough * (whole22 && lifts ? 1 - smooth(0.36, 0.46, near > 0 ? tooNarrow(face, a, b) : 0) : 1 - smooth(0.03, 0.3, whole22 ? shore : about));
  const crag = near * smooth(0.34, 0.56, h) * smooth(3.5, 7, slope);
  AT.falls = falls;
  AT.crag = crag;
  const whole = h;
  if (hard > 0 && breaks > 0 && wet < 0.2) h += (Math.max(0.004, Math.min(h + 0.07, broken(face, a, b, 0.75 - 0.4 * crag))) - h) * hard * breaks * smooth(0.1, 0.5, Math.max(falls, crag)) * (1 - smooth(0.02, 0.2, shore));
  // Water is level: its own height, whatever the land about it does.
  if (wet > 0.3) {
    AT.falls = 0;
    AT.crag = 0;
    setPre(h / GREAT);
    return Math.max(0, h - 0.014 * smooth(0.3, 0.5, wet));
  }
  // The step: its wall at the middle, a ledge over and under it where rock is hard enough to hold one.
  // (Which side of it a place lies on is ONE function of the place, for every height one looks from: the land read at 0.0014. In hard rock its blocks bend that edge, by less than half
  // a block's own breadth: let go further, a block a long way before the wall was over the line by itself and stood in the meadow as a tower.)
  const bend = 0.0012 * slope;
  const f = Math.max(0, sided + Math.max(-bend, Math.min(bend, h - sided)) * hard * breaks) / GREAT;
  const n = Math.floor(f);
  const g = f - n;
  setPre(f);
  const round = (1 - hard) * (cold ? 3.4e-4 : 2.4e-4);
  const sheer = Math.min(0.16, Math.max(0.0035, (Math.max(1.1 * fp, round) * slope) / GREAT));
  const ledge = 0.17 * hard * smooth(2.5, 4.5, (0.17 * GREAT * S.tall) / fp);
  const at1 = 0.14 + 0.09 * (noiseAt(B, 60, 4.4) - 0.5);
  const at2 = 0.85 + 0.09 * (noiseAt(B, 60, 9.4) - 0.5);
  const lie = sheer + 0.13 * (1 - smooth(0.32, 0.5, noiseAt(B, 90, 21.7)));
  const step = (n + ledge * (smooth(at1 - lie, at1 + lie, g) + smooth(at2 - lie, at2 + lie, g)) + (1 - 2 * ledge) * smooth(0.5 - sheer, 0.5 + sheer, g)) * GREAT;
  let top = whole + (step - whole) * falls;
  top += (h - top) * 0.9 * crag;
  const under = g > 0.5 ? 0.5 : -0.5;
  AT.rim = ((g - under - sheer) * GREAT) / slope;
  AT.foot = ((under + 1 - sheer - g) * GREAT) / slope;
  AT.base = (n + (g > 0.5 || g > 0.25 ? ledge : 0)) * GREAT;
  AT.top = (n + 1 - ledge) * GREAT;
  // Sand is heaped by the wind.
  if (loose && wet < 0.05) {
    const size = 0.0052;
    const seen = smooth(34, 52, size / fp) * (1 - smooth(3.5, 6.5, slope)) * (1 - hard);
    const field = seen > 0 ? smooth(0.36, 0.6, noiseAt(B, 0.32 / size, 41.3)) : 0;
    if (field > 0) {
      const run = (B[0] * 0.62 + B[1] * 0.31 - B[2] * 0.72) / size + 1.5 * (noiseAt(B, 0.4 / size, 51.9) - 0.5);
      const p = run - Math.floor(run);
      top += seen * field * 0.042 * (p < 0.76 ? smooth(0, 1, p / 0.76) : 1 - (p - 0.76) / 0.24);
      AT.dune = seen * field;
    }
  }
  // Woods: where damp gathers (at the foot of what falls, by water, in hollows), off the worn rims and the steep. A patch stands as high as its trees.
  if (GREEN.has(kind) && kind !== BIOME.TUNDRA && wet < 0.05 && fp < 1.6e-3 && slope < 7) {
    const hollow = Math.max(-0.12, Math.min(0.16, (heightOn(face, a, b, 0.006) - whole) * 1.6));
    const byFoot = falls > 0.3 ? 0.14 * (1 - smooth(4e-4, 1.8e-3, AT.foot)) - 0.3 * (1 - smooth(5e-4, 1.3e-3, AT.rim)) : 0;
    const want = kind === BIOME.JUNGLE ? 0.44 : kind === BIOME.FOREST || kind === BIOME.BOREAL ? 0.53 : 0.63;
    const own = noise2(B, 210, 71.3) + hollow;
    // (What lies along a foot or a shore widens a wood by a little and never makes one: alone it drew dark worms.)
    const lot = Math.min(own + 0.05, own + byFoot + 0.12 * smooth(0, 0.2, shore) * (1 - smooth(0.25, 0.4, shore)) - 0.05 * Math.max(0, slope - 3));
    const stands = smooth(want, want + 0.012, lot) * (1 - smooth(5, 7, slope)) * (1 - smooth(1e-3, 1.6e-3, fp));
    if (stands > 0) {
      AT.wood = stands;
      top += 0.02 * stands;
    }
  }
  return Math.max(0, top);
}

const FROM = { x: 0, y: 0, z: 0 };
/** How the ground's light is, 1 to the sun, 0 level, -1 from it: by a slope (heights a radian), counted four times steeper than it is, the sun no higher than 40 degrees. */
function side(sx: number, sy: number, sz: number, mu: number): number {
  const high = Math.min(0.64, Math.max(0.12, mu));
  const flat = Math.sqrt(Math.max(1e-6, 1 - mu * mu));
  const falls = -(sx * FROM.x + sy * FROM.y + sz * FROM.z) / flat;
  const got = 1 + (falls * 0.022 * Math.sqrt(1 - high * high)) / high;
  return got > 1.17 ? 1 : got < 0.72 ? -1 : 0;
}

export const NEAR_GROUND: Look = {
  name: 'THE NEAR GROUND',
  law: 'form first: what rises, how steep, what stands before what',
  tall: 1.5,
  trueSun: true,
  tidy: 14,
  haze: 0,
  shape: landed,
  tell: (q, fp) => {
    const stands = landed(q, fp);
    B.set(q);
    wander(B);
    faceOf(B[0], B[1], B[2]);
    const [face, a, b] = FA;
    const says: Record<string, number> = { stands, ...AT };
    for (const e of [6e-5, 2.2e-4, 7e-4, 1.4e-3, 5e-3]) says[`land ${e}`] = heightOn(face, a, b, e);
    says.block = broken(face, a, b, 0.75);
    return says;
  },
  bend: wander,
  ink: (c: Cell) => {
    landed(c.q, c.fp);
    const at = { ...AT };
    [FROM.x, FROM.y, FROM.z] = [S.sun[0], S.sun[1], S.sun[2]];
    const night = STYLE.moon > 0;
    const day = night ? 1 : smooth(0.05, 0.6, c.mu);
    const dusk = night ? 1 : smooth(-0.1, 0.06, c.mu);
    const b = own(c.kind);
    const cold = COLD.has(b);
    const strong = c.dark > 0 ? smooth(0.004, 0.07, c.mu) : 0;
    /** A wall's dark side and a slope's shade are one tone, whatever makes them; shadow thrown on level ground is a step lighter. */
    const lit = (base: number, face: number, wet = false): number => {
      const dim = Math.max(strong, face < 0 ? -face : 0);
      let ink = base;
      if (wet) ink = mix(base, mix(shade(base, 0.6), VIOLET, 0.24), strong);
      else if (dim > 0) {
        // (Shade is lit by the whole sky: level ground sees all of it, a slope less, a wall and its foot least. So rise and flat are told apart in it too, in three flat steps.)
        const sky = steepHere > 0.3 ? 0.6 : level < 4.5 ? 0.78 : level < 9 ? 0.66 : 0.56;
        ink = mix(mix(base, GOLD, 0.1 * (1 - day)), mix(shade(base, sky), VIOLET, 0.13 + 0.15 * (1 - day)), dim);
      }
      else if (face > 0) ink = mix(mix(shade(base, 1.1), white, cold || b === BIOME.DUNES ? 0.16 : 0.2), GOLD, (0.1 + 0.4 * (1 - day)) * face);
      else ink = mix(shade(base, 0.84 + 0.16 * day), GOLD, 0.18 * (1 - day));
      return dusk >= 1 ? ink : mix(mix(shade(ink, 0.12), VIOLET, 0.12), ink, dusk);
    };
    /** Farther is paler, in steps the eye can count: thick low down, thin on the heights. Then, by the moon, the whole ladder pressed low and blue. */
    const done = (ink: number): number => {
      let out = ink;
      if (!c.high) {
        const low = Math.exp(-Math.max(0, c.met) / 0.4);
        // (Only from within the air: from over it the far land went into the black of space, and three of twelve heights were half as light as the rest.)
        const far = (1 - Math.exp(-((c.t / Math.sqrt(2 * S.out + 0.004)) ** 1.15) * (0.55 + 1.15 * low))) * (1 - smooth(0.03, 0.085, S.out));
        const sunny = night ? 0 : smooth(0.1, 0.95, c.toSun) * (0.15 + 0.6 * (1 - day));
        out = mix(out, mix(c.air, GOLD, sunny), Math.round(Math.min(0.72, far) * dusk * 24) / 24);
      }
      if (!night) return out;
      const light = 0.3 * (out & 255) + 0.59 * ((out >>> 8) & 255) + 0.11 * ((out >>> 16) & 255);
      const pressed = 24 + light * 0.46;
      return mix(mix(pixel(0, 0, 0), out, pressed / Math.max(1, light)), pixel(Math.round(pressed * 0.66), Math.round(pressed * 0.84), Math.min(255, Math.round(pressed * 1.45))), 0.58);
    };
    const steepHere = Math.hypot(c.g[0], c.g[1], c.g[2]) * S.tall;
    const face = side(at.sx, at.sy, at.sz, c.mu);
    readOn(c.face, c.a, c.b, Math.max(c.fp * 5, 3.6e-4));
    const level = Math.hypot(R.sx, R.sy, R.sz);

    if ((at.wet > 0.5 && steepHere < 0.6) || at.h <= 0) {
      // (The pale rim: two cells along the land. Water with land that near on both sides is a brook too narrow for one.)
      const two = 2.2 * c.fp;
      const [l, r, u, d] = [isWet(c.face, c.a - two, c.b, c.fp), isWet(c.face, c.a + two, c.b, c.fp), isWet(c.face, c.a, c.b - two, c.fp), isWet(c.face, c.a, c.b + two, c.fp)];
      const rim = !(l && r && u && d) && (l || r) && (u || d);
      const frozen = b === BIOME.SEA_ICE || S.w.kind === 'ice';
      const ink = frozen ? (rim ? mix(INK.snow, white, 0.2) : mix(INK.ice, INK.fresh, 0.16)) : rim ? INK.rim : at.h <= 0 ? (c.deep > 0.3 ? INK.deep : c.deep > 0.06 ? INK.sea : mix(INK.sea, INK.rim, 0.4)) : INK.fresh;
      return done(night && !frozen ? shade(lit(ink, 0, true), 0.45) : lit(ink, 0, true));
    }
    // A wall, a crag's face: turned by the land's own flat face, so each is one tone.
    const gp = Math.max(1e-6, Math.hypot(c.gp[0], c.gp[1], c.gp[2]));
    const flat = Math.sqrt(Math.max(1e-6, 1 - c.mu * c.mu));
    // (Far off the blocks are a few cells wide and came out as bricks, and the side of one as a stripe: there a face is turned as the land lies, read half as broad as for its light.)
    const by = 1 - smooth(5e-5, 1.8e-4, c.fp);
    readOn(c.face, c.a, c.b, Math.max(c.fp * 4, 7e-4));
    const [mx, my, mz] = [R.sx, R.sy, R.sz];
    const lie = Math.max(1e-6, Math.hypot(mx, my, mz));
    const turned = -(FROM.x * (by * c.gp[0] / gp + (1 - by) * mx / lie) + FROM.y * (by * c.gp[1] / gp + (1 - by) * my / lie) + FROM.z * (by * c.gp[2] / gp + (1 - by) * mz / lie)) / flat;
    const wallFace = turned > 0.55 ? 1 : turned > 0.12 ? 0.5 : turned > -0.2 ? -0.45 : -1;
    const stone = cold ? mix(INK.ice, INK.snow, 0.3) : LOOSE.has(b) ? mix(INK.soil, INK.sand, 0.42) : mix(INK.rock, INK.soil, 0.55);
    /** Bare rock, wherever it is steep: its beds, so it can be named. */
    const rock = (): number => {
      const bed = hardBed(c.met, c.q, (2 * c.fp) / S.tall);
      return bed === -2 ? shade(stone, 0.84) : bed < 0 ? stone : bed < 2 ? mix(stone, INK.sand, 0.4) : shade(stone, 0.68);
    };
    const grassy = GREEN.has(b) && b !== BIOME.TUNDRA;
    // (A wood lies on the flat over a wall and at its foot, never on the wall: draped over it, two of them stood in the meadow as a table.)
    const part = (c.met - at.base) / Math.max(1e-6, at.top - at.base);
    if (steepHere > 0.3 && at.falls > 0.15 && at.crag < 0.5 && (at.wood < 0.5 || (part > 0.09 && part < 0.91))) {
      const tall = ((at.top - at.base) * S.tall) / c.fp;
      const u = Math.min(1, Math.max(0, (c.met - at.base) / Math.max(1e-6, at.top - at.base)));
      const lip = (1 - u) * tall < 2.3;
      let ink: number;
      if (at.hard > 0.45) {
        // Rock and ice: hard and soft beds, seen only in the cliff.
        ink = cold ? mix(INK.ice, INK.fresh, u > 0.62 ? 0.05 : u > 0.3 ? 0.24 : 0.42) : tall > 9 ? rock() : stone;
        // (On green land grass hangs over a cliff's lip and climbs its foot.)
        const grown = GREEN.has(b) && !cold;
        if (grown && (lip || u > 0.9)) ink = INK.grass;
        else if (grown && u < 0.2) ink = mix(INK.grass, INK.soil, 0.45);
        else if (lip) ink = mix(cold ? INK.snow : mix(stone, INK.sand, 0.5), white, 0.12);
      } else ink = cold ? INK.snow : LOOSE.has(b) ? INK.sand : at.shore > 0.12 && !lip ? shade(INK.soil, 0.86) : mix(INK.grass, INK.straw, lip ? 0.3 : 0.12);
      if (u < 0.2 && tall > 10) ink = shade(ink, 0.8);
      // (In soil a step is a grassed bank, told by its light alone: bare earth only where water cuts at its foot. Brown all along, it looked built.)
      // (Soil and sand slump: their walls are lit by how the land lies, not by any flat face.)
      return done(lit(ink, at.hard > 0.45 ? wallFace : face === 0 ? 0.35 : face));
    }
    if (at.crag > 0.3 && steepHere > 0.035) {
      const snowy = cold || at.h > 0.9;
      // (High and steep, but not so steep that nothing holds: grass, told by its light. Over that rock with its beds.)
      if (!snowy && grassy && level < 9.5) return done(lit(INK.grass, face));
      return done(lit(snowy ? (wallFace > 0 ? mix(INK.snow, white, 0.2) : INK.snow) : rock(), wallFace));
    }
    if (at.dune > 0.55 && steepHere > 0.06) {
      const g = Math.max(1e-6, Math.hypot(c.g[0], c.g[1], c.g[2]));
      const s = -(c.g[0] * FROM.x + c.g[1] * FROM.y + c.g[2] * FROM.z) / g;
      // (Where a field of dunes runs out its last slip faces are too low to be dark: they lay about as scraps.)
      return done(lit(INK.sand, s > 0.1 ? 1 : s < -0.1 && at.dune > 0.75 ? -1 : 0));
    }
    // Woods: a flat top, and a dark edge where the patch stands over the meadow.
    if (at.wood > 0.5 || (at.wood > 0 && steepHere > 0.3)) {
      const leaf = b === BIOME.BOREAL ? INK.needle : INK.wood;
      return done(lit(steepHere > 0.3 ? shade(leaf, 0.7) : mix(leaf, INK.grass, 0.14), steepHere > 0.3 ? 0 : face));
    }
    // Open ground. In wooded country the open is grass; bare where it is worn or too steep to hold soil.
    let base = GREEN.has(b) && b !== BIOME.TUNDRA && b !== BIOME.SAVANNA ? mix(INK.grass, b === BIOME.BOREAL ? INK.moss : INK.grass, 0.4) : lies(b);
    // (From where a wood is too small to be drawn its country is the tone of both.)
    if (b === BIOME.FOREST || b === BIOME.JUNGLE || b === BIOME.BOREAL) base = mix(base, b === BIOME.BOREAL ? INK.needle : INK.wood, 0.5 * smooth(1e-3, 1.6e-3, c.fp));
    const ragged = 0.62 + 0.76 * noise2(c.q, 330, 6.6);
    // (Grass holds on slopes a stranger could still climb; over that the rock is bare.)
    if (!cold && !LOOSE.has(b)) base = at.slope > 12.5 ? mix(base, rock(), 0.85) : at.slope > 9.5 ? mix(base, stone, 0.3) : base;
    if (at.falls > 0.5) {
      const rim = 7.5e-4 * ragged * (0.6 + 0.8 * Math.min(1, S.w.age));
      const foot = 1.1e-3 * ragged;
      if (foot > 3.2 * c.fp && at.foot < foot) base = cold ? mix(base, INK.ice, 0.4) : LOOSE.has(b) ? mix(base, INK.soil, 0.26) : mix(base, INK.wood, 0.2);
      if (rim > 3.2 * c.fp && at.rim < rim) base = cold ? mix(base, white, 0.3) : mix(base, LOOSE.has(b) ? INK.salt : INK.straw, 0.5);
      if (at.foot < 2.6 * c.fp) return done(lit(shade(base, 0.8), -0.6));
    }
    // A brook's banks: damp ground, then nothing.
    if (!cold && at.slope < 7 && c.fp < 3e-4) {
      const bank = wetAbout(c.face, c.a, c.b, 6.5e-4, 9, Math.max(c.fp, 1.2e-4));
      if (bank > 0.05 && bank < 0.4) base = LOOSE.has(b) ? mix(INK.soil, INK.sand, 0.45) : mix(INK.marsh, INK.grass, 0.25);
    }
    return done(lit(base, face));
  },
};
const asWhole = <T,>(make: () => T): T => {
  whole22 = true;
  try {
    return make();
  } finally {
    whole22 = false;
  }
};
/** The same, but a step stands whole or not at all: only where the dry land is wide enough for one, and there right to the shore. */
export const NEAR_GROUND_WHOLE: Look = {
  ...NEAR_GROUND,
  name: 'THE NEAR GROUND, STEPS WHOLE',
  shape: (q, fp) => asWhole(() => landed(q, fp)),
  tell: (q, fp) => asWhole(() => NEAR_GROUND.tell?.(q, fp) ?? {}),
  ink: (c) => asWhole(() => NEAR_GROUND.ink(c)),
};
