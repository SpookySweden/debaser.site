import type { ClothIndex } from './cloth-file';
import { cardGood } from './cloth-card';
import { ClothLive, openStart, type By } from './cloth-live';
import { ClothPace } from './cloth-pace';
import type { PostAsked, PostSent } from './cloth-post';

/**
 * THE APPROACH on a thread of its own: draws into the page's canvas, by the card or by the floor, as the hand tells it. The page
 * (`app/components/omega/Approach.tsx`) only passes on the wheel and the drag.
 */
export type ClothAsked =
  | { kind: 'open'; canvas: OffscreenCanvas; base: string; post: MessagePort; cells: number; high: number; by: By | null }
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
  | { kind: 'open'; by: By; why: string }
  | { kind: 'failed'; why: string }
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
const pace = new ClothPace();
const tell: { between: number[]; card: number[]; took: number[]; missing: number[]; pieces: number[] } = { between: [], card: [], took: [], missing: [], pieces: [] };
let came: (() => void) | null = null;
/** What the floor needs to begin anew, should the card be lost. */
let again: (() => Promise<void>) | null = null;

async function open(asked: Extract<ClothAsked, { kind: 'open' }>): Promise<void> {
  const get = async (name: string) => { const r = await fetch(`${asked.base}/${name}`); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r; };
  const [index, balls, start] = await Promise.all([get('cloth.json').then((r) => r.json() as Promise<ClothIndex>), get('blocks.bin').then((r) => r.arrayBuffer()), get('start.bin').then((r) => r.arrayBuffer())]);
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
  let why = '';
  const make = async (by: By) => {
    const made = new ClothLive(index, new Float32Array(balls), by === 'card' ? canvas : null, by, ask, by === 'card' ? undefined : 31 * 20);
    made.size(asked.cells, asked.high);
    made.begin(await openStart(index, new Uint8Array(start)));
    if (by === 'kernel' && canvas !== null) { paper = canvas.getContext('2d', { alpha: false }); canvas.width = asked.cells; canvas.height = asked.high; }
    live = made;
  };
  let by: By = asked.by ?? 'card';
  if (by === 'card') {
    why = asked.by === 'card' ? '' : cardGood();
    if (why !== '') by = 'kernel';
  }
  await make(by);
  // (A card that is taken away can't give its canvas back: the page is told, and begins anew on the floor.)
  again = by === 'card' ? async () => { live = null; scope.postMessage({ kind: 'failed', why: 'the graphics card was taken away' }); } : null;
  scope.postMessage({ kind: 'open', by, why });
  start_();
}

function start_(): void { if (!running && !resting && live !== null) { running = true; last = -1; beat = -1; moved = false; next(frame); } }

function frame(now: number): void {
  if (resting || live === null) { running = false; return; }
  if (live.lost) { running = false; void again?.(); return; }
  if (beat >= 0) pace.tick(now - beat);
  beat = now;
  if (last >= 0 && !pace.due(now - last)) { next(frame); return; }
  const seconds = last < 0 ? 0.016 : Math.min(0.1, (now - last) / 1000);
  const began = performance.now();
  const said = live.picture(seconds);
  const card = live.cardTook();
  pace.took(card);
  if (said !== null && moved) pace.came(now - last);
  moved = said !== null;
  if (said !== null) {
    if (paper !== null) paper.putImageData(new ImageData(live.read() as Uint8ClampedArray<ArrayBuffer>, width(), height()), 0, 0);
    if (tell.between.length < 20000) { tell.card.push(...card); if (last >= 0) { tell.between.push(now - last); tell.took.push(performance.now() - began); tell.missing.push(live.wantsTiles); tell.pieces.push(said.pieces); } }
  }
  last = now;
  next(frame);
}
let cells = 0;
let high = 0;
const width = () => cells;
const height = () => high;

scope.onmessage = (e) => {
  const asked = e.data;
  switch (asked.kind) {
    case 'open': cells = asked.cells; high = asked.high; open(asked).catch((err: unknown) => scope.postMessage({ kind: 'failed', why: err instanceof Error ? err.message : String(err) })); break;
    case 'size': cells = asked.cells; high = asked.high; live?.size(cells, high); if (paper !== null && canvas !== null) { canvas.width = cells; canvas.height = high; } break;
    case 'wheel': live?.hand.wheel(asked.by); break;
    case 'round': live?.hand.turn(asked.by); break;
    case 'press': live?.hand.press(asked.x, asked.y, asked.when); break;
    case 'drag': live?.hand.drag(asked.x, asked.y, asked.when); break;
    case 'release': live?.hand.release(asked.when); break;
    case 'rest': resting = asked.on; start_(); break;
    case 'near': if (live !== null) { live.near = asked.near; live.again(); } break;
    case 'still': void still(asked.second, asked.round); break;
    case 'split': void split(asked.seconds); break;
    case 'times': if (live !== null) scope.postMessage({ kind: 'times', between: tell.between.splice(0), took: tell.took.splice(0), card: tell.card.splice(0), missing: tell.missing.splice(0), pieces: tell.pieces.splice(0), second: live.hand.second, round: live.hand.round }); break;
  }
};

/** What each step takes at these seconds of the film (a bench's); then it runs on. */
async function split(seconds: number[]): Promise<void> {
  if (live === null) return;
  resting = true;
  const rows: { second: number; pieces: number; steps: [string, number][] }[] = [];
  for (const second of seconds) { const got = await live.still(second, 0, came_); rows.push({ second, pieces: got.said.pieces, steps: live.split(15) }); }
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
