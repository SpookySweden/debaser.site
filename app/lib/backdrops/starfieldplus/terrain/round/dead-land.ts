/**
 * LAND WITHOUT WATER: the page's side (`Source` of `round.ts`, as `grown/record-live.ts` is one for land that was grown), its helper's, and what a dead world's look has of its own. The squares themselves: `dead-square.ts`.
 *
 * Nothing here is loaded before somebody has sent for the land (`fly-the-land.ts`), and nothing of it is asked while the switch is off.
 */
import type { World } from '../planet';
import { smallSheet, type Face } from './afar';
import { fastLieOf } from './dead-fast';
import { standNear, type Stand } from './dead-place';
import { FINEST, METRES, bareOf, isDryGround, liftOf, lieOf, squareOf } from './dead-square';
import { dryLieOf, layWater } from './dry-square';
import { LAND } from './finer';
import { LIGHT_WORDS, nightFrom, tellNight } from './light-words';
import { DEAD, deadInks, inLight } from './paper-dead';
import { deadPaper, deadTable } from './paper-dead-card';
import { LIGHTS, NUMBER, PAPER, SOFT } from './paper';
import { airForCard, airOf } from '../one-air';
import type { Look, Source } from './round';
import { SIDE, dot, nameOf, type Square, type Three } from './squares';

/** Between which heights (metres, lifted) any such land lies: what is thought of a piece whose own bounds aren't known yet. */
export const DEEP_AND_HIGH: [number, number] = [METRES, 5 * METRES];
/** ...and of a dry world with a sea, which isn't lifted. */
export const LAKES_AND_HIGH: [number, number] = [-2 * METRES, 3 * METRES];

/* ---- The helper. */
/** `faces`: the six squares of level 0, their heights and inks: out of them comes the whole world's small sheet (A WORLD FROM AFAR). */
export type ToDead = { world: World } | { make: string } | { faces: { h: Float32Array; paper: Uint8Array }[] } | { fall: { at: Three; sun: Three; later: Three; wide: number } };
export type FromDead = { name: string; ms: number; square: Square } | { small: Uint16Array } | { stand: Stand | null };
export type DeadThread = { postMessage(m: ToDead): void; onmessage: ((e: { data: FromDead }) => void) | null; onerror: ((e: ErrorEvent) => void) | null; terminate(): void };
const FACES_ = [0, 1, 2, 3, 4, 5].map((f) => nameOf(0, f, 0, 0));
/** Where each of the six stands among the shares `smallSheet` reads (paper.ts OF_SHARE), and how many those are; and which one an ink of the map's is. */
const SHARE: readonly number[] = [3, 10, 4, 2, 11, 0, 9], SHARES = 15, OF_INK = deadPaper([0, 1, 2, 3, 4, 5, 6]), GREENS = deadPaper([DEAD.LIFE])[0];
/** (Water, of whatever depth, and what is green: a dry world's.) */
const shareOf = (ink: number): number => ((ink & 15) > 12 ? 14 : ink === GREENS ? 5 : SHARE[OF_INK.indexOf(ink)]);

/** The helper's own side, without its thread. */
export class DeadHand {
  private world: World | null = null;
  constructor(private readonly say: (m: FromDead, give: ArrayBuffer[]) => void) {}
  hear(m: ToDead): void {
    if ('world' in m) { this.world = m.world; return; }
    if ('faces' in m) { const small = smallSheet(m.faces.map(({ h, paper }): Face => { const shares = new Uint8Array(paper.length * SHARES); for (let k = 0; k < paper.length; k += 1) shares[k * SHARES + shareOf(paper[k])] = 255; return { shares, h }; })); this.say({ small }, [small.buffer as ArrayBuffer]); return; }
    const w = this.world; if (w === null) return;
    if ('fall' in m) { this.say({ stand: standNear(w, m.fall.at, m.fall.sun, m.fall.wide, m.fall.later) }, []); return; }
    // (One with air and not a drop has a dead one's past, and `dead-fast.ts` knows it: only its look is other.)
    // (Level 0 the plain way: it is as quick there, and what `dead-fast.ts` has to ask of a world before its first square comes after the ball.)
    const from = performance.now(), [l, f, i, j] = m.make.split('/').map(Number), dry = isDryGround(w) && w.past?.dead !== true, lie = dry ? dryLieOf(w, l, f, i, j) : l === 0 ? lieOf(w, l, f, i, j) : fastLieOf(w, l, f, i, j), S = squareOf(l, f, i, j, lie, bareOf(w, l, f, i, j), liftOf(w)); if (dry && w.hasSea) layWater(S, lie.h, lie.kinds);
    S.wet = S.cover = new Uint8Array(0); // (`NONE`, on the page's side)
    this.say({ name: m.make, ms: performance.now() - from, square: S }, [S.h, S.kind, S.wet, S.lines, S.paper].flatMap((v) => (v === undefined ? [] : [v.buffer as ArrayBuffer])));
  }
}

