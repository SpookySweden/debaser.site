/**
 * THE HAND: the awake land. A pool of tiles, each 16 x 16 places of whole amounts with a rim of one place round it (what its neighbours have there, for the
 * water), and the book of every amount. The laws are one file each (water.ts, slides.ts, lava.ts, fire.ts, weather.ts), run in turn by `step`.
 *
 * AWAKE a tile's laws run; WATCHING it is only there because one beside it is awake. The untouched land is still under every law, to the last number, and so is
 * a tile that has come to rest: so a law may leave out any tile where nothing moved, and the land that comes of it is the same as if all had been awake.
 * For that no law may hang on which tile comes first. Inside a tile a law goes place by place; between tiles it goes border by border, colour by colour
 * (places.ts `beside`): no place lies on two borders of one colour, so their order cannot matter.
 */
import type { Ground, Grounds } from './ground';
import { ACROSS, BESIDE, around, beside, keyOf } from './places';

/** Places from one row of a tile to the next, and all of a tile's with its rim. */
export const ROW = ACROSS + 2;
export const SIZE = ROW * ROW;
/** All of one tile's amounts lie together (a step looks at many of them for one tile, then at the next): a slot's place in any of them is `slot * SLOT + place`. */
export const SLOT = SIZE * 33;
/** The most tiles awake, and with those that watch. */
export const AWAKE_MOST = 256;
const SLOTS = 640;
/** How far from the nearest stroke anything goes (tiles), and how long nothing has to move before a tile sleeps (steps). */
export const FAR = 12;
export const REST = 900;

export const FREE = 0;
export const WATCHES = 1;
export const AWAKE = 2;

/** Every amount that moves. (`fx`, `fy`: the pipes toward x and y, in sixty-fourths a step. `given`: what a dammed river has brought here. `lit`: how strong a fire was lit.) */
const MOVES = ['ground', 'soil', 'sand', 'glass', 'ice', 'lava', 'water', 'damp', 'siltS', 'siltE', 'fx', 'fy', 'warm', 'used', 'green', 'fire', 'lit', 'ash', 'fresh', 'given'] as const;
/** ...and what stood there before any hand. */
const STOOD = ['top0', 'bed0', 'water0', 'cold0', 'green0', 'run0', 'sea0', 'soil0', 'sand0', 'ice0', 'kind0'] as const;
type Field = (typeof MOVES)[number] | (typeof STOOD)[number];
type Fields = Record<Field, Int32Array>;
/** A tile as it was left: every amount of it. */
export type Left = Int32Array;

export type Book = { water: number; sand: number; earth: number };
const nothing = (): Book => ({ water: 0, sand: 0, earth: 0 });

export type Land = Fields & {
  t: number;
  salt: number;
  grounds: Grounds;
  /** Per slot: what it is, its tile, the last step anything in it moved, whether it has any water, lava, fire, warmth out of the common, damp, ice; a river or sea in it. */
  state: Uint8Array;
  key: Int32Array;
  moved: Int32Array;
  /** ...and the last its ground did. */
  dug: Int32Array;
  /** ...and when it was woken. */
  woke: Int32Array;
  wet: Uint8Array;
  hot: Uint8Array;
  burns: Uint8Array;
  warmed: Uint8Array;
  soaked: Uint8Array;
  iced: Uint8Array;
  river: Uint8Array;
  /** Per slot and side: the slot beside it (-1 none), and the border's colour; per rim place: where its mate lies, and where that has it in its list. */
  mate: Int32Array;
  colour: Uint8Array;
  rimAt: Int32Array;
  rimIn: Int32Array;
  /** All the amounts in one. */
  all: Int32Array;
  /** The water's own: the height of what lies under it (where there is a river), which step had a slot in hand, whether its water carries anything; and of each rim place, for those beside it: its face, its water, its crest, the pipe outward, the sand and soil that go over. */
  crest: Int32Array;
  /** ...and the water's own face there. */
  face: Int32Array;
  rimFace: Int32Array;
  rimWater: Int32Array;
  rimCrest: Int32Array;
  rimOut: Int32Array;
  listed: Int32Array;
  /** Rows of a tile with water in or beside them when the water last went by, a bit each. */
  rows: Int32Array;
  silty: Uint8Array;
  overS: Int32Array;
  overE: Int32Array;
  /** Slots awake, in no order that matters. */
  awake: number[];
  /** The last step the water ran anywhere worth the name (`louder`: as the step in hand finds it). */
  loud: number;
  louder: number;
  slotOf: Map<number, number>;
  left: Map<number, Left>;
  /** Tiles near enough to a stroke to wake; the tile the last one was in. */
  near: Set<number>;
  reached: number;
  /** The book: what tiles held as they were first met, what hands gave, what went to the sleeping side, the sea and the rivers (and came from them), what is in the sky. */
  born: Book;
  put: Book;
  gone: Book;
  sky: number;
  /** What sleeping tiles hold. */
  slept: Book;
  /** Tiles whose look may have changed since the picture last asked. */
  told: Set<number>;
  /** Tiles that wanted to wake and might not. */
  refused: number;
  /** Slots not in use; and which pass between tiles last had a slot awake at its start (`borders`). */
  free: number;
  turn: Int32Array;
  turns: number;
  /** For the checks: a tile stays awake however still it is. */
  sleepless: boolean;
};

