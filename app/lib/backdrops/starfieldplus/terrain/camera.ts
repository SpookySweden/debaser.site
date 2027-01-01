/**
 * TERRAIN T3, THE CAMERA (R1206-09, SPEC-starfield-terrain.md, "The camera near a planet"): below 2.4 radii a camera that
 * lives in the PLANET's own frame replaces the orbit's yaw and pitch.
 *
 * Q3, Luke's answer (2026-12-06, SPEC 58e3fc65): "Grab the ground (Recommended)": drag slides the land under the pointer,
 * the wheel goes toward where you point, right-drag turns and tilts, left alone it drifts slowly over the land.
 *
 * The pose is a ground point G (a unit vector), a heading T (a unit vector along the ground at G: what is "ahead"), the
 * height above the ground (kept as its log, so each wheel notch takes the same share off it) and the user's own tilt on
 * top of the tilt the height asks for. There is no world "up" and no angle round a pole: moving over the ground carries T
 * with G by the smallest turn (parallel transport), so crossing a pole is like crossing anywhere else (the scout's B3).
 *
 * Every part has a target and a critically damped spring toward it (no overshoot; about 0.25 s to pan, 0.35 s to change
 * height, 0.3 s to turn), so each move eases in and out. While the ground is held the pan is direct (the point grabbed
 * stays exactly under the pointer) and on letting go it glides on with the speed it had. Tilt follows height: straight at
 * the planet's middle at 2.4 radii, toward the horizon lower down, the horizon a third from the top of the screen once
 * SKY is reached; below SKY the horizon never leaves the screen and the view never turns top-down.
 *
 * Because the camera lives in the planet's frame it turns WITH the planet (the land never slides under it); `worldBasis`
 * puts it in the sky's frame through the planet's own turn. Pure: all state is in the `TerrainCamera` (held per view in a
 * TerrainState); nothing at module level but scratch.
 */

/** The camera's distance from the planet's middle (radii) below which it takes over from the orbit's. */
export const CAMERA_FROM = 2.4;
/** Where the tilt has finished coming round to the horizon (SKY's top, radii from the middle). */
export const CAMERA_SKY = 1.1;
/** Springs' times (seconds): pan, height, turn. */
export const SPRING_PAN = 0.25;
export const SPRING_HEIGHT = 0.35;
export const SPRING_TURN = 0.3;
/** Wheel notches from 2.4 radii to the floor (the same share of height each). */
export const NOTCHES = 26;
/** The farthest one drag move carries the camera, in its own heights (near the horizon a pointer's step spans far more). */
export const DRAG_MOST = 3;
/** Idle this long (seconds) and the camera starts to drift over the land. */
export const IDLE_AFTER = 8;
/** A held pan's speed fades over this (seconds) while the pointer keeps still, so a let-go after a pause does not fling. */
export const HOLD_FADE = 0.1;
/** The share of the screen's half-height above the middle the horizon sits at, low down (a third from the top). */
const HORIZON_UP = 1 / 3;
/** How near the screen's edge the horizon may come (a share of the half-height) before the tilt is held. */
const HORIZON_EDGE = 0.85;

export type TerrainCamera = {
  /** The pose now: ground point, heading, log height above the ground, the user's tilt (radians, on top of the height's). */
  g: Float64Array;
  t: Float64Array;
  lh: number;
  user: number;
  /** The pose aimed for. */
  gAim: Float64Array;
  tAim: Float64Array;
  lhAim: number;
  userAim: number;
  /** The springs' speeds. */
  gVel: Float64Array;
  tVel: Float64Array;
  lhVel: number;
  userVel: number;
  /** The lowest height above the ground (radii; SPEC H4: 0.03 today, 0.0015 after T5, 0.00005 after T6). */
  floor: number;
  /** The ground point held by a drag (planet frame), or none, and the screen point it is held under. */
  held: Float64Array | null;
  heldU: number;
  heldV: number;
  /** The held pan's last speed (radians a second, as a turn vector), carried on as a glide when let go. */
  heldSpin: Float64Array;
  /** Seconds since the last input (for the drift). */
  idle: number;
  /** Half the screen's height as an angle (radians), as the view was last drawn. */
  fovHalf: number;
};

/** The camera's basis in the planet's frame: where it is, and its right, down and forward (x right, y down, z ahead). */
export type CameraBasis = { px: number; py: number; pz: number; rx: number; ry: number; rz: number; dx: number; dy: number; dz: number; fx: number; fy: number; fz: number };

