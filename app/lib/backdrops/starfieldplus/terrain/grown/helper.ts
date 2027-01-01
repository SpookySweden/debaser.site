/**
 * THE HELPERS' NEW JOB: a helper thread that bakes tiles grows land too, one piece at a time, in short slices. Between two slices it takes whatever messages
 * have come in, so the tiles of a picture are never kept waiting for longer than a slice, and a piece no longer wanted is let go half way: of it there is then
 * nothing (`pieces.ts` keeps a piece only by its last step).
 */
import { makeSafeHelper, type ToBake } from '../bake-thread';
import type { World } from '../planet';
import { landUnder } from '../tiles';
import { banksAt } from './banks';
import type { Deep } from './deep';
import { DOOR, deepFiles } from './deep-switch';
import { FINEST, whereIs } from './ball';
import { type Fan } from './deltas';
import { fanSteps } from './deltas-make';
import { groundAt } from './ground';
import { GROWN, iceKind, lakeFrozen } from './ice';
import type { ToRecord } from './record-helper';
import { isGrown, makeLand, pieceSteps, worldSteps, type Land, type Piece, type WorldLand } from './pieces';

export type ToLand =
  /** Grow the whole world's coarse land (`name` -1), a piece, or a delta (its mouth's number from `FIRST_FAN` down). */
  | { type: 'land-grow'; id: number; name: number }
  | { type: 'land-drop'; id: number }
  /** What another helper grew, or this one let go of; and what is to be let go. */
  | { type: 'land-have'; world: WorldLand | null; pieces: Piece[]; /** WORLD LADDER's. */ deep?: Deep[]; fans?: Fan[] }
  | { type: 'land-forget'; names: number[] };
export type FromLand =
  | { type: 'land-world'; id: number; world: WorldLand; ms: number }
  | { type: 'land-piece'; id: number; piece: Piece | Deep; ms: number }
  /** (Null: no delta stands there after all.) */
  | { type: 'land-fan'; id: number; k: number; fan: Fan | null; ms: number }
  /** An error inside: this world keeps today's land. (The tiles go on.) */
  | { type: 'land-failed'; id: number };

/** A job of this name is mouth 0, the one under it mouth 1. */
export const FIRST_FAN = -2;
/** A slice of growing, at the most (milliseconds; a step already begun is ended: up to about a dozen on a laptop). */
export const SLICE_MS = 5;
/** Where tiles are waiting in a row, so many are baked between two slices. */
export const TILES_A_SLICE = 3;

type Post = (msg: unknown, transfer: Transferable[]) => void;

/** A copy to be given away whole, its arrays handed over and not copied again: the page is not kept by a piece that comes in. */
function copyOf<T extends object>(of: T): { made: T; buffers: ArrayBuffer[] } {
  const buffers: ArrayBuffer[] = [];
  const made = Object.fromEntries(
    Object.entries(of).map(([k, v]) => {
      if (!ArrayBuffer.isView(v)) return [k, v];
      const copy = (v as Float32Array).slice();
      buffers.push(copy.buffer as ArrayBuffer);
      return [k, copy];
    }),
  ) as T;
  return { made, buffers };
}

