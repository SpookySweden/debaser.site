/**
 * GL7, THE TIDE (GALAXY-LIFE sections 7.1 and 7.2; `thinkers/OMEGA-STRUCTURE/GALAXY-LIFE.md`). Toomre and Toomre's method
 * (1972), written for the house: two heavy points on a FATED path, and massless test stars that feel both and never each other,
 * stepped once by leapfrog and kept as keyframes. A pure module: no clock, no random, no DOM, and no input is ever changed.
 * Nothing on the site reads it yet: GL8 (a colliding galaxy's grains moved by it) and GL12a (HOME's suns riding it) will.
 *
 * UNITS. A galaxy's own: lengths in the layout's units (a spiral's radius is 2,200), mass in units where G = 1 (`TIDE.G`), and
 * time in the unit those make (length^1.5 / mass^0.5). A disc of mass 1 and radius 2,200 turns its rim once in about 6.6e5.
 * `length` (an event's length) is in that time. Moments `f` run 0 to 1 over the event.
 * Both `fold` and `mean` (the path's own mean disc radius) are REQUIRED arguments of the make: there is no default for either (GALAXY-LIFE 20.8).
 *
 * THE FRAMES. The pass lies in the world's x-z plane (y up, as a galaxy's own disc does). A disc's own frame is the one
 * grains.ts lays it out in (the disc in x and z, angle atan2(z, x), the heart at the origin); the world sees it as
 * Ry(bearing) . Rx(tilt) . own. `turn` 1 is the way the angle grows. Each disc is stepped in its OWN frame and its OWN heart's
 * frame: a star feels its heart's pull, plus the other heart's pull less that same pull at its own heart (so a fated path that
 * is not free fall never pulls a disc off its heart).
 *
 * WHAT IS KEPT. Per disc, per key, per star: the star's place minus where its undisturbed twin is, turned back by the twin's
 * angle so it reads in the star's own starting frame, as three Int16 (x, y, z) with one fixed scale a disc's own
 * (`TIDE.span` radii over 32767, so 0.54 of a unit on a spiral; a star thrown past 14 radii is held at 14). 1,536 stars x 3 x 2
 * bytes x 40 keys = 369 kB a disc, 737 kB a pair: under the 1 MB. Beside it, per ring, the undisturbed twin's place at every key
 * (Float64), so a star's place can be rebuilt (`placeOf`). The twin is stepped with the stars, never taken from a formula:
 * leapfrog's circle runs a little off the formula's and over many inner turns a formula's drifts a radian away.
 *
 * GL7b (GALAXY-LIFE 20.7): the tide is made only up to `moments.fold` (the end of the last pass's stage), never past it; the keys are
 * few in the approach and then even to the fold (at most `TIDE.keys`, shared by both discs, their moments in `tide.keyF`); every ring
 * keeps ONE step size for the whole make, a multiple of 2M steps (M ticks cut the span), so every key, and every midpoint of a run with
 * twice the keys (`TIDE.refine` 2), falls on a whole step; between keys a number is a cubic through the keys either side (slopes
 * from parabolas through three keys, no rates stored), and at the last key the make also keeps each star's three rates
 * (`foldStart`), the end slope of the last stretch and the exact hand-over to THE FOLD.
 *
 * THE LIMIT (measured, see the report). This is the RESTRICTED problem: two heavy points on a fated path and massless stars. It is
 * Toomre's, and right for the passes, the tails, the bridge and the swing apart. It is NOT right once the visitor sinks into the
 * disc: an equal-mass point inside the disc, hung on a path that is not a free fall, flings most of the disc out (and a real
 * remnant is made by the stars pulling back, which a test star never does). `swingPath` says when that begins (`moments.reliable`,
 * the moment the hearts come within a mean disc radius after the last pass); read the tide up to there and the merger rule's own
 * remnant after it. The visitor's pull is softened wider than the own well (`TIDE.reach`, a galaxy is not a point).
 *
 * STEPS. Each ring takes its own step (stars never feel each other, so nothing ties them): `TIDE.perOrbit` steps to one of its
 * own turns, rounded up to a whole number a key interval can share (a multiple of 74, so a run with twice the keys has the
 * same steps and the same bytes at the shared keys). Inner rings turn about 9.5 times as fast as the outer.
 */
import { hash } from './rails';

export const TIDE = {
  G: 1,
  rings: 24,
  round: 64,
  /** Where the first ring is, as a share of the radius (the last ring is at 1). */
  inner: 0.2,
  /** Steps to one turn of a ring's own. */
  perOrbit: 12,
  /** The fewest steps any ring takes (the pass lasts only about a sixth of an outer turn, and must be stepped finely). */
  least: 780,
  /** The most keyframes (both ends included; the approach has few, the rest lie evenly to the fold). */
  keys: 56,
  /** 1 makes the keys; 2 adds a key at the midpoint of every interval (a finer run to measure the blend against: the same steps). */
  refine: 1,
  /** The approach's last key is the last tick, a multiple of 4, at which the hearts are still more than this many mean radii apart. */
  nearApart: 3,
  /** The softening, as a share of a disc's own radius (7.1 gives none; this is an estimate). */
  soft: 0.1,
  /** The softening of a heavy point as a VISITOR, as a share of its disc's radius: a galaxy's pull on a star it passes through is not
   * a point's (a point of 0.1 R flings every star of a disc it sinks into out to 8 radii); the own well (`soft`) stays 0.1. */
  reach: 0.5,
  /** How far, in radii, a kept displacement can reach. */
  span: 14,
};

export type TideDisc = { mass: number; radius: number; turn: 1 | -1; tilt: number; bearing: number; seed: number; stars?: boolean };
/** A moment `f` (0 to 1) to the two heavy points' places: x, y, z of A, then of B. */
export type TidePath = (f: number, out: Float64Array) => void;
/** A rider: an extra test particle through the same pass, at a place in disc `disc`'s own frame. */
export type TideRider = { disc: 0 | 1; x: number; y: number; z: number };

type Side = {
  disc: TideDisc;
  /** Stars (rings x round) then riders. */
  count: number;
  stars: number;
  /** Radii of the rings; each ring's start offset (radians). */
  ringR: Float64Array;
  ringOff: Float64Array;
  /** Per key and star: radius and height past the twin's (Int16, `scale`), and the angle past the twin's turning (Float32, unwrapped). */
  dr: Int16Array;
  dy: Int16Array;
  dpsi: Float32Array;
  /** At the last key, per star: how fast its radius, its turning and its height run past the twin's (per unit of time; GL8a's hand-over). */
  rate: Float32Array;
  /** Steps a track takes over the whole make (a multiple of 2M). */
  steps: Int32Array;
  /** Each star's starting angle. */
  theta0: Float64Array;
  /** The twin at each key: [key][track][3] = its radius, its turning so far (unwrapped, radians) and its height; tracks are the rings, then the riders. */
  twin: Float64Array;
  tracks: number;
  scale: number;
};
export type Tide = {
  length: number;
  /** The moment the make stops (the end of the last pass's stage); the tide holds its last key from here on. */
  fold: number;
  /** The key moments (0 to fold) and the ticks: the span is cut into `ticks` equal ticks, `approach` is the last tick of the approach. */
  keyF: Float64Array;
  ticks: number;
  approach: number;
  keys: number;
  rings: number;
  round: number;
  sides: [Side | null, Side | null];
  /** How many bytes the keyframes take. */
  bytes: number;
};

const TAU = Math.PI * 2;
const PLAN_SLICE = 2; // walks of the path in the key plan's search between two hand-backs (8 gave a 7.3 ms slice at slice 36 on the PC, alone; 2 keeps each under about 2)
const STEP_UNIT = 74; // GL7's step count was a multiple of this: the new steps are never longer than those were.

/** Rotate (x, y, z) about y so the angle atan2(z, x) grows by `a`. */
function rotY(x: number, z: number, a: number, out: number[], at: number): void {
  const c = Math.cos(a);
  const s = Math.sin(a);
  out[at] = x * c - z * s;
  out[at + 2] = x * s + z * c;
}

function soften(self: TideDisc, other: TideDisc, share: number = TIDE.soft): number {
  return share * (self.radius > 0 ? self.radius : other.radius);
}

