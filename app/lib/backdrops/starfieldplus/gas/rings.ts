/**
 * INTO A GAS WORLD, the near clouds on the page: rings of them (`near.ts`), each worked out by two helper threads that share it (`ring-hand.ts`), for the place where the camera WILL be when
 * it is shown: how the wheel's way goes on is known, the rest goes on as it went. So what is shown is looked up as good as straight, and one ring simply takes the last one's place, as one
 * picture does another's. Where there is no helper the page makes them, half as fine both ways; under reduced motion each picture has its own, at once.
 */
import { type NearSight, type Ring, type Stretch, STRETCH_BYTES, begin, column, endRow, ringRound, stretch, stretchIn, topRow } from './near';
import type { AirCopy } from './hand';
import type { RingAsked, RingMade, RingWorld } from './ring-hand';
import type { RowsAsked, RowsMade } from './rows-hand';
import type { Skin } from './skin';
import { streets } from './streets';
import { HEARD } from '../zoomfx';
import { DEEP } from './way';

/** Where a thread is started from (`ring-boot.ts` fills it in; a check or a film puts its own there). */
export const ringThread: { start: (() => Worker) | null } = { start: null };
/** (`lag` and `fine` begin as fractions: begun as whole numbers, the drawer's quick code was thrown away in every picture from the first ring on, a dozen running.)
 * What the last picture had of it (for the checks, and for whoever shares the page's time with it): columns made on the page; how old the ring shown is, in steps; rings come in all. */
export const RING = { columns: 0.5, made: 0, turns: 0, late: 0.5, lag: 0.5, fine: 0.5 };

/** What is in view: the net's columns (at the picture's own fineness, counted from north) and tangents. `now`: the clock, in steps of a sixtieth; `later`: how high the camera will be so many steps on. */
export type InView = { from: number; to: number; highest: number; lowest: number; now?: number; later?: (steps: number) => number; still: boolean };

const NO_CELLS: Stretch = stretchIn(new ArrayBuffer(0), 0);
// (No whole numbers where a ring has none: with them it was another kind of thing to the browser, and the first ring there was threw the drawer's quick code away.)
const NO_RING: Ring = { of: null, focal: 1.5, round: 64, height: 0.5, x: 0.5, y: 0.5, c0: 0, cols: 0, cut: 0, r0: 0, r1: 0, a: NO_CELLS, b: NO_CELLS };
/** A ring that is asked for, or here: for which moment, how fine, from which light. */
type Job = { ring: Ring; at: number; fine: number; light: NearSight; asked: number; depth: number; rooms: ArrayBuffer[]; ids: [number, number]; left: number; ms: number };
let shown: Job | null = null;
export const ringShown = (): Readonly<Ring> => shown?.ring ?? NO_RING;

/** From over the highest towers nothing near stands higher than this tangent. */
export const tallest = (height: number): number => (height > DEEP * 2 ? (DEEP * 2 - height) / (DEEP * 17) : Infinity);

let jobs: Job[] = [], here: Job[] = [], last: Job | null = null, id = 0;
/** Buffers given back, for the next to be put in. */
const spare: ArrayBuffer[] = [];
/** How the view went on, a step: the camera's place, and the edges of what is in view. */
const WENT = { of: null as Skin | null, now: -1, x: 0, y: 0, from: 0, to: 0, highest: 0, lowest: 0, dx: 0, dy: 0, df: 0, dt: 0, dh: 0, dl: 0, steps: 1 };
function going(s: NearSight, v: InView, now: number): void {
  const w = WENT, steps = now - w.now, round = ringRound(s.focal);
  if (steps === 0 && w.of === s.skin) return;
  if (w.of === s.skin && steps > 0 && steps <= 12 && Math.abs(s.x - w.x) < 4) {
    const turn = Math.round((v.from - w.from) / round) * round, half = (was: number, is: number): number => was + (is / steps - was) * 0.7;
    w.dx = half(w.dx, s.x - w.x); w.dy = half(w.dy, s.y - w.y); w.df = half(w.df, v.from - w.from - turn); w.dt = half(w.dt, v.to - w.to - turn); w.dh = half(w.dh, v.highest - w.highest); w.dl = half(w.dl, v.lowest - w.lowest);
    w.steps = steps;
  } else w.dx = w.dy = w.df = w.dt = w.dh = w.dl = 0;
  Object.assign(w, { of: s.skin, now, x: s.x, y: s.y, from: v.from, to: v.to, highest: v.highest, lowest: v.lowest });
}

