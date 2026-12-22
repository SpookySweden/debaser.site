import { dye, mix, type EngineEnv, type Palette } from '../engine';
import { measuresAt, spreadAt } from './cosmology';
import { heightOf, LIFT, liftsOf, zoomOf } from './lift';
import { EDGE, edged, MARK_INK } from './map-marks';
import { LETTER, wordCells, wordWidth } from './map-words';
import { KIND_IDS, patchIndexOf, PLACE_IDS, placesOf } from './places';
import { H, W } from './rails';
import { lyWords } from './readout';
import { holesShown, UNIVERSE_LY, type CyclicalState } from './sim';
import { trueShare } from './width-words';

/**
 * THE WAY TO THE LIGHT (docs/lanes/home-off/FEEDBACK.md, 2026-12-22): with HOME switched off, somebody rolled in on an empty part of
 * the web had a black screen and nothing to say where to go. So HOME's dotted line at the screen's edge points to the nearest lit
 * galaxy instead, with what it is and how far beside it; before any is lit, to the nearest thread. It stands while nothing lit is on
 * the screen, and goes when something is. A dotted line and type, in the theme's moon-ink: no drawing (art.md).
 *
 * Luke has poor eyesight: the letters are never under `WORDS.tall`, and they keep off the screen's middle, the pointer and what
 * the hover says beside it, the black holes, the bars, the ruler, and the corner's label.
 */

/** Screen pixels. `tall`: the least a letter is; `gap`: between the line, the words and each other. */
export const WORDS = { tall: 24, gap: 12 };
/**
 * Screen pixels kept clear along the sides, past the bars: `side` everywhere, `ruler` on the right (the page's ruler), `label` where the corner's label is (under the web; over
 * it in SANDBOX, `wide` across, with `strip` for its strip under it). They are the page's, laid over the sky: the engine is not told of them.
 */
export const CLEAR = { side: 16, ruler: 172, label: 190, wide: 540, strip: 190 };
/** Kept clear round the pointer, its hover label to its right, and half the square kept clear in the screen's middle, as a share of its height. */
const HAND = { left: 48, up: 48, right: 320, down: 64 };
const MIDDLE = 0.15;
/** Kept clear round a black hole for its ring and light: so many of its discs across (never more than `most` of the screen's height past its edge), or in a crowd of them `least`. */
const HOLE = { ring: 3, least: 1.4, most: 0.12 };
/** A galaxy the view has gone by, or more than half faded as it does (`lift.ts` `pickDot`): it is not there to be seen, so neither counted nor pointed at. */
const GONE_BY = (LIFT.fade + LIFT.gone) / 2;

type Rect = { x0: number; y0: number; x1: number; y1: number };
/** Where it points (`ux`, `uy`: a unit step), the line's outer end, its words and where they start, and how many cells a letter's cell is. */
export type LightWay = { dot: number; x: number; y: number; ux: number; uy: number; size: number; words: { text: string; x: number; y: number }[] };

const nearOn = (d: number, span: number): number => d - span * Math.round(d / span);
const meet = (a: Rect, b: Rect): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

const within = (r: Rect, x: number, y: number): boolean => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1;

/**
 * The galaxy to point at (its dot, how far off on the web), or null while a lit one is on the screen (in `open`, the sky clear of the bars and
 * SANDBOX's strip, and not under the corner's `label`), or none is left. Before any is lit, a thread's: dim things, so it is pointed at until it is well in (in `room`).
 */
export function wayTo(state: CyclicalState, env: EngineEnv, open: Rect, room: Rect, label: Rect): { dot: number; lit: boolean; dx: number; dy: number } | null {
  const { cycle, rails } = state;
  const { cam } = state.root;
  const { f, matterX, matterY, matterIn } = rails;
  const { place } = placesOf(cycle);
  const { lift } = liftsOf(cycle);
  const height = heightOf(cam.z, cam.lift ?? 0);
  const s = Math.max(env.w / W, env.h / H) * spreadAt(f);
  let best = -1;
  let bestD = Infinity;
  let anyLit = false;
  let threadSeen = false;
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (matterIn[i] === 1) continue;
    const lit = cycle.ignite[i] <= f;
    if (!lit && (anyLit || place[patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i])] !== THREAD)) continue;
    if (lit && !anyLit) [anyLit, best, bestD] = [true, -1, Infinity];
    const zoom = zoomOf(height, lift[i]);
    if (zoom <= 0 || zoom > GONE_BY) continue;
    const dx = nearOn(matterX[i] - cam.x, W);
    const dy = nearOn(matterY[i] - cam.y, H);
    const x = env.w / 2 + dx * s * zoom;
    const y = env.h / 2 + dy * s * zoom;
    if (lit && within(open, x, y) && !within(label, x, y)) return null;
    if (!lit && within(room, x, y)) threadSeen = true;
    const d = dx * dx + dy * dy;
    if (d < bestD) [best, bestD] = [i, d];
  }
  if (best < 0 || (!anyLit && threadSeen)) return null;
  return { dot: best, lit: anyLit, dx: nearOn(matterX[best] - cam.x, W), dy: nearOn(matterY[best] - cam.y, H) };
}
const THREAD = PLACE_IDS.indexOf('thread');

