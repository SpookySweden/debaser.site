import { addBody, predictPath, setBody, HOLE, PLANET, SUN, type BodyInit, type Path, type World } from './nbody';

/**
 * PORTABLE: TOOLS (CYCLICAL OMEGA's SANDBOX body tools, SPEC-starfield-3.md "What Luke will see", TOOLS; the GRAVITY
 * lane, 2026-12-07). What a press does to an nbody `World`, as pure functions: no DOM, no engine, no random numbers, and
 * the arguments (`at`, `drag`) are only read. Nothing here steps the world; CYCLICAL's sandbox.ts calls these on a press
 * and `advance` does the flying.
 *
 * - STAR / PLANET / HOLE add a body. A PLANET with no drag is put on a circular orbit round the strongest pull near it;
 *   with a drag, the drag is the throw (velocity = drag x `THROW_SCALE`), for all three.
 * - WELL adds a heavy, tiny, invisible-mass well. It differs from HOLE in one way: a HOLE swallows everything within
 *   `holeReach` times its radius (a wide mouth), a WELL has almost no radius, so only a body that falls right into its
 *   centre merges with it; everything else orbits it. It is marked by `tag = WELL_TAG` so the drawing can leave it unseen.
 * - NOVA bursts the body nearest the press: it keeps `NOVA_REMNANT` of its mass and sheds the rest as `NOVA_FRAGMENTS`
 *   fragments that fly outward. The remnant's velocity is set so the total momentum is exactly what it was.
 * - MOVE sets the nearest body's velocity from the drag (no drag: nothing changes).
 */

export type BodyTool = 'STAR' | 'PLANET' | 'HOLE' | 'WELL' | 'NOVA' | 'MOVE';
export type Vec3 = readonly [number, number, number];

/** What a STAR, PLANET, HOLE and WELL are (the numbers STARFIELDPLUS's sandbox uses for its own, plus the well's 45). */
export const STAR_BODY = { kind: SUN, m: 1.6, r: 0.8 } as const;
export const PLANET_BODY = { kind: PLANET, m: 0.06, r: 0.3 } as const;
export const HOLE_BODY = { kind: HOLE, m: 25, r: 1.2 } as const;
export const WELL_BODY = { kind: SUN, m: 45, r: 0.02 } as const;
/** The tag a WELL carries: the drawing leaves tag -1 bodies unseen. */
export const WELL_TAG = -1;
/** Velocity (units per second) for each unit of drag length: a drag of 3 units throws at 3, about a sun's circular speed at 3 units. */
export const THROW_SCALE = 1;
/** A nova leaves this share of the mass behind and sheds the rest. */
export const NOVA_REMNANT = 0.3;
export const NOVA_FRAGMENTS = 8;
/** Fragments leave at this multiple of the escape speed (so every one flies away from a lone star). */
export const NOVA_KICK = 1.1;

