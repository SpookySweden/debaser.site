import { dye, mix, pixel, shade, type Engine, type EngineEnv, type Palette, type Reading } from '../engine';
import type { Values } from '../knobs';
import { bendSky, BIGGEST_DISC } from '../starfieldplus/lensing';
import { CYCLE_EPOCH, CYCLE_MINUTES, cycleAt, DISSOLVE_FROM, scaleAt, STILL_FROM } from './cycle';
import { advance, CYCLICAL_SEED, H, hash, makeCycle, newState, stateAt, W, type Cycle, type Detail, type HolePlaces, type RailState } from './rails';

/**
 * CYCLICAL OMEGA's picture (SPEC-starfield-2.md, push 2): the rails (`./rails.ts`) moved on by the real clock and drawn. The
 * goo (the dark matter, his "cosmic information goo") as faint dithered density per cell; the matter as dots whose colour is
 * what it has left and whose brightness is how hard it burns now (his "Both"); the black holes as black discs, the biggest
 * bending the dots behind them (STARFIELDPLUS's lens, reused, `../starfieldplus/lensing.ts`). Dots, density and light only:
 * nothing is a picture of anything (the art rule).
 *
 * The universe is one periodic sheet, W by H; the screen shows it filled edge to edge ("cover"), cropped the long way.
 */

/** The clock the picture reads (the checks pin it; the page and its thread read the real one). */
export const CYCLICAL_CLOCK = { now: (): number => Date.now() };

/**
 * One realm (SPEC "Black holes share one realm", B9, his "Yes, always"): now and then every black hole in every pane brightens
 * on the same frame. On the real clock from the seed, so every pane and every visitor sees the same moment: time is cut into
 * `slot`s, and each slot has one pulse at a seeded point between `from` and `from + span` into it, so one pulse follows the
 * last by 40 to 120 seconds. Each lasts `lasts` ms (about a third of a second), rising and falling.
 */
export const REALM = { slot: 80_000, from: 20_000, span: 40_000, lasts: 333 };

/** When the realm's pulse in slot `slot` starts (whole ms since the epoch of cycles, so it begins and ends on exact times). */
export function realmStart(slot: number): number {
  return slot * REALM.slot + REALM.from + Math.floor((hash(CYCLICAL_SEED, 21, slot) / 2 ** 32) * REALM.span);
}

/** How bright the realm's pulse is at this real time, 0 (none, nearly always) to 1 (its middle). */
export function realmPulse(nowMs: number): number {
  const t = nowMs - CYCLE_EPOCH;
  const into = t - realmStart(Math.floor(t / REALM.slot));
  return into >= 0 && into < REALM.lasts ? Math.sin((Math.PI * into) / REALM.lasts) : 0;
}

/** How much a pulse lightens the ring round a hole, at its middle, next to the disc. */
const PULSE = 0.75;
/** The dye the ring lightens toward: the freshest matter's (light only, nothing drawn). */
const PULSE_DYE = 'light-blue';

/**
 * PARALLEL (SPEC "The parallel switch"): the panes side by side. Pane 0 is the main timeline (so OFF and the first pane always
 * agree); pane i > 0 is its sibling universe i, from a related seed (`makeCycle(i, ...)`). With SPREAD they sit i/k of a cycle
 * apart (B8, "not concurrent but parallel"); IN STEP all at the same moment. They share one budget of dots (1/k each) and of
 * lenses (`MOST_LENSES` between them).
 */
export function parallelOf(values: Values): number {
  const asked = Number(values.parallel);
  return asked === 2 || asked === 3 || asked === 4 ? asked : 1;
}

/** PBH SPREAD as the rails take it: 0 narrow, 0.5 as it comes, 1 wide. */
export function pbhOf(values: Values): number {
  return values.pbh === 'narrow' ? 0 : values.pbh === 'wide' ? 1 : 0.5;
}

/** Pane `i` of `k`: its universe, how far ahead of the main timeline it is (in cycles), and its share of the budget. */
export function paneOf(values: Values, i: number): { u: number; offset: number; share: number; spread: number; lenses: number } {
  const k = parallelOf(values);
  return {
    u: i,
    offset: values.spread === 'step' ? 0 : i / k,
    share: 1 / k,
    spread: pbhOf(values),
    lenses: Math.max(1, Math.floor(MOST_LENSES / k)),
  };
}

/**
 * Where pane `i` of `k` sits on a grid `w` by `h`: its first column and width, and whether its universe is drawn turned a
 * quarter. The universe is twice as wide as it is tall; a tall pane drawn upright would show only a strip of it (a fifth, at
 * PARALLEL 4) and its share of the dots would look grainy, so a pane draws it whichever way round shows more of it (a cosmic
 * web has no up). Drawn into a buffer `bw` by `bh` (upright: the pane; turned: the pane on its side), then copied across.
 */
export function paneBox(w: number, h: number, k: number, i: number): { x0: number; pw: number; turned: boolean; bw: number; bh: number } {
  const x0 = Math.floor((i * w) / k);
  const pw = Math.floor(((i + 1) * w) / k) - x0;
  const turned = k > 1 && Math.max(h / W, pw / H) < Math.max(pw / W, h / H);
  return { x0, pw, turned, bw: turned ? h : pw, bh: turned ? pw : h };
}

/**
 * The goo is moved a sixteenth at a time (see `advance`), each dot about twice a second: it creeps a few hundredths of a cell
 * a second at most (a tenth in a 10-minute cycle), so nobody sees the slices. Its picture is drawn again a band of rows a
 * frame, in as many bands. On SERVER the whole goo moved at once was 5 ms; drawn whole every fourth frame it made the slowest
 * frames 7.
 */
