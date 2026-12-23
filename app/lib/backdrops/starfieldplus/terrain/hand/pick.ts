/** THE HAND: which place of the ground lies under the pointer, hills and all: the ray the picture itself sends there (globe.ts: its camera stands over the ground under it, the ground's height drawn `lift` tall). */
import type { CameraBasis } from '../camera';
import { RAYCAST_FROM, RAYCAST_FULL, RELIEF_NEAR } from '../globe';
import { heightAt } from '../heights';
import { RELIEF } from '../planet';
import type { WorldTiles } from '../tiles';

/** How tall a height of 1 stands on the screen (radii), with the camera `high` radii over the ground. */
export function liftAt(high: number): number {
  const t = (RAYCAST_FROM - high) / (RAYCAST_FROM - RAYCAST_FULL);
  return (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)) * RELIEF * RELIEF_NEAR;
}

/** The camera where the picture has it, into `out`: lifted over the ground under it. */
export function eyeAt(wt: WorldTiles, b: CameraBasis, frame: number, clock: number, out: Float64Array): number {
  const far = Math.hypot(b.px, b.py, b.pz);
  const lift = liftAt(far - 1);
  const under = lift > 0 ? heightAt(wt, b.px / far, b.py / far, b.pz / far, Math.max(far - 1, 1e-6), frame, clock, false) * lift : 0;
  const k = (far + under) / far;
  out[0] = b.px * k;
  out[1] = b.py * k;
  out[2] = b.pz * k;
  return lift;
}

const EYE = new Float64Array(3);
/** The ground under screen point (u, v) (half-heights from the middle), a unit vector in the planet's frame, into `out`. False: the sky. */
export function pickGround(wt: WorldTiles, b: CameraBasis, fovHalf: number, u: number, v: number, frame: number, clock: number, out: Float64Array): boolean {
  const lift = eyeAt(wt, b, frame, clock, EYE);
  const k = Math.tan(fovHalf);
  let dx = b.fx + (u * b.rx + v * b.dx) * k;
  let dy = b.fy + (u * b.ry + v * b.dy) * k;
  let dz = b.fz + (u * b.rz + v * b.dz) * k;
  const l = Math.hypot(dx, dy, dz);
  dx /= l;
  dy /= l;
  dz /= l;
  const along = EYE[0] * dx + EYE[1] * dy + EYE[2] * dz;
  const square = EYE[0] * EYE[0] + EYE[1] * EYE[1] + EYE[2] * EYE[2];
  /** How far along the ray it goes into a ball of radius r (NaN: it does not). */
  const into = (r: number): number => -along - Math.sqrt(along * along - square + r * r);
  // From where the ray could first meet ground (three heights up: a hand may raise it) to where it meets the sea's face, or passes nearest.
  const top = into(1 + 3 * lift);
  if (Number.isNaN(top) && lift > 0 && square > (1 + 3 * lift) ** 2) return false;
  const from = Math.max(0, Number.isNaN(top) ? 0 : top);
  const sea = into(1);
  const to = Number.isNaN(sea) ? Math.max(from, -along) : sea;
  if (to < 0 || (lift === 0 && Number.isNaN(sea))) return false;
  const over = (s: number): number => {
    const x = EYE[0] + dx * s;
    const y = EYE[1] + dy * s;
    const z = EYE[2] + dz * s;
    const r = Math.hypot(x, y, z);
    out[0] = x / r;
    out[1] = y / r;
    out[2] = z / r;
    return r - 1 - (lift === 0 ? 0 : heightAt(wt, out[0], out[1], out[2], Math.max(1e-6, s * k * 0.01), frame, clock, false) * lift);
  };
  if (lift === 0) {
    over(to);
    return true;
  }
  const steps = 96;
  let a = from;
  for (let n = 1; n <= steps; n += 1) {
    // (Closer together near the eye.)
    const s = from + (to - from) * (n / steps) ** 1.5;
    if (over(s) <= 1e-9 || (n === steps && !Number.isNaN(sea))) {
      let c = s;
      for (let m = 0; m < 14; m += 1) {
        const mid = (a + c) / 2;
        if (over(mid) <= 0) c = mid;
        else a = mid;
      }
      over(c);
      return true;
    }
    a = s;
  }
  return false;
}
