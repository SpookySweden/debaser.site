import brain from '../data/brain.json';
import hardtimes from '../data/hardtimes.json';
import minds from '../data/minds.json';
import acts from '../data/acts.json';
import { curve } from '../core/sim/brainMath';
import { Memories, chemistry, type MindsData } from '../core/sim/Memories';
import { judged, type Act, type ActsData, type Values, type ValuesData } from '../core/sim/Values';
import { seeded } from '../where';
import { ACTS, GOODS, GROUND, LIKES, MEMORY, ONE, SWING, type ActName, type MemoryName } from './laws';
import { across, DARK, walk, type Realm, type Walk } from './realm';
import type { Bond, Burnt, Cause, CauseKind, Closed, Hold, Light, People, PeoplesHistory, War, Way, Within, Work, Year } from './facts';

/** The state a history is played in, and the small deeds that change it, each leaving its row. `history.ts` plays it, `choose.ts` chooses. */

export const HARD = hardtimes;
export const BRAIN = brain;
export const VALUES = minds.values as unknown as ValuesData;
export const BIAS = acts.bias as ActsData['bias'];
/** The characters' memory, with a people's kinds of memory and years for its clock. */
const MIND = {
  ...minds,
  kinds: Object.fromEntries([
    ...Object.entries(MEMORY).map(([kind, m]) => [kind, { label: kind, ...('lastsMs' in m ? { lastsMs: m.lastsMs } : {}), stack: 'stack' in m ? m.stack : 1 }]),
    ...Object.entries(ACTS).map(([kind, a]) => [`act:${kind}`, { label: a.label, lastsMs: a.lastsMs, stack: a.stack }]),
  ]),
} as unknown as MindsData;
type Mind = Parameters<Memories['opinion']>[0];

/** One people, alive or gone. */
export type Folk = {
  id: number;
  row: People;
  alive: boolean;
  home: number;
  values: Values;
  mind: Memories;
  know: number;
  /** 0 to 1, as a character's: under `hardtimes.json` below, hard times. */
  heart: number;
  numbers: number;
  room: number;
  food: number;
  /** What it has been used to eating (slowly following). */
  wont: number;
  /** 0 to 1: what is left for it to reach for (things to know, suns it has never lived by). */
  ahead: number;
  weary: number;
  /** 0 to 1: how far it holds together; and the danger at its borders, as it last looked. */
  one: number;
  danger: number;
  remembered: Year;
  suns: number[];
  been: Set<number>;
  /** Years from home to each of its suns over its own ground, kept until its ground changes. */
  reach: Walk | null;
  reachKnow: number;
  /** Who it touches, and by which ways; kept until anybody's ground changes. */
  touch: Map<number, number[]>;
  touchAt: number;
  next: Year;
  rolls: number;
  last: { kind: string; on: number };
  /** When it last did a thing to somebody (`TRIED` and their number). */
  tried: Map<number, Year>;
  /** Those alive whom it knows of. */
  known: number[];
  wars: number[];
  bonds: number[];
  /** In another's ground: its `within` row, its sun and its numbers there; -1, 0 when it holds ground of its own. */
  within: number;
  seat: number;
  young: number;
  hunger: number;
  strain: Map<number, Year>;
  /** Who presses on its borders, and how hard. */
  pressed: Map<number, number>;
  raid: { to: Year; takes: number }[];
  lostGoods: { cause: number; year: Year; much: number } | null;
  forgot: boolean;
  /** The last sickness that took many of them. */
  blow: { cause: number; year: Year } | null;
  lostSuns: { cause: number; year: Year; much: number } | null;
  /** Who shut its goods out, and how much of its life they were. */
  shut: Map<number, { cause: number; much: number; year: Year }>;
  builds: { kind: Work['kind']; sun: number; done: Year; cause: number } | null;
};

export type Party = { who: number; sun: number; from: number; way: number; at: Year; numbers: number; know: number; cause: number };
export type Campaign = { row: number; sides: [number, number]; fronts: { way: number; tide: number; open: number }[]; last: Year; aim: number; taken: [number, number]; done: boolean };

