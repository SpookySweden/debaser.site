import { widthAt } from './cosmology';
import { placesOf, PLACE_IDS, type PlaceId } from './places';
import { SURROUND } from './surroundings';
import { H, W, hash, patchesAt, patchRailsOf, type Cycle, type HolePlaces } from './rails';

/**
 * GL2b THE GREAT MEETINGS (GALAXY-LIFE.md section 12; the count that fixed the finder is `Temp/cyclical/gl2/count.cjs`, GL2a).
 * Two live galaxies that COME within `reach` of each other and stay there until one is taken or POINT B are a true meeting.
 * `meetingsOf(cycle)` finds every one of a cycle; `keptOf(meetings, policy)` picks the ones the hour will show. Pure: nothing
 * is drawn, nothing read but the rails, no clock, no random (a "random" pick is a hash of the pair).
 *
 * THE RULES (the same as the count's, and held to its numbers):
 *   reach    in TRUE distance (section 6.4): the comoving gap times `widthAt(f)`, OUT AND BACK, so a pair 3 patches apart in the
 *            map is 1 apart at the universe's widest if it is a third as far.
 *   patches  HIGH's, by `patchRailsOf`/`patchesAt`: the same answer at LOW, MEDIUM and HIGH (no dot is read).
 *   comes    a pair counts when it is within reach now and was not at the step before (a pair already within reach at the first
 *            step is the web's own closeness, not a meeting).
 *   one      a galaxy is in one meeting at a time (a merger takes one partner at a time: a knot of 31 is not 465 collisions);
 *            the nearest newly met pairs are matched first, ties by index.
 *   ends     when the pair leaves reach (a flyby: not a meeting), or a hole takes one of them, or at POINT B (held).
 *   fit      it must be able to END before either galaxy is taken: eight minutes long, four from THE TURN (f 0.6). One that
 *            cannot is the hole's own gathering, not counted.
 *   tally    A both galaxies lit when they met; B one lights within 0.02 of the cycle after; C they meet in the dark.
 *   place    the higher of the pair's (void, thread, knot); major: the smaller's weight at least a third of the larger's
 *            (SURROUND's weights).
 *
 * THE COST: it steps the rails four times a minute (the count's own steps, so the numbers are the count's exactly) and keeps
 * every list in typed arrays: no Map of pairs, one grid hash a step, the previous step's pairs held by their lower galaxy.
 */
export const GREAT = {
  /** The reach, in patch widths (spacing of HIGH's lattice at POINT B's size). Not settled with Luke: 1 is the count's middle. */
  reach: 1,
  /** Which meetings the hour shows. NOT settled (a design question to Luke): 'all' until it is. */
  keep: 'all' as KeepPolicy,
  /** Steps a cycle (four a minute); the span searched, from THE SPREAD's end to POINT B. */
  steps: 240,
  from: 0.08,
  until: 0.85,
  /** A meeting's length in the hour (shares of the cycle): eight minutes, four from `shortFrom`. */
  long: 8 / 60,
  short: 4 / 60,
  shortFrom: 0.6,
  /** B: lights within this of the cycle after the meeting begins. */
  lightWithin: 0.02,
  /** 'early': the weight is 1 until `fallFrom`, then falls in a line to `lateWeight` at `until`. */
  fallFrom: 0.45,
  lateWeight: 0.1,
};

export type KeepPolicy = 'all' | 'early' | number;
export type Tally = 'A' | 'B' | 'C';

export type Meeting = {
  /** The two patches (index into HIGH's lattice), i < j. */
  i: number;
  j: number;
  /** The share of the cycle it begins, and where it ends (taken, or POINT B). */
  start: number;
  end: number;
  /** How long it runs in the hour: it is over at start + len, before either galaxy is taken. */
  len: number;
  tally: Tally;
  place: PlaceId;
  major: boolean;
};

/** What the finder saw, beside the meetings: pairs that left reach with both live, pairs that could not fit. */
export type Meetings = { meetings: readonly Meeting[]; flybys: number; unfit: number };

const WEIGHT = [SURROUND.weights.dwarf, SURROUND.weights.spiral, SURROUND.weights.giant];
const near = (d: number, span: number): number => (d > span / 2 ? d - span : d < -span / 2 ? d + span : d);

type Open = { i: number; j: number; start: number; tally: Tally; place: number; major: boolean; fit: boolean };

const CACHE = new WeakMap<Float64Array, Map<number, Meetings>>();

/** Every true meeting of a cycle, sorted by start, with the flybys and unfit ones counted. Made once a cycle per reach. */
export function findMeetings(cycle: Cycle & HolePlaces, reach: number = GREAT.reach): Meetings {
  let byReach = CACHE.get(cycle.ripples);
  if (!byReach) {
    byReach = new Map();
    CACHE.set(cycle.ripples, byReach);
  }
  const kept = byReach.get(reach);
  if (kept) return kept;
  const found = search(cycle, reach);
  byReach.set(reach, found);
  return found;
}