/** Steps for a track whose orbit turns at horizontal radius `h` in the well of mass `m`, softened by `eps`, over `length`. */
function stepsFor(m: number, h: number, eps: number, length: number, fold: number, unit: number): number {
  const omega = Math.sqrt((TIDE.G * m) / Math.pow(h * h + eps * eps, 1.5));
  const raw = Math.max(TIDE.least, (length * omega * TIDE.perOrbit) / TAU);
  const old = STEP_UNIT * Math.max(1, Math.ceil(raw / STEP_UNIT)); // GL7's count for the whole length
  return unit * Math.max(1, Math.ceil((old * fold) / unit)); // the same step or shorter over 0..fold, a whole number of 2M
}

/** The key plan: M ticks over 0..fold, `a` the last tick (a multiple of 4) the hearts are still more than `nearApart` mean radii
 * apart (the path's own mean; looked for only on the way in: the walk stops at the first tick that is not apart), keys at ticks 0, a/4, a/2, 3a/4 and every tick from a to M; M the largest with at most `TIDE.keys` of them. Keys are in
 * half ticks (so 2 M of them make the span, and a twice-keys run can sit its midpoints on whole half ticks). */
function* planKeys(sep: (f: number) => number, fold: number, mean: number): Generator<number, { M: number; a: number; units: number[] }, void> {
  const build = (M: number): { a: number; units: number[] } => {
    let last = -1;
    for (let t = 0; t <= M; t += 1) {
      if (sep((fold * t) / M) > TIDE.nearApart * mean) last = t;
      else break;
    }
    const a = last < 0 ? 0 : Math.floor(last / 4) * 4;
    const ticks = new Set<number>([0, a / 4, a / 2, (3 * a) / 4]);
    for (let t = a; t <= M; t += 1) ticks.add(t);
    return { a, units: [...ticks].sort((x, y) => x - y).map((t) => 2 * t) };
  };
  let M = 4;
  for (let m = 400; m >= 4; m -= 1) {
    if (build(m).units.length <= TIDE.keys) { M = m; break; }
    // the search is some 300 walks of the path (30 ms in one go, the worst slice of GL7b's first make): hand the turn back every few
    if (m % PLAN_SLICE === 0) yield 0;
  }
  const { a, units } = build(M);
  if (TIDE.refine !== 2) return { M, a, units };
  const fine: number[] = [];
  for (let i = 0; i < units.length; i += 1) {
    fine.push(units[i]);
    if (i + 1 < units.length) fine.push((units[i] + units[i + 1]) / 2);
  }
  return { M, a, units: fine };
}

/** Own-frame inverse of Ry(bearing) . Rx(tilt): rotate a world vector into the disc's frame. */
function toOwn(d: TideDisc, x: number, y: number, z: number, out: number[]): void {
  const cb = Math.cos(d.bearing);
  const sb = Math.sin(d.bearing);
  // Ry(-bearing)
  const x1 = x * cb - z * sb;
  const z1 = x * sb + z * cb;
  // Rx(-tilt)
  const ct = Math.cos(d.tilt);
  const st = Math.sin(d.tilt);
  out[0] = x1;
  out[1] = y * ct + z1 * st;
  out[2] = -y * st + z1 * ct;
}

/**
 * Make the tide. A generator: it yields (the star-steps done so far) after every `perSlice` star-steps and returns the Tide.
 * `b.radius` 0 is a tearing (B is a hole: heavy point B, no disc); `b.mass` 0 is a lone disc; `stars` false gives a disc no test
 * stars. `length` is the event's length in the discs' own time; `fold` the moment the make stops (the end of the last pass's stage,
 * `swingPath(...).moments.fold`; 1 makes the whole event); `mean` the mean disc radius the PATH was built with (`swingPath(...).mean`:
 * the key plan's measure of "apart", never worked out from these discs, so a hole has no say). Both are required, with no default.
 * It asks `path` for no moment past `fold`.
 */