export type State = {
  realm: Realm;
  from: number;
  year: Year;
  out: PeoplesHistory;
  folk: Folk[];
  /** Those alive, in the order they began. */
  live: Folk[];
  owner: Int16Array;
  numbers: Float64Array;
  /** The room its holder has at each sun. */
  room: Float64Array;
  ground: Float64Array;
  swing: Float64Array;
  youngAt: Int16Array;
  /** Open rows: a sun's hold, light, burnt; a way's holder. */
  hold: Int32Array;
  light: Int32Array;
  burnt: Int32Array;
  way: Int32Array;
  works: number[][];
  ripe: Float64Array;
  wants: Float64Array;
  /** The goods that pass each sun now. */
  passes: Float64Array;
  parties: Party[];
  /** The bonds that hold now, in the order they were made. */
  bonds: Set<number>;
  /** Whose ground the goods of which bonds pass, kept until a bond or a sun changes. */
  passing: Map<number, number[]> | null;
  campaigns: Campaign[];
  met: Map<number, Year>;
  closed: Map<number, number[]>;
  /** The suns where there is sickness now (since which cause), and until when each is spared. */
  sick: Map<number, number>;
  spared: Float64Array;
  /** Goes up whenever a sun changes hands. */
  ground_: number;
  names: Map<string, number>;
  /** For the bench: what was chosen, and among what. */
  picked?: (f: Folk, pick: { kind: string; on: number; score: number }, options: readonly { kind: string; on: number; score: number }[]) => void;
};

/** What a people remembers having tried, each with room for the number of whom (or which sun) it was about. */
export const TRIED = { goods: 4096, gift: 8192, ask: 12288, pact: 16384, raid: 20480, war: 24576, peace: 28672, near: 32768, dealt: 36864, regard: 40960, left: 45056, flee: 49152, build: 53248, cost: 57344 } as const;

export const clamp01 = (n: number): number => (n <= 0 ? 0 : n >= 1 ? 1 : n);
export const pair = (a: number, b: number): number => (a < b ? a * 4096 + b : b * 4096 + a);

/** One throw of a people's own run of numbers, 0 to 1: nobody else's choices move it. */
export const roll = (s: State, f: Folk): number => seeded((s.realm.seed + Math.imul(f.id + 1, 0x9e3779b1)) | 0, f.rolls++);

const NOBODY = { who: -1, whom: -1, sun: -1, a: -1, b: -1, value: null, much: 0, because: -1 } as const;
export function because(s: State, kind: CauseKind, more: Partial<Omit<Cause, 'kind' | 'year'>> = {}): number {
  s.out.causes.push({ kind, year: s.year, ...NOBODY, ...more, much: Math.round(clamp01(more.much ?? 0) * 100) / 100 });
  return s.out.causes.length - 1;
}
/** The same, with the lane it is about. */
export function alongWay(s: State, w: number): { a: number; b: number } {
  const { a, b } = s.realm.ways[w];
  return { a, b };
}

const shut = (row: { to: number; end: number }, year: Year, cause: number): void => {
  row.to = year;
  row.end = cause;
};

/* ------------------------------------------------------------------ what one thinks of another */

const asMind = (f: Folk): Mind => f as unknown as Mind;
export const opinion = (f: Folk, of: Folk): number => f.mind.opinion(asMind(of));
export function remember(s: State, f: Folk, of: Folk, kind: MemoryName, ev = -1, share = 1): void {
  f.mind.add(asMind(of), kind, MEMORY[kind].value * share, s.year, ev >= 0 ? { ev } : {});
}
/** The cause of the worst that is not yet forgotten (-1: nothing known). */
export const grudge = (f: Folk, of: Folk): number => f.mind.lastBadEv(asMind(of)) ?? -1;

/** A deed done to `to`: all who know the doer judge it by their own four values, as the characters do. */
export function deed(s: State, name: ActName, doer: Folk, to: Folk, ev: number): void {
  const act = ACTS[name] as unknown as Act;
  for (const f of s.live) {
    if (f === doer || f === to || !s.met.has(pair(f.id, doer.id))) continue;
    let n = judged(act, f.values, opinion(f, doer), LIKES.hate, LIKES.love, BIAS);
    // (Done to a friend it weighs more, done to somebody one cannot stand less.)
    n *= 1 + opinion(f, to) / 15;
    if (Math.abs(n) >= acts.minChange) f.mind.add(asMind(doer), `act:${name}`, n, s.year, { ev });
  }
}

/** Two who had not known of each other do now. */
export function meet(s: State, a: Folk, b: Folk, cause = -1): void {
  if (a === b || s.met.has(pair(a.id, b.id))) return;
  s.met.set(pair(a.id, b.id), s.year);
  a.known.push(b.id);
  b.known.push(a.id);
  const ev = cause >= 0 ? cause : because(s, 'met', { who: a.id, whom: b.id, sun: b.home });
  const like = Math.round(chemistry(MIND, `${s.realm.seed}|${a.id}`, `${s.realm.seed}|${b.id}`) * 30) / 10;
  if (like !== 0) for (const [f, of] of [[a, b], [b, a]]) f.mind.add(asMind(of), 'first', like, s.year, { ev });
}

