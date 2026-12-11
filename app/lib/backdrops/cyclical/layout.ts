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
/** No two systems nearer than this, centre to centre (or 2.5 times the widest system's reach, if that is more: `minApartOf`). */
export const MIN_APART = 140;
/** Where two systems may sit, least apart: `MIN_APART`, or 2.5 times the widest reach among `systems` if that is more. */
export function minApartOf(systems: readonly StarSystem[]): number {
  let widest = 0;
  for (const s of systems) widest = Math.max(widest, s.reach);
  return Math.max(MIN_APART, 2.5 * widest);
}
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

/** How long a bar is, as a fraction of a spiral's radius, and how much longer than wide (the bulge along it). */
export const BAR = { length: 0.3, stretch: 2.2 };

/**
 * A galaxy's arms from its kind and seed (OMEGA GRAND part 5). A spiral: two arms 60%, three arms 15%, two arms springing from
 * a bar 25%; pitch 14 to 24 degrees; the whole turned by the seed. A dwarf or a giant has none to speak of (today's values).
 */
export function armsOf(kind: Kind, seed: number): Arms {
  if (kind !== 'spiral') return { arms: 2, pitch: 18, bar: 0, turn: 0 };
  const random = seeded((seed ^ 0x6b3f1a95) >>> 0);
  const which = random();
  const pitch = 14 + random() * 10;
  const turn = random() * Math.PI * 2;
  if (which < 0.6) return { arms: 2, pitch, bar: 0, turn };
  if (which < 0.75) return { arms: 3, pitch, bar: 0, turn };
  return { arms: 2, pitch, bar: BAR.length, turn };
}

/**
 * The angle (radians) of arm `k` at radius `r`, for a shape at scale `g` (1 as first dealt): a logarithmic spiral from 400 g, or
 * from the bar's ends (at the bar's length, along the angle `turn`) where there is a bar.
 */
export function armAngle(a: Arms, k: number, r: number, g: number): number {
  const from = a.bar > 0 ? a.bar * RADIUS.spiral * g : 400 * g;
  return a.turn + (k * Math.PI * 2) / a.arms + Math.log(r / from) / Math.tan((a.pitch * Math.PI) / 180);
}

/**
 * The layout's version. A saved scene keeps things by place (bodies added in a galaxy); a layout that moves the suns bumps this,
 * and what was kept under another is let go (`scene-live.ts`). 1: the first islands. 2: arms, clusters and gaps (GRAND part 5).
 */
export const LAYOUT_VERSION = 2;

/** What a placed system is, in `Layout.roles`. */
export const ROLE = { court: 0, cluster: 1, between: 2, loner: 3, bulge: 4, ball: 5, swarm: 6 } as const;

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
  /** The arms the layout used (a spiral's real ones; the others today's), the least apart used, and the layout's version. */
  arms: Arms;
  minApart: number;
  version: number;
  /** Per system (the order of `systems`): what it is (`ROLE`) and which arm it is on (-1: none). */
  roles: Uint8Array;
  armOf: Int8Array;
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

