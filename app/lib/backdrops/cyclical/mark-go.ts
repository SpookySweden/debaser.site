import { LY_PER_UNIT } from './layout';

/**
 * PORTABLE: MARKGO (CYCLICAL OMEGA, SCALE-STRETCH card 6 "T1 MARK AND GO", section 18; Luke: "click to engage, makes it marked,
 * then wheel to centre and go towards"). The planner only: CYCLICAL wires the click, the wheel and the readout.
 *
 * - A click marks (`engage`): a bracket's data (`markOf`) and a LEG, and the camera does not move (t = 0).
 * - A leg is a TURN part then a GO part, a pure function of ONE number `t`, the rolls made along the leg. `poseAt(leg, t)` is a
 *   pure function of it, so rolling in (`rollT` with notches above 0) raises t, rolling out lowers it, and the same t always
 *   gives the same pose: that is how "back the way you came" holds exactly. t = 0 is the camera as it was.
 * - TURN: the view turns the short way round the line (camera forward x direction to the target), at most `MARKGO.turnStep`
 *   (2.4 degrees) a roll, an even share of the whole angle each roll. A target straight ahead has no turn part.
 * - GO: only once the turn is done. Along the straight line to the target, the distance left shrinks by `MARKGO.rate` (1.2)
 *   a roll, so no body at least as far off as the target (and so none of what you are going towards) comes nearer on screen
 *   by more than 1.2x a roll (section 7's cap, which wins over section 18's "1.25"). It ends `standOff` short of the target.
 *   (A body between you and the target is the "line that passes a sun goes round it" rule, not here.)
 * - Nothing flies: there is no clock in this file; t changes only through `rollT`, which is given the rolls.
 *
 * Pure: no DOM, no engine, no clock, no random. Inputs are never changed (frozen ones are fine); results are fresh objects.
 */

export const MARKGO = {
  /** The most the view turns in one roll (radians): 2.4 degrees. */
  turnStep: (2.4 * Math.PI) / 180,
  /** What the distance left is divided by in one roll of the go part (the on-screen cap, 1.2x). */
  rate: 1.2,
  /** How far short of the target (units) the go part ends, at least. */
  standOff: 2,
  /** And at least this many times the target's own radius (the "clear at least 4R" rule). */
  clearRadii: 4,
};

/** The camera's place and frame (the first nine numbers' meaning as in `starfieldplus/universe.ts`'s Camera), by plain numbers. */
export type MarkCamera = {
  x: number; y: number; z: number;
  /** Forward, right, up: three lines of length 1 at right angles. */
  fx: number; fy: number; fz: number;
  rx: number; ry: number; rz: number;
  ux: number; uy: number; uz: number;
  /** Pixels at depth 1 (only `markOf` reads it). */
  focal?: number;
};
export type MarkTarget = { x: number; y: number; z: number; radius?: number };

export type Leg = {
  /** The camera as it was when marked (a copy). */
  readonly from: Readonly<MarkCamera>;
  readonly target: Readonly<MarkTarget>;
  /** The whole angle to turn (radians, 0 to PI) and the line it turns about (length 1). */
  readonly angle: number;
  readonly axis: readonly [number, number, number];
  /** Rolls the turn takes (a whole number; 0 for a target straight ahead). */
  readonly turnRolls: number;
  /** Where the target is from the camera: distance, line (length 1), and the stand-off the go part ends at. */
  readonly distance: number;
  readonly line: readonly [number, number, number];
  readonly standOff: number;
  /** Rolls the go part takes (a fraction; 0 when already within the stand-off). */
  readonly goRolls: number;
  /** The whole leg, in rolls: `turnRolls + goRolls`. */
  readonly rolls: number;
};

export type Mark = {
  /** Where the bracket is drawn (cells) and the depth; `shown` is false behind the camera or off the sky. */
  sx: number; sy: number; depth: number; shown: boolean; behind: boolean;
  /** Units to the target, and light-years. */
  units: number; ly: number;
  /** The readout: "1,240 LY". */
  words: string;
};

