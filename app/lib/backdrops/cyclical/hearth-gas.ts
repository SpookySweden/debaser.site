/**
 * THE GAS OF ONE SPIRAL, moving (HEARTH, docs/lanes/hearth/BRIEF.md): thin cold gas turns with the galaxy and runs into the arms it already has (`layout.ts`), is braked there,
 * piles up and falls together under its own weight; where it is thick enough suns are born, drift on, and blow it apart again. Nothing is placed by hand: lanes, sparks, spurs and
 * bubbles are what comes out. Some seconds' work: for a helper thread (`starfieldplus/hearth-helper.ts`), in steps with pauses between.
 *
 * The same on every machine, to the last place, or two people would see two galaxies: what moves is `hearth-kernel.ts` (WebAssembly's sums are the same everywhere), and all it
 * begins with is worked out here by `hearth-sums.ts`. No `Math.exp`, `sin`, `tanh` or their like in this file. (What comes from the field is rounded first.)
 * Lengths in the galaxy's radius, speeds in its turning speed.
 */
import { BOX, MAPS, SIDE } from '../starfieldplus/hearth';
import { seeded } from '../starfieldplus/universe';
import { fieldFor } from './field';
import { evened } from './hearth-map';
import { KERNEL } from './hearth-kernel';
import { atan2Of, cosOf, expOf, logOf, quickSin, sinOf, tanhOf, TAU } from './hearth-sums';
import { armsOf, RADIUS } from './layout';