/* ------------------------------------------------------------------ peoples */

const ENDS = ['', 'I', 'AN', 'OR', 'ESH', 'UL', 'ARI', 'ENN', 'OTH', 'IS', 'UMA', 'EK'];
/** A people is called by the sun it began at; each later one of that name says it a little otherwise, as tongues do. */
function named(s: State, sun: number): string {
  const [first, second = ''] = s.realm.places[sun].name.split(' ');
  const word = (second || first).replace(/-.*/, '');
  const taken = (name: string): boolean => s.names.has(name);
  const tries = [word, ...(second ? [first + second.toLowerCase()] : []), ...ENDS.slice(1).map((e) => word.replace(/[AEIOUY]+$/, '') + e)].map((t) => t.toUpperCase());
  const name = tries.find((t) => !taken(t)) ?? `${word} ${s.out.peoples.length}`;
  s.names.set(name, 1);
  return name;
}

export function begin(s: State, home: number, values: Values, know: number, parent: number, cause: number): Folk {
  const id = s.out.peoples.length;
  const row: People = { from: s.year, to: Infinity, cause, end: -1, name: named(s, home), home, parent, values: [values.LIFE, values.SHARING, values.LOYALTY, values.STRENGTH] };
  s.out.peoples.push(row);
  const f: Folk = {
    id, row, alive: true, home, values, mind: new Memories(MIND, { min: -10, max: 10 }), know, heart: 0.8, numbers: 0, room: 0, food: 0, wont: 0, ahead: 1, weary: 0, one: ONE.start, danger: 0, remembered: -1e9,
    suns: [], been: new Set([home]), reach: null, reachKnow: 0, touch: new Map(), touchAt: -1, next: s.year, rolls: 0, last: { kind: '', on: -1 }, tried: new Map(), known: [], wars: [], bonds: [],
    within: -1, seat: -1, young: 0, hunger: -1, strain: new Map(), pressed: new Map(), raid: [], lostGoods: null, blow: null, forgot: false, lostSuns: null, shut: new Map(), builds: null,
  };
  s.folk.push(f);
  s.live.push(f);
  return f;
}

/** It is over with them: what bound them to others ends, and others need no longer hold anything against them. */
export function end(s: State, f: Folk, cause: number): void {
  f.alive = false;
  s.live.splice(s.live.indexOf(f), 1);
  shut(f.row, s.year, cause);
  for (const b of [...f.bonds]) endBond(s, b, cause);
  for (const w of [...f.wars]) endWar(s, w, cause);
  if (f.within >= 0) leaveWithin(s, f, cause);
  for (const k of [...f.suns]) setHolder(s, k, null, cause);
  for (const y of [...s.live]) if (y.within >= 0 && s.out.within[y.within].under === f.id) {
    const sun = y.seat;
    leaveWithin(s, y, cause);
    setHolder(s, sun, y, cause);
  }
  for (const key of [...s.closed.keys()]) if (Math.floor(key / 4096) === f.id || key % 4096 === f.id) openAgain(s, Math.floor(key / 4096), key % 4096, cause);
  for (const o of s.live) {
    o.mind.forget(asMind(f));
    const i = o.known.indexOf(f.id);
    if (i >= 0) o.known.splice(i, 1);
  }
}

/** A people in another's ground holds its own sun now, or is no more. */
export function leaveWithin(s: State, f: Folk, cause: number): void {
  if (f.within < 0) return;
  shut(s.out.within[f.within], s.year, cause);
  s.youngAt[f.seat] = -1;
  f.within = -1;
}

/* ------------------------------------------------------------------ ground */

