import { mix } from '../engine';
import { SWARMED, swarmAt, type Swarm } from './giants';
import { LIES } from './one-light';
import { ease, fillsOf, grainInto, isTail, leftBytes, MAKE, REST, shownOf, toScreen, UNIT, type Left, type Pair, type Rest, type Slot } from './pair-make';
import { stampAt, type Stamp } from './stamps';

/**
 * GALAXIES MEET, the drawing (2026-12-22; `docs/lanes/galaxies-meet/BRIEF.md`; `HOOK.md` there says how the map calls it): two galaxies
 * that collide, in their own grains, from the first touch to the one galaxy that is left. `makePair` (pair-make.ts) does the slow work
 * first, in slices. Here one call draws one moment: pure but for the picture it writes to and the key moments it keeps (which
 * change how fast it is, never what it draws). `pair-map.ts` calls it for the map.
 *
 * It begins as the two stamps the map draws, cell for cell, and lets go of them grain by grain before the pull begins (`HAND.over`);
 * it ends as one stamp, taken from the fold's last moment, the same way (`HAND.back`). A grain is one cell, always. Where grains
 * crowd their light adds up (the stamp's three tones); one alone and stretched thin is fainter by its own number. Light is never put
 * where no grain is: no flare, no ring, no glow.
 *
 * THE SAME GALAXY (GALAXIES MEET 2; `PairNow.own`, for a pair made of its two's own suns): a giant and a dwarf are drawn sun by sun on the map, so nothing gives way to
 * anything: the grains ARE those suns, as many as the map lights and in its inks, and the tide moves them. A spiral's stamp gives way to its grains as before, with
 * the light it has alone. What is left at the end is the same suns where they came to rest, put down as the map puts down any giant's (`drawHome`).
 */
export const HAND = {
  /** The shares of the first pass's moment between which the stamps give way to grains. */
  over: [0.1, 0.7] as readonly number[],
  /** The moments between which the grains give way to the one stamp. */
  back: [0.84, 1] as readonly number[],
  /** The last tails go into the galaxy over this much of the end. */
  last: 0.08,
};
export const LOOK = {
  /** What a grain of each tone is worth, and the sums from which a cell shows the second and the third tone. */
  worth: [0, 1, 1.5, 2.2] as readonly number[],
  tones: [1.45, 2.15] as readonly number[],
  /** How much brighter a grain is while new suns light in it (worth), and how far its colour goes to theirs. */
  burst: 1.6,
  blue: 0.8,
  /** `strong` lifts a faint grain's light by this power (1: as it is). Luke's choice, one step. */
  strong: 0.55,
  /**
   * A cell of a disc holds the light of more suns than one; drawn out into a tail they come apart. So a galaxy has this many times its
   * grains, the ones past its own shown only when thrown (from `thrown[0]` to `thrown[1]` of its radius from its heart), each at `few` of a grain's light.
   */
  more: 3,
  few: 0.6,
  thrown: [1.15, 1.7] as readonly number[],
  /**
   * Seen near (a ride: `PairNow.near`), a grain thrown out of its galaxy is a little cloud of them: up to so many beside it, within `spread` of the host's
   * radius, each at `dust` of its light; and a faint one is lifted further (`strong`). The tails and the bridge are the same, with more suns in them.
   */
  near: { most: 5, spread: 0.14, dust: 0.85, strong: 0.36, edge: [0.62, 1] as readonly number[] },
  /** Seen near, the arms a pass pulls out stay: a thrown grain is never fainter than this, as it is thrown, as the second pass comes, and as the hearts meet. */
  arms: [0.85, 0.4, 0.2] as readonly number[],
  /** New suns: how slowly a grain takes to it (in luck), and the shares of the event in which the fire comes and goes, and by how much later a radius farther out. */
  fire: { soft: 0.45, first: [0.07, 0.05, 0.2] as readonly number[], last: [0.17, 0.02, 0.24] as readonly number[], out: 0.045 },
  /** Two grains in one cell: how much nearer (in the host's radius) one must be to have the most of its colour. */
  front: 0.12,
};