/** The true meetings of a cycle at the one reach (`GREAT.reach` unless given), sorted by start. */
export function meetingsOf(cycle: Cycle & HolePlaces, reach: number = GREAT.reach): readonly Meeting[] {
  return findMeetings(cycle, reach).meetings;
}

function search(cycle: Cycle & HolePlaces, reach: number): Meetings {
  const rails = patchRailsOf(cycle);
  const places = placesOf(cycle);
  const n = rails.n;
  const spacing = Math.sqrt((W * H) / n);
  const reachTrue = reach * spacing;
  const first = Math.ceil(GREAT.from * GREAT.steps);
  const last = Math.floor(GREAT.until * GREAT.steps);

  // Pairs within reach, kept by the lower galaxy: `start[i]..start[i+1]` of `with`. Two of them, this step's and the last's.
  let capacity = 1 << 16;
  let curStart = new Int32Array(n + 1);
  let prevStart = new Int32Array(n + 1);
  let curWith = new Int32Array(capacity);
  let prevWith = new Int32Array(capacity);
  let curDist = new Float64Array(capacity);
  let havePrev = false;

  // The grid: cells cut so a cell is never narrower than the comoving reach (at the widest, and at the smallest width a
  // step has), a galaxy in `cellOf`, the cells' contents in one array in cell order.
  const widest = widthMax(first, last);
  const mostCells = Math.max(1, Math.floor(W / (reachTrue / widest))) * Math.max(1, Math.floor(H / (reachTrue / widest)));
  const cellStart = new Int32Array(mostCells + 2);
  const cellOf = new Int32Array(n);
  const inCell = new Int32Array(n);

  const seen = new Int32Array(9);
  const open = new Map<number, Open>();
  const busy = new Uint8Array(n);
  const done: Meeting[] = [];
  let flybys = 0;
  let unfit = 0;

  const close = (m: Open, end: number, taken: boolean): void => {
    busy[m.i] = 0;
    busy[m.j] = 0;
    if (!taken) flybys += 1;
    else if (!m.fit) unfit += 1;
    else done.push({ i: m.i, j: m.j, start: m.start, end, len: m.start >= GREAT.shortFrom ? GREAT.short : GREAT.long, tally: m.tally, place: PLACE_IDS[m.place], major: m.major });
  };

  for (let s = first; s <= last; s += 1) {
    const f = s / GREAT.steps;
    const p = patchesAt(cycle, rails, f);
    const width = widthAt(f);
    const cellSize = reachTrue / width;
    const gc = Math.max(1, Math.floor(W / cellSize));
    const gr = Math.max(1, Math.floor(H / cellSize));
    const cells = gc * gr;
    cellStart.fill(0, 0, cells + 2);
    for (let a = 0; a < n; a += 1) {
      if (p.gone[a] === 1) {
        cellOf[a] = -1;
        continue;
      }
      const cx = Math.floor((((p.x[a] % W) + W) % W) / (W / gc)) % gc;
      const cy = Math.floor((((p.y[a] % H) + H) % H) / (H / gr)) % gr;
      const k = cx * gr + cy;
      cellOf[a] = k;
      cellStart[k + 2] += 1;
    }
    for (let k = 2; k < cells + 2; k += 1) cellStart[k] += cellStart[k - 1];
    for (let a = 0; a < n; a += 1) {
      const k = cellOf[a];
      if (k >= 0) inCell[cellStart[k + 1]++] = a;
    }
    // cellStart[k]..cellStart[k+1] now hold cell k's galaxies, in index order.

    // This step's pairs within reach (j above i), found from each galaxy's nine cells.
    const limit = reachTrue;
    const cutoff = cellSize * cellSize * 1.0000001; // the squared comoving reach, a hair over: the hypot below decides
    let used = 0;
    for (let a = 0; a < n; a += 1) {
      curStart[a] = used;
      const k = cellOf[a];
      if (k < 0) continue;
      const bx = (k / gr) | 0;
      const by = k - bx * gr;
      const ax = p.x[a];
      const ay = p.y[a];
      let nine = 0;
      for (let ox = -1; ox <= 1; ox += 1) {
        const cx = (((bx + ox) % gc) + gc) % gc;
        for (let oy = -1; oy <= 1; oy += 1) {
          const cy = (((by + oy) % gr) + gr) % gr;
          const c = cx * gr + cy;
          // A grid under 3 across meets a cell twice: take each once.
          let again = false;
          for (let t = 0; t < nine; t += 1) if (seen[t] === c) again = true;
          if (again) continue;
          seen[nine++] = c;
          for (let q = cellStart[c]; q < cellStart[c + 1]; q += 1) {
            const b = inCell[q];
            if (b <= a) continue;
            const dx = near(p.x[b] - ax, W);
            const dy = near(p.y[b] - ay, H);
            if (dx * dx + dy * dy > cutoff) continue;
            const d = Math.hypot(dx, dy) * width;
            if (d > limit) continue;
            if (used === capacity) {
              capacity *= 2;
              curWith = grown(curWith, capacity);
              prevWith = grown(prevWith, capacity);
              curDist = grown(curDist, capacity);
            }
            curWith[used] = b;
            curDist[used] = d;
            used += 1;
          }
        }
      }
    }
    curStart[n] = used;

    // Those that ended: left reach, or taken by a hole.
    for (const [key, m] of open) {
      if (isIn(curStart, curWith, m.i, m.j)) continue;
      open.delete(key);
      close(m, f, p.gone[m.i] === 1 || p.gone[m.j] === 1);
    }

    // The pairs that came within reach this step, nearest first, each galaxy into one meeting.
    if (havePrev) {
      const fresh: { a: number; b: number; d: number }[] = [];
      for (let a = 0; a < n; a += 1) {
        for (let q = curStart[a]; q < curStart[a + 1]; q += 1) {
          const b = curWith[q];
          if (!isIn(prevStart, prevWith, a, b)) fresh.push({ a, b, d: curDist[q] });
        }
      }
      fresh.sort((x, y) => x.d - y.d || x.a - y.a || x.b - y.b);
      for (const { a, b } of fresh) {
        if (busy[a] === 1 || busy[b] === 1) continue;
        busy[a] = 1;
        busy[b] = 1;
        const litA = rails.ignite[a] <= f;
        const litB = rails.ignite[b] <= f;
        const tally: Tally = litA && litB ? 'A' : rails.ignite[a] <= f + GREAT.lightWithin && rails.ignite[b] <= f + GREAT.lightWithin ? 'B' : 'C';
        const ka = places.kind[a];
        const kb = places.kind[b];
        const len = f >= GREAT.shortFrom ? GREAT.short : GREAT.long;
        open.set(a * n + b, {
          i: a,
          j: b,
          start: f,
          tally,
          place: Math.max(places.place[a], places.place[b]),
          major: Math.min(WEIGHT[ka], WEIGHT[kb]) / Math.max(WEIGHT[ka], WEIGHT[kb]) >= 1 / 3,
          fit: f + len <= Math.min(rails.swallow[a], rails.swallow[b]),
        });
      }
    }

    // This step's pairs become the last step's.
    [prevStart, curStart] = [curStart, prevStart];
    [prevWith, curWith] = [curWith, prevWith];
    havePrev = true;
    // (curDist is read only within its own step.)
  }
  for (const m of open.values()) close(m, GREAT.until, true); // held to POINT B
  done.sort((a, b) => a.start - b.start || a.i - b.i || a.j - b.j);
  return { meetings: done, flybys, unfit };
}