export const GOO_PARTS = 16;

/** The most black holes that bend the sky at once (SPEC: "At most 6 black holes bend the sky at once"). */
export const MOST_LENSES = 6;
/**
 * A hole's ring as so many times its disc. STARFIELDPLUS bends a sparse sky at 5 (`LENS.ring`); here the goo fills the sky, and
 * at 5 its dithered threads were pulled into rings round rings that read as a drawn target, so this bends it less.
 */
export const RING = 3;
/** The faint light round a hole: out to so many times its disc, and never less than so many cells. */
const GLOW_SPAN = 0.9;
const GLOW_LEAST = 2.5;

/** Matter's colour by what it has left (A2, "wood more than ash"): fresh, then gold, red, and ash. From the site's dyes. */
const RAMP: readonly { p: number; name: Parameters<typeof dye>[1] }[] = [
  { p: 1, name: 'light-blue' },
  { p: 0.8, name: 'white' },
  { p: 0.6, name: 'daffodil' },
  { p: 0.4, name: 'tangerine' },
  { p: 0.25, name: 'salmon' },
  { p: 0.12, name: 'deep-red' },
  { p: 0, name: 'ash' },
];
const POTENTIAL_STEPS = 32;
const BRIGHT_STEPS = 8;
/** How dim a dot that is not burning is, and how much brighter one burning hardest is. */
const DIM = 0.5;
const GLOW = 0.7;
/**
 * A dot's burn (`friction`, its rate against the reference: about 0.3 to 0.5 for most at the peak, near 1 just after it
 * lights, under 0.1 for the embers late in FRICTION) to its brightness: full at 0.6, on a square root so the embers still
 * show. One over 0.6.
 */
const BURN_FULL = 1 / 0.6;
/**
 * The goo's four tones: how far from the ground toward moon-ink. Faint: the goo never glows. (Push 3: the top tone was 0.42
 * and held a fifth of the goo's squares from DARK MATTER to EVENT HORIZON, a flat light-grey wash on the plum theme with the
 * web lost in it; now dimmer, and a tenth.)
 */
const GOO_TONES = [0.1, 0.18, 0.26, 0.36];
/** How many goo dots in a cell, against the even spread, make its fullest tone (push 2: 2.5). */
const GOO_FULL = 3.5;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const HOLE = pixel(0, 0, 0);

export type CyclicalState = {
  n: number;
  minutes: number;
  detail: Detail;
  cycle: Cycle & HolePlaces;
  rails: RailState;
  tick: number;
  /**
   * Goo dots per cell, kept as they move: each dot's cell (-1 off screen or inside a hole) is kept, and a dot that changes cell
   * moves its count, so a step counts only the slice it moved. `countW` and `countH` are the grid it was counted for (-1:
   * count afresh). And the counts smoothed one way.
   */
  density: Float32Array;
  gooCell: Int32Array;
  countW: number;
  countH: number;
  smoothed: Float32Array;
  /**
   * The goo as drawn, kept between frames: a band of rows is drawn again each frame (`band`, the next), the whole of it when
   * the cycle is made or the colours or the size change (`gooStale`). It creeps far less than a cell in a round of bands.
   */
  gooLayer: Uint32Array;
  gooStale: boolean;
  band: number;
  /**
   * Luke, 2026-12-06: "cyclical has these kind of scan lines when viewing ... from top to bottom, as the pixels update". The
   * bands are drawn here, behind, from the counts as they were when the round began (`gooFrozen`), and the finished picture
   * is swapped with `gooLayer` after the last band, so the screen shows one moment's goo, never new rows over old.
   */
  gooBack: Uint32Array;
  gooFrozen: Float32Array;
  /** The colour tables, made again when the palette or the ground changes. */
  palette: Palette | null;
  ground: number;
  matterLut: Uint32Array;
  gooLut: Uint32Array;
  /**
   * The next cycle at its first moment, made once POINT B begins (the screen is still, so the moment it takes is not seen):
   * the zoom's last frames show it through the dust, and at the turn it becomes this cycle without being made again.
   */
  next: { n: number; cycle: Cycle & HolePlaces; rails: RailState } | null;
  /** For the universe drawn smaller than full size (the zoom, and the new cycle spreading out): see `drawSmall`. */
  small: Small;
  /** The same for the next cycle, while it shows through the zoom's last frames; and its picture, before it is let through. */
  smallNext: Small;
  other: Uint32Array;
  /** Which universe this pane shows, how far ahead of the main timeline (cycles), its share of the dots, PBH SPREAD, its lenses. */
  u: number;
  offset: number;
  share: number;
  spread: number;
  lenses: number;
  /**
   * PARALLEL's other panes, each a whole state of its own (empty when OFF: this state is the one pane), the knobs they were made
   * for (`layout`), and this pane's own picture before it is copied into its place (`buf`).
   */
  panes: CyclicalState[];
  layout: string;
  buf: Uint32Array;
};

/**
 * The buffers for the universe drawn small (`drawSmall`). The goo is counted on the full-size grid of the whole universe (`count`,
 * `tw` by `th` squares, fixed for a screen), summed along its rows (`pre`); each screen column's span of it (`cols`: four edges)
 * gives a sum per grid row and screen column (`hor`), summed down the columns (`down`); each screen row's span (`rows`) reads
 * those. The count is made once for a cycle's moment (`rails` and `tw` say what it is for) and then kept: each step moves only
 * the dots it moved from square to square (`cell`: each dot's square, -1 when a hole has it), as the full-size count does,
 * and only the rows that changed (`dirty`) are summed again.
 */
