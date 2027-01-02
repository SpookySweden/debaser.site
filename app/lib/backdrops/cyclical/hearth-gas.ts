/**
 * THE GAS OF ONE SPIRAL, moving (HEARTH, docs/lanes/hearth/BRIEF.md): thin cold gas turns with the galaxy and runs into the arms it already has (`layout.ts`), is braked there,
 * piles up and falls together under its own weight; where it is thick enough suns are born, drift on, and blow it apart again. Nothing is placed by hand: lanes, sparks, spurs and
 * bubbles are what comes out. Some seconds' work: for a helper thread (`starfieldplus/hearth-helper.ts`), in steps with pauses between.
 *
 * The same on every machine, to the last place, or two people would see two galaxies: what moves is `hearth-kernel.ts` (WebAssembly's sums are the same everywhere), and all it
 * begins with is worked out here by `hearth-sums.ts`. No `Math.exp`, `sin`, `tanh` or their like in this file, nor `**`. (What comes from the field is rounded first.)
 * Lengths in the galaxy's radius, speeds in its turning speed.
 */
import { BOX, MAPS, SIDE } from '../starfieldplus/hearth';
import { seeded } from '../starfieldplus/universe';
import { fieldFor } from './field';
import { LIE, LIE_ROW, LIVE_SIDE, lumpsBegin } from './form-look';
import { evened, finer } from './hearth-map';
import { KERNEL } from './hearth-kernel';
import { atan2Of, cosOf, expOf, logOf, quickSin, sinOf, tanhOf, TAU } from './hearth-sums';
import { armsOf, RADIUS } from './layout';

/** How many places a side a map has: a grown galaxy's as HEARTH has them (`SIDE`), a living one's twice as many. */
const sideOf = (map: Float32Array, each = 1): number => Math.round(Math.sqrt(map.length / each));
/**
 * GALAXIES THAT LIVE, the whole run, on twice as many squares a side (`form-look.ts` LIVE_SIDE): it is the small run's own last steps again. It takes that run's gas so many steps before its end, each dot of it in so many parts,
 * and the suns it has borne, and goes on from there; so what was a smooth cloud falls into finer ones where it is, and nothing is anywhere else. (Run by itself from the beginning it made other clouds, and took four times as long.)
 */
const CARRY = { steps: 30, parts: 4, kept: 6 } as const;
type Carried = { readonly step: number; readonly time: number; readonly usual: Float64Array; readonly gas: readonly Float32Array[]; readonly suns: readonly Float32Array[] };
const CARRIED = new Map<string, Carried>();
function carry(key: string, carried: Carried): void {
  CARRIED.delete(key);
  CARRIED.set(key, carried);
  if (CARRIED.size > CARRY.kept) CARRIED.delete(CARRIED.keys().next().value as string);
}
/** So many dots of gas, so many steps, and the laws they go by (the bench that found them: THINK GALAXY and THINK FAST, 2026-12-24). */
const RUN = { dots: 40_000, steps: 300, dt: 0.012, hidden: 0.11, shine: 0.5, gasy: 0.03, cold: 0.045, arm: 0.03, core: 0.12, turnOver: 0.98, thick: 1.6, births: 0.9, blow: 0.18, brake: 12, longest: 0.05, most: 260_000 } as const;
/**
 * GALAXIES THAT LIVE: the same gas begun as it is when a galaxy is young. Three beginnings and not one run looked at three times: a young galaxy, one that begins to turn, one whose arms come (the bench's own, THINK GALAXY's
 * sheets 03 and 06). `loose`: how much of the gas comes as lumps, each with a `DRIFT` of its own, that fall together as they go round; the arms pull only `from` one moment `by` another; how much gas there is at first
 * (`gasy`), and whether it is used up to a grown one's (`spends`); how hard its newborn suns blow; `old`, `births`: how much of a grown one's old suns it has, and how many births to a grown one's.
 */
type Young = { readonly loose: number; readonly from: number; readonly by: number; readonly gasy: number; readonly spends: boolean; readonly blow: number; readonly steps: number; readonly old: number; readonly births: number };
const YOUNG: readonly Young[] = [
  { loose: 1, from: 0, by: 0.4, gasy: 0.07, spends: false, blow: 0.3, steps: 120, old: 0.4, births: 0.55 },
  { loose: 0.8, from: 1, by: 2.4, gasy: 0.05, spends: true, blow: 0.18, steps: 110, old: 0.75, births: 0.55 },
  { loose: 0.45, from: 0.4, by: 1.6, gasy: 0.04, spends: true, blow: 0.18, steps: 260, old: 0.9, births: 0.7 },
];
const DRIFT = 0.2;
/** How many times its mean a young one's gas, its young light and its births count for, at the most: ESTIMATES, by eye. */
const KNOT = { gas: 9, light: 14, births: 40 } as const;
const pressed = (v: number, most: number): number => (most > 0 ? v / (1 + v / most) : v);
const meanOf = (map: Float32Array, k: number): number => {
  let [s, many] = [0, 0];
  for (let q = k; q < map.length; q += MAPS) if (map[q] > 0) [s, many] = [s + map[q], many + 1];
  return many > 0 ? s / many : 0;
};
/** Steps between two pauses (on twice as many squares far fewer, or whoever asks next waits for seconds), and after so many the arms' pull is laid anew. */
const PIECE = 10;
const LIVE_PIECE = 2;

