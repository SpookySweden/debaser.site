import { hotOf } from './toward-haze';
import { pow } from './web-zoom-law';

/**
 * FROM THE ROPE TO ONE GALAXY, what lies in a galaxy's halo: the cold gas falling on out of the web's own threads (laws 2 and 3), the thin hot gas, dwarfs, and streams of stars torn from two of them. Everything counted from the galaxy, in light-years.
 * It hangs on the galaxy's own number and on the web about it, never on the way one came: the same for everybody. Pure.
 */
export type Age = 'young' | 'grown' | 'old';
/** `suns`: its halo's weight. `disc`: its radius. `up`: which way it is turned (its disc's axis). */
export type Galaxy = { seed: number; suns: number; disc: number; up: readonly number[]; age: Age };
/** Light-years cubed to a million years squared and a sun's weight. */
const G = 0.1564;
/** How a halo is built: 1.3e12 suns are 720,000 light-years wide each way (200 times the usual thickness; NFW, a twelfth of that its scale: Bland-Hawthorn and Gerhard 2016 for our own). */
export const HALO = {
  wide: 7.2e5, suns: 1.3e12, scale: 1 / 12,
  /** WHERE CLOTH BECOMES GAS, in shares of how wide the halo is: beyond it the cloth is whole, at less than half of that it is gone (`rim`: over that share of its square); the falling gas is the rest. By distance alone, so no way of coming shows an edge. */
  edge: 1.46,
  rim: 0.816,
  /** A lighter one is a dwarf: a thread or two, and none smaller torn about it. */
  least: 3e11,
  /** How many threads reach in, by age, of how many strands each, each of so many pieces; what share of the way they are whole; and how near the disc the cold ends. */
  threads: { young: 12, grown: 7, old: 0 }, strands: 36, pieces: 150, /** A thread comes in split into so many, which part on the way. */ parts: 4, whole: { young: 1, grown: 0.45, old: 0 }, ends: { young: 0, grown: 0.04, old: 1 },
  dwarfs: { young: 11, grown: 17, old: 22 },
};
export const wideOf = (suns: number): number => HALO.wide * Math.cbrt(suns / HALO.suns);
const dice = (seed: number): (() => number) => {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
type V3 = [number, number, number];
const dot = (a: readonly number[], b: readonly number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: readonly number[], b: readonly number[]): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v: readonly number[]): V3 => {
  const l = Math.sqrt(dot(v, v)) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const ease = (t: number): number => {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
};
/** Where the cloth ends about a galaxy (light-years). */
export const edgeOf = (suns: number): number => HALO.edge * wideOf(suns);
/** How much of the cloth is there so far from the galaxy (the rest has become falling gas): the thrower's own edge (`cut1` in weave.c). */
export const clothAt = (r: number, edge: number): number => 1 - ease((edge * edge - r * r) / (HALO.rim * edge * edge));
/** The pull at a distance, over that distance. */
function pullAt(suns: number): (r: number) => number {
  const wide = wideOf(suns);
  const rs = wide * HALO.scale;
  const all = Math.log(1 + 1 / HALO.scale) - 1 / (1 + HALO.scale);
  return (r) => {
    const x = Math.max(1e-3, Math.min(r, wide) / rs);
    return (-G * suns * (Math.log(1 + x) - x / (1 + x))) / all / (r * r * r + 1e9);
  };
}
/** Seven numbers a piece of falling gas: from where to where it reaches, and how much is in it (suns). `inside`: all the web's matter from where the cloth has gone, that is cold, and that is hot (suns). */
export type Halo = { gas: Float32Array; stars: Float32Array; dwarfs: number; edge: number; inside: readonly [number, number] };
/** `web`: the web's own dots about the galaxy, x y z (light-years) and heat, each weighing so many suns (`weigh`); from them the threads set out that fall on. Stars: x y z, their ink (0 blue, 1 white, 2 amber, 3 rose), how bright, and which body they belong to. */
export function haloOf({ seed, suns, disc, up, age }: Galaxy, web: Float32Array, weigh: Float32Array): Halo {
  const edge = edgeOf(suns);
  const inside: [number, number] = [0, 0];
  // (The gas and the stars throw dice of their own: neither moves with the other.)
  let random = dice(seed ^ 0x51f15e);
  const bell = (): number => Math.sqrt(-2 * Math.log(Math.max(1e-9, random()))) * Math.cos(2 * Math.PI * random());
  const pull = pullAt(suns);
  const wide = wideOf(suns);
  const speed = Math.sqrt((G * suns) / wide);
  const gas = fallen();
  random = dice(seed ^ 0x2c1b3d);
  const stars: number[] = [];
  function fallen(): Float32Array {
    // (A dwarf hangs on one thread of the web, that comes in on two sides.)
    const small = suns < HALO.least;
    const many = small ? Math.min(3, HALO.threads[age]) : HALO.threads[age];
    // WHERE THE WEB'S THREADS CROSS THE EDGE: its dots there by the patch of sky they stand in; the fullest patches, no two side by side, are the threads.
    const bins = new Map<number, { much: number; ways: number[][] }>();
    for (let i = 0; i < web.length; i += 4) {
      const r = Math.sqrt(web[i] * web[i] + web[i + 1] * web[i + 1] + web[i + 2] * web[i + 2]);
      const hot = hotOf(web[i + 3]);
      if (r < edge) {
        const gone = weigh[i >> 2] * (1 - clothAt(r, edge));
        inside[0] += gone * (1 - hot);
        inside[1] += gone * hot;
      }
      if (r < 0.92 * edge || r > 1.3 * edge || hot > 0.6) continue;
      const w = [web[i] / r, web[i + 1] / r, web[i + 2] / r];
      const key = w.reduce((sum, v) => sum * 32 + Math.floor((v + 1) * 6), 0);
      const its = bins.get(key) ?? { much: 0, ways: [] };
      bins.set(key, its);
      its.much += weigh[i >> 2];
      its.ways.push([web[i], web[i + 1], web[i + 2]]);
    }
    const taken: { much: number; ways: number[][]; middle: V3 }[] = [];
    for (const its of [...bins.values()].sort((a, b) => b.much - a.much)) {
      if (taken.length >= many || (taken.length > (small ? 0 : 2) && its.much < (small ? 0.3 : 0.06) * taken[0].much)) break;
      const middle = unit([0, 1, 2].map((c) => its.ways.reduce((sum, v) => sum + v[c], 0)));
      if (taken.some((other) => dot(other.middle, middle) > 0.86)) continue;
      taken.push({ ...its, middle });
    }
    const out: number[] = [];
    let all = 0;
    const whole = HALO.whole[age];
    const most = taken[0]?.much ?? 1;
    taken.forEach(({ ways, much }) => {
      // (A thread is some strands side by side, each from a dot of the web's own, each falling its own way.)
      const side = unit(cross(ways[0], [bell(), bell(), bell()]));
      const across = 0.1 + 0.2 * random();
      const share = Math.sqrt(much / most);
      const luck = random() * 6.283;
      // (Each part goes a way of its own; and of its strands only some come as far as the disc, the rest thin out before.)
      const parts = Array.from({ length: HALO.parts }, () => ({ side: unit(side.map((v) => v + 0.45 * bell())), across: across * Math.max(0.2, 1 + 0.55 * bell()), sways: unit([bell(), bell(), bell()]), waves: [random() * 6.283, random() * 6.283, 2.5 + 2.5 * random(), 6 + 4 * random()], from: ways[Math.floor(random() * ways.length)] }));
      for (let k = 0; k < HALO.strands; k += 1) {
        const limb = parts[k % HALO.parts];
        const from = limb.from.map((v, c) => v * 0.7 + 0.3 * ways[(k * 7919) % ways.length][c]);
        const thins = random() < 0.4 ? 0 : wide * (0.12 + 0.5 * random());
        const r0 = Math.sqrt(dot(from, from));
        const aim = limb.across * (1 + 0.12 * bell());
        const go = from.map((v, c) => (-0.72 * v) / r0 + aim * limb.side[c]).map((v) => v * speed);
        const road: number[][] = [];
        const [p, v] = [[...from], [...go]];
        let cold = 1;
        let time = 0;
        for (let s = 0; s < 1600; s += 1) {
          const r = Math.sqrt(dot(p, p));
          const dt = Math.max(1.5, Math.min(24, r / 32000));
          road.push([p[0], p[1], p[2], cold, time]);
          // (Past its nearest it meets what comes after it, and is thread no more.)
          if (r < 0.75 * disc || cold < 0.05 || r > 1.7 * edge || (s > 4 && r > 1.2 * disc && dot(p, v) > 0)) break;
          const f = pull(r);
          for (let c = 0; c < 3; c += 1) v[c] += dt * f * p[c];
          // (Near the disc it is slowed to the disc's own turning, sinks into its plane, and is used up there.)
          const near = ease((5.5 * disc - r) / (4.5 * disc));
          if (near > 0) {
            const turn = unit(cross(up, p));
            const e = 1 - Math.exp((-dt * near) / 260);
            const pace = Math.sqrt(-f) * r;
            const high = dot(p, up);
            for (let c = 0; c < 3; c += 1) {
              v[c] += (turn[c] * pace - v[c]) * e;
              p[c] -= up[c] * high * 0.5 * e;
            }
            cold *= 1 - 0.3 * e;
          }
          for (let c = 0; c < 3; c += 1) p[c] += dt * v[c];
          time += dt;
        }
        // (Pieces of one length in time: where it falls slowly much lies in little way, as it must.)
        const bright = Math.exp(-5.5 * random());
        const turns = unit([bell(), bell(), bell()]);
        const waves = [random() * 6.283, random() * 6.283, 5 + 4 * random(), 11 + 6 * random()];
        const at = (t: number): number[] => {
          let [low, high] = [0, road.length - 1];
          while (high - low > 1) {
            const m = (low + high) >> 1;
            if (road[m][4] <= t) low = m;
            else high = m;
          }
          const part = high === low ? 0 : (t - road[low][4]) / (road[high][4] - road[low][4]);
          const q = [0, 1, 2, 3].map((c) => road[low][c] + (road[high][c] - road[low][c]) * part);
          // (It sways a little: no thread of the web is a drawn curve.)
          const r = Math.sqrt(dot(q, q));
          const sway = 0.016 * r * (Math.sin(waves[0] + (waves[2] * t) / time) + 0.6 * Math.sin(waves[1] + (waves[3] * t) / time));
          // (And with the others of its part, wider.)
          const wide1 = 0.075 * r * (Math.sin(limb.waves[0] + (limb.waves[2] * t) / time) + 0.45 * Math.sin(limb.waves[1] + (limb.waves[3] * t) / time));
          return [q[0] + turns[0] * sway + limb.sways[0] * wide1, q[1] + turns[1] * sway + limb.sways[1] * wide1, q[2] + turns[2] * sway + limb.sways[2] * wide1, q[3], r];
        };
        const ends = at(time)[4];
        let last = at(0);
        for (let i = 1; i <= HALO.pieces; i += 1) {
          const now = at((time * i) / HALO.pieces);
          const [r, t] = [now[4], i / HALO.pieces];
          // (Grown: it no longer comes whole. Where the halo is hot the thread frays, thinner here and thicker there, and the last of it is gone before the disc.)
          const torn = whole >= 1 ? 1 : 1 - (1 - whole) * (1 - ease((r / wide - 0.7) / 0.7)) * (0.55 + 0.45 * Math.sin(t * 9 + luck + 0.4 * waves[0]));
          // (Where it comes nearest without coming in it meets the rest and is lost in the hot: it thins away, it isn't cut.)
          const own = share * bright * (1 - clothAt(r, edge));
          all += own;
          const left = own * torn * (thins === 0 ? 1 : ease((r - thins) / (0.5 * thins))) * now[3] * (ends < 1.2 * disc ? 1 : ease((1 - t) / 0.45)) * (age === 'young' ? 1 : ease((r / wide - HALO.ends[age]) / 0.25));
          if (left > 0.002) out.push(last[0], last[1], last[2], now[0], now[1], now[2], left);
          last = now;
        }
      }
    });
    // (Together they weigh what the cloth gave up, no more: in a hollow that is little.)
    const cold = out.reduce((sum, v, i) => (i % 7 === 6 ? sum + v : sum), 0) / Math.max(1e-9, all);
    const each = inside[0] / Math.max(1e-9, all);
    // (And what was torn off or slowed at the disc is cold thread no more: it is with the hot.)
    inside[1] += inside[0] * (1 - cold);
    inside[0] *= cold;
    return Float32Array.from(out, (v, i) => (i % 7 === 6 ? v * each : v));
  }
  // THE DWARFS: more the nearer in, some forty thousand light-years wide, most far less.
  const many = suns < HALO.least ? 3 : HALO.dwarfs[age];
  const body = (at: readonly number[], size: number, tip: V3, gold: number, which: number, bright: number): void => {
    const n = Math.round(26 + 90 * Math.min(1, (0.42 * size) / disc));
    const [a, b] = [unit(cross(tip, [0.31, 0.2, 0.93])), unit(cross(tip, cross(tip, [0.31, 0.2, 0.93])))];
    for (let i = 0; i < n; i += 1) {
      const [x, y, z] = [bell() * 0.36 * size, bell() * 0.24 * size, bell() * 0.12 * size];
      const luck = random();
      stars.push(at[0] + a[0] * x + b[0] * y + tip[0] * z, at[1] + a[1] * x + b[1] * y + tip[1] * z, at[2] + a[2] * x + b[2] * y + tip[2] * z, luck < gold ? (luck < 0.3 * gold ? 3 : 2) : luck < gold + 0.5 * (1 - gold) ? 1 : 0, bright * (0.35 + 0.65 * random()), which);
    }
  };
  for (let i = 0; i < many; i += 1) {
    const l = disc * (2.2 + 0.9 * random()) + wide * 1.15 * pow(random(), 1.3);
    const w = unit([bell(), bell(), bell()]);
    body(w.map((v) => v * l), (i < 3 ? 0.33 + 0.27 * random() : 0.1 + 0.21 * random() * random()) * disc, unit([bell(), bell(), bell()]), age === 'old' ? 0.9 : random() < 0.55 ? 0.75 : 0.2, i, 0.9);
  }
  // ONE OF THEM TORN, or none, seldom two, by the galaxy's own number: stars before and behind it on nearly its own way, the farther along the thinner (as the Sagittarius stream lies round our own).
  const luck1 = random();
  const torn = suns < HALO.least ? 0 : luck1 < 0.3 ? 0 : luck1 < 0.88 ? 1 : 2;
  Array.from({ length: torn }, (_, k) => [2.7 + 2.6 * random() + 1.6 * k, 0.48 + 0.24 * random(), 3400 - 700 * k, 70 + 95 * random()]).forEach(([far, sp, n, reach], k) => {
    const pole = unit([0.55 * bell(), 0.55 * bell(), (random() < 0.5 ? -1 : 1) * (1 + 0.4 * random())]);
    const a = unit(cross(pole, [0.3, 1, 0.2]));
    const b = cross(pole, a);
    const p = a.map((v) => v * far * disc);
    const r0 = far * disc;
    const v = b.map((q) => q * sp * Math.sqrt(-pull(r0)) * r0);
    const road: number[][] = [];
    const dt = r0 / speed / 110;
    for (let s = 0; s < 900; s += 1) {
      const f = pull(Math.sqrt(dot(p, p)));
      for (let c = 0; c < 3; c += 1) v[c] += dt * f * p[c];
      for (let c = 0; c < 3; c += 1) p[c] += dt * v[c];
      road.push([...p]);
    }
    const from = 460;
    // (It was torn off by jerks, at every pass by the galaxy: thick and thin, longer on the one side, with a gap where something went through it.)
    const [one, two, gap, long] = [random() * 6.283, random() * 6.283, (random() < 0.5 ? -1 : 1) * (0.3 + 0.3 * random()), 0.35 + 0.65 * random()];
    const thick = (s: number): number => (Math.abs(s - gap) < 0.055 ? 0.04 : 0.5 + 0.28 * Math.sin(9 * s + one) + 0.22 * Math.sin(23 * s + two));
    for (let i = 0; i < n; i += 1) {
      const before = random() < 0.5;
      const s = (before ? -long : 1) * pow(random(), 1.35);
      if (random() > thick(s)) continue;
      const at = road[Math.max(0, Math.min(899, Math.round(from + s * reach)))];
      const e = 0.04 * disc + 0.29 * disc * pow(Math.abs(s), 0.8);
      const luck = random();
      stars.push(at[0] + e * bell(), at[1] + e * bell(), at[2] + e * bell(), luck < 0.4 ? 2 : luck < 0.75 ? 1 : 0, (0.22 + 0.6 * random() * random()) * (1 - 0.55 * Math.abs(s)), 100 + k);
    }
    body(road[from], 0.29 * disc, unit([1, 0.4, 0.2]), 0.8, 100 + k, 0.95);
  });
  return { gas, stars: Float32Array.from(stars), dwarfs: many, edge, inside };
}