export function* makeTide(
  a: TideDisc,
  b: TideDisc,
  path: TidePath,
  length: number,
  perSlice: number,
  riders: readonly TideRider[],
  fold: number,
  mean: number,
): Generator<number, Tide, void> {
  const sep6 = new Float64Array(6);
  const sepOf = (f: number): number => {
    path(f, sep6);
    return Math.hypot(sep6[3] - sep6[0], sep6[4] - sep6[1], sep6[5] - sep6[2]);
  };
  const plan = yield* planKeys(sepOf, fold, mean);
  const K = plan.units.length;
  const twoM = 2 * plan.M;
  const keyF = new Float64Array(K);
  for (let k = 0; k < K; k += 1) keyF[k] = fold * (plan.units[k] / twoM);
  const discs: [TideDisc, TideDisc] = [a, b];
  const sides: [Side | null, Side | null] = [null, null];
  const slice = Math.max(1, Math.floor(perSlice));
  const state = { work: 0, done: 0 };
  const pos = new Float64Array(6);
  const own = [0, 0, 0];
  const tmp = [0, 0, 0];

  for (let side = 0 as 0 | 1; side < 2; side = (side + 1) as 0 | 1) {
    const self = discs[side];
    const other = discs[1 - side];
    if (side === 1 && b.radius === 0) continue;
    const wantStars = self.stars !== false;
    const mine = riders.filter((r) => r.disc === side);
    if (!wantStars && mine.length === 0) continue;
    const stars = wantStars ? TIDE.rings * TIDE.round : 0;
    const count = stars + mine.length;
    const tracks = (wantStars ? TIDE.rings : 0) + mine.length;
    const sd: Side = {
      disc: self,
      count,
      stars,
      ringR: new Float64Array(TIDE.rings),
      ringOff: new Float64Array(TIDE.rings),
      dr: new Int16Array(K * count),
      dy: new Int16Array(K * count),
      dpsi: new Float32Array(K * count),
      theta0: new Float64Array(count),
      twin: new Float64Array(K * tracks * 3),
      rate: new Float32Array(count * 3),
      steps: new Int32Array(tracks),
      tracks,
      scale: (self.radius * TIDE.span) / 32767,
    };
    sides[side] = sd;
    const epsSelf = soften(self, other);
    const epsOther = soften(other, self, TIDE.reach);
    const mSelf = self.mass;
    const mOther = other.mass;
    const G = TIDE.G;

    let track = 0;
    let starAt = 0;
    const jobs: { base: number[]; angles: number[]; start: number[]; track: number; star0: number }[] = [];
    if (wantStars) {
      for (let k = 0; k < TIDE.rings; k += 1) {
        const r = self.radius * (TIDE.inner + ((1 - TIDE.inner) * k) / (TIDE.rings - 1));
        sd.ringR[k] = r;
        sd.ringOff[k] = (hash(self.seed, k) / 4294967296) * TAU;
        const angles: number[] = [];
        for (let j = 0; j < TIDE.round; j += 1) angles.push(sd.ringOff[k] + (TAU * j) / TIDE.round);
        jobs.push({ base: [r, 0, 0], angles, start: angles, track, star0: starAt });
        track += 1;
        starAt += TIDE.round;
      }
    }
    for (const r of mine) {
      jobs.push({ base: [r.x, r.y, r.z], angles: [0], start: [Math.atan2(r.z, r.x)], track, star0: starAt });
      track += 1;
      starAt += 1;
    }

    for (const job of jobs) {
      const n = job.angles.length;
      const m = n + 1; // the last is the twin
      const x = new Float64Array(m);
      const y = new Float64Array(m);
      const z = new Float64Array(m);
      const vx = new Float64Array(m);
      const vy = new Float64Array(m);
      const vz = new Float64Array(m);
      const ax = new Float64Array(m);
      const ay = new Float64Array(m);
      const az = new Float64Array(m);
      const adv = new Float64Array(m); // how far each has turned about the heart so far (unwrapped)
      const last = new Float64Array(m);
      const [bx, by, bz] = job.base;
      const h0 = Math.hypot(bx, bz);
      const rho2 = h0 * h0 + by * by;
      const steps = stepsFor(mSelf, h0, epsSelf, length, fold, twoM);
      sd.steps[job.track] = steps;
      const perUnit = steps / twoM; // steps to half a tick: a whole number, so every key and every twice-keys midpoint is on a step
      const dt = (length * fold) / steps;
      const hdt = 0.5 * dt;
      // The speed of leapfrog's own exact circle: the discrete map then turns by 2 asin(omega dt / 2) a step and keeps the
      // radius to rounding (the formula speed omega r would leave an oval a few percent wide).
      const omega = Math.sqrt((G * mSelf) / Math.pow(rho2 + epsSelf * epsSelf, 1.5));
      const vc = (h0 * Math.sin(2 * Math.asin(Math.min(1, (omega * dt) / 2)))) / dt;
      for (let i = 0; i < m; i += 1) {
        const ang = i < n ? job.angles[i] : 0;
        rotY(bx, bz, ang, tmp, 0);
        x[i] = tmp[0];
        y[i] = by;
        z[i] = tmp[2];
        const hh = Math.hypot(x[i], z[i]) || 1;
        vx[i] = (-z[i] / hh) * vc * self.turn;
        vy[i] = 0;
        vz[i] = (x[i] / hh) * vc * self.turn;
      }
      let dx = 0;
      let dy = 0;
      let dz = 0;
      let D0 = 0;
      let dhx = 0;
      let dhy = 0;
      let dhz = 0;
      /** The other heart, in this disc's frame, at moment f: sets dx, dy, dz and the pull at the heart. */
      const visitor = (f: number): void => {
        path(f, pos);
        const rx = side === 0 ? pos[3] - pos[0] : pos[0] - pos[3];
        const ry = side === 0 ? pos[4] - pos[1] : pos[1] - pos[4];
        const rz = side === 0 ? pos[5] - pos[2] : pos[2] - pos[5];
        toOwn(self, rx, ry, rz, own);
        dx = own[0];
        dy = own[1];
        dz = own[2];
        D0 = Math.pow(dx * dx + dy * dy + dz * dz + epsOther * epsOther, 1.5);
        // the other heart's pull at this heart (to be taken off every star's)
        dhx = mOther === 0 ? 0 : (G * mOther * dx) / D0;
        dhy = mOther === 0 ? 0 : (G * mOther * dy) / D0;
        dhz = mOther === 0 ? 0 : (G * mOther * dz) / D0;
      };
      const accel = (): void => {
        for (let i = 0; i < m; i += 1) {
          const px = x[i];
          const py = y[i];
          const pz = z[i];
          const q2 = px * px + py * py + pz * pz + epsSelf * epsSelf;
          const q = q2 * Math.sqrt(q2);
          let gx = (-G * mSelf * px) / q;
          let gy = (-G * mSelf * py) / q;
          let gz = (-G * mSelf * pz) / q;
          // a star feels the two hearts and nothing else; the twin feels only its own
          if (i < n && mOther !== 0) {
            const ex = px - dx;
            const ey = py - dy;
            const ez = pz - dz;
            const e2 = ex * ex + ey * ey + ez * ez + epsOther * epsOther;
            const w = (-G * mOther) / (e2 * Math.sqrt(e2));
            gx += w * ex - dhx;
            gy += w * ey - dhy;
            gz += w * ez - dhz;
          }
          ax[i] = gx;
          ay[i] = gy;
          az[i] = gz;
        }
      };
      const lim = 32767;
      const clip = (q: number): number => Math.max(-lim, Math.min(lim, Math.round(q)));
      const keep = (key: number): void => {
        const tw = (key * sd.tracks + job.track) * 3;
        sd.twin[tw] = Math.hypot(x[n], z[n]);
        sd.twin[tw + 1] = adv[n];
        sd.twin[tw + 2] = y[n];
        for (let i = 0; i < n; i += 1) {
          const at = key * count + job.star0 + i;
          sd.dr[at] = clip((Math.hypot(x[i], z[i]) - sd.twin[tw]) / sd.scale);
          sd.dy[at] = clip((y[i] - y[n]) / sd.scale);
          sd.dpsi[at] = adv[i] - adv[n];
        }
        if (key === K - 1) {
          // the stepper's own speeds, at the last key: how fast the radius, the turning and the height run past the twin's
          const hn = Math.hypot(x[n], z[n]) || 1;
          const outN = (x[n] * vx[n] + z[n] * vz[n]) / hn;
          const turnN = (x[n] * vz[n] - z[n] * vx[n]) / (hn * hn);
          for (let i = 0; i < n; i += 1) {
            const hi = Math.hypot(x[i], z[i]) || 1;
            const at = (job.star0 + i) * 3;
            sd.rate[at] = (x[i] * vx[i] + z[i] * vz[i]) / hi - outN;
            sd.rate[at + 1] = (x[i] * vz[i] - z[i] * vx[i]) / (hi * hi) - turnN;
            sd.rate[at + 2] = vy[i] - vy[n];
          }
        }
      };
      for (let i = 0; i < m; i += 1) last[i] = Math.atan2(z[i], x[i]);
      for (let i = 0; i < n; i += 1) sd.theta0[job.star0 + i] = job.start[i];
      let nextKey = 1;
      visitor(0);
      accel();
      keep(0);
      for (let step = 0; step < steps; step += 1) {
        for (let i = 0; i < m; i += 1) {
          vx[i] += hdt * ax[i];
          vy[i] += hdt * ay[i];
          vz[i] += hdt * az[i];
          x[i] += dt * vx[i];
          y[i] += dt * vy[i];
          z[i] += dt * vz[i];
        }
        visitor(fold * ((step + 1) / steps));
        accel();
        for (let i = 0; i < m; i += 1) {
          vx[i] += hdt * ax[i];
          vy[i] += hdt * ay[i];
          vz[i] += hdt * az[i];
        }
        const isKey = nextKey < K && step + 1 === plan.units[nextKey] * perUnit;
        if (step % 2 === 1 || isKey) {
          // unwrap each one's turning about the heart (every second step, and at a key: under a radian each while a star keeps near its circle)
          for (let i = 0; i < m; i += 1) {
            const ang = Math.atan2(z[i], x[i]);
            let d = ang - last[i];
            if (d > Math.PI) d -= TAU;
            else if (d < -Math.PI) d += TAU;
            adv[i] += d;
            last[i] = ang;
          }
        }
        if (isKey) {
          keep(nextKey);
          nextKey += 1;
        }
        state.work += m;
        state.done += m;
        if (state.work >= slice) {
          state.work = 0;
          yield state.done;
        }
      }
    }
  }
  let bytes = 0;
  for (const s of sides) if (s) bytes += s.dr.byteLength + s.dy.byteLength + s.dpsi.byteLength + s.twin.byteLength + s.rate.byteLength;
  return { length, fold, keyF, ticks: plan.M, approach: plan.a, keys: K, rings: TIDE.rings, round: TIDE.round, sides, bytes };
}

/** Run a make to its end (a caller that does not slice). */
export function runTide(a: TideDisc, b: TideDisc, path: TidePath, length: number, riders: readonly TideRider[], fold: number, mean: number): Tide {
  const it = makeTide(a, b, path, length, 1e9, riders, fold, mean);
  for (;;) {
    const r = it.next();
    if (r.done) return r.value;
  }
}

/** The slope at the middle of three points (spaced `ha` before and `hb` after): the parabola through them. */
function par3(ya: number, yb: number, yc: number, ha: number, hb: number): number {
  return (-hb / (ha * (ha + hb))) * ya + ((hb - ha) / (ha * hb)) * yb + (ha / (hb * (ha + hb))) * yc;
}
/** The slope at the FIRST of three points (spaced `h0` then `h1`): the parabola through them. */
function parEnd(y0: number, y1: number, y2: number, h0: number, h1: number): number {
  return (-(2 * h0 + h1) / (h0 * (h0 + h1))) * y0 + ((h0 + h1) / (h0 * h1)) * y1 - (h0 / (h1 * (h0 + h1))) * y2;
}
/**
 * A number between keys `k0` and `k0 + 1` (weight `w`): a cubic through the two, whose slope at each key is that of the parabola through
 * that key and its neighbours (spacing may differ); at the first key the parabola through the first three, at the last the exact
 * slope `mEnd` (per moment) when it is known, else the parabola through the last three. `y` holds the values at keys k0-1 .. k0+2.
 */