const at = (slot: number, x: number, y: number): number => slot * SLOT + (y + 1) * ROW + x + 1;

export function makeLand(grounds: Grounds, salt: number): Land {
  const all = new Int32Array(SLOTS * SLOT);
  const names = [...MOVES, ...STOOD, 'crest', 'face'] as const;
  if (names.length > SLOT / SIZE) throw new Error('more amounts than a slot has room for');
  const fields = {} as Record<(typeof names)[number], Int32Array>;
  // (Each a view of the whole from its own first place on, so that one number finds a place in all of them.)
  names.forEach((name, k) => (fields[name] = all.subarray(k * SIZE)));
  return {
    ...fields, t: 0, salt, grounds,
    state: new Uint8Array(SLOTS), key: new Int32Array(SLOTS), moved: new Int32Array(SLOTS), dug: new Int32Array(SLOTS), woke: new Int32Array(SLOTS), wet: new Uint8Array(SLOTS), hot: new Uint8Array(SLOTS), burns: new Uint8Array(SLOTS),
    warmed: new Uint8Array(SLOTS), soaked: new Uint8Array(SLOTS), iced: new Uint8Array(SLOTS), river: new Uint8Array(SLOTS),
    mate: new Int32Array(SLOTS * 4).fill(-1), colour: new Uint8Array(SLOTS * 4), rimAt: new Int32Array(SLOTS * 64).fill(-1), rimIn: new Int32Array(SLOTS * 64).fill(-1),
    all, listed: new Int32Array(SLOTS).fill(-1), rows: new Int32Array(SLOTS), silty: new Uint8Array(SLOTS), rimFace: new Int32Array(SLOTS * 64), rimWater: new Int32Array(SLOTS * 64), rimCrest: new Int32Array(SLOTS * 64), rimOut: new Int32Array(SLOTS * 64), overS: new Int32Array(SLOTS * 64), overE: new Int32Array(SLOTS * 64),
    awake: [], loud: 0, louder: 0, slotOf: new Map(), left: new Map(), near: new Set(), reached: -1,
    born: nothing(), put: nothing(), gone: nothing(), sky: 0, slept: nothing(), told: new Set(), refused: 0, free: SLOTS, turn: new Int32Array(SLOTS), turns: 0, sleepless: false,
  };
}

/** A side's rim place `pos`, counted from its slot's first place: inside, and the one over the border. */
export const INSIDE = new Int32Array(64);
export const OUTSIDE = new Int32Array(64);
for (let pos = 0; pos < 16; pos += 1) {
  INSIDE[pos] = at(0, 15, pos);
  OUTSIDE[pos] = at(0, 16, pos);
  INSIDE[16 + pos] = at(0, 0, pos);
  OUTSIDE[16 + pos] = at(0, -1, pos);
  INSIDE[32 + pos] = at(0, pos, 15);
  OUTSIDE[32 + pos] = at(0, pos, 16);
  INSIDE[48 + pos] = at(0, pos, 0);
  OUTSIDE[48 + pos] = at(0, pos, -1);
}

/** The pipe over a rim place, counted in `all` from its slot's first, and whether it runs outward as it is written (1) or against it (-1). */
export const PIPE = new Int32Array(64);
export const PIPE_WAY = new Int32Array(64);
{
  const [fx, fy] = [MOVES.indexOf('fx') * SIZE, MOVES.indexOf('fy') * SIZE];
  for (let k = 0; k < 64; k += 1) {
    PIPE[k] = k < 32 ? fx + INSIDE[k] - (k < 16 ? 0 : 1) : fy + INSIDE[k] - (k < 48 ? 0 : ROW);
    PIPE_WAY[k] = k < 16 || (k >= 32 && k < 48) ? 1 : -1;
  }
}

