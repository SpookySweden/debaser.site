/**
 * From lane meetings, patch by patch, to the one file the site reads (`scripts/leaguebot-brain.mjs` runs this once a day on
 * SERVER; `brain-store.ts` reads what it wrote). Pure: rows and changes in, numbers out.
 */

import { Plain, type Rows, type Weights } from './core';

export const LANE_NAMES = ['top', 'jungle', 'mid', 'bottom', 'support'] as const;
export const RANK_NAMES = ['iron', 'bronze', 'silver', 'gold', 'platinum', 'emerald', 'diamond', 'master', 'grandmaster', 'challenger'] as const;
/** The per cent is said for Emerald games; the meetings of all ranks stand behind it. */
export const SAID_RANK = RANK_NAMES.indexOf('emerald');
/** A champion's change is still named when it was made in one of the last this-many patches. */
export const NAMED_BACK = 4;

/**
 * THE PATCH BRAIN's weights, as set on open ARAM: Mayhem counts (AramHex, CC BY-NC; DeepARAM, MIT). They are never tuned
 * on the counts the total is made from.
 */
export const WEIGHTS: Weights = {
  S0: 0.0094,
  Sq: 0.00176,
  Sc: 0.00072,
  up: 0.0252,
  down: -0.0084,
  R0: 0.0016504352532627704,
  Rq: 0.0001179251229759795,
  D0: 0.024,
  Dq: 0.0004,
  Dc: 0.0004,
  season: 1,
};

/** One patch's meetings: `a` and `b` are champion numbers, a < b; `place` is the lane, `grade` the rank. */
export type Meetings = Rows;

export type Changed = { id: number; way: 'stronger' | 'weaker' | 'unclear'; said: 'notes' | 'files' };

export type PatchIn = {
  /** Riot's name, `26.24`. */
  patch: string;
  changes: Changed[];
  /** Null: the patch is live and its changes are known, but none of its games are counted yet. */
  rows: Meetings | null;
};

export type Change = { patch: string; way: 'stronger' | 'weaker' };

export type Total = {
  champions: number[];
  /** Per lane and pair (a < b, `pairAt`): (chance a wins - 50%) in tenths of a point. */
  edge: Int16Array;
  /** "Give or take", in tenths of a point (80% of the time the truth is inside), at most 25.5. */
  half: Uint8Array;
  /** In how many patches the two met, and how often, over all ranks. */
  met: Uint8Array;
  games: Uint32Array;
  /** Per lane and champion: its own strength at the said rank (a logit), and its games there. */
  strength: Float32Array;
  laneGames: Uint32Array;
  /** Champion number -> its newest change in the last `NAMED_BACK` patches. */
  changes: Record<number, Change>;
};

export const pairsIn = (champions: number) => (champions * (champions - 1)) / 2;

/** Where the pair (a < b, places in `champions`) stands among one lane's pairs. */
export const pairAt = (champions: number, a: number, b: number) => (a * (2 * champions - a - 1)) / 2 + (b - a - 1);

/** What the notes and files say about each champion of one patch: +1 stronger, -1 weaker, 0 changed either way. */
export function waysOf(changes: Changed[]): Map<number, number> {
  const seen = new Map<number, { up: number; down: number; said: number }>();
  for (const c of changes) {
    let q = seen.get(c.id);
    if (!q) seen.set(c.id, (q = { up: 0, down: 0, said: 0 }));
    if (c.way === 'stronger') q.up += 1;
    else if (c.way === 'weaker') q.down += 1;
    if (c.said === 'notes') q.said += 1;
  }
  const ways = new Map<number, number>();
  for (const [id, q] of seen) if (q.up + q.down > 0 || q.said > 0) ways.set(id, Math.sign(q.up - q.down));
  return ways;
}

/**
 * The patches oldest first. `champions` is every champion number that met anyone in any of them. `load` is called for one
 * patch at a time, so that only one patch's rows are held at once.
 */