const nearest = (w: World, at: Vec3): number => {
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < w.n; i += 1) {
    const d = (w.x[i] - at[0]) ** 2 + (w.y[i] - at[1]) ** 2 + (w.z[i] - at[2]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
};

/** The index of the body pulling hardest at `at` (softened, as the world pulls); -1 in an empty world. */
export function strongest(w: World, at: Vec3): number {
  let best = -1;
  let bestPull = 0;
  const e2 = w.soft * w.soft;
  for (let i = 0; i < w.n; i += 1) {
    const d2 = (w.x[i] - at[0]) ** 2 + (w.y[i] - at[1]) ** 2 + (w.z[i] - at[2]) ** 2;
    const pull = w.m[i] / (d2 + e2);
    if (pull > bestPull) {
      bestPull = pull;
      best = i;
    }
  }
  return best;
}

/** The velocity of a circular orbit at `at` round body `i` (its own velocity added), in the plane across z (across x when above or below it). */
function circular(w: World, i: number, at: Vec3, m: number): [number, number, number] {
  const dx = at[0] - w.x[i];
  const dy = at[1] - w.y[i];
  const dz = at[2] - w.z[i];
  const d2 = dx * dx + dy * dy + dz * dz;
  const d = Math.sqrt(d2);
  if (!(d > 0)) return [w.vx[i], w.vy[i], w.vz[i]];
  // Speed of a circle under the softened pull, the pair's total mass (so the pair's own separation, not just the planet round a fixed sun, goes round).
  const e2 = w.soft * w.soft;
  const speed = Math.sqrt((w.g * (w.m[i] + m) * d2) / Math.pow(d2 + e2, 1.5));
  // The orbit's turning axis: z, unless the body is straight above or below.
  let ax = 0;
  const ay = 0;
  let az = 1;
  if (Math.abs(dz) > 0.999 * d) {
    ax = 1;
    az = 0;
  }
  // tangent = axis x separation
  let tx = ay * dz - az * dy;
  let ty = az * dx - ax * dz;
  let tz = ax * dy - ay * dx;
  const tn = Math.hypot(tx, ty, tz);
  tx /= tn;
  ty /= tn;
  tz /= tn;
  return [w.vx[i] + tx * speed, w.vy[i] + ty * speed, w.vz[i] + tz * speed];
}

const BODIES = { STAR: STAR_BODY, PLANET: PLANET_BODY, HOLE: HOLE_BODY, WELL: WELL_BODY } as const;

/**
 * The body a press makes (or, for NOVA and MOVE, the body it would act on, as it would be after: a MOVE's new velocity; a
 * nova's parent as it is). `drag` aims a throw (STAR, PLANET, HOLE). Never touches the world.
 */
export function toolBody(w: World, tool: BodyTool, at: Vec3, drag?: Vec3): BodyInit {
  if (tool === 'NOVA' || tool === 'MOVE') {
    const i = nearest(w, at);
    if (i < 0) return { kind: SUN, x: at[0], y: at[1], z: at[2], m: 0, r: 0 };
    const b: BodyInit = { kind: w.kind[i], x: w.x[i], y: w.y[i], z: w.z[i], vx: w.vx[i], vy: w.vy[i], vz: w.vz[i], m: w.m[i], r: w.r[i], tag: w.tag[i] };
    if (tool === 'MOVE' && drag) {
      b.vx = drag[0] * THROW_SCALE;
      b.vy = drag[1] * THROW_SCALE;
      b.vz = drag[2] * THROW_SCALE;
    }
    return b;
  }
  const base = BODIES[tool];
  const b: BodyInit = { kind: base.kind, x: at[0], y: at[1], z: at[2], vx: 0, vy: 0, vz: 0, m: base.m, r: base.r, tag: tool === 'WELL' ? WELL_TAG : 0 };
  if (drag) {
    b.vx = drag[0] * THROW_SCALE;
    b.vy = drag[1] * THROW_SCALE;
    b.vz = drag[2] * THROW_SCALE;
  } else if (tool === 'PLANET') {
    const i = strongest(w, at);
    if (i >= 0) {
      const v = circular(w, i, at, base.m);
      b.vx = v[0];
      b.vy = v[1];
      b.vz = v[2];
    }
  }
  return b;
}

/** A unit direction `k` of `n` spread evenly over the sphere (a golden spiral), turned by `turn` about z so no two bodies share a pattern. */
function spiral(k: number, n: number, turn: number): [number, number, number] {
  const z = 1 - (2 * (k + 0.5)) / n;
  const rho = Math.sqrt(Math.max(0, 1 - z * z));
  const a = k * 2.399963229728653 + turn;
  return [rho * Math.cos(a), rho * Math.sin(a), z];
}

/** Bursts body `i`: a remnant and `NOVA_FRAGMENTS` fragments, mass and momentum exactly kept. Returns the new ids. */
function nova(w: World, i: number): number[] {
  if (w.kind[i] === HOLE) return []; // a black hole does not burst
  const id = w.id[i];
  const m = w.m[i];
  const r = w.r[i];
  const rem = m * NOVA_REMNANT;
  const shed = m - rem;
  const fm = shed / NOVA_FRAGMENTS;
  const rRem = r * Math.cbrt(NOVA_REMNANT);
  const rFrag = r * Math.cbrt((1 - NOVA_REMNANT) / NOVA_FRAGMENTS);
  const gap = (rRem + rFrag) * 1.5 + 1e-3;
  const speed = NOVA_KICK * Math.sqrt((2 * w.g * m) / gap);
  const [px, py, pz, vx, vy, vz, kind, tag] = [w.x[i], w.y[i], w.z[i], w.vx[i], w.vy[i], w.vz[i], w.kind[i], w.tag[i]];
  let sx = 0;
  let sy = 0;
  let sz = 0;
  const frags: BodyInit[] = [];
  for (let k = 0; k < NOVA_FRAGMENTS; k += 1) {
    const d = spiral(k, NOVA_FRAGMENTS, id * 0.618);
    sx += fm * d[0] * speed;
    sy += fm * d[1] * speed;
    sz += fm * d[2] * speed;
    frags.push({ kind: PLANET, x: px + d[0] * gap, y: py + d[1] * gap, z: pz + d[2] * gap, vx: vx + d[0] * speed, vy: vy + d[1] * speed, vz: vz + d[2] * speed, m: fm, r: rFrag, tag });
  }
  // The remnant takes the opposite of the fragments' extra momentum, so the whole keeps the parent's.
  setBody(w, id, { m: rem, r: rRem, kind, vx: vx - sx / rem, vy: vy - sy / rem, vz: vz - sz / rem });
  return frags.map((f) => addBody(w, f));
}

/**
 * Does the tool's work on the world. `added` are new ids, `changed` ids of bodies that were altered (a MOVE's body, a
 * nova's remnant). NOVA and MOVE act on the body nearest `at`; in an empty world they do nothing.
 */
export function applyTool(w: World, tool: BodyTool, at: Vec3, drag?: Vec3): { added: number[]; changed: number[] } {
  if (tool === 'NOVA') {
    const i = nearest(w, at);
    if (i < 0) return { added: [], changed: [] };
    const id = w.id[i];
    const added = nova(w, i);
    return { added, changed: added.length > 0 ? [id] : [] };
  }
  if (tool === 'MOVE') {
    const i = nearest(w, at);
    if (i < 0 || !drag) return { added: [], changed: [] };
    const id = w.id[i];
    setBody(w, id, { vx: drag[0] * THROW_SCALE, vy: drag[1] * THROW_SCALE, vz: drag[2] * THROW_SCALE });
    return { added: [], changed: [id] };
  }
  return { added: [addBody(w, toolBody(w, tool, at, drag))], changed: [] };
}

/**
 * The dotted line of a press-and-drag: where the body `toolBody` makes would go for `seconds` of sim time, written to
 * `out` (x, y, z each; `options.every` steps between points) by nbody's `predictPath`, the same steps the flight takes.
 * Only STAR, PLANET, HOLE and WELL throw; NOVA and MOVE write nothing (`points` 0). The world is not touched.
 */
export function aimPath(w: World, tool: BodyTool, at: Vec3, drag: Vec3 | undefined, seconds: number, out: Float32Array | Float64Array, options: { every?: number } = {}): Path {
  if (tool === 'NOVA' || tool === 'MOVE') return { points: 0, hit: -1, thrownId: -1 };
  return predictPath(w, toolBody(w, tool, at, drag), seconds, out, options);
}
