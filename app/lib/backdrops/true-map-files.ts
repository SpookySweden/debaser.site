import { blockAsked } from './cyclical/block-words';
import { CYCLE_EPOCH, CYCLE_MINUTES, cycleAt, keepPin, PINNED, realNow, STILL_FROM, universeMs } from './cyclical/cycle';
import { endingAsked, MASS } from './cyclical/ending-switch';
import { readSandboxAction, SHARED, simNow, speedNow, type SimClock } from './cyclical/sandbox';
import { SCENE_LOAD } from './cyclical/scene-words';
import { giveTable, KEPT, type Made, madeLately, readTable, TABLE_VERSION, TABLED, TRUE_FOR_ALL, TRUE_MAP, trueMapAsked } from './cyclical/true-map';
import { drawnValues } from './theme';

/**
 * THE TRUE MAP on a page (`cyclical/true-map.ts` says what a table is), in two ways:
 *
 * - **The universe of now** (`?truemap=now`, and everybody once `TRUE_FOR_ALL` is on): its table and the next one's come from SERVER (`/api/omega/table/`), made ahead by `scripts/omega-tables.cjs` for the CYCLEs in `TABLED`. The world waits for the
 *   first no longer than `WAIT_MS`. One that is late, or isn't there, leaves its whole universe today's map; the next one is true again.
 * - **One kept for looking** (`?truemap=1`, `=674`): the tab is PINNED to it (`PINNED`, cycle.ts): it opens a third of the way through, where the web stands clear, and runs on at the reader's own CYCLE. Here the world waits for as long as it takes.
 *
 * In SANDBOX the map may be in another universe than everybody's clock (time let run, a saved scene, a pause while the clock goes on; the strip itself stays in the one it shows). Its table is asked for when there is time for it to come: never in fast
 * time. The shelf reaches a day back and two ahead; farther off it is today's map.
 */
/** (Measured, 2 January 2027: a house 0.1 to 0.2 s, a good phone 0.64, from another continent 0.4 to 0.9. A slow phone needs some 3 s and more: today's map for the universe it opens in, the true one from the next on.) */
const WAIT_MS = 900;
/** A leap in SANDBOX waits this long for its table; one that comes later is kept for the next visit. */
const LEAP_MS = 1000;
/** And is asked for only once it has come to rest this long: a drag across many universes asks for none of them. */
const REST_MS = 200;
/** A table asked for ahead of its universe may take this long, and is asked for again after as long. */
const AHEAD_MS = 60_000;
/** SANDBOX's own time is slow enough to ask for the next universe's table if that is made no sooner than this. */
const SLOW_MS = 3000;
/** How far from now a table may be had, in hours. */
const REACH = { back: 24, ahead: 47 };
/** How far through its universe a kept one opens: minute 20 of 60. */
const OPENS = 1 / 3;
type Way = 'now' | 'kept';
let way: Way | null = null;
/** Whether the address asked for it: then the corner says which map this is. Nobody else is told of tables (WHAT IS REAL says it to whoever opens it). */
let byAddress = false;
/** The files as they came, to be handed to a thread. */
const files = new Map<number, ArrayBuffer>();
/** When each was last asked for. And the ones on their way. */
const askedAt = new Map<number, number>();
const coming = new Map<number, Promise<void>>();
/** SANDBOX's clock as the sky has it. */
let sky: SimClock = SHARED;
/** What SANDBOX's own time asked for ahead of itself: fast time calls it off. */
let ahead: AbortController | null = null;
/** The universes the sky has made, and whether by a table, as its thread says; null: not heard yet. */
let made: readonly Made[] | null = null;

const minutesNow = (): number => {
  const { minutes } = drawnValues('cyclical');
  return typeof minutes === 'number' ? minutes : CYCLE_MINUTES.default;
};
/** The knob may have been turned while no world was running to hear of it (another background on, a table still on its way): the pin goes by it from here. */
const heedKnob = (): void => keepPin(minutesNow(), Date.now());
type Place = { readonly n: number; readonly f: number };
/** Where everybody's clock is; and where the sky is that goes by `clock`. */
const placeNow = (clock: SimClock = SHARED): Place => {
  heedKnob();
  return cycleAt(simNow(clock, universeMs(realNow())), minutesNow());
};
/** Everybody's universe (the thread never lets its table go). */
export const trueMapRuns = (): number => placeNow().n;
/** Whether universe `n` can have a table at all. */
const hasOne = (n: number): boolean => (way === 'kept' ? KEPT.includes(n) : way === 'now' && TABLED.includes(minutesNow()));
const addressOf = (n: number): string => (way === 'kept' ? `/truemap/${n}.tmap` : `/api/omega/table/${TABLE_VERSION}/${n}`);
/** Whether its table may lie on the shelf now. */
const inReach = (n: number): boolean => {
  const off = (n - trueMapRuns()) * minutesNow();
  return hasOne(n) && off >= -REACH.back * 60 && off <= REACH.ahead * 60;
};

