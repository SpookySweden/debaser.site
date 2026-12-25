/**
 * LAND WITHOUT WATER: the page's side (`Source` of `round.ts`, as `grown/record-live.ts` is one for land that was grown), its helper's, and what a dead world's look has of its own. The squares themselves: `dead-square.ts`.
 *
 * Nothing here is loaded before somebody has sent for the land (`fly-the-land.ts`), and nothing of it is asked while the switch is off.
 */
import type { World } from '../planet';
import { smallSheet, type Face } from './afar';
import { fastLieOf } from './dead-fast';
import { standNear, type Stand } from './dead-place';
import { FINEST, METRES, bareOf, lieOf, squareOf } from './dead-square';
import { LAND } from './finer';
import { DEAD, deadInks, inLight } from './paper-dead';
import { deadPaper, deadTable } from './paper-dead-card';
import { LIGHTS, PAPER, SOFT } from './paper';
import type { Look, Source } from './round';
import { nameOf, type Square, type Three } from './squares';

/** Between which heights (metres, lifted) any such land lies: what is thought of a piece whose own bounds aren't known yet. */
export const DEEP_AND_HIGH: [number, number] = [METRES, 5 * METRES];

/* ---- The helper. */
/** `faces`: the six squares of level 0, their heights and inks: out of them comes the whole world's small sheet (A WORLD FROM AFAR). */
export type ToDead = { world: World } | { make: string } | { faces: { h: Float32Array; paper: Uint8Array }[] } | { fall: { at: Three; sun: Three; wide: number } };
export type FromDead = { name: string; ms: number; square: Square } | { small: Uint16Array } | { stand: Stand | null };
export type DeadThread = { postMessage(m: ToDead): void; onmessage: ((e: { data: FromDead }) => void) | null; onerror: ((e: ErrorEvent) => void) | null; terminate(): void };
const FACES_ = [0, 1, 2, 3, 4, 5].map((f) => nameOf(0, f, 0, 0));
/** Where each of the six stands among the shares `smallSheet` reads (paper.ts OF_SHARE), and how many those are; and which one an ink of the map's is. */
const SHARE: readonly number[] = [3, 10, 4, 2, 11, 0, 9], SHARES = 15, OF_INK = deadPaper([0, 1, 2, 3, 4, 5, 6]), shareOf = (ink: number): number => SHARE[OF_INK.indexOf(ink)];

/** The helper's own side, without its thread. */
export class DeadHand {
  private world: World | null = null;
  constructor(private readonly say: (m: FromDead, give: ArrayBuffer[]) => void) {}
  hear(m: ToDead): void {
    if ('world' in m) { this.world = m.world; return; }
    if ('faces' in m) { const small = smallSheet(m.faces.map(({ h, paper }): Face => { const shares = new Uint8Array(paper.length * SHARES); for (let k = 0; k < paper.length; k += 1) shares[k * SHARES + shareOf(paper[k])] = 255; return { shares, h }; })); this.say({ small }, [small.buffer as ArrayBuffer]); return; }
    const w = this.world; if (w === null) return;
    if ('fall' in m) { this.say({ stand: standNear(w, m.fall.at, m.fall.sun, m.fall.wide) }, []); return; }
    // (Level 0 the plain way: it is as quick there, and what `dead-fast.ts` has to ask of a world before its first square comes after the ball.)
    const from = performance.now(), [l, f, i, j] = m.make.split('/').map(Number), S = squareOf(l, f, i, j, l === 0 ? lieOf(w, l, f, i, j) : fastLieOf(w, l, f, i, j), bareOf(w));
    this.say({ name: m.make, ms: performance.now() - from, square: S }, [S.h, S.kind, S.wet, S.cover, S.lines, S.paper].flatMap((v) => (v === undefined ? [] : [v.buffer as ArrayBuffer])));
  }
}

