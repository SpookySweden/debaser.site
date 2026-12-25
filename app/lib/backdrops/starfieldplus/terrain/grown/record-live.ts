/**
 * THE RECORD, ALIVE: the page's side. A `Source` for the drawer (`round/round.ts`): it is asked for squares and has them made by the helpers that grow the land (`record-helper.ts`). It reckons nothing itself, so what it costs a picture is a list of
 * names sent and a square put in its place: hundredths of a millisecond. A square comes whole, its record with its land. What isn't there yet is null, and the drawer draws the parent: plainer, never other.
 * Only what stands behind the key loads this file. The line that starts a thread is in `record-boot.ts`, which Node never loads.
 */
import { Kept } from '../round/kept';
import type { Source } from '../round/round';
import { nameOf, type Square } from '../round/squares';
import type { SharesHead } from './record-file';
import type { FromRecord, Ingredients, Mate, ToRecord } from './record-helper';

/** What the page needs of a thread (a `Worker` is one; a check puts its own there). */
export type RecordThread = { postMessage(m: ToRecord, give?: Transferable[]): void; onmessage: ((e: { data: FromRecord }) => void) | null; onerror: ((e: ErrorEvent) => void) | null; terminate(): void };
/** Squares kept, so many bytes of them in all, where it isn't given a store to share (`round/kept.ts`). */
const BYTES = 60e6;
/** Nothing has been wanted of the helpers for so long (ms): they end, and begin again when something is. Each holds over 100 MB of the land it has grown. */
const SLEEPS = 30_000;
/** The coarsest level made here where the two over it are a file of the site's own. (Of any other world they are told from above, by the helpers too.) */
const FROM = 2;
/** ...and the finest: under it whoever draws makes them finer (`round/finer.ts`). */
const TO = 8;