/** The widest the universe's true width gets in the steps searched (the most cells a grid has). */
function widthMax(first: number, last: number): number {
  let most = 1;
  for (let s = first; s <= last; s += 1) most = Math.max(most, widthAt(s / GREAT.steps));
  return most;
}

function grown<T extends Int32Array | Float64Array>(old: T, size: number): T {
  const next = new (old.constructor as { new (n: number): T })(size);
  next.set(old);
  return next;
}

/** Is `b` among galaxy `a`'s pairs in a step's lists? */
function isIn(start: Int32Array, list: Int32Array, a: number, b: number): boolean {
  for (let q = start[a]; q < start[a + 1]; q += 1) if (list[q] === b) return true;
  return false;
}

/**
 * Which meetings the hour shows. 'all' keeps them all; 'early' keeps each with a chance that is 1 until `GREAT.fallFrom` and
 * falls to `GREAT.lateWeight` at POINT B (the chance is a hash of the pair, so the same every time); a number keeps that
 * many (a cycle's worth), the ones whose hash is lowest, so they spread over the hour as the whole does. Sorted by start.
 */
export function keptOf(meetings: readonly Meeting[], policy: KeepPolicy = GREAT.keep): readonly Meeting[] {
  if (policy === 'all') return meetings;
  const luck = (m: Meeting): number => hash(m.i, m.j, Math.round(m.start * 1e6), 71);
  if (policy === 'early') {
    const weight = (f: number): number =>
      f <= GREAT.fallFrom ? 1 : 1 + (GREAT.lateWeight - 1) * Math.min(1, (f - GREAT.fallFrom) / (GREAT.until - GREAT.fallFrom));
    return meetings.filter((m) => luck(m) < weight(m.start));
  }
  const count = Math.max(0, Math.floor(policy));
  if (count >= meetings.length) return meetings;
  const ranked = meetings.map((m, at) => ({ at, v: luck(m) })).sort((a, b) => a.v - b.v || a.at - b.at).slice(0, count);
  ranked.sort((a, b) => a.at - b.at);
  return ranked.map((r) => meetings[r.at]);
}
