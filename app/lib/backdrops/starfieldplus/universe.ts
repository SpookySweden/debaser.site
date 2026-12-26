/**
 * STARFIELDPLUS's universe (SPEC-backgrounds.md, "STARFIELDPLUS", Luke 2026-11-29): star systems scattered through a
 * thick cloud, each a sun with planets on real orbits and moons round the bigger planets. Plain numbers: no browser, so the
 * checks run the same code the site does.
 *
 * Orbits are ON RAILS (Kepler): each planet keeps one fixed ellipse and its place is worked out from the time, never added
 * up step by step, so nothing drifts or decays however long the page is open, and it costs a few multiplications a body.
 * Real in the ways that show: a planet's year grows with its orbit's size to the power 1.5 and shrinks with its sun's mass,
 * and a planet on a stretched orbit hurries near its sun and dawdles far out.
 *
 * The whole universe comes from one seed, so it is the same universe on every visit and every machine: SYSTEMS shows the
 * first so many of the same list, rather than drawing a new sky.
 */

/** A small fast random sequence from a seed (mulberry32): the same numbers every time for the same seed. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Vec = { x: number; y: number; z: number };

/** One planet or moon on its rail: an ellipse in its own plane (`p` along the long axis from the centre to the near end, `q` across). */
export type Orbit = {
  /** Half the long axis, and how stretched (0 a circle). */
  a: number;
  e: number;
  /** The plane: two unit directions at right angles. */
  px: number;
  py: number;
  pz: number;
  qx: number;
  qy: number;
  qz: number;
  /** Where on the ellipse it starts (mean anomaly), and how fast round it goes (radians a second). */
  m0: number;
  n: number;
  /** BODY EDITOR B6 (`loose.ts`): off its rails, where it is now, from what it goes round (`placeOnOrbit` answers this); `a`: how far out its rail was, which the camera stands off by, so that it does not sway. */
  loose?: Vec & { a: number };
  /** ...and it is not drawn as itself any more: swallowed, or lit or fallen in and drawn as the free body it is. */
  lost?: true;
  /** TRAILS (`trails.ts`): one that sinks (`cyclical/fated-live.ts`): how many times as far out as now it was, so many seconds ago. None: always here. */
  sunk?: (ago: number) => number;
};

/** `railMade`: how wide its rail was made, while fate shrinks it (`a`): what its pace is told from (`slowed`, whereabouts.ts). */
export type Moon = Orbit & { radius: number; tone: number; railMade?: number };

export type Planet = Orbit & {
  radius: number;
  /** Which colour, 0 to 1 along the set. */
  tone: number;
  /** A ring round it (dotted), on the big ones now and then. */
  ring: boolean;
  moons: Moon[];
  /** FATED CRASHES (CYCLICAL OMEGA's, F4): fallen into its sun, not drawn or picked; never set in STARFIELDPLUS's own sky. */
  gone?: boolean;
  /** GALAXY-MEANING M3: its place among the planets the universe made for its system, when the system was re-dealt and some
   * were let go (unset: its place in `planets`). Its spin, metal, pattern and turn are drawn by this place. */
  made?: number;
};

export type StarSystem = {
  name: string;
  /** Its sun's place in the universe. */
  x: number;
  y: number;
  z: number;
  /** The sun: its mass (sets how fast its planets go), size, and colour as a temperature (0 cool red, 1 hot blue). */
  mass: number;
  radius: number;
  heat: number;
  planets: Planet[];
  /** How far its farthest planet goes: the system's reach. */
  reach: number;
  /** GALAXY-MEANING M3: how many planets the universe made for it, and its place in the list as the universe made it, when
   * re-dealt or swapped (unset: as many as `planets` holds, and its place now). */
  made?: number;
  from?: number;
};

/** Every system that can be shown; SYSTEMS picks how many of them, in order. */
export const MOST_SYSTEMS = 320;
/** The cloud the systems sit in: as wide as this, and this thick. */
export const CLOUD = 380;
export const CLOUD_THICK = 110;
/** The seed of the one universe. */
export const UNIVERSE_SEED = 1998;
/**
 * How fast orbits run: with a sun of mass 1.5, a planet 3 out goes round in about six seconds at TIME 1, one 22 out in
 * about two minutes.
 */
export const KEPLER = 4.44;

