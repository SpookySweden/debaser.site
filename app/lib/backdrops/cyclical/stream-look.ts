import { mix } from '../engine';
import { STILL_FROM } from './cycle';
import { BY_HOLE } from './drawing-in';
import { LIT_FROM } from './hole-look';
import { hash } from './rails';
import type { UniverseFrame } from './web-bend';

/**
 * GL10 TORN, the stream (GALAXY-LIFE.md 4.3, 6.4 and 17; "a dotted arc of the galaxy's own colour winds from it round the hole", and in the
 * last rush "a pair caught mid-collision goes in as one stream of two colours"). In the universe view, a galaxy a great hole will take
 * within the next three minutes (the cycle is an hour, so 3 of its 60: `LEAD`) is drawn peeling off in a dotted stream of its own colour
 * that winds in round the hole to its ring. Three minutes, as the section's stages: THE LEAN (the first 50 s: the stream has not begun),
 * THE STREAM (70 s: it grows out from the galaxy to the ring), THE CORE (40 s: its source end draws in toward the ring), THE HEARTS JOIN
 * (the last 20 s: it fades into the hole). The galaxy's own end is the dot's place on the rails, so in the last 43 seconds, when the rails
 * spiral the dot in, the stream shortens with it and the two hand over.
 *
 * Read from `cycle.owner` and `cycle.swallow` (the rails' own record), so it is the same for everyone at the same moment; nothing from POINT B on;
 * a caller may name dots that have no stream (`skip`; HOME was one until 2026-12-22, "It goes like any other"). One colour for a galaxy, two for a pair (`pair`): two strands braided as
 * one stream, each in its own colour. Light only: single grains, dotted, no solid line, no drawn shape.
 *
 * PORTABLE: pure, no clock, no browser, no `Math.random`; it only writes the pixels it is given.
 */

/** The switch (the strips draw each moment with and without it; off, no stream is drawn). */
export const STREAMS = { on: true };
/** The three minutes before a take, as a share of the cycle (rails.ts' FALL, 0.012, is 43 s of it). */
export const LEAD = 0.05;
/** The stages' ends, seconds before the take, of a 180 s lead: the lean, the stream, the core. */
export const STAGE_S = { lean: 130, stream: 60, core: 20, lead: 180 };
/** How many streams a frame draws at most (the soonest taken first). */
export const MOST = 64;
/** How far outside the screen a hole may sit, in cells, and still have its stream drawn (its inner windings still cross the view). */
const SEE = 60;
/** Grains a stream has at most (a slot is a grain's place along it, so they flow with the moment and never flicker). */
const SLOTS = 900;
/** The slots the flow moves in a cycle: about one a second of an hour-long cycle. */
export const FLOW = 3600;
/** The clear cell round the disc and the ring's own inner edge (the ring's inside is the stream's end). */
export const END_AT = 3;

/** Two whole numbers to a number 0 to 1 (a cheap mix: a stream asks for hundreds a frame). */
const luck = (a: number, b: number): number => {
  let x = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  x ^= x >>> 15;
  x = Math.imul(x, 0x2c1b3c6d);
  x ^= x >>> 12;
  return (x >>> 0) / 4294967296;
};
const smooth = (u: number): number => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};

/** What part of the stream shows, and how strongly, for a galaxy `left` of the cycle from being taken (0 to LEAD). */
export type Showing = { front: number; rear: number; strength: number };

export function showingAt(left: number): Showing | null {
  if (!(left > 0) || left > LEAD) return null;
  const s = (left / LEAD) * STAGE_S.lead;
  if (s > STAGE_S.lean) return null;
  if (s > STAGE_S.stream) return { front: smooth((STAGE_S.lean - s) / (STAGE_S.lean - STAGE_S.stream)), rear: 0, strength: 1 };
  if (s > STAGE_S.core) return { front: 1, rear: 0.7 * smooth((STAGE_S.stream - s) / (STAGE_S.stream - STAGE_S.core)), strength: 1 };
  return { front: 1, rear: 0.7, strength: Math.max(0, s / STAGE_S.core) };
}

/** One stream: the galaxy's cell, the hole's cell and disc radius, the moment's flow `phase`, a seed, and one or two colours. */
export type Stream = { gx: number; gy: number; hx: number; hy: number; r: number; showing: Showing; phase: number; id: number; wind: number; colours: readonly [number] | readonly [number, number]; white: number };