/** The sky between the bars along the top and the foot (the only solid things as wide as the screen). */
function between(env: EngineEnv): Rect {
  const open = { x0: 0, y0: 0, x1: env.w, y1: env.h };
  for (const box of env.solids) {
    if (box.x0 > 0 || box.x1 < env.w) continue;
    if (box.y0 <= 0 && box.y1 < env.h / 2) open.y0 = Math.max(open.y0, box.y1);
    if (box.y1 >= env.h && box.y0 > env.h / 2) open.y1 = Math.min(open.y1, box.y0);
  }
  return open;
}

/** Where the words may stand by the line, best first: which side, and how far along it from its middle, as a share of it. */
const PLACES = [0, 0.5, -0.5].flatMap((on) => [[1, on], [-1, on]]);

/** The line and its words now, or null. `cell`: how many screen pixels a cell is. */
export function lightWay(state: CyclicalState, env: EngineEnv, cell: number): LightWay | null {
  const { w, h } = env;
  const open = between(env);
  const cells = (px: number): number => Math.ceil(px / cell);
  const { on: sandbox } = state.root.sandbox;
  const third = h * 0.3;
  const room: Rect = {
    x0: cells(CLEAR.side),
    y0: open.y0 + Math.min(third, cells(sandbox ? CLEAR.label : CLEAR.side)),
    x1: w - Math.min(w * 0.3, cells(CLEAR.ruler)),
    y1: open.y1 - Math.min(third, cells(sandbox ? CLEAR.strip : CLEAR.label)),
  };
  const label = sandbox ? { x0: 0, y0: 0, x1: cells(CLEAR.wide), y1: room.y0 } : { x0: 0, y0: room.y1, x1: cells(CLEAR.wide), y1: h };
  // (Under SANDBOX's strip nothing is seen.)
  if (sandbox) open.y1 = room.y1;
  const to = wayTo(state, env, open, room, label);
  if (to === null) return null;
  const far = Math.hypot(to.dx, to.dy) || 1;
  const [ux, uy] = [to.dx / far, to.dy / far];
  const f = state.rails.f;
  const q = state.cycle.matter;
  const says = [to.lit ? `${KIND_IDS[placesOf(state.cycle).kind[patchIndexOf(q.qx[to.dot], q.qy[to.dot])]]} galaxy`.toUpperCase() : 'NEAREST THREAD'];
  // (Measured as the corner's VIEW and WIDTH are; nothing where there is nothing to measure against.)
  if (measuresAt(f).size) says.push(lyWords(far * UNIVERSE_LY * spreadAt(f) * trueShare(f)));

  const gap = cells(WORDS.gap);
  const wide = (size: number): number => Math.max(...says.map(wordWidth)) * size;
  // (On a screen too narrow for them so big, as big as they go.)
  let size = Math.ceil(WORDS.tall / (LETTER.h * cell));
  while (size > 1 && wide(size) > w * 0.45) size -= 1;
  const tw = wide(size);
  const th = says.length * LETTER.h * size + (says.length - 1) * gap;

  const taken: Rect[] = [{ x0: w / 2 - h * MIDDLE, y0: h / 2 - h * MIDDLE, x1: w / 2 + h * MIDDLE, y1: h / 2 + h * MIDDLE }];
  const at = env.pointer;
  if (at !== null) taken.push({ x0: at.x - cells(HAND.left), y0: at.y - cells(HAND.up), x1: at.x + cells(HAND.right), y1: at.y + cells(HAND.down) });
  const holes = holesShown(state, env);
  const round = (share: number): Rect[] =>
    holes.map(({ x, y, r }) => {
      const out = Math.min(r * share, r + h * HOLE.most);
      return { x0: x - out, y0: y - out, x1: x + out, y1: y + out };
    });

  // Along the line from the middle to where it meets the room's edge: there, or as little nearer as leaves the words a place beside it.
  const reach = (step: number, mid: number, low: number, high: number): number => (step === 0 ? Infinity : ((step > 0 ? high : low) - mid) / step);
  const edge = Math.min(reach(ux, w / 2, room.x0, room.x1), reach(uy, h / 2, room.y0, room.y1));
  for (const share of holes.length > 0 ? [HOLE.ring, HOLE.least] : [1]) {
    const off = [...taken, ...round(share)];
    for (let t = edge; t >= Math.min(edge, EDGE.long * 1.5); t -= 4) {
      const end = { x: w / 2 + ux * t, y: h / 2 + uy * t };
      const mid = { x: end.x - (ux * EDGE.long) / 2, y: end.y - (uy * EDGE.long) / 2 };
      // (Beside its middle, or slid half its length toward either end.)
      for (const [side, on] of PLACES) {
        // (Off to one side of the line, as near as leaves the gap, slid along inside the room.)
        const most = (tw + th) / 2 + 2 * gap;
        for (let by = 0; by <= most; by += 2) {
          const x = Math.round(Math.max(room.x0, Math.min(room.x1 - tw, mid.x + ux * on * EDGE.long - uy * side * by - tw / 2)));
          const y = Math.round(Math.max(room.y0, Math.min(room.y1 - th, mid.y + uy * on * EDGE.long + ux * side * by - th / 2)));
          const box = { x0: x, y0: y, x1: x + tw, y1: y + th };
          const way = { dot: to.dot, ...end, ux, uy, size, words: says.map((text, n) => ({ text, x, y: y + n * (LETTER.h * size + gap) })) };
          if (!clearOfLine(box, way, gap)) continue;
          if (!off.some((r) => meet(box, r))) return way;
          break;
        }
      }
    }
  }
  // (No such place: the line alone, never words over what is there.)
  return { dot: to.dot, x: w / 2 + ux * edge, y: h / 2 + uy * edge, ux, uy, size, words: [] };
}