/* ---- The page. */
/** Squares kept, so many bytes of them in all (0.15 MB each); the longest unasked go first. As `RecordLand` has it. */
const BYTES = 60e6, EACH = 0.15e6;
const TO = FINEST;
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
  /** The small sheet has been asked for. */
  private sheet = false;
  failed: string | null = null;
  readonly told = { came: 0, ms: 0, want: 0 };
  /** `many`: two threads, a third where there are eight cores and more. */
  constructor(world: World, start: () => DeadThread, many = (globalThis.navigator?.hardwareConcurrency ?? 4) >= 8 ? 3 : 2) {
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
    this.news = true; if ('small' in m) { const S = this.squares.get(FACES_[5]) ?? this.held.get(FACES_[5]); if (S !== undefined) S.small = m.small; return; }
    if ('stand' in m) { this.stand = m.stand; return; }
    this.busy[k].delete(m.name); this.told.came += 1; this.told.ms += m.ms; this.held.set(m.name, m.square);
    // (The six coarsest are there: the small sheet, from what they are.)
    if (m.square.l === 0 && !this.sheet) { const all = FACES_.map((n) => this.squares.get(n) ?? this.held.get(n)); if (all.every((S) => S !== undefined)) { this.sheet = true; this.threads[k]?.postMessage({ faces: all.map((S) => ({ h: (S as Square).h, paper: (S as Square).paper as Uint8Array })) }); } }
    this.send();
  }
  /** Where one who falls comes down (`dead-place.ts`): undefined, nobody has said yet; null, nowhere better than here. Asked for once. */
  stand: Stand | null | undefined = undefined;
  private asked = false;
  fallsTo(at: Three, sun: Three, wide: number): Stand | null | undefined {
    if (!this.asked) { this.asked = true; this.threads.find((t) => t !== null)?.postMessage({ fall: { at, sun, wide } }); }
    return this.stand;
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
/** A world's own colour (red, green, blue of 255); for one of metal its own seven inks as well, three numbers each, in the order of `DEAD`: they stay what they are today. */
export type Own = { colour: readonly [number, number, number]; inks: readonly number[] | null };
/** The map's table for inks that are told one by one: as `deadTable` makes it out of a world's one colour. */
function tableOf(inks: ArrayLike<number>): number[] {
  const P = PAPER.length, out = new Array<number>(P * 18).fill(0);
  OF_INK.forEach((ink, kind) => {
    const half = ink & 15, place = half < 4 ? half : half < 14 ? half + 2 : half + 4, plain: [number, number, number] = [inks[kind * 3], inks[kind * 3 + 1], inks[kind * 3 + 2]];
    for (let light = 0; light < 3; light += 1) inLight(plain, light).forEach((v, n) => { out[(light * P + place) * 3 + n] = Math.min(255, v) / 255; out[((3 + light) * P + place) * 3 + n] = Math.min(255, (v + (plain[n] - v) * SOFT.back) * SOFT.times) / 255; });
  });
  return out;
}
/** Which of the land's kinds have each of the six inks: the one the squares say (`dead-square.ts` AS), and the one the map's own number stands for, or on the way down each would be turned toward green land's ink (paper.ts `toLine`). */
const PLACES: readonly (readonly [number, readonly number[]])[] = [
  [DEAD.DUST, [LAND.SOIL]], [DEAD.HIGH, [LAND.GRAVEL, LAND.CRUST]], [DEAD.FLOOD, [LAND.SCREE, LAND.STRAW]],
  [DEAD.RAY, [LAND.SAND]], [DEAD.FROST, [LAND.ICE, LAND.SNOW]], [DEAD.ROCK, [LAND.ROCK]], [DEAD.GORGE, [LAND.HEATH, LAND.NEEDLE]],
];
/** No channel of the world's colour is less than this share of its greatest: the map lets nothing in the light be darker than a certain blue (paper.ts LIGHTS), and a colour with no blue at all was another one on the map than close by. Its hue is kept. */
const PALEST = 0.3;
/** SHADE where there is no air: what the hand's deep blue gives, for each channel, against the same ground at noon. As light as the map's shade is (paper-dead.ts `inLight`), so that a shade stays the same one from 400 km down to one's feet. */
const SHADE = [0.3, 0.34, 0.62] as const;
/** The sun at noon as the inks have it (34 degrees: one-ink.ts NOON_UP): its sine, and what the card makes of that. */
const NOON = 0.5592, NOON_SUN = 0.6822;
/** A look with a dead world's own inks in it: the map's table, and the same six for the ground close by. `own`: the world's own colour (red, green, blue of 255). `high`: the sine of how high the sun stands where one looks. */
const made = new WeakMap<Look, { high: number; look: Look }>(), tables = new Map<Own, { ink: Float32Array; paper: number[] }>();
export function deadLook(look: Look, own: Own, high: number): Look {
  let T = tables.get(own);
  if (T === undefined) {
    const { colour } = own, top = Math.max(...colour, 1), low = Math.min(...colour), by = low < PALEST * top ? (PALEST * top - low) / (top - low) : 0, [r, g, b] = colour.map((v) => v + (top - v) * by), six = own.inks ?? deadInks(r, g, b), ink = look.ink.slice();
    for (const [kind, at] of PLACES) for (const k of at) for (let c = 0; c < 3; c += 1) ink[k * 3 + c] = Math.max(six[kind * 3 + c], LIGHTS.floor[c] * 1.08) / 255; // (A flood no darker in any channel than the map lets it be, or the two would part where they meet.)
    T = { ink, paper: own.inks === null ? deadTable(r, g, b) : tableOf(own.inks) }; if (tables.size > 12) tables.clear(); tables.set(own, T);
  }
  // (The same look for as long as the light's own is the same: whoever draws keeps a table by it. The ways in it are each picture's.)
  const had = made.get(look); if (had !== undefined && Math.abs(had.high - high) < 0.002 && had.look.paper === T.paper) { had.look.sun = look.sun; had.look.night = look.night; return had.look; }
  // THE LIGHT: noon on level ground is 1 in each channel, so what the shade has more of blue the sun has less of. Shade is lit by nothing but the ground that lies in the sun, so it sinks as the sun does (the night has its own light:
  // light-now.ts); and THE EYE OPENS: level ground in a low sun is half as light as at noon, not a fifth, and whatever faces the sun stands out against it.
  const rise = Math.min(1, Math.max(0, high) / NOON), flat = Math.min(NOON_SUN, 1.22 * Math.max(0, high)) / NOON_SUN, fill = 0.2 + 0.8 * rise, open = Math.min(2, (0.5 + 0.5 * rise) / (0.64 * flat + 0.36 * fill));
  const skyInk = look.skyInk.slice() as Look['skyInk'], sunInk = look.sunInk.slice() as Look['sunInk']; for (let c = 0; c < 3; c += 1) { sunInk[c] *= ((1 - SHADE[c]) / (1 - Math.min(0.9, skyInk[c]))) * open; skyInk[c] = SHADE[c] * fill * open; }
  const out: Look = { ...look, ink: T.ink, skyInk, sunInk, paper: T.paper }; made.set(look, { high, look: out }); return out;
}
