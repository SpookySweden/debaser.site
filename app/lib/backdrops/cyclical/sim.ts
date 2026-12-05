import { dye, mix, pixel, shade, type Engine, type EngineEnv, type Palette, type Reading } from '../engine';
import type { Values } from '../knobs';
import { bendSky, BIGGEST_DISC } from '../starfieldplus/lensing';
import { CYCLE_MINUTES, cycleAt } from './cycle';
import { advance, H, makeCycle, newState, stateAt, W, type Cycle, type Detail, type HolePlaces, type RailState } from './rails';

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
/** The goo's four tones: how far from the ground toward moon-ink. Faint: the goo never glows. */
const GOO_TONES = [0.12, 0.22, 0.32, 0.42];
/** How many goo dots in a cell, against the even spread, make its fullest tone. */
const GOO_FULL = 2.5;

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
  /** The colour tables, made again when the palette or the ground changes. */
  palette: Palette | null;
  ground: number;
  matterLut: Uint32Array;
  gooLut: Uint32Array;
};

const num = (values: Values, key: string, fallback: number): number => (typeof values[key] === 'number' ? (values[key] as number) : fallback);

/** The detail asked for; AUTO is HIGH until AUTO's ladder (push 5) watches the frame. */
export function detailOf(values: Values): Detail {
  const asked = values.detail;
  return asked === 'medium' || asked === 'low' ? asked : 'high';
}

function minutesOf(values: Values): number {
  return Math.min(CYCLE_MINUTES.most, Math.max(CYCLE_MINUTES.least, num(values, 'minutes', CYCLE_MINUTES.default)));
}

function build(state: CyclicalState | null, values: Values): CyclicalState {
  const minutes = minutesOf(values);
  const detail = detailOf(values);
  const { n, f } = cycleAt(CYCLICAL_CLOCK.now(), minutes);
  const cycle = makeCycle(0, n, { detail });
  const rails = stateAt(cycle, f, newState(cycle));
  return {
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
    palette: null,
    ground: 0,
    matterLut: state?.matterLut ?? new Uint32Array(POTENTIAL_STEPS * BRIGHT_STEPS),
    gooLut: state?.gooLut ?? new Uint32Array(GOO_TONES.length),
  };
}

export function stepCyclical(state: CyclicalState, values: Values, env: EngineEnv): void {
  const minutes = minutesOf(values);
  const detail = detailOf(values);
  const { n, f } = cycleAt(CYCLICAL_CLOCK.now(), minutes);
  if (n !== state.n || detail !== state.detail || minutes !== state.minutes) {
    Object.assign(state, build(state, values));
    return;
  }
  advance(state.cycle, state.rails, f, { part: state.tick % GOO_PARTS, parts: GOO_PARTS });
  state.tick += 1;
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
 * The goo's rows `y0` to `y1` (not included) into `state.gooLayer`, from the kept counts: smoothed a little (1-2-1 each way),
 * then cut to four tones with an ordered dither. Measured against every goo dot spread evenly, swallowed ones included, so
 * the sky darkens as the holes take it.
 */
function drawGoo(state: CyclicalState, w: number, h: number, s: number, y0: number, y1: number): void {
  const goo = state.cycle.goo;
  const density = state.density;
  const smoothed = state.smoothed;
  const layer = state.gooLayer;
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

export function renderCyclical(state: CyclicalState, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const { w, h } = env;
  colours(state, palette, env.ground ?? 0);
  const { s, ox, oy } = viewOf(w, h);
  const rails = state.rails;
  const cycle = state.cycle;

  countGoo(state, w, h);
  if (state.gooStale) {
    drawGoo(state, w, h, s, 0, h);
    state.gooStale = false;
  } else {
    const band = state.band;
    drawGoo(state, w, h, s, Math.floor((band * h) / GOO_PARTS), Math.floor(((band + 1) * h) / GOO_PARTS));
    state.band = (band + 1) % GOO_PARTS;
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
  for (let j = 0; j < Math.min(MOST_LENSES, born.length); j += 1) {
    const k = born[j];
    const r = discOf(rails.holeMass[k], s);
    bendSky(pixels, w, h, rails.holeX[k] * s - ox, rails.holeY[k] * s - oy, r * RING);
  }
  const tones = GOO_TONES.length;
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
        else if (d2 < out2 && pixels[y * w + x] === 0) {
          const fade = 1 - (Math.sqrt(d2) - r) / span;
          const level = Math.min(tones, Math.floor(fade * fade * tones + BAYER[((y & 3) << 2) + (x & 3)] - 0.25));
          if (level > 0) pixels[y * w + x] = state.gooLut[level - 1];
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