/* ---- The page. */
/** Squares kept, so many bytes of them in all (0.11 MB each): somewhat more than the 224 a view wants; the longest unasked go first, and are made again in 20 ms. */
const BYTES = 30e6, EACH = 0.11e6;
/** What no such square has (water, wood) is the same nought for all of them: it isn't sent, and lies here once. */
const NONE = new Uint8Array(SIDE * SIDE);
const TO = FINEST;
/** Where one falls, the sun as it will stand when one gets there and when one has looked round, how far about to look, and which round of asking it is. */
export type Falls = { at: Three; sun: Three; later: Three; wide: number; round: number };
/** Names a helper has before it: one it makes and one that waits, so that it never stands idle for a message, and what is no longer wanted is made at the most once. */
const AHEAD = 2;
/** Squares are asked for and none has come for so long (ms, of pictures drawn): one helper is started afresh. Twice as long each time until one comes. */
const STILL = 5000;

/** A SQUARE NOBODY WANTS ANY MORE GIVES ITS BYTES BACK AT ONCE, not when the browser next clears up. (Not the noughts all of them share, nor the whole world's small sheet, which stays while one is in the galaxy.) */
function letGo(S: Square): void {
  for (const v of [S.h, S.kind, S.paper, S.lines]) { const b = v?.buffer as (ArrayBuffer & { transfer?: (n: number) => ArrayBuffer }) | undefined; if (b !== undefined && b !== NONE.buffer && b.byteLength > 0) b.transfer?.(0); }
}