/** The helper's message handler, tiles and land. `later` runs a thing after the messages that are waiting; `now` its clock. */
export function makeLandHelper(post: Post, later: (run: () => void) => void, now: () => number = () => performance.now()): (msg: ToBake | ToLand | ToRecord) => void {
  const bake = makeSafeHelper();
  let world: World | null = null;
  let land: Land | null = null;
  let jobs: { id: number; name: number }[] = [];
  let doing: { id: number; name: number; steps: Generator<undefined, WorldLand | Piece | Deep | Fan | null>; ms: number } | null = null;
  let going = false;
  let tiles = 0;
  // THE RECORD, ALIVE (docs/lanes/record-alive): what is said to it goes to a hand of its own; its files come with the first word, so without the new ground's key nothing of it is fetched or held.
  let record: ((msg: ToRecord) => void) | null = null;
  const early: ToRecord[] = [];
  const toRecord = (msg: ToRecord): void => {
    if (record !== null) { record(msg); return; }
    if (early.push(msg) > 1) return;
    import('./record-helper').then((its) => {
      const line = new MessageChannel(), waits: (() => void)[] = [];
      line.port1.onmessage = () => waits.shift()?.();
      record = its.makeRecordHand(post, (run) => { waits.push(run); line.port2.postMessage(null); }, now);
      for (const m of early.splice(0)) record(m);
    }, () => post({ type: 'record-failed', why: 'its files did not come' }, []));
  };

  const slice = (between = false): void => {
    tiles = 0;
    if (!between) going = false;
    if (doing === null) {
      const job = jobs.shift();
      if (job === undefined || land === null) return;
      const deep = job.name > 0 && whereIs(job.name).l > FINEST;
      if (deep && DOOR.steps === null) {
        // (Its files first: the job waits, and the tiles go on. If they don't come it fails as an error inside does.)
        const { id } = job;
        const files = deepFiles() ?? Promise.reject(new Error('off'));
        files.then(() => {
          if (land !== null) jobs.unshift(job);
          go();
        }, () => post({ type: 'land-failed', id } satisfies FromLand, []));
        return;
      }
      doing = { ...job, steps: job.name <= FIRST_FAN ? fanSteps(land, FIRST_FAN - job.name) : job.name < 0 ? worldSteps(land.w) : deep && DOOR.steps !== null ? DOOR.steps(land, job.name) : pieceSteps(land, job.name), ms: 0 };
    }
    const from = now();
    const { id, name } = doing;
    try {
      let step = doing.steps.next();
      while (step.done !== true && now() - from < SLICE_MS) step = doing.steps.next();
      doing.ms += now() - from;
      if (step.done === true) {
        const { ms } = doing;
        doing = null;
        if (name <= FIRST_FAN) {
          const fan = step.value as Fan | null;
          if (fan !== null) land?.w.deltas?.fans.push(fan);
          const away = fan === null ? null : copyOf(fan);
          post({ type: 'land-fan', id, k: FIRST_FAN - name, fan: away?.made ?? null, ms } satisfies FromLand, away?.buffers ?? []);
        } else if (name < 0) {
          const grown = step.value as WorldLand;
          (land as Land).world = grown;
          landUnder.turn += 1;
          const away = copyOf(grown);
          post({ type: 'land-world', id, world: away.made, ms } satisfies FromLand, away.buffers);
        } else {
          landUnder.turn += 1;
          const away = copyOf(step.value as Piece | Deep);
          post({ type: 'land-piece', id, piece: away.made, ms } satisfies FromLand, away.buffers);
        }
      }
    } catch {
      doing = null;
      post({ type: 'land-failed', id } satisfies FromLand, []);
    }
    go();
  };
  const go = (): void => {
    if (going || (doing === null && jobs.length === 0)) return;
    going = true;
    later(() => slice());
  };

  return (msg) => {
    if (msg.type === 'record-init' || msg.type === 'record-want' || msg.type === 'record-alone' || msg.type === 'record-mate') toRecord(msg);
    else if (msg.type === 'land-grow') {
      jobs.push({ id: msg.id, name: msg.name });
      go();
    } else if (msg.type === 'land-drop') {
      jobs = jobs.filter((j) => j.id !== msg.id);
      if (doing !== null && doing.id === msg.id) doing = null;
    } else if (msg.type === 'land-have') {
      if (land === null) return;
      if (msg.world !== null) land.world = msg.world;
      landUnder.turn += 1;
      for (const p of msg.pieces) land.kept.set(p.name, p);
      if (msg.deep !== undefined) for (const p of msg.deep) (land.deep ??= new Map()).set(p.name, p);
      const { deltas } = land.w;
      if (deltas !== undefined) for (const f of msg.fans ?? []) if (!deltas.fans.some((o) => o.k === f.k)) deltas.fans.push(f);
    } else if (msg.type === 'land-forget') for (const n of msg.names) {
      land?.kept.delete(n);
      land?.deep?.delete(n);
    }
    else {
      if (msg.type === 'init' && msg.world !== world) {
        // (Another world: what was being grown was for the one before.)
        world = msg.world;
        const mine = makeLand(world);
        land = mine;
        // (The tiles this helper bakes read the land it holds.)
        landUnder.read = isGrown(world) ? (_, x, y, z, wide) => groundAt(mine, x, y, z, wide) : null;
        landUnder.ice = GROWN.ice ? { kind: iceKind, frozen: lakeFrozen } : null;
        landUnder.water = landUnder.read === null ? null : (_, x, y, z, h, fp) => banksAt(mine, x, y, z, h, fp);
        jobs = [];
        doing = null;
      }
      const out = bake(msg);
      if (out !== null) post(out.reply, out.transfer);
      // (Many tiles come in at once: land has a slice after every few of them, or a long fall would leave it nothing.)
      if (msg.type === 'job') tiles += 1;
      if (tiles >= TILES_A_SLICE && going) slice(true);
    }
  };
}