const v3 = (x = 0, y = 0, z = 0) => Float64Array.of(x, y, z);
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function normalise(a: Float64Array): Float64Array {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  a[0] /= l;
  a[1] /= l;
  a[2] /= l;
  return a;
}
/** `t` made a unit vector along the ground at `g` (any part of it along `g` removed); a fallback if it was along `g`. */
function tangent(t: Float64Array, g: Float64Array): Float64Array {
  const k = dot(t, g);
  t[0] -= k * g[0];
  t[1] -= k * g[1];
  t[2] -= k * g[2];
  if (Math.hypot(t[0], t[1], t[2]) < 1e-9) {
    // Along g: any direction along the ground will do.
    const a = Math.abs(g[0]) < 0.9 ? v3(1, 0, 0) : v3(0, 1, 0);
    const j = dot(a, g);
    t[0] = a[0] - j * g[0];
    t[1] = a[1] - j * g[1];
    t[2] = a[2] - j * g[2];
  }
  return normalise(t);
}
/** Turns `v` in place about the unit axis `a` by `angle` (Rodrigues). */
function turn(v: Float64Array, a: ArrayLike<number>, angle: number): void {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = dot(a, v) * (1 - c);
  const x = v[0] * c + (a[1] * v[2] - a[2] * v[1]) * s + a[0] * k;
  const y = v[1] * c + (a[2] * v[0] - a[0] * v[2]) * s + a[1] * k;
  const z = v[2] * c + (a[0] * v[1] - a[1] * v[0]) * s + a[2] * k;
  v[0] = x;
  v[1] = y;
  v[2] = z;
}
/** The turn (unit axis and angle) taking unit `from` to unit `to` by the shortest way; angle 0 if they are one. */
function turnBetween(from: ArrayLike<number>, to: ArrayLike<number>, axis: Float64Array): number {
  axis[0] = from[1] * to[2] - from[2] * to[1];
  axis[1] = from[2] * to[0] - from[0] * to[2];
  axis[2] = from[0] * to[1] - from[1] * to[0];
  const s = Math.hypot(axis[0], axis[1], axis[2]);
  const angle = Math.atan2(s, dot(from, to));
  if (s < 1e-15) return 0;
  axis[0] /= s;
  axis[1] /= s;
  axis[2] /= s;
  return angle;
}

/**
 * One critically damped step toward `aim` (Game Programming Gems 4's smooth-damp: no overshoot), returning the new value;
 * the speed is kept in `vel[i]`.
 */
function damp(now: number, aim: number, vel: { [i: number]: number }, i: number, time: number, dt: number): number {
  const omega = 2 / time;
  const x = omega * dt;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = now - aim;
  const temp = (vel[i] + omega * change) * dt;
  vel[i] = (vel[i] - omega * temp) * e;
  return aim + (change + temp) * e;
}

/** The planet's angular radius seen from `away` radii out: how far the horizon is from straight down. */
const horizonOf = (away: number) => Math.asin(Math.min(1, 1 / Math.max(1, away)));

/** How far the height has come from 2.4 radii toward SKY, 0 to 1 (smooth, in log height). */
function lowness(away: number): number {
  const top = Math.log(CAMERA_FROM - 1);
  const sky = Math.log(CAMERA_SKY - 1);
  const t = Math.min(1, Math.max(0, (top - Math.log(Math.max(1e-12, away - 1))) / (top - sky)));
  return t * t * (3 - 2 * t);
}

/**
 * The tilt (radians from straight down, toward the heading) for a camera `away` radii out with the user's own `user` on
 * top: 0 at 2.4 radii (the planet's middle ahead), coming round until the horizon sits a third from the top at SKY and
 * below, and held there below SKY so the horizon never leaves the screen.
 */
export function tiltOf(away: number, user: number, fovHalf: number): number {
  const a = horizonOf(away);
  const low = Math.max(0, a - Math.atan(HORIZON_UP * Math.tan(fovHalf)));
  const s = lowness(away);
  const tilt = s * low + user;
  // Low down the horizon stays on the screen, whatever the user's own tilt: held within HORIZON_EDGE of either edge. The
  // hold tightens as the height comes down (full at SKY), so it never jumps in.
  const edge = Math.atan(HORIZON_EDGE * Math.tan(fovHalf));
  const slack = (1 - s) * Math.PI;
  const held = Math.min(Math.max(tilt, a - edge - slack), a + edge + slack);
  return Math.max(0, Math.min(Math.PI * 0.75, held));
}

