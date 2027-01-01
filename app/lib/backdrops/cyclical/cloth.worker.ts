import { readAsItComes, type ClothIndex } from './cloth-file';
import { cardGood } from './cloth-card';
import { ClothCompute } from './cloth-compute';
import { ClothLive, openStart, type By } from './cloth-live';
import { ClothPace, QUICK } from './cloth-pace';
import type { PostAsked, PostSent } from './cloth-post';

/**
 * THE APPROACH on a thread of its own: draws into the page's canvas, by the card or by the floor (`ORDER`), as the hand tells it. The page
 * (`app/components/omega/Approach.tsx`) only passes on the wheel and the drag.
 */
export type ClothAsked =
  | { kind: 'open'; canvas: OffscreenCanvas; base: string; post: MessagePort; cells: number; high: number; /** This way and no other. */ by: By | null; /** Or: what comes after this one, which was taken away. */ after: By | null }
  | { kind: 'size'; cells: number; high: number }
  | { kind: 'wheel' | 'round'; by: number }
  | { kind: 'press' | 'drag'; x: number; y: number; when: number }
  | { kind: 'release'; when: number }
  | { kind: 'rest'; on: boolean }
  | { kind: 'near'; near: number }
  | { kind: 'still'; second: number; round: number }
  | { kind: 'split'; seconds: number[] }
  | { kind: 'times' };
export type ClothSaid =
  /** So much of the coarse web is here, from 0 to 1. */
  | { kind: 'coming'; part: number }
  | { kind: 'open'; by: By; why: string; /** What a picture took before the web was seen, in ms. */ first: number }
  | { kind: 'failed'; why: string }
  /** An even thirty isn't held at this size: larger dots, please. `seen`: found out under the visitor's hand, so worth keeping; before that it is asked anew at each visit. */
  | { kind: 'larger'; seen: boolean }
  | { kind: 'still'; second: number; round: number; px: Uint8Array | Uint8ClampedArray; cells: number; high: number; pieces: number; parts: number; galaxies: number }
  | { kind: 'split'; rows: { second: number; pieces: number; steps: [string, number][] }[] }
  /** Since asked last: from picture to picture, and what each took this thread, in ms. */
  | { kind: 'times'; between: number[]; took: number[]; card: number[]; missing: number[]; pieces: number[]; second: number; round: number };

const scope = self as unknown as { onmessage: ((e: MessageEvent<ClothAsked>) => void) | null; postMessage(said: ClothSaid): void; requestAnimationFrame?: (f: (t: number) => void) => number };
const next = (f: (t: number) => void) => { if (scope.requestAnimationFrame) scope.requestAnimationFrame(f); else setTimeout(() => f(performance.now()), 16); };

let live: ClothLive | null = null;
let post: MessagePort | null = null;
let canvas: OffscreenCanvas | null = null;
let paper: OffscreenCanvasRenderingContext2D | null = null;
let resting = false;
let running = false;
/** When the last web was made, when the screen last beat, and whether the last web moved. */
let last = -1;
let beat = -1;
let moved = false;
/**
 * Pictures don't queue up at the card: each that waits there answers the hand one picture later, though nothing stutters. At thirty the card
 * gets the next only when it is done with the last; at sixty one may wait behind it, for its word comes too late for the next beat. One that
 * is due and may not go yet is held back (`held`) and made the moment the card says it is done.
 */
let atCard = 0;
const full = () => atCard >= (pace.goal === QUICK ? 2 : 1);
let held = false;
/** A new size waits for the next picture, so that no empty one is shown. */
let sizes = false;
const pace = new ClothPace();
const tell: { between: number[]; card: number[]; took: number[]; missing: number[]; pieces: number[] } = { between: [], card: [], took: [], missing: [], pieces: [] };
let came: (() => void) | null = null;
/** The quickest first. */
const ORDER: readonly By[] = ['compute', 'card', 'kernel'];
/** So many tiles lie ready: by compute a tile takes 99 kB, by the card 165. */
const ROOM: Readonly<Record<By, number>> = { compute: 31 * 31, card: 31 * 31, kernel: 31 * 20 };
/** By compute, for a picture of more cells than this: under 1,600 a wide one round the rope is never whole. */
const WIDE = 90_000;
const WIDE_ROOM = 31 * 52;
const roomy = () => { if (cells * high > WIDE) live?.grow(WIDE_ROOM); };

