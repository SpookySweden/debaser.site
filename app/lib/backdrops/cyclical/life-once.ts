import { makeFields } from './block-fields';
import { blockSide, calmBlock, layIn } from './life-block';
import { coarsely, letGo, pushAt, pushesOf, roundCloth, turnedTo, type ChartPush, type RoundPoints } from './life-cloth';
import { sideOf } from './life-dark';
import { CELL_AT, makeRound, ROUND, type RoundRipples } from './life-ripples';
import { makeCycle } from './rails';
import { makeRipples } from './web-ripples';

/** THE LIFE OF THE SHAPE, what is made once a cycle: the round whole's ripples, its centre, the map's own piece laid into it, and what is gathered on each chart. */
export type LifeOnce = { r: RoundRipples; pushes: ChartPush[]; centre: readonly number[]; unlike: [number, number] };

/** Weighed over a good tenth of a map (as `KNOT` in web-cloth.ts); so many of the heaviest places are weighed exactly. */
const KNOT = { wide: 0.07, tried: 24, near: 0.06 };
const unit = (v: readonly number[]): number[] => {
  const l = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
  return v.map((x) => x / l);
};
/**
 * THE HEAVIEST GREAT KNOT of the free web at 27:00. First by squares (a net over the four ways), then the heaviest of them weighed exactly, each drawn to its own middle: two knots nearly alike must not change places because one falls
 * on a square's edge.
 */
export function heaviest(pts: RoundPoints): number[] {
  const m = 32;
  const at = (v: number): number => Math.min(m - 1, Math.floor(((v + 1) * m) / 2));
  let a = new Float32Array(m ** 4);
  let b = new Float32Array(m ** 4);
  for (let i = 0; i < pts.count; i += 1) a[((at(pts.at[i * 4 + 3]) * m + at(pts.at[i * 4 + 2])) * m + at(pts.at[i * 4 + 1])) * m + at(pts.at[i * 4])] += pts.much[i];
  const cell = 2 / m;
  const wide = KNOT.wide / ROUND.radius;
  const passes = Math.max(1, Math.round((1.5 * wide * wide) / (cell * cell)));
  for (let pass = 0; pass < passes; pass += 1) for (const s of [1, m, m * m, m ** 3]) {
    for (let i = 0; i < a.length; i += 1) {
      const k = Math.floor(i / s) % m;
      b[i] = ((k > 0 ? a[i - s] : 0) + a[i] + (k < m - 1 ? a[i + s] : 0)) / 3;
    }
    [a, b] = [b, a];
  }
  const tops: { at: number[]; much: number }[] = [];
  const order = Array.from(a.keys()).filter((i) => a[i] > 0).sort((p, q) => a[q] - a[p] || p - q);
  for (const i of order) {
    const p = unit([0, 1, 2, 3].map((q) => ((Math.floor(i / m ** q) % m) + 0.5) * cell - 1));
    if (tops.some((t) => t.at.reduce((s, v, q) => s + v * p[q], 0) > Math.cos(1.6 * wide))) continue;
    tops.push({ at: p, much: 0 });
    if (tops.length >= KNOT.tried) break;
  }
  const by = 1 / (2 * wide * wide);
  const near = Math.cos(3 * wide);
  for (const top of tops) for (let round = 0; round < 7; round += 1) {
    const sum = [0, 0, 0, 0];
    let much = 0;
    const [x, y, z, w] = top.at;
    for (let i = 0, j = 0; i < pts.count; i += 1, j += 4) {
      const c = x * pts.at[j] + y * pts.at[j + 1] + z * pts.at[j + 2] + w * pts.at[j + 3];
      if (c < near) continue;
      const v = pts.much[i] * Math.exp((c - 1) * 2 * by);
      much += v;
      for (let q = 0; q < 4; q += 1) sum[q] += v * pts.at[j + q];
    }
    top.much = much;
    top.at = unit(sum);
  }
  const best = tops.reduce((p, q) => (q.much > p.much ? q : p));
  // Its own middle, nearer in.
  let c = best.at;
  for (let round = 0; round < 12; round += 1) {
    const sum = [0, 0, 0, 0];
    for (let i = 0, j = 0; i < pts.count; i += 1, j += 4) {
      const v = 1 - (2 * (1 - (c[0] * pts.at[j] + c[1] * pts.at[j + 1] + c[2] * pts.at[j + 2] + c[3] * pts.at[j + 3]))) / (KNOT.near / ROUND.radius) ** 2;
      if (v > 0) for (let q = 0; q < 4; q += 1) sum[q] += v * pts.much[i] * pts.at[j + q];
    }
    c = unit(sum);
  }
  return c;
}
/** The free web at 27:00, for the choice of its centre. `whole`: on the charts as fine as ever (for the claim that it doesn't hang on that). */
export function freeAt27(r: RoundRipples, whole = false): RoundPoints {
  const run = (): RoundPoints => roundCloth(r, pushesOf(r, false), 27, { mass: 0, near: false, read: whole ? {} : { some: 1, thin: 14 } });
  return whole ? run() : coarsely(run);
}
const dice = (seed: number): (() => number) => {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
/** `spread`: as the page's own cycles are made with (rails.ts). `finest`: the last place's chart too. */
export function makeLife(asked: { u: number; n: number; spread?: number }, finest = true): LifeOnce {
  const its = beginLife(asked);
  restOfLife(its, finest);
  return its;
}
/** What is seen till 40:00 is made of this: the centre's chart and the one about the far point, for the map lies across their seam. */
export function beginLife({ u, n, spread }: { u: number; n: number; spread?: number }): LifeOnce {
  const cycle = makeCycle(u, n, { detail: 'low', ...(spread === undefined ? {} : { spread }) });
  const r = makeRound({ u, n, amp: makeFields(cycle).amp }, CELL_AT * ROUND.radius);
  const centre = heaviest(freeAt27(r));
  const block = makeRipples(cycle, { alone: true });
  const dim = [256, 128, 128] as const;
  blockSide(sideOf(cycle));
  r.rot = turnedTo(centre);
  const { unlike } = layIn(r, { a: calmBlock(block.at[1], dim), dim, level: 0 }, centre, dice(n * 7 + u));
  return { r, pushes: [pushAt(r, 0), pushAt(r, 1)], centre, unlike };
}
const DONE = new WeakSet<LifeOnce>();
/** The last place's chart, for the last cloth; and the ripples are let go of. */
export function restOfLife(its: LifeOnce, finest = true): void {
  if (DONE.has(its)) return;
  DONE.add(its);
  if (finest) its.pushes.push(pushAt(its.r, 2));
  letGo(its.r);
}
