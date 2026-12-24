/**
 * PORTABLE: KEEP (CYCLICAL OMEGA, SPEC-starfield-3, D9 (c)): the keep-loaded LRU.
 *
 * A byte-budgeted, least-recently-used store keyed by a dot's seed, for whatever is costly to rebuild (a dot's sky, its
 * pictures). The caller says how big a state is (`size`, an estimate in bytes); when the total goes over `budgetBytes`, the
 * least recently used states go first until it fits, each reported to `onEvict`. The one in view is `pin`ned and never evicted:
 * if it alone is over the budget, the budget is simply exceeded while it stays (and `unpin` then evicts what is owed).
 *
 * No DOM, no engine imports. It never changes the states it is given (it only measures them and hands them back).
 *
 * Wiring (CYCLICAL, not done here): `const keep = newKeep<Built>({ budgetBytes: 96 << 20, size: (b) => b.bytes, onEvict: (seed,
 * built) => built.free() })`; entering a dot: `pin(keep, seed)`, `get(keep, seed) ?? put(keep, seed, build(seed))`; leaving it:
 * `unpin(keep, seed)`.
 */

export type KeepOpts<T> = {
  /** The most bytes kept (the pinned state may push it over). */
  budgetBytes: number;
  /** The caller's estimate of one state's size in bytes (read once per `put` and per `resize`). */
  size: (state: T) => number;
  /** Told of each eviction, after it has left the keep, oldest first. Not told of `drop` or `clear`. */
  onEvict?: (seed: number, state: T, bytes: number) => void;
};

type Entry<T> = { state: T; bytes: number };

export type Keep<T> = {
  budgetBytes: number;
  size: (state: T) => number;
  onEvict: ((seed: number, state: T, bytes: number) => void) | undefined;
  /** Oldest first: a Map keeps its insertion order, and a touch re-inserts. */
  entries: Map<number, Entry<T>>;
  total: number;
  /** The seed in view (meaningful only while `pinned` is true; any number can be a seed). */
  pinnedSeed: number;
  pinned: boolean;
};

export function newKeep<T>(opts: KeepOpts<T>): Keep<T> {
  return { budgetBytes: opts.budgetBytes, size: opts.size, onEvict: opts.onEvict, entries: new Map(), total: 0, pinnedSeed: 0, pinned: false };
}

/** A size the caller's function gave, made safe: finite and not below 0. */
function measure<T>(k: Keep<T>, state: T): number {
  const n = k.size(state);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** Evicts oldest first (never the pinned one) until the total fits; the evictions are reported once the keep is whole again. */
function trim<T>(k: Keep<T>): void {
  if (k.total <= k.budgetBytes) return;
  const gone: { seed: number; entry: Entry<T> }[] = [];
  for (const [seed, entry] of k.entries) {
    if (k.total <= k.budgetBytes) break;
    if (k.pinned && seed === k.pinnedSeed) continue;
    k.entries.delete(seed);
    k.total -= entry.bytes;
    gone.push({ seed, entry });
  }
  const told = k.onEvict;
  if (told !== undefined) for (const g of gone) told(g.seed, g.entry.state, g.entry.bytes);
}

/** The state for a seed, now the most recently used; undefined if it is not kept. */
export function get<T>(k: Keep<T>, seed: number): T | undefined {
  const entry = k.entries.get(seed);
  if (entry === undefined) return undefined;
  k.entries.delete(seed);
  k.entries.set(seed, entry);
  return entry.state;
}

/** The state for a seed without making it more recently used. */
export function peek<T>(k: Keep<T>, seed: number): T | undefined {
  return k.entries.get(seed)?.state;
}

export function has<T>(k: Keep<T>, seed: number): boolean {
  return k.entries.has(seed);
}

/** Keeps a state (replacing the seed's old one without reporting it), most recently used, then evicts what is over the budget. */
export function put<T>(k: Keep<T>, seed: number, state: T): void {
  const old = k.entries.get(seed);
  if (old !== undefined) {
    k.entries.delete(seed);
    k.total -= old.bytes;
  }
  const bytes = measure(k, state);
  k.entries.set(seed, { state, bytes });
  k.total += bytes;
  trim(k);
}

/**
 * The seed in view: never evicted while pinned. One is pinned at a time (pinning another lets go of the first). A seed not kept
 * yet can be pinned ahead of its `put`.
 */
export function pin<T>(k: Keep<T>, seed: number): void {
  const before = k.pinned;
  k.pinned = true;
  k.pinnedSeed = seed;
  if (k.entries.has(seed)) get(k, seed);
  if (before) trim(k);
}

/** Lets go of `seed`'s pin (if it is the pinned one) and evicts what the pin was holding over the budget. */
export function unpin<T>(k: Keep<T>, seed: number): void {
  if (!k.pinned || k.pinnedSeed !== seed) return;
  k.pinned = false;
  trim(k);
}

/** Measures a kept state again (it grew or shrank), then evicts what is over the budget. */
export function resize<T>(k: Keep<T>, seed: number): void {
  const entry = k.entries.get(seed);
  if (entry === undefined) return;
  const bytes = measure(k, entry.state);
  k.total += bytes - entry.bytes;
  entry.bytes = bytes;
  trim(k);
}

/** Lets a seed go without reporting it (the caller is freeing it itself). Returns whether it was kept. */
export function drop<T>(k: Keep<T>, seed: number): boolean {
  const entry = k.entries.get(seed);
  if (entry === undefined) return false;
  k.entries.delete(seed);
  k.total -= entry.bytes;
  return true;
}

/** Forgets everything without reporting it, and lets go of the pin. */
export function clear<T>(k: Keep<T>): void {
  k.entries.clear();
  k.total = 0;
  k.pinned = false;
}

export function bytesOf<T>(k: Keep<T>): number {
  return k.total;
}

export function countOf<T>(k: Keep<T>): number {
  return k.entries.size;
}

/** The kept seeds, oldest first. */
export function seedsOf<T>(k: Keep<T>): number[] {
  return Array.from(k.entries.keys());
}
