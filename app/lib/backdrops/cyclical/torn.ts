import { armAngle, armsOf, RADIUS, type Kind } from './layout';
import { atan2Of, cosOf, expOf, logOf, sinOf, TAU } from './hearth-sums';
import { hash } from './rails';

/**
 * A GALAXY TORN BY A HOLE, the making (docs/lanes/torn-galaxy/BRIEF.md; its measure is TORN.png there, its first sums torn.cjs): everything slow about one
 * galaxy that a great hole takes, worked out once, a slice at a time, for `torn-draw.ts` to draw from. What one sees is matter that is really there: not
 * a stream drawn between two points but this galaxy's own stars, falling. Each feels two heavy points, the hole and the galaxy's own heart (as in
 * `tide.ts`). New here: a way in that is bound to the hole, a heart that weighs less as it is stripped, and friction near the ring, which turns
 * what falls into the hole's plane and lets it settle there.
 *
 * SPACE. Lengths in the hole's drawn disc, its pull 1; the hole's ring lies in the x-y plane. TIME in the unit those two make: `t`.
 *
 * WHAT IS KEPT (`tide.ts`'s way): at `keys` moments, for each star, three Int16: how far out it is, how far it has turned since the moment before, how high it
 * is. (Round the hole, not across: a star on the ring turns a third of a round between two moments, and a curve through x and y would cut its corners.)
 *
 * The same for everybody: seeded, and its sines and logarithms worked out by hand (`hearth-sums.ts`; but for the arms' own, `layout.ts`: a billionth there changes nothing that is kept). Pure: no clock, no chance, no page.
 */
export const TORN = {
  /** THE switch (`?torn=1` turns it on for one tab, `OmegaTorn.tsx`). Off: the map as it was, cell for cell. */
  on: false as boolean,
  /** Stars worked out for one galaxy; of a thousand of them, how many are its old heart's, and how many its dust. */
  stars: 384,
  heart: 156,
  dust: 156,
  keys: 40,
  /** The way in: nearest and farthest, in the hole's discs, and how far it leans out of the ring's plane. */
  near: 3.2,
  far: 8.2,
  lean: 0.12,
  /** The galaxy's pull against the hole's, for one half a disc wide: it goes by the cube of its width, so that every size is torn at the same place. */
  mass: 6e-4,
  /** Where what falls settles, a little spread; friction inside `rub`, in so much time, gas more; how lively a disc's stars are. */
  ring: 2.85,
  spread: 0.075,
  rub: 5.2,
  slow: 5,
  gas: 1.7,
  hot: 0.11,
  /** What comes nearer than this is gone. */
  gone: 1.15,
  /** From the first stretching (`from`) by the first stars at the ring (`there`, as most have it: the galaxy's own date; each one's own is `Torn.there`) to the ring (`to`). */
  from: 14,
  there: 31.5,
  to: 520,
  step: 0.04,
  /** Star-steps to a slice. */
  slice: 20_000,
};

/** The moments kept: close together while it is torn, wider as it settles. */
export function momentsOf(keys = TORN.keys): Float64Array {
  const out = new Float64Array(keys);
  // (The step grows by the same share each time, from `first`.)
  const span = TORN.to - TORN.from;
  const first = 2.2;
  let [lo, hi] = [1, 2];
  for (let n = 0; n < 60; n += 1) {
    const q = (lo + hi) / 2;
    let sum = 0;
    for (let k = 1, d = first; k < keys; k += 1, d *= q) sum += d;
    if (sum < span) lo = q;
    else hi = q;
  }
  for (let k = 0, at = TORN.from, d = first; k < keys; k += 1, at += d, d *= lo) out[k] = at;
  out[keys - 1] = TORN.to;
  return out;
}

