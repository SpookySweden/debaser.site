/**
 * PORTABLE: CROWD's shared shapes (OMEGA-STRUCTURE CROWD.md, "The pieces"): a grain is a row in typed arrays, a puller is
 * `x, y, z, m, r`. Nothing here draws, and nothing is random. `./seed.ts` makes `Grains`, `./paths.ts` says where they are,
 * `./light.ts` moves the ones that have been disturbed.
 */

/** What a grain is. */
export const BELT = 0;
export const CLUMP = 1;
export const RING = 2;
export const COMET = 3;
export const WRECK = 4;

/** What circles a planet circles `PLANET_PULL` times its radius of mass, as the rails' own moons do (`universe.ts`). */
export const PLANET_PULL = 4;

/** Rows of grains on their set paths: `count` in use (the arrays may be longer). */
export type Grains = {
  count: number;
  /** What it goes round: -1 its system's sun, else the planet's index. */
  parent: Int16Array;
  /** Half its ellipse's long axis, and how stretched (0 round, 1 a straight line). */
  a: Float64Array;
  e: Float64Array;
  /** Its plane, six numbers a grain: `p` (x, y, z; from what it circles to the ellipse's near end) then `q` across. */
  plane: Float64Array;
  /** Where on it at time 0 (mean anomaly), and how fast round (radians a second). */
  m0: Float64Array;
  n: Float64Array;
  mass: Float64Array;
  /** Which colour (0 to 1), and the wave's level past which it shows (`./wave.ts`). */
  tone: Float32Array;
  threshold: Float32Array;
  kind: Uint8Array;
};

export function newGrains(room: number): Grains {
  return {
    count: 0,
    parent: new Int16Array(room),
    a: new Float64Array(room),
    e: new Float64Array(room),
    plane: new Float64Array(room * 6),
    m0: new Float64Array(room),
    n: new Float64Array(room),
    mass: new Float64Array(room),
    tone: new Float32Array(room),
    threshold: new Float32Array(room),
    kind: new Uint8Array(room),
  };
}

/** A copy of `g`, its arrays `room` long (at least its count). */
export function copyGrains(g: Grains, room = g.count): Grains {
  const n = g.count;
  const out = newGrains(Math.max(room, n));
  out.count = n;
  out.parent.set(g.parent.subarray(0, n));
  out.a.set(g.a.subarray(0, n));
  out.e.set(g.e.subarray(0, n));
  out.plane.set(g.plane.subarray(0, n * 6));
  out.m0.set(g.m0.subarray(0, n));
  out.n.set(g.n.subarray(0, n));
  out.mass.set(g.mass.subarray(0, n));
  out.tone.set(g.tone.subarray(0, n));
  out.threshold.set(g.threshold.subarray(0, n));
  out.kind.set(g.kind.subarray(0, n));
  return out;
}

/** What pulls grains, as it stands now: systems' suns, the heart, the small holes, HEAVY bodies, the gravity well. */
export type Pullers = {
  count: number;
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
  m: Float64Array;
  /** How far out it swallows a grain (a hole's reach, a body's radius; 0 never). */
  r: Float64Array;
  /** The system whose sun it is, or -1: a sun never wakes its own crowd. */
  key: Int32Array;
  /** 1: it wakes grains it comes near (a HEAVY body, a pushed sun, the well); 0: it only pulls. */
  wakes: Uint8Array;
  /** The mass of the grains it has eaten since `addPuller` (whoever owns the body takes it). */
  ate: Float64Array;
};

export function newPullers(room = 64): Pullers {
  return {
    count: 0,
    x: new Float64Array(room),
    y: new Float64Array(room),
    z: new Float64Array(room),
    m: new Float64Array(room),
    r: new Float64Array(room),
    key: new Int32Array(room),
    wakes: new Uint8Array(room),
    ate: new Float64Array(room),
  };
}

/** Adds a puller (the arrays grow as they must); empty the list with `count = 0`. Returns its place in the list. */
export function addPuller(p: Pullers, x: number, y: number, z: number, m: number, r: number, key = -1, wakes = false): number {
  const i = p.count;
  if (i >= p.x.length) {
    const room = i * 2 + 8;
    for (const name of ['x', 'y', 'z', 'm', 'r', 'ate'] as const) {
      const next = new Float64Array(room);
      next.set(p[name]);
      p[name] = next;
    }
    const key2 = new Int32Array(room);
    key2.set(p.key);
    p.key = key2;
    const wakes2 = new Uint8Array(room);
    wakes2.set(p.wakes);
    p.wakes = wakes2;
  }
  p.x[i] = x;
  p.y[i] = y;
  p.z[i] = z;
  p.m[i] = m;
  p.r[i] = r;
  p.key[i] = key;
  p.wakes[i] = wakes ? 1 : 0;
  p.ate[i] = 0;
  p.count = i + 1;
  return i;
}