type Kernel = { memory: WebAssembly.Memory; begin(m: number, n: number, most: number): void; lay(): void; forces(): void; go(steps: number): void; state(): number; room(bytes: number): number; suns(x: number, z: number, longest: number): void };
let code: WebAssembly.Module | null = null;
function kernel(): Kernel {
  if (code === null) {
    const text = atob(KERNEL);
    const bytes = new Uint8Array(text.length);
    for (let n = 0; n < text.length; n += 1) bytes[n] = text.charCodeAt(n);
    code = new WebAssembly.Module(bytes);
  }
  return new WebAssembly.Instance(code).exports as unknown as Kernel;
}

const ease = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** How many squares a square is from the middle. */
const fromMiddle = (x: number, y: number, M: number): number => Math.sqrt((x + 0.5 - M / 2) * (x + 0.5 - M / 2) + (y + 0.5 - M / 2) * (y + 0.5 - M / 2));
/** 1 2 1 both ways, so many times. */
function soft(a: Float32Array, times: number): Float32Array {
  const M = sideOf(a);
  const b = new Float32Array(a.length);
  for (let t = 0; t < times; t += 1) {
    for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) b[y * M + x] = 0.5 * a[y * M + x] + 0.25 * (a[y * M + ((x + 1) & (M - 1))] + a[y * M + ((x + M - 1) & (M - 1))]);
    for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) a[y * M + x] = 0.5 * b[y * M + x] + 0.25 * (b[((y + 1) & (M - 1)) * M + x] + b[((y + M - 1) & (M - 1)) * M + x]);
  }
  return a;
}
/** What is given a place, shared among the four squares about it. */
function put(a: Float32Array, M: number, x: number, z: number, much: number): void {
  const u = (x / BOX + 0.5) * M - 0.5;
  const v = (z / BOX + 0.5) * M - 0.5;
  if (!(u >= 0 && v >= 0 && u < M - 1 && v < M - 1)) return;
  const [X, Y] = [Math.floor(u), Math.floor(v)];
  const [p, q, k] = [u - X, v - Y, Y * M + X];
  a[k] += much * (1 - p) * (1 - q);
  a[k + 1] += much * p * (1 - q);
  a[k + M] += much * (1 - p) * q;
  a[k + M + 1] += much * p * q;
}