/** A camera at ground point (gx, gy, gz) with heading along (tx, ty, tz), `away` radii from the middle. */
export function makeCamera(gx: number, gy: number, gz: number, tx: number, ty: number, tz: number, away: number, floor = 0.03): TerrainCamera {
  const g = normalise(v3(gx, gy, gz));
  const t = tangent(v3(tx, ty, tz), g);
  const lh = Math.log(Math.max(floor, away - 1));
  return {
    g,
    t,
    lh,
    user: 0,
    gAim: Float64Array.from(g),
    tAim: Float64Array.from(t),
    lhAim: lh,
    userAim: 0,
    gVel: v3(),
    tVel: v3(),
    lhVel: 0,
    userVel: 0,
    floor,
    held: null,
    heldU: 0,
    heldV: 0,
    heldSpin: v3(),
    idle: 0,
    fovHalf: 0.5,
  };
}

/**
 * The hand-over from the orbit at 2.4 radii: the orbit's camera, seen from the planet's middle, is along `dir` (unit,
 * planet frame) with the screen's up along `up`; the terrain camera starts exactly there, looking at the middle as the
 * orbit's did, so the first frame is the orbit's last.
 */
export function cameraFromOrbit(dir: ArrayLike<number>, up: ArrayLike<number>, away: number, floor = 0.03): TerrainCamera {
  return makeCamera(dir[0], dir[1], dir[2], up[0], up[1], up[2], away, floor);
}

/** The camera's distance from the planet's middle now (radii). */
export const awayOf = (c: TerrainCamera) => 1 + Math.exp(c.lh);

/** Its basis now, in the planet's frame (no allocation: into `out`). */
export function cameraBasis(c: TerrainCamera, out: CameraBasis): CameraBasis {
  const away = awayOf(c);
  const tilt = tiltOf(away, c.user, c.fovHalf);
  const [gx, gy, gz] = c.g;
  const [tx, ty, tz] = c.t;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  // Forward: from straight down, tilted toward the heading. Screen up: from the heading, tilted toward the sky.
  out.fx = -ct * gx + st * tx;
  out.fy = -ct * gy + st * ty;
  out.fz = -ct * gz + st * tz;
  const ux = st * gx + ct * tx;
  const uy = st * gy + ct * ty;
  const uz = st * gz + ct * tz;
  out.dx = -ux;
  out.dy = -uy;
  out.dz = -uz;
  // Right = down x forward (x right, y down, z ahead is right-handed).
  out.rx = out.dy * out.fz - out.dz * out.fy;
  out.ry = out.dz * out.fx - out.dx * out.fz;
  out.rz = out.dx * out.fy - out.dy * out.fx;
  out.px = gx * away;
  out.py = gy * away;
  out.pz = gz * away;
  return out;
}

const scratch: CameraBasis = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 };
const axis = v3();
const hit = v3();
const hit2 = v3();

/**
 * Where the ray through screen point (u, v) meets the ground (the unit sphere), into `out`; false if it passes the planet
 * by. (u, v): the screen point's offset from the middle over half the screen's height (x right, y down).
 */
export function groundAt(c: TerrainCamera, u: number, v: number, out: Float64Array, b: CameraBasis = cameraBasis(c, scratch)): boolean {
  const k = Math.tan(c.fovHalf);
  let dx = b.fx + (u * b.rx + v * b.dx) * k;
  let dy = b.fy + (u * b.ry + v * b.dy) * k;
  let dz = b.fz + (u * b.rz + v * b.dz) * k;
  const l = Math.hypot(dx, dy, dz);
  dx /= l;
  dy /= l;
  dz /= l;
  // |p + s d| = 1, nearest s.
  const pd = b.px * dx + b.py * dy + b.pz * dz;
  const pp = b.px * b.px + b.py * b.py + b.pz * b.pz;
  const disc = pd * pd - (pp - 1);
  if (disc < 0) return false;
  const s = -pd - Math.sqrt(disc);
  if (s <= 0) return false;
  out[0] = b.px + s * dx;
  out[1] = b.py + s * dy;
  out[2] = b.pz + s * dz;
  normalise(out);
  return true;
}

/** The whole pose (now and aimed) turned about the planet's middle by the turn taking `from` to `to`. */
function carry(c: TerrainCamera, from: ArrayLike<number>, to: ArrayLike<number>, aimToo: boolean): number {
  const angle = turnBetween(from, to, axis);
  if (angle === 0) return 0;
  turn(c.g, axis, angle);
  turn(c.t, axis, angle);
  normalise(c.g);
  tangent(c.t, c.g);
  if (aimToo) {
    turn(c.gAim, axis, angle);
    turn(c.tAim, axis, angle);
    normalise(c.gAim);
    tangent(c.tAim, c.gAim);
  }
  return angle;
}

