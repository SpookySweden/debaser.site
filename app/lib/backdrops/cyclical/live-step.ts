import { G, GONE, HOLE, PLANET, SUN, freeCap, massOf, type Sandbox, type Stepper } from '../starfieldplus/powers';
import type { StarSystem } from '../starfieldplus/universe';
import { allPairs, clearWorld, newWorld, type World } from './nbody';

/**
 * PORTABLE: LIVESTEP. CYCLICAL OMEGA's true mutual gravity for the sandbox (SPEC-starfield-3.md, push 4): a powers.ts
 * `Stepper` where every free body pulls every other (planets too), instead of STARFIELDPLUS's `ownStep` where only suns,
 * holes and the well pull.
 *
 * - Kick-drift-kick leapfrog on a persistent nbody.ts `World` (all pairs, softened), so orbits stay closed and a step of h
 *   followed by -h returns where it began. Each call is one substep of `h`; the pull at its start is worked out afresh
 *   (collisions, adds and the hand may have changed anything since the last call), so a call costs two all-pairs passes.
 * - A HOLE pulls with its mass times `strength` (as ownStep); the gravity well is a fixed puller (45 x strength), never moved.
 * - The systems part is ownStep's: suns pull free bodies within 90; free suns (within 70), holes and the well pull systems;
 *   the moving systems drift. Systems are moved first, then the free bodies step through the field as it stands.
 * - A grabbed body is never moved (it still pulls the others); a grabbed system is not moved either.
 * - Free bodies' light (lx/ly/lz) points toward the hardest pull of a light (a system's sun, a free sun), as ownStep sets it.
 * - Moves positions and speeds only; never adds or removes a body, never changes the free list. No Math.random, no clock,
 *   no allocation per call once warmed up (the world and its scratch are grown to `freeCap(sb)` and kept).
 */

/** Suns pull free bodies only within this (the universe's units), as ownStep. */
const REACH = 90;
/** Free suns pull systems only within this (ownStep's 70). */
const SYS_REACH = 70;

export type LiveStepOptions = { soft?: number };