/** Suns are born in crowds, few of them great: a crowd is who is born near by at about one time, and this is its lot, 0 to 1. */
function lotOf(seed: number, x: number, z: number, t: number): number {
  let n = Math.imul(Math.floor(x / 0.055) + 911, 374761393) ^ Math.imul(Math.floor(z / 0.055) + 577, 668265263) ^ Math.imul(Math.floor(t / 0.16), 1274126177) ^ seed;
  n = Math.imul(n ^ (n >>> 13), 1103515245);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

type Line = { readonly k: number; readonly sin: number; readonly cos: number; readonly winds: number; readonly start: number; readonly wander: number; readonly bright: number; readonly reach: number; readonly from: number };
/** Spiral `seed`'s arms as `layout.ts`'s `armAngle` has them, with what is the same everywhere worked out once; and where every arm is measured from. */
function linesOf(seed: number): { arms: ReturnType<typeof armsOf>; from: number; lines: Line[] } {
  const arms = armsOf('spiral', seed);
  const from = arms.bar > 0 ? arms.bar : 400 / RADIUS.spiral;
  const lines = arms.each.map((look, k) => {
    const pitch = (look.pitch / 360) * TAU;
    const [sin, cos] = [sinOf(pitch), cosOf(pitch)];
    return { k, sin, cos, winds: cos / sin, start: arms.turn + (k * TAU) / arms.arms, wander: look.wander, bright: look.bright, reach: look.reach, from: Math.max(0.16, arms.bar) };
  });
  return { arms, from, lines };
}

/** The gas goes through an arm and piles up past it, some five squares on: so the arms pull that much before the line the suns one can go to stand on (radii). */
const BEFORE = 0.05;

/** What stays where it is, seen from the arms: their pull, the old suns, and how readily suns are born. */
function beginnings(seed: number, M: number, lump: (arm: number, r: number) => number): { pot: Float32Array; old: Float32Array; rich: Float32Array } {
  const [CELLS, CELL] = [M * M, BOX / M];
  const { arms, from, lines } = linesOf(seed);
  const [pot, old, rich] = [new Float32Array(CELLS), new Float32Array(CELLS), new Float32Array(CELLS)];
  const [bc, bs] = [cosOf(arms.turn), sinOf(arms.turn)];
  for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
    const i = y * M + x;
    const X = (x + 0.5) * CELL - BOX / 2;
    const Z = (y + 0.5) * CELL - BOX / 2;
    const r = Math.sqrt(X * X + Z * Z);
    const [th, long] = [atan2Of(Z, X), logOf(r / from)];
    const wander = quickSin(2.6 * long);
    let [pull, bump, wide, poor] = [0, 0, 1e-6, 0.5e-6];
    for (const l of lines) {
      const alive = ease(l.from * 0.7, l.from * 1.5, r) * (1 - ease(l.reach * 0.96, l.reach + 0.18, r));
      if (alive <= 0) continue;
      let d = th - (l.start + long * l.winds + l.wander * wander);
      d -= TAU * Math.floor(d / TAU + 0.5);
      const side = r * l.sin * d;
      const w = 0.055 + 0.05 * r;
      const [strong, before] = [alive * (0.45 + 0.55 * l.bright), side - BEFORE * ease(0.1, 0.4, r)];
      const b = strong * expOf(-(side * side) / (2 * w * w));
      const c = expOf(-(side * side) / 0.03) * alive;
      wide += c;
      poor += c * lump(l.k, r);
      pull = Math.max(pull, strong * expOf(-(before * before) / (2 * w * w)) * (0.5 + 0.5 * ease(0.1, 0.5, r)));
      bump = Math.max(bump, b);
    }
    let bar = 0;
    if (arms.bar > 0) {
      const u = (X * bc + Z * bs) / arms.bar;
      const v = ((Z * bc - X * bs) / arms.bar) * 2.6;
      bar = expOf(-(u * u + v * v) * 1.6);
    }
    pot[i] = -RUN.arm * pull - 0.05 * bar;
    rich[i] = poor / wide;
    old[i] = expOf(-r / 0.3) * (0.62 + 0.75 * bump) * (1 - ease(0.95, 1.3, r)) + 0.5 * bar;
  }
  return { pot, old, rich };
}

/** Spiral `seed`'s five maps when its gas has run (`hearth.ts`'s; what `coarseMap` has smooth). A pause every few milliseconds. (`fine`, GALAXIES THAT LIVE, its maps on `LIVE_SIDE` squares: `small`, the same run smoothed to them, which is there as soon as ever; `whole`, run on them.) */
export function* gasSteps(seed: number, fine: 'small' | 'whole' | null = null): Generator<void, Float32Array, void> {
  if (fine === null) return yield* runSteps(seed, null);
  const key = `${seed}|grown`;
  if (fine === 'small') return finer(yield* runSteps(seed, null, key));
  if (!CARRIED.has(key)) yield* runSteps(seed, null, key);
  return yield* runSteps(seed, null, key, CARRIED.get(key) ?? null);
}
/**
 * GALAXIES THAT LIVE: the maps it has at one of its young ages (`which` of `YOUNG`), and where its suns stand then. (`quick`: the small run, its maps smoothed to the same size: what one sees on arriving, till the
 * whole one, which goes on from it, is there.)
 */
export function* youngSteps(seed: number, which: number, quick = false): Generator<void, { readonly map: Float32Array; readonly lie: Float32Array }, void> {
  const key = `${seed}|${which}`;
  if (quick) {
    const small = yield* runSteps(seed, YOUNG[which], key);
    return { map: finer(small), lie: lieOf(small) };
  }
  if (!CARRIED.has(key)) yield* runSteps(seed, YOUNG[which], key);
  const map = yield* runSteps(seed, YOUNG[which], key, CARRIED.get(key) ?? null);
  return { map, lie: lieOf(map) };
}