/** A press on the ground at screen point (u, v): it is held. False if the press is off the planet. */
export function cameraGrab(c: TerrainCamera, u: number, v: number): boolean {
  c.idle = 0;
  if (!groundAt(c, u, v, hit)) return false;
  c.held = Float64Array.from(hit);
  c.heldU = u;
  c.heldV = v;
  c.heldSpin.fill(0);
  // Whatever glide was going stops where it is.
  c.gAim.set(c.g);
  c.tAim.set(c.t);
  c.gVel.fill(0);
  c.tVel.fill(0);
  return true;
}

/**
 * The held ground dragged to screen point (u, v) over `dt` seconds: the whole camera turns about the middle so the point
 * held is exactly under the pointer again. True when it is; false when the pointer is off the planet (nothing moves) or the
 * move was cut short: near the horizon a small move of the pointer spans a great stretch of ground, so one move goes at
 * most DRAG_MOST of the camera's height and the hold starts again from what is under the pointer then (no fling).
 */
export function cameraDrag(c: TerrainCamera, u: number, v: number, dt: number): 'held' | 'cut' | 'off' {
  c.idle = 0;
  if (c.held === null) return 'off';
  const done = pin(c, u, v);
  if (done === 'off') return 'off';
  c.heldU = u;
  c.heldV = v;
  const k = dt > 0 ? pinned / dt : 0;
  c.heldSpin[0] = axis[0] * k;
  c.heldSpin[1] = axis[1] * k;
  c.heldSpin[2] = axis[2] * k;
  return done;
}

/** How far the last `pin` turned the camera (radians; its axis is left in `axis`). */
let pinned = 0;

/**
 * The held point brought under screen point (u, v): the whole camera (now and aimed) turns about the middle, at most
 * DRAG_MOST of its height; past that the hold starts again from what is under the pointer then.
 */
function pin(c: TerrainCamera, u: number, v: number): 'held' | 'cut' | 'off' {
  pinned = 0;
  if (c.held === null || !groundAt(c, u, v, hit)) return 'off';
  const angle = turnBetween(hit, c.held, axis);
  if (angle === 0) return 'held';
  const most = DRAG_MOST * Math.exp(c.lh);
  if (angle <= most) {
    carry(c, hit, c.held, true);
    pinned = angle;
    return 'held';
  }
  hit2.set(hit);
  turn(hit2, axis, most);
  const ax = Float64Array.from(axis);
  carry(c, hit, hit2, true);
  axis.set(ax);
  pinned = most;
  if (groundAt(c, u, v, hit)) c.held.set(hit);
  return 'cut';
}

/** The held ground let go: the camera glides on with the speed it had, easing to a stop over about the pan's spring. */
export function cameraLetGo(c: TerrainCamera): void {
  if (c.held === null) return;
  c.held = null;
  // Letting go is input: the drift waits IDLE_AFTER from here.
  c.idle = 0;
  const speed = Math.hypot(c.heldSpin[0], c.heldSpin[1], c.heldSpin[2]);
  if (speed > 0) {
    // Aim where that speed would carry it in one spring time, and let the spring ease it there.
    const a = Float64Array.of(c.heldSpin[0] / speed, c.heldSpin[1] / speed, c.heldSpin[2] / speed);
    const angle = Math.min(0.5, speed * SPRING_PAN);
    turn(c.gAim, a, angle);
    turn(c.tAim, a, angle);
    normalise(c.gAim);
    tangent(c.tAim, c.gAim);
  }
  c.heldSpin.fill(0);
}

/** How far one notch goes, in the logarithm of the height. */
export const notchOf = (c: TerrainCamera): number => (Math.log(CAMERA_FROM - 1) - Math.log(c.floor)) / NOTCHES;

/**
 * The wheel: `notches` toward the ground (negative: away) at screen point (u, v). Each takes the same share off the height
 * (NOTCHES from 2.4 radii to the floor), and the ground pointed at stays where it is on the screen once the springs settle.
 */
