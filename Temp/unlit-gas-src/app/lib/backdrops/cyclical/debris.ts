import { G } from '../starfieldplus/powers';
import { addBody, indexOf, setBody, HOLE, PLANET, type BodyInit, type MergeEvent, type World } from './nbody';

/**
 * PORTABLE: DEBRIS (SPEC-starfield-3.md, "Crashes keep mass": slow ones merge, fast ones throw debris that keeps gravity
 * and can fall into rings or gather into moons; the GRAVITY lane, 2026-12-07). Pure: `shed` takes two colliding bodies
 * and returns what is left (a remnant and fragments) as plain `BodyInit`s; nothing touches a world, nothing is random.
 *
 * - **Fast** means the bodies meet faster than `DEBRIS_RATIO` times the escape speed of the pair at the moment they touch
 *   (`sqrt(2 G M / (r1 + r2))`: a body falling in from far away meets at about that). Slower than that, or when either is a
 *   black hole (it swallows), the result is one merged body exactly as nbody's merge makes it, and no fragments.
 * - **Fast**: the lighter body shatters. A share `q` of it (0.3 at the threshold, more the faster, all of it at the most) becomes
 *   `DEBRIS_COUNT` equal fragments (kind PLANET) on a ring round the remnant, each moving prograde about the collision's
 *   orbital axis at the circular speed there plus an outward part that grows along the ring from 0 to `DEBRIS_OUT`
 *   circular speeds: the first fragments are bound, the last ones fly away (the outward part past 1 escapes).
 * - **Exact**: the total mass is `m1 + m2` (to rounding), and the remnant's place and velocity are set so the centre of
 *   mass and the total momentum are the two bodies' (to rounding).
 */

export const DEBRIS_RATIO = 1.5;
export const DEBRIS_COUNT = 12;
/** The outward speed of the last fragment, in circular speeds. */
export const DEBRIS_OUT = 1.3;
/** The ring's radius, in remnant plus fragment radii. */
export const DEBRIS_GAP = 2.5;

/** Two bodies at the moment they touch (a BodyInit each: mass, radius, place, velocity, kind, tag). */
export type Collision = { a: BodyInit; b: BodyInit };

export type Shed = {
  /** True when the collision was fast enough to throw debris. */
  fast: boolean;
  /** The relative speed over the pair's escape speed (0 when the radii sum to nothing). */
  ratio: number;
  remnant: BodyInit;
  fragments: BodyInit[];
};

type V = [number, number, number];
const unit = (v: V): V | null => {
  const n = Math.hypot(v[0], v[1], v[2]);
  return n > 1e-300 ? [v[0] / n, v[1] / n, v[2] / n] : null;
};
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * What the collision leaves. `options.g` is the world's G (default the universe's), `options.soft` its softening,
 * `options.count` the number of fragments, `options.ratio` the fast threshold.
 */
