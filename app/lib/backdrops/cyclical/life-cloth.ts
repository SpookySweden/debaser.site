import { fft3 } from './block-fields';
import { growthAt } from './cycle';
import { layBlock } from './life-block';
import { room, ROUND, turnedTo, type RoundRipples } from './life-ripples';
import { GENTLE } from './rails';
import { CENTRE, GROW, KEEP, strengthAt } from './web-cloth';
import { gathered } from './web-gather';
import { FINE } from './web-hull';
import { FOLD_MOST, MUCH, PIECE, PLACES, RANKS, READINGS, type Grains, type Reading } from './web-points';
import { pointsOf } from './web-points-fast';
import { ease, LATTICES, type Lattice } from './web-ripples';

/**
 * THE LIFE OF THE SHAPE, its cloth: the round whole gathered on TWO CHARTS that keep angles, one about the centre and one about the point farthest from it, each a little over half of it. The web's own gathering and its own
 * reading do the work (`web-gather.ts`, `web-points-fast.ts`): a chart is a box to them.
 *
 * WHY THREADS MEET AT THE SEAM. On a chart the push is a slope divided by the scale squared, and that is no slope of anything: taken as one (as the bench did) each chart is wrong the other way, most where they meet. So the
 * nearest thing that IS a slope is gathered, and what is left over, which is broad and smooth, is put back after (`mend`). And a piece's way is kept as a way ON THE SKIN, which means the same to both charts.
 */
export const CHART = { n: 256, /** From its middle to a side: 1 is halfway round the whole. */ wide: 1.35, /** From here on out the push dies away, to the side. */ calm: 1.12, /** How wide the seam is: a tenth of the way. */ band: 0.1, mend: 64, /** THE LAST PLACE has a third chart, finer: from the middle to its side; and where the other one takes over (tangent of half the angle: 0.25 is 28 degrees). In the drawing round the centre it is spread over the whole outer skin. */ last: 0.42, seam: 0.25 };
/** The charts: about the centre, about the point farthest from it, and the finer one there. */
const CHARTS = [{ pole: 1, wide: CHART.wide }, { pole: -1, wide: CHART.wide }, { pole: -1, wide: CHART.last }] as const;
/** THE WEB GROWS BY THE HOUR: without the head start the map has at its opening. */
export const lifeMoves = (minute: number): number => GROW * GENTLE.share * growthAt(minute / 60);