type Small = {
  count: Int32Array;
  pre: Int32Array;
  hor: Int32Array;
  down: Int32Array;
  cols: Int32Array;
  rows: Int32Array;
  wraps: Int32Array;
  widths: Int32Array;
  scale: Float32Array;
  rails: RailState | null;
  tw: number;
  th: number;
  /** How many goo dots are outside the holes, as counted. */
  outside: number;
  cell: Int32Array;
  dirty: Uint8Array;
};

const newSmall = (): Small => ({
  count: new Int32Array(0),
  pre: new Int32Array(0),
  hor: new Int32Array(0),
  down: new Int32Array(0),
  cols: new Int32Array(0),
  rows: new Int32Array(0),
  wraps: new Int32Array(0),
  widths: new Int32Array(0),
  scale: new Float32Array(0),
  rails: null,
  tw: 0,
  th: 0,
  outside: 0,
  cell: new Int32Array(0),
  dirty: new Uint8Array(0),
});

const num = (values: Values, key: string, fallback: number): number => (typeof values[key] === 'number' ? (values[key] as number) : fallback);

/** The detail asked for; AUTO is HIGH until AUTO's ladder (push 5) watches the frame. */
export function detailOf(values: Values): Detail {
  const asked = values.detail;
  return asked === 'medium' || asked === 'low' ? asked : 'high';
}

function minutesOf(values: Values): number {
  return Math.min(CYCLE_MINUTES.most, Math.max(CYCLE_MINUTES.least, num(values, 'minutes', CYCLE_MINUTES.default)));
}

/** The knobs the panes are made for: a change to any of them makes them all again. */
function layoutOf(values: Values): string {
  return `${parallelOf(values)} ${values.spread === 'step' ? 'step' : 'spread'} ${pbhOf(values)}`;
}

/** Every pane at this moment: the first is this state, the others its `panes` (their buffers kept where they were). */
function build(state: CyclicalState | null, values: Values): CyclicalState {
  const first = buildPane(state, values, 0);
  const old = state?.panes ?? [];
  first.panes = Array.from({ length: parallelOf(values) - 1 }, (_, j) => buildPane(old[j] ?? null, values, j + 1));
  first.layout = layoutOf(values);
  return first;
}

/** Pane `i` at this moment (see `paneOf`). */
function buildPane(state: CyclicalState | null, values: Values, i: number): CyclicalState {
  const minutes = minutesOf(values);
  const detail = detailOf(values);
  const pane = paneOf(values, i);
  const { n, f } = cycleAt(CYCLICAL_CLOCK.now(), minutes, pane.offset);
  // At the turn the next cycle is already made (at POINT B): it goes on from its first moment, so the turn costs nothing.
  const ready =
    state !== null && state.next !== null && state.next.n === n && state.detail === detail && state.minutes === minutes &&
    state.u === pane.u && state.share === pane.share && state.spread === pane.spread
      ? state.next
      : null;
  const cycle = ready?.cycle ?? makeCycle(pane.u, n, { detail, share: pane.share, spread: pane.spread });
  const rails = ready !== null ? advance(cycle, ready.rails, f) : stateAt(cycle, f, newState(cycle));
  const built: CyclicalState = {
    n,
    minutes,
    detail,
    cycle,
    rails,
    tick: 0,
    density: state?.density ?? new Float32Array(0),
    gooCell: new Int32Array(cycle.goo.n),
    countW: -1,
    countH: -1,
    smoothed: state?.smoothed ?? new Float32Array(0),
    gooLayer: state?.gooLayer ?? new Uint32Array(0),
    gooStale: true,
    band: 0,
    gooBack: state?.gooBack ?? new Uint32Array(0),
    gooFrozen: state?.gooFrozen ?? new Float32Array(0),
    palette: null,
    ground: 0,
    matterLut: state?.matterLut ?? new Uint32Array(POTENTIAL_STEPS * BRIGHT_STEPS),
    gooLut: state?.gooLut ?? new Uint32Array(GOO_TONES.length),
    next: null,
    small: state?.small ?? newSmall(),
    smallNext: state?.smallNext ?? newSmall(),
    other: state?.other ?? new Uint32Array(0),
    ...pane,
    panes: state?.panes ?? [],
    layout: state?.layout ?? '',
    buf: state?.buf ?? new Uint32Array(0),
  };
  if (f >= STILL_FROM) makeNext(built);
  return built;
}

/** The next cycle at its first moment (see `CyclicalState.next`). */
function makeNext(state: CyclicalState): void {
  const cycle = makeCycle(state.u, state.n + 1, { detail: state.detail, share: state.share, spread: state.spread });
  state.next = { n: state.n + 1, cycle, rails: stateAt(cycle, 0, newState(cycle)) };
}

export function stepCyclical(state: CyclicalState, values: Values, env: EngineEnv): void {
  if (layoutOf(values) !== state.layout) {
    Object.assign(state, build(state, values));
    return;
  }
  const k = state.panes.length + 1;
  if (k === 1) {
    stepPane(state, values, env, 0);
    return;
  }
  for (let i = 0; i < k; i += 1) {
    const box = paneBox(env.w, env.h, k, i);
    stepPane(i === 0 ? state : state.panes[i - 1], values, { ...env, w: box.bw, h: box.bh }, i);
  }
}

