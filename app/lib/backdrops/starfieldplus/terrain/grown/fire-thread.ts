/**
 * FIRE AND TIME, step 2: the land's past worked out in one helper thread, while one is still on the way down: the country under the view first, then those
 * about it, the nearest first. The page asks (`look`, every picture: it costs next to nothing) and reads (`ground`): for each country every fire that still
 * tells at any moment of a span of time about now, each with its cells and the step each caught. So any moment of that span, forwards or back, is the page's
 * own to lay out (`fire-past.ts` `groundAt`), and a fire is always there before it begins: none ever starts late.
 *
 * HOW HARD IT WORKS. A busy helper slows its page on a small machine. So: nothing at all while the view moves fast, or from far out; the country under
 * the view without a rest; everything after that a third of the time; and once all is there it sleeps, with no timer running.
 *
 * As in `bake-thread.ts`, `new Worker` isn't here (the checks load this file in Node) but in `fire-boot.ts`, and that is loaded only with the switch on.
 * No helper, or one that fails: no scars are drawn, and nothing else is different.
 */
import { faceOf, facePoint, FA } from '../tiles';
import type { World } from '../planet';
import type { RiverNet } from '../rivers';
import { COUNTRIES, about, countryOf, ticks } from './fire';
import { canBurn, grownLand, grownSkies } from './fire-land';
import { Past, TELLS, type Told } from './fire-past';

/* ------------------------------------------------------------------ the messages */

export type ToPast =
  | { type: 'world'; epoch: number; world: World; net: RiverNet }
  /** What is wanted now, all of it, in order: countries, and the span of moments (steps) each must be good for; `now`: how many of them can't wait. An empty list: rest. */
  | { type: 'want'; epoch: number; countries: number[]; now: number; from: number; to: number };
export type FromPast =
  | { type: 'told'; epoch: number; country: number; from: number; to: number; fires: Told[] }
  | { type: 'failed' };

/* ------------------------------------------------------------------ the helper's side */

/** Milliseconds of work without a break, and how much longer than it worked it rests once the first country is there. */
const SLICE_MS = 6;
const REST = 2;

/**
 * The helper: hand it messages; it posts its answers, and works in slices through `later`, so a new wish is heard between two fires.
 */
export function makePastHelper(post: (msg: FromPast, transfer: ArrayBuffer[]) => void, now: () => number = () => performance.now(), later: (fn: () => void, ms: number) => void = (fn, ms) => void setTimeout(fn, ms)): (msg: ToPast) => void {
  let past: Past | null = null;
  let epoch = 0;
  let want: Extract<ToPast, { type: 'want' }> | null = null;
  /** What of the last wish is answered. */
  let had = new Set<number>();
  let doing: { country: number; from: number; to: number; steps: Generator<undefined, Told[]> } | null = null;
  let waiting = false;

  const next = (): void => {
    doing = null;
    if (past === null || want === null) return;
    for (const country of want.countries) {
      if (had.has(country)) continue;
      doing = { country, from: want.from, to: want.to, steps: past.told(country, want.from - TELLS, want.to) };
      return;
    }
  };
  const work = (): void => {
    waiting = false;
    try {
      const start = now();
      while (now() - start < SLICE_MS) {
        if (doing === null) next();
        if (doing === null) return;
        const step = doing.steps.next();
        if (step.done !== true) continue;
        const { country, from, to } = doing;
        if (want !== null && from <= want.from && to >= want.to) had.add(country);
        doing = null;
        // (Copies: the helper keeps its own.)
        const fires = step.value.map((f) => ({ ...f, cells: f.cells.slice(), steps: f.steps.slice() }));
        post({ type: 'told', epoch, country, from, to, fires }, fires.flatMap((f) => [f.cells.buffer as ArrayBuffer, f.steps.buffer as ArrayBuffer]));
      }
      go(want !== null && had.size < want.now ? 0 : (now() - start) * REST);
    } catch {
      past = null;
      want = null;
      post({ type: 'failed' }, []);
    }
  };
  const go = (ms: number): void => {
    if (waiting) return;
    waiting = true;
    later(work, ms);
  };
  return (msg) => {
    if (msg.type === 'world') {
      epoch = msg.epoch;
      past = new Past(grownLand(msg.world, msg.net), grownSkies(msg.world));
      doing = null;
      want = null;
      return;
    }
    if (msg.epoch !== epoch) return;
    want = msg;
    had = new Set();
    // (What is under way is dropped: every fire it has worked out is kept, so nothing is done twice.)
    next();
    if (doing !== null) go(0);
  };
}