export function cameraWheel(c: TerrainCamera, notches: number, u: number, v: number): void {
  c.idle = 0;
  const top = Math.log(CAMERA_FROM - 1);
  const step = notchOf(c);
  const pointed = groundAt(c, u, v, hit2);
  // Aim: the new height; then turn the aimed pose so the point pointed at is under the pointer at the aimed pose.
  const was = { g: Float64Array.from(c.g), t: Float64Array.from(c.t), lh: c.lh };
  c.lhAim = Math.min(top, Math.max(Math.log(c.floor), c.lhAim - notches * step));
  if (!pointed) return;
  // Look from the aimed pose (borrowing the camera for a moment).
  c.g.set(c.gAim);
  c.t.set(c.tAim);
  c.lh = c.lhAim;
  const seen = groundAt(c, u, v, hit);
  c.g.set(was.g);
  c.t.set(was.t);
  c.lh = was.lh;
  if (!seen) return;
  const angle = turnBetween(hit, hit2, axis);
  if (angle === 0) return;
  turn(c.gAim, axis, angle);
  turn(c.tAim, axis, angle);
  normalise(c.gAim);
  tangent(c.tAim, c.gAim);
}

/** Right-drag (or SHIFT-drag): `across` radians of turn about straight up, `up` radians more tilt toward the horizon. */
export function cameraTurn(c: TerrainCamera, across: number, up: number): void {
  c.idle = 0;
  turn(c.tAim, c.gAim, -across);
  tangent(c.tAim, c.gAim);
  c.userAim = Math.max(-1.2, Math.min(1.2, c.userAim + up));
}

/** Arrows: pan by `ahead` and `right` screen heights' worth of ground (scaled by height, so a press feels the same low down). */
export function cameraPan(c: TerrainCamera, right: number, ahead: number): void {
  c.idle = 0;
  const h = Math.exp(c.lhAim);
  const g = c.gAim;
  const t = c.tAim;
  // The axis to turn about: ground-right for "ahead", the heading for "right".
  const rx = t[1] * g[2] - t[2] * g[1];
  const ry = t[2] * g[0] - t[0] * g[2];
  const rz = t[0] * g[1] - t[1] * g[0];
  const k = Math.min(0.5, h * Math.tan(c.fovHalf) * 2);
  if (ahead !== 0) {
    const a = v3(rx, ry, rz);
    turn(g, a, -ahead * k);
    turn(t, a, -ahead * k);
  }
  if (right !== 0) {
    turn(g, t, right * k);
  }
  normalise(g);
  tangent(t, g);
}

/** ESC's climb, or any move to a height: aim for `away` radii from the middle. */
export function cameraClimb(c: TerrainCamera, away: number): void {
  c.idle = 0;
  c.lhAim = Math.min(Math.log(CAMERA_FROM - 1), Math.max(Math.log(c.floor), Math.log(Math.max(1e-12, away - 1))));
}

/**
 * One step of `dt` seconds: the springs ease toward their aims; idle long enough near the ground, the camera drifts over
 * the land, steered toward what `steer` (a ground point's interest, higher is better: coasts, ranges) likes ahead.
 * `fovHalf`: half the screen's height as an angle, as the view is drawn. `lh`: where the wheel's one glide has its height now (`even-wheel.ts`); the ground pointed at stays where it is on the screen all the way there then.
 */
export function cameraStep(c: TerrainCamera, dt: number, fovHalf: number, steer?: (x: number, y: number, z: number) => number, lh: number | null = null): void {
  c.fovHalf = fovHalf;
  if (!(dt > 0)) return;
  c.idle += dt;
  if (c.held === null && c.idle > IDLE_AFTER) drift(c, dt, steer);
  // Height and the user's tilt: plain springs.
  const lhVel = [c.lhVel];
  const togo = Math.exp(c.lhAim) - Math.exp(c.lh);
  const share = lh === null || Math.abs(togo) < 1e-15 ? null : Math.min(1, Math.max(0, (Math.exp(lh) - Math.exp(c.lh)) / togo));
  if (lh !== null) [lhVel[0], c.lh] = [(lh - c.lh) / dt, lh];
  else c.lh = damp(c.lh, c.lhAim, lhVel, 0, SPRING_HEIGHT, dt);
  c.lhVel = lhVel[0];
  const userVel = [c.userVel];
  c.user = damp(c.user, c.userAim, userVel, 0, SPRING_TURN, dt);
  c.userVel = userVel[0];
  if (c.held !== null) {
    // Held: a height or tilt still easing must not slide the ground from under the pointer, so it is pinned back. A still
    // pointer sends no moves, so the pan's speed fades here (a drag move sets it afresh).
    pin(c, c.heldU, c.heldV);
    const fade = Math.exp(-dt / HOLD_FADE);
    c.heldSpin[0] *= fade;
    c.heldSpin[1] *= fade;
    c.heldSpin[2] *= fade;
    return;
  }
  // Ground point and heading: springs on the vectors, put back on the sphere and along the ground. The heading is first
  // carried with the ground point (so a pan alone never turns it), then sprung toward its aim.
  const from = Float64Array.from(c.g);
  if (share !== null) for (let i = 0; i < 3; i += 1) [c.gVel[i], c.g[i]] = [((c.gAim[i] - c.g[i]) * share) / dt, c.g[i] + (c.gAim[i] - c.g[i]) * share];
  else for (let i = 0; i < 3; i += 1) c.g[i] = damp(c.g[i], c.gAim[i], c.gVel, i, SPRING_PAN, dt);
  normalise(c.g);
  const k = dot(c.gVel, c.g);
  for (let i = 0; i < 3; i += 1) c.gVel[i] -= k * c.g[i];
  const angle = turnBetween(from, c.g, axis);
  if (angle !== 0) turn(c.t, axis, angle);
  for (let i = 0; i < 3; i += 1) c.t[i] = damp(c.t[i], c.tAim[i], c.tVel, i, SPRING_TURN, dt);
  tangent(c.t, c.g);
}

