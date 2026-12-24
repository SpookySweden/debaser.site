/* OMEGA's picture, THE AFTERGLOW: the last picture, dimmed, laid under this one. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import type { Values } from '../knobs';
import { layByKernel, PACKED, placeBeside, placeFor } from './packed';
import { type StarState, num } from './state';

/**
 * AFTERGLOW (STARFIELDPLUS-3 step 5): the half-life of the glow, in seconds; 0: no glow at all. 10 (the default since R1201-31):
 * 0.04 s, a bright tail about 0.07 s; 30: 0.36 s, so a bright planet's tail glows on for about 0.6 s and a faint star's for
 * 0.2 s; 50: 1 s; 100: 4 s, a long exposure (a bright tail 6 s).
 */
export function afterglowHalf(values: Values): number {
  const part = num(values, 'afterglow') / 100;
  return part > 0 ? 4 * part * part : 0;
}

/**
 * A gap longer than this between two drawings drops the glow instead of fading it: the tab asleep, and the still sky under
 * reduced motion, whose every frame comes `stillSteps` (30, half a second) after the last, so it never glows. Running, the
 * thread draws after at most three steps (0.05 s).
 */
export const GLOW_GAP = 0.25;
/** EYE ADJUSTING: a gap longer than this between two drawings (the tab asleep, the still sky) starts the eye afresh. */
export const EYE_GAP = 0.5;
/**
 * Each colour fades toward this far below black and stops at black, as a phosphor's light does: a faint dot is gone in about a
 * third of the time a bright one takes, so the faint galaxy band does not smear into dashes while a planet leaves its tail.
 */
export const GLOW_SINK = 128;

/**
 * One drawing with an earlier one's glow laid under it: for every dot and colour the brighter of what is drawn now and the
 * earlier drawing (`from`) faded by `fade` (0 to 1: 0.5 after one half-life) toward GLOW_SINK below black, written to `into`
 * (which may be `from`). Drawings are kept three colours a dot in fractions (whole steps would make a glow drawn often fade
 * faster than one drawn seldom); the fade is the same however the time is cut into drawings. Behind everything is black (0),
 * so the glow fades toward the page behind; a dot faded to black in every colour is bare again (0, the theme's ground shows).
 */
export function layGlow(from: Float32Array, into: Float32Array, pixels: Uint32Array, fade: number): void {
  // (x + GLOW_SINK) * fade - GLOW_SINK, as x * fade + below; the loop runs over every dot of the sky, so it reads each kept
  // colour once and packs the dot itself (the same numbers as pixel() and Math.round for these, which are never below 0).
  const below = GLOW_SINK * fade - GLOW_SINK;
  const count = pixels.length;
  for (let i = 0, j = 0; i < count; i += 1, j += 3) {
    const now = pixels[i];
    const fr = from[j];
    const fg = from[j + 1];
    const fb = from[j + 2];
    const nr = now & 255;
    const ng = (now >>> 8) & 255;
    const nb = (now >>> 16) & 255;
    if (now === 0 ? fr === 0 && fg === 0 && fb === 0 : fr <= nr && fg <= ng && fb <= nb) {
      // Nothing kept here is brighter than the drawing, and a fade only dims: the drawing as it is (bare, or most of a
      // lit sky).
      into[j] = nr;
      into[j + 1] = ng;
      into[j + 2] = nb;
      continue;
    }
    let r = fr * fade + below;
    let g = fg * fade + below;
    let b = fb * fade + below;
    if (r < 0) r = 0;
    if (g < 0) g = 0;
    if (b < 0) b = 0;
    if (now !== 0) {
      if (nr > r) r = nr;
      if (ng > g) g = ng;
      if (nb > b) b = nb;
    } else if (r < 0.5 && g < 0.5 && b < 0.5) {
      into[j] = 0;
      into[j + 1] = 0;
      into[j + 2] = 0;
      continue;
    }
    into[j] = r;
    into[j + 1] = g;
    into[j + 2] = b;
    pixels[i] = ((255 << 24) | ((b + 0.5) << 16) | ((g + 0.5) << 8) | (r + 0.5)) >>> 0;
  }
}

/**
 * OMEGA's glow: the same (`layGlow`), each dot's three colours kept in one number, in quarter steps (a third of the memory to
 * go through: at the heart of a galaxy the glow cost more than anything drawn there). `turn` (0 to 1, another each drawing) is
 * where the quarters are cut, so that a slow fade is neither quicker nor slower for being counted in them.
 * Laid by a small kernel where `from` and `into` lie in one's memory (`packed.ts`), else cell by cell here: the same cells.
 * `ground`: the empty sky's own colour. A trail over empty sky fades as ever but is shown no darker than that, or its end is a black speck on a lighter page (`on-page.ts`).
 */