/** What the rim keeps of the tiles beside it for good: how the water stood before any hand. */
const RIM_STOOD = ['top0', 'water0', 'run0', 'sea0'] as const;

/** Two slots that lie beside each other told so. */
function link(L: Land, a: number, side: number, b: number, met: number, back: boolean, colour: number): void {
  L.mate[a * 4 + side] = b;
  L.mate[b * 4 + met] = a;
  L.colour[a * 4 + side] = colour;
  L.colour[b * 4 + met] = colour;
  for (let pos = 0; pos < 16; pos += 1) {
    const p = side * 16 + pos;
    const q = met * 16 + (back ? 15 - pos : pos);
    L.rimAt[a * 64 + p] = b * SLOT + INSIDE[q];
    L.rimAt[b * 64 + q] = a * SLOT + INSIDE[p];
    L.rimIn[a * 64 + p] = b * 64 + q;
    L.rimIn[b * 64 + q] = a * 64 + p;
    for (const name of RIM_STOOD) {
      L[name][a * SLOT + OUTSIDE[p]] = L[name][b * SLOT + INSIDE[q]];
      L[name][b * SLOT + OUTSIDE[q]] = L[name][a * SLOT + INSIDE[p]];
    }
  }
}

/** How much a slot holds (what flies in its water too), added to a book `k` times. (`earth`: counted from the untouched bed, for rock has no floor.) */
function count(L: Land, slot: number, book: Book, k: number): void {
  let w = 0;
  let s = 0;
  let e = 0;
  for (let y = 0; y < 16; y += 1) {
    for (let i = at(slot, 0, y), end = i + 16; i < end; i += 1) {
      const loose = L.sand[i] + L.glass[i];
      w += L.water[i] + L.ice[i] + L.damp[i];
      s += loose + L.siltS[i];
      e += L.ground[i] - loose + L.lava[i] + L.siltE[i];
    }
  }
  book.water += w * k;
  book.sand += s * k;
  book.earth += e * k;
}

/** Nothing lost, nothing made: what there is, less what there was, what hands gave and what came from outside. All three are nought, or a law is broken. */
export function balance(L: Land): Book {
  const now: Book = { ...L.slept };
  for (let s = 0; s < SLOTS; s += 1) if (L.state[s] !== FREE) count(L, s, now, 1);
  now.water += L.sky;
  return {
    water: now.water - L.born.water - L.put.water + L.gone.water,
    sand: now.sand - L.born.sand - L.put.sand + L.gone.sand,
    earth: now.earth - L.born.earth - L.put.earth + L.gone.earth,
  };
}

const FROM_GROUND: readonly [(typeof STOOD)[number], keyof Ground][] = [
  ['top0', 'top'], ['bed0', 'bed'], ['water0', 'water'], ['cold0', 'cold'], ['green0', 'green'], ['run0', 'run'], ['sea0', 'sea'], ['soil0', 'soil'], ['sand0', 'sand'], ['ice0', 'ice'], ['kind0', 'kind'],
];

/** A tile brought into the pool, to watch: as it was left, or as it was before any hand. */
function load(L: Land, key: number): number {
  const slot = L.state.indexOf(FREE);
  if (slot < 0) throw new Error('the hand has no room for another tile');
  const g = L.grounds(key);
  const left = L.left.get(key);
  for (const name of MOVES) L[name].fill(0, slot * SLOT, slot * SLOT + SIZE);
  for (const [to, from] of FROM_GROUND) {
    const A = L[to];
    const B = g[from];
    for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) A[at(slot, x, y)] = B[y * 16 + x];
  }
  if (left !== undefined) {
    let o = 0;
    for (const name of MOVES) {
      const A = L[name];
      if (name === 'fx' || name === 'fy') {
        A.set(left.subarray(o, o + SIZE), slot * SLOT);
        o += SIZE;
      } else for (let y = 0; y < 16; y += 1, o += 16) A.set(left.subarray(o, o + 16), at(slot, 0, y));
    }
    count(L, slot, L.slept, -1);
  } else {
    for (let y = 0; y < 16; y += 1) {
      for (let i = at(slot, 0, y), end = i + 16; i < end; i += 1) {
        L.ground[i] = L.bed0[i];
        L.used[i] = L.bed0[i];
        L.soil[i] = L.soil0[i];
        L.sand[i] = L.sand0[i];
        L.water[i] = L.water0[i];
        L.ice[i] = L.ice0[i];
        L.green[i] = L.green0[i];
      }
    }
    count(L, slot, L.born, 1);
  }
  L.key[slot] = key;
  L.free -= 1;
  L.state[slot] = WATCHES;
  L.moved[slot] = -REST * 2;
  L.dug[slot] = -REST * 2;
  L.rows[slot] = -1;
  L.slotOf.set(key, slot);
  L.mate.fill(-1, slot * 4, slot * 4 + 4);
  look(L, slot);
  for (let side = 0; side < 4; side += 1) {
    beside(key, side);
    const other = L.slotOf.get(BESIDE[0]);
    if (other !== undefined) link(L, slot, side, other, BESIDE[1], BESIDE[2] === 1, BESIDE[3]);
  }
  return slot;
}