const finite = (...v: number[]): boolean => v.every((n) => Number.isFinite(n));

/** "0.4 LY", "12 LY", "1,240 LY"; very near, "0.002 LY". */
export function lyWords(ly: number): string {
  if (!Number.isFinite(ly)) return '? LY';
  const n = Math.max(0, ly);
  if (n >= 100) return `${Math.round(n).toLocaleString('en-US')} LY`;
  if (n >= 10) return `${n.toFixed(0)} LY`;
  if (n >= 1) return `${n.toFixed(1)} LY`;
  if (n >= 0.01) return `${n.toFixed(2)} LY`;
  return `${n.toPrecision(2)} LY`;
}

/** The bracket's data: where `target` is drawn in a `w` by `h` sky and how far it is, in light-years. */
export function markOf(target: Readonly<MarkTarget>, camera: Readonly<MarkCamera>, w: number, h: number): Mark {
  const dx = target.x - camera.x;
  const dy = target.y - camera.y;
  const dz = target.z - camera.z;
  const units = Math.hypot(dx, dy, dz);
  const ly = units * LY_PER_UNIT;
  const words = lyWords(ly);
  const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
  const focal = camera.focal ?? 1;
  if (!finite(units, depth, w, h, focal) || depth < 1e-9) return { sx: 0, sy: 0, depth: Number.isFinite(depth) ? depth : 0, shown: false, behind: depth < 1e-9, units: Number.isFinite(units) ? units : 0, ly: Number.isFinite(ly) ? ly : 0, words };
  const scale = focal / depth;
  const sx = w / 2 + (dx * camera.rx + dy * camera.ry + dz * camera.rz) * scale;
  const sy = h / 2 - (dx * camera.ux + dy * camera.uy + dz * camera.uz) * scale;
  return { sx, sy, depth, shown: Number.isFinite(sx) && Number.isFinite(sy), behind: false, units, ly, words };
}

/** Rodrigues: `v` turned by `angle` about `axis` (length 1). */
function spin(v: readonly [number, number, number], axis: readonly [number, number, number], angle: number): [number, number, number] {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const [x, y, z] = axis;
  const along = (x * v[0] + y * v[1] + z * v[2]) * (1 - c);
  return [v[0] * c + (y * v[2] - z * v[1]) * s + x * along, v[1] * c + (z * v[0] - x * v[2]) * s + y * along, v[2] * c + (x * v[1] - y * v[0]) * s + z * along];
}

const copyOf = (c: Readonly<MarkCamera>): MarkCamera => ({ x: c.x, y: c.y, z: c.z, fx: c.fx, fy: c.fy, fz: c.fz, rx: c.rx, ry: c.ry, rz: c.rz, ux: c.ux, uy: c.uy, uz: c.uz, focal: c.focal });

/**
 * The leg from `camera` to `target`. Never throws and never gives NaN: a target at the camera, or any input that is not a finite
 * number, gives a leg of no length (every pose is the camera as it was).
 */