export type Place = { x: number; y: number };
/** What the caller gives for a frame, the two galaxies in the order they were asked for. */
export type PairNow = {
  /** The moment: 0 as they meet, 1 as they are one, up to `MAKE.home` while the tails fall home. */
  f: number;
  /** Where the two hearts stand (cells). `heartsOf` says where the pass itself would have them. */
  at: readonly [Place, Place];
  /** Each one's oval: its long half (cells), and the stamp the map draws it with now. */
  cells: readonly [number, number];
  stamps: readonly [Stamp, Stamp];
  /** Each one's twelve inks (four ages by three tones, `(shift + 1) * 3 + tone - 1`) and its share of young grains. */
  inks: readonly [Uint32Array, Uint32Array];
  young: readonly [number, number];
  /** The ink of suns just lit, and the ground (for a grain fainter than a cell). */
  fresh: number;
  floor: number;
  strong?: boolean;
  /** How near it is seen, 0 (the map) to 1 (a ride): more grains in what is thrown out. */
  near?: number;
  /** What each has alone on the map now, and at the end, all in the host's inks (the pair made with its own suns). */
  own?: readonly [Own, Own];
  home?: readonly [Own, Own];
  /** The share of them there while it turns from a smudge into its shape (its own suns only; 1 left out). */
  part?: readonly [number, number];
};
/** A galaxy's light in suns, as `swarmAt` takes it: how much, each one's by its tone and warmth, the share that shows its warmth. `shown`: so many cells of a stamp instead (a spiral). `gain`: how much thicker its stamp lies. */
export type Own = { want: number; shines: readonly number[]; older: number; shown?: number; gain?: number };
export type Drawn = { grains: number; reads: number; lit: number };

const P6 = new Float64Array(6);

/** From the host's heart to the visitor's, in the host's radius, on the screen (x, y) and into it. */
export function apartAt(pair: Pick<Pair, 'swing' | 'axes'>, f: number): [number, number, number] {
  pair.swing.path(Math.min(1, f), P6);
  const d = [P6[3] - P6[0], P6[4] - P6[1], P6[5] - P6[2]];
  return [0, 1, 2].map((q) => (pair.axes[0][q] * d[0] + pair.axes[1][q] * d[1] + pair.axes[2][q] * d[2]) / UNIT) as [number, number, number];
}

/**
 * Where the two hearts stand at moment `f` if the map's rails have them at `a` and `b` and the host's oval is `cells` long: both on
 * their rails at 0, however far apart; by the first pass on the pass's own path, round a middle that stands where the host's rail
 * is; and at the host's rail, one place, from the meeting of the hearts on. (So the lighter does the travelling.)
 */
export function heartsOf(pair: Pair, f: number, a: Place, b: Place, cells: number): [Place, Place] {
  const [h, v] = pair.swapped ? [b, a] : [a, b];
  const way = apartAt(pair, f);
  const first = apartAt(pair, 0);
  const still = 1 - ease(f / pair.swing.moments.pass1);
  const share = 1 - pair.heavy;
  const sx = way[0] * cells + (v.x - h.x - first[0] * cells) * still;
  const sy = way[1] * cells + (v.y - h.y - first[1] * cells) * still;
  const host = { x: h.x + (first[0] * still - way[0]) * cells * share, y: h.y + (first[1] * still - way[1]) * cells * share };
  const other = { x: host.x + sx, y: host.y + sy };
  return pair.swapped ? [other, host] : [host, other];
}

