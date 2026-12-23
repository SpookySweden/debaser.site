/**
 * WATER'S WAY: from every outlet (the sea, and a piece's rim where it is open) uphill, lowest first, so that no hollow keeps it (Barnes's priority flood),
 * then each place to its steepest way down, and all the rain added up on the way. Two forms of one law: a square piece, and the whole ball's net.
 * Where two ways are as good as each other, water goes by a number fixed to the places (`id`), never by which was looked at first.
 */
import { DD, DX, DY, between } from './grid';

/** How far a place's own mind can turn it from the steepest way: no rivers in straight rows. */
const WANDER = 0.35;
/** A drowned hollow's surface rises by this from sample to sample away from its way out. */
const RISE = 1e-6;

/** What a piece's water is worked out in: made once, used again for every round and every piece. */
export type Way = {
  n: number;
  /** The water's own surface; the sample each drains to (-1: out); lowest first; how much rain comes through. */
  filled: Float32Array;
  rec: Int32Array;
  order: Int32Array;
  count: number;
  area: Float64Array;
  /** The same rain, but each place's water shared between the two ways its true fall lies between: on an even slope it stays spread out, and only a hollow gathers it. What cuts. (A square piece only.) */
  spread: Float64Array;
  /** Each place's liking for each of its eight ways, and its own number. */
  like: Float32Array;
  id: Int32Array;
  place: Int32Array;
  done: Uint8Array;
  heap: Int32Array;
  key: Float32Array;
  size: number;
};

export function makeWay(n: number, cells = n * n): Way {
  return {
    n, filled: new Float32Array(cells), rec: new Int32Array(cells), order: new Int32Array(cells), count: 0, area: new Float64Array(cells), spread: new Float64Array(cells), like: new Float32Array(cells * 8),
    id: new Int32Array(cells), place: new Int32Array(cells), done: new Uint8Array(cells), heap: new Int32Array(cells + 1), key: new Float32Array(cells + 1), size: 0,
  };
}

function push(w: Way, i: number, k: number): void {
  const { heap, key, id } = w;
  const own = id[i];
  let c = w.size;
  w.size += 1;
  while (c > 0) {
    const p = (c - 1) >> 1;
    if (key[p] < k || (key[p] === k && id[heap[p]] <= own)) break;
    heap[c] = heap[p];
    key[c] = key[p];
    c = p;
  }
  heap[c] = i;
  key[c] = k;
}

function pop(w: Way): number {
  const { heap, key, id } = w;
  const top = heap[0];
  w.size -= 1;
  const size = w.size;
  const i = heap[size];
  const k = key[size];
  const own = id[i];
  let c = 0;
  for (;;) {
    let m = 2 * c + 1;
    if (m >= size) break;
    if (m + 1 < size && (key[m + 1] < key[m] || (key[m + 1] === key[m] && id[heap[m + 1]] < id[heap[m]]))) m += 1;
    if (key[m] > k || (key[m] === k && id[heap[m]] >= own)) break;
    heap[c] = heap[m];
    key[c] = key[m];
    c = m;
  }
  heap[c] = i;
  key[c] = k;
  return top;
}

/** Each place's number (`id`, filled in before) made into its liking for its ways. */
export function likesOf(w: Way): void {
  const { n, like, id } = w;
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const i = y * n + x;
      for (let d = 0; d < 8; d += 1) {
        const a = x + DX[d];
        const b = y + DY[d];
        like[i * 8 + d] = a < 0 || b < 0 || a >= n || b >= n ? 0 : (1 + WANDER * (between(id[i], id[b * n + a]) - 0.5)) / DD[d];
      }
    }
  }
}

/** The way of all water over a square piece `h`: out where `out` says (its open rim and the sea), `rain` falling and `inflow` let in at each sample. Water that is not the sea, a pond under its height, is run through. */
export function wayOver(w: Way, h: Float32Array, out: Uint8Array, rain: Float32Array, inflow: Float64Array): void {
  const { n, filled, rec, order, area, like, place, done } = w;
  const cells = n * n;
  w.size = 0;
  for (let i = 0; i < cells; i += 1) {
    rec[i] = -1;
    done[i] = 0;
    if (out[i] > 0) {
      done[i] = 1;
      filled[i] = h[i];
      push(w, i, h[i]);
    }
  }
  let at = 0;
  while (w.size > 0) {
    const i = pop(w);
    place[i] = at;
    order[at] = i;
    at += 1;
    const x = i % n;
    const rim = x === 0 || x === n - 1 || i < n || i >= cells - n;
    for (let d = 0; d < 8; d += 1) {
      if (rim) {
        const a = x + DX[d];
        const b = (i - x) / n + DY[d];
        if (a < 0 || b < 0 || a >= n || b >= n) continue;
      }
      const j = i + DX[d] + DY[d] * n;
      if (done[j] === 1) continue;
      done[j] = 1;
      rec[j] = i;
      const over = filled[i] + RISE;
      filled[j] = h[j] > filled[i] ? h[j] : over;
      push(w, j, filled[j]);
    }
  }
  w.count = at;
  for (let k = 0; k < at; k += 1) {
    const i = order[k];
    if (rec[i] < 0 || h[i] < filled[i]) continue;
    const x = i % n;
    const rim = x === 0 || x === n - 1 || i < n || i >= cells - n;
    let best = 0;
    for (let d = 0; d < 8; d += 1) {
      if (rim) {
        const a = x + DX[d];
        const b = (i - x) / n + DY[d];
        if (a < 0 || b < 0 || a >= n || b >= n) continue;
      }
      const j = i + DX[d] + DY[d] * n;
      if (place[j] >= k) continue;
      const s = (filled[i] - filled[j]) * like[i * 8 + d];
      if (s > best) {
        best = s;
        rec[i] = j;
      }
    }
  }
  for (let i = 0; i < cells; i += 1) area[i] = rain[i] + inflow[i];
  for (let k = at - 1; k >= 0; k -= 1) {
    const i = order[k];
    if (rec[i] >= 0) area[rec[i]] += area[i];
  }
}