/** Which way a galaxy turns: a spiral's arms trail. */
export const spinOf = (kind: Kind, seed: number): 1 | -1 => {
  if (kind !== 'spiral') return 1;
  const arms = armsOf(kind, seed);
  return armAngle(arms, 0, 0.8 * RADIUS.spiral, 1) < armAngle(arms, 0, 0.4 * RADIUS.spiral, 1) ? -1 : 1;
};
/** What is asked for. `size`: the galaxy's long half in the hole's discs; `along`, `across`: its own disc's two axes in the ring's plane and out of it (each of length 1, square to each other). */
export type TornAsk = { seed: number; kind: Kind; size: number; along: Way; across: Way; stars?: number };
export type Way = readonly [number, number, number];
export const crossOf = (p: Way, q: Way): Way => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
/** One galaxy torn. `rho`, `turn`, `z`: [key * stars + star], times their scale. `age`: 0 young to 1 old, under 0 its dust. `gone`: when a star is lost in the hole. `beside`: six stars that stood nearest each. */
export type Torn = {
  seed: number;
  n: number;
  keys: number;
  rho: Int16Array;
  turn: Int16Array;
  z: Int16Array;
  scale: readonly [number, number, number];
  age: Float32Array;
  gas: Uint8Array;
  gone: Float32Array;
  beside: Uint16Array;
  /** When its first suns (one in a hundred) are at the ring. */
  there: number;
};
export const BESIDE = 6;