/** WHERE ITS SUNS STAND at a young age, by its maps (`form-look.ts` LIE says how it is written): the ones just born on the gas they came from, the older ones drifted off and spread all round. */
/** A few knots hold most of the young light: as suns they would be a few white blots, so past some times the mean they count for less. And a few of the old ones stand as far out as there is anything. */
const LIES = { knot: 5, births: 0.15, aWhile: 0.25, far: 0.07 } as const;
function lieOf(map: Float32Array): Float32Array {
  const M = sideOf(map, MAPS);
  const out = new Float32Array(LIE.sorts * LIE.rings * LIE_ROW);
  for (let y = 0, q = 0; y < M; y += 1) for (let x = 0; x < M; x += 1, q += MAPS) {
    const r = fromMiddle(x, y, M) / (M / 2);
    const ring = Math.floor(r * LIE.rings);
    if (ring >= LIE.rings) continue;
    const turn = atan2Of(y + 0.5 - M / 2, x + 0.5 - M / 2) / TAU;
    const at = ring * LIE_ROW + 1 + Math.min(LIE.round - 1, Math.floor((turn - Math.floor(turn)) * LIE.round));
    out[at] += pressed(map[q + 2], LIES.knot) + LIES.births * pressed(map[q + 3], LIES.knot);
    out[LIE.rings * LIE_ROW + at] += map[q] + LIES.aWhile * map[q + 1] + (r < 0.72 ? LIES.far : 0);
  }
  for (let sort = 0; sort < LIE.sorts; sort += 1) {
    let all = 0;
    for (let ring = 0; ring < LIE.rings; ring += 1) {
      const row = (sort * LIE.rings + ring) * LIE_ROW;
      let sum = 0;
      for (let k = 1; k <= LIE.round; k += 1) sum = out[row + k] = sum + out[row + k] + 1e-9;
      for (let k = 1; k <= LIE.round; k += 1) out[row + k] /= sum;
      all = out[row] = all + sum;
    }
    for (let ring = 0; ring < LIE.rings; ring += 1) out[(sort * LIE.rings + ring) * LIE_ROW] /= all;
  }
  return out;
}