/** How far off the nearest clouds are (radii), from a height; and how many cells they go by between two places. */
const nearest = (height: number): number => Math.max(0.42 * DEEP, height - 0.5 * DEEP);
const goneBy = (s: NearSight, height: number, x: number, y: number, h2: number, x2: number, y2: number): number =>
  (s.focal * (Math.abs(height - h2) + Math.hypot((x - x2) / s.perEast, (y - y2) / s.perNorth))) / nearest(Math.min(height, h2));
/** How far the ring shown has to be bent for a place: cells, for the nearest clouds; and how far off those are. (Said here, not handed back in a list: a new one each time was now of one kind to the browser, now of another.) */
export const BENT_BY = new Float64Array(2);
export function bentBy(height: number, x: number, y: number, perEast: number, perNorth: number): void {
  const it = ringShown(), least = nearest(Math.min(height, it.height));
  BENT_BY[0] = (it.focal * (Math.abs(height - it.height) + Math.hypot((x - it.x) / perEast, (y - it.y) / perNorth))) / least; BENT_BY[1] = least;
}
/** A ring for the view `steps` on, `fine` of the picture's own fineness. */
function planned(s: NearSight, v: InView, now: number, steps: number, fine: number): Job {
  const w = WENT, focal = s.focal * fine, round = ringRound(focal), per = round / ringRound(s.focal), on = Math.min(steps, 12);
  const height = v.later === undefined ? s.height : v.later(steps), x = s.x + w.dx * on, y = s.y + w.dy * on;
  // (Room on every side for one picture's going by: it may be shown one too early or too late.)
  const next = v.later === undefined ? height : v.later(steps + w.steps), room = 5 + Math.min(48, goneBy(s, height, x, y, next, x + w.dx * w.steps, y + w.dy * w.steps)) * fine;
  let c0 = Math.floor((Math.min(v.from, v.from + w.df * on)) * per - room), c1 = Math.ceil(Math.max(v.to, v.to + w.dt * on) * per + room);
  if (c1 - c0 + 1 > round) { c0 = Math.floor(v.from * per); c1 = c0 + round - 1; }
  const lowest = Math.min(v.lowest, v.lowest + w.dl * on), highest = Math.max(lowest + 0.05, Math.min(Math.max(v.highest, v.highest + w.dh * on), tallest(height) + 0.02));
  const r0 = Math.max(0, topRow(focal, highest) - Math.round(room)), r1 = endRow(focal, lowest - room / focal), cols = c1 - c0 + 1;
  // (Whole numbers said as such: a ring where one of them was kept as a fraction was another kind of thing to the browser.)
  return { ring: { of: s.skin, focal, round: round | 0, height, x, y, c0: c0 | 0, cols: cols | 0, cut: cols >> 1, r0: r0 | 0, r1: Math.max(r1, r0 + 1) | 0, a: NO_CELLS, b: NO_CELLS }, at: now + steps, fine, light: s.comes === undefined || s.comes >= 1 ? s : { ...s, comes: Math.min(1, s.comes + steps * (s.comesIn ?? 0)) }, asked: now, depth: 0, rooms: [], ids: [0, 0], left: 2, ms: 0 };
}
const sightOf = (job: Job): NearSight => ({ ...job.light, focal: job.ring.focal, sees: job.light.focal, height: job.ring.height, x: job.ring.x, y: job.ring.y });
/** Whether what is in view then is wanted anew: another place, other light, or finer. */
function wanted(job: Job, before: Job | null, s: NearSight, goes = 0.6): boolean {
  if (before === null || before.ring.of !== s.skin || before.light.focal !== s.focal) return true;
  const a = job.ring, b = before.ring, l = before.light;
  if (Math.abs((l.comes ?? 1) - (job.light.comes ?? 1)) > 0.02 || before.fine < job.fine || goneBy(s, a.height, a.x, a.y, b.height, b.x, b.y) > goes) return true;
  if (l.look !== s.look || l.black.some((c, n) => c !== s.black[n]) || Math.abs(l.day - s.day) > 0.004 || Math.abs(l.sunUp - s.sunUp) + Math.abs(l.sunE - s.sunE) + Math.abs(l.sunN - s.sunN) > 0.006 || l.sun.some((c, n) => Math.abs(c - s.sun[n]) > 0.004)) return true;
  // (Does the one before hold what is in view then? By its own middle: the compass goes round.)
  const k = b.round / a.round, lap = Math.round((a.c0 * k - b.c0) / b.round) * b.round, spare = 3 * k;
  return (b.cols < b.round && (a.c0 * k - lap + spare < b.c0 - 1 || (a.c0 + a.cols) * k - lap - spare > b.c0 + b.cols + 1)) || a.r0 * k + spare < b.r0 - 1 || a.r1 * k - spare > b.r1 + 1;
}
function show(job: Job): void {
  if (shown !== null && shown !== job) for (const room of shown.rooms) if (spare.length < 8) spare.push(room);
  shown = job; RING.turns += 1; RING.columns = job.ring.cols;
}