export function planLeg(camera: Readonly<MarkCamera>, target: Readonly<MarkTarget>, opts: { standOff?: number } = {}): Leg {
  const from = copyOf(camera);
  const to = { x: target.x, y: target.y, z: target.z, radius: target.radius };
  const none = (): Leg => ({ from, target: to, angle: 0, axis: [0, 1, 0], turnRolls: 0, distance: 0, line: [camera.fx, camera.fy, camera.fz], standOff: 0, goRolls: 0, rolls: 0 });
  const frame = [camera.x, camera.y, camera.z, camera.fx, camera.fy, camera.fz, camera.rx, camera.ry, camera.rz, camera.ux, camera.uy, camera.uz, target.x, target.y, target.z];
  if (!finite(...frame)) return none();
  const dx = target.x - camera.x;
  const dy = target.y - camera.y;
  const dz = target.z - camera.z;
  const distance = Math.hypot(dx, dy, dz);
  if (!(distance > 1e-12) || !Number.isFinite(distance)) return none();
  const line: [number, number, number] = [dx / distance, dy / distance, dz / distance];

  // The turn: the short way round, about forward x line (or the camera's own up when they lie on one line).
  const cx = camera.fy * line[2] - camera.fz * line[1];
  const cy = camera.fz * line[0] - camera.fx * line[2];
  const cz = camera.fx * line[1] - camera.fy * line[0];
  const sine = Math.hypot(cx, cy, cz);
  const cosine = camera.fx * line[0] + camera.fy * line[1] + camera.fz * line[2];
  const angle = Math.atan2(sine, cosine);
  let axis: [number, number, number] = [0, 1, 0];
  let turnRolls = 0;
  if (angle > 1e-9) {
    axis = sine > 1e-9 ? [cx / sine, cy / sine, cz / sine] : [camera.ux, camera.uy, camera.uz];
    turnRolls = Math.ceil(angle / MARKGO.turnStep - 1e-12);
  }

  const radius = Number.isFinite(target.radius) && (target.radius as number) > 0 ? (target.radius as number) : 0;
  const named = Number.isFinite(opts.standOff) && (opts.standOff as number) > 0 ? (opts.standOff as number) : MARKGO.standOff;
  const standOff = Math.min(distance, Math.max(named, MARKGO.clearRadii * radius));
  const goRolls = distance > standOff ? Math.log(distance / standOff) / Math.log(MARKGO.rate) : 0;
  return { from, target: to, angle, axis, turnRolls, distance, line, standOff, goRolls, rolls: turnRolls + goRolls };
}

/** The camera after `t` rolls along the leg: 0 is as it was, `leg.rolls` is the end. Pure in (leg, t); t outside the leg is held to its ends. */
export function poseAt(leg: Leg, t: number): MarkCamera {
  const base = leg.from;
  const at = Number.isFinite(t) ? Math.min(leg.rolls, Math.max(0, t)) : 0;
  if (at === 0 || leg.rolls === 0) return copyOf(base);
  const turned = leg.turnRolls > 0 ? Math.min(1, at / leg.turnRolls) * leg.angle : 0;
  const f = spin([base.fx, base.fy, base.fz], leg.axis, turned);
  const r = spin([base.rx, base.ry, base.rz], leg.axis, turned);
  const u = spin([base.ux, base.uy, base.uz], leg.axis, turned);
  let [x, y, z] = [base.x, base.y, base.z];
  const gone = at - leg.turnRolls;
  if (gone > 0) {
    // The distance left is the first distance over `rate` a roll; it ends at the stand-off exactly.
    const left = gone >= leg.goRolls ? leg.standOff : leg.distance / Math.pow(MARKGO.rate, gone);
    const gap = leg.distance - left;
    [x, y, z] = [base.x + leg.line[0] * gap, base.y + leg.line[1] * gap, base.z + leg.line[2] * gap];
  }
  return { x, y, z, fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal: base.focal };
}

/**
 * The one way t changes: `notches` rolled (above 0 in, below 0 out, as `wheel.ts` says them; one notch is one roll along the leg).
 * No roll, no change; the ends hold.
 */
export function rollT(leg: Leg, t: number, notches: number): number {
  const now = Number.isFinite(t) ? Math.min(leg.rolls, Math.max(0, t)) : 0;
  if (!Number.isFinite(notches) || notches === 0) return now;
  return Math.min(leg.rolls, Math.max(0, now + notches));
}

/**
 * A click: the bracket and the leg, with the camera not moved (`t` 0, `pose` the camera as it is). Nothing is played by itself.
 */
export function engage(camera: Readonly<MarkCamera>, target: Readonly<MarkTarget>, w: number, h: number, opts: { standOff?: number } = {}): { mark: Mark; leg: Leg; t: number; pose: MarkCamera } {
  const leg = planLeg(camera, target, opts);
  return { mark: markOf(target, camera, w, h), leg, t: 0, pose: poseAt(leg, 0) };
}