/** One run. (`key`: what it is like some steps before its end is kept under that, for a whole run to go on from; `from`: it is the whole run, and goes on from that.) */
function* runSteps(seed: number, young: Young | null, key: string | null = null, from: Carried | null = null): Generator<void, Float32Array, void> {
  const { dt } = RUN;
  const M = from === null ? SIDE : LIVE_SIDE;
  const [CELLS, CELL, N] = [M * M, BOX / M, from === null ? RUN.dots : RUN.dots * CARRY.parts];
  const random = seeded((seed ^ 0x51f3) >>> 0);
  const field = fieldFor('spiral', seed, RADIUS.spiral, 'young');
  // (Rounded: the field's own sines are the browser's.)
  const { pot, old, rich } = beginnings(seed, M, (arm, r) => Math.floor(field.lump(arm, r * RADIUS.spiral) * 65536 + 0.5) / 65536);
  yield;
  const waves = Array.from({ length: 26 }, () => {
    const a = random() * TAU;
    const k = 7 + 34 * random();
    return [cosOf(a) * k, sinOf(a) * k, random() * TAU, 1 / Math.sqrt(k)] as const;
  });
  const uneven = (x: number, z: number): number => {
    let s = 0;
    for (const [a, b, c, m] of waves) s += m * quickSin(a * x + b * z + c);
    return s / 1.4;
  };
  const x = kernel();
  x.begin(M, N, RUN.most);
  const at = x.state();
  const floats = (k: number, n: number): Float32Array => new Float32Array(x.memory.buffer, new Uint32Array(x.memory.buffer, at + 76, 32)[k], n);
  // (In the kernel's own order: px pz vx vz lies pull still limit luck re im tr ti kr ki tw smooth tmp sx sz svx svz born bub.)
  const [px, pz, vx, vz] = [0, 1, 2, 3].map((k) => floats(k, N));
  // The arms turn as one piece; out to `turnOver` the gas goes round faster than they do, so it runs into their inner edge.
  const W = -1 / Math.sqrt(RUN.turnOver * RUN.turnOver + RUN.core * RUN.core);
  const speed = (r: number): number => r / Math.sqrt(r * r + RUN.core * RUN.core);
  const normal = (): number => Math.sqrt(-2 * logOf(1 - random())) * quickSin(random() * TAU);
  // The gas as it comes: a thin sheet, uneven as clouds are, none in the very middle.
  const lumps = young !== null ? lumpsBegin(seed).map(({ out, turns, wide, much }) => ({ x: out * quickSin(turns * TAU + TAU / 4), z: out * quickSin(turns * TAU), wide, much: much * wide, vx: normal() * DRIFT, vz: normal() * DRIFT, turns: 0.35 + 0.5 * random() })) : [];
  const heavy = lumps.reduce((s, l) => s + l.much, 0);
  if (from !== null) {
    const [x0, z0, u0, w0] = from.gas;
    const apart = BOX / SIDE;
    for (let i = 0; i < N; i += 1) {
      const k = Math.floor(i / CARRY.parts);
      px[i] = x0[k] + (random() - 0.5) * apart;
      pz[i] = z0[k] + (random() - 0.5) * apart;
      vx[i] = u0[k] + (random() - 0.5) * RUN.cold * 0.5;
      vz[i] = w0[k] + (random() - 0.5) * RUN.cold * 0.5;
      if (i % 16000 === 15999) yield;
    }
  }
  for (let i = from === null ? 0 : N; i < N;) {
    if (young !== null && random() < young.loose) {
      let [v, k] = [random() * heavy, 0];
      while (k < lumps.length - 1 && (v -= lumps[k].much) > 0) k += 1;
      const l = lumps[k];
      const [X, Z] = [l.x + normal() * l.wide, l.z + normal() * l.wide * 0.7];
      const r = Math.sqrt(X * X + Z * Z) || 1e-6;
      const turn = -speed(r) * l.turns - W * r;
      px[i] = X;
      pz[i] = Z;
      vx[i] = (-Z / r) * turn + l.vx;
      vz[i] = (X / r) * turn + l.vz;
      i += 1;
      if (i % 4000 === 0) yield;
      continue;
    }
    const [out, a] = [Math.sqrt(random()) * 1.16, random() * TAU];
    const [X, Z] = [out * quickSin(a + TAU / 4), out * quickSin(a)];
    if (random() > expOf((-out * out) / (0.72 * 0.72)) * ease(0.05, 0.2, out) + 0.1 * ease(0.1, 0.3, out) * (1 - ease(1, 1.16, out))) continue;
    if (random() > 0.55 + 0.45 * tanhOf(1.6 * uneven(X, Z))) continue;
    const r = Math.sqrt(X * X + Z * Z) || 1e-6;
    const v = -speed(r) - W * r;
    px[i] = X;
    pz[i] = Z;
    vx[i] = (-Z / r) * v + normal() * RUN.cold * 0.5;
    vz[i] = (X / r) * v + normal() * RUN.cold * 0.5;
    i += 1;
    if (i % 4000 === 0) yield;
  }
  const still = floats(6, 2 * CELLS);
  for (let y = 1; y < M - 1; y += 1) for (let u = 1; u < M - 1; u += 1) {
    const i = y * M + u;
    still[2 * i] = -(pot[i + 1] - pot[i - 1]) / (2 * CELL);
    still[2 * i + 1] = -(pot[i + M] - pot[i - M]) / (2 * CELL);
  }
  const tw = floats(15, M);
  for (let k = 0; k < M / 2; k += 1) {
    tw[2 * k] = cosOf((TAU * k) / M);
    tw[2 * k + 1] = -sinOf((TAU * k) / M);
  }
  // The pull's own table where the transform leaves things: both ways scrambled, and lying on its side.
  const [kr, ki] = [floats(13, CELLS), floats(14, CELLS)];
  const wave = Array.from({ length: M }, (_, i) => {
    let f = 0;
    for (let b = 1, c = M >> 1; b < M; b <<= 1, c >>= 1) if ((i & b) !== 0) f |= c;
    return ((f < M / 2 ? f : f - M) * TAU) / BOX;
  });
  for (let a = 0; a < M; a += 1) for (let c = 0; c < M; c += 1) {
    const k = Math.sqrt(wave[a] * wave[a] + wave[c] * wave[c]);
    const q = k === 0 ? 0 : ((TAU / k) * expOf(-k * 0.01)) / CELLS;
    kr[a * M + c] = -wave[c] * q;
    ki[a * M + c] = wave[a] * q;
  }
  yield;
  const each = RUN.gasy / N;
  new Uint32Array(x.memory.buffer, at + 24, 1)[0] = (seed ^ 0x2f6e2b1) >>> 0 || 1;
  new Float32Array(x.memory.buffer, at + 28, 12).set([BOX, dt, W, RUN.core * RUN.core, 1 - expOf(-RUN.brake * dt), cosOf(-2 * W * dt), sinOf(-2 * W * dt), each / (CELL * CELL), RUN.cold * RUN.cold, RUN.blow, 0, 0]);
  x.lay();
  x.forces();
  // How thick the gas is on the way round at each distance, as it came: what is thick enough for suns is thick against this.
  const smooth = floats(16, CELLS);
  const rings = 95;
  const [usual, many] = [new Float32Array(rings), new Float32Array(rings)];
  const ring = new Uint8Array(CELLS);
  for (let y = 0; y < M; y += 1) for (let u = 0; u < M; u += 1) {
    const r = (ring[y * M + u] = Math.min(rings - 1, Math.floor((fromMiddle(u, y, M) / (M / 2)) * rings)));
    usual[r] += smooth[y * M + u];
    many[r] += 1;
  }
  const thin = from === null ? Float64Array.from(usual, (v, r) => v / Math.max(1, many[r])) : from.usual;
  const [limit, luck] = [floats(7, CELLS), floats(8, CELLS)];
  for (let i = 0; i < CELLS; i += 1) {
    limit[i] = RUN.thick * (1.45 - 0.75 * rich[i]) * Math.max(0.0015, thin[ring[i]]);
    // (`rich` 0.15 to 1: few places bear many, and most bear few, or the arms look like beads. To the power 1.8.)
    luck[i] = RUN.births * dt * 0.35 * (0.05 + 2.1 * expOf(1.8 * logOf(Math.max(1e-6, rich[i]))));
  }
  yield;
  const whole = young === null ? null : Float32Array.from(still);
  const piece = from === null ? PIECE : LIVE_PIECE;
  const steps = young?.steps ?? RUN.steps;
  const ints = (): Int32Array => new Int32Array(x.memory.buffer, at, 6);
  const clock = (): Float32Array => new Float32Array(x.memory.buffer, at + 28 + 40, 1);
  if (from !== null) {
    // (The suns borne so far, each in as many parts as the gas, a little apart.)
    const had = from.suns[0].length;
    const all = Math.min(RUN.most, had * CARRY.parts);
    const to = [18, 19, 20, 21, 22].map((k) => floats(k, all));
    for (let i = 0; i < all; i += 1) for (let k = 0; k < 5; k += 1) to[k][i] = from.suns[k][i % had] + (k < 2 && i >= had ? (random() - 0.5) * (BOX / SIDE) : 0);
    ints()[3] = all;
    ints()[5] = from.step;
    clock()[0] = from.time;
    yield;
  }
  for (let step = from?.step ?? 0; step < steps; step += piece) {
    if (key !== null && from === null && step === steps - CARRY.steps) {
      const had = Math.min(RUN.most, ints()[3]);
      carry(key, { step, time: clock()[0], usual: thin, gas: [px, pz, vx, vz].map((a) => Float32Array.from(a)), suns: [18, 19, 20, 21, 22].map((k) => Float32Array.from(floats(k, had))) });
    }
    if (young !== null && whole !== null && (step % PIECE === 0 || step === from?.step)) {
      // (Its arms come gently, as its gas is used up.)
      const [arms, spent] = [ease(young.from, young.by, step * dt), young.spends ? ease(young.from * 0.5, young.by * 0.8, step * dt) : 0];
      const own = floats(6, 2 * CELLS);
      for (let i = 0; i < own.length; i += 1) own[i] = whole[i] * arms;
      const numbers = new Float32Array(x.memory.buffer, at + 28, 12);
      numbers[7] = (young.gasy + (RUN.gasy - young.gasy) * spent) / N / (CELL * CELL);
      numbers[9] = young.blow;
    }
    x.go(piece);
    yield;
  }
  const born = Math.min(RUN.most, new Int32Array(x.memory.buffer, at, 7)[3]);
  const [ax, az] = [x.room(born * 4), x.room(born * 4)];
  x.suns(ax, az, RUN.longest);
  yield;
  const [X, Z] = [new Float32Array(x.memory.buffer, ax, born), new Float32Array(x.memory.buffer, az, born)];
  const [bx, bz, when, lies] = [floats(18, born), floats(19, born), floats(22, born), floats(4, 4 * CELLS)];
  const time = new Float32Array(x.memory.buffer, at + 28, 12)[10];
  const [gas, blue, spark, mid] = [0, 1, 2, 3].map(() => new Float32Array(CELLS));
  for (let i = 0; i < CELLS; i += 1) gas[i] = lies[4 * i];
  for (let i = 0; i < born; i += 1) {
    const age = time - when[i];
    const lot = lotOf(seed, bx[i], bz[i], when[i]);
    const l3 = lot * lot * lot;
    put(blue, M, X[i], Z[i], ease(RUN.hidden * 0.3, RUN.hidden, age) * expOf(-age / RUN.shine) * (0.4 + 2.6 * l3 * Math.sqrt(Math.sqrt(lot))));
    if (age < 0.05) put(spark, M, X[i], Z[i], (1 - age / 0.05) * (0.06 + 8.5 * l3 * l3 * l3 * lot * lot));
    put(mid, M, X[i], Z[i], expOf(-age / 0.9));
  }
  soft(gas, 1);
  soft(blue, 2);
  soft(spark, 1);
  soft(mid, 5);
  yield;
  const strands = yield* hairOf(lies, gas, random);
  const map = new Float32Array(CELLS * MAPS);
  for (let i = 0, q = 0; i < CELLS; i += 1, q += MAPS) {
    map[q] = old[i];
    map[q + 1] = mid[i];
    map[q + 2] = blue[i];
    map[q + 3] = spark[i];
    map[q + 4] = gas[i] * strands[i];
  }
  yield;
  if (young === null) return evened(yield* onTheirArms(map, seed), 'spiral');
  // (A few knots of a young one's gas are so close that they held most of it: on the maps' one scale all the rest was thin, and each knot a black hole in a white ring. Past some times the mean it counts for less and less:
  // there it is thicker than one sees through anyway. Its light and its births the same way, or a knot of them was a pink square.)
  const [thick, lit, fires] = [meanOf(map, 4), meanOf(map, 2), meanOf(map, 3)];
  for (let q = 0; q < map.length; q += MAPS) {
    map[q + 4] = pressed(map[q + 4], KNOT.gas * thick);
    map[q + 2] = pressed(map[q + 2], KNOT.light * lit);
    map[q + 3] = pressed(map[q + 3], KNOT.births * fires);
  }
  evened(map, 'spiral');
  for (let q = 0; q < map.length; q += MAPS) {
    map[q] *= young.old;
    map[q + 3] *= young.births;
  }
  return map;
}