/** One pane moved on to now, on its grid (`env`: the pane's own buffer, `bw` by `bh`). */
function stepPane(state: CyclicalState, values: Values, env: EngineEnv, i: number): void {
  const minutes = minutesOf(values);
  const detail = detailOf(values);
  const { n, f } = cycleAt(CYCLICAL_CLOCK.now(), minutes, state.offset);
  if (n !== state.n || detail !== state.detail || minutes !== state.minutes) {
    Object.assign(state, buildPane(state, values, i));
    return;
  }
  advance(state.cycle, state.rails, f, { part: state.tick % GOO_PARTS, parts: GOO_PARTS });
  state.tick += 1;
  if (f >= STILL_FROM && state.next === null) makeNext(state);
  // Drawn small, the goo is counted on the universe's full-size grid (`drawSmall`): kept here as it moves, like the full-size
  // count, which starts again after. At full size the small count is let go, so the next zoom counts afresh.
  if (scaleAt(f) < 1) {
    state.countW = -1;
    if (state.rails.movedParts > 0) sliceSmall(state.small, state.rails, env.w, env.h, state.rails.movedPart, state.rails.movedParts);
    return;
  }
  state.small.rails = null;
  if (countGoo(state, env.w, env.h)) return;
  if (state.rails.movedParts > 0) countSlice(state, env.w, env.h, state.rails.movedPart, state.rails.movedParts);
}

/**
 * The goo counted afresh when the grid isn't the one it was counted for (a new cycle, a new size); true when it was.
 */
function countGoo(state: CyclicalState, w: number, h: number): boolean {
  if (state.countW === w && state.countH === h) return false;
  const cells = w * h;
  if (state.density.length !== cells) {
    state.density = new Float32Array(cells);
    state.smoothed = new Float32Array(cells);
    state.gooLayer = new Uint32Array(cells);
  }
  state.density.fill(0);
  state.gooCell.fill(-1);
  state.countW = w;
  state.countH = h;
  state.gooStale = true;
  countSlice(state, w, h, 0, 1);
  return true;
}

/** Every `parts`-th goo dot from `part` moved: those that changed cell move their count. */
function countSlice(state: CyclicalState, w: number, h: number, part: number, parts: number): void {
  const { s, ox, oy } = viewOf(w, h);
  const rails = state.rails;
  const density = state.density;
  const cell = state.gooCell;
  const n = state.cycle.goo.n;
  for (let i = part; i < n; i += parts) {
    let now = -1;
    if (rails.gooIn[i] !== 1) {
      const x = (rails.gooX[i] * s - ox) | 0;
      const y = (rails.gooY[i] * s - oy) | 0;
      if (x >= 0 && x < w && y >= 0 && y < h) now = y * w + x;
    }
    const was = cell[i];
    if (now === was) continue;
    if (was >= 0) density[was] -= 1;
    if (now >= 0) density[now] += 1;
    cell[i] = now;
  }
}

function colours(state: CyclicalState, palette: Palette, ground: number): void {
  if (state.palette === palette && state.ground === ground) return;
  state.palette = palette;
  state.ground = ground;
  state.gooStale = true;
  const stops = RAMP.map((stop) => ({ p: stop.p, c: dye(palette, stop.name) }));
  for (let k = 0; k < POTENTIAL_STEPS; k += 1) {
    const p = k / (POTENTIAL_STEPS - 1);
    let j = 0;
    while (j < stops.length - 2 && p < stops[j + 1].p) j += 1;
    const a = stops[j];
    const b = stops[j + 1];
    const base = mix(b.c, a.c, (p - b.p) / (a.p - b.p));
    for (let m = 0; m < BRIGHT_STEPS; m += 1) state.matterLut[k * BRIGHT_STEPS + m] = shade(base, DIM + (GLOW * m) / (BRIGHT_STEPS - 1));
  }
  const floor = ground === 0 ? pixel(0, 0, 0) : ground;
  const ink = dye(palette, 'moon-ink');
  for (let k = 0; k < GOO_TONES.length; k += 1) state.gooLut[k] = mix(floor, ink, GOO_TONES[k]);
}

/** Where the universe falls on a grid of `w` by `h` cells: cells per unit, and the crop. */
export function viewOf(w: number, h: number): { s: number; ox: number; oy: number } {
  const s = Math.max(w / W, h / H);
  return { s, ox: (W * s - w) / 2, oy: (H * s - h) / 2 };
}

/** A black hole's disc, in cells, from its mass, at this view (the same size on any screen). */
export function discOf(mass: number, s: number): number {
  return Math.min(BIGGEST_DISC, (0.8 + 1.1 * Math.sqrt(mass)) * (s / 512));
}

/**
 * The goo's rows `y0` to `y1` (not included) into `layer`, from the counts `density`: smoothed a little (1-2-1 each way),
 * then cut to four tones with an ordered dither. Measured against every goo dot spread evenly, swallowed ones included, so
 * the sky darkens as the holes take it.
 */
function drawGoo(state: CyclicalState, w: number, h: number, s: number, y0: number, y1: number, density: Float32Array, layer: Uint32Array): void {
  const goo = state.cycle.goo;
  const smoothed = state.smoothed;
  // The rows' own, and one each side for the smoothing down the screen.
  for (let y = Math.max(0, y0 - 1); y <= Math.min(h - 1, y1); y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      const left = x > 0 ? density[row + x - 1] : density[row + x];
      const right = x < w - 1 ? density[row + x + 1] : density[row + x];
      smoothed[row + x] = left + 2 * density[row + x] + right;
    }
  }
  // The even spread: every goo dot over the whole universe's cells (W*H*s*s), times the 4 and the 4 of the blur.
  const even = (goo.n / (W * H * s * s)) * 16;
  const full = even > 0 ? 1 / (even * GOO_FULL) : 0;
  const tones = GOO_TONES.length;
  for (let y = y0; y < y1; y += 1) {
    const row = y * w;
    const up = y > 0 ? row - w : row;
    const down = y < h - 1 ? row + w : row;
    const b = (y & 3) << 2;
    for (let x = 0; x < w; x += 1) {
      const sum = smoothed[up + x] + 2 * smoothed[row + x] + smoothed[down + x];
      const level = sum === 0 ? 0 : Math.min(tones, Math.floor(sum * full * tones + BAYER[b + (x & 3)]));
      layer[row + x] = level > 0 ? state.gooLut[level - 1] : 0;
    }
  }
}