export function makeLiveStepper(opts: LiveStepOptions = {}): Stepper {
  const soft = typeof opts.soft === 'number' && opts.soft >= 0 ? opts.soft : 0.05;
  let world: World = newWorld({ soft, cap: 64 });
  let slot = new Int32Array(64); // world index -> index in sb.free
  let pulls = new Float64Array(4 * 8); // moving pullers for systems: x, y, z, m
  const wellAt = { x: 0, y: 0, z: 0 };

  /** The pull of everything but the free bodies on each free body (suns of systems, the well); fills light when asked. */
  const outer = (sb: Sandbox, systems: readonly StarSystem[], count: number, strength: number, light: boolean): void => {
    const w = world;
    const n = w.n;
    const e2 = 0.25;
    const well = sb.well;
    for (let i = 0; i < n; i += 1) {
      const b = sb.free[slot[i]];
      let ax = 0;
      let ay = 0;
      let az = 0;
      let hardest = 0;
      let lx = 0;
      let ly = 0;
      let lz = 0;
      const bx = w.x[i];
      const by = w.y[i];
      const bz = w.z[i];
      for (let k = 0; k < count; k += 1) {
        if (sb.how[k] === GONE) continue;
        const system = systems[k];
        const dx = system.x + sb.off[k * 3] - bx;
        const dy = system.y + sb.off[k * 3 + 1] - by;
        const dz = system.z + sb.off[k * 3 + 2] - bz;
        if (dx > REACH || dx < -REACH || dz > REACH || dz < -REACH) continue;
        const r2 = dx * dx + dy * dy + dz * dz + e2;
        if (r2 > REACH * REACH) continue;
        const d = Math.sqrt(r2);
        const a = (G * massOf(sb, system, k)) / (r2 * d);
        ax += dx * a;
        ay += dy * a;
        az += dz * a;
        if (a * d > hardest) {
          hardest = a * d;
          lx = dx / d;
          ly = dy / d;
          lz = dz / d;
        }
      }
      if (well !== null) {
        const dx = well.x - bx;
        const dy = well.y - by;
        const dz = well.z - bz;
        const r2 = dx * dx + dy * dy + dz * dz + e2;
        if (r2 >= 0.3) {
          const a = (G * 45 * strength) / (r2 * Math.sqrt(r2));
          ax += dx * a;
          ay += dy * a;
          az += dz * a;
        }
      }
      if (light) {
        // A free sun is a light too: the hardest pull of any light.
        for (let j = 0; j < n; j += 1) {
          if (j === i || w.kind[j] !== SUN) continue;
          const dx = w.x[j] - bx;
          const dy = w.y[j] - by;
          const dz = w.z[j] - bz;
          const r2 = dx * dx + dy * dy + dz * dz + e2;
          const d = Math.sqrt(r2);
          const a = (G * w.m[j]) / (r2 * d);
          if (a * d > hardest) {
            hardest = a * d;
            lx = dx / d;
            ly = dy / d;
            lz = dz / d;
          }
        }
        if (hardest > 0) {
          b.lx = lx;
          b.ly = ly;
          b.lz = lz;
        }
      }
      w.ax[i] += ax;
      w.ay[i] += ay;
      w.az[i] += az;
    }
  };

  const accelerate = (sb: Sandbox, systems: readonly StarSystem[], count: number, strength: number, light: boolean): void => {
    allPairs(world);
    outer(sb, systems, count, strength, light);
  };

  return (sb, systems, count, h, strength) => {
    const cap = freeCap(sb);
    // Warm-up: the world and the scratch grow to what the state may hold, and are kept.
    const need = Math.max(cap, sb.free.length);
    if (world.cap < need) {
      world = newWorld({ soft, cap: need });
      slot = new Int32Array(world.cap);
    }

    // ---- the systems (ownStep's part) ----
    const free = sb.free;
    let np = 0;
    const grabbedSystem = sb.grab !== null && sb.grab.what === 'system' ? sb.grab.index : -1;
    const need4 = (free.length + 1) * 4;
    if (pulls.length < need4) pulls = new Float64Array(need4 * 2);
    for (let i = 0; i < free.length; i += 1) {
      const b = free[i];
      if (!b.alive || b.kind === PLANET) continue; // planets do not pull systems
      pulls[np * 4] = b.x;
      pulls[np * 4 + 1] = b.y;
      pulls[np * 4 + 2] = b.z;
      pulls[np * 4 + 3] = b.m * (b.kind === HOLE ? strength : 1);
      np += 1;
    }
    if (sb.well !== null) {
      wellAt.x = sb.well.x;
      wellAt.y = sb.well.y;
      wellAt.z = sb.well.z;
      pulls[np * 4] = wellAt.x;
      pulls[np * 4 + 1] = wellAt.y;
      pulls[np * 4 + 2] = wellAt.z;
      pulls[np * 4 + 3] = 45 * strength;
      np += 1;
    }
    if (np > 0) {
      for (let k = 0; k < count; k += 1) {
        if (sb.how[k] === GONE || k === grabbedSystem) continue;
        const system = systems[k];
        const cx = system.x + sb.off[k * 3];
        const cy = system.y + sb.off[k * 3 + 1];
        const cz = system.z + sb.off[k * 3 + 2];
        let moved = false;
        for (let p = 0; p < np; p += 1) {
          const pm = pulls[p * 4 + 3];
          const dx = pulls[p * 4] - cx;
          const dy = pulls[p * 4 + 1] - cy;
          const dz = pulls[p * 4 + 2] - cz;
          const r2 = dx * dx + dy * dy + dz * dz + 1;
          if (pm < 10 && r2 > SYS_REACH * SYS_REACH) continue;
          const a = (G * pm) / (r2 * Math.sqrt(r2));
          sb.vel[k * 3] += dx * a * h;
          sb.vel[k * 3 + 1] += dy * a * h;
          sb.vel[k * 3 + 2] += dz * a * h;
          moved = true;
        }
        if (moved && !sb.moving.includes(k)) sb.moving.push(k);
      }
    }
    for (const k of sb.moving) {
      if (k === grabbedSystem) continue;
      sb.off[k * 3] += sb.vel[k * 3] * h;
      sb.off[k * 3 + 1] += sb.vel[k * 3 + 1] * h;
      sb.off[k * 3 + 2] += sb.vel[k * 3 + 2] * h;
    }

    // ---- the free bodies: every alive one into the world, leapfrog, back out ----
    clearWorld(world);
    const w = world;
    let held = -1;
    let n = 0;
    for (let i = 0; i < free.length; i += 1) {
      const b = free[i];
      if (!b.alive) continue;
      if (sb.grab !== null && sb.grab.body === b) held = n;
      slot[n] = i;
      w.kind[n] = b.kind;
      w.x[n] = b.x;
      w.y[n] = b.y;
      w.z[n] = b.z;
      w.vx[n] = b.vx;
      w.vy[n] = b.vy;
      w.vz[n] = b.vz;
      w.m[n] = b.m * (b.kind === HOLE ? strength : 1);
      n += 1;
    }
    w.n = n;
    if (n === 0) return;
    const half = h * 0.5;
    accelerate(sb, systems, count, strength, false);
    for (let i = 0; i < n; i += 1) {
      if (i === held) continue;
      w.vx[i] += w.ax[i] * half;
      w.vy[i] += w.ay[i] * half;
      w.vz[i] += w.az[i] * half;
      w.x[i] += w.vx[i] * h;
      w.y[i] += w.vy[i] * h;
      w.z[i] += w.vz[i] * h;
    }
    accelerate(sb, systems, count, strength, true);
    for (let i = 0; i < n; i += 1) {
      const b = free[slot[i]];
      if (i === held) continue;
      b.vx = w.vx[i] + w.ax[i] * half;
      b.vy = w.vy[i] + w.ay[i] * half;
      b.vz = w.vz[i] + w.az[i] * half;
      b.x = w.x[i];
      b.y = w.y[i];
      b.z = w.z[i];
    }
  };
}
