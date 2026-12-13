import { seeded } from '../starfieldplus/universe';
import { armAngle, armsOf, BALLS, gulfOf, RADIUS, spurAngle } from './layout';
import type { Arms, Kind } from './layout';

/**
 * GALAXY MEANING part M1, THE SKELETON (the thinker's GALAXY-MEANING.md): a galaxy's trunks, seats, anchor seats and its
 * uncharted part, worked out from its kind and seed alone, with no systems made. PORTABLE: pure and seeded, no clock, no
 * browser, nothing hooked up (the layout, the chart and the universe map will read it later, in that order).
 *
 * The one rule: SKELETON, then LAYOUT, then CHART. The layout puts real suns exactly on the seats; the chart joins the suns that
 * result. Every rung of the zoom then draws a subset of these same objects at their true places.
 *
 * Units are the galaxy's own, the heart at the origin (the layout's). `radius` is the shape's built radius (`Layout.radius`, a
 * few percent over the kind's `RADIUS`), `heartR` the heart's radius (`heartRadius`, or HOME's own). The character (whether a
 * part is uncharted, its cause, its size, the wealth) is dealt from the seed and the kind ONLY: never from the radius, the
 * stage or anything that changes (so a cause cannot flip mid-cycle), and no galaxy, HOME included, has a branch of its own.
 */

/** How the seats sit. `apart`: no two nearer; `hub`: arc length between a trunk's hubs; `side`: how far a hub strays off its arm's line. */
export const SEAT = { apart: 300, hubLeast: 380, hubMost: 560, side: 90, end: 0.92, first: 150, flat: 60 };
/** Where seats are not wanted: nearer a trunk's gap than this (units along the arm), they are not dealt. */
const GAP_MARGIN = 40;
/** The most a band opens toward the arms either side (1 is half-way): kept short so it never reaches a neighbour arm's seats. */
const OPEN = 0.85;
/** The uncharted part. `none`: the chance of wholly charted; `ease`: the width of the edge; `share` and `from`: a spiral's disc share and inner radius (as shares of the radius). */
export const UNCHARTED = {
  none: { dwarf: 0.3, spiral: 0.15, giant: 0.2 },
  ease: 120,
  share: [0.2, 0.36],
  from: [0.45, 0.65],
  lobe: [0.35, 0.5],
  clump: 420,
};
/** What a dwarf's uncharted part is, when it has one: one of its two clumps, or all of it. */
export const DWARF_ONE = 0.4 / 0.7;
/** The causes, as cumulative shares in this order: storm, rogue holes, dark well. By kind. */
export const CAUSES: Record<Kind, readonly [number, number, number]> = { spiral: [0.5, 0.8, 1], giant: [0, 0.6, 1], dwarf: [0.7, 0.7, 1] };
export type Cause = 'storm' | 'holes' | 'well';
export const CAUSE_WORD: Record<Cause, string> = { storm: 'STORM', holes: 'ROGUE HOLES', well: 'DARK WELL' };
/** A place with a size: a storm cell, a rogue hole (`r` as a hole's) or a dark well's reach. */
export type Disc = { x: number; y: number; z: number; r: number };
/** How many anchors by kind: least and most, hidden ones included; and how far apart (least, then relaxed). */
export const ANCHORS = { spiral: [5, 8], giant: [4, 7], dwarf: [0, 2] } as const;
export const ANCHOR_APART = [900, 600, SEAT.apart] as const;
/** The six court seats, as `COURT` in the layout. */
const COURT_SEATS = 6;

export type SeatRole = 'court' | 'hub' | 'spur' | 'ball' | 'clump';
/** One seat: where a system will sit. `run`: 0 is joined to the heart; 1 is a broken arm's cut-off run. `hidden`: an anchor in the uncharted part. */
export type Seat = { x: number; y: number; z: number; role: SeatRole; arm: number; run: number; anchor: boolean; hidden: boolean };
/** One arm's trunk: its hub seats from the heart outward, and the same split into runs (a break makes a second run). */
export type Trunk = { arm: number; seats: number[]; runs: number[][] };
/** What the uncharted part is: a band along one arm (a spiral), a lobe (a giant), one clump or all (a dwarf). `share`: of the disc. */
export type Uncharted =
  | { shape: 'band'; arm: number; from: number; open: number; share: number }
  | { shape: 'lobe'; x: number; z: number; r: number; share: number }
  | { shape: 'clump'; x: number; y: number; z: number; r: number; share: number }
  | { shape: 'all'; share: number };