/**
 * A whole number's place in a fixed shuffle, 0 to 1: which matter dots stay when the universe is drawn small. A full mix: a
 * plain multiply kept every so-many dots of the lattice, and the kept ones stood in diagonal streaks.
 */
function rank(i: number): number {
  let k = Math.imul(i ^ (i >>> 16), 0x7feb352d);
  k = Math.imul(k ^ (k >>> 15), 0x846ca68b);
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
}
/** A square's turn in the dissolve into the next cycle, 0 to 1 (a fixed scatter, so no pattern shows). */
function turnOf(x: number, y: number): number {
  let k = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1);
  k = Math.imul(k ^ (k >>> 15), 0x85ebca6b);
  return ((k ^ (k >>> 13)) >>> 0) / 4294967296;
}

/** `v` folded into 0 to `span`. */
const fold = (v: number, span: number): number => v - span * Math.floor(v / span);

/**
 * Every `parts`-th goo dot from `part` moved: those that changed square on the small count's grid move their count, and
 * mark their rows. Nothing while the count isn't for these rails and this screen (`drawSmall` then counts afresh).
 */
function sliceSmall(small: Small, rails: RailState, w: number, h: number, part: number, parts: number): void {
  const { s } = viewOf(w, h);
  const tw = Math.max(1, Math.ceil(W * s - 1e-9));
  const th = Math.max(1, Math.ceil(H * s - 1e-9));
  const n = rails.gooIn.length;
  if (small.rails !== rails || small.tw !== tw || small.th !== th || small.cell.length !== n) return;
  const count = small.count;
  const cell = small.cell;
  const dirty = small.dirty;
  const kx = tw / W;
  const ky = th / H;
  for (let i = part; i < n; i += parts) {
    let now = -1;
    if (rails.gooIn[i] !== 1) {
      const x = Math.min(tw - 1, rails.gooX[i] * kx) | 0;
      const y = Math.min(th - 1, rails.gooY[i] * ky) | 0;
      now = y * tw + x;
    }
    const was = cell[i];
    if (now === was) continue;
    if (was >= 0) {
      count[was] -= 1;
      dirty[(was / tw) | 0] = 1;
      small.outside -= 1;
    }
    if (now >= 0) {
      count[now] += 1;
      dirty[(now / tw) | 0] = 1;
      small.outside += 1;
    }
    cell[i] = now;
  }
}

/**
 * The universe drawn at `sigma` of its size (under 1), tiled across the screen (it is periodic), centred as at full size:
 * the zoom into the next cycle, and the new cycle spreading back out. The same goo, matter and holes as at full size:
 * - the goo counted on the universe's full-size grid, which never changes, and each screen square reading the patch of it
 *   that it covers, weighted as the full-size picture smooths it (1-2-1 each way at full size); so its tones are the
 *   full-size ones however small the universe is, and as the scale changes the patches slide smoothly over a grid that
 *   holds still. (Counted on a grid of the shrunken universe's own size, every whole square of change sorted the goo
 *   afresh, and a fifth of the screen flickered at once three times a second);
 * - the matter thinned to `sigma` squared (a fixed share, the same dots each frame), so the screen holds as many lit
 *   squares as at full size and not a solid sheet of them;
 * - every hole at every copy of it on the screen: its disc and its light shrink with it, until each is a dot of faint
 *   light, the size of dust. The six biggest bend what is behind them, every copy, while their rings are a square or more
 *   and there is anything outside the holes to bend (at Luke's POINT B there is none: "The holes take it too").
 */