function curve(y: Float64Array, t: Float64Array, kn: number, k0: number, w: number, mEnd: number): number {
  const H = t[k0 + 1] - t[k0];
  let m0: number;
  let m1: number;
  if (kn < 3) m0 = m1 = (y[2] - y[1]) / H;
  else {
    if (k0 > 0) m0 = par3(y[0], y[1], y[2], t[k0] - t[k0 - 1], H);
    else m0 = parEnd(y[1], y[2], y[3], H, t[2] - t[1]);
    if (k0 + 1 < kn - 1) m1 = par3(y[1], y[2], y[3], H, t[k0 + 2] - t[k0 + 1]);
    else if (Number.isFinite(mEnd)) m1 = mEnd;
    else m1 = -parEnd(y[2], y[1], y[0], H, t[k0] - t[k0 - 1]);
  }
  const u = w * w;
  const c = u * w;
  return (2 * c - 3 * u + 1) * y[1] + (c - 2 * u + w) * H * m0 + (-2 * c + 3 * u) * y[2] + (c - u) * H * m1;
}

const CH = new Float64Array(4);
/** Channel `c` of star `star` (0 the twin's radius, 1 the twin's height, 2 radius past the twin, 3 height past it, 4 angle past its turning) at keys k0-1 .. k0+2. */
function gather(s: Side, kn: number, star: number, track: number, k0: number, c: number): void {
  for (let q = 0; q < 4; q += 1) {
    const j = k0 - 1 + q;
    if (j < 0 || j >= kn) CH[q] = 0;
    else if (c < 2) CH[q] = s.twin[(j * s.tracks + track) * 3 + (c === 0 ? 0 : 2)];
    else if (c === 5) CH[q] = s.twin[(j * s.tracks + track) * 3 + 1]; // GL8a TIDE LINE: the twin's turning so far (unwrapped, radians)
    else if (c === 2) CH[q] = s.scale * s.dr[j * s.count + star];
    else if (c === 3) CH[q] = s.scale * s.dy[j * s.count + star];
    else CH[q] = s.dpsi[j * s.count + star];
  }
}

/** Where star `star` stands at moment (key `k0`, weight `w`) in the turned-back frame: polar offsets from its twin, each a cubic
 * through the keys either side (they run smoothly even for a star thrown out, which a Cartesian vector in this frame does not),
 * the radius never below 0, then set against where it started. Writes the displacement (turned back, from its starting place). */
function displacement(tide: Tide, s: Side, star: number, k0: number, w: number, out: number[] | Float64Array): void {
  const track = star >= s.stars ? (s.stars > 0 ? TIDE.rings : 0) + (star - s.stars) : Math.floor(star / TIDE.round);
  const kn = tide.keys;
  const t = tide.keyF;
  const len = tide.length;
  gather(s, kn, star, track, k0, 0);
  const rt = curve(CH, t, kn, k0, w, NaN);
  gather(s, kn, star, track, k0, 2);
  const dr = curve(CH, t, kn, k0, w, s.rate[star * 3] * len);
  gather(s, kn, star, track, k0, 3);
  const dyy = curve(CH, t, kn, k0, w, s.rate[star * 3 + 2] * len);
  gather(s, kn, star, track, k0, 4);
  const psi = curve(CH, t, kn, k0, w, s.rate[star * 3 + 1] * len);
  const rho = Math.max(0, rt + dr);
  const th = s.theta0[star];
  out[0] = rho * Math.cos(th + psi) - rt * Math.cos(th);
  out[1] = dyy;
  out[2] = rho * Math.sin(th + psi) - rt * Math.sin(th);
}

/** The kept displacement of star `star` (rings x round first, then riders) at key `key`, in the disc's own frame, turned back to its
 * starting angle. Zeros for a disc with nothing kept. */
export function keyOf(tide: Tide, disc: 0 | 1, key: number, star: number, out: number[] | Float64Array): number[] | Float64Array {
  const s = tide.sides[disc];
  if (!s || star >= s.count) {
    out[0] = out[1] = out[2] = 0;
    return out;
  }
  if (key >= tide.keys - 1) displacement(tide, s, star, tide.keys - 2, 1, out);
  else displacement(tide, s, star, key, 0, out);
  return out;
}

/** The star's whole place at a key, in the disc's own frame (not turned back): where it really is. */
export function placeOf(tide: Tide, disc: 0 | 1, key: number, star: number, out: number[] | Float64Array): number[] | Float64Array {
  const s = tide.sides[disc];
  if (!s || star >= s.count) {
    out[0] = out[1] = out[2] = 0;
    return out;
  }
  const track = star >= s.stars ? (s.stars > 0 ? TIDE.rings : 0) + (star - s.stars) : Math.floor(star / TIDE.round);
  const tw = (key * s.tracks + track) * 3;
  const at = key * s.count + star;
  const rho = s.twin[tw] + s.scale * s.dr[at];
  const ang = s.theta0[star] + s.dpsi[at] + s.twin[tw + 1];
  out[0] = rho * Math.cos(ang);
  out[1] = s.twin[tw + 2] + s.scale * s.dy[at];
  out[2] = rho * Math.sin(ang);
  return out;
}

/** The hand-over to THE FOLD (GL8a): star `star`'s place at the LAST key (as `placeOf`: x, y, z in its disc's own frame, out[0..2]) and
 * the three rates the stepper had there, per unit of time: how fast its radius runs past its undisturbed twin's (out[3]), its
 * turning past the twin's, in radians (out[4]) and its height past the twin's (out[5]). Writes 6 numbers; zeros for a disc with nothing kept. */
export function foldStart(tide: Tide, disc: 0 | 1, star: number, out: number[] | Float64Array): number[] | Float64Array {
  const s = tide.sides[disc];
  for (let i = 0; i < 6; i += 1) out[i] = 0;
  if (!s || star >= s.count) return out;
  placeOf(tide, disc, tide.keys - 1, star, out);
  out[3] = s.rate[star * 3];
  out[4] = s.rate[star * 3 + 1];
  out[5] = s.rate[star * 3 + 2];
  return out;
}

/** Which keys, and what weight: the moment held at `fold` (and 0), then the interval it lies in. */
function timeOf(tide: Tide, f: number): { k0: number; w: number } {
  const g = Math.min(tide.fold, Math.max(0, Number.isFinite(f) ? f : 0));
  const t = tide.keyF;
  let lo = 0;
  let hi = tide.keys - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (t[mid] <= g) lo = mid;
    else hi = mid - 1;
  }
  const w = Math.min(1, (g - t[lo]) / (t[lo + 1] - t[lo]));
  return { k0: lo, w };
}

/** The displacement of star `star` of disc `disc` (a ring star or a rider: index as in `keyOf`) at moment `f`, held at the last key past `fold`. */
export function starAt(tide: Tide, f: number, disc: 0 | 1, star: number, out: number[] | Float64Array): number[] | Float64Array {
  const s = tide.sides[disc];
  out[0] = out[1] = out[2] = 0;
  if (!s || star >= s.count) return out;
  const { k0, w } = timeOf(tide, f);
  displacement(tide, s, star, k0, w, out);
  return out;
}

/**
 * How far a still grain at (`radius`, `angle`) of disc `disc` has moved at moment `f`: the test star's place minus where the
 * same star is on its undisturbed (stepped) circle, turned back to its starting angle, so a lone disc reads 0 everywhere. Add it
 * to the grain's own place. `radius`, `angle` and `out` are in the disc's own frame (tilt and bearing undone). Past `fold` the last
 * key is held.
 * The four grid neighbours (two rings, two stars round) are blended, each a curve through the keys. Inside the first ring (0.2 of the
 * radius) the first ring's value fades to 0 at the heart; past the last ring the last ring's value is held. A disc with no
 * stars gives 0.
 */
export function tideAt(tide: Tide, f: number, disc: 0 | 1, radius: number, angle: number, out: number[] | Float64Array): number[] | Float64Array {
  out[0] = out[1] = out[2] = 0;
  const s = tide.sides[disc];
  if (!s || s.stars === 0) return out;
  const { k0, w } = timeOf(tide, f);
  const rf = Math.min(TIDE.rings - 1, Math.max(0, (radius - s.ringR[0]) / ((s.ringR[TIDE.rings - 1] - s.ringR[0]) / (TIDE.rings - 1))));
  const fade = radius < s.ringR[0] ? Math.max(0, radius / s.ringR[0]) : 1;
  const r0 = Math.min(TIDE.rings - 2, Math.floor(rf));
  const wr = rf - r0;
  const step = TAU / TIDE.round;
  const d = [0, 0, 0];
  for (let q = 0; q < 2; q += 1) {
    const ring = r0 + q;
    const wRing = q === 0 ? 1 - wr : wr;
    if (wRing === 0) continue;
    const u = (angle - s.ringOff[ring]) / step;
    const j0 = Math.floor(u);
    const wa = u - j0;
    for (let p = 0; p < 2; p += 1) {
      const j = (((j0 + p) % TIDE.round) + TIDE.round) % TIDE.round;
      const wStar = (p === 0 ? 1 - wa : wa) * wRing * fade;
      if (wStar === 0) continue;
      displacement(tide, s, ring * TIDE.round + j, k0, w, d);
      out[0] += wStar * d[0];
      out[1] += wStar * d[1];
      out[2] += wStar * d[2];
    }
  }
  return out;
}

