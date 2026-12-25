/**
 * THE RECORD, ALIVE: the page's side. A `Source` for the drawer (`round/round.ts`): it is asked for squares and has them made by the helpers that grow the land (`record-helper.ts`). It reckons nothing itself, so what it costs a picture is a list of
 * names sent and a square put in its place: hundredths of a millisecond. A square comes whole, its record with its land. What isn't there yet is null, and the drawer draws the parent: plainer, never other.
 * Only what stands behind the key loads this file. The line that starts a thread is in `record-boot.ts`, which Node never loads.
 */
import type { Source } from '../round/round';
import { nameOf, type Square } from '../round/squares';
import { DEEPEST } from './ball';
import type { SharesHead } from './record-file';
import type { FromRecord, Ingredients, Mate, ToRecord } from './record-helper';

/** What the page needs of a thread (a `Worker` is one; a check puts its own there). */
export type RecordThread = { postMessage(m: ToRecord, give?: Transferable[]): void; onmessage: ((e: { data: FromRecord }) => void) | null; onerror: ((e: ErrorEvent) => void) | null; terminate(): void };
/** Squares kept, 0.15 MB each; the longest unasked go first. */
const SQUARES = 220;
/** The coarsest level made here: the two over it are the prepared world's file, or told from above. */
const FROM = 2;

export class RecordLand implements Source {
  private threads: (RecordThread | null)[] = [];
  private readonly squares = new Map<string, Square>();
  private want: string[] = [];
  private said = '';
  /** How many squares have come from each helper (one that is gone sends no more). */
  private readonly got = [0, 0];
  /** Why both helpers are gone (null: they aren't): what is there stays, nothing more comes. */
  failed: string | null = null;
  /** Squares that have come and the helpers' milliseconds for them; those wanted now; when each helper's coarse world stood (its milliseconds). */
  readonly told = { came: 0, ms: 0, want: 0, ready: [] as number[], /** Pieces of land each helper has begun to grow, and the milliseconds of those it ended. */ grown: [[0, 0], [0, 0]] as [number, number][] };
  /**
   * `coarse`: who has levels 0 and 1, and whatever else is there beforehand (a square it has is never made). `line`: a new line between two threads, its two ends (a MessageChannel's).
   */
  constructor(world: Ingredients, shares: { head: SharesHead; body: ArrayBuffer }, private readonly coarse: Source, start: () => RecordThread, many: 1 | 2 = 2, line: () => [Mate, Mate] = () => { const c = new MessageChannel(); return [c.port1 as unknown as Mate, c.port2 as unknown as Mate]; }) {
    const ends = many === 2 ? line() : [null];
    ends.forEach((mate, hand) => {
      const t = start(); this.threads.push(t);
      t.onmessage = (e) => this.hear(e.data, hand); t.onerror = (e) => { e.preventDefault?.(); this.lose(hand, 'a helper of the land ended'); };
      t.postMessage({ type: 'record-init', world, shares, mate, hand }, mate === null ? [] : [mate as unknown as Transferable]);
    });
  }
  /** One is gone: the other goes on alone. */
  private lose(hand: number, why: string): void {
    const t = this.threads[hand]; if (t === null || t === undefined) return; t.onmessage = null; t.onerror = null; t.terminate(); this.threads[hand] = null; this.got[hand] = Infinity;
    const left = this.threads.filter((o) => o !== null); if (left.length === 0) this.failed = why; for (const o of left) o.postMessage({ type: 'record-alone' });
  }
  private hear(m: FromRecord, hand: number): void {
    if (m.type === 'record-failed') { this.lose(hand, m.why); return; }
    if (m.type === 'record-ready') { this.told.ready.push(m.ms); return; }
    this.got[hand] = m.no; this.told.came += 1; this.told.ms += m.ms; this.told.grown[hand] = m.grown; this.squares.delete(m.name); this.squares.set(m.name, m.square);
    if (this.squares.size > SQUARES) this.squares.delete(this.squares.keys().next().value as string);
  }
  get(l: number, f: number, i: number, j: number): Square | null {
    const first = this.coarse.get(l, f, i, j); if (first !== null || l < FROM) return first;
    const name = nameOf(l, f, i, j), S = this.squares.get(name); if (S === undefined) return null;
    this.squares.delete(name); this.squares.set(name, S); return S;
  }
  /** The drawer says in every picture what it lacks, the first the most. */
  ask(names: readonly string[]): void {
    const over: string[] = []; this.want = [];
    for (const n of names) { const l = Number(n.split('/')[0]); if (l < FROM || l > DEEPEST) over.push(n); else if (!this.squares.has(n)) this.want.push(n); }
    if (over.length > 0) this.coarse.ask(over);
    this.told.want = this.want.length; const say = this.want.join(); if (say === this.said) return;
    this.said = say; for (const t of this.threads) t?.postMessage({ type: 'record-want', names: this.want, got: this.got });
  }
  end(): void { this.threads.forEach((t) => { if (t !== null) { t.onmessage = null; t.onerror = null; t.terminate(); } }); this.threads = this.threads.map(() => null); this.squares.clear(); }
}