const SYLLABLES = ['VEX', 'KOR', 'RA', 'TEL', 'MIR', 'OS', 'DAN', 'LUX', 'ZE', 'NAR', 'QUO', 'BEL', 'SA', 'IRI', 'TOV', 'EN', 'GAL', 'UM', 'PHO', 'RHE', 'CY', 'DRA', 'KEL', 'YU'];

function nameOf(random: () => number): string {
  const word = (parts: number) => Array.from({ length: parts }, () => SYLLABLES[Math.floor(random() * SYLLABLES.length)]).join('');
  const first = word(1 + Math.floor(random() * 2));
  return random() < 0.55 ? `${first}-${1 + Math.floor(random() * 99)}` : `${first} ${word(2)}`;
}

/** A unit direction from a random point on a sphere. */
function direction(random: () => number): Vec {
  const z = random() * 2 - 1;
  const turn = random() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return { x: r * Math.cos(turn), y: r * Math.sin(turn), z };
}

/** Two unit directions at right angles to `normal`, turned by `angle` round it. */
function planeOf(normal: Vec, angle: number): { p: Vec; q: Vec } {
  const helper = Math.abs(normal.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  // u = helper x normal, normalised; v = normal x u.
  let ux = helper.y * normal.z - helper.z * normal.y;
  let uy = helper.z * normal.x - helper.x * normal.z;
  let uz = helper.x * normal.y - helper.y * normal.x;
  const length = Math.hypot(ux, uy, uz) || 1;
  [ux, uy, uz] = [ux / length, uy / length, uz / length];
  const vx = normal.y * uz - normal.z * uy;
  const vy = normal.z * ux - normal.x * uz;
  const vz = normal.x * uy - normal.y * ux;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return { p: { x: ux * c + vx * s, y: uy * c + vy * s, z: uz * c + vz * s }, q: { x: -ux * s + vx * c, y: -uy * s + vy * c, z: -uz * s + vz * c } };
}

/** A normal tipped a little (up to `by` radians) from another, for planets not quite in their system's plane. */
export function tipped(normal: Vec, by: number, random: () => number): Vec {
  const side = direction(random);
  const x = normal.x + side.x * by;
  const y = normal.y + side.y * by;
  const z = normal.z + side.z * by;
  const length = Math.hypot(x, y, z) || 1;
  return { x: x / length, y: y / length, z: z / length };
}

/** One body's rail round something of mass `mass` (also the DESCENT groundwork's extra moons, `./bodies.ts`). */
export function orbitOf(a: number, e: number, normal: Vec, mass: number, random: () => number): Orbit {
  const { p, q } = planeOf(normal, random() * Math.PI * 2);
  return { a, e, px: p.x, py: p.y, pz: p.z, qx: q.x, qy: q.y, qz: q.z, m0: random() * Math.PI * 2, n: KEPLER * Math.sqrt(mass / (a * a * a)) };
}

/** The one universe: every system there can be, in order, from the seed. */
export function makeUniverse(seed = UNIVERSE_SEED): StarSystem[] {
  const steps = universeSteps(seed);
  for (;;) {
    const step = steps.next();
    if (step.done === true) return step.value;
  }
}

/** The same, a system at a time, for CYCLICAL OMEGA to make a galaxy over several frames (`cyclical/galaxies.ts`). */
export function* universeSteps(seed = UNIVERSE_SEED): Generator<void, StarSystem[], void> {
  const random = seeded(seed);
  const systems: StarSystem[] = [];
  for (let s = 0; s < MOST_SYSTEMS; s += 1) {
    const mass = 0.6 + random() ** 2 * 2.6;
    const heat = Math.min(1, Math.max(0, (mass - 0.6) / 2.6 + (random() - 0.5) * 0.35));
    const normal = direction(random);
    const count = 1 + Math.floor(random() * 6.99);
    const planets: Planet[] = [];
    let a = 2.6 + random() * 1.5 + mass * 0.6;
    for (let n = 0; n < count; n += 1) {
      const radius = 0.14 + random() ** 1.6 * (n > 1 ? 0.75 : 0.35);
      const e = random() ** 3 * 0.45;
      const planet: Planet = { ...orbitOf(a, e, tipped(normal, 0.09, random), mass, random), radius, tone: random(), ring: radius > 0.5 && random() < 0.45, moons: [] };
      const moons = radius > 0.32 ? Math.floor(random() * (radius > 0.6 ? 4 : 2.5)) : 0;
      for (let m = 0; m < moons; m += 1) {
        const ma = radius * 2.2 + 0.35 + m * (0.35 + random() * 0.3);
        planet.moons.push({ ...orbitOf(ma, 0, tipped(normal, 0.25, random), radius * 4, random), radius: 0.05 + random() * 0.07, tone: random() });
      }
      planets.push(planet);
      a = a * (1.3 + random() * 0.22) + planet.radius * 1.5;
      // A system stays within about 30 of its sun, so neighbours never overlap.
      if (a > 24) break;
    }
    const reachOf = () => planets[planets.length - 1].a * (1 + planets[planets.length - 1].e);
    let reach = reachOf();
    // A thick disc, a little denser toward the middle, systems packed close but never so close that two systems' orbits
    // overlap. Packed close on purpose: the middle of the screen is under the site window, so only systems near enough to
    // fill the sides of the view are seen.
    let x = 0;
    let y = 0;
    let z = 0;
    // The place with the most room of a few tried; where even that is tight, the outer planets go until the system fits.
    let room = -Infinity;
    for (let tries = 0; tries < 40 && room < reach + 6; tries += 1) {
      const r = CLOUD * Math.sqrt(random()) * (0.2 + 0.8 * random() ** 0.25);
      const turn = random() * Math.PI * 2;
      const [cx, cz] = [r * Math.cos(turn), r * Math.sin(turn)];
      const cy = (random() - 0.5) * CLOUD_THICK * (1 - (r / CLOUD) * 0.4);
      let free = Infinity;
      for (const other of systems) free = Math.min(free, Math.hypot(other.x - cx, other.y - cy, other.z - cz) - other.reach);
      if (free > room) [room, x, y, z] = [free, cx, cy, cz];
    }
    while (planets.length > 1 && reach + 6 > room) {
      planets.pop();
      reach = reachOf();
    }
    systems.push({ name: nameOf(random), x, y, z, mass, radius: 0.55 + mass * 0.42, heat, planets, reach });
    yield;
  }
  return systems;
}

/**
 * A black hole out between the systems (STARFIELDPLUS-3 step 2): where it is, and how big its black disc is. `giant`
 * (R1207-02, for CYCLICAL OMEGA's galaxies; none of THE universe's): a galaxy's supermassive heart, drawn from anywhere in it
 * (`heart.ts`).
 */
export type Hole = { x: number; y: number; z: number; r: number; giant?: true; /** THE HOLE IS FAR (`hole-far.ts`): the size its mass gives it; none: drawn by `r`, as it was. */ truly?: { readonly dark: number; readonly gulf: number }; /** What `r` was before its galaxy aged (`ageStars`); none: it has not. */ born?: number };
/** BLACK HOLES at 100 has this many; 50, half; 0, none. */
export const MOST_HOLES = 12;

/**
 * The black holes between the systems, in order (BLACK HOLES shows the first so many). From a seed of their own, so the
 * systems, their planets and their places are exactly as before. Each in the widest gap of a few tried, well clear of every
 * system's reach (and of the other holes), so one never sits inside a system; most in the thick of the disc, where the systems
 * are, so you pass them.
 */
export function makeHoles(systems: StarSystem[], seed = UNIVERSE_SEED + 7): Hole[] {
  const random = seeded(seed);
  const holes: Hole[] = [];
  for (let n = 0; n < MOST_HOLES; n += 1) {
    const r = 0.5 + random() * 0.9;
    let best: Hole = { x: 0, y: 0, z: 0, r };
    let room = -Infinity;
    for (let tries = 0; tries < 30; tries += 1) {
      const out = CLOUD * Math.sqrt(random()) * (0.25 + 0.75 * random() ** 0.5);
      const turn = random() * Math.PI * 2;
      const [x, z] = [out * Math.cos(turn), out * Math.sin(turn)];
      const y = (random() - 0.5) * CLOUD_THICK * 0.8;
      let free = Infinity;
      for (const s of systems) free = Math.min(free, Math.hypot(s.x - x, s.y - y, s.z - z) - s.reach);
      for (const h of holes) free = Math.min(free, Math.hypot(h.x - x, h.y - y, h.z - z) - 40);
      if (free > room) [room, best] = [free, { x, y, z, r }];
    }
    holes.push(best);
  }
  return holes;
}

/**
 * Where on its ellipse a body is at a time (Kepler's equation, E - e sin E = M, by Newton's method), relative to what it goes
 * round. Written into `out`.
 */
export function placeOnOrbit(orbit: Orbit, time: number, out: Vec): Vec {
  if (orbit.loose !== undefined) {
    out.x = orbit.loose.x;
    out.y = orbit.loose.y;
    out.z = orbit.loose.z;
    return out;
  }
  // Kept within one turn either side of nothing: a page open for days still solves as exactly as at the start.
  const turn = Math.PI * 2;
  const m = (((orbit.m0 + orbit.n * time) % turn) + turn * 1.5) % turn - Math.PI;
  let x: number;
  let y: number;
  if (orbit.e === 0) {
    x = orbit.a * Math.cos(m);
    y = orbit.a * Math.sin(m);
  } else {
    // Newton's method from a start that always converges, until it stops changing (two or three passes for most orbits).
    let big = orbit.e > 0.8 ? (m < 0 ? -Math.PI : Math.PI) * 0.75 + m * 0.25 : m;
    for (let pass = 0; pass < 16; pass += 1) {
      const change = (big - orbit.e * Math.sin(big) - m) / (1 - orbit.e * Math.cos(big));
      big -= change;
      if (Math.abs(change) < 1e-12) break;
    }
    x = orbit.a * (Math.cos(big) - orbit.e);
    y = orbit.a * Math.sqrt(1 - orbit.e * orbit.e) * Math.sin(big);
  }
  out.x = orbit.px * x + orbit.qx * y;
  out.y = orbit.py * x + orbit.qy * y;
  out.z = orbit.pz * x + orbit.qz * y;
  return out;
}

/** A point on the ellipse by its angle from the centre's long axis (for drawing the orbit as dots), relative to what it goes round. */
export function pointOnEllipse(orbit: Orbit, angle: number, out: Vec): Vec {
  const x = orbit.a * (Math.cos(angle) - orbit.e);
  const y = orbit.a * Math.sqrt(1 - orbit.e * orbit.e) * Math.sin(angle);
  out.x = orbit.px * x + orbit.qx * y;
  out.y = orbit.py * x + orbit.qy * y;
  out.z = orbit.pz * x + orbit.qz * y;
  return out;
}

/**
 * The camera: a place and a direction (turn round the up axis, tilt up or down), and how wide it sees. `basis` is worked out
 * from the turn and tilt once a step, so projecting a point is a few multiplications.
 */
export type Camera = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  /** Screen cells per unit at distance one: how wide the lens is. */
  focal: number;
  /** Forward, right and up, as unit directions. */
  fx: number;
  fy: number;
  fz: number;
  rx: number;
  ry: number;
  rz: number;
  ux: number;
  uy: number;
  uz: number;
};