/** What a slot has in it, so that a law need not look for what is not there. */
function look(L: Land, slot: number): void {
  let [wet, hot, burns, warmed, soaked, iced, river, silty] = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let y = 0; y < 16; y += 1) {
    for (let i = at(slot, 0, y), end = i + 16; i < end; i += 1) {
      if (L.water[i] !== 0) wet = 1;
      if (L.lava[i] !== 0) hot = 1;
      if (L.fire[i] !== 0) burns = 1;
      if (L.warm[i] !== 0) warmed = 1;
      if (L.damp[i] !== 0) soaked = 1;
      if (L.ice[i] !== 0) iced = 1;
      if (L.water0[i] !== 0) river = 1;
      if ((L.siltS[i] | L.siltE[i]) !== 0) silty = 1;
    }
  }
  L.wet[slot] = wet;
  L.hot[slot] = hot;
  L.burns[slot] = burns;
  L.warmed[slot] = warmed;
  L.soaked[slot] = soaked;
  L.iced[slot] = iced;
  L.river[slot] = river;
  L.silty[slot] = silty;
  for (let k = 0; k < 64; k += 1) {
    L.rimOut[slot * 64 + k] = Math.imul(L.all[slot * SLOT + PIPE[k]], PIPE_WAY[k]);
    L.rimWater[slot * 64 + k] = L.water[slot * SLOT + INSIDE[k]];
  }
}

/** The slot of a tile, brought in if it is not there. */
export const slotFor = (L: Land, key: number): number => L.slotOf.get(key) ?? load(L, key);

/** Whether a tile not in the pool may be brought in and woken now. */
export const hasRoom = (L: Land): boolean => L.awake.length < AWAKE_MOST && L.free > 5;

/** Whether a slot is awake, or may be woken now. */
export const canMove = (L: Land, slot: number): boolean => L.state[slot] === AWAKE || (L.awake.length < AWAKE_MOST && L.free > 4 && L.near.has(L.key[slot]));

/** A slot woken, those beside it brought in to watch. False: it may not wake (too far from any stroke, or too many are). */
export function wake(L: Land, slot: number): boolean {
  if (L.state[slot] === AWAKE) return true;
  if (!canMove(L, slot)) {
    L.refused += 1;
    return false;
  }
  L.state[slot] = AWAKE;
  L.awake.push(slot);
  // (Woken is not moved: what the laws ask of a tile's past must be the same of one that was awake all along.)
  L.woke[slot] = L.t;
  for (let side = 0; side < 4; side += 1) {
    if (L.mate[slot * 4 + side] >= 0) continue;
    beside(L.key[slot], side);
    slotFor(L, BESIDE[0]);
  }
  return true;
}