/** A sun changes hands (`null`: nobody's), with who lives there; its lanes follow. */
export function setHolder(s: State, sun: number, to: Folk | null, cause: number, numbers?: number): void {
  const was = s.owner[sun];
  const now = to === null ? -1 : to.id;
  if (was === now) return;
  if (was >= 0) {
    shut(s.out.holds[s.hold[sun]], s.year, cause);
    const f = s.folk[was];
    f.suns.splice(f.suns.indexOf(sun), 1);
    f.reach = null;
    f.strain.delete(sun);
    if (f.home === sun && f.suns.length > 0) f.home = f.suns.reduce((a, b) => (s.numbers[b] > s.numbers[a] ? b : a));
    if (f.builds?.sun === sun) f.builds = null;
    for (const w of s.works[sun]) if (s.out.works[w].people === was && s.out.works[w].dark === Infinity) s.out.works[w].dark = s.year;
  }
  s.owner[sun] = now;
  s.numbers[sun] = to === null ? 0 : (numbers ?? s.numbers[sun]);
  s.hold[sun] = -1;
  if (to !== null) {
    s.hold[sun] = s.out.holds.length;
    s.out.holds.push({ from: s.year, to: Infinity, sun, people: now, cause, end: -1 } satisfies Hold);
    to.suns.push(sun);
    to.been.add(sun);
    to.reach = null;
    // (Somebody young already lives on a world there: they get the sun's own life with it, if it is theirs.)
    if (to.seat === sun && to.within < 0) {
      s.numbers[sun] += to.young;
      to.young = 0;
      to.seat = -1;
    }
  }
  s.ground_ += 1;
  s.passing = null;
  for (const w of s.realm.near[sun]) {
    const way = s.realm.ways[w];
    if (way.kind === DARK) continue;
    const [oa, ob] = [s.owner[way.a], s.owner[way.b]];
    const row = s.way[w] < 0 ? null : s.out.ways[s.way[w]];
    const kept = row === null ? -1 : row.people;
    const first = oa < 0 || ob < 0 ? -1 : s.out.holds[s.hold[way.a]].from <= s.out.holds[s.hold[way.b]].from ? oa : ob;
    const holder = oa === ob ? oa : kept >= 0 && (kept === oa || kept === ob) ? kept : first;
    if (holder === kept) continue;
    if (row !== null) shut(row, s.year, cause);
    s.way[w] = -1;
    if (holder < 0) continue;
    s.way[w] = s.out.ways.length;
    s.out.ways.push({ from: s.year, to: Infinity, a: way.a, b: way.b, people: holder, cause, end: -1 } satisfies Way);
  }
}

/** Years from home to each of its suns over its own ground (Infinity: cut off). */
export function reachOf(s: State, f: Folk): Walk {
  if (f.reach !== null && f.know > f.reachKnow + 0.1) f.reach = null;
  if (f.reach === null) f.reachKnow = f.know;
  f.reach ??= walk(s.realm, f.home, f.know, (k) => s.owner[k] === f.id, (way) => s.owner[way.a] === f.id && s.owner[way.b] === f.id && (way.kind !== DARK || f.know >= 0.5));
  return f.reach;
}

/** Whom it touches, and by which ways. */
export function touches(s: State, f: Folk): Map<number, number[]> {
  if (f.touchAt === s.ground_) return f.touch;
  f.touchAt = s.ground_;
  f.touch = new Map();
  for (const k of f.suns) {
    for (const w of s.realm.near[k]) {
      const way = s.realm.ways[w];
      if (way.kind === DARK && f.know < 0.5) continue;
      const o = s.owner[across(way, k)];
      if (o < 0 || o === f.id) continue;
      const list = f.touch.get(o);
      if (list === undefined) f.touch.set(o, [w]);
      else list.push(w);
    }
  }
  return f.touch;
}

/* ------------------------------------------------------------------ bonds, shut lanes, wars: their rows */

export function bind(s: State, kind: Bond['kind'], a: Folk, b: Folk, cause: number, way: number[] = []): void {
  const row = s.out.bonds.length;
  s.out.bonds.push({ from: s.year, to: Infinity, kind, sides: [a.id, b.id], cause, end: -1, way });
  s.bonds.add(row);
  s.passing = null;
  a.bonds.push(row);
  b.bonds.push(row);
}
export function endBond(s: State, row: number, cause: number): void {
  const bond = s.out.bonds[row];
  if (bond.to !== Infinity) return;
  shut(bond, s.year, cause);
  s.bonds.delete(row);
  s.passing = null;
  for (const id of bond.sides) s.folk[id].bonds.splice(s.folk[id].bonds.indexOf(row), 1);
}
/** The trades whose goods pass a people's ground without being its own. */
export function passingBy(s: State, f: Folk): readonly number[] {
  if (s.passing === null) {
    s.passing = new Map();
    for (const i of s.bonds) {
      const b = s.out.bonds[i];
      if (b.kind !== 'trade') continue;
      const seen = new Set(b.way.map((k) => s.owner[k]));
      for (const o of seen) {
        if (o < 0 || b.sides.includes(o)) continue;
        const list = s.passing.get(o);
        if (list === undefined) s.passing.set(o, [i]);
        else list.push(i);
      }
    }
  }
  return s.passing.get(f.id) ?? [];
}
export const bondWith = (s: State, f: Folk, o: number, kind: Bond['kind']): number => f.bonds.find((b) => s.out.bonds[b].kind === kind && s.out.bonds[b].sides.includes(o)) ?? -1;