export type Skeleton = {
  kind: Kind;
  seed: number;
  radius: number;
  heartR: number;
  gulf: number;
  arms: Arms;
  /** The lead arm (a spiral's brightest; 0 for the others). */
  lead: number;
  /** Per arm: the gap that breaks its trunk (a radius range), or null. The layout's own gap will be this one. */
  gaps: ({ from: number; to: number } | null)[];
  /** Court seats first (0 to 5; none for a dwarf), then the lead arm's hubs from the heart outward, the other arms', the spurs', or a giant's balls, or a dwarf's clumps. */
  seats: Seat[];
  court: number[];
  /** Trunk links, seat to seat (the court's ring, each trunk, each spur's branch; a giant's tree and its one extra link). */
  edges: [number, number][];
  trunks: Trunk[];
  /** Anchor seats by rank: the court's chief first, the hidden ones last. */
  anchors: number[];
  uncharted: Uncharted | null;
  cause: Cause | null;
  storms: Disc[];
  rogue: Disc[];
  wells: Disc[];
  /** 0 to 1: how rich the galaxy is (moves the sorts' shares by up to 10 points). */
  wealth: number;
  /** A dwarf's smear angle (the layout lays its smear the same way); null for the others. */
  turn: number | null;
  /** The hover's words: `WHOLLY CHARTED` or `UNCHARTED · STORM` and so on. */
  words: string;
  /** 0 charted, 1 uncharted, easing over `UNCHARTED.ease` at the edge; also easing to 1 inside the heart's gulf. */
  roughAt: (x: number, y: number, z: number) => number;
};