/** Whether this tab shows the true map; pins it the first time a kept universe is asked for. (Once asked for it stays, whatever a window does to the address. With THE BLOCK on too the map is a cut of the block, and has no table. And a tab of THE ENDING's keeps the map it was chosen on, the older one, whatever else is asked: on gravity's own its web is loose dots. Till the new web carries it.) */
export function trueMapHere(search: string): boolean {
  const asked = trueMapAsked(search, Date.now());
  if (blockAsked(search) || asked === 'off' || endingAsked(search) || MASS.on) {
    TRUE_MAP.on = TRUE_MAP.here = byAddress = false;
    // (A moment THE ONE CENTRE or ANOTHER LINE pinned is not this map's to let go.)
    if (way !== null) PINNED.by = null;
    way = null;
    return false;
  }
  // (A world is made from here on: it says itself what it goes by. It begins on everybody's clock.)
  made = null;
  sky = SHARED;
  if (TRUE_MAP.on) {
    heedKnob();
    return true;
  }
  if (asked === null && !TRUE_FOR_ALL.on) return false;
  byAddress = asked !== null;
  way = typeof asked === 'number' ? 'kept' : 'now';
  if (typeof asked === 'number') PINNED.by = { at: asked + OPENS, from: Date.now(), minutes: minutesNow() };
  TRUE_MAP.on = true;
  return true;
}

/** One file, if it is not here and was not asked for just now. Never fails. */
function fetchOne(n: number, patience: number, off?: AbortSignal): Promise<void> {
  const there = coming.get(n);
  if (there !== undefined) return there;
  if (!hasOne(n) || files.has(n) || Date.now() - (askedAt.get(n) ?? -Infinity) < AHEAD_MS) return Promise.resolve();
  askedAt.set(n, Date.now());
  const on = take(n, off === undefined ? AbortSignal.timeout(patience) : AbortSignal.any([off, AbortSignal.timeout(patience)])).finally(() => {
    coming.delete(n);
    // (Called off: it may be asked for again at once.)
    if (off?.aborted === true) askedAt.delete(n);
  });
  coming.set(n, on);
  return on;
}
async function take(n: number, signal: AbortSignal): Promise<void> {
  try {
    const answer = await fetch(addressOf(n), { signal });
    // (The file is packed: unpacked here, so that no server has to know how.)
    const file = answer.ok && answer.body !== null ? await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : null;
    if (file === null || readTable(file)?.n !== n) return;
    files.set(n, file);
    // (The page's own engine has it from here, where no thread draws.)
    giveTable(file);
  } catch {
    // (None, then.)
  }
}
const atMost = (ms: number, what: Promise<unknown>): Promise<unknown> => Promise.race([what, new Promise((on) => setTimeout(on, ms))]);

/** What is wanted before the world is made: the table of the universe of this moment, and the next one's where that is made at once too (from `STILL_FROM` on it stands ready). Else the next is asked for once this one is here, or too late: on a slow line two at a time would each take twice as long. */
export async function fetchTables(): Promise<void> {
  const { n, f } = placeNow();
  if (way === 'kept') return void (await Promise.all([fetchOne(n, 15_000), fetchOne(n + 1, 15_000)]));
  const now = fetchOne(n, WAIT_MS);
  // (A hundredth early: the world takes a moment to be made.)
  if (f > STILL_FROM - 0.01) await Promise.all([now, atMost(WAIT_MS, fetchOne(n + 1, AHEAD_MS))]);
  else {
    await now;
    void fetchOne(n + 1, AHEAD_MS);
  }
}
/** While the map runs: asks for the next universe's table, of everybody's clock and of SANDBOX's own where that goes slowly enough, and lets the old ones go. */
export function tablesAhead(): void {
  const { n } = placeNow();
  const shown = placeNow(sky);
  void fetchOne(n + 1, AHEAD_MS);
  if (sky.own) {
    const real = universeMs(Date.now());
    const length = minutesNow() * 60_000;
    const left = (CYCLE_EPOCH + (shown.n + STILL_FROM) * length - simNow(sky, real)) / speedNow(sky, real);
    if (!(left > SLOW_MS)) {
      ahead?.abort();
      ahead = null;
    } else if (shown.n !== n && inReach(shown.n + 1)) void fetchOne(shown.n + 1, AHEAD_MS, (ahead ??= new AbortController()).signal);
  }
  const wanted = [n, n + 1, shown.n, shown.n + 1];
  for (const k of files.keys()) if (files.size > 6 && !wanted.includes(k)) files.delete(k);
  if (askedAt.size > 64) for (const k of askedAt.keys()) if (!wanted.includes(k)) askedAt.delete(k);
}
/** All that are here (each sent as a copy, so a thread started again can have them too). */
export const tablesHere = (): ArrayBuffer[] => [...files.values()];

