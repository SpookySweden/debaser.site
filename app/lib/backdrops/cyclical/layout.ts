import type { Steps } from '../shared/slices';
import { seeded } from '../starfieldplus/universe';
import type { Hole, StarSystem } from '../starfieldplus/universe';
import type { Skeleton } from './skeleton';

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
export const LY_PER_UNIT = 23; /* REAL C2 */
/** No two systems nearer than this, centre to centre (or 2.5 times the widest system's reach, if that is more: `minApartOf`). */
export const MIN_APART = 140; /* REAL C2 */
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
export const SMALL_HOLES = 11; /* REAL C7 */
/** The gulf round a heart of radius `r`: no system nearer than this. */
export const gulfOf = (r: number): number => Math.max(6 * r, 240); /* REAL C4 */

/**
 * What a spiral's arms are (OMEGA GRAND, the one shared thing): how many, how open (`pitch`, degrees), how long the bright bar
 * is (`bar`, as a fraction of the radius; 0 none) and how far the whole is turned (`turn`, radians). The systems, the grains
 * and the clouds all read arms only through this and `armAngle`, so they always agree.
 */
export type Arms = { arms: number; pitch: number; bar: number; turn: number; each: ArmLook[]; spurs: Spur[] };
/**
 * One arm's own look (arms are not equal): its pitch (degrees; `Arms.pitch` is the common one it differs from), its brightness
 * (1: the lead arm; the others less, so fewer suns and fewer grains), its reach (the share of the radius it runs to) and how far
 * it wanders off a clean curve (radians; one arm wanders).
 */
export type ArmLook = { pitch: number; bright: number; reach: number; wander: number };
/**
 * A spur: a short branch peeling off arm `arm` outward from radius `from` (at scale 1), at a steeper `pitch` (degrees), running
 * `length` further out and fading; `knot`: a knot of suns at its root. Read the spur's angle with `spurAngle`.
 */
export type Spur = { arm: number; from: number; pitch: number; length: number; knot: boolean };

/** How long a bar is, as a fraction of a spiral's radius, and how much longer than wide (the bulge along it). */
export const BAR = { length: 0.3, stretch: 2.2 };

/**
 * A galaxy's arms from its kind and seed (OMEGA GRAND part 5). A spiral: two arms 60%, three arms 15%, two arms springing from
 * a bar 25%; pitch 14 to 24 degrees; the whole turned by the seed. A dwarf or a giant has none to speak of (today's values).
 */
export function armsOf(kind: Kind, seed: number): Arms {
  if (kind !== 'spiral') return { arms: 2, pitch: 18, bar: 0, turn: 0, each: [0, 1].map(() => ({ pitch: 18, bright: 1, reach: 1, wander: 0 })), spurs: [] };
  const random = seeded((seed ^ 0x6b3f1a95) >>> 0);
  const which = random();
  const pitch = 14 + random() * 10;
  const turn = random() * Math.PI * 2;
  const base = which < 0.6 ? { arms: 2, bar: 0 } : which < 0.75 ? { arms: 3, bar: 0 } : { arms: 2, bar: BAR.length };
  // Not equal (drawn after the old fields, so those are what they were): one lead arm, brighter and longer; each its own pitch; one wanders.
  const lead = Math.floor(random() * base.arms);
  const wanderer = Math.floor(random() * base.arms);
  const each: ArmLook[] = [];
  for (let k = 0; k < base.arms; k += 1) {
    const own = k === lead ? pitch : Math.max(11, Math.min(28, pitch + (random() < 0.5 ? -1 : 1) * (2 + 2.5 * random())));
    each.push({ pitch: own, bright: k === lead ? 1 : 0.5 + 0.3 * random(), reach: k === lead ? 1 : 0.72 + 0.18 * random(), wander: k === wanderer ? 0.28 : 0.04 });
  }
  // Two to five spurs, peeling off an arm's outer edge at a steeper pitch.
  const low = base.bar > 0 ? base.bar * RADIUS.spiral : 500;
  const spurs: Spur[] = [];
  const nSpurs = 2 + Math.floor(random() * 4);
  for (let n = 0; n < nSpurs; n += 1) {
    const arm = Math.floor(random() * base.arms);
    const from = low + (RADIUS.spiral * each[arm].reach - low) * (0.3 + 0.45 * random());
    spurs.push({ arm, from, pitch: each[arm].pitch + 12 + random() * 16, length: 220 + random() * 420, knot: random() < 0.5 });
  }
  return { ...base, pitch, turn, each, spurs };
}

/**
 * The angle (radians) of arm `k` at radius `r`, for a shape at scale `g` (1 as first dealt): a logarithmic spiral from 400 g, or
 * from the bar's ends (at the bar's length, along the angle `turn`) where there is a bar.
 */