const TAU = Math.PI * 2;
const wrap = (a: number): number => {
  const m = ((a % TAU) + TAU) % TAU;
  return m > Math.PI ? m - TAU : m;
};
const mod = (a: number): number => ((a % TAU) + TAU) % TAU;
const ease = (t: number): number => {
  const c = Math.max(0, Math.min(1, t));
  return c < 1e-9 ? 0 : c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** The length of a vector of two or three parts (faster than `Math.hypot`, which this runs hot enough to feel). */
const hyp = (a: number, b: number, c = 0): number => Math.sqrt(a * a + b * b + c * c);
const dist3 = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number => hyp(a.x - b.x, a.y - b.y, a.z - b.z);

/** A galaxy's skeleton. Under 0.1 ms. */
export function skeletonOf(kind: Kind, seed: number, radius: number, heartR: number): Skeleton {
  const g = radius / RADIUS[kind];
  const gulf = kind === 'dwarf' ? 0 : gulfOf(heartR);
  const arms = armsOf(kind, seed);
  const lead = Math.max(0, arms.each.findIndex((e) => e.bright === 1));

  // THE CHARACTER: unit numbers dealt from the seed and the kind alone (never the radius), in a fixed order.
  const mine = seeded((seed ^ 0x3d7c9a41) >>> 0);
  const [uNone, uCause, uWhich, uSize, uFrom, uAngle, uWealth, uCase, uAnchors, uHidden, uBars] = Array.from({ length: 11 }, () => mine());
  const part = uNone >= UNCHARTED.none[kind];
  const word = CAUSES[kind];
  const cause: Cause | null = !part ? null : uCause < word[0] ? 'storm' : uCause < word[1] ? 'holes' : 'well';
  const dwarfAll = kind === 'dwarf' && part && uCase >= DWARF_ONE;
  const dwarfOne = kind === 'dwarf' && part && !dwarfAll;
  const pitchOf = (k: number): number => ((arms.each[k]?.pitch ?? arms.pitch) * Math.PI) / 180;

  // The geometry's own stream.
  const random = seeded((seed ^ 0x7a1e5c93) >>> 0);
  const normal = (): number => Math.sqrt(-2 * Math.log(Math.max(1e-9, random()))) * Math.cos(random() * TAU);
  const spanIn = (): number => (arms.bar > 0 ? arms.bar * RADIUS.spiral : 400) * g;
  const armOut = (k: number): number => radius * (arms.each[k]?.reach ?? 1);
  const armIn = (): number => (arms.bar > 0 ? arms.bar * RADIUS.spiral : 500) * g;
  /** Where a trunk lies at radius `r`: along the bar straight out, then along the arm. */
  const angleOn = (k: number, r: number): number => armAngle(arms, k, arms.bar > 0 ? Math.max(r, spanIn()) : r, g);

  // THE BAND: a spiral's uncharted part, along one arm that is not the lead.
  let band: { arm: number; from: number; open: number; share: number } | null = null;
  if (kind === 'spiral' && part) {
    const others = arms.each.map((_, k) => k).filter((k) => k !== lead);
    const arm = others[Math.min(others.length - 1, Math.floor(uWhich * others.length))];
    const gapsOf = (r: number): [number, number] => {
      const here = armAngle(arms, arm, r, g);
      return [mod(armAngle(arms, (arm + 1) % arms.arms, r, g) - here), mod(here - armAngle(arms, (arm + arms.arms - 1) % arms.arms, r, g))];
    };
    /** The disc share the band holds if it reaches half-way to the arms either side (open 1), from radius `r0`. */
    const widest = (r0: number): number => {
      const n = 16;
      let sum = 0;
      const dr = (radius - r0) / n;
      for (let i = 0; i < n; i += 1) {
        const r = r0 + (i + 0.5) * dr;
        const [right, left] = gapsOf(r);
        sum += ((right + left) / 2) * r * dr;
      }
      return sum / (Math.PI * radius * radius);
    };
    // The trunk must have room inside the part: a hub or two past the inner edge.
    let from = Math.min(radius * lerp(UNCHARTED.from[0], UNCHARTED.from[1], uFrom), armOut(arm) * SEAT.end - 300);
    from = Math.max(from, radius * 0.4);
    let most = widest(from);
    while (most * OPEN < UNCHARTED.share[0] && from > radius * 0.36) {
      from -= radius * 0.03;
      most = widest(from);
    }
    const want = lerp(UNCHARTED.share[0], UNCHARTED.share[1], uSize);
    const open = Math.min(OPEN, want / Math.max(1e-6, most));
    band = { arm, from, open, share: open * most };
  }

  // THE LOBE: a giant's uncharted part, set off the middle and clear of the court.
  let lobe: { x: number; z: number; r: number } | null = null;
  if (kind === 'giant' && part) {
    const r = radius * lerp(UNCHARTED.lobe[0], UNCHARTED.lobe[1], uSize);
    const off = Math.max(radius * 0.5, r + gulf + 150);
    lobe = { x: Math.cos(uAngle * TAU) * off, z: Math.sin(uAngle * TAU) * off, r };
  }

  // THE SEATS.
  const seats: Seat[] = [];
  const edges: [number, number][] = [];
  const trunks: Trunk[] = [];
  let smearTurn: number | null = null;
  const court: number[] = [];
  const free = (p: { x: number; y: number; z: number }, apart = SEAT.apart): boolean => seats.every((s) => dist3(s, p) >= apart);
  const link = (a: number, b: number): void => {
    edges.push([a, b]);
  };

  if (kind !== 'dwarf') {
    // The court: six on a ring at exactly the gulf, in a plane tipped a little.
    const tip = random() * 0.45;
    const lean = random() * TAU;
    const nx = Math.sin(tip) * Math.cos(lean);
    const nz = Math.sin(tip) * Math.sin(lean);
    const ny = Math.cos(tip);
    const ul = hyp(ny, nx) || 1;
    const u = { x: ny / ul, y: -nx / ul, z: 0 };
    const v = { x: ny * u.z - nz * u.y, y: nz * u.x - nx * u.z, z: nx * u.y - ny * u.x };
    const start = random() * TAU;
    for (let n = 0; n < COURT_SEATS; n += 1) {
      const a = start + (n * TAU) / COURT_SEATS;
      const c = Math.cos(a) * gulf;
      const s = Math.sin(a) * gulf;
      court.push(seats.length);
      seats.push({ x: u.x * c + v.x * s, y: u.y * c + v.y * s, z: u.z * c + v.z * s, role: 'court', arm: -1, run: 0, anchor: false, hidden: false });
    }
    for (let n = 0; n < COURT_SEATS; n += 1) link(court[n], court[(n + 1) % COURT_SEATS]);
  }
  const nearestCourt = (p: { x: number; y: number; z: number }): number => court.reduce((best, i) => (dist3(seats[i], p) < dist3(seats[best], p) ? i : best), court[0]);

  // The gaps (a spiral's arms broken once with chance SPINE.broken, never all alike); a band's own arm breaks at its inner edge.
  const gaps: ({ from: number; to: number } | null)[] = arms.each.map(() => null);
  if (kind === 'spiral') {
    const broken = arms.each.map(() => random() < 0.5);
    const pick = Math.floor(random() * arms.arms);
    if (arms.arms > 1 && broken.every((b) => b === broken[0])) broken[pick] = !broken[0];
    arms.each.forEach((_, k) => {
      const span = armOut(k) - armIn();
      const from0 = armIn() + span * (0.28 + 0.4 * random());
      const length = (650 + random() * 350) * Math.sin(pitchOf(k)) * g;
      if (band !== null && band.arm === k) {
        // A band's arm: broken at the band's inner edge half the time (that is the rule's own coin).
        if (broken[k]) gaps[k] = { from: band.from, to: band.from + length };
      } else if (broken[k]) gaps[k] = { from: from0, to: from0 + length };
    });
  }

  const trunkOf = (k: number): void => {
    const gap = gaps[k];
    const end = armOut(k) * SEAT.end;
    const list: number[] = [];
    let r = gulf + SEAT.first;
    let [x0, z0] = [r * Math.cos(angleOn(k, r)), r * Math.sin(angleOn(k, r))];
    let arc = 0;
    let need = SEAT.hubLeast + random() * (SEAT.hubMost - SEAT.hubLeast);
    // The first hub is as far along as the first need; each next is `need` further by arc length.
    const sinp = Math.sin(pitchOf(k));
    for (; r < end; r += Math.max(10, (need - arc) * sinp * 0.9)) {
      const a = angleOn(k, r);
      const x = r * Math.cos(a);
      const z = r * Math.sin(a);
      arc += hyp(x - x0, z - z0);
      [x0, z0] = [x, z];
      if (arc < need) continue;
      if (gap !== null && r > gap.from - GAP_MARGIN * g && r < gap.to + GAP_MARGIN * g) continue;
      const off = (random() * 2 - 1) * SEAT.side;
      const side = a + off / r;
      const p = { x: r * Math.cos(side), y: (random() * 2 - 1) * SEAT.flat * g, z: r * Math.sin(side) };
      if (!free(p)) continue;
      const run = gap !== null && r >= gap.to ? 1 : 0;
      list.push(seats.length);
      seats.push({ ...p, role: 'hub', arm: k, run, anchor: false, hidden: false });
      arc = 0;
      need = SEAT.hubLeast + random() * (SEAT.hubMost - SEAT.hubLeast);
    }
    const runs: number[][] = [[], []];
    for (const i of list) runs[seats[i].run].push(i);
    trunks.push({ arm: k, seats: list, runs: runs.filter((q, n) => n === 0 || q.length > 0) });
    for (const run of runs) {
      for (let n = 1; n < run.length; n += 1) link(run[n - 1], run[n]);
    }
    if (runs[0].length > 0) link(nearestCourt(seats[runs[0][0]]), runs[0][0]);
  };

  if (kind === 'spiral') {
    const order = [lead, ...arms.each.map((_, k) => k).filter((k) => k !== lead)];
    for (const k of order) trunkOf(k);
    // Spurs: one or two seats branching from the nearest hub of their arm in the same run.
    arms.spurs.forEach((s) => {
      const gap = gaps[s.arm];
      const rootRun = gap !== null && s.from * g >= gap.to ? 1 : 0;
      const hubs = trunks.find((t) => t.arm === s.arm)?.seats ?? [];
      const mates = hubs.filter((i) => seats[i].run === rootRun);
      const pool = mates.length > 0 ? mates : hubs;
      const ra = armAngle(arms, s.arm, s.from * g, g);
      const root = { x: s.from * g * Math.cos(ra), y: 0, z: s.from * g * Math.sin(ra) };
      const base = pool.reduce((best, i) => (best < 0 || dist3(seats[i], root) < dist3(seats[best], root) ? i : best), -1);
      const count = random() < 0.5 ? 1 : 2;
      let prev = base;
      for (let m = 0; m < count; m += 1) {
        for (let tries = 0; tries < 6; tries += 1) {
          const u = Math.min(1, (count === 1 ? 0.7 : m === 0 ? 0.45 : 0.95) + tries * 0.08);
          const r = s.from * g + s.length * g * u;
          const a = spurAngle(arms, s, r, g) + ((random() * 2 - 1) * 50) / r;
          const p = { x: r * Math.cos(a), y: (random() * 2 - 1) * SEAT.flat * g, z: r * Math.sin(a) };
          if (!free(p) || base < 0 || (gap !== null && r > gap.from && r < gap.to)) continue;
          seats.push({ ...p, role: 'spur', arm: s.arm, run: seats[base].run, anchor: false, hidden: false });
          if (prev >= 0) link(prev, seats.length - 1);
          prev = seats.length - 1;
          break;
        }
      }
    });
  } else if (kind === 'giant') {
    // A seat at each ball's middle; the last is dealt inside the lobe when there is one (a hidden anchor needs a seat there).
    const balls = BALLS.least + Math.floor(random() * (BALLS.most - BALLS.least + 1));
    const firstBall = seats.length;
    const inLobe = (): { x: number; y: number; z: number } => {
      const d = lobe as NonNullable<typeof lobe>;
      const t = random() * TAU;
      const rr = d.r * 0.7 * Math.sqrt(random());
      return { x: d.x + Math.cos(t) * rr, y: (random() * 2 - 1) * d.r * 0.3, z: d.z + Math.sin(t) * rr };
    };
    for (let n = 0; n < balls; n += 1) {
      for (let tries = 0; tries < 400; tries += 1) {
        let p: { x: number; y: number; z: number };
        if (lobe !== null && n === balls - 1) p = inLobe();
        else {
          const z = random() * 2 - 1;
          const t = random() * TAU;
          const q = Math.sqrt(1 - z * z);
          const r = radius * random() ** 0.55;
          p = { x: q * Math.cos(t) * r, y: z * r * 0.6, z: q * Math.sin(t) * r };
        }
        if (hyp(p.x, p.y, p.z) < gulf + BALLS.scatter || !free(p)) continue;
        // Only the last ball may lie in the lobe; the rest stay charted, so there are always charted anchors to ring.
        if (lobe !== null && n < balls - 1 && hyp(p.x - lobe.x, p.y / 0.6, p.z - lobe.z) < lobe.r + 130) continue;
        seats.push({ ...p, role: 'ball', arm: -1, run: 0, anchor: false, hidden: false });
        break;
      }
    }
    // The shortest tree over the balls with the court already one piece, then the one extra link that saves the longest detour.
    const nodes = seats.length;
    const joined = new Set<number>(court);
    while (joined.size < nodes) {
      let best: [number, number] = [-1, -1];
      let bestD = Infinity;
      for (const a of joined) {
        for (let b = firstBall; b < nodes; b += 1) {
          if (joined.has(b)) continue;
          const d = dist3(seats[a], seats[b]);
          if (d < bestD) {
            bestD = d;
            best = [a, b];
          }
        }
      }
      if (best[0] < 0) break;
      link(best[0], best[1]);
      joined.add(best[1]);
    }
    const way: number[][] = Array.from({ length: nodes }, (_, i) => Array.from({ length: nodes }, (_, j) => (i === j ? 0 : Infinity)));
    for (const [a, b] of edges) way[a][b] = way[b][a] = dist3(seats[a], seats[b]);
    for (let m = 0; m < nodes; m += 1) for (let i = 0; i < nodes; i += 1) for (let j = 0; j < nodes; j += 1) if (way[i][m] + way[m][j] < way[i][j]) way[i][j] = way[i][m] + way[m][j];
    let extra: [number, number] = [-1, -1];
    let saved = 0;
    for (let i = 0; i < nodes; i += 1) {
      for (let j = i + 1; j < nodes; j += 1) {
        const direct = dist3(seats[i], seats[j]);
        if (edges.some(([a, b]) => (a === i && b === j) || (a === j && b === i))) continue;
        if (way[i][j] - direct > saved) {
          saved = way[i][j] - direct;
          extra = [i, j];
        }
      }
    }
    if (extra[0] >= 0) link(extra[0], extra[1]);
  } else {
    // A dwarf: one clump, or two on the smear (always two when one of them is the uncharted part).
    const clumps = dwarfOne ? 2 : 1 + (random() < 0.5 ? 1 : 0);
    const turn = random() * TAU;
    smearTurn = turn;
    for (let n = 0; n < clumps; n += 1) {
      for (let tries = 0; tries < 400; tries += 1) {
        const t = -0.3 + random() * 1.1;
        const across = normal() * 120 * g;
        const along = t * 1100 * g;
        const v = across + 300 * t * t * g;
        const p = { x: along * Math.cos(turn) - v * Math.sin(turn), y: 0, z: along * Math.sin(turn) + v * Math.cos(turn) };
        if (free(p, SEAT.apart + tries)) {
          seats.push({ ...p, role: 'clump', arm: -1, run: 0, anchor: false, hidden: false });
          break;
        }
      }
    }
  }

  // The uncharted part, now that the seats are there.
  let uncharted: Uncharted | null = null;
  if (band !== null) uncharted = { shape: 'band', ...band };
  else if (lobe !== null) uncharted = { shape: 'lobe', ...lobe, share: Math.min(1, (lobe.r / radius) ** 2) };
  else if (dwarfOne) {
    const c = seats[Math.min(seats.length - 1, Math.floor(uWhich * seats.length))];
    uncharted = { shape: 'clump', x: c.x, y: c.y, z: c.z, r: UNCHARTED.clump * g, share: Math.min(1, (UNCHARTED.clump * g) ** 2 / (radius * radius)) };
  } else if (dwarfAll) uncharted = { shape: 'all', share: 1 };

  // roughAt: 0 charted, 1 uncharted. The band's edge is cut by the winding (the arm's own angle), never by a fixed angle.
  const roughIn = (x: number, y: number, z: number): number => {
    if (uncharted === null) return 0;
    switch (uncharted.shape) {
      case 'all':
        return 1;
      case 'clump':
        return ease((uncharted.r - hyp(x - uncharted.x, y - uncharted.y, z - uncharted.z)) / UNCHARTED.ease);
      case 'lobe':
        return ease((uncharted.r - hyp(x - uncharted.x, y / 0.6, z - uncharted.z)) / UNCHARTED.ease);
      case 'band': {
        const r = hyp(x, z);
        if (r <= uncharted.from) return 0;
        const k = uncharted.arm;
        const here = armAngle(arms, k, r, g);
        const turn = wrap(Math.atan2(z, x) - here);
        const gap = turn >= 0 ? mod(armAngle(arms, (k + 1) % arms.arms, r, g) - here) : mod(here - armAngle(arms, (k + arms.arms - 1) % arms.arms, r, g));
        const wide = (uncharted.open * gap) / 2;
        return ease(Math.min((wide - Math.abs(turn)) * r, r - uncharted.from) / UNCHARTED.ease);
      }
      default:
        return 0;
    }
  };
  const roughAt = (x: number, y: number, z: number): number => {
    const own = roughIn(x, y, z);
    if (gulf <= 0) return own;
    return Math.max(own, ease((gulf - hyp(x, y, z)) / UNCHARTED.ease));
  };

  // A place inside the uncharted part (for the cause's things): a few tries, none when there is no part.
  const inside = (): { x: number; y: number; z: number } | null => {
    if (uncharted === null) return null;
    for (let tries = 0; tries < 200; tries += 1) {
      let p: { x: number; y: number; z: number };
      if (uncharted.shape === 'band') {
        const r = uncharted.from + 150 + random() * (radius * 1.05 - uncharted.from - 150);
        const a = armAngle(arms, uncharted.arm, r, g) + normal() * 0.12;
        p = { x: r * Math.cos(a), y: (random() * 2 - 1) * 120 * g, z: r * Math.sin(a) };
      } else if (uncharted.shape === 'lobe') {
        const t = random() * TAU;
        const rr = uncharted.r * Math.sqrt(random());
        p = { x: uncharted.x + Math.cos(t) * rr, y: (random() * 2 - 1) * uncharted.r * 0.4, z: uncharted.z + Math.sin(t) * rr };
      } else if (uncharted.shape === 'clump') {
        const t = random() * TAU;
        const rr = uncharted.r * 0.7 * Math.sqrt(random());
        p = { x: uncharted.x + Math.cos(t) * rr, y: (random() * 2 - 1) * 80 * g, z: uncharted.z + Math.sin(t) * rr };
      } else {
        const t = random() * TAU;
        const rr = radius * Math.sqrt(random());
        p = { x: Math.cos(t) * rr, y: (random() * 2 - 1) * 110 * g, z: Math.sin(t) * rr };
      }
      if (roughAt(p.x, p.y, p.z) >= 0.99) return p;
    }
    return null;
  };

  const storms: Disc[] = [];
  const rogue: Disc[] = [];
  const wells: Disc[] = [];
  if (cause === 'storm') {
    const cells = 3 + Math.floor(random() * 4);
    for (let n = 0; n < cells; n += 1) {
      const p = inside();
      if (p !== null) storms.push({ ...p, r: (200 + random() * 150) * g });
    }
  } else if (cause === 'holes') {
    for (let n = 0; n < 8; n += 1) {
      for (let tries = 0; tries < 40; tries += 1) {
        const p = inside();
        if (p === null) break;
        if (seats.some((s) => dist3(s, p) < 240) || rogue.some((h) => dist3(h, p) < 40)) continue;
        rogue.push({ ...p, r: 1.4 + random() * 1.6 });
        break;
      }
    }
  } else if (cause === 'well') {
    const count = 2 + Math.floor(random() * 2);
    for (let n = 0; n < count; n += 1) {
      const p = inside();
      if (p !== null) wells.push({ ...p, r: (150 + random() * 110) * g });
    }
  }

  // THE ANCHORS: the court's chief, then the richest hubs far from each other, the last hub of the lead arm, then the hidden ones.
  const [least, most] = ANCHORS[kind];
  const want = least + Math.floor(uAnchors * (most - least + 1));
  const anchors: number[] = [];
  const mark = (i: number): void => {
    anchors.push(i);
    seats[i].anchor = true;
  };
  const apartOk = (i: number, apart: number): boolean => anchors.every((a) => dist3(seats[a], seats[i]) >= apart);
  const rough0 = seats.map((s) => roughAt(s.x, s.y, s.z));
  const hiddenOf = (i: number): boolean => rough0[i] >= 0.99;
  if (kind !== 'dwarf' && court.length > 0) mark(court[0]);
  const isHidden = seats.map((_, i) => kind !== 'dwarf' && seats[i].role !== 'court' && hiddenOf(i));
  const hidden = isHidden.map((h, i) => (h ? i : -1)).filter((i) => i >= 0);
  const wantHidden = kind === 'dwarf' ? 0 : Math.min(hidden.length, kind === 'giant' ? 1 : 1 + Math.floor(uHidden * 2));
  if (kind === 'spiral') {
    const leadHubs = trunks.find((t) => t.arm === lead)?.seats ?? [];
    const lastLead = leadHubs[leadHubs.length - 1];
    if (lastLead !== undefined && !isHidden[lastLead]) mark(lastLead);
  }
  const weigh = seats.map((s) => (s.role === 'court' ? -1 : (kind === 'spiral' ? (arms.each[s.arm]?.bright ?? 0.6) : 1) * (0.4 + random())));
  const rank = seats.map((_, i) => i).filter((i) => seats[i].role !== 'court' && (kind === 'dwarf' || rough0[i] === 0)).sort((a, b) => weigh[b] - weigh[a]);
  for (const apart of ANCHOR_APART) {
    for (const i of rank) {
      if (anchors.length >= want - wantHidden) break;
      if (!seats[i].anchor && apartOk(i, apart)) mark(i);
    }
  }
  const hiddenRank = hidden.slice().sort((a, b) => weigh[b] - weigh[a] || a - b);
  for (const apart of ANCHOR_APART) {
    for (const i of hiddenRank) {
      if (anchors.filter((a) => seats[a].hidden).length >= wantHidden) break;
      if (!seats[i].anchor && apartOk(i, apart)) {
        mark(i);
        seats[i].hidden = true;
      }
    }
  }
  if (kind === 'dwarf') {
    for (const i of anchors) seats[i].hidden = hiddenOf(i);
    anchors.sort((a, b) => Number(seats[a].hidden) - Number(seats[b].hidden) || a - b);
  }
  void uBars;

  const wealth = uWealth;
  const words = cause === null ? 'WHOLLY CHARTED' : `UNCHARTED · ${CAUSE_WORD[cause]}`;
  return { kind, seed, radius, heartR, gulf, arms, lead, gaps, seats, court, edges, trunks, anchors, uncharted, cause, storms, rogue, wells, wealth, turn: smearTurn, words, roughAt };
}
