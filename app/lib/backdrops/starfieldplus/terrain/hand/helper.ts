/**
 * THE HAND's helper thread: it holds the land and runs its laws, 90 steps a second whatever the picture does, and tells the picture what looks another way.
 * With no hand down and nothing awake it has no timer at all: it sleeps till the next word.
 *
 * There are two lands of a world. The one he SEES takes his hand as it goes, and other windows' strokes as their news comes in: quick, and a little different for
 * each. The TRUTH (past.ts) is worked out from the list of strokes, ten seconds after the last of them, on the way down to a shaped world, or when some are taken
 * back; when it has caught up, the two change places. Only the end of the working out is ever shown, and the picture eases over into it (shown.ts).
 */
import { ANSWERS_EVERY, askAgain, cut, makeAnswers, note, type Answers } from './answers';
import { groundsOf, landFirst } from './ground';
import { HANDS, act, type Hand } from './hands';
import { FREE, SLOTS, makeLand, restAll, type Land } from './land';
import { forget, lookAnew, looks, makeEye, type Eye, type Look } from './look';
import { LIVED, addStroke, beginsAt, dropStrokes, handOver, keepHalt, liveStep, makeRun, makeTruth, still, takeUp, toKeep, wakeAt, workOut, type Run, type Truth } from './past';
import { faceIn, iIn, jIn } from './places';
import { memoryStore, type HandStore, type News } from './store';
import { LONGEST, STEPS_A_SECOND, beginStroke, endStroke, growStroke, sameStroke, strokeStep, type Making, type Stroke, type StrokeId } from './stroke';
import { FULL, drawOf, fullWell, wellNow, type Well } from './well';
import type { World } from '../planet';
import type { NetData } from '../bake-thread';
import { makeRivers } from '../rivers';

/** The longest one go of steps may take (ms), of working out beside it, and the most it catches up. */
const GO_MS = 14;
const WORK_MS = 10;
const BEHIND = 18;
/** How often the picture is told, at most (ms). */
const TELL_MS = 28;
/** How long after the last stroke the land is worked out afresh (steps). */
const QUIET = 10 * STEPS_A_SECOND;
/** So far behind the shared clock (steps) it no longer tries to catch up, and goes on from now. */
const LOST = 2 * STEPS_A_SECOND;

export type HeldHand = { what: Hand; key: number; x: number; y: number; width: number; take: boolean };
export type ToHand =
  | { type: 'world'; world: World; net: NetData }
  /** The hand held down there (null: lifted). */
  | { type: 'hold'; hand: HeldHand | null }
  /** The pointer rests or goes there: that ground is wanted soon. */
  | { type: 'near'; key: number }
  /** His last stroke on this world never was, or none of his. */
  | { type: 'back'; all: boolean }
  /** The last looks are in the picture: more may come. */
  | { type: 'seen' };
export type FromHand =
  /** `eased`: per tile, 1 where another land took this one's place, so that the picture goes over to it slowly. */
  | { type: 'looks'; world: string; keys: Int32Array; rise: Int16Array; kind: Uint8Array; eased: Uint8Array; awake: number; t: number; ms: number }
  /** What is in his well (of 1), how many strokes of his this world has, and whether the land is being worked out. */
  | { type: 'state'; world: string; well: number; mine: number; works: boolean }
  | { type: 'failed'; message: string };

type Held = {
  key: string;
  ground: string;
  /** The land he sees, and the strokes of others whose hands are down on it (each with its own step). */
  sees: Run;
  others: { k: Stroke; s: number }[];
  truth: Truth;
  eye: Eye;
  /** When the last stroke anybody made here was lifted, or came in; and whether the truth is wanted without waiting for quiet. */
  last: number;
  soon: boolean;
  /** Strokes still to be laid down as a first sight; tiles to be looked at anew. */
  first: { list: Stroke[]; s: number } | null;
  anew: number[];
  /** Taken back before they came in. */
  gone: StrokeId[];
  answers: Answers;
};