export function shed(c: Collision, options: { g?: number; soft?: number; count?: number; ratio?: number } = {}): Shed {
  const g = options.g ?? G;
  const soft = options.soft ?? 0.05;
  const count = Math.max(1, Math.floor(options.count ?? DEBRIS_COUNT));
  const threshold = options.ratio ?? DEBRIS_RATIO;
  const { a, b } = c;
  const [ra, rb] = [a.r ?? 0.5, b.r ?? 0.5];
  const [va, vb]: [V, V] = [
    [a.vx ?? 0, a.vy ?? 0, a.vz ?? 0],
    [b.vx ?? 0, b.vy ?? 0, b.vz ?? 0],
  ];
  const M = a.m + b.m;
  const heavy = a.m >= b.m ? a : b;
  const light = heavy === a ? b : a;
  const [rh, rl] = heavy === a ? [ra, rb] : [rb, ra];
  const share = M > 0 ? b.m / M : 0.5;
  const cm: V = [a.x + (b.x - a.x) * share, a.y + (b.y - a.y) * share, a.z + (b.z - a.z) * share];
  const vcm: V = M > 0 ? [(va[0] * a.m + vb[0] * b.m) / M, (va[1] * a.m + vb[1] * b.m) / M, (va[2] * a.m + vb[2] * b.m) / M] : [va[0], va[1], va[2]];
  const hole = a.kind === HOLE || b.kind === HOLE;
  const rel: V = [vb[0] - va[0], vb[1] - va[1], vb[2] - va[2]];
  const speed = Math.hypot(rel[0], rel[1], rel[2]);
  const reach = ra + rb;
  const ratio = reach > 0 && M > 0 ? speed / Math.sqrt((2 * g * M) / reach) : 0;
  const mergedR = hole ? Math.max(ra, rb) * Math.cbrt(M / Math.max(1e-12, Math.max(a.m, b.m))) : Math.cbrt(ra ** 3 + rb ** 3);
  const merged: BodyInit = { kind: hole ? HOLE : heavy.kind, x: cm[0], y: cm[1], z: cm[2], vx: vcm[0], vy: vcm[1], vz: vcm[2], m: M, r: mergedR, tag: heavy.tag };
  if (hole || !(ratio > threshold) || !(light.m > 0)) return { fast: false, ratio, remnant: merged, fragments: [] };

  const q = Math.min(1, Math.max(0.3, 0.3 + 0.35 * (ratio / threshold - 1)));
  const debris = q * light.m;
  const mRem = M - debris;
  const rRem = Math.cbrt(rh ** 3 + rl ** 3 * (1 - q));
  const rFrag = rl * Math.cbrt(q / count);
  const rho = (rRem + rFrag) * DEBRIS_GAP + 1e-3;
  const fm = debris / count;
  const sep: V = [b.x - a.x, b.y - a.y, b.z - a.z];
  // The collision's orbital axis: across the relative velocity and the separation; failing that (a head-on) z, or x.
  const axis = unit(cross(rel, sep)) ?? unit(cross(rel, [0, 0, 1])) ?? unit(cross(rel, [1, 0, 0])) ?? [0, 0, 1];
  const u1 = unit(cross(axis, Math.abs(axis[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])) as V;
  const u2 = cross(axis, u1);
  const vc = Math.sqrt((g * mRem * rho * rho) / Math.pow(rho * rho + soft * soft, 1.5));
  const offs: V[] = [];
  const ws: V[] = [];
  let sox = 0;
  let soy = 0;
  let soz = 0;
  let swx = 0;
  let swy = 0;
  let swz = 0;
  for (let k = 0; k < count; k += 1) {
    const th = (2 * Math.PI * k) / count;
    const lift = 0.25 * Math.sin(2.4 * k);
    const d = unit([Math.cos(th) * u1[0] + Math.sin(th) * u2[0] + lift * axis[0], Math.cos(th) * u1[1] + Math.sin(th) * u2[1] + lift * axis[1], Math.cos(th) * u1[2] + Math.sin(th) * u2[2] + lift * axis[2]]) as V;
    const t = unit(cross(axis, d)) as V;
    const beta = count > 1 ? (DEBRIS_OUT * k) / (count - 1) : 0;
    const off: V = [d[0] * rho, d[1] * rho, d[2] * rho];
    const w: V = [vc * (t[0] + beta * d[0]), vc * (t[1] + beta * d[1]), vc * (t[2] + beta * d[2])];
    offs.push(off);
    ws.push(w);
    sox += fm * off[0];
    soy += fm * off[1];
    soz += fm * off[2];
    swx += fm * w[0];
    swy += fm * w[1];
    swz += fm * w[2];
  }
  const rx = cm[0] - sox / M;
  const ry = cm[1] - soy / M;
  const rz = cm[2] - soz / M;
  const rvx = vcm[0] - swx / M;
  const rvy = vcm[1] - swy / M;
  const rvz = vcm[2] - swz / M;
  const remnant: BodyInit = { kind: heavy.kind, x: rx, y: ry, z: rz, vx: rvx, vy: rvy, vz: rvz, m: mRem, r: rRem, tag: heavy.tag };
  const fragments: BodyInit[] = offs.map((off, k) => ({ kind: PLANET, x: rx + off[0], y: ry + off[1], z: rz + off[2], vx: rvx + ws[k][0], vy: rvy + ws[k][1], vz: rvz + ws[k][2], m: fm, r: rFrag, tag: light.tag }));
  return { fast: true, ratio, remnant, fragments };
}

/**
 * Turns a merge that nbody just made into a shed one, if it was fast: the merged body becomes the remnant and the
 * fragments are added. Call it right after the step that made `e` (from `takeEvents`), before the world moves on. The
 * pieces' radii and the line they met along are rebuilt from the event (volumes split by mass; `dir` is the line the two
 * met along, default the merged body's heading, else +x), so a rare merge whose true line differs gets a debris ring
 * turned a little: mass, momentum and the centre of mass are exact whatever `dir` is. Returns the new ids, or null when
 * the merge stands (slow, a black hole, or the body is gone).
 */
export function applyShed(w: World, e: MergeEvent, dir?: readonly [number, number, number]): { added: number[]; result: Shed } | null {
  const i = indexOf(w, e.id);
  if (i < 0 || e.kind === HOLE || e.eatenKind === HOLE) return null;
  const M = w.m[i];
  const me = e.eatenMass;
  const mk = M - me;
  if (!(mk > 0) || !(me > 0)) return null;
  const n = unit(dir ? [dir[0], dir[1], dir[2]] : [e.vx, e.vy, e.vz]) ?? [1, 0, 0];
  const r = w.r[i];
  const rk = r * Math.cbrt(mk / M);
  const re = r * Math.cbrt(me / M);
  const touch = rk + re;
  const s = e.speed;
  // They approach along n: the keeper ahead of the eaten on n's side, the eaten coming at it.
  const a: BodyInit = { kind: e.kind, m: mk, r: rk, tag: w.tag[i], x: e.x - (me / M) * touch * n[0], y: e.y - (me / M) * touch * n[1], z: e.z - (me / M) * touch * n[2], vx: e.vx + (me / M) * s * n[0], vy: e.vy + (me / M) * s * n[1], vz: e.vz + (me / M) * s * n[2] };
  const b: BodyInit = { kind: e.eatenKind, m: me, r: re, tag: e.eatenTag, x: e.x + (mk / M) * touch * n[0], y: e.y + (mk / M) * touch * n[1], z: e.z + (mk / M) * touch * n[2], vx: e.vx - (mk / M) * s * n[0], vy: e.vy - (mk / M) * s * n[1], vz: e.vz - (mk / M) * s * n[2] };
  const result = shed({ a, b }, { g: w.g, soft: w.soft });
  if (!result.fast) return null;
  const k = result.remnant;
  setBody(w, e.id, { kind: k.kind, x: k.x, y: k.y, z: k.z, vx: k.vx, vy: k.vy, vz: k.vz, m: k.m, r: k.r, tag: k.tag });
  return { added: result.fragments.map((f) => addBody(w, f)), result };
}