/** How far to either side of an arm its light is looked for (squares), how far from where most of the arm has it one place's may lie, and how far apart the places along it are (radii). */
const ASIDE = 6;
const APART = 2;
const ALONG = 0.05;
const PLACES = 22;
/**
 * How far past an arm the gas piles up is never quite the same (`BEFORE`). So each arm's bright ridge is measured, all along it,
 * and everything but the old suns is laid back on the line: moved in or out along the radius, evenly between one arm and the next.
 */
function* onTheirArms(map: Float32Array, seed: number): Generator<void, Float32Array, void> {
  const M = sideOf(map, MAPS);
  const [CELLS, CELL, times] = [M * M, BOX / M, M / SIDE];
  const [aside, apart] = [ASIDE * times, APART * times];
  const { from, lines } = linesOf(seed);
  const angle = (l: Line, r: number): number => {
    const long = logOf(r / from);
    return l.start + long * l.winds + l.wander * quickSin(2.6 * long);
  };
  const at = (k: number, X: number, Z: number): number => {
    const [u, v] = [Math.floor((X / BOX + 0.5) * M), Math.floor((Z / BOX + 0.5) * M)];
    return u < 0 || v < 0 || u >= M || v >= M ? 0 : map[(v * M + u) * MAPS + k];
  };
  // (How bright the disc is as a whole, so that one great cloud doesn't speak for a whole arm.)
  let [blue, gas] = [0, 0];
  for (let q = 0; q < map.length; q += MAPS) {
    blue += map[q + 2] / CELLS;
    gas += map[q + 4] / CELLS;
  }
  const off = lines.map((l) => {
    const many = 2 * aside + 1;
    const rows = Array.from({ length: PLACES }, (_, j) => {
      const row = new Float64Array(many);
      const mid = 0.15 + j * ALONG;
      if (mid < l.from * 1.1 || mid > l.reach + 0.02) return row;
      // (Not as far as the next arm.)
      const most = Math.min(aside, ((0.45 * TAU * mid * l.sin) / lines.length) / CELL);
      for (let n = 0; n < 6; n += 1) {
        const r = mid + ((n + 0.5) / 6 - 0.5) * ALONG;
        const a = angle(l, r);
        for (let s = -aside; s <= aside; s += 1) {
          if (Math.abs(s) > most) continue;
          const th = a + (s * CELL) / (r * l.sin);
          const [X, Z] = [r * quickSin(th + TAU / 4), r * quickSin(th)];
          row[s + aside] += Math.min(8, at(2, X, Z) / blue) + 0.5 * Math.min(8, at(4, X, Z) / gas);
        }
      }
      return row;
    });
    const peak = (row: ArrayLike<number>, lo: number, hi: number): number => {
      let [best, where] = [-1, 0];
      for (let s = Math.max(1, lo + aside); s <= Math.min(many - 2, hi + aside); s += 1) {
        const v = row[s - 1] + 2 * row[s] + row[s + 1];
        if (v > best) [best, where] = [v, s - aside];
      }
      return where;
    };
    const whole = new Float64Array(many);
    for (const row of rows) for (let s = 0; s < many; s += 1) whole[s] += row[s];
    const mean = peak(whole, -aside, aside);
    // Each place along it near that, by itself and its neighbours; then run smooth.
    let each = rows.map((_, j) => {
      const near = new Float64Array(many);
      for (let i = -2; i <= 2; i += 1) for (let s = 0; s < many; s += 1) near[s] += (rows[j + i]?.[s] ?? 0) * (3 - Math.abs(i));
      return near.some((v) => v > 0) ? peak(near, mean - apart, mean + apart) : mean;
    });
    for (let t = 0; t < 3; t += 1) each = each.map((v, j) => 0.5 * v + 0.25 * ((each[j - 1] ?? v) + (each[j + 1] ?? v)));
    return each;
  });
  const moves = new Float32Array(CELLS);
  for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
    const X = (x + 0.5) * CELL - BOX / 2;
    const Z = (y + 0.5) * CELL - BOX / 2;
    const r = Math.sqrt(X * X + Z * Z);
    if (r < 0.1) continue;
    const th = atan2Of(Z, X);
    const j = Math.max(0, Math.min(PLACES - 1.001, (r - 0.15) / ALONG));
    const J = Math.floor(j);
    // The arm before and the arm behind, and how near each is.
    let [ahead, behind, one, two] = [TAU, TAU, 0, 0];
    for (const l of lines) {
      const d = th - angle(l, r);
      const past = d - TAU * Math.floor(d / TAU);
      const moved = (off[l.k][J] + (off[l.k][J + 1] - off[l.k][J]) * (j - J)) / l.cos;
      if (past < behind) [behind, one] = [past, moved];
      if (TAU - past < ahead) [ahead, two] = [TAU - past, moved];
    }
    const share = behind / (ahead + behind);
    moves[y * M + x] = (one + (two - one) * share * share * (3 - 2 * share)) * ease(0.1, 0.3, r);
  }
  // (Run smooth: where two arms all but touch, what lies between them would be drawn out into bars.)
  for (let t = 0; t < 60 * times * times; t += 10) {
    soft(moves, 10);
    yield;
  }
  const out = Float32Array.from(map);
  for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
    const r = fromMiddle(x, y, M) || 1;
    const by = moves[y * M + x];
    const [u, v] = [x - ((x + 0.5 - M / 2) / r) * by, y - ((y + 0.5 - M / 2) / r) * by];
    const [U, V] = [Math.floor(u), Math.floor(v)];
    if (U < 0 || V < 0 || U >= M - 1 || V >= M - 1) continue;
    const [p, q, A] = [u - U, v - V, (V * M + U) * MAPS];
    for (let k = 1; k < MAPS; k += 1) out[(y * M + x) * MAPS + k] = (map[A + k] * (1 - p) + map[A + MAPS + k] * p) * (1 - q) + (map[A + M * MAPS + k] * (1 - p) + map[A + (M + 1) * MAPS + k] * p) * q;
  }
  return out;
}

