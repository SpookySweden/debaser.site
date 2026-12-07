/**
 * PORTABLE: LOD (CYCLICAL OMEGA, SPEC-starfield-3, D9 (a)): which detail rung a zoom depth shows, without flapping, and which
 * rung to prefetch because the zoom is heading toward it.
 *
 * `bands` are the z edges between rungs, ascending: rung 0 is below bands[0], rung k is from bands[k-1] up to bands[k], the
 * last rung (bands.length) is from the last edge up. z is depth in any unit the caller likes (a log depth works), vz is z per
 * second.
 *
 * The rules:
 *   - HYSTERESIS: an edge `e` is crossed upward only at z >= e + |e| * hysteresis and downward only at z < e - |e| * hysteresis.
 *     z jittering around an edge inside that margin never changes the rung. (An edge at exactly 0 has no margin.)
 *   - ONE RUNG AT A TIME: each call moves the rung by at most one, so a big jump in z reports every rung in turn over
 *     successive calls and a loader can start each. `{ teleport: true }` settles straight on the right rung instead (a
 *     cut, a reload); `placeLod(l, z)` does the same for the very first call (a fresh Lod starts at rung 0 and walks).
 *   - PREFETCH: `prefetch` is the rung the zoom reaches next (the one beyond the edge it is heading for) when z, kept at the
 *     current vz, would pass that edge's hysteresis line within `prefetchS` seconds; null when still, moving away, at the
 *     end of the rungs, or vz is not a number.
 *   - A z that is not finite changes nothing and prefetches nothing.
 *   - Bad input to `newLod` (no bands, a band that is not finite, bands not strictly ascending, a hysteresis not in 0..<1,
 *     a prefetchS that is not 0 or more) throws a RangeError: a quiet fallback would hide a wrong table.
 *
 * No DOM, no engine imports, no clock, no randomness. `Lod` is plain data (numbers, arrays of numbers, one small result
 * object), so it survives a structured clone (a worker's postMessage); inputs are never mutated.
 *
 * ALLOCATION: `lodAt` returns the Lod's OWN result object (`l.out`), the same object every call: read `rung` and `prefetch`
 * at once, copy them if you keep them. Nothing is allocated per call as long as the caller passes no fresh `opts` object:
 * hold one constant, `const JUMP = { teleport: true }`, or pass nothing.
 *
 * Wiring (CYCLICAL, not done here): `const l = newLod([2, 9, 40], { hysteresis: 0.1, prefetchS: 2 })`; each frame
 * `const r = lodAt(l, z, vz); if (r.rung !== shown) { shown = r.rung; load(shown); } if (r.prefetch !== null) warm(r.prefetch);`;
 * `placeLod(l, z)` when the sky starts at a depth; `resetLod(l)` to go back to rung 0.
 */

export const DEFAULT_HYSTERESIS = 0.1;
export const DEFAULT_PREFETCH_S = 2;

export type LodOut = { rung: number; prefetch: number | null };

export type Lod = {
  /** The edges, ascending (a copy of the caller's). */
  bands: number[];
  /** bands[i] raised by its margin: the z at which rung i is left for rung i + 1. */
  up: number[];
  /** bands[i] lowered by its margin: the z below which rung i + 1 is left for rung i. */
  down: number[];
  prefetchS: number;
  rung: number;
  /** The result `lodAt` hands back, reused. */
  out: LodOut;
};

export type LodOpts = { hysteresis: number; prefetchS: number };

export function newLod(bands: number[], opts?: Partial<LodOpts>): Lod {
  if (!Array.isArray(bands) || bands.length === 0) throw new RangeError('lod: bands must be a non-empty array');
  const hysteresis = opts?.hysteresis ?? DEFAULT_HYSTERESIS;
  const prefetchS = opts?.prefetchS ?? DEFAULT_PREFETCH_S;
  if (!(hysteresis >= 0 && hysteresis < 1)) throw new RangeError('lod: hysteresis must be at least 0 and under 1');
  if (!(prefetchS >= 0 && prefetchS < Infinity)) throw new RangeError('lod: prefetchS must be a finite number of 0 or more');
  const n = bands.length;
  const b = new Array<number>(n);
  const up = new Array<number>(n);
  const down = new Array<number>(n);
  for (let i = 0; i < n; i += 1) {
    const e = bands[i];
    if (typeof e !== 'number' || !Number.isFinite(e)) throw new RangeError(`lod: band ${i} is not a finite number`);
    if (i > 0 && !(e > b[i - 1])) throw new RangeError(`lod: band ${i} is not above band ${i - 1} (bands must be strictly ascending)`);
    const m = Math.abs(e) * hysteresis;
    b[i] = e;
    up[i] = e + m;
    down[i] = e - m;
  }
  return { bands: b, up, down, prefetchS, rung: 0, out: { rung: 0, prefetch: null } };
}

export function rungOfLod(l: Lod): number {
  return l.rung;
}

/** Back to rung 0 (the caller's sky started again). */
export function resetLod(l: Lod): void {
  l.rung = 0;
  l.out.rung = 0;
  l.out.prefetch = null;
}

/** Moves one rung toward where z says, or none. True if it moved. */
function step(l: Lod, z: number): boolean {
  const r = l.rung;
  if (r < l.bands.length && z >= l.up[r]) {
    l.rung = r + 1;
    return true;
  }
  if (r > 0 && z < l.down[r - 1]) {
    l.rung = r - 1;
    return true;
  }
  return false;
}

/** Settles straight on the rung z belongs to (with the hysteresis counted from the current rung), no rung reported in turn. */
export function placeLod(l: Lod, z: number): number {
  if (Number.isFinite(z)) {
    // Each step moves toward z and the up and down lines cannot both hold, so this ends within bands.length steps.
    for (let i = 0; i <= l.bands.length && step(l, z); i += 1);
  }
  l.out.rung = l.rung;
  l.out.prefetch = null;
  return l.rung;
}

/**
 * One frame: z (depth) and vz (z per second). Moves the rung by at most one (all the way if `opts.teleport`), and names the
 * rung to prefetch. Returns the Lod's own reused result, see the header.
 */
export function lodAt(l: Lod, z: number, vz: number, opts?: { teleport?: boolean }): LodOut {
  const out = l.out;
  out.prefetch = null;
  if (!Number.isFinite(z)) {
    out.rung = l.rung;
    return out;
  }
  if (opts !== undefined && opts.teleport === true) {
    for (let i = 0; i <= l.bands.length && step(l, z); i += 1);
  } else {
    step(l, z);
  }
  const r = l.rung;
  out.rung = r;
  if (vz > 0 && vz < Infinity) {
    if (r < l.bands.length && z + vz * l.prefetchS >= l.up[r]) out.prefetch = r + 1;
  } else if (vz < 0 && vz > -Infinity) {
    if (r > 0 && z + vz * l.prefetchS < l.down[r - 1]) out.prefetch = r - 1;
  }
  return out;
}
