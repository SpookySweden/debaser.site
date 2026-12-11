import { seeded } from '../starfieldplus/universe';
import type { Hole, StarSystem } from '../starfieldplus/universe';

/**
 * CYCLICAL OMEGA's islands (OMEGA-STRUCTURE design, part 3, Luke 2026-12-10: "1a 2 ... 3a"): where each system of a galaxy
 * sits so that every system is a small lit island in the dark, with a supermassive hole at the heart of a spiral or a giant.
 * PORTABLE: pure and seeded, no clock, no browser: the same layout on every machine for the same kind, seed and systems.
 *
 * It takes `makeUniverse`'s systems (the first `count` of them, in order) and hands back placed COPIES: only a system's place
 * is new; its sun, planets, moons, name and order are the input's, shared and never written to. Nothing here knows the
 * engine: STARFIELDPLUS reads `span` and the heart (`giant`) as the design's R8 and R9 say.
 *
 * Units are the galaxy's own (a system reaches at most about 30). A system is drawn magnified, like an inset on a map: that
 * is the island. `LY_PER_UNIT` turns a width into light-years for the readout.
 */

export type Kind = 'dwarf' | 'spiral' | 'giant';

/** How much wider than STARFIELDPLUS's packed cloud a galaxy is: STARFIELDPLUS's far distances are multiplied by this (R8). */
export const SPAN = 8;
/** Inside a galaxy, between systems: a full spiral (radius 2,200, 4,400 across) is 100,000 light-years across. */
export const LY_PER_UNIT = 23;
/** No two systems nearer than this, centre to centre. */
export const MIN_APART = 220;
/** A small hole sits at least this far from every system. */
export const HOLE_CLEAR = 240;
/** How many systems a kind has (a seed's own galaxy; HOME passes 320 through `count`). */
export const COUNTS: Record<Kind, number> = { dwarf: 96, spiral: 224, giant: 320 };
/** How wide a kind's shape is as first dealt, as a radius; the whole shape grows a little where it cannot fit the count. */
export const RADIUS: Record<Kind, number> = { dwarf: 1000, spiral: 2200, giant: 3000 };
/** The court: how many systems ring the heart. */
export const COURT = 6;
/** The small holes a galaxy has besides its heart (a dwarf, with none, keeps all twelve). */
export const SMALL_HOLES = 11;
/** The gulf round a heart of radius `r`: no system nearer than this. */
export const gulfOf = (r: number): number => Math.max(6 * r, 240);

/**
 * What a spiral's arms are (OMEGA GRAND, the one shared thing): how many, how open (`pitch`, degrees), how long the bright bar
 * is (`bar`, as a fraction of the radius; 0 none) and how far the whole is turned (`turn`, radians). The systems, the grains
 * and the clouds all read arms only through this and `armAngle`, so they always agree.
 */
export type Arms = { arms: number; pitch: number; bar: number; turn: number };

/** A galaxy's arms from its kind and seed. For now every seed has today's: two arms, 18 degrees, no bar, no turn. */
export function armsOf(kind: Kind, seed: number): Arms {
  void kind;
  void seed;
  return { arms: 2, pitch: 18, bar: 0, turn: 0 };
}

/** The angle (radians) of arm `k` at radius `r`, for a shape at scale `g` (1 as first dealt): a logarithmic spiral from 400 g. */
export function armAngle(a: Arms, k: number, r: number, g: number): number {
  return a.turn + (k * Math.PI * 2) / a.arms + Math.log(r / (400 * g)) / Math.tan((a.pitch * Math.PI) / 180);
}

/** A heart: an ordinary hole with the mark R9 reads. */
export type HeartHole = Hole & { giant: true };

export type Layout = {
  kind: Kind;
  span: number;
  /** Placed copies of the first `count` input systems, in the input's order. Court systems come first (indexes 0 to 5). */
  systems: StarSystem[];
  /** The heart first (if the kind has one), then the small holes. */
  holes: (Hole | HeartHole)[];
  heart: HeartHole | null;
  /** The gulf round the heart (0 with none). */
  gulf: number;
  /** Indexes into `systems` of the six on the ring at exactly `gulf` from the heart (empty with no heart). */
  court: number[];
  /** The shape's radius as built (it grows a few percent where the count would not fit), and its width in light-years. */
  radius: number;
  acrossLy: number;
};

type Pt = { x: number; y: number; z: number };

