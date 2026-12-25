/**
 * THE RECORD, ALIVE: the page's side. A `Source` for the drawer (`round/round.ts`): it is asked for squares and has them made by the helpers that grow the land (`record-helper.ts`). It reckons nothing itself, so what it costs a picture is a list of
 * names sent and a square put in its place: hundredths of a millisecond. A square comes whole, its record with its land. What isn't there yet is null, and the drawer draws the parent: plainer, never other.
 * Only what stands behind the key loads this file. The line that starts a thread is in `record-boot.ts`, which Node never loads.
 */
import type { Source } from '../round/round';
import { nameOf, type Square } from '../round/squares';
import type { SharesHead } from './record-file';
import type { FromRecord, Ingredients, Mate, ToRecord } from './record-helper';

/** What the page needs of a thread (a `Worker` is one; a check puts its own there). */
export type RecordThread = { postMessage(m: ToRecord, give?: Transferable[]): void; onmessage: ((e: { data: FromRecord }) => void) | null; onerror: ((e: ErrorEvent) => void) | null; terminate(): void };
/** Squares kept, so many bytes of them in all (0.15 MB each, on level 8 0.85); the longest unasked go first. */
const BYTES = 60e6;
const SMALL = 0.15e6;
const LARGE = 0.85e6;
/** Squares are asked for and none has come for so long (ms, of pictures drawn): one helper is started afresh. Twice as long each time until one comes, and longer while a helper still makes its coarse world. */
const STILL = 5000, WORLD_TAKES = 6;
/** The coarsest level made here where the two over it are a file of the site's own. (Of any other world they are told from above, by the helpers too.) */
const FROM = 2;
/** ...and the finest: under it whoever draws makes them finer (`round/finer.ts`). */
const TO = 8;

