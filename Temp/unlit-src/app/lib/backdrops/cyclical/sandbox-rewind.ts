/**
 * PORTABLE: REWIND (CYCLICAL OMEGA, SPEC-starfield-3, push 4): step the sandbox back a few seconds.
 *
 * A ring of snapshots of the sandbox: once `every` seconds have passed since the last one stored, `rewindTick` keeps a deep copy
 * of the free bodies, the pushed systems (off, vel, how, grown, moving), the well and `touched`. `rewindBack` puts the sandbox
 * back to the snapshot that many seconds ago, exactly (every number to the bit: a merge or a removed body comes back), and
 * forgets the newer ones. Not kept: sparks, flashes, the grab (a rewind lets go: grab becomes null) and the stepper (which
 * is the caller's way of moving things, not a state).
 *
 * "Seconds back" counts snapshots, not the clock: the newest snapshot is 0 s back, the one before it `every` s back, and so on;
 * `seconds` is rounded to the nearest whole `every` and held to the oldest snapshot there is.
 *
 * Rules:
 *   - The first tick on an empty ring stores at once.
 *   - A clock that goes backwards (a restart, a clock reset) or a rewind just made restarts the spacing: the next tick only
 *     anchors the clock (stores nothing), then `every` seconds after it a snapshot is stored.
 *   - At most `most` snapshots; the oldest goes first.
 *   - `Rewind` is plain data (numbers, arrays, typed arrays): it survives a structured clone.
 *   - No clock and no Math.random: the clock comes in as `clockS`. Inputs are never mutated (`rewindBack` changes `sb`, its
 *     purpose, in place, keeping each array's identity so the engine's references stay good).
 *
 * Wiring (CYCLICAL, not done here): `const rw = newRewind(1, 120)`; each frame `rewindTick(rw, sb, clockS)`; the `[ < ]` key
 * held, once a frame or at each step: `rewindBack(rw, sb, 1)` (then the caller resyncs what it shows from `sb`).
 */
import type { Free, Sandbox } from '../starfieldplus/powers';
import type { Vec } from '../starfieldplus/universe';

/** What one snapshot holds. */
export type Snapshot = {
  free: Free[];
  off: Float32Array;
  vel: Float32Array;
  how: Uint8Array;
  grown: Float32Array;
  moving: number[];
  well: Vec | null;
  touched: boolean;
};

export type Rewind = {
  /** Seconds between snapshots, and how many are kept at most. */
  every: number;
  most: number;
  /** The clock of the last snapshot stored (or anchored to); NaN: the next tick anchors. */
  last: number;
  /** Oldest first. */
  snaps: Snapshot[];
};

export function newRewind(every = 1, most = 120): Rewind {
  return {
    every: Number.isFinite(every) && every > 0 ? every : 1,
    most: Number.isFinite(most) ? Math.max(1, Math.floor(most)) : 120,
    last: Number.NaN,
    snaps: [],
  };
}

function takeSnapshot(sb: Sandbox): Snapshot {
  return {
    free: sb.free.map((f) => ({ ...f })),
    off: sb.off.slice(),
    vel: sb.vel.slice(),
    how: sb.how.slice(),
    grown: sb.grown.slice(),
    moving: sb.moving.slice(),
    well: sb.well === null ? null : { x: sb.well.x, y: sb.well.y, z: sb.well.z },
    touched: sb.touched,
  };
}

/** Keeps a copy of `sb` if `every` seconds have passed since the last one; returns whether it stored. */
export function rewindTick(r: Rewind, sb: Sandbox, clockS: number): boolean {
  if (!Number.isFinite(clockS)) return false;
  if (r.snaps.length > 0) {
    if (Number.isNaN(r.last) || clockS < r.last) {
      r.last = clockS;
      return false;
    }
    if (clockS - r.last < r.every) return false;
  }
  if (r.snaps.length >= r.most) r.snaps.splice(0, r.snaps.length - r.most + 1);
  r.snaps.push(takeSnapshot(sb));
  r.last = clockS;
  return true;
}

/** Puts `sb` back `seconds` ago (to the whole snapshot); false, nothing changed, when the ring is empty or `seconds` is not a number. */
export function rewindBack(r: Rewind, sb: Sandbox, seconds: number): boolean {
  const n = r.snaps.length;
  if (n === 0 || Number.isNaN(seconds)) return false;
  const back = Math.min(n - 1, Math.max(0, Math.round(seconds / r.every)));
  const at = n - 1 - back;
  const s = r.snaps[at];
  r.snaps.length = at + 1; // the newer ones go; this one stays, as the state now is
  sb.free.length = 0;
  for (const f of s.free) sb.free.push({ ...f });
  sb.off.set(s.off);
  sb.vel.set(s.vel);
  sb.how.set(s.how);
  sb.grown.set(s.grown);
  sb.moving.length = 0;
  for (const m of s.moving) sb.moving.push(m);
  sb.well = s.well === null ? null : { x: s.well.x, y: s.well.y, z: s.well.z };
  sb.touched = s.touched;
  sb.grab = null;
  r.last = Number.NaN;
  return true;
}