/** After `wayOver`: `spread`. The way of the fall over a sample's four neighbours lies between a straight way and a slanting one; each has its share by how near it lies. */
export function share(w: Way, rain: Float32Array, inflow: Float64Array): void {
  const { n, filled, rec, order, count, spread, place } = w;
  const cells = n * n;
  for (let i = 0; i < cells; i += 1) spread[i] = rain[i] + inflow[i];
  for (let k = count - 1; k >= 0; k -= 1) {
    const i = order[k];
    if (rec[i] < 0) continue;
    const x = i % n;
    if (x === 0 || x === n - 1 || i < n || i >= cells - n) {
      spread[rec[i]] += spread[i];
      continue;
    }
    const gx = filled[i - 1] - filled[i + 1];
    const gy = filled[i - n] - filled[i + n];
    const ax = gx < 0 ? -gx : gx;
    const ay = gy < 0 ? -gy : gy;
    const sx = gx < 0 ? -1 : 1;
    const sy = gy < 0 ? -n : n;
    const straight = i + (ax > ay ? sx : sy);
    const slant = i + sx + sy;
    const can = place[straight] < k;
    const may = place[slant] < k;
    // (No fall to speak of, or uphill either way: where the water goes by its way.)
    if ((!can && !may) || ax + ay < 1e-9) {
      spread[rec[i]] += spread[i];
      continue;
    }
    const t = !can ? 1 : !may ? 0 : ax > ay ? ay / ax : ax / ay;
    spread[straight] += spread[i] * (1 - t);
    spread[slant] += spread[i] * t;
  }
}

/** The same over the whole ball's net: `next` each cell's eight neighbours (-1: none), `far` how far each is, in cells. */
export function wayRound(w: Way, h: Float32Array, next: Int32Array, far: Float32Array, rain: Float32Array): void {
  const { filled, rec, order, area, like, place, done } = w;
  const cells = h.length;
  w.size = 0;
  for (let i = 0; i < cells; i += 1) {
    rec[i] = -1;
    done[i] = 0;
    if (h[i] <= 0) {
      done[i] = 1;
      filled[i] = h[i];
      push(w, i, h[i]);
    }
  }
  let at = 0;
  while (w.size > 0) {
    const i = pop(w);
    place[i] = at;
    order[at] = i;
    at += 1;
    for (let d = 0; d < 8; d += 1) {
      const j = next[i * 8 + d];
      if (j < 0 || done[j] === 1) continue;
      done[j] = 1;
      rec[j] = i;
      const over = filled[i] + RISE;
      filled[j] = h[j] > filled[i] ? h[j] : over;
      push(w, j, filled[j]);
    }
  }
  w.count = at;
  for (let k = 0; k < at; k += 1) {
    const i = order[k];
    if (rec[i] < 0 || h[i] < filled[i]) continue;
    let best = 0;
    for (let d = 0; d < 8; d += 1) {
      const j = next[i * 8 + d];
      if (j < 0 || place[j] >= k) continue;
      const s = ((filled[i] - filled[j]) / far[i * 8 + d]) * like[i * 8 + d];
      if (s > best) {
        best = s;
        rec[i] = j;
      }
    }
  }
  for (let i = 0; i < cells; i += 1) area[i] = rain[i];
  for (let k = at - 1; k >= 0; k -= 1) {
    const i = order[k];
    if (rec[i] >= 0) area[rec[i]] += area[i];
  }
}

/** The ball's own liking: as `likesOf`, without the length of the way (`far` has it). */
export function likesRound(w: Way, next: Int32Array): void {
  for (let i = 0; i < w.id.length; i += 1) for (let d = 0; d < 8; d += 1) w.like[i * 8 + d] = next[i * 8 + d] < 0 ? 0 : 1 + WANDER * (between(w.id[i], w.id[next[i * 8 + d]]) - 0.5);
}

/** Every bed falls by this much a sample at the least. */
const FALL = 2e-6;
/** No bed runs uphill: where a hollow's way out stands over its floor, the way out is cut down to it, highest first. (Soil that crept into a bed between two rounds is swept out of it.) A pond's way out is cut to no higher than the beds that run into it. */
export function downhill(w: Way, h: Float32Array): void {
  const { rec, order, count, key } = w;
  // (`key`, done with by now: how high the water stands that has come so far.)
  for (let i = 0; i < h.length; i += 1) key[i] = h[i] > 0 ? h[i] : 9;
  for (let k = count - 1; k >= 0; k -= 1) {
    const i = order[k];
    const j = rec[i];
    if (j < 0 || key[i] <= FALL || key[j] <= key[i] - FALL) continue;
    key[j] = key[i] - FALL;
    if (h[j] > 0) h[j] = key[j];
  }
}