/* ------------------------------------------------------------------ the page's side */

/** From this high (radii over the ground) nothing is asked for; from here down only the country under the view and those about it; from here down all in view. */
const FROM_HIGH = 2;
const FROM_LOW = 0.2;
const FEW = 9;
const MANY = 32;
/** The view moves fast from here (radians of ground a second), and is still again when it has been slower for so long (seconds). */
const FAST = 0.06;
const SETTLES = 0.25;
/** How far about now each country is asked for (world seconds): behind, and ahead; asked again when less than AGAIN is left. A faster time looks farther. */
const BEHIND = 30;
const AHEAD = 90;
const AGAIN = 30;
const AHEAD_REAL = 12;
const AHEAD_MOST = 1500;
/** The page looks at what it wants this often (seconds), and lets the helper end when nobody has looked for so long (milliseconds). */
const EACH = 0.2;
const IDLE_MS = 10_000;
/** Countries kept on the page. */
const KEPT = 160;

export type Kept = { from: number; to: number; fires: Told[] };
export type FirePast = {
  /** Every picture: the world and its baked rivers, where the view stands (planet's frame, radii from its middle), world time (seconds) and the real clock (seconds). */
  look(w: World, net: RiverNet, x: number, y: number, z: number, time: number, real: number): void;
  /** What is known of a country (null: nothing yet: its woods stand old until it is). `at` in steps (`ticks`): null too if that moment isn't in it. */
  ground(country: number, at: number): Kept | null;
  /** Counts up with every answer, so that a picture knows when to look again. */
  readonly changes: number;
  /** Whether a helper runs now. */
  live(): boolean;
  end(): void;
};

const M = new Float64Array(3);
/** The countries about one, the nearest first, by the angle between their middles: itself, then rings. */
export function ringsAbout(country: number, many: number): number[] {
  const middle = (c: number): [number, number, number] => {
    facePoint(c >> 12, ((c & 63) * 2 + 1) / COUNTRIES - 1, (((c >> 6) & 63) * 2 + 1) / COUNTRIES - 1, M);
    return [M[0], M[1], M[2]];
  };
  const [x, y, z] = middle(country);
  const near = new Map<number, number>([[country, 2]]);
  let edge = [country];
  while (near.size < many * 2) {
    const next: number[] = [];
    for (const from of edge) for (const c of about(from)) {
      if (near.has(c)) continue;
      const m = middle(c);
      near.set(c, m[0] * x + m[1] * y + m[2] * z);
      next.push(c);
    }
    edge = next;
  }
  return [...near].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, many).map(([c]) => c);
}