/**
 * GL8a TIDE LINE (GALAXY-LIFE 20.9): a labelled star's REAL place at moment `f`, in its disc's own frame (x, y, z, heart at the origin),
 * between keys as at them: the curve through the keys for the twin's radius, its turning and its height, and for the star's own three
 * kept numbers, so x = rho cos(theta0 + psi + turning), z = rho sin(...), y = the twin's height + the star's, rho = max(0, the twin's
 * radius + the star's). At a key it is `placeOf`. Ring stars and riders both. Held at the last key past `fold`.
 */
export function starReal(tide: Tide, f: number, disc: 0 | 1, star: number, out: number[] | Float64Array): number[] | Float64Array {
  const s = tide.sides[disc];
  out[0] = out[1] = out[2] = 0;
  if (!s || star >= s.count) return out;
  const { k0, w } = timeOf(tide, f);
  const track = star >= s.stars ? (s.stars > 0 ? TIDE.rings : 0) + (star - s.stars) : Math.floor(star / TIDE.round);
  const kn = tide.keys;
  const t = tide.keyF;
  const len = tide.length;
  gather(s, kn, star, track, k0, 0);
  const rt = curve(CH, t, kn, k0, w, NaN);
  gather(s, kn, star, track, k0, 1);
  const yt = curve(CH, t, kn, k0, w, NaN);
  gather(s, kn, star, track, k0, 5);
  const turn = curve(CH, t, kn, k0, w, NaN);
  gather(s, kn, star, track, k0, 2);
  const dr = curve(CH, t, kn, k0, w, s.rate[star * 3] * len);
  gather(s, kn, star, track, k0, 3);
  const dyy = curve(CH, t, kn, k0, w, s.rate[star * 3 + 2] * len);
  gather(s, kn, star, track, k0, 4);
  const psi = curve(CH, t, kn, k0, w, s.rate[star * 3 + 1] * len);
  const rho = Math.max(0, rt + dr);
  const ang = s.theta0[star] + psi + turn;
  out[0] = rho * Math.cos(ang);
  out[1] = yt + dyy;
  out[2] = rho * Math.sin(ang);
  return out;
}

/**
 * GL8a TIDE LINE (GALAXY-LIFE 20.9): how far a grain at (`radius`, `angle`) has moved at moment `f`, as the picture really is: add it to
 * the grain's own place. `tideAt` turns every star's shift back by its own ring's turning, which keeps a quiet disc still but pulls a tail
 * apart ring by ring (each piece whirling at its ring's rate); this one does not. On each of its two rings the grain finds that ring's own
 * turning so far (its twin's, curved through the keys), takes the shift of the star that is really at its angle now (the one that started
 * at `angle - turning`: two neighbours round, each a curve through the keys, as `tideAt` takes it), turns that shift FORWARD by the same
 * turning, and blends the two rings. A grain is a place in the picture, not one star followed: the stars pass through it. Inside the
 * first ring and past the last, as `tideAt`. A disc with no stars gives 0. Nothing stored; the tide is not made again.
 */