function drawSmall(state: CyclicalState, small: Small, cycle: Cycle & HolePlaces, rails: RailState, sigma: number, out: Uint32Array, w: number, h: number): void {
  const { s } = viewOf(w, h);
  const ss = s * sigma;
  const tw = Math.max(1, Math.ceil(W * s - 1e-9));
  const th = Math.max(1, Math.ceil(H * s - 1e-9));
  const goo = cycle.goo;
  const tones = GOO_TONES.length;

  // The goo on the full-size grid (counted afresh only for a new moment or screen; the steps keep it), and summed along the
  // rows that changed.
  if (!(small.rails === rails && small.tw === tw && small.th === th && small.cell.length === goo.n)) {
    if (small.count.length !== tw * th) {
      small.count = new Int32Array(tw * th);
      small.pre = new Int32Array((tw + 1) * th);
    }
    if (small.cell.length !== goo.n) small.cell = new Int32Array(goo.n);
    if (small.dirty.length !== th) small.dirty = new Uint8Array(th);
    small.count.fill(0);
    small.cell.fill(-1);
    small.dirty.fill(1);
    small.outside = 0;
    small.rails = rails;
    small.tw = tw;
    small.th = th;
    sliceSmall(small, rails, w, h, 0, 1);
  }
  const dirty = small.dirty;
  for (let y = 0; y < th; y += 1) {
    if (dirty[y] === 0) continue;
    dirty[y] = 0;
    const count = small.count;
    const pre = small.pre;
    const from = y * tw;
    const to = y * (tw + 1);
    pre[to] = 0;
    for (let x = 0; x < tw; x += 1) pre[to + x + 1] = pre[to + x] + count[from + x];
  }

  if (small.outside === 0) out.fill(0);
  else {
    // Each screen column's span of the grid: the squares it covers, [e0, e1), and one more each side for the smoothing.
    if (small.cols.length !== 4 * w) small.cols = new Int32Array(4 * w);
    if (small.rows.length !== 4 * h) small.rows = new Int32Array(4 * h);
    const per = 1 / sigma;
    const span = (k: number, size: number, cells: number, whole: number, edges: Int32Array): void => {
      const a = (((k - size / 2) / ss + whole / 2) * cells) / whole;
      const e0 = Math.floor(a + 1e-9);
      const e1 = Math.max(e0 + 1, Math.floor(a + per + 1e-9));
      edges[4 * k] = e0 - 1;
      edges[4 * k + 1] = e0;
      edges[4 * k + 2] = e1;
      edges[4 * k + 3] = e1 + 1;
    };
    for (let x = 0; x < w; x += 1) span(x, w, tw, W, small.cols);
    for (let y = 0; y < h; y += 1) span(y, h, th, H, small.rows);
    // Along: each grid row's weighted sum over each screen column's span (an edge past the grid comes round: it is periodic).
    if (small.hor.length !== th * w) {
      small.hor = new Int32Array(th * w);
      small.down = new Int32Array((th + 1) * w);
    }
    const pre = small.pre;
    const hor = small.hor;
    const cols = small.cols;
    // An edge past the grid: how many whole rows round (`wraps`, counted once a column, with the four edges' signs) and where
    // in the row it lands (the edge itself, folded back into the grid).
    if (small.wraps.length !== w) {
      small.wraps = new Int32Array(w);
      small.widths = new Int32Array(w);
    }
    const wraps = small.wraps;
    const widths = small.widths;
    for (let x = 0; x < w; x += 1) {
      const c = 4 * x;
      widths[x] = cols[c + 2] - cols[c + 1];
      let q = 0;
      for (let j = 0; j < 4; j += 1) {
        const e = cols[c + j];
        const turns = Math.floor(e / tw);
        q += j === 0 || j === 1 ? -turns : turns;
        cols[c + j] = e - turns * tw;
      }
      wraps[x] = q;
    }
    for (let y = 0; y < th; y += 1) {
      const at = y * (tw + 1);
      const total = pre[at + tw];
      const row = y * w;
      for (let x = 0; x < w; x += 1) {
        const c = 4 * x;
        hor[row + x] = wraps[x] * total + pre[at + cols[c + 3]] - pre[at + cols[c]] + pre[at + cols[c + 2]] - pre[at + cols[c + 1]];
      }
    }
    // Down: those summed down each screen column, then each screen row's weighted span of them.
    const down = small.down;
    for (let x = 0; x < w; x += 1) down[x] = 0;
    for (let y = 0; y < th; y += 1) {
      const row = y * w;
      for (let x = 0; x < w; x += 1) down[row + w + x] = down[row + x] + hor[row + x];
    }
    // The weights: (2 cx + 2) across times (2 cy + 2) down (at full size, one square each way, the full size's 16), against
    // the even spread, to the tones: worked out once a column (`scale`) and once a row.
    const even = goo.n / (tw * th);
    const scale = small.scale.length === w ? small.scale : (small.scale = new Float32Array(w));
    for (let x = 0; x < w; x += 1) scale[x] = tones / ((2 * widths[x] + 2) * even * GOO_FULL);
    const last = th * w;
    const rows = small.rows;
    const lut = state.gooLut;
    for (let y = 0; y < h; y += 1) {
      const r = 4 * y;
      const b = (y & 3) << 2;
      const q0 = Math.floor(rows[r] / th);
      const q1 = Math.floor(rows[r + 1] / th);
      const q2 = Math.floor(rows[r + 2] / th);
      const q3 = Math.floor(rows[r + 3] / th);
      const o0 = (rows[r] - q0 * th) * w;
      const o1 = (rows[r + 1] - q1 * th) * w;
      const o2 = (rows[r + 2] - q2 * th) * w;
      const o3 = (rows[r + 3] - q3 * th) * w;
      const q = q3 - q0 + q2 - q1;
      const across = 1 / (2 * (rows[r + 2] - rows[r + 1]) + 2);
      const row = y * w;
      for (let x = 0; x < w; x += 1) {
        const sum = q * down[last + x] + down[o3 + x] - down[o0 + x] + down[o2 + x] - down[o1 + x];
        const level = sum <= 0 ? 0 : (sum * scale[x] * across + BAYER[b + (x & 3)]) | 0;
        out[row + x] = level <= 0 ? 0 : lut[(level > tones ? tones : level) - 1];
      }
    }
  }

  // The matter, thinned, at every copy.
  const pw = W * ss;
  const ph = H * ss;
  const keep = sigma * sigma;
  const lut = state.matterLut;
  let matterOut = false;
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    matterOut = true;
    if (rank(i) >= keep) continue;
    const colour = lut[Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + Math.round(Math.min(1, Math.sqrt(rails.friction[i] * BURN_FULL)) * (BRIGHT_STEPS - 1))];
    const x0 = fold((rails.matterX[i] - W / 2) * ss + w / 2, pw);
    const y0 = fold((rails.matterY[i] - H / 2) * ss + h / 2, ph);
    for (let y = y0; y < h; y += ph) {
      const row = (y | 0) * w;
      for (let x = x0; x < w; x += pw) out[row + (x | 0)] = colour;
    }
  }

  // The holes, at every copy: the six biggest bend first, then every disc and its light.
  const born: number[] = [];
  for (let k = 0; k < cycle.holes.length; k += 1) if (rails.holeMass[k] > 0) born.push(k);
  born.sort((a, b) => rails.holeMass[b] - rails.holeMass[a]);
  if (small.outside > 0 || matterOut) {
    for (let j = 0; j < Math.min(state.lenses, born.length); j += 1) {
      const k = born[j];
      const ring = discOf(rails.holeMass[k], ss) * RING;
      if (!(ring >= 1)) continue;
      const x0 = fold((rails.holeX[k] - W / 2) * ss + w / 2, pw);
      const y0 = fold((rails.holeY[k] - H / 2) * ss + h / 2, ph);
      for (let cy = y0 - ph * Math.ceil(ring / ph); cy < h + ring; cy += ph) {
        for (let cx = x0 - pw * Math.ceil(ring / pw); cx < w + ring; cx += pw) bendSky(out, w, h, cx, cy, ring);
      }
    }
  }
  for (const k of born) {
    const r = discOf(rails.holeMass[k], ss);
    const glow = Math.max(1, GLOW_LEAST * sigma, r * GLOW_SPAN);
    const reach = r + glow;
    const r2 = r * r;
    const reach2 = reach * reach;
    const x0 = fold((rails.holeX[k] - W / 2) * ss + w / 2, pw);
    const y0 = fold((rails.holeY[k] - H / 2) * ss + h / 2, ph);
    for (let cy = y0 - ph * Math.ceil(reach / ph); cy < h + reach; cy += ph) {
      const ya = Math.max(0, Math.floor(cy - reach));
      const yb = Math.min(h - 1, Math.ceil(cy + reach));
      if (ya > yb) continue;
      for (let cx = x0 - pw * Math.ceil(reach / pw); cx < w + reach; cx += pw) {
        const xa = Math.max(0, Math.floor(cx - reach));
        const xb = Math.min(w - 1, Math.ceil(cx + reach));
        for (let y = ya; y <= yb; y += 1) {
          const dy = y + 0.5 - cy;
          const row = y * w;
          for (let x = xa; x <= xb; x += 1) {
            const dx = x + 0.5 - cx;
            const d2 = dx * dx + dy * dy;
            if (d2 <= r2) out[row + x] = HOLE;
            else if (d2 < reach2 && out[row + x] === 0) {
              const fade = 1 - (Math.sqrt(d2) - r) / glow;
              const level = Math.min(tones, Math.floor(fade * fade * tones + BAYER[((y & 3) << 2) + (x & 3)] - 0.25));
              if (level > 0) out[row + x] = state.gooLut[level - 1];
            }
          }
        }
      }
    }
  }
}