export function createFirePast(start: () => Worker): FirePast {
  let worker: Worker | null = null;
  let failed = false;
  let epoch = 0;
  let world: World | null = null;
  let net: RiverNet | null = null;
  const kept = new Map<number, Kept>();
  let changes = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  // Where it stood and when, for how fast it moves and how fast time runs.
  const was = { x: 0, y: 0, z: 0, time: 0, real: -Infinity, looked: -Infinity, fast: -Infinity, pace: 1 };
  let asked: { countries: number[]; from: number; to: number } = { countries: [], from: 0, to: 0 };
  let rings: { country: number; many: number; all: number[] } = { country: -1, many: 0, all: [] };

  const end = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    if (worker !== null) {
      worker.onmessage = null;
      worker.onerror = (e: ErrorEvent) => e.preventDefault?.();
      worker.terminate();
    }
    worker = null;
    epoch += 1;
    asked = { countries: [], from: 0, to: 0 };
  };
  const fail = (): void => {
    end();
    failed = true;
  };
  const hear = (msg: FromPast): void => {
    if (msg.type === 'failed') return fail();
    if (msg.epoch !== epoch) return;
    kept.delete(msg.country);
    kept.set(msg.country, { from: msg.from, to: msg.to, fires: msg.fires });
    if (kept.size > KEPT) kept.delete(kept.keys().next().value as number);
    changes += 1;
  };
  const touch = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(end, IDLE_MS);
    (timer as { unref?: () => void }).unref?.();
  };
  const bind = (w: World, rivers: RiverNet): boolean => {
    if (worker !== null && world === w && net === rivers) return true;
    try {
      if (worker === null) {
        worker = start();
        worker.onmessage = (e: MessageEvent<FromPast>) => hear(e.data);
        worker.onerror = (e: ErrorEvent) => {
          e.preventDefault?.();
          fail();
        };
        worker.onmessageerror = () => fail();
      }
      epoch += 1;
      // (The same world again after a rest: what was told of it still holds, or its scars would go out and come back.)
      if (world !== w || net !== rivers) {
        kept.clear();
        changes += 1;
      }
      world = w;
      net = rivers;
      asked = { countries: [], from: 0, to: 0 };
      worker.postMessage({ type: 'world', epoch, world: w, net: rivers } satisfies ToPast);
      return true;
    } catch {
      fail();
      return false;
    }
  };
  const ask = (countries: number[], from: number, to: number): void => {
    asked = { countries, from, to };
    const held = (c: number): boolean => {
      const got = kept.get(c);
      return got !== undefined && got.from <= from && got.to >= to;
    };
    const missing = countries.filter((c) => !held(c));
    // (The country under the view can't wait if nothing at all is known of it for now.)
    const now = missing.length > 0 && missing[0] === countries[0] && !kept.has(missing[0]) ? 1 : 0;
    try {
      worker?.postMessage({ type: 'want', epoch, countries: missing, now, from, to } satisfies ToPast);
    } catch {
      fail();
    }
  };

  return {
    look(w, rivers, x, y, z, time, real) {
      if (failed || !canBurn(w, rivers) || !rivers.baked) return;
      const far = Math.sqrt(x * x + y * y + z * z);
      const [ux, uy, uz] = [x / far, y / far, z / far];
      const gone = real - was.real;
      if (gone > 0) {
        const moved = Math.sqrt((ux - was.x) * (ux - was.x) + (uy - was.y) * (uy - was.y) + (uz - was.z) * (uz - was.z));
        if (gone < 1 && moved / gone > FAST) was.fast = real;
        // (How fast time runs, smoothed; a jump of it is no pace.)
        const pace = gone < 1 ? (time - was.time) / gone : 1;
        was.pace = Math.abs(pace) > 1000 ? 1 : was.pace + (pace - was.pace) * Math.min(1, gone * 4);
        [was.x, was.y, was.z, was.time, was.real] = [ux, uy, uz, time, real];
      }
      if (real - was.looked < EACH) return;
      was.looked = real;
      const high = far - 1;
      const still = real - was.fast >= SETTLES;
      if (high > FROM_HIGH || !still) {
        // Asked for nothing: what it is at it leaves.
        if (asked.countries.length > 0) ask([], 0, 0);
        if (worker !== null && high <= FROM_HIGH) touch();
        return;
      }
      if (!bind(w, rivers)) return;
      touch();
      faceOf(ux, uy, uz);
      const at = (v: number): number => Math.min(COUNTRIES - 1, Math.max(0, Math.floor(((v + 1) * COUNTRIES) / 2)));
      const country = countryOf(FA[0], at(FA[1]), at(FA[2]));
      const many = high > FROM_LOW ? FEW : MANY;
      if (rings.country !== country || rings.many !== many) rings = { country, many, all: ringsAbout(country, many) };
      // Asked again when the place is another, or when little of the span is left the way time runs.
      const more = Math.min(AHEAD_MOST, Math.max(AHEAD, Math.abs(was.pace) * AHEAD_REAL));
      const room = Math.min(AGAIN, more / 2);
      const back = was.pace < 0;
      const good = asked.countries === rings.all && asked.from <= ticks(time - (back ? room : 1)) && asked.to >= ticks(time + (back ? 1 : room));
      if (!good) ask(rings.all, ticks(time - (back ? more : BEHIND)), ticks(time + (back ? BEHIND : more)));
    },
    ground(country, at) {
      const got = kept.get(country);
      return got === undefined || at < got.from || at > got.to ? null : got;
    },
    get changes() {
      return changes;
    },
    live: () => worker !== null,
    end,
  };
}

/* ------------------------------------------------------------------ the seam */

/** The sky's one past, once `fire-boot.ts` has said how its helper starts (null: none, no scars). */
export const firePast: { now: FirePast | null } = { now: null };

export function registerFireThread(start: () => Worker): void {
  if (typeof Worker === 'undefined') return;
  const made = createFirePast(start);
  firePast.now = made;
  const g = globalThis as { addEventListener?: (type: string, fn: () => void) => void };
  g.addEventListener?.('pagehide', () => made.end());
}