export function armAngle(a: Arms, k: number, r: number, g: number): number {
  const from = a.bar > 0 ? a.bar * RADIUS.spiral * g : 400 * g;
  const look = a.each[k];
  const wobble = look === undefined ? 0 : look.wander * Math.sin(2.6 * Math.log(r / from));
  return a.turn + (k * Math.PI * 2) / a.arms + Math.log(r / from) / Math.tan(((look === undefined ? a.pitch : look.pitch) * Math.PI) / 180) + wobble;
}

/** The angle of spur `s` at radius `r` (r from `s.from` outward), at scale `g`: from the arm's angle at its root, at the spur's own pitch. */
export function spurAngle(a: Arms, s: Spur, r: number, g: number): number {
  return armAngle(a, s.arm, s.from * g, g) + Math.log(r / (s.from * g)) / Math.tan((s.pitch * Math.PI) / 180);
}

/**
 * The layout's version. A saved scene keeps things by place (bodies added in a galaxy); a layout that moves the suns bumps this,
 * and what was kept under another is let go (`scene-live.ts`). 1: the first islands. 2: arms, clusters and gaps (GRAND part 5). 3: unequal arms, wider spines, spurs.
 * 4: a spiral's suns by place (LIVING SKY part 5: knots where the field's gas and stars are richest, loners out in the dark, the rest thinned in poor stretches).
 * 5: one bump shared by three (agreed 2026-12-12, no second): SCALE STRETCH V1 THE DEAL (`variety.ts`: pairs, triples, many
 * moons, tight cold systems, after the layout), GALAXY-MEANING M3 (`sorts.ts` sortSystems, before the layout) and M2's seats.
 */
export const LAYOUT_VERSION = 5;

/** What a placed system is, in `Layout.roles`. */
export const ROLE = { court: 0, cluster: 1, between: 2, loner: 3, bulge: 4, ball: 5, swarm: 6, spine: 7, spur: 8, far: 9, rich: 10, hub: 11, anchor: 12 } as const;

/** What the layout asks of the galaxy's field at a place (`field.ts`'s `FieldAt`, the same shape). */
export type PlaceAt = { stars: number; gas: number; dust: number; young: number; arm: number };
/** The one thing a spiral's layout needs of its field: `fieldFor(kind, seed, RADIUS[kind], 'young')`, handed in (the field reads this file, so this file cannot read it). */
export type PlaceField = { at(x: number, y: number, z: number, out?: PlaceAt): PlaceAt };

/**
 * A spiral's suns by place (LIVING SKY part 5), all used only when `layoutGalaxy` is given a field (`opts.field`): a knot's centre is the
 * richest (gas times stars) of `clusterTries` places that would do; a spine sun is kept with the chance `spineKeeps` plus the arm's own
 * gas over `spineGas` (twelve tries, then taken anyway), so a poor stretch is thinned (not emptied: the knots have taken the room in the
 * rich ones); the least apart grows from 140 at the heart to `apartMost` at the rim as the stars thin (`140 / sqrt(stars)`, stars held
 * to at least `starsLeast`; for the spine and spurs only, and `apartMost` is 150 not the design's 440: 224 suns kept 440 apart at the
 * rim need a galaxy twice as wide, 160 costs 9%, 150 costs 2%); the knots stay packed by design;
 * 7% are loners between the arms and 3% (3 to 9) are OUT, in the dark: `farRing` of the radius from the middle in the plane, or
 * `farHigh` over or under it, `farApart` from every sun where room is found (down to `farFloor`). `lonely` is read off the three nearest.
 */
export const BY_PLACE = {
  clusterTries: 8,
  spineKeeps: 0,
  spineGas: 0.8,
  apartMost: 150,
  starsLeast: 0.1,
  betweenShare: 0.07,
  farShare: 0.03,
  farLeast: 3,
  farMost: 9,
  farRing: [1.15, 1.8],
  farHigh: [1100, 1500],
  farApart: 1100,
  farFloor: 700,
  lonelyNear: 250,
  lonelyFar: 1750,
};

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
  /** Per system: how lonely, 0 (crowded: the mean of its three nearest within `BY_PLACE.lonelyNear`) to 1 (`lonelyFar` or more). */
  lonely: Float32Array;
  /** SKY (LIVING SKY part 9): how many of `systems` are the galaxy's own (the first, in rank order); the rest, role `ROLE.rich`, are the suns only the dial's RICH end shows. */
  core: number;
  /**
   * GALAXY MEANING M2: per skeleton seat, the list place of the system that sits on it (-1: none, or beyond the count; empty with no
   * skeleton). `charted`: per system, 1 where the skeleton's uncharted part reads under 0.5 (all 1 with no skeleton). `knots`: where each
   * of a spiral's knots was centred and how many suns it holds (with a skeleton the biggest sits on an anchor seat).
   */
  seats: Int16Array;
  charted: Uint8Array;
  knots: { x: number; y: number; z: number; n: number }[];
};

type Pt = { x: number; y: number; z: number };

/** A skeleton and the list place of each of its seats (`seats.ts` `seatPlaces`): the layout puts a sun exactly on every seat whose place is inside the count. */
export type Seated = { skeleton: Skeleton; places: Int16Array };