const ARC = 48;
const LENGTHS = new Float32Array(ARC + 1);
const PX = new Float32Array(ARC + 1);
const PY = new Float32Array(ARC + 1);
const NX = new Float32Array(ARC + 1);
const NY = new Float32Array(ARC + 1);
/** A galaxy's colour heated toward the ring in HEATS steps (one table a stream: a mix per grain was the cost). */
const HEATS = 16;
const HEAT = new Uint32Array(2 * HEATS);
const SEG_N = 64;
const SEG_AT = new Uint8Array(SEG_N);
/** Which stretch of the arc can touch the screen (its box, grown by the scatter across it): the rest is never worked out. */
const SEG_ON = new Uint8Array(ARC);
/** The most a grain sits off the line: the widest scatter (0.9 + 2.6 + the biggest 7 for a big hole) plus the braid, and a cell for rounding. */
const OFF_LINE = 13;

/**
 * Draws one stream into `pixels` (`w` by `h`). The arc is a spiral from the galaxy's cell in to the hole's ring (`END_AT` cells off the disc),
 * its turn from how far it has to go. Grains sit in fixed slots along it, kept or left out by their own luck (dotted, uneven), flowing in with
 * `phase`, sprinkled a little off the line (more where it is young and far out), whiter toward the ring. Nothing within the disc and its clear
 * cell, and nothing where the arc is not yet (`front`) or no more (`rear`). Returns the grains set.
 */
export function drawStream(pixels: Uint32Array, w: number, h: number, st: Stream): number {
  const { gx, gy, hx, hy, r, showing, id } = st;
  const dx = gx - hx;
  const dy = gy - hy;
  const D = Math.hypot(dx, dy);
  const R0 = r + 1 + END_AT;
  if (!(D > R0 + 2) || !(showing.strength > 0) || !(showing.front > showing.rear)) return 0;
  const theta0 = Math.atan2(dy, dx);
  const turn = Math.min(2.5 * Math.PI, Math.PI * (1.1 + 0.3 * Math.log(D / R0)));
  const ratio = R0 / D;
  let length = 0;
  for (let i = 0; i <= ARC; i += 1) {
    const s = i / ARC;
    const rho = D * Math.pow(ratio, s);
    const th = theta0 + st.wind * turn * s;
    PX[i] = rho * Math.cos(th);
    PY[i] = rho * Math.sin(th);
    if (i > 0) {
      const run = Math.hypot(PX[i] - PX[i - 1], PY[i] - PY[i - 1]);
      length += run;
      // The way across the arc here: square to the step.
      const k = run > 0 ? 1 / run : 0;
      NX[i - 1] = -(PY[i] - PY[i - 1]) * k;
      NY[i - 1] = (PX[i] - PX[i - 1]) * k;
    }
    LENGTHS[i] = length;
  }
  {
    let at = 0;
    for (let q = 0; q < SEG_N; q += 1) {
      while (at < ARC - 1 && LENGTHS[at + 1] < (q / SEG_N) * length) at += 1;
      SEG_AT[q] = at;
    }
  }
  {
    let any = 0;
    for (let i = 0; i < ARC; i += 1) {
      const ax = hx + PX[i];
      const ay = hy + PY[i];
      const bx = hx + PX[i + 1];
      const by = hy + PY[i + 1];
      const on = Math.max(ax, bx) + OFF_LINE >= 0 && Math.min(ax, bx) - OFF_LINE < w && Math.max(ay, by) + OFF_LINE >= 0 && Math.min(ay, by) - OFF_LINE < h ? 1 : 0;
      SEG_ON[i] = on;
      any |= on;
    }
    // Nothing of it on the screen.
    if (any === 0) return 0;
  }
  for (let c = 0; c < (st.colours.length === 2 ? 2 : 1); c += 1) for (let q = 0; q < HEATS; q += 1) HEAT[c * HEATS + q] = mix(st.colours[c], st.white, (q + 0.5) / HEATS);
  const spacing = Math.min(2.2, Math.max(0.6, 0.5 + r * 0.03));
  const slots = Math.min(SLOTS, Math.max(6, Math.floor(length / spacing)));
  const braid = st.colours.length === 2;
  const lean = Math.min(1, D / 24);
  const flow = st.phase - Math.floor(st.phase);
  let set = 0;
  let seg = 0;
  for (let j = 0; j < slots; j += 1) {
    // Where along the arc (0: the galaxy, 1: the ring): the slot's own place moved on by the flow, wrapped round.
    let u = (j + flow) / slots;
    if (u >= 1) u -= 1;
    if (u < showing.rear || u > showing.front) continue;
    const a = u * length;
    // The segment: guessed from the table of where each 1/64th of the length falls, then walked to (a step or two).
    seg = SEG_AT[Math.min(SEG_N - 1, Math.floor(u * SEG_N))];
    while (seg > 0 && LENGTHS[seg] > a) seg -= 1;
    while (seg < ARC - 1 && LENGTHS[seg + 1] < a) seg += 1;
    if (SEG_ON[seg] === 0) continue;
    // The stream thins at both ends of what shows, so neither is a cut.
    const edge = Math.min((u - showing.rear) / 0.08, (showing.front - u) / 0.08, 1);
    const keep = (0.7 + 0.25 * u) * showing.strength * (edge < 1 ? Math.max(0, edge) : 1);
    if (luck(id * 7 + 1, j) >= keep) continue;
    const span = LENGTHS[seg + 1] - LENGTHS[seg];
    const q = span > 0 ? (a - LENGTHS[seg]) / span : 0;
    const px = PX[seg] + (PX[seg + 1] - PX[seg]) * q;
    const py = PY[seg] + (PY[seg + 1] - PY[seg]) * q;
    const nx = NX[seg];
    const ny = NY[seg];
    // Across the arc: a scatter that narrows toward the ring (a pair's two strands cross over each other as they wind).
    const across = (0.9 + (2.6 + Math.min(r * 0.3, 7)) * lean * (1 - u * u)) * (luck(id * 7 + 2, j) + luck(id * 7 + 3, j) - 1);
    let strand = 0;
    let braided = 0;
    if (braid) {
      strand = luck(id * 7 + 4, j) < 0.5 ? 0 : 1;
      braided = (strand === 0 ? 1 : -1) * (0.7 + 0.5 * lean) * Math.cos(u * 11 + id);
    }
    const x = Math.round(hx + px + nx * (across + braided));
    const y = Math.round(hy + py + ny * (across + braided));
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    // Nothing on the disc or its clear cell.
    if ((x - hx) * (x - hx) + (y - hy) * (y - hy) <= (r + 1) * (r + 1)) continue;
    pixels[y * w + x] = HEAT[strand * HEATS + Math.min(HEATS - 1, Math.floor(Math.min(0.85, 0.08 + u * u * 0.8) * HEATS))];
    set += 1;
  }
  return set;
}