/** How hard new suns are lighting at `f`, 0 to 1: a first burst after the first pass, the great one as the two fall together. `rho`: so many radii from a heart, where it comes, and goes, later. */
export function burstAt(pair: Pick<Pair, 'swing' | 'ask'>, f: number, rho = 0): number {
  const m = pair.swing.moments;
  const { first, last, out } = LOOK.fire;
  const at = f - out * Math.min(2, rho);
  const great = ease((at - m.pass2 + 0.02) / last[0]) * (1 - ease((at - m.meet - last[1]) / last[2]));
  const one = pair.ask.short ? 0 : 0.55 * ease((at - m.pass1) / first[0]) * (1 - ease((at - m.pass1 - first[1]) / first[2]));
  return pair.ask.gas * Math.max(one, great);
}

/** The slot of key moment `key`, worked out for the first `n` grains of each side; `reads` is how many may be read (whether it is whole is the return's `whole`). */
function keyed(pair: Pair, key: number, n: readonly [number, number], reads: number, near: number): { slot: Slot; spent: number; whole: boolean } {
  let slot = pair.slots.find((s) => s.key === key);
  if (slot === undefined) {
    if (pair.slots.length < 3) {
      slot = { key, done: [0, 0], at: [new Float32Array(pair.sides[0].seeds.n * 4), new Float32Array(pair.sides[1].seeds.n * 4)] };
      pair.slots.push(slot);
    } else {
      slot = pair.slots.find((s) => s.key < near || s.key > near + 2) ?? pair.slots.reduce((p, q) => (q.key > p.key ? q : p));
      slot.key = key;
      slot.done = [0, 0];
    }
  }
  let spent = 0;
  for (const d of [0, 1] as const) {
    while (slot.done[d] < n[d] && spent < reads) {
      grainInto(pair, key / MAKE.keys, d, slot.done[d], slot.at[d], slot.done[d] * 4);
      slot.done[d] += 1;
      spent += 1;
    }
  }
  return { slot, spent, whole: slot.done[0] >= n[0] && slot.done[1] >= n[1] };
}

const shownNow = (pair: Pair, cells: readonly [number, number]): [number, number] => {
  const [h, v] = pair.swapped ? [cells[1], cells[0]] : cells;
  return [shownOf(pair.sides[0], h), shownOf(pair.sides[1], v)];
};
/** Most of its own suns a side may show (what is worked ahead for). */
const mostNow = (pair: Pair, cells: readonly [number, number]): [number, number] =>
  [0, 1].map((d) => Math.min(pair.sides[d].seeds.n, Math.ceil(1.3 * LIES * Math.PI * fillsOf(pair.sides[d]) * cells[pair.swapped ? 1 - d : d] ** 2) + 8)) as [number, number];