async function open(asked: Extract<ClothAsked, { kind: 'open' }>): Promise<void> {
  const get = async (name: string) => { const r = await fetch(`${asked.base}/${name}`); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r; };
  const listed = get('cloth.json').then((r) => r.json() as Promise<ClothIndex>);
  let counted = -1;
  const tell = (part: number) => { const now = Math.floor(part * 100); if (now > counted) { counted = now; scope.postMessage({ kind: 'coming', part }); } };
  const [index, balls, start] = await Promise.all([listed, get('blocks.bin').then((r) => r.arrayBuffer()), get('start.bin').then((r) => readAsItComes(r, listed.then((i) => Math.max(...i.start.map((t) => t[4] + t[5]))), tell))]);
  post = asked.post;
  post.onmessage = (e: MessageEvent<PostSent>) => {
    const { name, tile, stars, failed } = e.data;
    if (tile) live?.arrived(name, tile);
    if (stars) live?.arrivedStars(name, stars);
    if (failed) setTimeout(() => live?.again(), 4200);
    came?.();
  };
  const from: PostAsked = { kind: 'from', base: asked.base };
  post.postMessage(from);
  const ask = (names: string[]) => { const want: PostAsked = { kind: 'want', names }; post?.postMessage(want); };
  canvas = asked.canvas;
  const whys: string[] = [];
  let by: By = 'kernel';
  let compute: ClothCompute | null = null;
  for (const one of asked.by !== null ? [asked.by] : ORDER.slice(asked.after === null ? 0 : ORDER.indexOf(asked.after) + 1)) {
    by = one;
    if (one === 'compute') {
      try { compute = await ClothCompute.make(index, asked.by !== null); compute.onto(canvas); break; } catch (err) { compute?.dispose(); compute = null; const why = err instanceof Error ? err.message : String(err); if (asked.by !== null) throw new Error(why); whys.push(why); }
    } else if (one === 'card') { const why = asked.by !== null ? '' : cardGood(); if (why === '') break; whys.push(why); }
  }
  const made = new ClothLive(index, new Float32Array(balls), compute ?? (by === 'card' ? canvas : null), by, ask, ROOM[by]);
  made.size(cells, high);
  made.begin(await openStart(index, start));
  made.size(cells, high);
  if (by === 'kernel') { paper = canvas.getContext('2d', { alpha: false }); canvas.width = cells; canvas.height = high; }
  pace.size(cells, high);
  live = made;
  const first = await before(made);
  if (first > HEAVY) { scope.postMessage({ kind: 'larger', seen: false }); await new Promise<void>((done) => { resized = done; setTimeout(done, 300); }); }
  roomy();
  settled = true;
  made.again(); // (by plain sums those pictures were never painted)
  scope.postMessage({ kind: 'open', by, why: whys.join('; '), first });
  start_();
}

/** A picture of the whole web that takes longer than this, before it is seen: by the rope, where it is dearest, an even thirty won't be held. (The slowest computer it is made for: 12 to 20, and there it isn't.) */
const HEAVY = 10;
let resized: (() => void) | null = null;
/** What a picture takes here. A strong card that still sleeps looks like a weak one, so one that seems heavy is asked up to three times, and the best counts; beyond all doubt, once. */
async function before(one: ClothLive): Promise<number> {
  let best = Infinity;
  for (let n = 0; n < 3; n += 1) { const now = await once(one); best = Math.min(best, now); if (best <= HEAVY || now > 3 * HEAVY) break; }
  return best;
}
/** In ms, once the card is awake (its first ones are slow): a dozen, or as many as half a second holds, but never the first alone. */
async function once(one: ClothLive): Promise<number> {
  const took: number[] = [];
  const began = performance.now();
  while (took.length < 3 || (took.length < 14 && performance.now() - began < 500)) { const t0 = performance.now(); one.again(); one.picture(0); await one.done()?.catch(() => undefined); took.push(performance.now() - t0); }
  const awake = took.slice(took.length >> 1).sort((a, b) => a - b);
  return awake[awake.length >> 1];
}

function start_(): void { if (!running && !resting && live !== null) { running = true; last = -1; beat = -1; moved = false; held = false; next(frame); } }

function frame(now: number): void {
  if (resting || live === null) { running = false; return; }
  // (A card that is taken away can't give its canvas back: the page is told, and begins anew with what comes after it.)
  if (live.lost) { running = false; live = null; scope.postMessage({ kind: 'failed', why: 'the graphics card was taken away' }); return; }
  if (beat >= 0) pace.tick(now - beat);
  beat = now;
  if (last < 0 || pace.due(now - last)) { if (full()) held = true; else make(now); }
  next(frame);
}

