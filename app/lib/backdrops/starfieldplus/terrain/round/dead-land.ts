/**
 * LAND WITHOUT WATER: the page's side (`Source` of `round.ts`, as `grown/record-live.ts` is one for land that was grown), its helper's, and what a dead world's look has of its own. The squares themselves: `dead-square.ts`.
 *
 * Nothing here is loaded before somebody has sent for the land (`fly-the-land.ts`), and nothing of it is asked while the switch is off.
 */
import type { World } from '../planet';
import { smallSheet, type Face } from './afar';
import { lieOf, squareOf } from './dead-square';
import { LAND } from './finer';
import { DEAD, deadInks } from './paper-dead';
import { deadTable } from './paper-dead-card';
import type { Look, Source } from './round';
import { SIDE, nameOf, type Square } from './squares';

/** THE SWITCH. Off: no world without water is taken; its ground is today's. */
export const LAND_WITHOUT_WATER = { on: false as boolean };
/** A world on which nothing flows, whatever it is called: no sea, and less than a tenth of a full air. */
export const isDead = (w: Pick<World, 'kind' | 'hasSea' | 'thick'>): boolean => !w.hasSea && w.thick < 0.1 && w.kind !== 'gas' && w.kind !== 'anomaly';

/* ---- The helper. */
export type ToDead = { world: World } | { make: string };
export type FromDead = { name: string; ms: number; square: Square };
export type DeadThread = { postMessage(m: ToDead): void; onmessage: ((e: { data: FromDead }) => void) | null; onerror: ((e: ErrorEvent) => void) | null; terminate(): void };
const LAST = nameOf(0, 5, 0, 0);
/** Where each of the six stands among the shares `smallSheet` reads (paper.ts OF_SHARE), and how many those are. */
const SHARE: readonly number[] = [3, 10, 4, 2, 11, 0], SHARES = 15;

/** The helper's own side, without its thread. */
export class DeadHand {
  private world: World | null = null;
  constructor(private readonly say: (m: FromDead, give: ArrayBuffer[]) => void) {}
  hear(m: ToDead): void {
    if ('world' in m) { this.world = m.world; return; }
    const w = this.world; if (w === null) return;
    const from = performance.now(), [l, f, i, j] = m.make.split('/').map(Number), S = squareOf(l, f, i, j, lieOf(w, l, f, i, j));
    // (A WORLD FROM AFAR: with the last square of level 0 goes the whole world's small sheet.)
    if (m.make === LAST) S.small = this.sheet(w);
    const give = [S.h, S.kind, S.wet, S.cover, S.lines, S.paper, S.small].flatMap((v) => (v === undefined ? [] : [v.buffer as ArrayBuffer]));
    this.say({ name: m.make, ms: performance.now() - from, square: S }, give);
  }
  private sheet(w: World): Uint16Array {
    const N = SIDE * SIDE;
    return smallSheet([0, 1, 2, 3, 4, 5].map((f): Face => { const lie = lieOf(w, 0, f, 0, 0), shares = new Uint8Array(N * SHARES); for (let k = 0; k < N; k += 1) shares[k * SHARES + SHARE[lie.kinds[k]]] = 255; return { shares, h: squareOf(0, f, 0, 0, lie).h }; }));
  }
}

/* ---- The page. */
/** Squares kept, so many bytes of them in all (0.15 MB each); the longest unasked go first. As `RecordLand` has it. */
const BYTES = 60e6, EACH = 0.15e6;
/** The finest level made here: under it whoever draws makes them finer (`finer.ts`). */
const TO = 8;
/** Names a helper has before it: one it makes and one that waits, so that it never stands idle for a message, and what is no longer wanted is made at the most once. */
const AHEAD = 2;