const NO_INK = (): number => 0;
/** A side's suns as they stand before anything pulls at them, and at rest: what `swarmAt` asks. */
const startOf = (pair: Pair, d: 0 | 1): Swarm => {
  const { seeds } = pair.sides[d];
  return { fills: fillsOf(pair.sides[d]), place: (n, into) => {
    if (n >= seeds.n) { into[2] = -1; return; }
    into[0] = seeds.u[n];
    into[1] = seeds.v[n];
    into[2] = OUT_OF[seeds.tone[n]];
    into[3] = (seeds.old as Float32Array)[n];
  } };
};
/** (How far out a sun of each tone is, for `swarmAt` to give it that tone.) */
const OUT_OF = [1, 1, 0.1, 0];
const restSwarm = (rest: Rest, stamp: Pick<Stamp, 'flat' | 'tilt'>): Swarm => {
  const t = toScreen(rest.side, stamp.flat, stamp.tilt);
  return { fills: rest.fills, place: (n, into) => {
    if (n >= rest.n || rest.tone[n] === 0) { into[2] = -1; return; }
    const [x, y, z] = [rest.at[n * 3] / REST, rest.at[n * 3 + 1] / REST, rest.at[n * 3 + 2] / REST];
    into[0] = t[0] * x + t[1] * y + t[2] * z;
    into[1] = t[3] * x + t[4] * y + t[5] * z;
    into[2] = OUT_OF[rest.tone[n]];
    into[3] = rest.old[n] / 256;
  } };
};
/** How many of each side's own suns show now: as many as the map lights of it alone; toward the end, as many as it will light of them at rest. */
function ownNow(pair: Pair, w: number, h: number, now: PairNow, own: readonly [Own, Own], back: number): [number, number] {
  const order = pair.swapped ? [1, 0] : [0, 1];
  return ([0, 1] as const).map((d) => {
    const g = order[d];
    const { x, y } = now.at[g];
    const part = now.part?.[g] ?? 1;
    const count = (swarm: Swarm, o: Own): number => { swarmAt(null, w, h, x, y, now.cells[g], swarm, o.want, LIES, NO_INK, o.shines, o.older, part); return SWARMED.n; };
    const o = own[g];
    let n = back >= 1 ? 0 : o.shown === undefined ? count(startOf(pair, d), o) : o.shown * part;
    if (back > 0 && now.home !== undefined && pair.left.suns !== undefined) n += (count(restSwarm(pair.left.suns[d], now.stamps[g]), now.home[g]) - n) * back;
    return Math.min(pair.sides[d].seeds.n, Math.round(n));
  }) as [number, number];
}
const workedNow = (pair: Pair, shown: readonly [number, number]): [number, number] => shown.map((n, d) => Math.min(pair.sides[d].seeds.n, n * LOOK.more)) as [number, number];

/** Work ahead, at most `reads` grains, on the key moments the next frames need (in the time left over from a frame). Never changes the picture. */
export function aheadOf(pair: Pair, f: number, cells: readonly [number, number], reads: number): number {
  const near = Math.floor(Math.max(0, f) * MAKE.keys);
  const n = workedNow(pair, pair.left.suns === undefined ? shownNow(pair, cells) : mostNow(pair, cells));
  let left = reads;
  for (let k = near; k <= near + 2 && left > 0; k += 1) left -= keyed(pair, k, n, left, near).spent;
  return reads - left;
}

// One picture's sums, shared by all pairs: each cell's light, its colours by their weight, and the nearest grain's depth.
let SUM = new Float32Array(0);
/** What the first grain of a cell is worth; and whether a grain was its cell's first. */
let BEST = new Float32Array(0);
let FIRST = new Uint8Array(0);
let TOUCHED = new Int32Array(0);
let CELL = new Int32Array(0);
let WORTH = new Float32Array(0);
let DEEP = new Float32Array(0);
let NEW = new Float32Array(0);
let SHIFT = new Int8Array(0);
let WHOSE = new Uint8Array(0);
/** A cloud's places round its grain: evenly dealt, thickest in the middle. */
const BESIDE = Float32Array.from({ length: 128 }, (_, q) => { const r = ((q >> 1) * 0.618034) % 1; const a = (q >> 1) * 2.399963; return r * (q % 2 === 0 ? Math.cos(a) : Math.sin(a)); });