export function layPacked(from: Uint32Array, into: Uint32Array, pixels: Uint32Array, fade: number, turn: number, ground = 0): void {
  const [gr, gg, gb] = [(ground & 255) << 2, ((ground >>> 8) & 255) << 2, ((ground >>> 16) & 255) << 2];
  for (let v = 0; v < 1024; v += 1) faded[v] = Math.max(0, Math.floor(4 * ((v / 4 + GLOW_SINK) * fade - GLOW_SINK) + turn));
  const kernel = layByKernel(from, into, pixels, faded, fade, 4 * GLOW_SINK * (fade - 1) + turn, ground);
  PACKED.last = kernel ? 'kernel' : 'plain';
  if (kernel) return;
  const count = pixels.length;
  for (let i = 0; i < count; i += 1) {
    const now = pixels[i];
    const kept = from[i];
    if (kept === 0) {
      into[i] = ((now & 0xff) << 2) | ((now & 0xff00) << 4) | ((now & 0xff0000) << 6);
      continue;
    }
    let r = faded[kept & 1023];
    let g = faded[(kept >>> 10) & 1023];
    let b = faded[kept >>> 20];
    if (now !== 0) {
      const nr = (now & 0xff) << 2;
      const ng = (now & 0xff00) >>> 6;
      const nb = (now & 0xff0000) >>> 14;
      if (r <= nr && g <= ng && b <= nb) {
        into[i] = nr | (ng << 10) | (nb << 20);
        continue;
      }
      if (nr > r) r = nr;
      if (ng > g) g = ng;
      if (nb > b) b = nb;
    } else if (r < 2 && g < 2 && b < 2) {
      into[i] = 0;
      continue;
    }
    into[i] = r | (g << 10) | (b << 20);
    if (now === 0) {
      if (r <= gr && g <= gg && b <= gb) continue;
      if (r < gr) r = gr;
      if (g < gg) g = gg;
      if (b < gb) b = gb;
    }
    pixels[i] = (0xff000000 | (((b + 2) >> 2) << 16) | (((g + 2) >> 2) << 8) | ((r + 2) >> 2)) >>> 0;
  }
}
const faded = new Uint16Array(1024);

/** A drawing as OMEGA's glow keeps it. */
export function packedOf(pixels: Uint32Array, kept = placeFor(pixels.length)): Uint32Array {
  for (let i = 0; i < pixels.length; i += 1) kept[i] = ((pixels[i] & 0xff) << 2) | ((pixels[i] & 0xff00) << 4) | ((pixels[i] & 0xff0000) << 6);
  return kept;
}

/** A drawing as the glow keeps it: three colours a dot. */
export function glowOf(pixels: Uint32Array): Float32Array {
  const kept = new Float32Array(pixels.length * 3);
  for (let i = 0, j = 0; i < pixels.length; i += 1, j += 3) {
    const p = pixels[i];
    kept[j] = p & 255;
    kept[j + 1] = (p >>> 8) & 255;
    kept[j + 2] = (p >>> 16) & 255;
  }
  return kept;
}

/**
 * AFTERGLOW after a drawing: lays under it the drawing of the last earlier instant, dimmed by the time passed on the engine's
 * own clock, so a slow machine's glow lasts as long. A drawing again of the same instant (a knob moved while the sky rests, a
 * screen that draws faster than the steps) is laid on that same earlier drawing, never on itself, so a knob turned down shows
 * at once and nothing piles up.
 */
export function keepGlow(state: StarState, values: Values, pixels: Uint32Array, part: number, ground = 0): void {
  const half = afterglowHalf(values) * part;
  if (half <= 0) {
    // AFTERGLOW 0 (or down by the ground): the drawing as it is, nothing kept (turned up again, it starts afresh).
    state.glow = null;
    state.glowBase = null;
    return;
  }
  const packed = state.features.omega;
  const size = packed ? pixels.length : pixels.length * 3;
  // (OMEGA's is kept where the last was, if that has its size.)
  const place = packed && state.glow instanceof Uint32Array && state.glow.length === size ? state.glow : undefined;
  const keep = (): Float32Array | Uint32Array => (packed ? packedOf(pixels, place) : glowOf(pixels));
  const gap = state.clock - state.glowAt;
  // None kept yet, a new size of sky, or a long gap (the tab asleep): this drawing starts the glow.
  if (state.glow === null || state.glow.length !== size || gap < 0 || gap > GLOW_GAP) {
    state.glow = keep();
    state.glowAt = state.clock;
    state.glowBase = null;
    return;
  }
  if (gap > 0) {
    // A new instant: the drawing kept so far is what this one is laid on (its buffer reused for the new one).
    const into = state.glowBase ?? (packed ? placeBeside(state.glow as Uint32Array) : new Float32Array(size));
    state.glowBase = state.glow;
    state.glowBaseAt = state.glowAt;
    state.glow = into;
    state.glowAt = state.clock;
  } else if (state.glowBase === null) {
    // The first instant drawn again: nothing earlier to lay under it.
    state.glow = keep();
    return;
  }
  const fade = 0.5 ** ((state.clock - state.glowBaseAt) / half);
  if (packed) layPacked(state.glowBase as Uint32Array, state.glow as Uint32Array, pixels, fade, (state.clock * 37.0820393) % 1, ground);
  else layGlow(state.glowBase as Float32Array, state.glow as Float32Array, pixels, fade);
}
