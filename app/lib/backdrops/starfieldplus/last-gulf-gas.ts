/**
 * THE LAST GULF, ITS GAS, made ahead (`last-gulf.worker.ts`, a helper thread; once a galaxy): two rings and three streams, as pictures ON SURFACES OF THEIR OWN:
 * a ring is cut in rounds (seen from the side) and in flat sheets (seen from above), each stream lies in one tipped sheet. The page looks up where
 * a line of sight goes through them (`last-gulf-lay.ts`).
 *
 * NOT pictures from two or three places along the road, as a cloud's are (`nebula/kept.ts`): the view swings round the hole by some four degrees a second while one
 * stands, so any such picture would be old in two seconds and give way to the next for ever. These are right from every side, so none ever gives way.
 *
 * PURE: seeded, the same on every machine.
 */
import { foldsAt, foldsBySlices } from './nebula/folds';
import { PLACES } from './last-gulf';
import { seeded } from './universe';

/** Dots round (a power of two: it comes round again by its last bits). */
export const ROUND = 1024;
/** What a dot holds of each kind, at the most: red light (gas lit by suns), blue light, and cold gas, 255 steps each. */
export const FULL = 1.6;

export type Belongs = 'cold' | 'small' | 'stream';
/**
 * One surface: a round (`shell`: so far from the axis, its dots up it even) or a flat sheet (`sheet`: so far over the middle, its dots outward even by the logarithm).
 * `from`, `to`: what its dots go over, up or out (a sheet's: logarithms). Its own axes: `x`, `n` (up), `z`.
 */
export type Surface = {
  readonly of: Belongs;
  readonly kind: 'shell' | 'sheet';
  readonly at: number;
  readonly from: number;
  readonly to: number;
  readonly high: number;
  /** How thick a piece of the gas it stands for. */
  readonly deep: number;
  readonly x: readonly [number, number, number];
  readonly n: readonly [number, number, number];
  readonly z: readonly [number, number, number];
  readonly dots: Uint32Array;
};

/**
 * A knot of suns being born, in the great ring (light-years from the hole, the galaxy's own axes). Round, so it is laid as itself and not on the surfaces: cut in rounds
 * and seen along them it fell apart into slivers. `folds`: the shreds in it, `KNOT` places a side, a block three of its sizes across.
 */
export type Knot = { readonly x: number; readonly y: number; readonly z: number; readonly size: number; readonly folds: Uint8Array };
export const KNOT = 32;
export type Gases = { readonly surfaces: Surface[]; readonly knots: Knot[] };

type Axes = Pick<Surface, 'x' | 'n' | 'z'>;
function axesOf(tip: number, turn: number): Axes {
  const [ct, st, co, so] = [Math.cos(tip), Math.sin(tip), Math.cos(turn), Math.sin(turn)];
  // (Level along `turn`; tipped about it.)
  return { x: [co, 0, so], n: [st * so, ct, -st * co], z: [-ct * so, st, ct * co] };
}
const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** What there is at a place: how much cold gas, red light and blue light a light-year. */
type There = { gas: number; red: number; blue: number };
type Gas = (r: number, turn: number, y: number, out: There) => void;