/**
 * Sees to it that there is a ring for what is in view, and that the next ones are on their way.
 */
export function tendRing(s: NearSight, v: InView): void {
  RING.made = 0;
  if (v.still || v.now === undefined) {
    // (At once, for this very place.)
    const job = atOnce(s, v, 0, 1);
    own = null; last = null; forget(); show(job); RING.late = 0; RING.fine = 1;
    return;
  }
  const { now } = v;
  going(s, v, now);
  for (const job of arrived.splice(0)) if (job.depth < LAG.length) LAG[job.depth] += (now - job.asked - LAG[job.depth]) * 0.2;
  [RING.lag] = LAG;
  if (shown !== null && (shown.ring.of !== s.skin || shown.light.focal !== s.focal)) { shown = null; forget(); last = null; }
  // (Left long ago, or by a leap: it says nothing of this place.)
  if (shown !== null && goneBy(s, s.height, s.x, s.y, shown.ring.height, shown.ring.x, shown.ring.y) > 90) { give(shown); shown = null; }
  // Of those that are here the one seen from nearest to this very place and moment; what was asked for before it goes.
  let best = shown, least = Infinity;
  for (const job of shown === null ? here : [shown, ...here]) { const off = goneBy(s, s.height, s.x, s.y, job.ring.height, job.ring.x, job.ring.y) + Math.abs(job.at - now) * 0.2; if (off <= least) [best, least] = [job, off]; }
  if (best !== null && best !== shown) { const before = best.ids[0]; here = here.filter((job) => job !== best && (job.ids[0] > before || give(job))); show(best); }
  RING.late = shown === null ? 0 : now - shown.at; RING.fine = shown?.fine ?? 1;
  const two = helpers();
  if (two === null) return onPage(s, v, now);
  own = null;
  // (The hand has turned the wheel, and what is on its way is for another place: a quick one after it.)
  const off = last === null ? 0 : goneBy(s, last.ring.height, last.ring.x, last.ring.y, v.later?.(Math.max(0, last.at - now)) ?? s.height, last.ring.x, last.ring.y);
  // (While much goes by, one for every picture to come, as far ahead as the wheel is known.)
  for (let n = 0; n < 2 && jobs.length < 4; n += 1) if (!ask(two, s, v, now, off > 4)) break;
}
const give = (job: Job): boolean => { for (const room of job.rooms) if (spare.length < 8) spare.push(room); return false; };
/** Lets go of all that is asked for and not yet shown. */
function forget(): void { for (const job of here) give(job); here = []; for (const job of jobs) job.at = -Infinity; }
function fitting(bytes: number): ArrayBuffer | null {
  const n = spare.findIndex((room) => room.byteLength >= bytes);
  return n < 0 ? (spare.shift(), null) : spare.splice(n, 1)[0];
}