/** A heart's radius from the seed: spirals 6 to 14, giants 16 to 36, a dwarf none (a seat or home passes its own). */
export function heartRadius(kind: Kind, seed: number): number {
  if (kind === 'dwarf') return 0;
  const random = seeded((seed ^ 0x2a5d3c71) >>> 0);
  return kind === 'spiral' ? 6 + random() * 8 : 16 + random() * 20;
}

const CELL = 256;
const key = (ix: number, iy: number, iz: number): number => (ix + 512) * 1048576 + (iy + 512) * 1024 + (iz + 512);

/**
 * Places a galaxy. `opts.heartR` sets the heart's radius (a knot's seat, or home's 10); `opts.count` the number of systems
 * (default the kind's; never more than the input has).
 */
export function layoutGalaxy(kind: Kind, seed: number, input: readonly StarSystem[], opts: { heartR?: number; count?: number } = {}): Layout {
  const random = seeded((seed ^ 0x51ed270b) >>> 0);
  const count = Math.min(input.length, Math.max(1, Math.floor(opts.count ?? COUNTS[kind])));
  const hasHeart = kind !== 'dwarf';
  const heartR = hasHeart ? (opts.heartR ?? heartRadius(kind, seed)) : 0;
  const gulf = hasHeart ? gulfOf(heartR) : 0;

  const normal = (): number => {
    const u = Math.max(1e-9, random());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(random() * Math.PI * 2);
  };
  const ball = (): Pt => {
    const z = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    return { x: r * Math.cos(turn), y: z, z: r * Math.sin(turn) };
  };
  // One or two loose clumps of a dwarf, fixed for the galaxy.
  const clumps = ((): Pt[] => {
    if (kind !== 'dwarf') return [];
    if (random() < 0.4) return [{ x: 0, y: 0, z: 0 }];
    const turn = random() * Math.PI * 2;
    const reach = 340;
    return [
      { x: Math.cos(turn) * reach, y: 0, z: Math.sin(turn) * reach },
      { x: -Math.cos(turn) * reach, y: 0, z: -Math.sin(turn) * reach },
    ];
  })();
  const arms = armsOf(kind, seed);

  /** A place in the kind's shape, at scale `g` (1 as first dealt). */
  const shape = (g: number): Pt => {
    if (kind === 'giant') {
      // A round swarm squashed to 0.6 in height, denser toward the middle.
      const d = ball();
      const r = RADIUS.giant * g * random() ** 0.55;
      return { x: d.x * r, y: d.y * r * 0.6, z: d.z * r };
    }
    if (kind === 'dwarf') {
      const clump = clumps[Math.floor(random() * clumps.length)];
      const radius = (clumps.length === 1 ? 880 : 640) * g;
      const d = ball();
      const r = radius * Math.cbrt(random());
      return { x: clump.x * g + d.x * r, y: d.y * r * 0.7, z: clump.z * g + d.z * r };
    }
    // A spiral: 15% in a round bulge, the rest on two winding arms thinning outward.
    if (random() < 0.15) {
      const d = ball();
      const r = 800 * g * random() ** 0.45;
      return { x: d.x * r, y: d.y * r * 0.55, z: d.z * r };
    }
    const arm = random() < 0.5 ? 0 : 1;
    const r = (500 + (RADIUS.spiral - 500) * random() ** 1.15) * g;
    const turn = armAngle(arms, arm, r, g) + normal() * 0.2;
    const y = Math.max(-220, Math.min(220, normal() * 110)) * g;
    return { x: r * Math.cos(turn), y, z: r * Math.sin(turn) };
  };

  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  const grid = new Map<number, number[]>();
  const add = (p: Pt): void => {
    const i = xs.length;
    xs.push(p.x);
    ys.push(p.y);
    zs.push(p.z);
    const k = key(Math.floor(p.x / CELL), Math.floor(p.y / CELL), Math.floor(p.z / CELL));
    const cell = grid.get(k);
    if (cell === undefined) grid.set(k, [i]);
    else cell.push(i);
  };
  /** The distance to the nearest placed system (exact below CELL; Infinity when none is within reach). */
  const nearest = (p: Pt): number => {
    const cx = Math.floor(p.x / CELL);
    const cy = Math.floor(p.y / CELL);
    const cz = Math.floor(p.z / CELL);
    let best = Infinity;
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dz = -1; dz <= 1; dz += 1) {
          const cell = grid.get(key(cx + dx, cy + dy, cz + dz));
          if (cell === undefined) continue;
          for (const i of cell) best = Math.min(best, (xs[i] - p.x) ** 2 + (ys[i] - p.y) ** 2 + (zs[i] - p.z) ** 2);
        }
      }
    }
    return Math.sqrt(best);
  };

  // The court: six on a ring at exactly the gulf from the heart, in a plane tipped a little from the galaxy's own.
  const court: number[] = [];
  if (hasHeart && count >= COURT) {
    const tip = random() * 0.45;
    const lean = random() * Math.PI * 2;
    const nx = Math.sin(tip) * Math.cos(lean);
    const nz = Math.sin(tip) * Math.sin(lean);
    const ny = Math.cos(tip);
    // Two directions at right angles to the ring's normal.
    const ux = ny;
    const uy = -nx;
    const ul = Math.hypot(ux, uy) || 1;
    const u = { x: ux / ul, y: uy / ul, z: 0 };
    const v = { x: ny * u.z - nz * u.y, y: nz * u.x - nx * u.z, z: nx * u.y - ny * u.x };
    // Neighbours on the ring must stay MIN_APART: the most each may turn off its place.
    const least = 2 * Math.asin(Math.min(1, (MIN_APART + 1) / (2 * gulf)));
    const wiggle = Math.max(0, (Math.PI / 3 - least) / 2) * 0.9;
    const start = random() * Math.PI * 2;
    for (let n = 0; n < COURT; n += 1) {
      const a = start + (n * Math.PI) / 3 + (random() * 2 - 1) * wiggle;
      const c = Math.cos(a) * gulf;
      const s = Math.sin(a) * gulf;
      court.push(xs.length);
      add({ x: u.x * c + v.x * s, y: u.y * c + v.y * s, z: u.z * c + v.z * s });
    }
  }

  // The rest: sampled from the shape, nearer than MIN_APART to none, inside the gulf not at all; where the shape is too full
  // for the count it grows a few percent and carries on.
  let g = 1;
  let fails = 0;
  const others: Pt[] = [];
  while (xs.length < count) {
    const p = shape(g);
    if (Math.hypot(p.x, p.y, p.z) >= gulf && nearest(p) >= MIN_APART) {
      add(p);
      others.push(p);
      fails = 0;
    } else if ((fails += 1) > 60) {
      g *= 1.03;
      fails = 0;
    }
  }
  // Dealt to the systems by a seeded shuffle, so SYSTEMS (and a phase's thinning) thins the whole shape evenly.
  for (let i = others.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  const slots: Pt[] = court.map((i) => ({ x: xs[i], y: ys[i], z: zs[i] })).concat(others);
  const placed = new Array<StarSystem>(slots.length);
  for (let i = 0; i < slots.length; i += 1) placed[i] = { ...input[i], x: slots[i].x, y: slots[i].y, z: slots[i].z };

  // The holes: the heart first, then the small ones in the gaps (at least HOLE_CLEAR from any system, outside the gulf).
  const holes: (Hole | HeartHole)[] = [];
  const heart: HeartHole | null = hasHeart ? { x: 0, y: 0, z: 0, r: heartR, giant: true } : null;
  if (heart !== null) holes.push(heart);
  const small = hasHeart ? SMALL_HOLES : SMALL_HOLES + 1;
  for (let n = 0; n < small; n += 1) {
    const r = 0.5 + random() * 0.9;
    let found: Pt | null = null;
    for (let tries = 0; tries < 4000 && found === null; tries += 1) {
      // Past the first hundred tries the places tried reach a little farther out, where the gaps are.
      const p = shape(g * (1 + 0.15 * Math.floor(tries / 100)));
      if (Math.hypot(p.x, p.y, p.z) < gulf + HOLE_CLEAR || nearest(p) < HOLE_CLEAR) continue;
      let apart = true;
      for (const h of holes) if (h !== heart && Math.hypot(h.x - p.x, h.y - p.y, h.z - p.z) < 40) apart = false;
      if (apart) found = p;
    }
    // A galaxy this full has no gap in reach of its shape: the hole goes out past its edge, in the dark.
    const edge = RADIUS[kind] * g * 1.3;
    const turn = random() * Math.PI * 2;
    const at = found ?? { x: Math.cos(turn) * edge, y: (random() - 0.5) * 200, z: Math.sin(turn) * edge };
    holes.push({ x: at.x, y: at.y, z: at.z, r });
  }

  const radius = RADIUS[kind] * g;
  return { kind, span: SPAN, systems: placed, holes, heart, gulf, court, radius, acrossLy: radius * 2 * LY_PER_UNIT };
}