/** A chart as the gathering and the reading know a box. */
const boxOf = (n: number): Lattice => ({ name: 'A', dim: [n, n, n], cell: 2 / n, from: [-1, -1, -1], round: true, reach: Math.round((110 * n) / 256), edge: 0 });
let BOX = boxOf(CHART.n);
/** All that `run` does is done on charts half as fine: enough for what hangs on the long waves alone (which knot is the centre). */
export function coarsely<T>(run: () => T): T {
  const { n } = CHART;
  CHART.n = n / 2;
  BOX = boxOf(CHART.n);
  try {
    return run();
  } finally {
    CHART.n = n;
    BOX = boxOf(n);
  }
}
export function onChart<T>(run: () => T): T {
  const all = LATTICES as unknown as Lattice[];
  const [box] = all;
  all[0] = BOX;
  try {
    return run();
  } finally {
    all[0] = box;
  }
}
/** The potential on a chart, as the skin has it (map widths²): laid where the kernel's memory is free, and left there. Hands where, and where room is after it. */
export function readChart(r: RoundRipples, pole: number, wide: number): { at: number; spare: number } {
  const { kernel, free } = r;
  const n = CHART.n ** 3;
  const rot = free;
  const out = free + 64;
  room(kernel, out + n * 4);
  new Float32Array(kernel.memory.buffer, rot, 16).set(r.rot);
  new Float32Array(kernel.memory.buffer, out, n).fill(0);
  for (const f of [r.wide, r.fine, ...(r.bent === null ? [] : [r.bent])]) kernel.chart(out, f.at, CHART.n, wide, pole, rot, f.per, wide * wide, f.m);
  const spare = out + n * 4;
  if (r.block !== null) layBlock(kernel, out, spare, r.block, CHART.n, wide, pole);
  return { at: out, spare };
}
/** What is gathered on a chart: the potential as a slope can have it, over the scale squared (chart widths²), and what is to be put back. Both for a growth of 1. */
export type ChartPush = { T: Float32Array; mend: Float32Array };
export function pushOf(r: RoundRipples, pole: number, wide: number): ChartPush {
  const { at: lies, spare } = readChart(r, pole, wide);
  const { kernel, amp } = r;
  const { n, mend: m } = CHART;
  const calm = (CHART.calm / CHART.wide) * wide;
  const CELL = (2 * wide) / n;
  const many = n / m;
  const by = amp / (ROUND.radius * ROUND.radius);
  const phi = new Float32Array(kernel.memory.buffer, lies, n ** 3);
  const at = (i: number): number => (i - n / 2) * CELL;
  // Its level means nothing: the one that leaves least over.
  let [sum, all] = [0, 0];
  const low = new Float64Array(m * m * m);
  for (let z = 0; z < n; z += many) for (let y = 0; y < n; y += many) for (let x = 0; x < n; x += many) {
    if (at(x) ** 2 + at(y) ** 2 + at(z) ** 2 >= 0.6 * wide * wide) continue;
    sum += phi[(z * n + y) * n + x];
    all += 1;
  }
  const level = sum / all;
  for (let z = 0; z < m; z += 1) for (let y = 0; y < m; y += 1) for (let x = 0; x < m; x += 1) {
    // (About the square's own corner, as it is read.)
    let v = 0;
    for (let q = 0; q < 8; q += 1) v += phi[((((z * many + (q >> 2) * 2 - 1) & (n - 1)) * n + ((y * many + ((q >> 1) & 1) * 2 - 1) & (n - 1))) * n) + ((x * many + (q & 1) * 2 - 1) & (n - 1))];
    low[(z * m + y) * m + x] = v / 8 - level;
  }
  const calmed = (r: number): number => 1 - ease((r - calm) / (wide - calm));
  // The leftover: -(potential) x the slope of 1 / scale², as waves, taken apart into what is a slope and what isn't.
  const W = [0, 1, 2].map(() => ({ re: new Float64Array(m ** 3), im: new Float64Array(m ** 3) }));
  for (let z = 0, i = 0; z < m; z += 1) for (let y = 0; y < m; y += 1) for (let x = 0; x < m; x += 1, i += 1) {
    const p = [x, y, z].map((v) => at(v * many));
    const q = p[0] * p[0] + p[1] * p[1] + p[2] * p[2];
    const k = -low[i] * by * (1 + q) * calmed(Math.sqrt(q));
    for (let a = 0; a < 3; a += 1) W[a].re[i] = k * p[a];
  }
  for (const { re, im } of W) fft3(re, im, m, m, m, false);
  const K = Float64Array.from({ length: m }, (_, i) => (i === m / 2 ? 0 : (Math.PI * (i < m / 2 ? i : i - m)) / wide));
  const X = { re: new Float64Array(m ** 3), im: new Float64Array(m ** 3) };
  for (let z = 0, i = 0; z < m; z += 1) for (let y = 0; y < m; y += 1) for (let x = 0; x < m; x += 1, i += 1) {
    const k = [K[x], K[y], K[z]];
    const k2 = k[0] * k[0] + k[1] * k[1] + k[2] * k[2];
    if (k2 === 0) continue;
    const re = k.reduce((s, v, a) => s + v * W[a].re[i], 0) / k2;
    const im = k.reduce((s, v, a) => s + v * W[a].im[i], 0) / k2;
    // (The slope of X is i k X, which is to be k (k·w) / k².)
    X.re[i] = im;
    X.im[i] = -re;
    for (let a = 0; a < 3; a += 1) {
      W[a].re[i] -= k[a] * re;
      W[a].im[i] -= k[a] * im;
    }
  }
  for (const { re, im } of [...W, X]) fft3(re, im, m, m, m, true);
  const mend = new Float32Array(m ** 3 * 3);
  for (let i = 0; i < m ** 3; i += 1) for (let a = 0; a < 3; a += 1) mend[i * 3 + a] = W[a].re[i];
  room(kernel, spare + m ** 3 * 4);
  new Float32Array(kernel.memory.buffer, spare, m ** 3).set(X.re);
  kernel.push(lies, spare, m, n, wide, calm, level, by);
  const T = new Float32Array(kernel.memory.buffer, lies, n ** 3).slice();
  return { T, mend };
}
/** The ripples are needed no more once the pushes are made: their memory is used again. */
export const letGo = (r: RoundRipples): void => void (r.free = r.wide.at);
/** The charts' pushes: once a cycle. `finest`: the last place's too. */
export const pushesOf = (r: RoundRipples, finest = true): ChartPush[] => (finest ? [0, 1, 2] : [0, 1]).map((k) => pushAt(r, k));
export const pushAt = (r: RoundRipples, k: number): ChartPush => pushOf(r, CHARTS[k].pole, CHARTS[k].wide);