/** The great ring: bent up and down twice round, a little oval, in shreds; suns being born in it in knots, red gas in a blue haze. */
function coldRing(t: Uint8Array, seed: number): { gas: Gas; births: Omit<Knot, 'folds'>[] } {
  const c = PLACES.cold;
  const random = seeded((seed ^ 0x4c01d) >>> 0);
  const [oval, swing] = [random() * 6.283, random() * 6.283];
  const shift = random();
  // (Asked for every dot of every surface: kept by the dot.)
  const middles = Float64Array.from({ length: ROUND }, (_, i) => c.R * (1 + c.oval * Math.cos((4 * Math.PI * (i + 0.5)) / ROUND + oval)));
  const highs = Float64Array.from({ length: ROUND }, (_, i) => c.swing * Math.sin((4 * Math.PI * (i + 0.5)) / ROUND + swing));
  const dotOf = (turn: number): number => ((turn * ROUND) / (Math.PI * 2)) & (ROUND - 1);
  const middleAt = (turn: number): number => middles[dotOf(turn)];
  const highAt = (turn: number): number => highs[dotOf(turn)];
  const births = Array.from({ length: c.births }, (_, k) => {
    const turn = ((k + 0.8 * random()) / c.births) * 6.283;
    const r = middleAt(turn);
    const size = 9 + 15 * random() ** 3;
    return { x: r * Math.cos(turn), y: highAt(turn), z: r * Math.sin(turn), size };
  });
  const gas: Gas = (r, turn, y, out) => {
    out.gas = out.red = out.blue = 0;
    // (Most places have none: told by two squares.)
    const [a2, b2] = [(r - middleAt(turn)) / c.wide, (y - highAt(turn)) / c.high];
    const q = a2 * a2 + b2 * b2;
    if (q > 4.6) return;
    const lane = Math.exp(-q);
    const [x, z] = [r * Math.cos(turn), r * Math.sin(turn)];
    const a = foldsAt(t, x / 230 + shift, y / 150, z / 230);
    const b = foldsAt(t, x / 74 + 0.3 * a, y / 52, z / 74 + shift);
    const torn = clamp((0.6 * a + 0.4 * b - 0.4) / 0.4);
    out.gas = (5.8 * lane * torn ** 1.65) / c.wide;
  };
  return { gas, births };
}
/** The small ring, its inner face lit by the young suns within. */
function smallRing(t: Uint8Array, seed: number): Gas {
  const c = PLACES.small;
  const random = seeded((seed ^ 0x5a11) >>> 0);
  const [shift, bend] = [random(), random() * 6.283];
  return (r, turn, y, out) => {
    out.gas = out.red = out.blue = 0;
    const a2 = (r - c.R) / c.wide;
    if (a2 * a2 > 4.6) return;
    const b2 = (y - 0.5 * Math.sin(turn + bend)) / c.high;
    const q = a2 * a2 + b2 * b2;
    if (q > 4.6) return;
    const lane = Math.exp(-q);
    const [x, z] = [r * Math.cos(turn), r * Math.sin(turn)];
    const a = foldsAt(t, x / 5.3 + shift, y / 4, z / 5.3);
    const b = foldsAt(t, x / 1.7 + 0.3 * a, y / 1.4, z / 1.7 + shift);
    const torn = clamp((0.55 * a + 0.45 * b - 0.36) / 0.4);
    const face = clamp((c.R - r) / c.wide + 0.55);
    out.gas = (5 * lane * torn ** 1.6) / c.wide;
    out.red = (1.5 * lane * torn * face * face) / c.wide;
  };
}
/** One stream, in its own sheet (so all of its depth at once): from the ring's inner edge, winding in, narrower and brighter as it falls. */
function stream(t: Uint8Array, from: number, to: number, at: number, round: number, shift: number): Gas {
  // (Told a row at a time: so much of it hangs on how far out alone.)
  let [row, middle, wide, share] = [0, 0, 1, 0];
  return (r, turn, _y, out) => {
    out.gas = out.red = out.blue = 0;
    if (r !== row) {
      row = r;
      const f = Math.log(from / r) / Math.log(from / to);
      middle = at - round * f * 1.6;
      wide = (0.08 + 0.25 * r) / r;
      share = clamp(f * 6 + 0.4) * clamp((1.05 - f) * 5);
    }
    let q = turn - middle;
    q -= 6.28319 * Math.round(q / 6.28319);
    const off2 = (q / wide) ** 2;
    if (off2 > 4.6) return;
    const much = Math.exp(-off2) * share;
    if (much < 0.01) return;
    // (Drawn out along the way it falls: shreds as long as it is wide, and longer; as fine near the end as at the start.)
    const long = Math.log(r) * 0.42;
    const a = foldsAt(t, long + shift, q * 0.55, shift);
    const b = foldsAt(t, long * 1.7 + 0.12 * a, q * 1.9 + shift, 0.4 + shift);
    out.red = 1.2 * much * (0.3 + 1.1 * b * b);
    out.blue = 0.26 * much * (0.4 + a);
    out.gas = 0.5 * much * a;
  };
}

/** One surface's dots, a row at a time: at each dot as much as there is in its piece (`parts` places through it). */
function* drawn(gas: Gas, s: Omit<Surface, 'dots'>, parts: number): Generator<void, Surface, void> {
  const dots = new Uint32Array(ROUND * s.high);
  const there: There = { gas: 0, red: 0, blue: 0 };
  const by = (255 / FULL) * (s.deep / parts);
  const byte = (v: number): number => Math.min(255, Math.round(v * by));
  for (let j = 0; j < s.high; j += 1) {
    const v = s.from + ((j + 0.5) / s.high) * (s.to - s.from);
    for (let i = 0; i < ROUND; i += 1) {
      const turn = ((i + 0.5) / ROUND) * Math.PI * 2;
      let [cold, red, blue] = [0, 0, 0];
      for (let p = 0; p < parts; p += 1) {
        const at = s.at + ((p + 0.5) / parts - 0.5) * s.deep;
        if (s.kind === 'shell') gas(at, turn, v, there);
        else gas(Math.exp(v), turn, at, there);
        cold += there.gas;
        red += there.red;
        blue += there.blue;
      }
      dots[j * ROUND + i] = byte(red) | (byte(blue) << 8) | (byte(cold) << 16);
    }
    yield;
  }
  return { ...s, dots };
}
function* ring(gas: Gas, of: Belongs, axes: Axes, r: readonly [number, number, number], y: readonly [number, number], high: readonly [number, number]): Generator<void, Surface[], void> {
  const out: Surface[] = [];
  const [deepR, deepY] = [(r[1] - r[0]) / r[2], (2 * y[0]) / y[1]];
  for (let k = 0; k < r[2]; k += 1) out.push(yield* drawn(gas, { of, kind: 'shell', at: r[0] + (k + 0.5) * deepR, from: -y[0], to: y[0], high: high[0], deep: deepR, ...axes }, 2));
  for (let k = 0; k < y[1]; k += 1) out.push(yield* drawn(gas, { of, kind: 'sheet', at: -y[0] + (k + 0.5) * deepY, from: Math.log(r[0]), to: Math.log(r[1]), high: high[1], deep: deepY, ...axes }, 2));
  return out;
}