/** A heart's radius from the seed: spirals 6 to 14, giants 16 to 36, a dwarf none (a seat or home passes its own). */
export function heartRadius(kind: Kind, seed: number): number {
  if (kind === 'dwarf') return 0;
  const random = seeded((seed ^ 0x2a5d3c71) >>> 0);
  return kind === 'spiral' ? 6 + random() * 8 : 16 + random() * 20;
}

const CELL = 256;
const key = (ix: number, iy: number, iz: number): number => (ix + 512) * 1048576 + (iy + 512) * 1024 + (iz + 512);

/** A spiral's systems (Luke's call, 2026-12-11): 45% on the arms' own spines, 35% in knots, 8% in the bulge, the rest scattered. */
export const SHARES = { spine: 0.45, cluster: 0.35, bulge: 0.08, spur: 0.15 };
/**
 * An arm's spine: a band along the arm's curve, thick at its middle and thinning outward (`width` at the core end, losing
 * `taper` of it by the rim), its edge ragged; suns thin outward by `thin` (the power of the draw); each arm is broken once
 * with chance `broken` (a gap of `gapLeast` to `gapMost` along the arm), the others whole.
 */
export const SPINE = { width: 330, taper: 0.45, thin: 1.2, broken: 0.5, gapLeast: 650, gapMost: 1000 };
/** Knots: sizes follow a power law (`tail`), from `smallest` up to `largest`; the first two are always big. Drawn out along the arm. */
export const CLUSTER = { smallest: 2, largest: 25, tail: 1.1, big: 15, apart: 450, scatter: 70, least: 150, stretch: 2, off: 230, lean: 0.2 };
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
export function layoutGalaxy(kind: Kind, seed: number, input: readonly StarSystem[], opts: LayoutOpts = {}): Layout {
  const steps = layoutSteps(kind, seed, input, opts);
  for (;;) {
    const step = steps.next();
    if (step.done === true) return step.value;
  }
}
type LayoutOpts = { heartR?: number; count?: number; field?: PlaceField; rich?: number; seated?: Seated };