/** `who` lets `whom`'s goods through its ground no more: the lanes of `suns` that are its own. */
export function closeTo(s: State, who: Folk, whom: number, suns: readonly number[], cause: number): void {
  const key = who.id * 4096 + whom;
  const rows = s.closed.get(key) ?? [];
  for (let i = 0; i + 1 < suns.length; i += 1) {
    const [a, b] = suns[i] < suns[i + 1] ? [suns[i], suns[i + 1]] : [suns[i + 1], suns[i]];
    if (s.owner[a] !== who.id && s.owner[b] !== who.id) continue;
    rows.push(s.out.closed.length);
    s.out.closed.push({ from: s.year, to: Infinity, a, b, people: who.id, whom, cause, end: -1 } satisfies Closed);
  }
  s.closed.set(key, rows);
}
export function openAgain(s: State, who: number, whom: number, cause: number): void {
  for (const r of s.closed.get(who * 4096 + whom) ?? []) shut(s.out.closed[r], s.year, cause);
  s.closed.delete(who * 4096 + whom);
  s.folk[whom].shut.delete(who);
}

export function warWith(s: State, f: Folk, o: number): number {
  return f.wars.find((w) => s.campaigns[w].sides.includes(o)) ?? -1;
}
export function makeWar(s: State, a: Folk, d: Folk, cause: number, aim: number): void {
  const row = s.out.wars.length;
  s.out.wars.push({ from: s.year, to: Infinity, sides: [a.id, d.id], cause, end: -1, fronts: [] } satisfies War);
  s.campaigns.push({ row, sides: [a.id, d.id], fronts: [], last: s.year, aim, taken: [0, 0], done: false });
  a.wars.push(row);
  d.wars.push(row);
  for (const kind of ['trade', 'ally'] as const) {
    const b = bondWith(s, a, d.id, kind);
    if (b >= 0) endBond(s, b, cause);
  }
  remember(s, d, a, 'madeWarOnMe', cause);
  deed(s, 'war', a, d, cause);
}
export function endFront(s: State, c: Campaign, i: number): void {
  if (c.fronts[i].open >= 0) s.out.wars[c.row].fronts[c.fronts[i].open].to = s.year;
  c.fronts.splice(i, 1);
}
export function endWar(s: State, war: number, cause: number): void {
  const c = s.campaigns[war];
  if (c.done) return;
  c.done = true;
  while (c.fronts.length > 0) endFront(s, c, c.fronts.length - 1);
  shut(s.out.wars[war], s.year, cause);
  for (const id of c.sides) {
    const f = s.folk[id];
    f.wars.splice(f.wars.indexOf(war), 1);
    const other = c.sides[0] + c.sides[1] - id;
    f.tried.set(TRIED.war + other, s.year);
    // (What it brought: nothing, and they remember that too.)
    f.tried.set(TRIED.cost + other, c.taken[id === c.sides[0] ? 0 : 1] > 0 ? 0 : (f.tried.get(TRIED.cost + other) ?? 0) + 1);
  }
}

/* ------------------------------------------------------------------ worlds */

/** How a green world bears this age, about 1: the sum of three slow swings of its sky, each at its own pace and place. */
export function swingAt(s: State, k: number, year: Year, sin: (x: number) => number): number {
  const p = s.realm.places[k];
  const most = (p.mooned ? SWING.steady : SWING.moonless) + (p.light < 0.5 ? SWING.cold : 0);
  let sum = 0;
  SWING.periods.forEach((period, i) => {
    const own = period * (0.8 + 0.4 * seeded(p.seed, 40 + i));
    sum += sin((year / own + seeded(p.seed, 50 + i)) * 6.283185307179586);
  });
  return 1 + (most * sum) / 2;
}
export function layWaste(s: State, sun: number, cause: number): void {
  s.ground[sun] = GROUND.burnt;
  if (s.burnt[sun] >= 0) return;
  s.burnt[sun] = s.out.burnt.length;
  s.out.burnt.push({ from: s.year, to: Infinity, sun, cause } satisfies Burnt);
}
export function setLight(s: State, sun: number, people: number, level: Light['level'], cause: number): void {
  const row = s.light[sun] < 0 ? null : s.out.lights[s.light[sun]];
  if (row !== null && row.level === level && row.people === people) return;
  if (row !== null) row.to = s.year;
  s.light[sun] = s.out.lights.length;
  s.out.lights.push({ from: s.year, to: Infinity, sun, people, level, cause });
}
export function takeIn(s: State, young: Folk, sun: number, under: Folk, stance: Within['stance'], cause: number): void {
  if (young.within >= 0) shut(s.out.within[young.within], s.year, cause);
  young.within = s.out.within.length;
  young.seat = sun;
  s.youngAt[sun] = young.id;
  s.out.within.push({ from: s.year, to: Infinity, sun, people: young.id, under: under.id, stance, cause, end: -1 });
}