/** The great ring of a galaxy, a row at a time. */
function* greatRing(seed: number): Generator<void, Gases, void> {
  const t = yield* foldsBySlices();
  const random = seeded((seed ^ 0x6a5) >>> 0);
  const great = coldRing(t, seed);
  const flat = axesOf(0.05 * random(), random() * 6.283);
  const cold = yield* ring(great.gas, 'cold', flat, [195, 465, 7], [98, 5], [96, 144]);
  const knots: Knot[] = [];
  for (const { x, y, z, size } of great.births) {
    const folds = new Uint8Array(KNOT ** 3);
    const shift = random();
    for (let k = 0, at = 0; k < KNOT; k += 1) {
      for (let j = 0; j < KNOT; j += 1) for (let i = 0; i < KNOT; i += 1, at += 1) folds[at] = foldsAt(t, (0.4 * i) / KNOT + shift, (0.4 * j) / KNOT, (0.4 * k) / KNOT + shift) * 255;
      yield;
    }
    const of = (n: 0 | 1 | 2): number => x * flat.x[n] + y * flat.n[n] + z * flat.z[n];
    knots.push({ x: of(0), y: of(1), z: of(2), size, folds });
  }
  return { surfaces: cold, knots };
}
/** Its small ring, and the streams. `root`: how their ends grow (`rootOf`). */
function* smallOnes(seed: number, root: number): Generator<void, Gases, void> {
  const t = yield* foldsBySlices();
  const random = seeded((seed ^ 0x5c3a) >>> 0);
  const { small } = PLACES;
  // (The small ring is tipped well out of the galaxy's plane, as ours is; each stream a little out of that again.)
  const [tip, turn] = [0.45 + 0.35 * random(), random() * 6.283];
  const little = yield* ring(smallRing(t, seed), 'small', axesOf(tip, turn), [2.6, 10.4, 5], [2.1, 4], [72, 224]);
  const streams: Surface[] = [];
  const to = Math.min(0.6 * small.from, small.to * root);
  const first = random() * 6.283;
  // (Round as far as it falls: where a heavy hole ends them early they would else wind into a circle.)
  for (let k = 0; k < 3; k += 1) {
    const from = small.from * (0.92 + 0.14 * random());
    const end = to * (0.85 + 0.6 * random());
    const gas = stream(t, from, end, first + k * 2.09 + 0.7 * random(), (1.5 + 0.7 * random()) * Math.min(1, Math.log(from / end) / 2.2), random());
    // (Each well out of the ring's own plane, each another way: seen along its sheet a stream goes, and never all three.)
    const own = axesOf(tip + 0.25 * Math.cos(k * 2.09 + first), turn + 0.6 * Math.sin(k * 2.09 + first));
    streams.push(yield* drawn(gas, { of: 'stream', kind: 'sheet', at: 0, from: Math.log(end * 0.8), to: Math.log(from * 1.15), high: Math.ceil(170 * Math.log((from * 1.15) / (end * 0.8))), deep: 1, ...own }, 1));
  }
  return { surfaces: [...little, ...streams], knots: [] };
}
/** All of a galaxy's gas, a row at a time: `say` is given the great ring as soon as that is done, then the rest (`only`: one of the two). */
export function* gasBySlices(seed: number, root: number, say: (part: Gases) => void, only?: 'cold' | 'small'): Generator<void, void, void> {
  if (only !== 'small') say(yield* greatRing(seed));
  if (only !== 'cold') say(yield* smallOnes(seed, root));
}

/** What is asked of whoever makes it, and what is handed back. (Here, and not in `last-gulf-help.ts`: that starts the thread, and a thread whose own file led back to its start would be bundled for ever.) */
export type AskGulf = { readonly only?: 'cold' | 'small'; readonly id: number; readonly seed: number; readonly root: number };
export type PartOfGulf = Gases & { readonly id: number };
/** The making, a row at a time; `say` is given each part as it is done. */
export function* gulfHand(ask: AskGulf, say: (part: PartOfGulf) => void): Generator<void, void, void> {
  yield* gasBySlices(ask.seed, ask.root, (part) => say({ ...part, id: ask.id }), ask.only);
}