/** The cloth of a minute, read: single points of the skin. `at`: four numbers each, the last towards the centre. `much`: how much matter it stands for (a piece of `PIECE` wide: 1). `fold`: how far its cloth has fallen in, 0 to 255. `rank`: how soon it is among few (`RANKS`). */
export type RoundPoints = { minute: number; count: number; at: Float32Array; much: Float32Array; fold: Uint8Array; rank: Uint8Array; /** How wide its piece of cloth is, in pieces of `PIECE`. */ size: Float32Array; far: number };
export type ReadingLike = Partial<Reading>;
/**
 * TILL `STILL` THE NEAR PART ALONE, and from then on ONE CLOTH TO THE END. Before that nobody sees farther round than the centre's own chart reaches (`SEEN` in life-look.ts), so it alone is made: a third of the work. After it the web hardly
 * gathers any more (its growth goes from 0.394 to 0.400: less than half a square), and what moves then is the dark's pull, which is reckoned at every picture (life-dark.ts): so that one is made whole, once, ahead of time.
 */
export const STILL = 40;
export function roundCloth(r: RoundRipples, pushes: readonly ChartPush[], minute: number, { read = {}, moves = lifeMoves(Math.min(minute, STILL)), mass = strengthAt(minute), band = CHART.band, mended = true, near = minute < STILL, last = minute >= STILL }: { read?: ReadingLike; moves?: number; mass?: number; band?: number; /** The claims' planted fault: what is no slope is left out. */ mended?: boolean; /** The centre's chart alone: all there is to see of the whole from outside till then. (The map lies across the seam, so whoever may roll in to it needs the other too.) */ near?: boolean; /** The last place's own chart. */ last?: boolean } = {}): RoundPoints {
  const { n, mend: m } = CHART;
  const n3 = n ** 3;
  const { kernel, free } = r;
  // The kernel's memory: room for three charts' ways, no more, each used again as soon as nobody asks for what it held; what is put back; and what is whose.
  const [WAYS, MEND] = [n3 * 6, m ** 3 * 12];
  const slot = [0, 1, 2].map((k) => free + k * WAYS);
  const mends = free + 3 * WAYS;
  const lits = [0, 1].map((k) => mends + 3 * MEND + k * n3);
  const spare = lits[1] + n3;
  room(kernel, near ? free + 2 * WAYS : spare + 16);
  const gather = (k: number, into: number): void => {
    const { pole, wide } = CHARTS[k];
    const cell = (2 * wide) / n;
    // (`add`: over the list the gathering lies in, so it goes to this kernel and back. The last place is too far to feel it.)
    const add = mass === 0 || k === 2 ? null : (list: Float32Array): void => {
      room(kernel, into + n3 * 4 + 16);
      new Float32Array(kernel.memory.buffer, into, n3).set(list);
      new Float32Array(kernel.memory.buffer, into + n3 * 4, 4).set(r.mass);
      kernel.mass(into, n, wide, pole, into + n3 * 4, ROUND.radius, CENTRE.mass * mass, 1 / CENTRE.wide, CENTRE.soft * CENTRE.soft);
      list.set(new Float32Array(kernel.memory.buffer, into, n3));
    };
    const g = onChart(() => gathered(pushes[k].T, moves / (cell * cell), BOX, KEEP.far, add, true));
    new Int16Array(kernel.memory.buffer, into, n3 * 3).set(g.off);
    room(kernel, mends + 3 * MEND + 2 * n3 + 16);
    new Float32Array(kernel.memory.buffer, mends + k * MEND, m ** 3 * 3).set(mended ? pushes[k].mend.map((v) => v * moves) : new Float32Array(m ** 3 * 3));
  };
  const parts: { grains: Grains; pole: number; wide: number }[] = [];
  let far = 0;
  const bake = (k: number, own: number, o: number, other: number, to: number, lit: number, seam: number): void => {
    far = Math.max(far, kernel.bake(own, other, mends + k * MEND, mends + o * MEND, m, n, CHARTS[k].wide, CHARTS[k].pole, FINE, seam, to, lit));
  };
  const points = (k: number, at: number, lit: number): void => {
    const cloth = { minute, at: [{ off: new Int16Array(kernel.memory.buffer, at, n3 * 3), hot: new Uint16Array(0), far, lit: new Uint8Array(kernel.memory.buffer, lit, n3) }] } as unknown as Parameters<typeof pointsOf>[0];
    parts.push({ pole: CHARTS[k].pole, wide: CHARTS[k].wide, grains: onChart(() => pointsOf(cloth, { ...READINGS[0], ...read, ...(k === 2 ? { some: 1, thin: 25 } : {}) })) });
  };
  const [A, B, C] = slot;
  gather(0, A);
  if (near) {
    bake(0, A, 0, A, B, lits[0], 1e-3);
    points(0, B, lits[0]);
  } else {
    gather(1, B);
    bake(0, A, 1, B, C, lits[0], band);
    points(0, C, lits[0]);
    bake(1, B, 0, A, C, lits[0], band);
    if (last && pushes.length > 2) {
      gather(2, A);
      // (The finer one lies within half the whole: what it is told of the other side it never asks.)
      bake(2, A, 0, A, B, lits[1], band);
      kernel.nest(C, lits[0], CHARTS[1].wide, B, lits[1], CHARTS[2].wide, n, FINE, CHART.seam, 2 * band);
      points(2, B, lits[1]);
    }
    points(1, C, lits[0]);
  }
  const count = parts.reduce((s, p) => s + p.grains.count, 0);
  const out: RoundPoints = { minute, count, at: new Float32Array(count * 4), much: new Float32Array(count), fold: new Uint8Array(count), rank: new Uint8Array(count), size: new Float32Array(count), far };
  let j = 0;
  for (const { grains: g, pole, wide } of parts) for (let b = 0; b < g.held.length; b += 1) for (let k = 0; k < RANKS; k += 1) for (let i = g.first[b * RANKS + k]; i < g.first[b * RANKS + k + 1]; i += 1, j += 1) {
    const v = g.at[i];
    const p = [v & 1023, (v >>> 10) & 1023, v >>> 20].map((q, a) => (g.box[b * 3 + a] + ((q + 0.5) / PLACES) * g.brick) * wide);
    const q = p[0] * p[0] + p[1] * p[1] + p[2] * p[2];
    const s = 2 / (1 + q);
    out.at[j * 4] = p[0] * s;
    out.at[j * 4 + 1] = p[1] * s;
    out.at[j * 4 + 2] = p[2] * s;
    out.at[j * 4 + 3] = (pole * (1 - q)) / (1 + q);
    // (Its piece of cloth is as large as the chart is there.)
    const size = ROUND.radius * wide * s;
    // (And finer cloth folds in more places: as much matter must be as much light however finely it is read. Counted, `Temp/LIFE-SHAPE/seam.cjs`.)
    out.much[j] = 2 ** (MUCH.from + g.much[i] / MUCH.steps) * size ** 3.6;
    out.size[j] = size;
    out.fold[j] = g.fold[i];
    out.rank[j] = k;
  }
  return out;
}
export { FOLD_MOST, PIECE, turnedTo };