/** Whether every dot of the line is `gap` cells or more from the words' box. */
function clearOfLine(box: Rect, way: { x: number; y: number; ux: number; uy: number }, gap: number): boolean {
  for (let k = 0; k <= EDGE.long; k += 3) {
    const x = way.x - way.ux * k;
    const y = way.y - way.uy * k;
    if (x > box.x0 - gap && x < box.x1 + gap && y > box.y0 - gap && y < box.y1 + gap) return false;
  }
  return true;
}

/** Drawn over the web (`map-marks.ts` `drawMapMarks`), each cell with a dark edge where the ground is bright. */
export function drawLightWay(state: CyclicalState, pixels: Uint32Array, palette: Palette, env: EngineEnv, cell: number, ground: number): void {
  const way = lightWay(state, env, cell);
  if (way === null) return;
  const { w, h } = env;
  const ink = dye(palette, 'moon-ink');
  const line = new Set<number>();
  const words = new Set<number>();
  const put = (into: Set<number>, x: number, y: number): void => {
    if (x >= 0 && x < w && y >= 0 && y < h) into.add(y * w + x);
  };
  // Dots of 2 cells by 2, 2 apart: HOME's line was 1 by 1.
  for (let k = 0; k < EDGE.long; k += 4) {
    const x = Math.round(way.x - way.ux * k) - 1;
    const y = Math.round(way.y - way.uy * k) - 1;
    for (let n = 0; n < 4; n += 1) put(line, x + (n % 2), y + (n >> 1));
  }
  for (const { text, x, y } of way.words) {
    const across = wordWidth(text);
    for (const c of wordCells(text, 0, 0, across, LETTER.h)) {
      for (let n = 0; n < way.size * way.size; n += 1) put(words, x + (c % across) * way.size + (n % way.size), y + Math.floor(c / across) * way.size + Math.floor(n / way.size));
    }
  }
  edged(pixels, w, h, line, mix(ground, ink, MARK_INK.edge), ground);
  edged(pixels, w, h, words, mix(ground, ink, MARK_INK.home), ground);
}