/** The same, a sun or so at a time (NO HITCH: a galaxy is made ahead, over pictures). */
export function* layoutSteps(kind: Kind, seed: number, input: readonly StarSystem[], opts: LayoutOpts = {}): Steps<Layout> {
  const SK = opts.seated?.skeleton;
  const PLACES = opts.seated?.places;
  const random = seeded((seed ^ 0x51ed270b) >>> 0);
  const count = Math.min(input.length, Math.max(1, Math.floor(opts.count ?? COUNTS[kind])));
  const hasHeart = kind !== 'dwarf';
  const heartR = hasHeart ? (opts.heartR ?? SK?.heartR ?? heartRadius(kind, seed)) : 0;
  const gulf = hasHeart ? gulfOf(heartR) : 0;
  const minApart = minApartOf(input.slice(0, count));
  const arms = armsOf(kind, seed);
  const pitchOf = (k: number): number => ((arms.each[k]?.pitch ?? arms.pitch) * Math.PI) / 180;
  const sinOf = (k: number): number => Math.sin(pitchOf(k));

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
  // A dwarf: a lopsided, bent smear (dense at one end, a long tail at the other) with one or two knots on it.
  const smearOwn = random() * Math.PI * 2;
  // With a skeleton the smear lies as the skeleton's clumps do (its `turn`), so a clump seat is on the smear.
  const smearTurn = SK?.turn ?? smearOwn;
  const smearKnots = kind === 'dwarf' ? 1 + (random() < 0.5 ? 1 : 0) : 0;
  const smearAt = (t: number, across: number, g: number): Pt => {
    const u = t * 1100 * g;
    const v = across * g + 300 * t * t * g;
    const c = Math.cos(smearTurn);
    const s = Math.sin(smearTurn);
    return { x: u * c - v * s, y: 0, z: u * s + v * c };
  };

  /** Where a spiral's arms begin (the bar's end, or 500) and end, at scale `g`. */
  const armIn = (g: number): number => (arms.bar > 0 ? arms.bar * RADIUS.spiral : 500) * g;
  const armOut = (g: number): number => RADIUS.spiral * g;
  /** Where arm `k` ends (the lead arm runs furthest). */
  const outOf = (k: number, g: number): number => RADIUS.spiral * g * (arms.each[k]?.reach ?? 1);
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
      const t = 1 - 2 * random() ** 2.6;
      const wide = 330 * (1 - 0.35 * ((t + 1) / 2));
      const p = smearAt(t, Math.max(-2, Math.min(2, normal())) * wide, g);
      return { x: p.x, y: Math.max(-2, Math.min(2, normal())) * 110 * g, z: p.z };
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

  // GALAXY MEANING M2: the skeleton's rogue holes (cause ROGUE HOLES): no sun is put nearer one than a small hole's clearance.
  const rogueAt: Pt[] = SK === undefined || SK.cause !== 'holes' ? [] : SK.rogue.map((d) => ({ x: d.x, y: d.y, z: d.z }));

  /** Whether no placed system is nearer `p` than `need` (a short grid look for a near need, a scan that gives up early for a far one), and no rogue hole is near. */
  const clear = (p: Pt, need: number): boolean => {
    for (const h of rogueAt) if ((h.x - p.x) ** 2 + (h.y - p.y) ** 2 + (h.z - p.z) ** 2 < HOLE_CLEAR * HOLE_CLEAR) return false;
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
      // With a skeleton the court sits on its six court seats (the ring above is still drawn, so what comes after is dealt as it was).
      const seat = SK === undefined ? undefined : SK.seats[SK.court[n]];
      add(seat !== undefined ? { x: seat.x, y: seat.y, z: seat.z } : { x: u.x * c + v.x * s, y: u.y * c + v.y * s, z: u.z * c + v.z * s });
    }
  }

  // GALAXY MEANING M2: a sun exactly on every other seat whose list place is inside the count (anchor, hub, spur, ball, clump), put
  // down before any other, so the rest keep clear of them. Their list places are fixed (`seats.ts`), not dealt.
  const seatSuns: { place: number; p: Pt; role: number; arm: number; seat: number }[] = [];
  if (SK !== undefined && PLACES !== undefined) {
    SK.seats.forEach((s, i) => {
      const place = PLACES[i];
      if (s.role === 'court' || place === undefined || place < 0 || place >= count) return;
      const role = s.anchor ? ROLE.anchor : s.role === 'hub' ? ROLE.hub : s.role === 'spur' ? ROLE.spur : ROLE.ball;
      seatSuns.push({ place, p: { x: s.x, y: s.y, z: s.z }, role, arm: s.arm, seat: i });
      add({ x: s.x, y: s.y, z: s.z });
    });
  }

  // The rest: each placed nearer than `minApart` to none and inside the gulf not at all. Where the shape is too full for the
  // count it grows a few percent and carries on; a knot's members widen their scatter instead.
  let g = 1;
  // The field (LIVING SKY part 5), read at the shape's scale 1: a place at scale `g` is looked up as it was dealt.
  const field = kind === 'spiral' ? opts.field : undefined;
  const scratch: PlaceAt = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  const seen = (p: Pt): PlaceAt => (field as PlaceField).at(p.x / g, p.y / g, p.z / g, scratch);
  /** How many times `minApart` a new sun at `p` keeps from the others: 1 where the stars are thick, up to `apartMost / 140` where they thin. */
  const apartScale = (p: Pt): number => (field === undefined ? 1 : Math.min(BY_PLACE.apartMost / MIN_APART, 1 / Math.sqrt(Math.max(BY_PLACE.starsLeast, seen(p).stars))));
  type Other = { p: Pt; role: number; arm: number };
  const others: Other[] = [];
  const knots: { x: number; y: number; z: number; n: number }[] = [];
  /** Tries `make(fails)` until a place fits; `make` may use the number of fails so far to reach wider. */
  const place = (make: (fails: number) => Pt, role: number, arm: number, apart = minApart, grows = true, floor = minApart, byStars = false): void => {
    let fails = 0;
    for (;;) {
      // A loner that finds no room this alone settles for less, a little at a time, down to as near as any system may be.
      const p = make(fails);
      const need = Math.max(floor, apart * (1 - fails / 900)) * (byStars ? apartScale(p) : 1);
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

  const left = count - court.length - seatSuns.length;
  if (kind === 'spiral') {
    const nCluster = Math.round(left * SHARES.cluster);
    const nBulge = Math.round(left * SHARES.bulge);
    // With a field: 7% loners between the arms and 3% (3 to 9) OUT in the dark; the spines take what is left of the old 12%.
    const nFar = field === undefined ? 0 : Math.min(BY_PLACE.farMost, Math.max(BY_PLACE.farLeast, Math.round(left * BY_PLACE.farShare)));
    const nSpineAll = field === undefined ? Math.round(left * SHARES.spine) : left - nCluster - nBulge - nFar - Math.round(left * BY_PLACE.betweenShare);
    const nSpur = arms.spurs.length > 0 ? Math.round(nSpineAll * SHARES.spur) : 0;
    const nSpine = nSpineAll - nSpur;
    const nLoner = left - nSpineAll - nCluster - nBulge - nFar;
    const spanOf = (k: number): number => outOf(k, 1) - armIn(1);
    // Each arm broken once or whole (with two or more arms, never all alike).
    const broken = Array.from({ length: arms.arms }, () => random() < SPINE.broken);
    if (arms.arms > 1 && broken.every((b) => b === broken[0])) broken[Math.floor(random() * arms.arms)] = !broken[0];
    const gapsOwn = broken.map((b, k) => {
      const from = armIn(1) + spanOf(k) * (0.28 + 0.4 * random());
      return b ? { from, to: from + (SPINE.gapLeast + random() * (SPINE.gapMost - SPINE.gapLeast)) * sinOf(k) } : null;
    });
    // With a skeleton the gaps are its own (the trunks break where the spines do); the draws above are still made, so the rest is dealt as before.
    const gaps = SK !== undefined ? SK.gaps : gapsOwn;
    const inGap = (k: number, r: number, margin = 0): boolean => {
      const gap = gaps[k];
      return gap !== null && r > gap.from - margin * sinOf(k) && r < gap.to + margin * sinOf(k);
    };
    // The spine's ragged edge: a smooth wobble of its width along the arm, its own for each arm.
    const wob = Array.from({ length: arms.arms }, () => [random() * 6.3, random() * 6.3, random() * 6.3]);
    const rough = (k: number, r: number): number => 0.5 + 0.5 * (0.5 * Math.sin(r / 150 + wob[k][0]) + 0.3 * Math.sin(r / 330 + wob[k][1]) + 0.2 * Math.sin(r / 700 + wob[k][2]));
    const direction = (p: Pt, k: number): { x: number; z: number } => {
      const pitch = pitchOf(k);
      const at = Math.atan2(p.z, p.x);
      return { x: Math.sin(pitch) * Math.cos(at) - Math.cos(pitch) * Math.sin(at), z: Math.sin(pitch) * Math.sin(at) + Math.cos(pitch) * Math.cos(at) };
    };

    // Knots: sizes by a power law (a few big, many of two to four), at irregular spots by the arms, drawn out along them.
    const sizes: number[] = [];
    let rest = nCluster;
    while (rest > 0) {
      let s = sizes.length < 2 && nCluster >= 50 ? CLUSTER.big + Math.floor(random() * (CLUSTER.largest - CLUSTER.big + 1)) : Math.floor(CLUSTER.smallest * (1 - random()) ** (-1 / CLUSTER.tail));
      s = Math.min(s, CLUSTER.largest, rest);
      if (rest - s === 1) s += 1;
      if (s < 1) s = 1;
      sizes.push(s);
      rest -= s;
    }
    const centres: { p: Pt; arm: number; dir: { x: number; z: number }; n: number; r: number }[] = [];
    // GALAXY MEANING M2: the biggest knot's middle is the best-ranked anchor seat that lies on an arm (the others are found as before).
    const knotSeat = SK === undefined ? undefined : SK.anchors.map((i) => seatSuns.find((q) => q.seat === i)).find((q) => q !== undefined && q.arm >= 0);
    for (const n of sizes) {
      const scatter = Math.max(CLUSTER.least, CLUSTER.scatter * Math.sqrt(n));
      if (centres.length === 0 && knotSeat !== undefined) {
        const d = direction(knotSeat.p, knotSeat.arm);
        centres.push({ p: knotSeat.p, arm: knotSeat.arm, dir: d, n, r: Math.hypot(knotSeat.p.x, knotSeat.p.z) });
        continue;
      }
      let best: (typeof centres)[number] | null = null;
      // With a field the richest (gas times stars) of `clusterTries` places that would do; without, the first.
      let bestRich = -1;
      let kept = 0;
      const wanted = field === undefined ? 1 : BY_PLACE.clusterTries;
      for (let tries = 0; tries < 400 && kept < wanted; tries += 1) {
        const k = Math.floor(random() * arms.arms);
        const r = armIn(1) + spanOf(k) * (0.06 + 0.94 * random() ** 1.15);
        if (inGap(k, r, 250)) continue;
        const a = armAngle(arms, k, r, 1) + (normal() * CLUSTER.off) / r;
        const p = { x: r * Math.cos(a), y: Math.max(-200, Math.min(200, normal() * 80)), z: r * Math.sin(a) };
        if (Math.hypot(p.x, p.y, p.z) < gulf + scatter) continue;
        if (tries < 80 && centres.some((c) => Math.hypot(c.p.x - p.x, c.p.y - p.y, c.p.z - p.z) < CLUSTER.apart + 10 * Math.sqrt(n * c.n))) continue;
        const d = direction(p, k);
        const lean = normal() * CLUSTER.lean;
        // How rich the stretch of arm is, read on the arm's own line (the knot's sideways stray is its own, not the arm's).
        const line = field === undefined ? null : seen({ x: r * Math.cos(armAngle(arms, k, r, 1)), y: 0, z: r * Math.sin(armAngle(arms, k, r, 1)) });
        const rich = line === null ? 0 : line.gas * line.stars;
        kept += 1;
        if (best === null || rich > bestRich) {
          bestRich = rich;
          best = { p, arm: k, dir: { x: d.x * Math.cos(lean) - d.z * Math.sin(lean), z: d.x * Math.sin(lean) + d.z * Math.cos(lean) }, n, r };
        }
      }
      if (best !== null) centres.push(best);
      yield;
    }
    for (const c of centres) {
      knots.push({ x: c.p.x, y: c.p.y, z: c.p.z, n: c.n });
      const scatter = Math.max(CLUSTER.least, CLUSTER.scatter * Math.sqrt(c.n));
      for (let m = 0; m < c.n; m += 1) {
        place(around(c.p, scatter, 0.3, c.dir, CLUSTER.stretch), ROLE.cluster, c.arm, minApart, false);
        yield;
      }
    }
    // The spines.
    const weight = arms.each.map((e, k) => e.bright * spanOf(k));
    const weightSum = weight.reduce((a, b) => a + b, 0);
    const pickArm = (): number => {
      let u = random() * weightSum;
      for (let k = 0; k < weight.length; k += 1) {
        u -= weight[k];
        if (u <= 0) return k;
      }
      return weight.length - 1;
    };
    for (let m = 0; m < nSpine; m += 1) {
      const k = pickArm();
      place(
        (fails) => {
          for (let again = 0; ; again += 1) {
            let r = armIn(g) + spanOf(k) * g * random() ** SPINE.thin;
            while (inGap(k, r / g)) r = armIn(g) + spanOf(k) * g * random() ** SPINE.thin;
            const t = (r / g - armIn(1)) / spanOf(k);
            // The band swells and pinches along the arm; the suns spread through it (half evenly across, half toward the middle).
            const sigma = SPINE.width * (1 - SPINE.taper * t) * (0.35 + 1.1 * rough(k, r)) * (1 + fails / 120);
            const z = random() < 0.55 ? random() * 2 - 1 : Math.max(-1, Math.min(1, normal() / 1.8));
            const off = z * sigma * 1.4;
            const a = armAngle(arms, k, r, g) + off / r;
            const p = { x: r * Math.cos(a), y: Math.max(-200, Math.min(200, normal() * 80)) * g, z: r * Math.sin(a) };
            // With a field a poor stretch of the arm (its gas on the arm's own line, not at the sun's sideways stray) keeps only some of its suns (a few tries, then it is taken anyway).
            if (field === undefined || again >= 12) return p;
            const line = seen({ x: r * Math.cos(armAngle(arms, k, r, g)), y: 0, z: r * Math.sin(armAngle(arms, k, r, g)) });
            if (random() < BY_PLACE.spineKeeps + (1 - BY_PLACE.spineKeeps) * Math.min(1, line.gas / BY_PLACE.spineGas)) return p;
          }
        },
        ROLE.spine,
        k,
        minApart,
        true,
        minApart,
        true,
      );
      yield;
    }
    // Spurs: short branches peeling off an arm's outer edge, fading outward; some with a knot at the root.
    for (const [n, s] of arms.spurs.entries()) {
      const mine = Math.round(((n + 1) * nSpur) / arms.spurs.length) - Math.round((n * nSpur) / arms.spurs.length);
      const root = s.knot ? Math.min(6, Math.max(0, mine - 2)) : 0;
      const ra = armAngle(arms, s.arm, s.from * g, g);
      const rp = { x: s.from * g * Math.cos(ra), y: 0, z: s.from * g * Math.sin(ra) };
      for (let m = 0; m < root; m += 1) place(around(rp, 150, 0.3), ROLE.spur, s.arm, minApart, false);
      for (let m = root; m < mine; m += 1) {
        place(
          (fails) => {
            const u = random() ** 1.3;
            const r = s.from * g + s.length * g * u;
            const a = spurAngle(arms, s, r, g) + (normal() * 90 * (1 - 0.6 * u) * (1 + fails / 120)) / r;
            return { x: r * Math.cos(a), y: Math.max(-200, Math.min(200, normal() * 80)) * g, z: r * Math.sin(a) };
          },
          ROLE.spur,
          s.arm,
          minApart,
          true,
          minApart,
          true,
        );
        yield;
      }
    }
    for (let m = 0; m < nBulge; m += 1) {
      place(() => inBulge(g), ROLE.bulge, -1);
      yield;
    }
    // Loners: half way between two arms, far from everything.
    for (let m = 0; m < nLoner; m += 1) {
      const k = Math.floor(random() * arms.arms);
      place(
        (fails) => onArm(g, k, armIn(g) + (outOf(k, g) * (1.2 + fails / 1500) - armIn(g)) * random() ** 0.6, 0.12, Math.PI / arms.arms),
        ROLE.loner,
        -1,
        LONER_APART,
        false,
        LONER_LEAST,
      );
      yield;
    }
    // Loners OUT (with a field): out past the rim in the plane, or high over (or under) the disc, nothing near.
    for (let m = 0; m < nFar; m += 1) {
      place(
        () => {
          const turn = random() * Math.PI * 2;
          if (random() < 0.5) {
            const r = RADIUS.spiral * g * (BY_PLACE.farRing[0] + (BY_PLACE.farRing[1] - BY_PLACE.farRing[0]) * random());
            return { x: r * Math.cos(turn), y: normal() * 120 * g, z: r * Math.sin(turn) };
          }
          const h = (BY_PLACE.farHigh[0] + (BY_PLACE.farHigh[1] - BY_PLACE.farHigh[0]) * random()) * (random() < 0.5 ? -1 : 1) * g;
          const r = RADIUS.spiral * g * 0.9 * Math.sqrt(random());
          return { x: r * Math.cos(turn), y: h, z: r * Math.sin(turn) };
        },
        ROLE.far,
        -1,
        BY_PLACE.farApart,
        false,
        BY_PLACE.farFloor,
      );
      yield;
    }
  } else if (kind === 'giant') {
    // 40% in five to nine tight balls anywhere in the swarm; the rest as the swarm was.
    const nBall = Math.round(left * BALLS.share);
    const ballsOwn = BALLS.least + Math.floor(random() * (BALLS.most - BALLS.least + 1));
    // With a skeleton the balls are its ball seats (a ball's middle holds the seat's sun); the draw above is still made.
    const ballSeats: Pt[] = SK === undefined ? [] : SK.seats.filter((s) => s.role === 'ball').map((s) => ({ x: s.x, y: s.y, z: s.z }));
    const balls = ballSeats.length > 0 ? ballSeats.length : ballsOwn;
    const centres: Pt[] = ballSeats.slice();
    while (centres.length < balls) {
      const p = shape(1);
      if (Math.hypot(p.x, p.y, p.z) >= gulf + BALLS.scatter) centres.push(p);
    }
    const sizes = split(nBall, balls);
    for (const [i, c] of centres.entries()) {
      knots.push({ x: c.x, y: c.y, z: c.z, n: sizes[i] });
      for (let m = 0; m < sizes[i]; m += 1) {
        place(around(c, Math.max(BALLS.scatter, 100 * Math.cbrt(sizes[i])), 0.6), ROLE.ball, -1, minApart, false);
        yield;
      }
    }
    for (let m = nBall; m < left; m += 1) {
      place(() => shape(g), ROLE.swarm, -1);
      yield;
    }
  } else {
    // A dwarf: one or two knots on the smear, then the smear.
    let rest = left;
    // With a skeleton the knots are its clump seats (a clump's middle holds the seat's sun); the draws are still made.
    const clumpSeats: Pt[] = SK === undefined ? [] : SK.seats.filter((s) => s.role === 'clump').map((s) => ({ x: s.x, y: s.y, z: s.z }));
    const knotsOf = clumpSeats.length > 0 ? clumpSeats.length : smearKnots;
    for (let i = 0; i < knotsOf; i += 1) {
      const own = smearAt(-0.3 + random() * 1.1, normal() * 120, 1);
      const c = clumpSeats[i] ?? own;
      const n = Math.min(rest, 10 + Math.floor(random() * 6));
      knots.push({ x: c.x, y: c.y, z: c.z, n });
      for (let m = 0; m < n; m += 1) {
        place(around(c, 140, 0.5), ROLE.ball, -1, minApart, false);
        yield;
      }
      rest -= n;
    }
    for (let m = 0; m < rest; m += 1) {
      place(() => shape(g), ROLE.swarm, -1);
      yield;
    }
  }

  // Dealt to the systems by a seeded shuffle, so SYSTEMS (and a phase's thinning) thins the whole shape evenly.
  for (let i = others.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  // The list places: the court first (0 to 5), every seat's sun at its own fixed place, then the dealt rest in the places left, in order.
  const total0 = court.length + seatSuns.length + others.length;
  const slots: Pt[] = new Array<Pt>(total0);
  const roles = new Uint8Array(total0);
  const armOf = new Int8Array(total0).fill(-1);
  const taken = new Uint8Array(total0);
  court.forEach((ci, n) => {
    slots[n] = { x: xs[ci], y: ys[ci], z: zs[ci] };
    roles[n] = ROLE.court;
    taken[n] = 1;
  });
  for (const s of seatSuns) {
    slots[s.place] = s.p;
    roles[s.place] = s.role;
    armOf[s.place] = s.arm;
    taken[s.place] = 1;
  }
  let nextFree = 0;
  for (const o of others) {
    while (taken[nextFree] === 1) nextFree += 1;
    slots[nextFree] = o.p;
    roles[nextFree] = o.role;
    armOf[nextFree] = o.arm;
    taken[nextFree] = 1;
  }
  const placed = new Array<StarSystem>(slots.length);
  for (let i = 0; i < slots.length; i += 1) placed[i] = { ...input[i], x: slots[i].x, y: slots[i].y, z: slots[i].z };

  // The holes: the heart first, then the small ones in the gaps (at least HOLE_CLEAR from any system, outside the gulf).
  const holes: (Hole | HeartHole)[] = [];
  const heart: HeartHole | null = hasHeart ? { x: 0, y: 0, z: 0, r: heartR, giant: true } : null;
  if (heart !== null) holes.push(heart);
  const small = hasHeart ? SMALL_HOLES : SMALL_HOLES + 1;
  for (let n = 0; n < small; n += 1) {
    yield;
    // GALAXY MEANING M2: in a galaxy whose uncharted part is ROGUE HOLES, the first small holes are the skeleton's own (suns kept clear of them above).
    const rogue = SK !== undefined && SK.cause === 'holes' ? SK.rogue[n] : undefined;
    if (rogue !== undefined) {
      holes.push({ x: rogue.x, y: rogue.y, z: rogue.z, r: rogue.r });
      continue;
    }
    const r = 0.5 + random() * 0.9; /* REAL C8 */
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

  // How lonely each is: the mean distance to its three nearest, 250 giving 0 and 1,750 giving 1.
  const lonely = new Float32Array(slots.length);
  for (let i = 0; i < slots.length; i += 1) {
    if (i % 40 === 0) yield;
    let a = Infinity;
    let b = Infinity;
    let c = Infinity;
    const px = slots[i].x;
    const py = slots[i].y;
    const pz = slots[i].z;
    // Squared distances (a plain loop: `Math.hypot` is slow in this many), the three smallest kept in order.
    for (let j = 0; j < slots.length; j += 1) {
      if (j === i) continue;
      const d = (slots[j].x - px) ** 2 + (slots[j].y - py) ** 2 + (slots[j].z - pz) ** 2;
      if (d < c) {
        c = d;
        if (c < b) [b, c] = [c, b];
        if (b < a) [a, b] = [b, a];
      }
    }
    const mean = Number.isFinite(c) ? (Math.sqrt(a) + Math.sqrt(b) + Math.sqrt(c)) / 3 : BY_PLACE.lonelyFar;
    lonely[i] = Math.max(0, Math.min(1, (mean - BY_PLACE.lonelyNear) / (BY_PLACE.lonelyFar - BY_PLACE.lonelyNear)));
  }

  // SKY (LIVING SKY part 9): the suns only the dial's RICH end shows, dealt once and last, so the first `core` are exactly as they were
  // (the dial moves a line along the order, never a place). They go where the stars are thick (a spiral's field), clear of the holes.
  const core = slots.length;
  const wantMore = Math.max(0, Math.min(input.length, Math.floor(opts.rich ?? 0)) - core);
  const more: Pt[] = [];
  for (let fails = 0; more.length < wantMore && fails < 20000; ) {
    if ((fails + more.length) % 8 === 0) yield;
    const p = shape(g * (1 + Math.min(0.3, fails / 4000)));
    const fits = Math.hypot(p.x, p.y, p.z) >= gulf && clear(p, minApart) && holes.every((h) => h === heart || Math.hypot(h.x - p.x, h.y - p.y, h.z - p.z) >= HOLE_CLEAR);
    if (fits && (field === undefined || random() < Math.min(1, seen(p).stars / 0.1))) {
      add(p);
      more.push(p);
    } else fails += 1;
  }
  for (let i = 0; i < more.length; i += 1) placed.push({ ...input[core + i], x: more[i].x, y: more[i].y, z: more[i].z });
  const total = core + more.length;
  const richRoles = new Uint8Array(total).fill(ROLE.rich);
  richRoles.set(roles);
  const richArm = new Int8Array(total).fill(-1);
  richArm.set(armOf);
  const richLonely = new Float32Array(total);
  richLonely.set(lonely);
  const every = slots.concat(more);
  for (let i = core; i < total; i += 1) {
    if (i % 40 === 0) yield;
    let a = Infinity;
    let b = Infinity;
    let c = Infinity;
    for (let j = 0; j < total; j += 1) {
      if (j === i) continue;
      const d = (every[j].x - every[i].x) ** 2 + (every[j].y - every[i].y) ** 2 + (every[j].z - every[i].z) ** 2;
      if (d < c) {
        c = d;
        if (c < b) [b, c] = [c, b];
        if (b < a) [a, b] = [b, a];
      }
    }
    const mean = Number.isFinite(c) ? (Math.sqrt(a) + Math.sqrt(b) + Math.sqrt(c)) / 3 : BY_PLACE.lonelyFar;
    richLonely[i] = Math.max(0, Math.min(1, (mean - BY_PLACE.lonelyNear) / (BY_PLACE.lonelyFar - BY_PLACE.lonelyNear)));
  }

  const radius = RADIUS[kind] * g;
  // GALAXY MEANING M2: which suns lie on the charted side (the skeleton's uncharted part reads under 0.5 there), and which sun sits on each seat.
  const charted = new Uint8Array(total).fill(1);
  if (SK !== undefined) for (let i = 0; i < total; i += 1) {
    if (i % 100 === 0) yield;
    charted[i] = SK.roughAt(every[i].x, every[i].y, every[i].z) < 0.5 ? 1 : 0;
  }
  const seats = new Int16Array(PLACES === undefined ? 0 : PLACES.length);
  for (let i = 0; i < seats.length; i += 1) seats[i] = PLACES !== undefined && PLACES[i] >= 0 && PLACES[i] < core && taken[PLACES[i]] === 1 ? PLACES[i] : -1;
  return { kind, span: SPAN, systems: placed, holes, heart, gulf, court, radius, acrossLy: radius * 2 * LY_PER_UNIT, arms, minApart, version: LAYOUT_VERSION, roles: richRoles, armOf: richArm, lonely: richLonely, core, seats, charted, knots };
}