/** What is seen first on arriving where no worked-out land is kept: only what is solid. Water, frost and fire have an order, and amounts have none. */
const SOLID: ReadonlySet<Hand> = new Set<Hand>(['raise', 'lower', 'sand', 'lava', 'seeds']);
/** Lava laid down so has stiffened. */
function stiffen(L: Land): void {
  for (let s = 0; s < SLOTS; s += 1) {
    if (L.state[s] === FREE || L.hot[s] === 0) continue;
    for (let i = s * (L.all.length / SLOTS), end = i + 324; i < end; i += 1) {
      if (L.lava[i] === 0) continue;
      L.ground[i] += L.lava[i];
      L.lava[i] = 0;
      L.green[i] = 0;
      L.fresh[i] = 255;
    }
    L.hot[s] = 0;
  }
}

const groundWord = (w: World): string => [w.seed, w.kind, w.eight, w.read, w.grown, w.water, w.thick, w.age, w.sunHeat, landFirst.name].join(':');

export type HelperTime = { now: () => number; wait: (f: () => void, ms: number) => void; shared: () => number };
const OWN: HelperTime = { now: () => performance.now(), wait: (f, ms) => void setTimeout(f, ms), shared: () => Date.now() };

export function makeHand(say: (m: FromHand, transfer: ArrayBuffer[]) => void, time: Partial<HelperTime> = {}, store: HandStore = memoryStore().open(), peek: { worlds?: ReadonlyMap<string, Pick<Held, 'sees' | 'truth' | 'answers'>> } = {}): (m: ToHand) => void {
  const { now, wait, shared } = { ...OWN, ...time };
  const step = (): number => Math.floor((shared() * STEPS_A_SECOND) / 1000);
  const worlds = new Map<string, Held>();
  // (For the checks: its lands themselves.)
  peek.worlds = worlds;
  /** What the picture was told of each world, kept when its lands are let go. */
  const eyes = new Map<string, Eye>();
  let at: Held | null = null;
  let hand: HeldHand | null = null;
  let making: Making | null = null;
  let who = 0;
  let well: Well = fullWell(0);
  let going = false;
  let owed = 0;
  let last = 0;
  let told = true;
  let seenAt = -Infinity;
  let spent = 0;
  let steps = 0;
  let said = '';
  /** Looks the picture has not been told of yet, the newest of each tile, and whether it eases over into it. */
  const waiting = new Map<number, { look: Look; eased: boolean }>();

  const put = (look: Look, eased: boolean): void => void waiting.set(look.key, { look, eased: eased || waiting.get(look.key)?.eased === true });
  /** Looked at in time, whether the picture has room for it or not: a tile that sleeps meanwhile is gone from the pool, and how it was left would never be told. */
  const see = (last = false): void => {
    if (at === null || at.first !== null || (!last && now() - seenAt < TELL_MS)) return;
    seenAt = now();
    for (const l of looks(at.sees.land, at.eye, [])) put(l, false);
  };
  const tell = (): void => {
    if (at === null || !told || waiting.size === 0) return;
    told = false;
    const keys = new Int32Array(waiting.size);
    const rise = new Int16Array(waiting.size * 256);
    const kind = new Uint8Array(waiting.size * 256);
    const eased = new Uint8Array(waiting.size);
    let n = 0;
    for (const { look, eased: slow } of waiting.values()) {
      keys[n] = look.key;
      rise.set(look.rise, n * 256);
      kind.set(look.kind, n * 256);
      eased[n] = slow ? 1 : 0;
      n += 1;
    }
    waiting.clear();
    say({ type: 'looks', world: at.key, keys, rise, kind, eased, awake: at.sees.land.awake.length, t: at.sees.land.t, ms: steps === 0 ? 0 : spent / steps }, [keys.buffer, rise.buffer, kind.buffer, eased.buffer]);
    spent = 0;
    steps = 0;
  };
  const tellState = (): void => {
    if (at === null) return;
    const m = { type: 'state', world: at.key, well: Math.round((wellNow(well, step()) / FULL) * 100) / 100, mine: at.truth.list.reduce((n, k) => n + (k.who === who ? 1 : 0), 0), works: at.soon && at.truth.due } as const;
    const word = JSON.stringify(m);
    if (word === said) return;
    said = word;
    say(m, []);
  };
  /** Anything there still easing for the eye. */
  const easing = (): boolean => {
    if (at === null) return false;
    for (const [key, c] of at.eye.calm) if (!c.still && at.sees.land.slotOf.has(key)) return true;
    return false;
  };

  /** The stroke in the making is whole: it is in the list from now on, and the others are told. */
  const finish = (): void => {
    if (making === null || at === null) return;
    const made = endStroke(making);
    making = null;
    addStroke(at.truth, made);
    at.last = made.at + made.long;
    void store.add(at.key, made);
    void store.keepWell(well);
    tellState();
  };
  /** One step of his own hand. */
  const pour = (h: Held, hold: HeldHand): void => {
    const r = h.sees;
    const face = faceIn(hold.key);
    const [x, y] = [iIn(hold.key) * 16 + hold.x, jIn(hold.key) * 16 + hold.y];
    const [what, take] = [HANDS.indexOf(hold.what), hold.take ? 1 : 0];
    if (making !== null && (making.long >= LONGEST || making.face !== face || making.hand !== what || making.take !== take || making.wide !== hold.width)) finish();
    const left = wellNow(well, r.at) - drawOf(hold.width);
    // (Empty: the hand gives nothing till a little is back in it, or it would sputter.)
    if (left < 0 || (making === null && left < STEPS_A_SECOND / 3)) return finish();
    well = { left, at: Math.max(well.at, r.at) };
    // (Which of his it is: only a name, so that it can be told from the rest and taken back. No land hangs on it.)
    making ??= beginStroke(who, Math.floor(Math.random() * 0x7fffffff), r.at, face, what, take, hold.width, x, y);
    growStroke(making, x, y);
    act(r.land, hold.what, hold.key, hold.x, hold.y, hold.width, hold.take);
    r.last = r.at;
  };

  /** The truth has caught up: it is what he sees from here on. */
  const change = (h: Held): void => {
    const T = h.truth;
    keepHalt(T);
    // (What was seen till now is an old land, good for nothing but its room.)
    h.sees = handOver(T, h.sees);
    h.others = [];
    h.soon = false;
    h.anew = [...new Set([...h.eye.last.keys(), ...h.sees.land.left.keys(), ...h.sees.land.slotOf.keys()])];
    // (What is in the pool is looked at first and at once: its laws go on, and what they change must not be told before.)
    const { slotOf } = h.sees.land;
    h.anew = h.anew.filter((key) => {
      if (!slotOf.has(key)) return true;
      const look = lookAnew(h.sees.land, h.eye, key);
      if (look !== null) put(look, true);
      return false;
    });
    askAgain(h.answers, h.sees);
    void store.keepLand(h.key, T.list.length === 0 ? null : toKeep(T, h.ground));
  };

  /** What needs no hurry, a slice at a time. True: there is more. */
  const aside = (h: Held): boolean => {
    const from = now();
    const over = (): boolean => now() - from >= WORK_MS;
    const { land } = h.sees;
    if (h.first !== null) {
      const { list } = h.first;
      while (list.length > 0 && !over()) {
        const [k] = list;
        for (let n = 0; n < 45 && h.first.s < k.long; n += 1) {
          strokeStep(land, k, h.first.s++);
          land.t += 1;
        }
        if (h.first.s < k.long) continue;
        h.first.s = 0;
        list.shift();
        // (Room for the next: these tiles sleep as they are.)
        stiffen(land);
        restAll(land);
      }
      if (list.length > 0) return true;
      h.first = null;
      h.anew = [...new Set([...h.eye.last.keys(), ...land.left.keys()])];
    }
    while (h.anew.length > 0) {
      if (over()) return true;
      const look = lookAnew(land, h.eye, h.anew.pop() as number);
      if (look !== null) put(look, true);
    }
    const T = h.truth;
    if (!T.due || (!h.soon && step() - h.last < QUIET)) return false;
    // (Till it stands where the seen land does; that goes on meanwhile.)
    const to = still(h.sees) ? step() : h.sees.at;
    const { answers } = h;
    const begins = beginsAt(T);
    if (begins !== null) cut(answers, begins);
    if (!workOut(T, to, WORK_MS, now, (r) => { if (r.at % ANSWERS_EVERY === 0) note(answers, r); })) return true;
    change(h);
    return h.anew.length > 0;
  };

  /** Something of this world still moves, or is still to be done by itself (`at` most: when the quiet is over). */
  const busy = (h: Held): boolean => hand !== null || h.others.length > 0 || !still(h.sees) || easing();

  const go = (): void => {
    const h = at;
    if (h === null) {
      going = false;
      return;
    }
    const from = now();
    owed = Math.min(BEHIND, owed + ((from - last) * STEPS_A_SECOND) / 1000);
    last = from;
    const r = h.sees;
    if (hand !== null || h.others.length > 0 || !still(r)) {
      wakeAt(r, step());
      // (Far behind, on a slow machine or after the page stood still: on from now, or its strokes would be written down too early.)
      if (step() - r.at > LOST) {
        r.land.t += Math.min(step() - r.at, LIVED);
        r.at = step();
        // (And what it did not live through, the truth will.)
        if (h.truth.list.length > 0) h.truth.due = true;
      }
      while (owed >= 1 && now() - from < GO_MS) {
        if (hand !== null) pour(h, hand);
        for (const o of h.others) {
          strokeStep(r.land, o.k, o.s++);
          r.last = r.at;
        }
        if (h.others.length > 0) h.others = h.others.filter((o) => o.s < o.k.long);
        // (Not a step further once all rests: the truth stops there too, and chance hangs on the land's own clock.)
        if (hand === null && h.others.length === 0 && still(r)) break;
        liveStep(r, []);
        owed -= 1;
        steps += 1;
      }
      spent += now() - from;
    } else owed = 0;
    const more = hand === null && h.others.length === 0 && aside(h);
    // (A first sight half laid down is nobody's business: what comes of it is told at its end, and eased.)
    if (h.first === null) see();
    tell();
    tellState();
    if (more || busy(h)) return wait(go, more ? 1 : 9);
    see(true);
    tell();
    forget(h.sees.land, h.eye);
    going = false;
    // (Nothing moves, and the truth is still to come: once, when it has been quiet for long enough.)
    if (h.truth.due) rest(((QUIET - (step() - h.last)) * 1000) / STEPS_A_SECOND + 20);
    // (All of it has come to rest: kept so, and whoever comes back has it at once.)
    else if (h.truth.list.length > 0 && h.truth.halts[h.truth.halts.length - 1]?.at !== h.sees.at && h.sees.next === h.truth.list.length) {
      keepHalt(h.truth, h.sees);
      void store.keepLand(h.key, toKeep(h.truth, h.ground));
    }
  };
  let rests = false;
  const rest = (ms: number): void => {
    if (rests) return;
    rests = true;
    wait(() => {
      rests = false;
      start();
    }, Math.max(1, ms));
  };
  const start = (): void => {
    if (going) return;
    going = true;
    last = now() - 1000 / STEPS_A_SECOND;
    owed = 0;
    go();
  };

  /** What another window did, or what the store had. */
  const heard = (news: News): void => {
    if (news.well !== undefined && news.well.at >= well.at && making === null) well = news.well;
    const h = worlds.get(news.world);
    if (h === undefined) return;
    if (news.gone !== undefined) {
      h.gone.push(...news.gone);
      takeBack(h, news.gone);
    }
    const k = news.add;
    if (k !== undefined && !h.gone.some((id) => sameStroke(k, id)) && addStroke(h.truth, k)) {
      h.last = step();
      if (h === at) h.others.push({ k, s: 0 });
      else h.soon = true;
    }
    if (h === at) start();
  };
  const takeBack = (h: Held, ids: StrokeId[]): void => {
    if (!dropStrokes(h.truth, ids)) return;
    h.others = h.others.filter((o) => !ids.some((id) => sameStroke(o.k, id)));
    h.soon = true;
    h.answers.since = step();
  };
  store.watch(heard);
  const ready = store.who().then(async (me) => {
    who = me;
    well = (await store.well()) ?? fullWell(step());
  });

  /** A world's strokes out of the store, and its land as it was left there. */
  const fetchLand = async (h: Held): Promise<void> => {
    await ready;
    const [list, kept] = await Promise.all([store.strokesOf(h.key), store.landOf(h.key)]);
    let any = false;
    const own = [...h.truth.list];
    for (const k of list) if (!h.gone.some((id) => sameStroke(k, id)) && addStroke(h.truth, k)) any = true;
    if (!any) {
      // (Told of land here before, and all of it was taken back since.)
      h.anew.push(...h.eye.last.keys());
      if (h === at) start();
      return;
    }
    // (A hand was quicker than the store: what he has done here meanwhile stands, and the truth brings the rest.)
    const began = own.length > 0 || making !== null;
    if (takeUp(h.truth, kept, h.ground) && !began) {
      const T = h.truth;
      h.sees = handOver(T, h.sees);
      h.anew = [...new Set([...h.eye.last.keys(), ...h.sees.land.left.keys(), ...h.sees.land.slotOf.keys()])];
      // (It rests as it was kept, till the truth has come up to now.)
      if (T.due) restAll(h.sees.land);
    } else if (!began) h.first = { list: h.truth.list.filter((k) => SOLID.has(HANDS[k.hand]) && k.take === 0), s: 0 };
    h.soon = true;
    if (h === at) start();
  };

  return (m) => {
    if (m.type === 'world') {
      finish();
      let held = worlds.get(m.world.key);
      const fresh = held === undefined;
      if (held === undefined) {
        const net = Object.assign(makeRivers(m.world), m.net);
        const grounds = groundsOf(m.world, net);
        held = { key: m.world.key, ground: groundWord(m.world), sees: makeRun(makeLand(grounds, m.world.seed | 0)), others: [], truth: makeTruth(grounds, m.world.seed | 0), eye: eyes.get(m.world.key) ?? makeEye(), last: 0, soon: false, first: null, anew: [], gone: [], answers: makeAnswers() };
        worlds.set(m.world.key, held);
        eyes.set(m.world.key, held.eye);
      }
      // (What was still to be told of the world before it goes now, and that world rests as it is till it is back.)
      if (at !== null && at !== held) {
        see(true);
        told = true;
        tell();
        for (const [key, h] of worlds) if (h !== held && h !== at) worlds.delete(key);
      }
      at = held;
      hand = null;
      said = '';
      if (fresh) void fetchLand(held);
      start();
    } else if (m.type === 'hold') {
      hand = m.hand;
      if (hand === null) finish();
      start();
    } else if (m.type === 'near') {
      at?.sees.land.grounds(m.key);
      // (His well fills while nothing else is said.)
      tellState();
    }
    else if (m.type === 'back') {
      if (at === null) return;
      finish();
      const mine = at.truth.list.filter((k) => k.who === who);
      const ids = (m.all ? mine : mine.slice(-1)).map((k): StrokeId => [k.who, k.n]);
      if (ids.length === 0) return;
      at.gone.push(...ids);
      takeBack(at, ids);
      void store.undo(at.key, ids);
      tellState();
      start();
    } else {
      told = true;
      tell();
    }
  };
}