export class DeadLand implements Source {
  private threads: (DeadThread | null)[] = [];
  private busy: Set<string>[] = [];
  private readonly squares = new Map<string, Square>();
  /** Come, but not handed out yet: A LEVEL COMES IN WHOLE (record-live.ts says why). */
  private readonly held = new Map<string, Square>();
  private want: string[] = [];
  private last: string[] = [];
  private news = true;
  private readonly most: number;
  /** What it holds (bytes). */
  get holds(): number { return (this.squares.size + this.held.size) * EACH; }
  /** The small sheet has been asked for. */
  private sheet = false;
  failed: string | null = null;
  readonly told = { came: 0, ms: 0, want: 0, /** How often a helper was started afresh, for nothing came. */ afresh: 0, /** Asked where to come down, and not answered yet. */ falls: 0 };
  /** What the last asking named, as squares made here: none of these goes for want of room before it has been used (record-live.ts `needs`). */
  private asked_ = new Set<string>();
  needs(name: string): boolean { return this.asked_.has(name); }
  /** Time as pictures pass, at the most a tenth of a second each; when each helper was last heard; since when nothing is lacking; how patient one is by now. */
  private lived = 0;
  private ticked = performance.now();
  private readonly heard: number[] = [];
  private since = 0;
  private patience = STILL;
  /** `many`: two threads, a third where there are eight cores and more. */
  constructor(private readonly world: World, private readonly start: () => DeadThread, many = (globalThis.navigator?.hardwareConcurrency ?? 4) >= 8 ? 3 : 2, room = BYTES) {
    this.most = Math.min(BYTES, room);
    for (let k = 0; k < many; k += 1) {
      this.busy.push(new Set()); this.heard.push(0); this.begin(k);
    }
  }
  /** The small sheet asked of a helper, if the six are there. */
  private sheetBy(k: number): void { const all = FACES_.map((n) => this.squares.get(n) ?? this.held.get(n)); if (all.every((S) => S !== undefined)) { this.sheet = true; this.threads[k]?.postMessage({ faces: all.map((S) => ({ h: (S as Square).h, paper: (S as Square).paper as Uint8Array })) }); } }
  private begin(k: number): void {
    const t = this.start(); this.threads[k] = t; this.busy[k].clear(); this.heard[k] = this.lived;
    t.onmessage = (e) => this.hear(e.data, k); t.onerror = (e) => { e.preventDefault?.(); this.lose(k); };
    t.postMessage({ world: this.world });
  }
  /**
   * THE LAND MUST NEVER JUST STAND STILL (as `record-live.ts` `stir` has it for land that is grown). Asked in every picture: something is wanted and nothing has come for a while, so the helper not heard of for the longest is started afresh. True: one was.
   */
  tidy(): boolean {
    const now = performance.now(); this.lived += Math.min(100, now - this.ticked); this.ticked = now; if (this.failed !== null) return false;
    let lacks = false; for (const n of this.asked_) if (!this.squares.has(n)) { lacks = true; break; } if (!lacks) { this.since = this.lived; this.patience = STILL; return false; }
    if (this.lived - Math.max(this.since, ...this.heard) < this.patience) return false;
    this.since = this.lived; this.patience *= 2; this.news = true;
    let old = -1; this.threads.forEach((t, k) => { if (t !== null && (old < 0 || this.heard[k] < this.heard[old])) old = k; }); const t = old < 0 ? null : this.threads[old]; if (t === null) return false;
    t.onmessage = null; t.onerror = null; t.terminate(); this.told.afresh += 1; this.told.falls = 0; this.begin(old); if (this.sheet && (this.squares.get(FACES_[5]) ?? this.held.get(FACES_[5]))?.small === undefined) this.sheetBy(old); this.send(); return true;
  }
  /** One is gone: what it had goes to the other. */
  private lose(k: number): void {
    const t = this.threads[k]; if (t === null) return; t.onmessage = null; t.onerror = null; t.terminate(); this.threads[k] = null; this.busy[k].clear(); this.news = true;
    if (this.threads.every((o) => o === null)) this.failed = 'the helpers of the land ended'; else this.send();
  }
  private hear(m: FromDead, k: number): void {
    this.heard[k] = this.lived; this.patience = STILL; this.news = true; if ('small' in m) { const S = this.squares.get(FACES_[5]) ?? this.held.get(FACES_[5]); if (S !== undefined) S.small = m.small; return; }
    if ('stand' in m) { this.told.falls = Math.max(0, this.told.falls - 1); const had = this.stand ?? null; if (had === null || (m.stand !== null && (m.stand.lit === true || had.lit !== true))) this.stand = m.stand; return; } // (No place in the light is given up for one in the dark.)
    this.busy[k].delete(m.name); this.told.came += 1; this.told.ms += m.ms; m.square.wet = m.square.cover = NONE; this.held.set(m.name, m.square);
    // (The six coarsest are there: the small sheet, from what they are.)
    if (m.square.l === 0 && !this.sheet) this.sheetBy(k);
    this.send();
  }
  /** Where one who falls comes down (`dead-place.ts`): undefined, nobody has said yet; null, nowhere better than here. Asked for once from high up, and once more as one nears (`round_` 0, 1). */
  stand: Stand | null | undefined = undefined;
  private asked = -1;
  /** Once for each round, the first and whatever later one comes. Rounds after the second look about the place chosen already, if the day is still there. */
  fallsTo(asks: Falls | 'anew' | null): Stand | null {
    if (asks === 'anew') { this.asked = -1; this.stand = undefined; return null; }
    if (asks !== null && asks.round > this.asked) { const had = this.stand; this.asked = asks.round; this.told.falls += 1; const { at, sun, later, wide } = asks; this.threads.find((t) => t !== null)?.postMessage({ fall: { at: asks.round > 1 && had && dot(had.at, sun) > 0.05 ? had.at : at, sun, later, wide } }); }
    return this.stand ?? null;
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
  private keep(name: string, S: Square): void { this.squares.set(name, S); for (const n of this.squares.keys()) { if (this.squares.size * EACH <= this.most) break; if (n !== name && !this.asked_.has(n)) this.squares.delete(n); } }
  get(l: number, f: number, i: number, j: number): Square | null { const name = nameOf(l, f, i, j), S = this.squares.get(name); if (S === undefined) return null; this.squares.delete(name); this.squares.set(name, S); return S; }
  has(name: string): boolean { return this.squares.has(name); }
  ask(names: readonly string[]): void {
    if (!this.news && names.length === this.last.length && names.every((n, k) => n === this.last[k])) return;
    this.news = false; this.last = [...names];
    const want = new Set<string>(), asked = new Set<string>(); let least = Infinity;
    for (const n of names) {
      let l = Number.parseInt(n, 10), name = n;
      if (l > TO) { const [, f, i, j] = n.split('/').map(Number), k = 4 ** (l - TO); name = nameOf(TO, f, Math.floor(i / k), Math.floor(j / k)); l = TO; }
      asked.add(name); if (this.squares.has(name) || this.held.has(name) || want.has(name)) continue;
      want.add(name); least = Math.min(least, l);
    }
    this.asked_ = asked; for (const [n, S] of this.held) if (S.l < least) { this.held.delete(n); this.keep(n, S); }
    this.want = [...want]; this.told.want = want.size; this.send();
  }
  end(): void { for (const t of this.threads) if (t !== null) { t.onmessage = null; t.onerror = null; t.terminate(); } this.threads = this.threads.map(() => null); this.busy.forEach((b) => b.clear()); for (const m of [this.squares, this.held]) { for (const S of m.values()) letGo(S); m.clear(); } this.want = []; this.asked_.clear(); }
}

/* ---- Its look. */
/** A world's own colour (red, green, blue of 255); for one of metal its own seven inks as well, three numbers each, in the order of `DEAD`: they stay what they are today. */
export type Own = { colour: readonly [number, number, number]; inks: readonly number[] | null; /** (A dry world.) How its low sky's colour stands to a mild world's, one for each channel: what is far pales into the sky the site draws there. */ sky?: Three };
/** The map's table for inks that are told one by one: as `deadTable` makes it out of a world's one colour. */
function tableOf(inks: ArrayLike<number>, thick = 0): number[] {
  const P = PAPER.length, out = new Array<number>(P * 18).fill(0);
  OF_INK.forEach((ink, kind) => {
    const half = ink & 15, place = half < 4 ? half : half < 14 ? half + 2 : half + 4, plain: [number, number, number] = [inks[kind * 3], inks[kind * 3 + 1], inks[kind * 3 + 2]];
    for (let light = 0; light < 3; light += 1) inLight(plain, light, thick).forEach((v, n) => { out[(light * P + place) * 3 + n] = Math.min(255, v) / 255; out[((3 + light) * P + place) * 3 + n] = Math.min(255, (v + (plain[n] - v) * SOFT.back) * SOFT.times) / 255; });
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
/** SHADE where there is no air: what of its own ink the ground keeps there in each channel, so that a world's dust in the shade comes to the map's own shade, the hand's deep blue (paper-dead.ts `inLight`): the same one from 400 km down to one's
 * feet, on a yellow world as on a grey one. (No channel wholly: a little of each is left for the sun.) */
const MOST_SHADE = 0.9, shadeOf = (six: ArrayLike<number>): number[] => { const dust: [number, number, number] = [six[0], six[1], six[2]]; return inLight(dust, 0).map((v, c) => Math.min(MOST_SHADE, v / Math.max(1, dust[c]))); };
/** The sun at noon as the inks have it (34 degrees: one-ink.ts NOON_UP): its sine. */
const NOON = 0.5592;
/** What the sun gives where no air takes any of it, one for each channel, against noon on level ground (light-now.ts had this for a world without air, at every height over five degrees). */
const SUN = 1.465;
/**
 * THE NIGHT'S LIGHT, and an evening that opens the eye, are claude/land-for-all's (`light-now.ts`, `light-words.ts`: word for word as they stand there). The land's own programs don't have them yet, and a living world's stay as they are to the letter: so they are put
 * into the words of a world without water alone, as those are handed to the card. On the day that lane is on main its own lines do this and `nightly` goes. Whatever isn't found stops the land and leaves today's ground (Temp/check-land-without-water.cjs SUN).
 */
const NIGHT_WORDS: readonly (readonly [string, string])[][] = [
  // The land's own look.
  [
    ['uThere, uRound; out vec4 oC;', `uThere, uRound; uniform vec3 uSun, uFrom; ${LIGHT_WORDS} out vec4 oC;`],
    ['day = smoothstep(-0.03, 0.06, vSun.z);', 'day = smoothstep(-0.03, 0.06, vSun.z) * smoothstep(0.0, 0.035, vSun.z); /* (The sun\'s own light goes evenly over its last two degrees, and every shade with it.) */ vec3 ink_ = a.rgb;'],
    ['min(1.25, max(0.0, facing_) * 1.22) * a.a', 'sunFalls(facing_, vSun.z) * a.a'],
    ['oC = vec4(mix(c, mix(uRound, uThere, across * across) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, vSun.z)), vVeil), 1);', 'vec3 far_ = mix(uRound, uThere, across * across) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, vSun.z)); if (uNight.w > 0.0) otherLight(c, far_, ink_, dot(sky, vec3(1)) / max(1e-4, dot(uSkyInk, vec3(1))), g, up, wetNow, vDown, normalize(uFrom * 1000.0 + vR), vSun, uThere * 0.85); oC = vec4(mix(c, far_, vVeil), 1);'],
  ],
  // The map's.
  [
    ['uniform vec3 uSun, uFrom; out vec4 oC;', `uniform vec3 uSun, uFrom; ${LIGHT_WORDS} out vec4 oC;`],
    ['min(mix(0.6822, 1.25, turn), max(0.0, vSun.z) * 1.22) * smoothstep(-0.03', 'mix(min(mix(0.6822, 1.25, turn), max(0.0, vSun.z) * 1.22), sunFalls(vSun.z, vSun.z), uNight.w > 0.0 ? turn : 0.0) * smoothstep(-0.03'],
    ['oC = vec4(mix(c, mix(uRound, uThere, across * across) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, vSun.z)), air), 1);', 'vec3 far_ = mix(uRound, uThere, across * across) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, vSun.z)); if (uNight.w > 0.0) otherLight(c, far_, a_, 1.0, vec2(0), 1.0, 0.0, vDown, normalize(uFrom * 1000.0 + vR), vSun, vec3(0)); oC = vec4(mix(c, far_, air), 1);'],
  ],
];
export function nightly(text: string): string {
  // (Whoever lays the sun's light on the ground: the map's words know its lines of height, the land's don't.)
  if (!text.includes('uSkyInk, uThere, uRound;')) return text; let out = text;
  for (const [from, to] of NIGHT_WORDS[text.includes('uLined') ? 1 : 0]) { const at = out.split(from); if (at.length !== 2) throw new Error(`the night's words find no place: ${from.slice(0, 60)}`); out = at.join(to); }
  return out;
}
/** ...and its numbers. (The look is the picture's own: `Round.look`.) */
const tellFor = (look: Look): Look => { look.tell = (gl, at, up) => tellNight(gl, at, look, null, nightFrom(up)); return look; };
/** NO EVENING ON THE CARD EITHER: under twenty degrees of sun the living land's eye opens to what faces it (light-words.ts `sunFalls`), which makes level ground at 8 degrees three times as light and every swell of the dust twice as steep. Without air ground
 *  is lit by how it is turned and by nothing else: the law it has at noon, at every hour. AND NO MORE THAN NOON'S: where the sun stands over 34 degrees level ground stays as light as there, as on the map (paper.ts): it went on to grow lighter and
 * yellower, and at 100 km a cream land lay before a violet one. */
export const airless = (text: string): string => text.replace(/(float sunFalls\(float f, float z\) \{)[^}]*\}/, `$1 return min(1.25, max(0.0, f) * 1.22) * min(1.0, ${NOON} / max(z, 0.01)); }`);
const wordsOf = (text: string): string => airless(nightly(text));
/** A look with a dead world's own inks in it: the map's table, and the same six for the ground close by. `own`: the world's own colour (red, green, blue of 255). `high`: the sine of how high the sun stands where one looks. */
const made = new WeakMap<Look, { high: number; look: Look }>(), tables = new Map<Own, { ink: Float32Array; paper: number[]; shade: number[] }>();
export function deadLook(look: Look, own: Own, high: number): Look {
  let T = tables.get(own);
  if (T === undefined) {
    const { colour } = own, top = Math.max(...colour, 1), low = Math.min(...colour), by = low < PALEST * top ? (PALEST * top - low) / (top - low) : 0, [r, g, b] = colour.map((v) => v + (top - v) * by), six = own.inks ?? deadInks(r, g, b), ink = look.ink.slice();
    for (const [kind, at] of PLACES) for (const k of at) for (let c = 0; c < 3; c += 1) ink[k * 3 + c] = Math.max(six[kind * 3 + c], LIGHTS.floor[c] * 1.08) / 255; // (A flood no darker in any channel than the map lets it be, or the two would part where they meet.)
    T = { ink, paper: own.inks === null ? deadTable(r, g, b) : tableOf(own.inks), shade: shadeOf(six) }; if (tables.size > 12) tables.clear(); tables.set(own, T);
  }
  // (The same look for as long as the light's own is the same: whoever draws keeps a table by it. The ways in it are each picture's.)
  const had = made.get(look); if (had !== undefined && Math.abs(had.high - high) < 0.002 && had.look.paper === T.paper) { had.look.sun = look.sun; had.look.night = look.night; return had.look; }
  // THE LIGHT: noon on level ground is 1 in each channel, so what the shade has more of blue the sun has less of. The sun is as strong at evening as at noon, for there is no air: what faces it is as light as ever, level ground at 8 degrees
  // some two fifths as light, and shade, lit by nothing but the ground that lies in the sun, sinks to half as that does. (The night has its own light: light-now.ts.)
  const rise = Math.min(1, Math.max(0, high) / NOON), fill = 0.5 + 0.5 * rise;
  // (Its sun is told here and not taken from `look`: that one has the evening's gold, which is air's.)
  const t = Math.min(1, Math.max(0, (high + 0.01) / 0.1)), sun = SUN * t * t * (3 - 2 * t), skyInk = T.shade.map((v) => v * fill) as unknown as Look['skyInk'], sunInk = T.shade.map((v) => sun * (1 - v)) as unknown as Look['sunInk'];
  const out: Look = { ...look, dead: true, words: wordsOf, ink: T.ink, skyInk, sunInk, paper: T.paper }; tellFor(out); made.set(look, { high, look: out }); return out;
}

/**
 * A DRY WORLD'S LOOK is the line's own, with its evening, its sky and the air that pales what is far, and only the ground's inks are the world's (paper-dead.ts, softer in shade and sun the thicker its air). Water, its shallows and what is green keep the
 * line's. `look.dead` stands for what such a world hasn't: rivers, cuts, lines of height, and their sheets on the card.
 */
const DUSTY_GREEN = 0.36;
const dryMade = new WeakMap<Look, Look>(), dryTables = new WeakMap<Own, { from: readonly number[]; ink: Float32Array; paper: number[] }>();
export function dryLook(look: Look, own: Own, thick: number): Look {
  const was = dryMade.get(look); if (was !== undefined && was.paper === dryTables.get(own)?.paper) { was.sun = look.sun; was.night = look.night; return was; }
  let T = dryTables.get(own);
  if (T === undefined || T.from !== look.paper) {
    const [r, g, b] = own.colour, six = own.inks ?? deadInks(r, g, b), ink = look.ink.slice(), its = own.inks === null ? deadTable(r, g, b, thick) : tableOf(own.inks, thick), paper = look.paper.slice(), P = PAPER.length;
    for (const [kind, at] of PLACES) for (const k of at) for (let c = 0; c < 3; c += 1) ink[k * 3 + c] = Math.max(six[kind * 3 + c], LIGHTS.floor[c] * 1.08) / 255;
    for (const one of OF_INK) { const half = one & 15, place = half < 4 ? half : half < 14 ? half + 2 : half + 4; for (let n = 0; n < 6; n += 1) for (let c = 0; c < 3; c += 1) paper[(n * P + place) * 3 + c] = its[(n * P + place) * 3 + c]; }
    // (What is green there has a third of the dust in it: a lush one stood on the world's own colour like a sticker.)
    const dust = OF_INK[DEAD.DUST] & 15, bare = dust < 4 ? dust : dust + 2; for (let c = 0; c < 3; c += 1) { ink[LAND.GRASS * 3 + c] += (ink[LAND.SOIL * 3 + c] - ink[LAND.GRASS * 3 + c]) * DUSTY_GREEN; ink[LAND.MOSS * 3 + c] = ink[LAND.GRASS * 3 + c]; for (let n = 0; n < 6; n += 1) { const o = n * P * 3 + c, g_ = o + NUMBER.GRASS * 3; paper[g_] += (paper[o + bare * 3] - paper[g_]) * DUSTY_GREEN; } }
    T = { from: look.paper, ink, paper }; dryTables.set(own, T);
  }
  const sky = own.sky ?? [1, 1, 1], tinted = (v: Three): Three => v.map((x, c) => Math.min(1, x * sky[c])) as unknown as Three;
  const out: Look = { ...look, dead: true, words: nightly, ink: T.ink, paper: T.paper, there: tinted(look.there), round: tinted(look.round), air: airForCard(airOf({ thick, wet: 0.25, dust: 0.6 })) }; tellFor(out); dryMade.set(look, out); return out;
}