const M = SIDE;
const CELLS = M * M;
const CELL = BOX / M;
/** So many dots of gas, so many steps, and the laws they go by (the bench that found them: THINK GALAXY and THINK FAST, 2026-12-24). */
const RUN = { dots: 40_000, steps: 300, dt: 0.012, hidden: 0.11, shine: 0.5, gasy: 0.03, cold: 0.045, arm: 0.03, core: 0.12, turnOver: 0.98, thick: 1.6, births: 0.9, blow: 0.18, brake: 12, longest: 0.05, most: 260_000 } as const;
/** Steps between two pauses. */
const PIECE = 10;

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
/** 1 2 1 both ways, so many times. */
function soft(a: Float32Array, times: number): Float32Array {
  const b = new Float32Array(CELLS);
  for (let t = 0; t < times; t += 1) {
    for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) b[y * M + x] = 0.5 * a[y * M + x] + 0.25 * (a[y * M + ((x + 1) & (M - 1))] + a[y * M + ((x + M - 1) & (M - 1))]);
    for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) a[y * M + x] = 0.5 * b[y * M + x] + 0.25 * (b[((y + 1) & (M - 1)) * M + x] + b[((y + M - 1) & (M - 1)) * M + x]);
  }
  return a;
}
/** What is given a place, shared among the four squares about it. */
function put(a: Float32Array, x: number, z: number, much: number): void {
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

/** What stays where it is, seen from the arms: their pull, the old suns, and how readily suns are born. */
function beginnings(seed: number, lump: (arm: number, r: number) => number): { pot: Float32Array; old: Float32Array; rich: Float32Array } {
  const arms = armsOf('spiral', seed);
  const [pot, old, rich] = [new Float32Array(CELLS), new Float32Array(CELLS), new Float32Array(CELLS)];
  // (`armAngle`, with what is the same everywhere worked out once.)
  const from = arms.bar > 0 ? arms.bar : 400 / RADIUS.spiral;
  const lines = arms.each.map((look, k) => {
    const pitch = (look.pitch / 360) * TAU;
    return { k, sin: sinOf(pitch), winds: cosOf(pitch) / sinOf(pitch), start: arms.turn + (k * TAU) / arms.arms, wander: look.wander, bright: look.bright, reach: look.reach, from: Math.max(0.16, arms.bar) };
  });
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
      const b = alive * (0.45 + 0.55 * l.bright) * expOf(-(side * side) / (2 * w * w));
      const c = expOf(-(side * side) / 0.03) * alive;
      wide += c;
      poor += c * lump(l.k, r);
      pull = Math.max(pull, b * (0.5 + 0.5 * ease(0.1, 0.5, r)));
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

/** Spiral `seed`'s five maps when its gas has run (`hearth.ts`'s; what `coarseMap` has smooth). A pause every few milliseconds. */
export function* gasSteps(seed: number): Generator<void, Float32Array, void> {
  const { dots: N, dt } = RUN;
  const random = seeded((seed ^ 0x51f3) >>> 0);
  const field = fieldFor('spiral', seed, RADIUS.spiral, 'young');
  // (Rounded: the field's own sines are the browser's.)
  const { pot, old, rich } = beginnings(seed, (arm, r) => Math.floor(field.lump(arm, r * RADIUS.spiral) * 65536 + 0.5) / 65536);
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
  const W = -1 / Math.sqrt(RUN.turnOver ** 2 + RUN.core ** 2);
  const speed = (r: number): number => r / Math.sqrt(r * r + RUN.core * RUN.core);
  const normal = (): number => Math.sqrt(-2 * logOf(1 - random())) * quickSin(random() * TAU);
  // The gas as it comes: a thin sheet, uneven as clouds are, none in the very middle.
  for (let i = 0; i < N;) {
    const [out, a] = [Math.sqrt(random()) * 1.16, random() * TAU];
    const [X, Z] = [out * quickSin(a + TAU / 4), out * quickSin(a)];
    if (random() > expOf(-((out / 0.72) ** 2)) * ease(0.05, 0.2, out) + 0.1 * ease(0.1, 0.3, out) * (1 - ease(1, 1.16, out))) continue;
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
    const r = (ring[y * M + u] = Math.min(rings - 1, Math.floor((Math.sqrt((u + 0.5 - M / 2) ** 2 + (y + 0.5 - M / 2) ** 2) / (M / 2)) * rings)));
    usual[r] += smooth[y * M + u];
    many[r] += 1;
  }
  const [limit, luck] = [floats(7, CELLS), floats(8, CELLS)];
  for (let i = 0; i < CELLS; i += 1) {
    limit[i] = RUN.thick * (1.45 - 0.75 * rich[i]) * Math.max(0.0015, usual[ring[i]] / Math.max(1, many[ring[i]]));
    // (`rich` 0.15 to 1: few places bear many, and most bear few, or the arms look like beads. To the power 1.8.)
    luck[i] = RUN.births * dt * 0.35 * (0.05 + 2.1 * expOf(1.8 * logOf(Math.max(1e-6, rich[i]))));
  }
  yield;
  for (let step = 0; step < RUN.steps; step += PIECE) {
    x.go(PIECE);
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
    put(blue, X[i], Z[i], ease(RUN.hidden * 0.3, RUN.hidden, age) * expOf(-age / RUN.shine) * (0.4 + 2.6 * lot * lot * lot * Math.sqrt(Math.sqrt(lot))));
    if (age < 0.05) put(spark, X[i], Z[i], (1 - age / 0.05) * (0.12 + 7 * lot ** 8));
    put(mid, X[i], Z[i], expOf(-age / 0.9));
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
  return evened(map, 'spiral');
}

/** The gas's own paths, seen from the arms: an even grain smeared along them, as how many times as thick the gas shows there (about 1); and `gas`, near the heart, drawn out along them (few dots lie there, and each clump of them stood as a black spot before the gold). */
function* hairOf(lies: Float32Array, gas: Float32Array, random: () => number): Generator<void, Float32Array, void> {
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
  const LONG = 20;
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
    const inner = 1 - ease(0.22, 0.5, Math.sqrt((x + 0.5 - M / 2) ** 2 + (y + 0.5 - M / 2) ** 2) * CELL);
    gas[i] += (drawn[i] - gas[i]) * inner;
  }
  for (let i = 0; i < CELLS; i += 1) out[i] = Math.max(0.35, Math.min(1.75, 1 + 0.9 * (out[i] / mean - 1)));
  return out;
}