export function newCamera(): Camera {
  return { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focal: 300, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
}

export function aimCamera(camera: Camera): void {
  const [cy, sy, cp, sp] = [Math.cos(camera.yaw), Math.sin(camera.yaw), Math.cos(camera.pitch), Math.sin(camera.pitch)];
  camera.fx = sy * cp;
  camera.fy = sp;
  camera.fz = cy * cp;
  camera.rx = cy;
  camera.ry = 0;
  camera.rz = -sy;
  // up = right x forward... chosen so a positive pitch looks up and screen-up is world-up when level.
  camera.ux = -sy * sp;
  camera.uy = cp;
  camera.uz = -cy * sp;
}

/** Nearer than this to the lens, nothing is drawn. As made; at a world drawn its true size as much nearer (TRUE SIZES 2: `true-bodies.ts` `setNear`). */
export const NEAR_AS_MADE = 0.4;
export let NEAR_PLANE = NEAR_AS_MADE;
export function setNearPlane(near: number): void {
  NEAR_PLANE = near;
}

export type Projected = { sx: number; sy: number; depth: number };

/** A point in the universe on the screen: cells across and down from the top left, and how far in front. Depth under NEAR_PLANE: behind. */
export function project(camera: Camera, x: number, y: number, z: number, w: number, h: number, out: Projected): Projected {
  const dx = x - camera.x;
  const dy = y - camera.y;
  const dz = z - camera.z;
  const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
  out.depth = depth;
  if (depth < NEAR_PLANE) return out;
  const scale = camera.focal / depth;
  out.sx = w / 2 + (dx * camera.rx + dy * camera.ry + dz * camera.rz) * scale;
  out.sy = h / 2 - (dx * camera.ux + dy * camera.uy + dz * camera.uz) * scale;
  return out;
}