/** A slot let go: what is no longer as it was before any hand is kept. */
function letGo(L: Land, slot: number): void {
  const key = L.key[slot];
  let changed = L.left.has(key);
  for (let y = 0; y < 16 && !changed; y += 1) {
    for (let i = at(slot, 0, y), end = i + 16; i < end && !changed; i += 1) {
      changed = L.ground[i] !== L.bed0[i] || L.water[i] !== L.water0[i] || L.ice[i] !== L.ice0[i] || L.soil[i] !== L.soil0[i] || L.sand[i] !== L.sand0[i] || L.green[i] !== L.green0[i] ||
        L.glass[i] !== 0 || L.lava[i] !== 0 || L.damp[i] !== 0 || L.siltS[i] !== 0 || L.siltE[i] !== 0 || L.warm[i] !== 0 || L.fire[i] !== 0 || L.ash[i] !== 0 || L.fresh[i] !== 0 || L.given[i] !== 0 || L.fx[i] !== 0 || L.fy[i] !== 0 || L.used[i] !== L.bed0[i];
    }
  }
  if (changed) {
    const kept = new Int32Array((MOVES.length - 2) * 256 + 2 * SIZE);
    let o = 0;
    for (const name of MOVES) {
      const A = L[name];
      if (name === 'fx' || name === 'fy') {
        kept.set(A.subarray(slot * SLOT, slot * SLOT + SIZE), o);
        o += SIZE;
      } else for (let y = 0; y < 16; y += 1, o += 16) kept.set(A.subarray(at(slot, 0, y), at(slot, 0, y) + 16), o);
    }
    L.left.set(key, kept);
    count(L, slot, L.slept, 1);
  } else count(L, slot, L.born, -1);
  for (let side = 0; side < 4; side += 1) {
    const other = L.mate[slot * 4 + side];
    if (other >= 0) for (let s = 0; s < 4; s += 1) if (L.mate[other * 4 + s] === slot) L.mate[other * 4 + s] = -1;
    L.mate[slot * 4 + side] = -1;
  }
  L.slotOf.delete(key);
  L.free += 1;
  L.state[slot] = FREE;
}

/** Tiles where nothing has moved for REST steps fall asleep; those that watched for them go. */
export function sleep(L: Land): void {
  if (L.sleepless) return;
  const was = L.awake.length;
  L.awake = L.awake.filter((s) => {
    if (L.t - Math.max(L.moved[s], L.woke[s]) <= REST) return true;
    L.state[s] = WATCHES;
    return false;
  });
  if (L.awake.length === was && was > 0) return;
  for (let s = 0; s < SLOTS; s += 1) {
    if (L.state[s] !== WATCHES) continue;
    let watched = false;
    for (let side = 0; side < 4; side += 1) {
      const other = L.mate[s * 4 + side];
      if (other >= 0 && L.state[other] === AWAKE) watched = true;
    }
    if (!watched) letGo(L, s);
  }
}

/** A stroke came to this tile: everything within FAR of it may wake. */
export function reach(L: Land, key: number): void {
  for (const t of around(key, FAR)) L.near.add(t.key);
}

/** Every border of one colour with an awake side, once: `pass(a, side, b)`. */
export function borders(L: Land, colour: number, pass: (a: number, side: number, b: number) => void): void {
  const { awake, mate, turn } = L;
  const many = awake.length;
  const now = (L.turns += 1);
  for (let n = 0; n < many; n += 1) turn[awake[n]] = now;
  for (let n = 0; n < many; n += 1) {
    const a = awake[n];
    for (let side = 0; side < 4; side += 1) {
      if (L.colour[a * 4 + side] !== colour) continue;
      const b = mate[a * 4 + side];
      // (Both awake: once, from the lower slot. One woken by this very pass is passed over from the other side, which came first.)
      if (b < a && turn[b] === now) continue;
      pass(a, side, b);
    }
  }
}

/** The land by one number, for the checks: every amount of every tile, sleeping or not. */
export function fingerprint(L: Land): string {
  const keys = new Set([...L.left.keys(), ...L.slotOf.keys()]);
  let h = 2166136261;
  const mix = (v: number): void => {
    h = Math.imul(h ^ v, 16777619);
    h ^= h >>> 15;
  };
  for (const key of [...keys].sort((a, b) => a - b)) {
    const slot = L.slotOf.get(key);
    let changed = 0;
    const list: number[] = [];
    if (slot !== undefined) {
      for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) { const i = at(slot, x, y); for (const name of MOVES) list.push(L[name][i]); if (L.ground[i] !== L.bed0[i] || L.water[i] !== L.water0[i] || L.ice[i] !== L.ice0[i] || L.green[i] !== L.green0[i] || L.sand[i] !== L.sand0[i]) changed += 1; }
    } else {
      const kept = L.left.get(key) as Left;
      const step: number[] = [];
      let o = 0;
      for (const name of MOVES) { step.push(o); o += name === 'fx' || name === 'fy' ? SIZE : 256; }
      for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) MOVES.forEach((name, n) => list.push(kept[step[n] + (name === 'fx' || name === 'fy' ? (y + 1) * ROW + x + 1 : y * 16 + x)]));
      changed = 1;
    }
    if (changed === 0) continue;
    mix(key);
    for (const v of list) mix(v);
  }
  return (h >>> 0).toString(16);
}