/** Motion off: no steps ease the springs between one still picture and the next, so the camera is where they were taking it (ground held stays under the pointer). */
export function cameraSettle(c: TerrainCamera, fovHalf: number): void {
  c.fovHalf = fovHalf;
  [c.lh, c.user, c.lhVel, c.userVel, c.idle] = [c.lhAim, c.userAim, 0, 0, 0];
  c.gVel.fill(0);
  c.tVel.fill(0);
  // (Let go, it stops there: the speed of one step's drag is no hand's, and would throw it half round the world.)
  c.heldSpin.fill(0);
  if (c.held !== null) pin(c, c.heldU, c.heldV);
  c.g.set(c.gAim);
  c.t.set(c.tAim);
}

/** The idle drift: the aim slides ahead slowly (a screen height in about 40 seconds) and leans toward the more interesting side. */
function drift(c: TerrainCamera, dt: number, steer?: (x: number, y: number, z: number) => number): void {
  const away = 1 + Math.exp(c.lhAim);
  if (away > CAMERA_SKY + 0.3) return;
  const h = Math.exp(c.lhAim);
  const g = c.gAim;
  const t = c.tAim;
  const rx = t[1] * g[2] - t[2] * g[1];
  const ry = t[2] * g[0] - t[0] * g[2];
  const rz = t[0] * g[1] - t[1] * g[0];
  const pace = (Math.min(0.2, h * 2) / 40) * dt;
  if (steer !== undefined) {
    // Look a little ahead to either side; turn gently toward the better.
    const reach = Math.min(0.3, h * 4);
    const side = (s: number) => {
      const x = g[0] + (t[0] + s * rx) * reach;
      const y = g[1] + (t[1] + s * ry) * reach;
      const z = g[2] + (t[2] + s * rz) * reach;
      const l = Math.hypot(x, y, z);
      return steer(x / l, y / l, z / l);
    };
    const lean = side(-0.7) - side(0.7);
    turn(t, g, Math.max(-1, Math.min(1, lean)) * 0.15 * dt);
  }
  const a = v3(rx, ry, rz);
  turn(g, a, -pace);
  turn(t, a, -pace);
  normalise(g);
  tangent(t, g);
}

/**
 * The basis in the sky's frame: the planet's own turn `m` (a row-major 3x3 taking planet-frame vectors to the sky's) put
 * on the planet-frame basis. The camera turns with the planet, so the land never slides under it.
 */
export function worldBasis(b: CameraBasis, m: ArrayLike<number>, out: CameraBasis): CameraBasis {
  const put = (x: number, y: number, z: number, k: 'p' | 'r' | 'd' | 'f') => {
    out[`${k}x`] = m[0] * x + m[1] * y + m[2] * z;
    out[`${k}y`] = m[3] * x + m[4] * y + m[5] * z;
    out[`${k}z`] = m[6] * x + m[7] * y + m[8] * z;
  };
  put(b.px, b.py, b.pz, 'p');
  put(b.rx, b.ry, b.rz, 'r');
  put(b.dx, b.dy, b.dz, 'd');
  put(b.fx, b.fy, b.fz, 'f');
  return out;
}