/** Draw the pair at a moment on `pixels` (`w` by `h`). */
export function drawPair(pixels: Uint32Array, w: number, h: number, pair: Pair, now: PairNow): Drawn {
  const { f, floor } = now;
  const order = pair.swapped ? [1, 0] : [0, 1];
  const host = order[0];
  const m = pair.swing.moments;
  const grain = ease((f / m.pass1 - HAND.over[0]) / (HAND.over[1] - HAND.over[0]));
  const back = ease((f - HAND.back[0]) / (HAND.back[1] - HAND.back[0]));
  const gone = ease((f - MAKE.home + HAND.last) / HAND.last);
  let lit = 0;
  // (Its own suns: never a stamp in their stead.)
  const mineOwn = now.own;
  const sunny = mineOwn === undefined ? null : [0, 1].map((d) => pair.sides[d].seeds.old !== undefined);
  if (grain < 1) for (const [d, g] of order.entries()) if (sunny === null || !sunny[d]) lit += stampAt(pixels, w, h, now.at[g].x, now.at[g].y, now.stamps[g], now.cells[g], (tone, shift) => now.inks[g][(shift + 1) * 3 + tone - 1], now.young[g], (1 - grain) * (now.part?.[g] ?? 1), mineOwn?.[g].gain);

  let grains = 0;
  let reads = 0;
  if ((grain > 0 || sunny !== null) && gone < 1) {
    const own = mineOwn === undefined ? shownNow(pair, now.cells) : ownNow(pair, w, h, now, mineOwn, back);
    const n = workedNow(pair, own);
    const key = Math.floor(Math.max(0, f) * MAKE.keys);
    const part = Math.max(0, f) * MAKE.keys - key;
    const k0 = keyed(pair, key, n, Infinity, key);
    const k1 = keyed(pair, key + 1, n, Infinity, key);
    reads = k0.spent + k1.spent;
    const near = Math.max(0, Math.min(1, now.near ?? 0));
    const beside = Math.round(LOOK.near.most * near);
    const power = LOOK.strong + (LOOK.near.strong - LOOK.strong) * near;
    const room = (n[0] + n[1]) * (1 + beside);
    if (SUM.length < w * h * 5) {
      SUM = new Float32Array(w * h * 5);
      BEST = new Float32Array(w * h);
    }
    // (Two of one galaxy's own suns in one cell are one, the first, as the map has it, till the pull begins and once they are at rest.)
    const begun = ease(f / m.pass1);
    const crowd = mineOwn === undefined ? 1 : begun * (1 - back);
    if (CELL.length < room) {
      const size = Math.max(room, MAKE.grains * 2);
      CELL = new Int32Array(size);
      TOUCHED = new Int32Array(size);
      WORTH = new Float32Array(size);
      DEEP = new Float32Array(size);
      NEW = new Float32Array(size);
      SHIFT = new Int8Array(size);
      WHOSE = new Uint8Array(size);
      FIRST = new Uint8Array(size);
    }
    const hostCells = now.cells[host];
    const way = apartAt(pair, f);
    const [ex, ey, ez] = [way[0] * hostCells, way[1] * hostCells, way[2] * hostCells];
    const push = Math.max(burstAt(pair, f), burstAt(pair, f, 1), burstAt(pair, f, 2));
    const m1 = m.pass1;
    const stay = f < m1 ? 0 : f < m.pass2 ? LOOK.arms[0] + (LOOK.arms[1] - LOOK.arms[0]) * ((f - m1) / Math.max(1e-6, m.pass2 - m1)) : LOOK.arms[1] + (LOOK.arms[2] - LOOK.arms[1]) * Math.min(1, (f - m.pass2) / (m.meet - m.pass2));
    let touched = 0;
    let held = 0;
    // (Fewer beside each as the two fall together: that many at once, each on its way, would boil.)
    const dust = LOOK.near.dust * (1 - 0.55 * ease((f - m.pass2) / 0.08) * (1 - ease((f - m.meet) / 0.2)));
    for (const d of [0, 1] as const) {
      const g = order[d];
      const s = pair.sides[d];
      const cells = now.cells[g];
      const t = toScreen(s, now.stamps[g].flat, now.stamps[g].tilt);
      const at = now.at[g];
      const sign = d === 0 ? 1 : -1;
      // (The caller may stand the hearts elsewhere than the pass has them: a grain near the other galaxy goes with that one.)
      const missX = sign * (now.at[order[1]].x - now.at[host].x - ex);
      const missY = sign * (now.at[order[1]].y - now.at[host].y - ey);
      const [ox, oy, oz] = [sign * ex, sign * ey, sign * ez];
      const p = k0.slot.at[d];
      const q = k1.slot.at[d];
      const { seeds } = s;
      const young = now.young[g] * 255;
      const { old } = seeds;
      const rest = mineOwn === undefined ? undefined : pair.left.suns?.[d];
      const mostOf = sunny?.[d] === true ? 1 : grain;
      for (let i = 0; i < n[d]; i += 1) {
        const lot = seeds.luck[i] / 255;
        const tail = isTail(pair, d, i);
        if (lot >= mostOf || (tail ? lot < gone || f >= MAKE.home : (rest === undefined && lot < back) || f >= 1)) continue;
        let light = p[i * 4 + 3] + (q[i * 4 + 3] - p[i * 4 + 3]) * part;
        if (light <= 0.02 && near === 0) continue;
        const x = p[i * 4] + (q[i * 4] - p[i * 4]) * part;
        const y = p[i * 4 + 1] + (q[i * 4 + 1] - p[i * 4 + 1]) * part;
        const z = p[i * 4 + 2] + (q[i * 4 + 2] - p[i * 4 + 2]) * part;
        const sx = (t[0] * x + t[1] * y + t[2] * z) * cells;
        const sy = (t[3] * x + t[4] * y + t[5] * z) * cells;
        const sz = (t[6] * x + t[7] * y + t[8] * z) * cells;
        const mine = sx * sx + sy * sy + sz * sz;
        // (How far out it is, against where it was at home: some of a giant's own suns stand past its half.)
        const rim = old === undefined ? 1 : Math.max(1, Math.hypot(seeds.u[i], seeds.v[i]));
        const off = Math.sqrt(mine) / cells / rim;
        // (Seen near, the arms stay, and thin out over the whole swing.)
        if (near > 0 && stay > 0) light = Math.max(light, near * stay * ease((f - m1) / 0.03) * ease((off - 1.05) / 0.4));
        if (light <= 0.02) continue;
        if (i >= own[d]) {
          light *= LOOK.few * ease((off - LOOK.thrown[0]) / (LOOK.thrown[1] - LOOK.thrown[0]));
          // (Those at rest are as many as the map has of them: the others go as they come home.)
          if (rest !== undefined && !tail) light *= 1 - back;
          if (light <= 0.02) continue;
        }
        const theirs = (sx - ox) * (sx - ox) + (sy - oy) * (sy - oy) + (sz - oz) * (sz - oz);
        // (Before the pull begins none of its own suns goes with the other: they stand where the map has them.)
        const lean = ((mine * mine) / (mine * mine + theirs * theirs + 1e-9)) * (mineOwn === undefined ? 1 : begun);
        const cx = Math.floor(at.x + sx + missX * lean);
        const cy = Math.floor(at.y + sy + missY * lean);
        grains += 1;
        if (cx < 0 || cx >= w || cy < 0 || cy >= h) continue;
        // New suns: where the gas is driven together (toward either heart, and where the two discs cross), each by its own luck.
        let lights = 0;
        if (push > 0) {
          const r2 = hostCells * hostCells;
          const close = Math.exp(-Math.min(mine, theirs) / (0.2 * r2));
          const both = ease(1.6 - Math.sqrt(mine / r2)) * ease(1.6 - Math.sqrt(theirs / r2));
          const fire = burstAt(pair, f, Math.sqrt(Math.min(mine, theirs) / r2));
          lights = (rest !== undefined && !tail ? 1 - back : 1) * ease((fire * Math.max(close, both) * (1 + LOOK.fire.soft) - ((seeds.luck[i] * 157 + 83) & 255) / 255) / LOOK.fire.soft);
        }
        if (now.strong === true) light = Math.pow(light, power);
        if (near > 0) {
          // (Seen near, what is thrown far thins out before the picture's edge, which would else cut it square.)
          const out = Math.hypot((cx - w / 2) / (w / 2), (cy - h / 2) / (h / 2));
          if (out > LOOK.near.edge[0]) light *= 1 - near * ease((out - LOOK.near.edge[0]) / (LOOK.near.edge[1] - LOOK.near.edge[0])) * ease((off - 1) / 0.5);
          if (light <= 0.02) continue;
        }
        if (rest !== undefined && !tail && i < own[d]) light += (1 - light) * back;
        const deep = d === 0 ? sz : sz - oz;
        // (One after another they come to look as those at rest will: the host's inks, their tone there.)
        const homely = rest !== undefined && !tail && lot < back;
        const shift = homely ? (rest.old[i] / 256 < (now.home as readonly [Own, Own])[g].older ? 1 : 0)
          : old !== undefined && mineOwn !== undefined ? (old[i] < mineOwn[g].older ? 1 : 0)
            : seeds.shift[i] < 0 && ((seeds.luck[i] * 91 + 17) & 255) >= young ? 0 : seeds.shift[i];
        const tone = homely ? rest.tone[i] : seeds.tone[i];
        // (Thrown out of its own galaxy and seen near, it has others about it.)
        const thrown = beside === 0 ? 0 : ease((off - 1) / 0.5) * (rest !== undefined && !tail ? 1 - back : 1);
        const many = thrown > 0 ? beside : 0;
        for (let q = 0; q <= many; q += 1) {
          let cell = cy * w + cx;
          let shine = light;
          if (q > 0) {
            const lay = ((i * 7 + q * 29 + d * 13) & 63) * 2;
            const px = Math.floor(at.x + sx + missX * lean + BESIDE[lay] * LOOK.near.spread * hostCells);
            const py = Math.floor(at.y + sy + missY * lean + BESIDE[lay + 1] * LOOK.near.spread * hostCells);
            if (px < 0 || px >= w || py < 0 || py >= h) continue;
            cell = py * w + px;
            shine = light * dust * thrown;
          }
          const o = cell * 5;
          const worth = LOOK.worth[tone] * shine + LOOK.burst * lights;
          FIRST[held] = 0;
          if (SUM[o] === 0) {
            TOUCHED[touched] = cell;
            touched += 1;
            SUM[o + 4] = deep;
            BEST[cell] = worth;
            FIRST[held] = 1;
          } else if (deep < SUM[o + 4]) SUM[o + 4] = deep;
          SUM[o] += worth;
          CELL[held] = cell;
          WORTH[held] = worth;
          DEEP[held] = deep;
          NEW[held] = lights;
          SHIFT[held] = shift;
          WHOSE[held] = homely ? 0 : d;
          held += 1;
        }
      }
    }
    // Each cell's tone is its light in all; its colour its grains', the nearest the most.
    const soft = LOOK.front * hostCells;
    for (let j = 0; j < held; j += 1) {
      const cell = CELL[j];
      const o = cell * 5;
      const sum = BEST[cell] + (SUM[o] - BEST[cell]) * crowd;
      const tone = sum >= LOOK.tones[1] ? 3 : sum >= LOOK.tones[0] ? 2 : 1;
      let ink = now.inks[order[WHOSE[j]]][(SHIFT[j] + 1) * 3 + tone - 1];
      if (NEW[j] > 0) ink = mix(ink, now.fresh, NEW[j] * LOOK.blue);
      const weight = ((FIRST[j] === 1 ? 1 : Math.max(1e-6, crowd)) * WORTH[j]) / (1 + Math.max(0, DEEP[j] - SUM[o + 4]) / soft);
      SUM[o + 1] += weight * (ink & 255);
      SUM[o + 2] += weight * ((ink >>> 8) & 255);
      SUM[o + 3] += weight * ((ink >>> 16) & 255);
      WORTH[j] = weight;
    }
    weigh(held);
    for (let k = 0; k < touched; k += 1) {
      const cell = TOUCHED[k];
      const o = cell * 5;
      const all = SUM[o + 4];
      const ink = ((255 << 24) | (Math.round(SUM[o + 3] / all) << 16) | (Math.round(SUM[o + 2] / all) << 8) | Math.round(SUM[o + 1] / all)) >>> 0;
      pixels[cell] = SUM[o] >= 1 ? ink : mix(pixels[cell] === 0 ? floor : pixels[cell], ink, SUM[o]);
      SUM.fill(0, o, o + 5);
      lit += 1;
    }
  }
  if (pair.left.suns !== undefined && now.home !== undefined) lit += f >= 1 ? drawHome(pixels, w, h, pair.left, now.at[host], order.map((g) => now.cells[g]), order.map((g) => now.stamps[g]), now.inks[host], order.map((g) => (now.home as readonly [Own, Own])[g]), now.part?.[host]) : 0;
  else if (back > 0) lit += drawLeft(pixels, w, h, pair.left, now.at[host], now.cells[host], now.inks[host], back);
  return { grains, reads, lit };
}