/** The holder's share of a green world on which a young people lives too: most of it where they are put to work, little where they are left in peace, and half and a little more where it is the holder's own home. */
export function shareOf(s: State, k: number): number {
  const y = s.youngAt[k];
  if (y < 0) return 1;
  return s.out.within[s.folk[y].within].stance === 'use' ? 0.58 : s.folk[s.owner[k]]?.home === k ? 0.6 : 0.13;
}

/** What a trade is worth to each side now: more the longer it has gone on. */
export function goodsOf(s: State, row: number): number {
  const b = s.out.bonds[row];
  const [p, q] = [s.folk[b.sides[0]], s.folk[b.sides[1]]];
  return GOODS.gain * (1 + GOODS.more * Math.min(1, (s.year - b.from) / GOODS.deep)) * Math.min(p.numbers, q.numbers);
}

/** Whether a people has less than it has been used to: hungry, and not only many. */
export const isShort = (f: Folk): boolean => f.hunger >= 0 || (f.wont > 0 && f.food < f.wont * 0.93);

/** The worst that has befallen a people's table, and what is behind that: made when hard times begin, or when they are the reason for a deed. */
export function hungerOf(s: State, f: Folk): number {
  if (f.hunger >= 0) return f.hunger;
  let [lean, tired, best] = [0, 0, 0];
  const at = f.within >= 0 ? [f.seat] : f.suns;
  let [worst, low] = [at[0] ?? f.home, 9];
  for (const k of at) {
    const g = s.realm.green[k];
    best += g;
    lean += g * (1 - s.swing[k]);
    tired += g * (1 - s.ground[k]);
    if (g > 0 && s.swing[k] * s.ground[k] < low) [worst, low] = [k, s.swing[k] * s.ground[k]];
  }
  const fresh = (l: { cause: number; year: Year; much: number } | null): number => (l === null || s.year - l.year > 5_000 ? 0 : l.much * 1.5);
  const ways: [CauseKind, number, number][] = [
    ['lean-age', lean / Math.max(0.05, best), -1],
    ['tired-ground', tired / Math.max(0.05, best), -1],
    ['lost-goods', fresh(f.lostGoods), f.lostGoods?.cause ?? -1],
    ['lost-suns', fresh(f.lostSuns), f.lostSuns?.cause ?? -1],
    ['too-many', 0.06, -1],
  ];
  const [kind, much, known] = ways.reduce((a, b) => (b[1] > a[1] ? b : a));
  // (Ground is worn by the many on it; and they may be so many there because they lost other suns.)
  const behind = kind === 'tired-ground' ? because(s, 'too-many', { who: f.id, sun: worst, much, because: f.lostSuns !== null && s.year - f.lostSuns.year < 20_000 ? f.lostSuns.cause : -1 }) : known;
  // (What took the goods is itself the cause the hungry name.)
  return kind === 'lost-goods' && known >= 0 ? known : because(s, kind, { who: f.id, sun: worst, much, because: behind });
}

/** How desperate a people is, by its heart (the characters' own curve); 0: not in hard times. */
export const desperate = (f: Folk): number => curve(HARD.desperation as [number, number][], f.heart);
/** What it can bring to bear: many help, but not as many times as they are; knowing, hearts and a liking for it count; war tires. */
export function arms(f: Folk): number {
  const root = Math.sqrt(f.numbers);
  return root * Math.sqrt(root) * (0.35 + f.know) * (0.5 + 0.5 * f.heart) * (1 + f.values.STRENGTH / 300) * (1 - 0.5 * f.weary) * (0.4 + 0.6 * f.one);
}