export function tideReal(tide: Tide, f: number, disc: 0 | 1, radius: number, angle: number, out: number[] | Float64Array): number[] | Float64Array {
  out[0] = out[1] = out[2] = 0;
  const s = tide.sides[disc];
  if (!s || s.stars === 0) return out;
  const { k0, w } = timeOf(tide, f);
  const kn = tide.keys;
  const t = tide.keyF;
  const rf = Math.min(TIDE.rings - 1, Math.max(0, (radius - s.ringR[0]) / ((s.ringR[TIDE.rings - 1] - s.ringR[0]) / (TIDE.rings - 1))));
  const fade = radius < s.ringR[0] ? Math.max(0, radius / s.ringR[0]) : 1;
  const r0 = Math.min(TIDE.rings - 2, Math.floor(rf));
  const wr = rf - r0;
  const step = TAU / TIDE.round;
  const d = [0, 0, 0];
  for (let q = 0; q < 2; q += 1) {
    const ring = r0 + q;
    const wRing = q === 0 ? 1 - wr : wr;
    if (wRing === 0) continue;
    gather(s, kn, 0, ring, k0, 5);
    const turn = curve(CH, t, kn, k0, w, NaN);
    const u = (angle - turn - s.ringOff[ring]) / step;
    const j0 = Math.floor(u);
    const wa = u - j0;
    let sx = 0;
    let sy = 0;
    let sz = 0;
    for (let p = 0; p < 2; p += 1) {
      const j = (((j0 + p) % TIDE.round) + TIDE.round) % TIDE.round;
      const wStar = p === 0 ? 1 - wa : wa;
      if (wStar === 0) continue;
      displacement(tide, s, ring * TIDE.round + j, k0, w, d);
      sx += wStar * d[0];
      sy += wStar * d[1];
      sz += wStar * d[2];
    }
    const c = Math.cos(turn);
    const sn = Math.sin(turn);
    const wt = wRing * fade;
    out[0] += wt * (sx * c - sz * sn);
    out[1] += wt * sy;
    out[2] += wt * (sx * sn + sz * c);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------------
// GL8a TIDE LINE 2, BY FATE (GALAXY-LIFE 20.11). `tideReal` makes a grain a PLACE that stars race through at their ring's rate, which
// stretches along a tail into a shimmer. By fate a grain is tied to FIXED stars for the whole event (on each of its two rings, the star that
// started at `angle - T1`, T1 being that ring's turning from the start to `pass1`: two round, `tideAt`'s weights), and each star is drawn
// in a frame that turns with it only once it has been THROWN: spin = the ring's turning rate x (W1 x G1(f) + W2 x G2(f)).

/** A star's fate, and each ring's numbers, worked out once when the tide is made ready (2 bytes a star; nothing in the tide's store changes). */
export type Fate = {
  pass1: number;
  pass2: number;
  /** Per side: the stars' W1 and W2 (0 to 255 for 0 to 1; ring stars only, riders have none). */
  w1: [Uint8Array | null, Uint8Array | null];
  w2: [Uint8Array | null, Uint8Array | null];
  /** Per side, per ring: the ring's turning rate (radians a moment, signed), its turning from the start to `pass1`, and its quarter turn (moments). */
  omega: [Float64Array | null, Float64Array | null];
  t1: [Float64Array | null, Float64Array | null];
  quarter: [Float64Array | null, Float64Array | null];
  /**
   * GALAXY-LIFE 20.12, by spread: per side and per pair of neighbouring rings `r0`, how many stars the second ring's star index runs ahead of the
   * first's (`floor` of the angle gap in steps), and a table of cells (r0, first ring's star, which of the two second-ring stars): 1 where the
   * cell is SPLIT, that is where its four stars do not stay together (at the key nearest `apo`, or at the last key, the greatest distance
   * between any two of their fated shifts is more than `FATE.split` radii). A split grain takes ONE star whole (the heaviest of its four weights).
   */
  fl: [Int16Array | null, Int16Array | null];
  split: [Uint8Array | null, Uint8Array | null];
};

/**
 * GALAXY-LIFE 20.12 / 20.13. `split`: how far apart a grain's four stars may end up, in disc radii, before the grain takes one of them whole; it is
 * WITHDRAWN (20.13: a tail is a piece of the disc drawn out long, so every cell in it is far apart: stretched is not torn) and stays as a setting,
 * `splitOn` false, with its proof and plant. `thin`: a grain's LIGHT is (area still / area now of its cell)^power, never above 1, and a grain
 * under `least` is not drawn (20.13; the power was 0.5 and wiped the tails out with the speckle, so it is 0.2, chosen on the fold's sheet, 2026-12-22):
 * the speckle and strings of a blend of four stars that flew apart are cured by light, not by place.
 */
export const FATE = { split: 0.5, splitOn: false, thin: { power: 0.2, least: 0.08 } };

/** W's window: eased from 0 at ln 1.3 to 1 at ln 2 of how far a star is flung from its ring's radius (out or in). */
const FATE_LO = Math.log(1.3);
const FATE_HI = Math.log(2);
const fateEase = (x: number): number => {
  const s = Math.min(1, Math.max(0, (x - FATE_LO) / (FATE_HI - FATE_LO)));
  return s * s * (3 - 2 * s);
};

/** The turning-on: 0 until a quarter of the ring's own turn (`h`, in moments) before the pass `p`, then smooth, and exactly `t - p` from `h` after it. */
function turnOn(t: number, p: number, h: number): number {
  const u = Math.min(1, Math.max(0, (t - (p - h)) / (2 * h)));
  return u < 1 ? 2 * h * (u * u * u - (u * u * u * u) / 2) : t - p;
}

/**
 * Make the tide's fate table: each star's W1 (over the keys from `pass1` to `pass2`; to `fold` in a short event) and W2 (the second window's
 * fate less the first, where above 0), and each ring's turning rate, T1 and quarter turn. A generator (it yields the rings done), so no slice
 * is long; `fateOf` runs it through. Pure in the tide and the two pass moments.
 */
export function* fateSteps(tide: Tide, moments: { pass1: number; pass2: number; apo?: number }): Generator<number, Fate, void> {
  const { pass1, pass2 } = moments;
  const apo = moments.apo ?? 0.5 * (pass1 + pass2);
  const short = pass2 <= pass1 + 1e-9;
  const fate: Fate = { pass1, pass2: short ? pass1 : pass2, w1: [null, null], w2: [null, null], omega: [null, null], t1: [null, null], quarter: [null, null], fl: [null, null], split: [null, null] };
  const kn = tide.keys;
  const lastKey = tide.keyF[kn - 1];
  let done = 0;
  for (const side of [0, 1] as const) {
    const s = tide.sides[side];
    if (!s || s.stars === 0) continue;
    const w1 = new Uint8Array(s.stars);
    const w2 = new Uint8Array(s.stars);
    const omega = new Float64Array(TIDE.rings);
    const t1 = new Float64Array(TIDE.rings);
    const quarter = new Float64Array(TIDE.rings);
    const t = tide.keyF;
    // the keys of the first window (pass1 to pass2, or to the fold) and of the second (pass2 to the fold)
    const hi1 = short ? lastKey : pass2;
    const first: number[] = [];
    const second: number[] = [];
    for (let k = 0; k < kn; k += 1) {
      if (t[k] >= pass1 - 1e-12 && t[k] <= hi1 + 1e-12) first.push(k);
      if (!short && t[k] >= pass2 - 1e-12) second.push(k);
    }
    const { k0, w } = timeOf(tide, pass1);
    for (let ring = 0; ring < TIDE.rings; ring += 1) {
      omega[ring] = s.twin[((kn - 1) * s.tracks + ring) * 3 + 1] / lastKey;
      gather(s, kn, 0, ring, k0, 5);
      t1[ring] = curve(CH, t, kn, k0, w, NaN);
      quarter[ring] = Math.PI / 2 / Math.max(1e-12, Math.abs(omega[ring]));
      const rr = s.ringR[ring];
      for (let j = 0; j < TIDE.round; j += 1) {
        const star = ring * TIDE.round + j;
        let x1 = 0;
        let xf = 0;
        for (const k of first) {
          const rho = s.twin[(k * s.tracks + ring) * 3] + s.scale * s.dr[k * s.count + star];
          x1 = Math.max(x1, rho > 0 ? Math.abs(Math.log(rho / rr)) : Infinity);
        }
        for (const k of second) {
          const rho = s.twin[(k * s.tracks + ring) * 3] + s.scale * s.dr[k * s.count + star];
          xf = Math.max(xf, rho > 0 ? Math.abs(Math.log(rho / rr)) : Infinity);
        }
        const W1 = fateEase(x1);
        const Wf = short ? W1 : fateEase(xf);
        w1[star] = Math.round(W1 * 255);
        w2[star] = Wf > W1 ? Math.round((Wf - W1) * 255) : 0;
      }
      done += 1;
      if (ring % 4 === 3) yield done;
    }
    fate.w1[side] = w1;
    fate.w2[side] = w2;
    fate.omega[side] = omega;
    fate.t1[side] = t1;
    fate.quarter[side] = quarter;
    // 20.12: which cells are SPLIT. A cell is (r0, the first ring's star, which of the two second-ring stars): the second ring's star index
    // runs ahead of the first's by `fl` or `fl + 1`. Its four stars are split when, at the key nearest `apo` or at the last key, the greatest
    // distance between any two of their fated shifts is more than `FATE.split` radii.
    const step = TAU / TIDE.round;
    const fl = new Int16Array(TIDE.rings - 1);
    const split = new Uint8Array((TIDE.rings - 1) * TIDE.round * 2);
    let kA = 0;
    for (let k = 0; k < kn; k += 1) if (Math.abs(tide.keyF[k] - apo) < Math.abs(tide.keyF[kA] - apo)) kA = k;
    const moments2 = [tide.keyF[kA], lastKey];
    const radius = s.disc.radius;
    const sh = [new Float64Array(3), new Float64Array(3), new Float64Array(3), new Float64Array(3)];
    fate.fl[side] = fl;
    fate.split[side] = split;
    for (let r0 = 0; r0 < TIDE.rings - 1; r0 += 1) {
      fl[r0] = Math.floor((t1[r0] + s.ringOff[r0] - t1[r0 + 1] - s.ringOff[r0 + 1]) / step);
      for (let ja = 0; ja < TIDE.round; ja += 1) {
        for (let b = 0; b < 2; b += 1) {
          const jb = (((ja + fl[r0] + b) % TIDE.round) + TIDE.round) % TIDE.round;
          const stars = [r0 * TIDE.round + ja, r0 * TIDE.round + ((ja + 1) % TIDE.round), (r0 + 1) * TIDE.round + jb, (r0 + 1) * TIDE.round + ((jb + 1) % TIDE.round)];
          let far = 0;
          if (FATE.splitOn) for (const f of moments2) {
            for (let q = 0; q < 4; q += 1) starFated(tide, fate, f, side, stars[q], sh[q]);
            for (let p = 0; p < 4; p += 1) for (let q = p + 1; q < 4; q += 1) far = Math.max(far, Math.hypot(sh[p][0] - sh[q][0], sh[p][1] - sh[q][1], sh[p][2] - sh[q][2]));
          }
          split[(r0 * TIDE.round + ja) * 2 + b] = far > FATE.split * radius ? 1 : 0;
        }
      }
      if (r0 % 3 === 2) yield done;
    }
  }
  return fate;
}

/** The fate table, made in one go (a caller that does not slice). */
export function fateOf(tide: Tide, moments: { pass1: number; pass2: number; apo?: number }): Fate {
  const it = fateSteps(tide, moments);
  for (;;) {
    const r = it.next();
    if (r.done) return r.value;
  }
}

/** A star's fated shift at key interval (`k0`, `w`) and the clamped moment `g`, into `out`: where it is drawn less its own base place. */
function fatedShift(tide: Tide, fate: Fate, s: Side, side: 0 | 1, star: number, k0: number, w: number, g: number, out: number[] | Float64Array): void {
  const ring = Math.floor(star / TIDE.round);
  const kn = tide.keys;
  const t = tide.keyF;
  const len = tide.length;
  gather(s, kn, star, ring, k0, 2);
  const dr = curve(CH, t, kn, k0, w, s.rate[star * 3] * len);
  gather(s, kn, star, ring, k0, 3);
  const dyy = curve(CH, t, kn, k0, w, s.rate[star * 3 + 2] * len);
  gather(s, kn, star, ring, k0, 4);
  const psi = curve(CH, t, kn, k0, w, s.rate[star * 3 + 1] * len);
  const om = (fate.omega[side] as Float64Array)[ring];
  const h = (fate.quarter[side] as Float64Array)[ring];
  const W1 = (fate.w1[side] as Uint8Array)[star] / 255;
  const W2 = (fate.w2[side] as Uint8Array)[star] / 255;
  const spin = om * ((W1 > 0 ? W1 * turnOn(g, fate.pass1, h) : 0) + (W2 > 0 ? W2 * turnOn(g, fate.pass2, h) : 0));
  const rr = s.ringR[ring];
  const base = s.theta0[star] + (fate.t1[side] as Float64Array)[ring];
  const rho = Math.max(0, rr + dr);
  const ang = base + psi + spin;
  out[0] = rho * Math.cos(ang) - rr * Math.cos(base);
  out[1] = dyy;
  out[2] = rho * Math.sin(ang) - rr * Math.sin(base);
}

/**
 * GL8a TIDE LINE 2 (20.11): a labelled ring star's shift BY FATE at moment `f`: where it is drawn less its own base place (the ring's radius at
 * its starting angle plus its ring's T1). Drawn at its ring's radius plus its kept radius past its twin, its kept height, and the angle
 * (base + its kept angle past the twin + its spin). A lone disc reads 0; a star with both W 0 is `starAt`'s turned-back shift turned by its
 * ring's T1; a star with W1 1 is where it really is (`starReal`) from a quarter of its ring's turn after `pass1`. Zeros for a rider.
 */
export function starFated(tide: Tide, fate: Fate, f: number, disc: 0 | 1, star: number, out: number[] | Float64Array): number[] | Float64Array {
  out[0] = out[1] = out[2] = 0;
  const s = tide.sides[disc];
  if (!s || star >= s.stars || !fate.w1[disc]) return out;
  const { k0, w } = timeOf(tide, f);
  fatedShift(tide, fate, s, disc, star, k0, w, Math.min(tide.fold, Math.max(0, Number.isFinite(f) ? f : 0)), out);
  return out;
}

/**
 * A grain's four stars and weights (GALAXY-LIFE 20.11, `tideAt`'s weights, FIXED for the whole event), and whether its cell is SPLIT (20.12), into
 * the shared scratch `CELL`: [ring0, ring1, star a0, a1, b0, b1 (star indices), weights wa0, wa1, wb0, wb1 (fade applied), split (0 or 1)].
 */
const CELL = new Float64Array(11);
function cellOf(fate: Fate, s: Side, disc: 0 | 1, radius: number, angle: number): void {
  const rf = Math.min(TIDE.rings - 1, Math.max(0, (radius - s.ringR[0]) / ((s.ringR[TIDE.rings - 1] - s.ringR[0]) / (TIDE.rings - 1))));
  const fade = radius < s.ringR[0] ? Math.max(0, radius / s.ringR[0]) : 1;
  const r0 = Math.min(TIDE.rings - 2, Math.floor(rf));
  const wr = rf - r0;
  const step = TAU / TIDE.round;
  const t1 = fate.t1[disc] as Float64Array;
  const ua = (angle - t1[r0] - s.ringOff[r0]) / step;
  const ub = (angle - t1[r0 + 1] - s.ringOff[r0 + 1]) / step;
  const ja = Math.floor(ua);
  const jb = Math.floor(ub);
  const wa = ua - ja;
  const wb = ub - jb;
  const a0 = (((ja % TIDE.round) + TIDE.round) % TIDE.round);
  const b0 = (((jb % TIDE.round) + TIDE.round) % TIDE.round);
  CELL[0] = r0;
  CELL[1] = r0 + 1;
  CELL[2] = r0 * TIDE.round + a0;
  CELL[3] = r0 * TIDE.round + ((a0 + 1) % TIDE.round);
  CELL[4] = (r0 + 1) * TIDE.round + b0;
  CELL[5] = (r0 + 1) * TIDE.round + ((b0 + 1) % TIDE.round);
  CELL[6] = (1 - wr) * (1 - wa) * fade;
  CELL[7] = (1 - wr) * wa * fade;
  CELL[8] = wr * (1 - wb) * fade;
  CELL[9] = wr * wb * fade;
  const fl = (fate.fl[disc] as Int16Array)[r0];
  const which = Math.min(1, Math.max(0, jb - ja - fl));
  CELL[10] = (fate.split[disc] as Uint8Array)[(r0 * TIDE.round + a0) * 2 + which];
}

/** The area of a quadrilateral (corners in order, x then z, four pairs in `c`) as the sum of its two triangles' areas, EACH TAKEN WITHOUT SIGN (a folded cell does not cancel). */
function quadArea(c: ArrayLike<number>): number {
  const t1 = Math.abs((c[2] - c[0]) * (c[5] - c[1]) - (c[4] - c[0]) * (c[3] - c[1])) / 2;
  const t2 = Math.abs((c[4] - c[0]) * (c[7] - c[1]) - (c[6] - c[0]) * (c[5] - c[1])) / 2;
  return t1 + t2;
}

/**
 * GALAXY-LIFE 20.13: a grain's LIGHT from its cell, the four-cornered patch its four stars make (corners in order, x then z, in the disc's own
 * plane): (area still / area now)^`FATE.thin.power`, never above 1 (a cell that is no larger than it was is not dimmed), and 0 under
 * `FATE.thin.least` (the grain is not drawn). A cell with no area now is not thinner. Pure; `still` and `now` are 8 numbers each.
 */
export function thinLight(still: ArrayLike<number>, now: ArrayLike<number>): number {
  const a0 = quadArea(still);
  const a1 = quadArea(now);
  if (!(a1 > 0)) return 1;
  const l = Math.min(1, Math.pow(a0 / a1, FATE.thin.power));
  return l < FATE.thin.least ? 0 : l;
}

const SHIFT4 = new Float64Array(12);
const CELL_NOW = new Float64Array(8);
const CELL_STILL = new Float64Array(8);
/** GALAXY-LIFE 20.12: whether a grain at (`radius`, `angle`) is SPLIT (its four stars do not stay together, so it takes one star whole). */
export function grainSplit(tide: Tide, fate: Fate, disc: 0 | 1, radius: number, angle: number): boolean {
  const s = tide.sides[disc];
  if (!s || s.stars === 0 || !fate.w1[disc]) return false;
  cellOf(fate, s, disc, radius, angle);
  return CELL[10] === 1;
}

/**
 * GL8a TIDE LINE 2 (20.11, 20.13): how far a grain at (`radius`, `angle`) has moved at moment `f`, BY FATE: add it to the grain's own place. On each
 * of its two rings it is tied to the two stars that were really at its angle at the first pass (the star that started at `angle - T1`),
 * `tideAt`'s weights, FIXED for the whole event; it takes the weighted mean of those four stars' fated shifts. So it moves at the speed of stars,
 * and a quiet disc is still. Inside the first ring and past the last, as `tideAt`. A disc with no stars gives 0 and a light of 1.
 *
 * `out[3]` (give a four-long array to read it) is the grain's LIGHT (20.13): (area still / area now)^`FATE.thin.power` of its cell, the patch its
 * four stars make in the disc's own plane, never above 1, and 0 under `FATE.thin.least` (not drawn). A tail is a piece of the disc drawn out long,
 * and the blend of four stars that flew apart is a place no star is; stretched cells are made faint, not moved. (A grain whose cell is SPLIT, 20.12,
 * takes one star whole instead; `FATE.splitOn` is false: that rule is withdrawn and stays as a setting.)
 */
export function tideFated(tide: Tide, fate: Fate, f: number, disc: 0 | 1, radius: number, angle: number, out: number[] | Float64Array): number[] | Float64Array {
  out[0] = out[1] = out[2] = 0;
  out[3] = 1;
  const s = tide.sides[disc];
  if (!s || s.stars === 0 || !fate.w1[disc]) return out;
  const { k0, w } = timeOf(tide, f);
  const g = Math.min(tide.fold, Math.max(0, Number.isFinite(f) ? f : 0));
  cellOf(fate, s, disc, radius, angle);
  // the four stars' fated shifts, and the cell's light: its corners in order are the first ring's two stars, then the second ring's (reversed)
  const t1 = fate.t1[disc] as Float64Array;
  for (let q = 0; q < 4; q += 1) fatedShift(tide, fate, s, disc, CELL[2 + q], k0, w, g, SHIFT4.subarray(q * 3, q * 3 + 3));
  const corner = [0, 1, 3, 2];
  for (let c = 0; c < 4; c += 1) {
    const q = corner[c];
    const idx = CELL[2 + q];
    const ring = Math.floor(idx / TIDE.round);
    const base = s.theta0[idx] + t1[ring];
    const bx = s.ringR[ring] * Math.cos(base);
    const bz = s.ringR[ring] * Math.sin(base);
    CELL_STILL[c * 2] = bx;
    CELL_STILL[c * 2 + 1] = bz;
    CELL_NOW[c * 2] = bx + SHIFT4[q * 3];
    CELL_NOW[c * 2 + 1] = bz + SHIFT4[q * 3 + 2];
  }
  out[3] = thinLight(CELL_STILL, CELL_NOW);
  if (CELL[10] === 1) {
    // (20.12, withdrawn, a setting) one star whole: the heaviest weight, a tie to the lower star index; inside the first ring it fades as the blend does
    let best = 2;
    for (const q of [3, 4, 5]) {
      if (CELL[q + 4] > CELL[best + 4] || (CELL[q + 4] === CELL[best + 4] && CELL[q] < CELL[best])) best = q;
    }
    if (CELL[best + 4] > 0) {
      const fade = radius < s.ringR[0] ? Math.max(0, radius / s.ringR[0]) : 1;
      out[0] = SHIFT4[(best - 2) * 3] * fade;
      out[1] = SHIFT4[(best - 2) * 3 + 1] * fade;
      out[2] = SHIFT4[(best - 2) * 3 + 2] * fade;
    }
    return out;
  }
  for (let q = 0; q < 4; q += 1) {
    const wStar = CELL[6 + q];
    if (wStar === 0) continue;
    out[0] += wStar * SHIFT4[q * 3];
    out[1] += wStar * SHIFT4[q * 3 + 1];
    out[2] += wStar * SHIFT4[q * 3 + 2];
  }
  return out;
}

/** A rider's displacement at moment `f` (its own twin, read as a test star is): add it to the rider's dealt place. */
export function riderAt(tide: Tide, f: number, disc: 0 | 1, index: number, out: number[] | Float64Array): number[] | Float64Array {
  const s = tide.sides[disc];
  out[0] = out[1] = out[2] = 0;
  if (!s || s.stars + index >= s.count) return out;
  return starAt(tide, f, disc, s.stars + index, out);
}

// ---------------------------------------------------------------------------------------------------------------------------
// The default path.

/** Stage lengths in minutes (copied from the stage table, never imported): the shares of an event. */
const LONG = { approach: 100, first: 40, tails: 100, second: 30, one: 210 };
const SHORT = { approach: 60, first: 30, one: 150 };

export type SwingOpts = {
  a: { mass: number; radius: number };
  b: { mass: number; radius: number };
  /** The way B goes round A: 1 is the way the angle grows (a disc with `turn` 1 turns WITH the pass). */
  sense: 1 | -1;
  form?: 'long' | 'short';
  /** The first pass's closest gap, in mean disc radii (default 1.5). */
  gap?: number;
  /** How far apart they swing between the passes, in disc widths (default 3). */
  apart?: number;
};
export type Swing = {
  path: TidePath;
  length: number;
  /** The mean disc radius the path was built with, (a.radius + b.radius) / 2: hand it to the make beside `fold`. */
  mean: number;
  /** The moments the path was built on, the closest gap and the farthest, the period of its swing, and the long way round. */
  moments: { pass1: number; apo: number; pass2: number; meet: number; /** the hearts come within a mean disc radius after the last pass: the tide is trustworthy before this */ reliable: number; /** where the last pass's stage ends in the stage table: the tide is made to here, and holds its last key after it */ fold: number };
  gap: number;
  farthest: number;
  period: number;
};

function kepler(M: number, e: number): number {
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 8; i += 1) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

/**
 * The default fated path: the two heavy points swing past each other (first pass), apart to about `apart` disc widths, back
 * (second pass) and meet; the LONG form has all four, the SHORT only the pass and the meeting. The shapes are two-body arcs
 * (Kepler) of the summed mass, so the speed near a pass is the two-body speed at that gap (a bound pass, a little under the
 * parabolic one); the time between is bent a little so the shares of the stage table hold. Before the first pass the time is
 * stretched (it starts at rest at the far end, and meets the pass at the two-body speed); after the last pass the gap closes
 * to 0 at the meeting as a smooth spiral. Both heavy points sit on the line through the barycentre.
 */
export function swingPath(opts: SwingOpts): Swing {
  const { a, b, sense } = opts;
  const long = (opts.form ?? 'long') === 'long';
  const mean = (a.radius + b.radius) / 2;
  const q = (opts.gap ?? 1.5) * mean;
  const Q = Math.max((opts.apart ?? 3) * 2 * mean, q * 1.5);
  const mu = TIDE.G * (a.mass + b.mass);
  const sma = (q + Q) / 2;
  const e = (Q - q) / (Q + q);
  const P = TAU * Math.sqrt((sma * sma * sma) / mu);
  const total = long ? LONG.approach + LONG.first + LONG.tails + LONG.second + LONG.one : SHORT.approach + SHORT.first + SHORT.one;
  const f1 = long ? (LONG.approach + LONG.first / 2) / total : (SHORT.approach + SHORT.first / 2) / total;
  const fa = long ? (LONG.approach + LONG.first + LONG.tails / 2) / total : f1;
  const f2 = long ? (LONG.approach + LONG.first + LONG.tails + LONG.second / 2) / total : f1;
  const oneFrom = long ? (LONG.approach + LONG.first + LONG.tails + LONG.second) / total : (SHORT.approach + SHORT.first) / total;
  const fm = oneFrom + 0.52 * (1 - oneFrom);
  // The event's length: the swing's own period sets it where there are two passes; else the approach takes 0.5625 of a half period's lead.
  const T = long ? P / (f2 - f1) : P / 2 / (0.5625 * f1);
  const half = P / 2;
  const t1 = f1 * T;
  // Before the pass: tau (time from the closest gap) = -half + c1 t + c2 t^2, with tau(t1) = 0 and tau'(t1) = 1.
  const ratio = half / t1;
  const quad = ratio > 0.5 && ratio < 1;
  const c2 = quad ? (1 - ratio) / t1 : 0;
  const c1 = quad ? 2 * ratio - 1 : ratio;
  const vPass = Math.sqrt((mu * (1 + e)) / q);
  const omegaPass = vPass / q;
  const lastPass = long ? f2 : f1;
  const span = (fm - lastPass) * T;
  const Phi = Math.min(5 * Math.PI, Math.max(Math.PI, (omegaPass * span) / 2));
  const fA = -b.mass / (a.mass + b.mass);
  const fB = a.mass / (a.mass + b.mass);
  const rel = (f: number, out: number[]): void => {
    let r: number;
    let ang: number;
    if (f >= fm) {
      r = 0;
      ang = 0;
    } else if (f > lastPass) {
      const x = (f - lastPass) / (fm - lastPass);
      r = q * (1 - x) * (1 - x) * (1 + 2 * x);
      ang = sense * (long ? 2 * Math.PI : 0) + sense * Phi * (1 - (1 - x) * (1 - x));
    } else {
      let tau: number;
      if (f <= f1) {
        const t = f * T;
        tau = quad ? -half + c1 * t + c2 * t * t : -half * (1 - f / f1);
      } else if (f <= fa) tau = (half * (f - f1)) / (fa - f1);
      else tau = half + (half * (f - fa)) / (f2 - fa);
      const E = kepler((TAU * tau) / P, e);
      r = sma * (1 - e * Math.cos(E));
      ang = sense * 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
    }
    out[0] = r * Math.cos(ang);
    out[1] = r * Math.sin(ang);
  };
  const v = [0, 0];
  const path: TidePath = (f, out) => {
    rel(Math.min(1, Math.max(0, Number.isFinite(f) ? f : 0)), v);
    // the relative vector lies in x-z (y up)
    out[0] = fA * v[0];
    out[1] = 0;
    out[2] = fA * v[1];
    out[3] = fB * v[0];
    out[4] = 0;
    out[5] = fB * v[1];
  };
  // where the closing spiral first comes within one mean radius (r(x) falls from q to 0): bisect
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i += 1) {
    const x = (lo + hi) / 2;
    if (q * (1 - x) * (1 - x) * (1 + 2 * x) > mean) lo = x;
    else hi = x;
  }
  const reliable = lastPass + ((lo + hi) / 2) * (fm - lastPass);
  return { path, length: T, mean, moments: { pass1: f1, apo: fa, pass2: f2, meet: fm, reliable, fold: oneFrom }, gap: q, farthest: Q, period: P };
}