/** The card is done with a picture. */
function word(): void { atCard -= 1; if (held && !full() && running && !resting && live !== null && !live.lost) make(beat); }

/** Its first size is found: until then no room is made for a wide one. */
let settled = false;
function resize(): void { sizes = false; live?.size(cells, high); if (settled) roomy(); pace.size(cells, high); if (paper !== null && canvas !== null) { canvas.width = cells; canvas.height = high; } }

/** One picture, for this beat of the screen. */
function make(now: number): void {
  if (live === null) return;
  const late = held;
  held = false;
  if (sizes) resize();
  const seconds = last < 0 ? 0.016 : Math.min(0.1, (now - last) / 1000);
  const began = performance.now();
  const said = live.picture(seconds);
  const card = told ? live.cardTook() : NOTHING;
  if (said === null) pace.still(now); else if (moved) { const was = pace.tooFine; pace.came(now, now - last, late, live.wantsTiles > 0); if (pace.tooFine && !was) scope.postMessage({ kind: 'larger', seen: true }); }
  moved = said !== null;
  if (said !== null) {
    const done = live.done();
    if (done !== null) { atCard += 1; void done.then(word, word); }
    const painted = paper === null ? null : live.paint();
    if (painted !== null) paper?.putImageData(new ImageData(painted, cells, high), 0, 0);
    if (told && tell.between.length < 20000) { tell.card.push(...card); if (last >= 0) { tell.between.push(now - last); tell.took.push(performance.now() - began); tell.missing.push(live.wantsTiles); tell.pieces.push(said.pieces); } }
  }
  last = now;
}
let cells = 0;
let high = 0;
/** A bench has asked for times once: from then on they are kept. */
let told = false;
const NOTHING: number[] = [];

scope.onmessage = (e) => {
  const asked = e.data;
  switch (asked.kind) {
    case 'open': cells = asked.cells; high = asked.high; open(asked).catch((err: unknown) => scope.postMessage({ kind: 'failed', why: err instanceof Error ? err.message : String(err) })); break;
    case 'size': cells = asked.cells; high = asked.high; if (running) sizes = true; else resize(); resized?.(); break;
    case 'wheel': live?.hand.wheel(asked.by); break;
    case 'round': live?.hand.turn(asked.by); break;
    case 'press': live?.hand.press(asked.x, asked.y, asked.when); break;
    case 'drag': live?.hand.drag(asked.x, asked.y, asked.when); break;
    case 'release': live?.hand.release(asked.when); break;
    case 'rest': resting = asked.on; start_(); break;
    case 'near': if (live !== null) { live.near = asked.near; live.again(); } break;
    case 'still': void still(asked.second, asked.round); break;
    case 'split': void split(asked.seconds); break;
    case 'times': told = true; if (live !== null) scope.postMessage({ kind: 'times', between: tell.between.splice(0), took: tell.took.splice(0), card: tell.card.splice(0), missing: tell.missing.splice(0), pieces: tell.pieces.splice(0), second: live.hand.second, round: live.hand.round }); break;
  }
};

/** What each step takes at these seconds of the film (a bench's); then it runs on. */
async function split(seconds: number[]): Promise<void> {
  if (live === null) return;
  resting = true;
  const rows: { second: number; pieces: number; steps: [string, number][] }[] = [];
  for (const second of seconds) { const got = await live.still(second, 0, came_); rows.push({ second, pieces: got.said.pieces, steps: await live.split(15) }); }
  live.hand.put(0);
  live.again();
  resting = false;
  scope.postMessage({ kind: 'split', rows });
  start_();
}
/** Until the post has brought something, or half a second. */
const came_ = () => new Promise<void>((done) => { const limit = setTimeout(done, 500); came = () => { clearTimeout(limit); came = null; done(); }; });

/** A still, when all it asks for has come (checks and pictures). The running pictures wait meanwhile. */
async function still(second: number, round: number): Promise<void> {
  if (live === null) return;
  resting = true;
  try {
    const got = await live.still(second, round, came_);
    scope.postMessage({ kind: 'still', second, round, px: got.px.slice(), cells: got.cells, high: got.high, pieces: got.said.pieces, parts: got.said.parts, galaxies: got.said.galaxies });
  } catch (err) { scope.postMessage({ kind: 'failed', why: err instanceof Error ? err.message : String(err) }); }
}