/** The weights of each cell's colours summed, in the place of the nearest depth (which has done its work). */
function weigh(held: number): void {
  for (let j = 0; j < held; j += 1) SUM[CELL[j] * 5 + 4] = 0;
  for (let j = 0; j < held; j += 1) SUM[CELL[j] * 5 + 4] += WORTH[j];
}

/** The one galaxy that is left, for the rest of the hour: `cells` the oval the host would have, `inks` its twelve. */
export function drawLeft(pixels: Uint32Array, w: number, h: number, left: Left, at: Place, cells: number, inks: Uint32Array, part = 1): number {
  return stampAt(pixels, w, h, at.x, at.y, left.stamp, cells * left.grown, (tone, shift) => inks[(shift + 1) * 3 + tone - 1], 0, part);
}

/** The same for a pair of its two's own suns: they, where they came to rest, put down as every giant's are on the map. All lists: the host's, then the visitor's; `inks` the host's. */
export function drawHome(pixels: Uint32Array, w: number, h: number, left: Left, at: Place, cells: readonly number[], lies: readonly Pick<Stamp, 'flat' | 'tilt'>[], inks: Uint32Array, home: readonly Own[], part = 1): number {
  let lit = 0;
  for (const d of [1, 0]) lit += swarmAt(pixels, w, h, at.x, at.y, cells[d], restSwarm((left.suns as readonly [Rest, Rest])[d], lies[d]), home[d].want, LIES, (tone, older) => inks[(older ? 6 : 3) + tone - 1], home[d].shines, home[d].older, part);
  return lit;
}