/* ------------------------------------------------------------------ THE HELPERS */

/** `one`: only one of the two threads makes rings now, both halves (`live.ts`: the air is growing on a third, and with all of them at work beside it the page's own thread is held up). `rough`: each ring half as fine, as in haste (`ahead.ts`). */
export const LEAN = { one: false, rough: false };
type Helper = { worker: Worker; world: number; /** Whether it has the curls and the streets, the same for every world. */ knows: boolean };
let team: Helper[] = [], fetching = false, failed = 0, idle: ReturnType<typeof setTimeout> | null = null;
const IDLE_MS = 60_000;
/** How far ahead rings are asked for at most (steps: a little farther than the wheel is known, `HEARD`), and how much of a picture's time a ring may take of each thread. */
const KNOWN = HEARD + 3, KEEPS_UP = 0.8;
/** How long a ring takes to come (steps), as the first asked for and as the second in line; and how long a cell of it does (nanoseconds, of one helper). */
const LAG = [3, 4], COSTS = { cell: 160 };
const worlds = new WeakMap<Skin, number>();
let many = 0;
const worldOf = (skin: Skin): number => { let n = worlds.get(skin); if (n === undefined) worlds.set(skin, (n = many += 1)); return n; };
/** The two threads, started if they can be; else null. */
function helpers(upTo = 2): Helper[] | null {
  if (failed >= 2) return null;
  if (ringThread.start === null) {
    if (typeof Worker === 'undefined' || fetching) return null;
    fetching = true;
    void import('./ring-boot').catch(() => void (failed = 2));
    return null;
  }
  try {
    while (team.length < upTo) {
      const worker = ringThread.start(), n = team.length;
      worker.onmessage = (e: MessageEvent<RingMade | RowsMade>) => ('levels' in e.data ? rowsTo?.(e.data) : came(n, e.data));
      worker.onerror = (e: ErrorEvent) => { e.preventDefault?.(); lost(); };
      team.push({ worker, world: 0, knows: false });
    }
  } catch { lost(); return null; }
  return team;
}
/** Ends the threads (nobody has been near a cloud for a while; or a check says so). */
export function endRings(): void {
  for (const { worker } of team) { worker.onmessage = null; worker.onerror = null; worker.terminate(); }
  team = []; jobs = [];
  rowsTo?.(null); rowsTo = null;
  if (idle !== null) clearTimeout(idle);
  idle = null;
}
function lost(): void { failed += 1; endRings(); }
function rest(): void {
  if (idle !== null) clearTimeout(idle);
  idle = setTimeout(endRings, IDLE_MS);
  (idle as { unref?: () => void }).unref?.();
}
/** A world's air for each thread, as the thread that grew it made them (`hand.ts`): handed on whole, for nothing. Gone, or for a thread begun anew, they are copied here. */
export const copiesOf = new WeakMap<Skin, AirCopy[]>();
/** The threads are started and told the world, one a picture (it is some megabytes): at the latest on the way down, well over its clouds. Whether both knew it already. */
export function tellRings(skin: Skin): boolean {
  // (Started one at a time as well: a thread waking takes a processor most of a second.)
  const mine = worldOf(skin), known = team.filter((helper) => helper.world === mine).length, two = helpers(Math.min(2, known + 1));
  if (two === null) return false;
  const one = two.find((helper) => helper.world !== mine);
  if (one === undefined) return two.length >= 2;
  tell(one, skin); rest();
  return false;
}
/** Whether there will never be any. */
export const noRings = (): boolean => failed >= 2 || (ringThread.start === null && typeof Worker === 'undefined');
/** Nobody looks at this world any more: no ring of it is kept, shown or waited for. */
export function leaveRings(skin: Skin): void {
  if (WENT.of !== skin) return;
  forget(); shown = null; last = null; own = null; WENT.of = null;
}
let rowsTo: ((made: RowsMade | null) => void) | null = null;
/** Asks the second thread for rows of the page's windows (`rows.ts`; one asking at a time), `begins`: from none. `to` gets them, or null when the threads end. False: it can't be asked, it doesn't know this world (yet). */
export function askRows(skin: Skin, said: Omit<RowsAsked, 'world'>, begins: boolean, to: (made: RowsMade | null) => void): boolean {
  const helper = team[1];
  if (helper === undefined || helper.world !== worldOf(skin)) return false;
  rowsTo = to;
  helper.worker.postMessage({ ...said, begins, world: helper.world }, said.room === null ? [] : [said.room]);
  rest();
  return true;
}
function tell(helper: Helper, skin: Skin): void {
  helper.world = worldOf(skin);
  const copy = copiesOf.get(skin)?.pop(), said: RingWorld = { world: helper.world, air: copy === undefined ? skin.air : { ...skin.air, cells: copy.cells }, whole: copy?.whole ?? skin.levels[0].cells, ...(helper.knows ? {} : { curls: skin.curls, streets: streets() }) };
  helper.knows = true;
  helper.worker.postMessage(said, copy === undefined ? [] : [copy.cells.buffer as ArrayBuffer, copy.whole.buffer as ArrayBuffer]);
}
function ask(two: Helper[], s: NearSight, v: InView, now: number, hurry: boolean): boolean {
  const depth = jobs.length, picture = WENT.steps, soon = Math.max(1, Math.round(LAG[Math.min(1, depth)] / picture)) * picture;
  // (In turn: the picture after the one asked for last, unless that is too soon to be made.)
  let lag = hurry || last === null || last.at === -Infinity ? soon : Math.max(soon, Math.min(last.at - now + picture, KNOWN));
  // (It hangs still yet, but the wheel has been turned: the first moment of those known that is another place than the last ring's.)
  if (!hurry) while (lag + picture <= KNOWN && !wanted(planned(s, v, now, lag, 1), last, s)) lag += picture;
  // While much goes by, a ring a picture, and as fine as that allows; else as fine as the picture is.
  let job = planned(s, v, now, lag, 1);
  const by = v.later === undefined ? 0 : goneBy(s, job.ring.height, job.ring.x, job.ring.y, v.later(lag + picture), job.ring.x + WENT.dx * picture, job.ring.y + WENT.dy * picture);
  const costs = (job.ring.cols * (job.ring.r1 - job.ring.r0) * COSTS.cell) / 2e6, may = hurry ? 1 : by > 3 ? (picture * 1000 * KEEPS_UP) / 60 : 90;
  // (Two at once, or more than two on their way, only while each picture needs its own.)
  if (by <= 3 && !hurry && jobs.length >= 2) return false;
  if (LEAN.rough) job = planned(s, v, now, lag, 0.5);
  else if (costs > may) job = planned(s, v, now, lag, Math.max(0.5, Math.floor(Math.sqrt(may / costs) * 8) / 8));
  if (!wanted(job, last, s)) return false;
  const { ring } = job, { skin, ...sight } = sightOf(job), rows = ring.r1 - ring.r0;
  job.depth = depth;
  for (const [n, its] of two.entries()) {
    const helper = LEAN.one ? two[0] : its;
    if (helper.world !== worldOf(skin)) tell(helper, skin);
    const wide = n === 0 ? ring.cut : ring.cols - ring.cut, room = fitting(wide * rows * STRETCH_BYTES);
    job.ids[n] = id += 1;
    helper.worker.postMessage({ id, world: helper.world, sight, c0: n === 0 ? ring.c0 : ring.c0 + ring.cut, many: wide, r0: ring.r0, r1: ring.r1, room } satisfies RingAsked, room === null ? [] : [room]);
  }
  jobs.push(job); last = job;
  rest();
  return true;
}
function came(n: number, made: RingMade): void {
  // (Which half it is its number says: one thread may have made both.)
  const job = jobs.find((one) => one.ids.includes(made.id));
  if (job === undefined) return;
  const { ring } = job, half = job.ids[0] === made.id ? 0 : 1, cells = (half === 0 ? ring.cut : ring.cols - ring.cut) * (ring.r1 - ring.r0);
  if (made.room === null) { jobs = jobs.filter((one) => one !== job); team[n].world = 0; last = null; return; }
  if (half === 0) ring.a = stretchIn(made.room, cells); else ring.b = stretchIn(made.room, cells);
  job.rooms.push(made.room); job.ms = Math.max(job.ms, made.ms); job.left -= 1;
  if (job.left > 0) return;
  jobs = jobs.filter((one) => one !== job);
  COSTS.cell += ((job.ms * 2e6) / Math.max(1, ring.cols * (ring.r1 - ring.r0)) - COSTS.cell) * 0.15;
  if (job.at === -Infinity || ring.of !== WENT.of) return void give(job);
  here.push(job); arrived.push(job);
}
const arrived: Job[] = [];