/** A spiral's systems: the share in clusters and the share between (on the arm's edge); the rest are loners out in the dark. */
export const SHARES = { cluster: 0.75, between: 0.14 };
/** A cluster: its scatter (radius), the least between two clusters' middles, and how many of them an arm has. */
export const CLUSTER = { scatter: 170, apart: 400, perArmLeast: 7, perArmMost: 11, size: 11, half: 340, reach: 620, reaches: 5, stretch: 1.4, compact: 250 };
/** A loner sits at least this far from every other system. */
export const LONER_APART = 700;
/** ...and settles for no less than this, however hard it is to find room (4 times the least apart, with a little over). */
export const LONER_LEAST = 580;
/** A giant's balls: the share of its systems in them, how many, and their scatter. */
export const BALLS = { share: 0.4, least: 5, most: 9, scatter: 200 };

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
  const minApart = minApartOf(input.slice(0, count));
  const arms = armsOf(kind, seed);
  const pitchSin = Math.sin((arms.pitch * Math.PI) / 180);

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

  /** Where a spiral's arms begin (the bar's end, or 500) and end, at scale `g`. */
  const armIn = (g: number): number => (arms.bar > 0 ? arms.bar * RADIUS.spiral : 500) * g;
  const armOut = (g: number): number => RADIUS.spiral * g;
  /** A place on arm `k` at radius `r`, a little off it by `wobble` (radians) and `off`. */
  const onArm = (g: number, k: number, r: number, wobble: number, off = 0): Pt => {
    const a = armAngle(arms, k, r, g) + off + normal() * wobble;
    const y = Math.max(-220, Math.min(220, normal() * 110)) * g;
    return { x: r * Math.cos(a), y, z: r * Math.sin(a) };
  };
  /** A place in the round bulge, or in the bar (stretched along it) where there is one. */
  const inBulge = (g: number): Pt => {
    const d = ball();
    const f = random() ** 0.45;
    if (arms.bar > 0) {
      const long = arms.bar * RADIUS.spiral * g * f;
      const across = (arms.bar * RADIUS.spiral * g * f) / BAR.stretch;
      const u = d.x * long;
      const v = d.z * across;
      const c = Math.cos(arms.turn);
      const s = Math.sin(arms.turn);
      return { x: u * c - v * s, y: d.y * across * 0.55, z: u * s + v * c };
    }
    const r = 800 * g * f;
    return { x: d.x * r, y: d.y * r * 0.55, z: d.z * r };
  };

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
    // A spiral: 15% in the bulge (or bar), the rest on the arms thinning outward.
    if (random() < 0.15) return inBulge(g);
    const k = Math.floor(random() * arms.arms);
    const r = armIn(g) + (armOut(g) - armIn(g)) * random() ** 1.15;
    return onArm(g, k, r, 0.2);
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
  /** The distance to the nearest placed system (exact below `cells` x CELL; Infinity when none is within reach). */
  const nearest = (p: Pt, cells = 1): number => {
    const cx = Math.floor(p.x / CELL);
    const cy = Math.floor(p.y / CELL);
    const cz = Math.floor(p.z / CELL);
    let best = Infinity;
    for (let dx = -cells; dx <= cells; dx += 1) {
      for (let dy = -cells; dy <= cells; dy += 1) {
        for (let dz = -cells; dz <= cells; dz += 1) {
          const cell = grid.get(key(cx + dx, cy + dy, cz + dz));
          if (cell === undefined) continue;
          for (const i of cell) best = Math.min(best, (xs[i] - p.x) ** 2 + (ys[i] - p.y) ** 2 + (zs[i] - p.z) ** 2);
        }
      }
    }
    return Math.sqrt(best);
  };

  /** Whether no placed system is nearer `p` than `need` (a short grid look for a near need, a scan that gives up early for a far one). */
  const clear = (p: Pt, need: number): boolean => {
    const n2 = need * need;
    if (need <= CELL) {
      const cx = Math.floor(p.x / CELL);
      const cy = Math.floor(p.y / CELL);
      const cz = Math.floor(p.z / CELL);
      for (let dx = -1; dx <= 1; dx += 1) {
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dz = -1; dz <= 1; dz += 1) {
            const cell = grid.get(key(cx + dx, cy + dy, cz + dz));
            if (cell === undefined) continue;
            for (const i of cell) if ((xs[i] - p.x) ** 2 + (ys[i] - p.y) ** 2 + (zs[i] - p.z) ** 2 < n2) return false;
          }
        }
      }
      return true;
    }
    for (let i = 0; i < xs.length; i += 1) if ((xs[i] - p.x) ** 2 + (ys[i] - p.y) ** 2 + (zs[i] - p.z) ** 2 < n2) return false;
    return true;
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
    // Neighbours on the ring must stay `minApart`: the most each may turn off its place.
    const least = 2 * Math.asin(Math.min(1, (minApart + 1) / (2 * gulf)));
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

  // The rest: each placed nearer than `minApart` to none and inside the gulf not at all. Where the shape is too full for the
  // count it grows a few percent and carries on; a knot's members widen their scatter instead.
  let g = 1;
  type Other = { p: Pt; role: number; arm: number };
  const others: Other[] = [];
  /** Tries `make(fails)` until a place fits; `make` may use the number of fails so far to reach wider. */
  const place = (make: (fails: number) => Pt, role: number, arm: number, apart = minApart, grows = true, floor = minApart): void => {
    let fails = 0;
    for (;;) {
      // A loner that finds no room this alone settles for less, a little at a time, down to as near as any system may be.
      const need = Math.max(floor, apart * (1 - fails / 900));
      const p = make(fails);
      if (Math.hypot(p.x, p.y, p.z) >= gulf && clear(p, need)) {
        add(p);
        others.push({ p, role, arm });
        return;
      }
      fails += 1;
      if (fails % 60 === 0 && grows) g *= 1.03;
    }
  };
  /** A knot's member: `centre` and a scatter that widens as the tries fail. */
  const around = (centre: Pt, scatter: number, flat: number, dir?: { x: number; z: number }, stretch = 1) => (fails: number): Pt => {
    const d = ball();
    const r = scatter * (1 + 0.1 * Math.floor(fails / 30)) * Math.cbrt(random());
    // With a direction, the knot is stretched along it (a bead on the arm's thread) and squeezed across by the same factor.
    const along = d.x * r * stretch;
    const across = (d.z * r) / stretch;
    return dir === undefined
      ? { x: centre.x + d.x * r, y: centre.y + d.y * r * flat, z: centre.z + d.z * r }
      : { x: centre.x + along * dir.x - across * dir.z, y: centre.y + d.y * r * flat, z: centre.z + along * dir.z + across * dir.x };
  };
  /** Splits `total` into `parts` whole numbers by seeded weights (each between 0.6 and 1.4 of the mean). */
  const split = (total: number, parts: number): number[] => {
    const w = Array.from({ length: parts }, () => 0.6 + random() * 0.8);
    const sum = w.reduce((a, b) => a + b, 0);
    const out: number[] = [];
    let given = 0;
    let carried = 0;
    for (let i = 0; i < parts; i += 1) {
      carried += (w[i] / sum) * total;
      const n = Math.round(carried) - given;
      out.push(n);
      given += n;
    }
    return out;
  };

  const left = count - court.length;
  if (kind === 'spiral') {
    const nCluster = Math.round(left * SHARES.cluster);
    const nBetween = Math.round(left * SHARES.between);
    const nLoner = left - nCluster - nBetween;
    const perArm = Math.max(CLUSTER.perArmLeast, Math.min(CLUSTER.perArmMost, Math.round(nCluster / (arms.arms * CLUSTER.size))));
    // The knots' middles: along each arm, never nearer than `apart` to another knot. Some gaps are only a knot's width (a chain
    // of knots), a few are REACHES: an empty stretch of at least `reach` between one knot's edge and the next's.
    const centres: { p: Pt; arm: number; dir: { x: number; z: number }; stretch: number }[] = [];
    const bridges: { p: Pt; arm: number }[] = [];
    const arc = (armOut(1) - armIn(1)) / pitchSin;
    for (let k = 0; k < arms.arms; k += 1) {
      const usable = arc - 270;
      // As many knots as fit with the reaches in (an open, short arm holds fewer; one too short for five long knots holds
      // five round ones).
      let half: number = CLUSTER.half;
      let stretch: number = CLUSTER.stretch;
      let touch = Math.max(CLUSTER.apart, 1.5 * half);
      let wide = 2 * half + CLUSTER.reach;
      let n = perArm;
      const reaches = (m: number): number => Math.min(m - 1, CLUSTER.reaches);
      const needs = (m: number): number => (m - 1 - reaches(m)) * touch + reaches(m) * wide;
      while (n > 5 && needs(n) > usable) n -= 1;
      if (needs(n) > usable) {
        half = CLUSTER.compact;
        stretch = 1;
        touch = Math.max(CLUSTER.apart, 1.5 * half);
        wide = 2 * half + CLUSTER.reach;
      }
      const nReach = reaches(n);
      const isReach = Array.from({ length: n - 1 }, (_, j) => j);
      for (let i = isReach.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [isReach[i], isReach[j]] = [isReach[j], isReach[i]];
      }
      const reachSet = new Set(isReach.slice(0, nReach));
      const base = (n - 1 - nReach) * touch + nReach * wide;
      const spare = Math.max(0, usable - base) * (0.6 + 0.4 * random());
      const w = Array.from({ length: n - 1 }, (_, j) => (reachSet.has(j) ? 0.3 + random() : 0));
      const wsum = w.reduce((a, b) => a + b, 0) || 1;
      let s = 135;
      for (let j = 0; j < n; j += 1) {
        if (j > 0) s += (reachSet.has(j - 1) ? wide : touch) + (spare * w[j - 1]) / wsum;
        const r = armIn(1) + s * pitchSin;
        let p = onArm(1, k, r, 0);
        for (let tries = 0; tries < 30; tries += 1) {
          const a = armAngle(arms, k, r, 1) + normal() * (50 / r);
          const y = Math.max(-200, Math.min(200, normal() * 80));
          p = { x: r * Math.cos(a), y, z: r * Math.sin(a) };
          let ok = Math.hypot(p.x, p.y, p.z) >= gulf + CLUSTER.scatter;
          for (const c of centres) if (Math.hypot(c.p.x - p.x, c.p.y - p.y, c.p.z - p.z) < CLUSTER.apart) ok = false;
          if (ok) break;
        }
        // Where two knots run into one another, a thread of suns joins them (the arm's body between the beads).
        if (j > 0 && !reachSet.has(j - 1)) {
          const q = centres[centres.length - 1].p;
          bridges.push({ p: { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: (p.z + q.z) / 2 }, arm: k });
        }
        // The arm's own direction here (a log spiral crosses each circle at its pitch), for stretching the knot along it.
        const at = Math.atan2(p.z, p.x);
        const pitch = (arms.pitch * Math.PI) / 180;
        const dir = { x: Math.sin(pitch) * Math.cos(at) - Math.cos(pitch) * Math.sin(at), z: Math.sin(pitch) * Math.sin(at) + Math.cos(pitch) * Math.cos(at) };
        centres.push({ p, arm: k, dir, stretch });
      }
    }
    // The knots' suns.
    const sizes = split(nCluster, centres.length);
    centres.forEach((c, i) => {
      for (let m = 0; m < sizes[i]; m += 1) place(around(c.p, Math.max(CLUSTER.scatter, 75 * Math.sqrt(sizes[i])), 0.3, c.dir, c.stretch), ROLE.cluster, c.arm, minApart, false);
    });
    // Between: on a knot's fringe or in the bulge (or bar).
    for (let m = 0; m < nBetween; m += 1) {
      if (random() < 0.45) place(() => inBulge(g), ROLE.bulge, -1);
      else if (bridges.length > 0 && random() < 0.6) {
        const b = bridges[Math.floor(random() * bridges.length)];
        place((fails) => around(b.p, 120 + 120 * random(), 0.4)(fails), ROLE.between, b.arm);
      } else {
        const c = centres[Math.floor(random() * centres.length)];
        place((fails) => around(c.p, CLUSTER.scatter + 90 + 260 * random(), 0.5)(fails), ROLE.between, c.arm);
      }
    }
    // Loners: half way between two arms, far from everything.
    for (let m = 0; m < nLoner; m += 1) {
      const k = Math.floor(random() * arms.arms);
      place(
        (fails) => onArm(g, k, armIn(g) + (armOut(g) * (1.2 + fails / 1500) - armIn(g)) * random() ** 0.6, 0.12, Math.PI / arms.arms),
        ROLE.loner,
        -1,
        LONER_APART,
        false,
        LONER_LEAST,
      );
    }
  } else if (kind === 'giant') {
    // 40% in five to nine tight balls anywhere in the swarm; the rest as the swarm was.
    const nBall = Math.round(left * BALLS.share);
    const balls = BALLS.least + Math.floor(random() * (BALLS.most - BALLS.least + 1));
    const centres: Pt[] = [];
    while (centres.length < balls) {
      const p = shape(1);
      if (Math.hypot(p.x, p.y, p.z) >= gulf + BALLS.scatter) centres.push(p);
    }
    const sizes = split(nBall, balls);
    centres.forEach((c, i) => {
      for (let m = 0; m < sizes[i]; m += 1) place(around(c, Math.max(BALLS.scatter, 100 * Math.cbrt(sizes[i])), 0.6), ROLE.ball, -1, minApart, false);
    });
    for (let m = nBall; m < left; m += 1) place(() => shape(g), ROLE.swarm, -1);
  } else {
    for (let m = 0; m < left; m += 1) place(() => shape(g), ROLE.swarm, -1);
  }

  // Dealt to the systems by a seeded shuffle, so SYSTEMS (and a phase's thinning) thins the whole shape evenly.
  for (let i = others.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  const slots: Pt[] = court.map((i) => ({ x: xs[i], y: ys[i], z: zs[i] })).concat(others.map((o) => o.p));
  const roles = new Uint8Array(slots.length);
  const armOf = new Int8Array(slots.length).fill(-1);
  for (let i = 0; i < others.length; i += 1) {
    roles[court.length + i] = others[i].role;
    armOf[court.length + i] = others[i].arm;
  }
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
  return { kind, span: SPAN, systems: placed, holes, heart, gulf, court, radius, acrossLy: radius * 2 * LY_PER_UNIT, arms, minApart, version: LAYOUT_VERSION, roles, armOf };
}