export class DeadLand implements Source {
  private threads: (DeadThread | null)[] = [];
  private busy: Set<string>[] = [];
  private readonly squares = new Map<string, Square>();
  /** Come, but not handed out yet: A LEVEL COMES IN WHOLE (record-live.ts says why). */
  private readonly held = new Map<string, Square>();
  private want: string[] = [];
  private last: string[] = [];
  private news = true;
  failed: string | null = null;
  readonly told = { came: 0, ms: 0, want: 0 };
  constructor(world: World, start: () => DeadThread, many = 2) {
    for (let k = 0; k < many; k += 1) {
      const t = start(); this.threads.push(t); this.busy.push(new Set());
      t.onmessage = (e) => this.hear(e.data, k); t.onerror = (e) => { e.preventDefault?.(); this.lose(k); };
      t.postMessage({ world });
    }
  }
  /** One is gone: what it had goes to the other. */
  private lose(k: number): void {
    const t = this.threads[k]; if (t === null) return; t.onmessage = null; t.onerror = null; t.terminate(); this.threads[k] = null; this.busy[k].clear(); this.news = true;
    if (this.threads.every((o) => o === null)) this.failed = 'the helpers of the land ended'; else this.send();
  }
  private hear(m: FromDead, k: number): void {
    this.busy[k].delete(m.name); this.news = true; this.told.came += 1; this.told.ms += m.ms; this.held.set(m.name, m.square); this.send();
  }
  /** The next names to whoever has fewest. */
  private send(): void {
    for (const name of this.want) {
      let to = -1; for (let k = 0; k < this.threads.length; k += 1) if (this.threads[k] !== null && this.busy[k].size < AHEAD && (to < 0 || this.busy[k].size < this.busy[to].size)) to = k;
      if (to < 0) return;
      if (this.held.has(name) || this.squares.has(name) || this.busy.some((b) => b.has(name))) continue;
      this.busy[to].add(name); this.threads[to]?.postMessage({ make: name });
    }
  }
  private keep(name: string, S: Square): void { this.squares.set(name, S); for (const n of this.squares.keys()) { if (this.squares.size * EACH <= BYTES) break; this.squares.delete(n); } }
  get(l: number, f: number, i: number, j: number): Square | null { const name = nameOf(l, f, i, j), S = this.squares.get(name); if (S === undefined) return null; this.squares.delete(name); this.squares.set(name, S); return S; }
  has(name: string): boolean { return this.squares.has(name); }
  ask(names: readonly string[]): void {
    if (!this.news && names.length === this.last.length && names.every((n, k) => n === this.last[k])) return;
    this.news = false; this.last = [...names];
    const want = new Set<string>(); let least = Infinity;
    for (const n of names) {
      let l = Number.parseInt(n, 10), name = n;
      if (l > TO) { const [, f, i, j] = n.split('/').map(Number), k = 4 ** (l - TO); name = nameOf(TO, f, Math.floor(i / k), Math.floor(j / k)); l = TO; }
      if (this.squares.has(name) || this.held.has(name) || want.has(name)) continue;
      want.add(name); least = Math.min(least, l);
    }
    for (const [n, S] of this.held) if (S.l < least) { this.held.delete(n); this.keep(n, S); }
    this.want = [...want]; this.told.want = want.size; this.send();
  }
  end(): void { for (const t of this.threads) if (t !== null) { t.onmessage = null; t.onerror = null; t.terminate(); } this.threads = this.threads.map(() => null); this.busy.forEach((b) => b.clear()); this.squares.clear(); this.held.clear(); this.want = []; }
}

/* ---- Its look. */
/** A look with a dead world's own inks in it: the map's table, and the same six for the ground close by. `own`: the world's own colour (red, green, blue of 255). */
export function deadLook(look: Look, own: readonly [number, number, number]): Look {
  const six = deadInks(...own), ink = look.ink.slice();
  ([[DEAD.DUST, LAND.SOIL], [DEAD.HIGH, LAND.GRAVEL], [DEAD.FLOOD, LAND.SCREE], [DEAD.RAY, LAND.SAND], [DEAD.FROST, LAND.ICE], [DEAD.ROCK, LAND.ROCK]] as const).forEach(([kind, at]) => { for (let c = 0; c < 3; c += 1) ink[at * 3 + c] = six[kind * 3 + c] / 255; });
  return { ...look, ink, paper: deadTable(...own) };
}