export function renderCyclical(state: CyclicalState, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  // The realm's pulse is read once for the frame, so it lands on the same frame in every pane. Under reduced motion there is
  // none (coordinator-1206): the one still frame (`env.still`) would otherwise keep a pulse caught in it until the next knob.
  const pulse = env.still === true ? 0 : realmPulse(CYCLICAL_CLOCK.now());
  const k = state.panes.length + 1;
  if (k === 1) {
    renderPane(state, pixels, palette, env, pulse);
    return;
  }
  const { w, h } = env;
  for (let i = 0; i < k; i += 1) {
    const pane = i === 0 ? state : state.panes[i - 1];
    const { x0, pw, turned, bw, bh } = paneBox(w, h, k, i);
    if (pane.buf.length !== bw * bh) pane.buf = new Uint32Array(bw * bh);
    const buf = pane.buf;
    renderPane(pane, buf, palette, { ...env, w: bw, h: bh }, pulse);
    if (turned) {
      // On its side: the pane's column x is the buffer's row x.
      for (let y = 0; y < h; y += 1) {
        const row = y * w + x0;
        for (let x = 0; x < pw; x += 1) pixels[row + x] = buf[x * bw + y];
      }
    } else for (let y = 0; y < h; y += 1) pixels.set(buf.subarray(y * bw, y * bw + pw), y * w + x0);
  }
  // The panes' dividers: a dotted line in the theme's ink, every other cell down the first column of each pane after the first
  // (a tile line, not a drawing).
  const ink = mix(state.ground === 0 ? pixel(0, 0, 0) : state.ground, dye(palette, 'moon-ink'), DIVIDER);
  for (let i = 1; i < k; i += 1) {
    const x = paneBox(w, h, k, i).x0;
    for (let y = 0; y < h; y += 2) pixels[y * w + x] = ink;
  }
}

/** How far from the ground toward moon-ink the panes' dotted dividers are. */
const DIVIDER = 0.6;