/** From afar, where a galaxy is one cell: two cells, brighter while suns are lighting, one from the meeting of the hearts on. */
export function drawFar(pixels: Uint32Array, w: number, h: number, pair: Pick<Pair, 'swing' | 'ask' | 'swapped'>, f: number, at: readonly [Place, Place], inks: readonly [Uint32Array, Uint32Array], fresh: number): number {
  const m = pair.swing.moments;
  const push = burstAt(pair, f);
  const one = Math.floor(at[0].x) === Math.floor(at[1].x) && Math.floor(at[0].y) === Math.floor(at[1].y);
  const host = pair.swapped ? 1 : 0;
  let lit = 0;
  for (const g of one || f >= m.meet ? [host] : [0, 1]) {
    const x = Math.floor(at[g].x);
    const y = Math.floor(at[g].y);
    if (x < 0 || x >= w || y < 0 || y >= h) continue;
    const steady = inks[g][one || f >= m.meet ? 4 : 3];
    pixels[y * w + x] = mix(steady, fresh, push * LOOK.blue);
    lit += 1;
  }
  return lit;
}

/** Let a pair go (three pairs at a time have grains): what stays is `left`, about 3 kB; 64 more if it is its own suns. */
export function freePair(pair: Pair): Left {
  const { left } = pair;
  const bare = pair as Partial<Pair>;
  delete bare.tide;
  delete bare.fate;
  delete bare.rem;
  delete bare.sides;
  pair.slots = [];
  pair.bytes = leftBytes(left);
  return left;
}