/** A run of luck from a seed, 0 to 1, the same everywhere. */
function luckOf(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Dealt = { x: Float64Array; y: Float64Array; z: Float64Array; vx: Float64Array; vy: Float64Array; vz: Float64Array; age: Float32Array; gas: Uint8Array; part: Uint8Array };
const HEART = 0;
const DISC = 1;
const DUST = 2;

/** The galaxy's own stars in its own frame (its disc in x and y, its long half 1), going round its heart. */
function dealOf(ask: TornAsk, n: number, mass: number): Dealt {
  const next = luckOf(hash(ask.seed, 0x70a1));
  const gauss = (): number => Math.sqrt(-2 * logOf(1 - next())) * cosOf(TAU * next());
  const [x, y, z, vx, vy, vz] = [0, 1, 2, 3, 4, 5].map(() => new Float64Array(n));
  const [age, gas, part] = [new Float32Array(n), new Uint8Array(n), new Uint8Array(n)];
  const arms = armsOf(ask.kind, ask.seed);
  const spiral = ask.kind === 'spiral' && arms.arms > 0;
  const hearts = Math.round((n * TORN.heart) / 1000);
  const dusts = Math.round((n * TORN.dust) / 1000);
  // Stars are born in knots along the arms.
  const knots = Array.from({ length: 84 }, () => {
    const r = Math.sqrt(0.03 + 0.97 * next());
    const arm = spiral && next() < 0.75;
    const turn = arm ? armAngle(arms, Math.floor(next() * arms.arms), r * RADIUS.spiral, 1) + 0.2 * gauss() : TAU * next();
    return { r, turn, arm, wide: 0.015 + 0.05 * next(), much: expOf(1.6 * logOf(Math.max(1e-9, next()))) };
  });
  const sense = spinOf(ask.kind, ask.seed);
  const ball = (r: number, flat: number, i: number): void => {
    const up = 2 * next() - 1;
    const turn = TAU * next();
    const s = Math.sqrt(1 - up * up);
    x[i] = r * s * cosOf(turn);
    y[i] = r * s * sinOf(turn);
    z[i] = flat * r * up;
  };
  for (let i = 0; i < n; i += 1) {
    const kind = i < hearts ? HEART : i < n - dusts ? DISC : DUST;
    part[i] = kind;
    if (kind === HEART) {
      ball(0.16 * Math.abs(gauss()) + 0.01, 0.7, i);
      age[i] = 0.9;
    } else if (kind === DUST) {
      ball(0.5 + 1.3 * next(), 0.6, i);
      age[i] = -1;
      gas[i] = 1;
    } else if (!spiral) {
      // (A giant's and a dwarf's are a round cloud, the giant's all old.)
      ball(Math.min(1.15, -0.33 * logOf(1 - 0.96 * next())), 0.8, i);
      age[i] = ask.kind === 'giant' ? 0.75 + 0.2 * next() : 0.3 + 0.3 * next();
    } else {
      let r: number;
      let turn: number;
      if (next() < 0.72) {
        let knot = knots[Math.floor(next() * knots.length)];
        if (next() > knot.much) knot = knots[Math.floor(next() * knots.length)];
        const px = knot.r * cosOf(knot.turn) + knot.wide * gauss();
        const py = knot.r * sinOf(knot.turn) + knot.wide * gauss();
        r = Math.sqrt(px * px + py * py);
        turn = atan2Of(py, px);
        age[i] = knot.arm ? 0.12 + 0.2 * next() : 0.5;
        gas[i] = knot.arm && next() < 0.5 ? 1 : 0;
      } else {
        r = Math.min(1.15, -0.33 * logOf(1 - 0.96 * next()));
        turn = TAU * next();
        age[i] = 0.45 + 0.3 * next();
      }
      x[i] = r * cosOf(turn);
      y[i] = r * sinOf(turn);
      z[i] = 0.03 * gauss();
    }
    const far = Math.max(0.05, Math.sqrt(x[i] * x[i] + y[i] * y[i] + z[i] * z[i])) * ask.size;
    const soft = far * far + (0.2 * ask.size) ** 2;
    const speed = Math.sqrt((mass * far * far) / (soft * Math.sqrt(soft)));
    const round = kind === DISC && spiral;
    const flat = Math.max(1e-6, Math.sqrt(x[i] * x[i] + y[i] * y[i]));
    const wild = round ? TORN.hot : 0.6;
    vx[i] = (round ? (-y[i] / flat) * speed * sense : 0) + wild * speed * gauss();
    vy[i] = (round ? (x[i] / flat) * speed * sense : 0) + wild * speed * gauss();
    vz[i] = (round ? 0.6 * wild : wild) * speed * gauss();
    x[i] *= ask.size;
    y[i] *= ask.size;
    z[i] *= ask.size;
  }
  return { x, y, z, vx, vy, vz, age, gas, part };
}

/** For each star the `BESIDE` of its own part that stood nearest: a dot of its clump lies between it and two of them, so the clump is drawn out as the stars are. */
function besideOf(d: Dealt, n: number): Uint16Array {
  const out = new Uint16Array(n * BESIDE);
  const near = new Float64Array(BESIDE);
  for (let i = 0; i < n; i += 1) {
    near.fill(Infinity);
    for (let k = 0; k < BESIDE; k += 1) out[i * BESIDE + k] = i;
    for (let j = 0; j < n; j += 1) {
      if (j === i || d.part[j] !== d.part[i]) continue;
      const away = (d.x[j] - d.x[i]) ** 2 + (d.y[j] - d.y[i]) ** 2 + (d.z[j] - d.z[i]) ** 2;
      if (away >= near[BESIDE - 1]) continue;
      let k = BESIDE - 1;
      for (; k > 0 && near[k - 1] > away; k -= 1) {
        near[k] = near[k - 1];
        out[i * BESIDE + k] = out[i * BESIDE + k - 1];
      }
      near[k] = away;
      out[i * BESIDE + k] = j;
    }
  }
  return out;
}

/** One galaxy torn, in slices: what comes out is the same however it is sliced. */
export function* tornSteps(ask: TornAsk): Generator<number, Torn, void> {
  const n = ask.stars ?? TORN.stars;
  const { keys, near, far, lean, step } = TORN;
  const own = TORN.mass * (ask.size / 0.5) ** 3;
  const d = dealOf(ask, n, own);
  const beside = besideOf(d, n);
  yield 0;
  const { along, across } = ask;
  const high3 = crossOf(along, across);
  // The heart, at the farthest of its way.
  const speed = Math.sqrt((2 * near) / (far * (near + far)));
  let [hx, hy, hz, hu, hv, hw] = [far, 0, 0, 0, speed * cosOf(lean), speed * sinOf(lean)];
  const { x: X, y: Y, z: Z, vx: U, vy: V, vz: W } = d;
  for (let i = 0; i < n; i += 1) {
    for (const [p, q, o, a, b, c] of [[X, Y, Z, hx, hy, hz], [U, V, W, hu, hv, hw]] as const) {
      const [u, v, w] = [p[i], q[i], o[i]];
      p[i] = a + u * along[0] + v * across[0] + w * high3[0];
      q[i] = b + u * along[1] + v * across[1] + w * high3[1];
      o[i] = c + u * along[2] + v * across[2] + w * high3[2];
    }
  }
  const settle = luckOf(hash(ask.seed, 0x70a2));
  const wide = Float64Array.from({ length: n }, () => 1 + TORN.spread * Math.sqrt(-2 * logOf(1 - settle())) * cosOf(TAU * settle()));
  const gone = new Float32Array(n).fill(Infinity);
  const moments = momentsOf(keys);
  const [rho, turn, high] = [new Float64Array(n * keys), new Float64Array(n * keys), new Float64Array(n * keys)];
  const angle = Float64Array.from({ length: n }, (_, i) => atan2Of(Y[i], X[i]));
  const turned = (): void => {
    for (let i = 0; i < n; i += 1) {
      if (gone[i] !== Infinity) continue;
      const a = atan2Of(Y[i], X[i]);
      angle[i] = a + TAU * Math.floor((angle[i] - a) / TAU + 0.5);
    }
  };
  const soft = (0.2 * ask.size) ** 2;
  const within = (1.6 * ask.size) ** 2;
  let mass = own;
  const weigh = (): void => {
    let left = 0;
    for (let i = 0; i < n; i += 1) if (gone[i] === Infinity && (X[i] - hx) ** 2 + (Y[i] - hy) ** 2 + (Z[i] - hz) ** 2 < within) left += 1;
    // (Whole while it has nine in ten: the rest are its dust, loose already.)
    const share = Math.min(1, left / (0.9 * n));
    mass = own * share * Math.sqrt(share);
  };
  let time = 0;
  let work = 0;
  let count = 0;
  let there = 0;
  let suns = 0;
  for (let i = 0; i < n; i += 1) if (d.age[i] >= 0) suns += 1;
  const arrive = (): void => {
    let near = 0;
    for (let i = 0; i < n; i += 1) if (d.age[i] >= 0 && X[i] * X[i] + Y[i] * Y[i] < (TORN.ring * (1 + TORN.spread)) ** 2) near += 1;
    if (near >= suns / 100) there = time;
  };
  const go = (dt: number): void => {
    const h2 = hx * hx + hy * hy + hz * hz + 0.02;
    const hk = (-1 / (h2 * Math.sqrt(h2))) * dt;
    hu += hx * hk;
    hv += hy * hk;
    hw += hz * hk;
    hx += hu * dt;
    hy += hv * dt;
    hz += hw * dt;
    const rubs = Math.min(1, Math.max(0, (time - 60) / 200)) / TORN.slow;
    for (let i = 0; i < n; i += 1) {
      if (gone[i] !== Infinity) continue;
      const [x, y, z] = [X[i], Y[i], Z[i]];
      const r2 = x * x + y * y + z * z + 0.02;
      const k = -1 / (r2 * Math.sqrt(r2));
      let [ax, ay, az] = [x * k, y * k, z * k];
      if (mass > 1e-6) {
        const [dx, dy, dz] = [x - hx, y - hy, z - hz];
        const q2 = dx * dx + dy * dy + dz * dz + soft;
        const q = -mass / (q2 * Math.sqrt(q2));
        ax += dx * q;
        ay += dy * q;
        az += dz * q;
      }
      const out = Math.sqrt(x * x + y * y);
      if (rubs > 0 && out < TORN.rub) {
        const round = 1 / Math.sqrt(Math.max(1, out));
        const f = (d.gas[i] === 1 ? TORN.gas : 1) * (1 - out / TORN.rub) * rubs;
        const inward = -0.035 * Math.max(-1, Math.min(1, (out - TORN.ring * wide[i]) / 0.5));
        ax -= (U[i] + (y / out) * round - (x / out) * inward) * f;
        ay -= (V[i] - (x / out) * round - (y / out) * inward) * f;
        az -= W[i] * f * 3 + z * f * 0.25;
      }
      U[i] += ax * dt;
      V[i] += ay * dt;
      W[i] += az * dt;
      X[i] = x + U[i] * dt;
      Y[i] = y + V[i] * dt;
      Z[i] = z + W[i] * dt;
      if (out < TORN.gone) gone[i] = time;
    }
    time += dt;
    work += n;
    count += 1;
    if (count % 25 === 0) weigh();
    if (count % 12 === 0) turned();
    if (there === 0 && count % 6 === 0) arrive();
  };
  weigh();
  for (let k = 0; k < keys; k += 1) {
    while (time < moments[k] - 1e-9) {
      go(Math.min(step, moments[k] - time));
      if (work >= TORN.slice) {
        work = 0;
        yield k;
      }
    }
    turned();
    for (let i = 0; i < n; i += 1) {
      const at = k * n + i;
      rho[at] = Math.min(40, Math.sqrt(X[i] * X[i] + Y[i] * Y[i]));
      turn[at] = angle[i];
      high[at] = Math.min(40, Math.max(-40, Z[i]));
    }
  }
  // Kept as differences: the first moment whole, then how far each has turned since.
  for (let k = keys - 1; k > 0; k -= 1) for (let i = 0; i < n; i += 1) turn[k * n + i] -= turn[(k - 1) * n + i];
  const keep = (list: Float64Array): [Int16Array, number] => {
    let most = 1e-9;
    for (const v of list) most = Math.max(most, Math.abs(v));
    const scale = most / 32767;
    return [Int16Array.from(list, (v) => Math.floor(v / scale + 0.5)), scale];
  };
  const [a, b, c] = [keep(rho), keep(turn), keep(high)];
  return { seed: ask.seed, n, keys, rho: a[0], turn: b[0], z: c[0], scale: [a[1], b[1], c[1]], age: d.age, gas: d.gas, gone, beside, there: Math.min(45, Math.max(24, there === 0 ? TORN.there : there)) };
}
/** (All of it at once.) */
export function makeTorn(ask: TornAsk): Torn {
  const work = tornSteps(ask);
  for (;;) {
    const r = work.next();
    if (r.done === true) return r.value;
  }
}

/** Where every star is at one moment: how far out, how far turned, how high; and how fast it goes along the line of sight's two parts (across the plane's y, and up). */
export type Stand = { t: number; rho: Float32Array; turn: Float32Array; z: Float32Array; toward: Float32Array; lost: Uint8Array };
const TURNS = new WeakMap<Torn, Float32Array>();
/** The angles added up again, once a galaxy. */
function turnsOf(torn: Torn): Float32Array {
  let all = TURNS.get(torn);
  if (all !== undefined) return all;
  all = new Float32Array(torn.turn.length);
  for (let i = 0; i < torn.n; i += 1) {
    let sum = 0;
    for (let k = 0; k < torn.keys; k += 1) all[k * torn.n + i] = sum += torn.turn[k * torn.n + i] * torn.scale[1];
  }
  TURNS.set(torn, all);
  return all;
}
const MOMENTS = new Map<number, Float64Array>();
/** The stars at moment `t` (held at the first and the last kept): a cubic between two moments. `up`, `flat`: the ring's lean toward the eye. `only`: these stars and no others. */
export function standAt(torn: Torn, t: number, up: number, flat: number, only: Int32Array | null = null): Stand {
  const { n, keys } = torn;
  let at = MOMENTS.get(keys);
  if (at === undefined) MOMENTS.set(keys, (at = momentsOf(keys)));
  const turns = turnsOf(torn);
  const now = Math.min(at[keys - 1], Math.max(at[0], t));
  let k = 0;
  while (k < keys - 2 && at[k + 1] <= now) k += 1;
  const h = at[k + 1] - at[k];
  const u = (now - at[k]) / h;
  const [k0, k3] = [Math.max(0, k - 1), Math.min(keys - 1, k + 2)];
  // The four weights of the curve through the two moments, its slopes those of a parabola through each and its two neighbours.
  const w = weightsAt(at, k0, k, k3, u, h);
  const out: Stand = { t: now, rho: new Float32Array(n), turn: new Float32Array(n), z: new Float32Array(n), toward: new Float32Array(n), lost: new Uint8Array(n) };
  const [a0, a1, a2, a3] = [k0 * n, k * n, (k + 1) * n, k3 * n];
  for (let j = 0; j < (only?.length ?? n); j += 1) {
    const i = only === null ? j : only[j];
    if (torn.gone[i] <= now) {
      out.lost[i] = 1;
      continue;
    }
    const read = (list: Int16Array | Float32Array, scale: number, o: number): number => (list[a0 + i] * w[o] + list[a1 + i] * w[o + 1] + list[a2 + i] * w[o + 2] + list[a3 + i] * w[o + 3]) * scale;
    const rho = Math.max(TORN.gone, read(torn.rho, torn.scale[0], 0));
    const turn = read(turns, 1, 0);
    out.rho[i] = rho;
    out.turn[i] = turn;
    out.z[i] = read(torn.z, torn.scale[2], 0);
    // (Its speed is the curve's own slope.)
    const vy = read(torn.rho, torn.scale[0], 4) * Math.sin(turn) + rho * read(turns, 1, 4) * Math.cos(turn);
    out.toward[i] = -vy * up + read(torn.z, torn.scale[2], 4) * flat;
  }
  return out;
}
/** The curve's four weights for a place, then four for a speed. */
function weightsAt(at: Float64Array, k0: number, k: number, k3: number, u: number, h: number): Float64Array {
  const out = new Float64Array(8);
  const [u2, u3] = [u * u, u * u * u];
  const basis = [
    [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, -2 * u3 + 3 * u2, u3 - u2],
    [(6 * u2 - 6 * u) / h, (3 * u2 - 4 * u + 1) / h, (6 * u - 6 * u2) / h, (3 * u2 - 2 * u) / h],
  ];
  const before = at[k] - at[k0];
  const after = at[k3] - at[k + 1];
  for (let o = 0; o < 2; o += 1) {
    const [p, m, q, s] = basis[o];
    const w = out.subarray(o * 4, o * 4 + 4);
    w[1] += p;
    w[2] += q;
    // The slope at the first (times h): of the parabola through its neighbours.
    if (before === 0) {
      w[2] += m;
      w[1] -= m;
    } else {
      const c = (m * h) / (before + h);
      w[0] -= (c * h) / before;
      w[1] += c * (h / before - before / h);
      w[2] += (c * before) / h;
    }
    if (after === 0) {
      w[2] += s;
      w[1] -= s;
    } else {
      const c = (s * h) / (after + h);
      w[1] -= (c * after) / h;
      w[2] += c * (after / h - h / after);
      w[3] += (c * h) / after;
    }
  }
  return out;
}

/** Where a galaxy's heart is at moment `t`, till it is by the hole for the first time: the way in is the same for every galaxy (before the start of it, the way it would have come). */
export function heartAt(t: number): Way {
  if (WAY.length === 0) {
    const { near, far, lean } = TORN;
    const speed = Math.sqrt((2 * near) / (far * (near + far)));
    let [x, y, u, v] = [far, 0, 0, speed];
    for (let k = 0; k <= 60 * WAY_STEPS; k += 1) {
      if (k % 25 === 0) WAY.push([x, y * cosOf(lean), y * sinOf(lean)]);
      const d2 = x * x + y * y + 0.02;
      const q = -TORN.step / (d2 * Math.sqrt(d2));
      u += x * q;
      v += y * q;
      x += u * TORN.step;
      y += v * TORN.step;
    }
  }
  // (One is kept for each unit of time; it is as far on the other side of the start before it.)
  const at = Math.min(59, Math.abs(t));
  const k = Math.min(58, Math.floor(at));
  const [a, b, q] = [WAY[k], WAY[k + 1], at - k];
  const side = t < 0 ? -1 : 1;
  return [a[0] + (b[0] - a[0]) * q, side * (a[1] + (b[1] - a[1]) * q), side * (a[2] + (b[2] - a[2]) * q)];
}
const WAY: Way[] = [];
const WAY_STEPS = 25;