export type TableGiver = { readonly give: (must?: number) => void };
/** Hands each table on once, as it comes: to the thread (`tell`), or to the page's own engine. `must`: that one again, for a universe the map is about to go back to. */
export function tableGiver(tell: ((file: ArrayBuffer, again: boolean) => void) | null): TableGiver {
  const given = new Set(files.keys());
  return {
    give: (must) => {
      const shown = placeNow(sky);
      // (The map has the one it shows, and from `STILL_FROM` on the next.)
      const holds = (n: number): boolean => n === shown.n || (n === shown.n + 1 && shown.f > STILL_FROM - 0.01);
      TRUE_MAP.running = trueMapRuns();
      for (const k of given) if (!files.has(k)) given.delete(k);
      for (const [n, file] of files) if (!given.has(n) || n === must) {
        given.add(n);
        if (tell !== null) tell(file, !holds(n));
        else giveTable(file, !holds(n));
      }
    },
  };
}
/** SANDBOX's words on their way to the sky (`pass`): held for a second at most while the table of a universe it leaps to is fetched. */
export function leaper(tables: TableGiver, pass: (action: string) => void): { take: (action: string) => boolean; stop: () => void } {
  /** The leap waited for: where to, the last words for it, a saved scene's (what was in that sky comes after the moment it belongs to), and since when the sky has been held (a drag's first leap). */
  let going: { readonly n: number; last: string; scene: string | null; clock: SimClock; readonly since: number; readonly off: AbortController } | null = null;
  let rest: ReturnType<typeof setTimeout> | null = null;
  const drop = (): void => {
    if (rest !== null) clearTimeout(rest);
    going?.off.abort();
    going = rest = null;
  };
  return {
    take: (action) => {
      const clock = readSandboxAction(action)?.clock;
      if (clock === undefined) {
        if (going === null || !action.startsWith(SCENE_LOAD)) return false;
        going.scene = action;
        return true;
      }
      const to = placeNow(clock).n;
      if (going?.n === to) {
        Object.assign(going, { last: action, clock });
        return true;
      }
      // (A newer leap, or the way back to everybody's clock.)
      const since = going?.since ?? performance.now();
      drop();
      const leaps = to !== placeNow(sky).n;
      const slow = speedNow(clock, universeMs(Date.now())) * SLOW_MS < (1 - STILL_FROM) * minutesNow() * 60_000;
      if (!clock.own || !leaps || !slow || files.has(to) || !inReach(to) || performance.now() - since > LEAP_MS) {
        // (The way back glides to everybody's universe.)
        const back = clock.own ? to : trueMapRuns();
        if (back !== placeNow(sky).n && files.has(back)) tables.give(back);
        sky = clock;
        return false;
      }
      const mine = (going = { n: to, last: action, scene: null, clock, since, off: new AbortController() });
      rest = setTimeout(() => {
        void atMost(LEAP_MS - REST_MS, fetchOne(to, AHEAD_MS, mine.off.signal)).then(() => {
          if (going !== mine) return;
          // (Not called off: one that comes later is kept for the next visit.)
          going = rest = null;
          if (files.has(to)) tables.give(to);
          sky = mine.clock;
          pass(mine.last);
          if (mine.scene !== null) pass(mine.scene);
        });
      }, REST_MS);
      return true;
    },
    stop: drop,
  };
}
/** The sky's thread says which universes it has made lately, and whether by a table. */
export function tablesMade(list: readonly Made[]): void {
  made = list;
}

/** Tells the card WHAT IS REAL whether it may speak of a true map now; and the corner's line, or null where there is to be none. */
export function trueMapWords(): string | null {
  const { n } = placeNow(sky);
  TRUE_MAP.here = (made ?? madeLately()).find((one) => one.n === n)?.by ?? files.has(n);
  if (!byAddress) return null;
  const where = 'GALAXIES, HOLES AND THREADS WHERE GRAVITY BRINGS THEM · SINGLE SPECKS PAINTED ALONG THEM';
  const today = "THE PLACES OF TODAY'S MAP";
  if (way === 'now') return TRUE_MAP.here ? `TRUE MAP · UNIVERSE ${n}, ${n === trueMapRuns() ? 'THE ONE OF NOW' : 'NOT THE ONE OF NOW'} · ${where}` : hasOne(n) ? `TRUE MAP · NO TABLE FOR THIS UNIVERSE · ${today}` : `TRUE MAP · ONLY AT A CYCLE OF ${[...TABLED].sort((a, b) => a - b).join(' OR ')} MINUTES · ${today}`;
  if (TRUE_MAP.here) return `TRUE MAP · UNIVERSE ${n}, ONE OF THREE KEPT FOR LOOKING, NOT THE HOUR'S · ${where}`;
  return files.size > 0 ? "TRUE MAP · THE KEPT UNIVERSE IS OVER, THIS ONE HAS THE PLACES OF TODAY'S MAP · OPEN THE PAGE AGAIN TO SEE IT ONCE MORE" : `TRUE MAP · NO TABLE HERE · ${today}`;
}