export class RecordLand implements Source {
  private threads: (RecordThread | null)[] = [];
  /**
   * Come, but not handed out yet. A LEVEL COMES IN WHOLE (`claude/fly-the-land` found it): a fine square beside one many times coarser stands over it or under it by hundreds of metres, a pit with straight walls. So it waits until nothing as
   * coarse as itself or coarser is still wanted; till then what it lies in is drawn.
   */
  private readonly held = new Map<string, Square>();
  /** What was asked for last, and whether anything has come or gone since. */
  private last: string[] = [];
  private news = true;
  private want: string[] = [];
  private said = '';
  /** How many squares have come from each helper (one that is gone sends no more). */
  private readonly got = [0, 0];
  /** When something was last wanted or came; whether the helpers have ended for want of work. */
  private busy = 0;
  private asleep = false;
  /** Why both helpers are gone (null: they aren't): what is there stays, nothing more comes. */
  failed: string | null = null;
  /** Squares that have come and the helpers' milliseconds for them; those wanted now; when each helper's coarse world stood (its milliseconds). */
  readonly told = { came: 0, ms: 0, want: 0, ready: [] as number[], /** Pieces of land each helper has begun to grow, and the milliseconds of those it ended. */ grown: [[0, 0], [0, 0]] as [number, number][] };
  /**
   * `coarse`: who has levels 0 and 1, and whatever else is there beforehand (a square it has is never made). `line`: a new line between two threads, its two ends (a MessageChannel's).
   */
  private readonly from: number;
  constructor(private readonly world: Ingredients, private readonly shares: { head: SharesHead; body: ArrayBuffer } | null, private readonly coarse: Source, private readonly start: () => RecordThread, private readonly many: 1 | 2 = 2, private readonly line: () => [Mate, Mate] = () => { const c = new MessageChannel(); return [c.port1 as unknown as Mate, c.port2 as unknown as Mate]; }, /** Where what comes is kept: one store with the coarse one's own, so that together they hold no more. */ private readonly squares = new Kept(BYTES)) {
    this.from = shares === null ? 0 : FROM; this.begin();
  }
  private begin(): void {
    const { world, shares } = this, ends = this.many === 2 ? this.line() : [null]; this.asleep = false; this.threads = []; this.got.fill(0); this.said = ''; this.busy = performance.now();
    ends.forEach((mate, hand) => {
      const t = this.start(); this.threads.push(t);
      t.onmessage = (e) => this.hear(e.data, hand); t.onerror = (e) => { e.preventDefault?.(); this.lose(hand, 'a helper of the land ended'); };
      t.postMessage({ type: 'record-init', world, shares, mate, hand }, mate === null ? [] : [mate as unknown as Transferable]);
    });
  }
  /** Asked now and then: helpers without work end. (What has come stays.) */
  tidy(after = SLEEPS): void {
    if (this.want.length > 0) { this.busy = performance.now(); return; }
    if (this.asleep || this.failed !== null || this.threads.length === 0 || performance.now() - this.busy < after) return;
    for (const t of this.threads) if (t !== null) { t.onmessage = null; t.onerror = null; t.terminate(); }
    this.threads = []; this.asleep = true; this.news = true;
  }
  get sleeps(): boolean { return this.asleep; }
  /** One is gone: the other goes on alone. */
  private lose(hand: number, why: string): void {
    const t = this.threads[hand]; if (t === null || t === undefined) return; t.onmessage = null; t.onerror = null; t.terminate(); this.threads[hand] = null; this.got[hand] = Infinity; this.news = true; this.said = '';
    const left = this.threads.filter((o) => o !== null); if (left.length === 0) this.failed = why; for (const o of left) o.postMessage({ type: 'record-alone' });
  }
  private hear(m: FromRecord, hand: number): void {
    if (m.type === 'record-failed') { this.lose(hand, m.why); return; }
    if (m.type === 'record-ready') { this.told.ready.push(m.ms); return; }
    this.news = true; this.got[hand] = m.no; this.told.came += 1; this.told.ms += m.ms; this.told.grown[hand] = m.grown; this.held.set(m.name, m.square);
  }
  get(l: number, f: number, i: number, j: number): Square | null {
    const first = this.coarse.get(l, f, i, j); if (first !== null || l < this.from) return first;
    return this.squares.get(nameOf(l, f, i, j));
  }
  /** Whether a square made here can be handed out. */
  has(name: string): boolean { return this.squares.has(name); }
  /** The drawer says in every picture what it lacks, the first the most. (A square finer than level 8 is made from the one of level 8 it lies in.) */
  ask(names: readonly string[]): void {
    // (Most pictures ask for just what the last one did, and nothing has come since.)
    if (!this.news && names.length === this.last.length && names.every((n, k) => n === this.last[k])) return;
    this.news = false; this.last = [...names];
    const over: string[] = [], want = new Set<string>(); let least = Infinity;
    for (const n of names) {
      let l = Number.parseInt(n, 10), name = n; if (l < this.from) { over.push(n); continue; }
      if (l > TO) { const [, f, i, j] = n.split('/').map(Number), k = 4 ** (l - TO); name = nameOf(TO, f, Math.floor(i / k), Math.floor(j / k)); l = TO; if (this.coarse.get(TO, f, Math.floor(i / k), Math.floor(j / k)) !== null) continue; }
      if (this.squares.has(name) || this.held.has(name) || want.has(name)) continue;
      want.add(name); least = Math.min(least, l);
    }
    for (const [n, S] of this.held) if (S.l < least) { this.held.delete(n); this.squares.set(n, S); }
    if (over.length > 0) this.coarse.ask(over);
    this.want = [...want]; this.told.want = want.size; if (want.size > 0 && this.asleep) this.begin(); const say = this.want.join(); if (say === this.said) return;
    this.said = say; for (const t of this.threads) t?.postMessage({ type: 'record-want', names: this.want, got: this.got });
  }
  end(): void { this.threads.forEach((t) => { if (t !== null) { t.onmessage = null; t.onerror = null; t.terminate(); } }); this.threads = this.threads.map(() => null); this.asleep = false; this.want = []; this.squares.clear(); this.held.clear(); }
}