export function reckon(champions: number[], patches: { patch: string; changes: Changed[]; load: () => Meetings | null }[], weights: Weights = WEIGHTS): Total {
  const ids = [...champions].sort((x, y) => x - y);
  const C = ids.length;
  const ix = new Map(ids.map((id, i) => [id, i]));
  const L = LANE_NAMES.length;
  const brain = new Plain(C, L, RANK_NAMES.length, weights);
  const M = pairsIn(C);
  const games = new Uint32Array(L * M);
  const met = new Uint8Array(L * M);
  const laneGames = new Uint32Array(L * C);

  patches.forEach((p, t) => {
    const ways = new Map<number, number>();
    for (const [id, way] of waysOf(p.changes)) {
      const i = ix.get(id);
      if (i !== undefined) ways.set(i, way);
    }
    if (t > 0) brain.turn(ways);
    const raw = p.load();
    if (!raw) return;
    const len = raw.len;
    const a = new Int32Array(len);
    const b = new Int32Array(len);
    for (let k = 0; k < len; k++) {
      const x = ix.get(raw.a[k]);
      const y = ix.get(raw.b[k]);
      if (x === undefined || y === undefined || x >= y) throw new Error(`meetings name champions out of order or unknown: ${raw.a[k]} and ${raw.b[k]}`);
      a[k] = x;
      b[k] = y;
    }
    brain.learn({ len, place: raw.place, grade: raw.grade, a, b, n: raw.n, w: raw.w });
    const now = new Uint8Array(L * M);
    for (let k = 0; k < len; k++) {
      if (!raw.n[k]) continue;
      const lane = raw.place[k];
      const q = lane * M + pairAt(C, a[k], b[k]);
      games[q] += raw.n[k];
      now[q] = 1;
      laneGames[lane * C + a[k]] += raw.n[k];
      laneGames[lane * C + b[k]] += raw.n[k];
    }
    for (let q = 0; q < now.length; q++) if (now[q] && met[q] < 255) met[q] += 1;
  });

  const edge = new Int16Array(L * M);
  const half = new Uint8Array(L * M);
  for (let r = 0; r < L; r++) {
    for (let a = 0; a < C; a++) {
      for (let b = a + 1; b < C; b++) {
        const q = brain.say(r, SAID_RANK, a, b);
        const at = r * M + pairAt(C, a, b);
        edge[at] = Math.round((q.p - 0.5) * 1000);
        // 1.2816 standard widths hold 80%; a logit near even is 25 points.
        half[at] = Math.min(255, Math.round(1.2816 * 25 * Math.sqrt(q.v) * 10));
      }
    }
  }
  const strength = new Float32Array(L * C);
  for (let r = 0; r < L; r++) for (let a = 0; a < C; a++) strength[r * C + a] = brain.S[r * C + a] + brain.R[(r * C + a) * RANK_NAMES.length + SAID_RANK];

  const changes: Record<number, Change> = {};
  for (const p of patches.slice(-NAMED_BACK)) {
    for (const [id, way] of waysOf(p.changes)) {
      if (way !== 0) changes[id] = { patch: p.patch, way: way > 0 ? 'stronger' : 'weaker' };
    }
  }
  return { champions: ids, edge, half, met, games, strength, laneGames, changes };
}

/** The arrays end to end, in this order, for `total.bin.gz` (before it is packed). */
export function toBytes(total: Total): Uint8Array {
  const parts = [total.edge, total.half, total.met, total.games, total.strength, total.laneGames].map((x) => new Uint8Array(x.buffer, x.byteOffset, x.byteLength));
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** The arrays back, or null when the bytes don't hold what `champions` says they should. */
export function fromBytes(bytes: Uint8Array, champions: number[], changes: Record<number, Change>): Total | null {
  const C = champions.length;
  const M = LANE_NAMES.length * pairsIn(C);
  const S = LANE_NAMES.length * C;
  if (bytes.length !== M * 2 + M + M + M * 4 + S * 4 + S * 4) return null;
  let at = 0;
  // A copy each time, so that every view starts on its own boundary. Not `bytes.slice`: on Node's Buffer that is a view,
  // and `.buffer` is then the whole of the memory behind it.
  const take = (size: number) => new Uint8Array(bytes.subarray(at, (at += size))).buffer;
  const edge = new Int16Array(take(M * 2));
  const half = new Uint8Array(take(M));
  const met = new Uint8Array(take(M));
  const games = new Uint32Array(take(M * 4));
  const strength = new Float32Array(take(S * 4));
  const laneGames = new Uint32Array(take(S * 4));
  return { champions, edge, half, met, games, strength, laneGames, changes };
}