/* ------------------------------------------------------------------ ON THE PAGE */

let own: { job: Job; n: number } | null = null;
/** A ring of one stretch, its room laid ready. */
function alone(job: Job): Job {
  const { ring } = job, n = ring.cols * (ring.r1 - ring.r0), room = fitting(n * STRETCH_BYTES) ?? new ArrayBuffer(n * STRETCH_BYTES);
  ring.cut = ring.cols; ring.a = stretchIn(room, n); job.rooms.push(room);
  return job;
}
function atOnce(s: NearSight, v: InView, now: number, fine: number): Job {
  const job = alone(planned(s, v, now, 0, fine)), { ring } = job;
  ring.height = s.height;
  stretch(sightOf(job), ring.c0, ring.cols, ring.r0, ring.r1, ring.a);
  own = null;
  return job;
}
/** In how many pictures the page makes a whole one. */
const FRESH = 24;
/** Without helpers: while one moves a ring half as fine both ways, at once, as often as the last would have to be bent by more than some cells; at rest a whole one, some columns a picture. */
function onPage(s: NearSight, v: InView, now: number): void {
  if (wanted(planned(s, v, now, 0, 0.5), shown, s, 3)) { last = atOnce(s, v, now, 0.5); RING.made = last.ring.cols; RING.late = 0; RING.fine = 0.5; return show(last); }
  if (own === null) {
    const job = planned(s, v, now, FRESH * WENT.steps, 1);
    // (Only for where one comes to rest: it would be left before it is done.)
    if (goneBy(s, s.height, s.x, s.y, job.ring.height, job.ring.x, job.ring.y) > 3 || !wanted(job, shown, s)) return;
    alone(job); last = job;
    begin(sightOf(job), job.ring.c0, job.ring.cols, job.ring.r0, job.ring.r1, job.ring.a);
    own = { job, n: 0 };
  }
  const { job } = own, { ring } = job;
  for (const to = Math.min(ring.cols, own.n + Math.ceil(ring.cols / FRESH)); own.n < to; own.n += 1) { column(own.n); RING.made += 1; }
  if (own.n >= ring.cols) { here.push(job); own = null; }
}