/** Everything asleep, now: whatever still moved stays as it is till a hand comes by. */
export function restAll(L: Land): void {
  L.awake = [];
  for (let s = 0; s < SLOTS; s += 1) if (L.state[s] !== FREE) L.state[s] = WATCHES;
  for (let s = 0; s < SLOTS; s += 1) if (L.state[s] === WATCHES) letGo(L, s);
}

/** Every array of a land that has a stretch for each slot. */
const PER_SLOT = ['all', 'state', 'key', 'moved', 'dug', 'woke', 'wet', 'hot', 'burns', 'warmed', 'soaked', 'iced', 'river', 'mate', 'colour', 'rimAt', 'rimIn', 'rimFace', 'rimWater', 'rimCrest', 'rimOut', 'listed', 'rows', 'silty', 'overS', 'overE', 'turn'] as const;
type Numbers = Int32Array | Uint8Array;
/**
 * A land as it is at one step, to the last number (each slot in use with all its arrays, in its own place): one taken up again from it goes on as the first did.
 * Of the sleeping tiles only the list is copied: what a tile was left as is never written to again.
 */
export type Photo = { t: number; loud: number; louder: number; sky: number; refused: number; turns: number; books: number[]; near: Int32Array; leftKeys: Int32Array; left: Left[]; awake: Int32Array; slots: Int32Array; per: Numbers[] };

const booksOf = (L: Land): Book[] => [L.born, L.put, L.gone, L.slept];
export function photo(L: Land): Photo {
  const slots: number[] = [];
  for (let s = 0; s < SLOTS; s += 1) if (L.state[s] !== FREE) slots.push(s);
  const per = PER_SLOT.map((name) => {
    const from = L[name];
    const wide = from.length / SLOTS;
    const to = from instanceof Uint8Array ? new Uint8Array(slots.length * wide) : new Int32Array(slots.length * wide);
    slots.forEach((s, n) => to.set(from.subarray(s * wide, s * wide + wide), n * wide));
    return to;
  });
  return { t: L.t, loud: L.loud, louder: L.louder, sky: L.sky, refused: L.refused, turns: L.turns, books: booksOf(L).flatMap((b) => [b.water, b.sand, b.earth]), near: Int32Array.from(L.near), leftKeys: Int32Array.from(L.left.keys()), left: [...L.left.values()], awake: Int32Array.from(L.awake), slots: Int32Array.from(slots), per };
}
/** A land made as it was in a photo (null: as it was before any hand). */
export function develop(L: Land, p: Photo | null): void {
  for (const name of PER_SLOT) L[name].fill(name === 'mate' || name === 'rimAt' || name === 'rimIn' || name === 'listed' ? -1 : 0);
  L.slotOf.clear();
  L.told.clear();
  L.near.clear();
  L.reached = -1;
  Object.assign(L, { t: p?.t ?? 0, loud: p?.loud ?? 0, louder: p?.louder ?? 0, sky: p?.sky ?? 0, refused: p?.refused ?? 0, turns: p?.turns ?? 0, awake: p === null ? [] : [...p.awake], free: SLOTS - (p?.slots.length ?? 0), left: new Map() });
  booksOf(L).forEach((b, n) => Object.assign(b, { water: p?.books[n * 3] ?? 0, sand: p?.books[n * 3 + 1] ?? 0, earth: p?.books[n * 3 + 2] ?? 0 }));
  if (p === null) return;
  PER_SLOT.forEach((name, k) => {
    const from = p.per[k];
    const wide = L[name].length / SLOTS;
    p.slots.forEach((s, n) => L[name].set(from.subarray(n * wide, n * wide + wide), s * wide));
  });
  for (const s of p.slots) L.slotOf.set(L.key[s], s);
  for (const key of p.near) L.near.add(key);
  p.leftKeys.forEach((key, n) => L.left.set(key, p.left[n]));
}

/** A tile that sleeps brought in only to be looked at, and let go again as it was. */
export function glance(L: Land, key: number, see: (slot: number) => void): void {
  const there = L.slotOf.get(key);
  if (there !== undefined) return see(there);
  if (L.free < 1) return;
  const slot = load(L, key);
  see(slot);
  letGo(L, slot);
}

export { at, keyOf, nothing, SLOTS };