/** The gas's own paths, seen from the arms: an even grain smeared along them, as how many times as thick the gas shows there (about 1); and `gas`, near the heart, drawn out along them (few dots lie there, and each clump of them stood as a black spot before the gold). */
function* hairOf(lies: Float32Array, gas: Float32Array, random: () => number): Generator<void, Float32Array, void> {
  const M = sideOf(gas);
  const [CELLS, CELL] = [M * M, BOX / M];
  const [fx, fz, many, grain, out, drawn] = [0, 1, 2, 3, 4, 5].map(() => new Float32Array(CELLS));
  for (let i = 0; i < CELLS; i += 1) [many[i], fx[i], fz[i], grain[i]] = [lies[4 * i], lies[4 * i + 1], lies[4 * i + 2], random() < 0.16 ? random() : 0];
  for (const a of [fx, fz, many]) soft(a, 3);
  soft(grain, 1);
  for (let i = 0; i < CELLS; i += 1) {
    // (Where there is hardly any, round with the rest.)
    let [a, b] = many[i] < 0.02 ? [Math.floor(i / M) + 0.5 - M / 2, -((i % M) + 0.5 - M / 2)] : [fx[i], fz[i]];
    const l = Math.sqrt(a * a + b * b) || 1;
    a /= l;
    b /= l;
    [fx[i], fz[i]] = [a, b];
  }
  const LONG = (20 * M) / SIDE;
  let mean = 0;
  for (let y = 0; y < M; y += 1) {
    for (let x = 0; x < M; x += 1) {
      let [sum, all, thick] = [0, 0, 0];
      for (let way = 1; way >= -1; way -= 2) {
        let [u, v] = [x + 0.5, y + 0.5];
        for (let s = 0; s < LONG; s += 1) {
          const i = Math.floor(v) * M + Math.floor(u);
          sum += grain[i] * (1 - s / LONG);
          thick += gas[i] * (1 - s / LONG);
          all += 1 - s / LONG;
          u += way * fx[i];
          v += way * fz[i];
          if (u < 0 || v < 0 || u >= M || v >= M) break;
        }
      }
      out[y * M + x] = sum / all;
      drawn[y * M + x] = thick / all;
      mean += sum / all;
    }
    if (y % 32 === 31) yield;
  }
  mean /= CELLS;
  for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
    const i = y * M + x;
    const inner = 1 - ease(0.22, 0.5, fromMiddle(x, y, M) * CELL);
    gas[i] += (drawn[i] - gas[i]) * inner;
  }
  for (let i = 0; i < CELLS; i += 1) out[i] = Math.max(0.35, Math.min(1.75, 1 + 0.9 * (out[i] / mean - 1)));
  return out;
}