/** One pane drawn into `pixels`, `env.w` by `env.h`; `pulse`: the realm's pulse this frame (0 to 1). */
function renderPane(state: CyclicalState, pixels: Uint32Array, palette: Palette, env: EngineEnv, pulse: number): void {
  const { w, h } = env;
  colours(state, palette, env.ground ?? 0);
  const { s, ox, oy } = viewOf(w, h);
  const rails = state.rails;
  const cycle = state.cycle;

  // Smaller than full size: the zoom into the next cycle (and, through its last frames, the next cycle showing through the
  // dust square by square), or the new cycle spreading back out.
  const sigma = scaleAt(rails.f);
  if (sigma < 1) {
    drawSmall(state, state.small, cycle, rails, sigma, pixels, w, h);
    const next = state.next;
    if (rails.f >= DISSOLVE_FROM && next !== null) {
      if (state.other.length !== w * h) state.other = new Uint32Array(w * h);
      const other = state.other;
      drawSmall(state, state.smallNext, next.cycle, next.rails, sigma, other, w, h);
      const u = (rails.f - DISSOLVE_FROM) / (1 - DISSOLVE_FROM);
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (turnOf(x, y) < u) pixels[y * w + x] = other[y * w + x];
    }
    state.gooStale = true;
    return;
  }

  countGoo(state, w, h);
  if (state.gooStale) {
    drawGoo(state, w, h, s, 0, h, state.density, state.gooLayer);
    state.gooStale = false;
    state.band = 0;
  } else {
    // A round of bands drawn behind from counts frozen at its start, then swapped in whole (Luke's scan lines, above).
    const band = state.band;
    if (band === 0) {
      if (state.gooFrozen.length !== state.density.length) state.gooFrozen = new Float32Array(state.density.length);
      state.gooFrozen.set(state.density);
      if (state.gooBack.length !== w * h) state.gooBack = new Uint32Array(w * h);
    }
    drawGoo(state, w, h, s, Math.floor((band * h) / GOO_PARTS), Math.floor(((band + 1) * h) / GOO_PARTS), state.gooFrozen, state.gooBack);
    state.band = (band + 1) % GOO_PARTS;
    if (state.band === 0) {
      const shown = state.gooLayer;
      state.gooLayer = state.gooBack;
      state.gooBack = shown;
    }
  }
  pixels.set(state.gooLayer);

  // The matter: colour by what it has left, brightness by how hard it burns now.
  const lut = state.matterLut;
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    const x = (rails.matterX[i] * s - ox) | 0;
    const y = (rails.matterY[i] * s - oy) | 0;
    if (x < 0 || x >= w || y < 0 || y >= h) continue;
    const k = Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1));
    const m = Math.round(Math.min(1, Math.sqrt(rails.friction[i] * BURN_FULL)) * (BRIGHT_STEPS - 1));
    pixels[y * w + x] = lut[k * BRIGHT_STEPS + m];
  }

  // The black holes: the biggest few bend what is behind them, then every hole is a black disc with a faint glow of light
  // round it (the light that circles just outside it), so that at POINT B, with the goo and the matter all taken, the holes are what
  // is left to see (Luke: "The holes take it too": "at POINT B the sky is dark, with only the holes left").
  const born: number[] = [];
  for (let k = 0; k < cycle.holes.length; k += 1) if (rails.holeMass[k] > 0) born.push(k);
  born.sort((a, b) => rails.holeMass[b] - rails.holeMass[a]);
  for (let j = 0; j < Math.min(state.lenses, born.length); j += 1) {
    const k = born[j];
    const r = discOf(rails.holeMass[k], s);
    bendSky(pixels, w, h, rails.holeX[k] * s - ox, rails.holeY[k] * s - oy, r * RING);
  }
  const tones = GOO_TONES.length;
  // Never from POINT B on: the universe holds truly still there (B3, B7).
  const lit = rails.f < STILL_FROM ? pulse * PULSE : 0;
  const bright = dye(palette, PULSE_DYE);
  const floor = state.ground === 0 ? pixel(0, 0, 0) : state.ground;
  for (const k of born) {
    const r = discOf(rails.holeMass[k], s);
    const cx = rails.holeX[k] * s - ox;
    const cy = rails.holeY[k] * s - oy;
    // The light round it fades out over a few cells and is dithered like the goo, so it reads as light, not a drawn line;
    // it only lights empty sky.
    const span = Math.max(GLOW_LEAST, r * GLOW_SPAN);
    const out = r + span;
    const x0 = Math.max(0, Math.floor(cx - out));
    const x1 = Math.min(w - 1, Math.ceil(cx + out));
    const y0 = Math.max(0, Math.floor(cy - out));
    const y1 = Math.min(h - 1, Math.ceil(cy + out));
    const r2 = r * r;
    const out2 = out * out;
    for (let y = y0; y <= y1; y += 1) {
      const dy = y + 0.5 - cy;
      for (let x = x0; x <= x1; x += 1) {
        const dx = x + 0.5 - cx;
        const d2 = dx * dx + dy * dy;
        if (d2 <= r2) pixels[y * w + x] = HOLE;
        else if (d2 < out2) {
          const fade = 1 - (Math.sqrt(d2) - r) / span;
          if (pixels[y * w + x] === 0) {
            const level = Math.min(tones, Math.floor(fade * fade * tones + BAYER[((y & 3) << 2) + (x & 3)] - 0.25));
            if (level > 0) pixels[y * w + x] = state.gooLut[level - 1];
          }
          // The realm's pulse: the ring of dots round the hole lightens, most next to the disc (light only).
          if (lit > 0) pixels[y * w + x] = mix(pixels[y * w + x] === 0 ? floor : pixels[y * w + x], bright, lit * fade);
        }
      }
    }
  }
}

export function cyclicalMeters(state: CyclicalState): Reading[] {
  const rails = state.rails;
  return [
    { id: 'entropy', label: 'ENTROPY', value: Math.round(rails.entropy * 100), most: 100 },
    { id: 'potential', label: 'POTENTIAL', value: Math.round(rails.potentialLeft * 100), most: 100 },
    { id: 'friction', label: 'FRICTION', value: Math.round(rails.frictionNow * 100), most: 100 },
    { id: 'cycle', label: 'CYCLE', value: state.n, most: Math.max(1, state.n) },
  ];
}

export const cyclicalEngine: Engine<CyclicalState> = {
  id: 'cyclical',
  cell: (values) => num(values, 'cell', 3),
  rate: () => 30,
  init: (_env, values) => build(null, values),
  step: (state, values, env) => stepCyclical(state, values, env),
  render: (state, _values, pixels, palette, env) => renderCyclical(state, pixels, palette, env),
  meters: (state) => cyclicalMeters(state),
  // The still frame is the moment now: nothing to settle.
  stillSteps: 1,
};