/** The dots a frame may stream: a galaxy within LEAD of being taken. */
type Candidate = { i: number; k: number; left: number };

/**
 * Every galaxy inside its last three minutes, drawn as a stream into the hole that owns it (the pair's other dot, from `pair`, as a second
 * colour: one stream for the two). `colourOf(i)`: a galaxy's own colour at its brightness (the sim's, as the web's far galaxies read it);
 * `white`: the colour the ring heats to. `skip(i)`: a dot with no stream. Nothing from POINT B, nor before COSMIC DAWN.
 * Biggest hurry first, `MOST` at most. `tell(k)`: said once for each stream that has set a grain, with its hole (the words count by it). Returns the grains set.
 */
export function drawStreams(pixels: Uint32Array, w: number, h: number, frame: UniverseFrame, colourOf: (i: number) => number, white: number, skip?: (i: number) => boolean, pair?: (i: number) => number, tell?: (k: number) => void): number {
  const { cycle, rails } = frame;
  if (!STREAMS.on || rails.f >= STILL_FROM || rails.f < LIT_FROM) return 0;
  const n = cycle.matter.n;
  const t = rails.t;
  const swallow = cycle.swallow;
  const { s, ox, oy, ws, hs, free } = frame;
  // Only holes that show (a copy of one within SEE cells of the screen): the cap below keeps the soonest, and the soonest of the whole
  // universe are mostly at holes nobody is looking at.
  const shows = new Map<number, boolean>();
  const near = (c: number, size: number): boolean => c + SEE >= 0 && c - SEE < size;
  const showsHole = (k: number): boolean => {
    let v = shows.get(k);
    if (v === undefined) {
      v = frame.copiesOf(rails.holeX[k] * s - ox, ws, w, SEE, free).some((c) => near(c, w)) && frame.copiesOf(rails.holeY[k] * s - oy, hs, h, SEE, free).some((c) => near(c, h));
      shows.set(k, v);
    }
    return v;
  };
  // The galaxy too: the stream shows first at the galaxy's end (it grows in from there), so a galaxy on screen with its hole far off still streams.
  const showsGalaxy = (i: number): boolean =>
    frame.copiesOf(rails.matterX[i] * s - ox, ws, w, SEE, free).some((c) => near(c, w)) && frame.copiesOf(rails.matterY[i] * s - oy, hs, h, SEE, free).some((c) => near(c, h));
  let list: Candidate[] | null = null;
  for (let i = 0; i < n; i += 1) {
    const left = swallow[i] - t;
    if (!(left > 0) || left > LEAD * (STAGE_S.lean / STAGE_S.lead)) continue;
    if (cycle.by[i] !== BY_HOLE) continue; // (What the edge takes falls into no hole.)
    const k = cycle.owner[i];
    if (!(rails.holeMass[k] > 0)) continue;
    if (skip !== undefined && skip(i)) continue;
    if (!showsHole(k) && !showsGalaxy(i)) continue;
    (list ??= []).push({ i, k, left });
  }
  if (list === null) return 0;
  if (list.length > MOST) list = list.sort((a, b) => a.left - b.left).slice(0, MOST);
  const used = new Set<number>();
  let set = 0;
  for (const { i, k, left } of list) {
    if (used.has(i)) continue;
    const showing = showingAt(left);
    if (showing === null) continue;
    const mate = pair !== undefined ? pair(i) : -1;
    const colours: [number] | [number, number] = mate >= 0 && mate !== i ? [colourOf(i), colourOf(mate)] : [colourOf(i)];
    if (mate >= 0) used.add(mate);
    const r = frame.discOf(rails.holeMass[k], s, h) * (frame.grown?.(k) ?? 1);
    const id = cycle.holes[k].id * 131 + i;
    const wind = (hash(0x3b91, cycle.holes[k].id) & 1) === 0 ? 1 : -1;
    // The hole at each copy that shows, the galaxy at the copy of its own nearest it (a universe's wrap is `ws` by `hs` cells).
    const wrapX = free ? (v: number): number => v - ws * Math.round(v / ws) : (v: number): number => v;
    const wrapY = free ? (v: number): number => v - hs * Math.round(v / hs) : (v: number): number => v;
    const ddx = wrapX((rails.matterX[i] - rails.holeX[k]) * s);
    const ddy = wrapY((rails.matterY[i] - rails.holeY[k]) * s);
    const reach = Math.hypot(ddx, ddy) + 2;
    const had = set;
    for (const cx of frame.copiesOf(rails.holeX[k] * s - ox, ws, w, reach, free)) {
      for (const cy of frame.copiesOf(rails.holeY[k] * s - oy, hs, h, reach, free)) {
        set += drawStream(pixels, w, h, { gx: cx + ddx, gy: cy + ddy, hx: cx, hy: cy, r, showing, phase: rails.f * FLOW, id, wind, colours, white });
      }
    }
    if (set > had) tell?.(k);
  }
  return set;
}