export class RecordLand implements Source {
  private threads: (RecordThread | null)[] = [];
  private readonly squares = new Map<string, Square>();
  /**
   * Come, but not handed out yet. A LEVEL COMES IN WHOLE (`claude/fly-the-land` found it): a fine square beside one many times coarser stands over it or under it by hundreds of metres, a pit with straight walls. So it waits until nothing as
   * coarse as itself or coarser is still wanted; till then what it lies in is drawn.
   */
  private readonly held = new Map<string, Square>();
  private bytes = 0;
  /** What was asked for last, and whether anything has come or gone since. */
  private last: string[] = [];
  private news = true;
  private want: string[] = [];
  private said = '';
  /** How many squares have come from each helper (one that is gone sends no more). */
  private readonly got = [0, 0];
  /** Time as pictures pass, at the most a tenth of a second each (a page in the background isn't at a standstill); when each helper was last heard, whether its coarse world stands, since when something is lacking, and how patient one is by now. */
  private lived = 0;
  private ticked = performance.now();
  private readonly heard = [0, 0];
  private readonly stands = [false, false];
  private since = 0;
  private patience = STILL;
  /** What the last asking named, as squares made here: none of these goes for want of room before it has been used. */
  private asked = new Set<string>();
  /** Why both helpers are gone (null: they aren't): what is there stays, nothing more comes. */
  failed: string | null = null;
  /** Squares that have come and the helpers' milliseconds for them; those wanted now; when each helper's coarse world stood (its milliseconds). */
  readonly told = { came: 0, ms: 0, want: 0, ready: [] as number[], /** How often one was started afresh, for nothing came. */ afresh: 0, /** Pieces of land each helper has begun to grow, and the milliseconds of those it ended. */ grown: [[0, 0], [0, 0]] as [number, number][] };
  /**
   * `coarse`: who has levels 0 and 1, and whatever else is there beforehand (a square it has is never made). `line`: a new line between two threads, its two ends (a MessageChannel's).
   */
  private readonly from: number;
  constructor(private readonly world: Ingredients, private readonly shares: { head: SharesHead; body: ArrayBuffer } | null, private readonly coarse: Source, private readonly start: () => RecordThread, private readonly many: 1 | 2 = 2, private readonly line: () => [Mate, Mate] = () => { const c = new MessageChannel(); return [c.port1 as unknown as Mate, c.port2 as unknown as Mate]; }) {
    this.from = shares === null ? 0 : FROM;
    const ends = many === 2 ? line() : [null];
    ends.forEach((mate, hand) => this.one(hand, mate));
  }
  private one(hand: number, mate: Mate | null): void {
    const { world, shares } = this, t = this.start(); this.threads[hand] = t;
    t.onmessage = (e) => this.hear(e.data, hand); t.onerror = (e) => { e.preventDefault?.(); this.lose(hand, 'a helper of the land ended'); };
    t.postMessage({ type: 'record-init', world, shares, mate, hand }, mate === null ? [] : [mate as unknown as Transferable]);
  }
  /**
   * THE LAND MUST NEVER JUST STAND STILL. What was asked for isn't there, and nothing has come for a while: first the list is told anew, and if helpers have work in hand, the one not heard of for the longest is started afresh. True: one was. Asked in every picture.
   */
  tidy(): boolean {
    const now = performance.now(); this.lived += Math.min(100, now - this.ticked); this.ticked = now; if (this.failed !== null || this.threads.length === 0) return false;
    let lacks = false; for (const n of this.asked) if (!this.squares.has(n)) { lacks = true; break; } if (!lacks) { this.since = this.lived; this.patience = STILL; return false; }
    if (this.lived - Math.max(this.since, ...this.heard) < this.patience * (this.stands.some((v, k) => !v && this.threads[k]) ? WORLD_TAKES : 1)) return false;
    this.since = this.lived; this.patience *= 2; this.news = true; this.said = ''; if (this.want.length === 0) return false;
    const hand = this.many === 1 || this.heard[0] <= this.heard[1] ? 0 : 1, old = this.threads[hand], other = this.many === 2 ? this.threads[1 - hand] : null; if (old) { old.onmessage = null; old.onerror = null; old.terminate(); }
    const [mine, its] = other ? this.line() : [null, null]; this.got[hand] = 0; this.heard[hand] = this.lived; this.stands[hand] = false; this.told.afresh += 1; if (other && its !== null) other.postMessage({ type: 'record-mate', mate: its }, [its as unknown as Transferable]); this.one(hand, mine); return true;
  }
  /** One is gone: the other goes on alone. */
  private lose(hand: number, why: string): void {
    const t = this.threads[hand]; if (t === null || t === undefined) return; t.onmessage = null; t.onerror = null; t.terminate(); this.threads[hand] = null; this.got[hand] = Infinity; this.news = true; this.said = '';
    const left = this.threads.filter((o) => o !== null); if (left.length === 0) this.failed = why; for (const o of left) o.postMessage({ type: 'record-alone' });
  }
  private hear(m: FromRecord, hand: number): void {
    this.heard[hand] = this.lived;
    if (m.type === 'record-failed') { this.lose(hand, m.why); return; }
    if (m.type === 'record-ready') { this.told.ready.push(m.ms); this.stands[hand] = true; return; }
    this.news = true; this.patience = STILL; this.got[hand] = m.no; this.told.came += 1; this.told.ms += m.ms; this.told.grown[hand] = m.grown; this.held.set(m.name, m.square);
  }
  /** (What the picture asked for last stays, however full it is. A level comes in whole, and one that weighs more than the store holds pushed its own first squares out: asked for again they were no news, and the land stood still for good.) */
  private keep(name: string, S: Square): void {
    const size = (s: Square): number => (s.layers === undefined ? SMALL : LARGE);
    if (!this.squares.delete(name)) this.bytes += size(S);
    this.squares.set(name, S);
    for (const [n, s] of this.squares) { if (this.bytes <= BYTES) break; if (this.asked.has(n)) continue; this.squares.delete(n); this.bytes -= size(s); }
  }
  get(l: number, f: number, i: number, j: number): Square | null {
    const first = this.coarse.get(l, f, i, j); if (first !== null || l < this.from) return first;
    const name = nameOf(l, f, i, j), S = this.squares.get(name); if (S === undefined) return null;
    this.squares.delete(name); this.squares.set(name, S); return S;
  }
  /** Whether a square made here can be handed out. */
  has(name: string): boolean { return this.squares.has(name); }
  /** The drawer says in every picture what it lacks, the first the most. (A square finer than level 8 is made from the one of level 8 it lies in.) */
  ask(names: readonly string[]): void {
    // (Most pictures ask for just what the last one did, and nothing has come since.)
    if (!this.news && names.length === this.last.length && names.every((n, k) => n === this.last[k])) return;
    this.news = false; this.last = [...names];
    const over: string[] = [], want = new Set<string>(), asked = new Set<string>(); let least = Infinity;
    for (const n of names) {
      let l = Number.parseInt(n, 10), name = n; if (l < this.from) { over.push(n); continue; }
      if (l > TO) { const [, f, i, j] = n.split('/').map(Number), k = 4 ** (l - TO); name = nameOf(TO, f, Math.floor(i / k), Math.floor(j / k)); l = TO; if (this.coarse.get(TO, f, Math.floor(i / k), Math.floor(j / k)) !== null) continue; }
      asked.add(name); if (this.squares.has(name) || this.held.has(name) || want.has(name)) continue;
      want.add(name); least = Math.min(least, l);
    }
    this.asked = asked; for (const [n, S] of this.held) if (S.l < least) { this.held.delete(n); this.keep(n, S); }
    if (over.length > 0) this.coarse.ask(over);
    this.want = [...want]; this.told.want = want.size; const say = this.want.join(); if (say === this.said) return;
    this.said = say; for (const t of this.threads) t?.postMessage({ type: 'record-want', names: this.want, got: this.got });
  }
  end(): void { this.threads.forEach((t) => { if (t !== null) { t.onmessage = null; t.onerror = null; t.terminate(); } }); this.threads = this.threads.map(() => null); this.asked.clear(); this.squares.clear(); this.held.clear(); this.bytes = 0; }
}