/**
 * With the map drawn this many screens wide a hole's streams are long enough to be told apart (at mid-hour about four rolls in from the resting view); from
 * farther off the words say to roll in. (By the map and not by the hole's disc: a disc grows slower than the way the streams go.)
 */
export const SEEN_FROM = 7;
let UNSEEN = new Uint32Array(0);
/**
 * How many galaxies are winding into hole `k`, for its hover, counted by the drawing itself on a sheet nobody sees, so that the words and the picture can't
 * disagree (many more are due than are drawn: the soonest `MOST`, and none already at the ring). `near`: they can be told apart as the view is. If not, `many` is
 * what one will see once that near, with the hole in the middle.
 */
export function windingIn(w: number, h: number, frame: UniverseFrame, k: number, skip?: (i: number) => boolean): { many: number; near: boolean } {
  const { rails, s, ws, hs } = frame;
  const wide = Math.min(ws / w, hs / h);
  const near = wide >= SEEN_FROM;
  const by = near ? 1 : SEEN_FROM / wide;
  const seen = near ? frame : { ...frame, s: s * by, ox: rails.holeX[k] * s * by - w / 2, oy: rails.holeY[k] * s * by - h / 2, ws: ws * by, hs: hs * by, free: true };
  if (UNSEEN.length !== w * h) UNSEEN = new Uint32Array(w * h);
  let many = 0;
  drawStreams(UNSEEN, w, h, seen, () => 0, 0, skip, undefined, (hole) => {
    if (hole === k) many += 1;
  });
  return { many, near };
}
