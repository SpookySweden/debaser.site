/**
 * BOUNCE, RIPPLE and EYE ADJUSTING (R1201-40 push 4; SPEC-backgrounds.md, "R1201-40 push 4"). Luke, 2026-12-01: "for the
 * starfield, make it so that zooming with lods is much cooler with a slighly rippling or bouncing affect and an eye adjusting
 * affect ... this is where the lods take most affect, they load in ripples kind of/"; 2026-12-02, to "how much should the zoom
 * bounce when you roll the wheel?": "Gentle (Recommended)" (4%, 0.6 s).
 *
 * - BOUNCE: the wheel sets where the zoom is going (`Visit.zoom`); the zoom drawn (`Visit.shown`) follows on a spring run on the
 *   zoom's logarithm (the zoom spans 0.03 to thousands), so one roll overshoots about 4% and settles in about 0.6 s, and no
 *   jump, however big, overshoots more than 4%.
 * - RIPPLE: every sun and planet drawn has a rung (its level of detail), picked from where the zoom is going with a little slack
 *   either way (`SLACK`), so the bounce's overshoot never changes it twice. A change of rung spreads from the middle of the disc
 *   over `RIPPLE` seconds: inside the ring the new look, outside the old, one lighter cell of seam at its front.
 * - EYE ADJUSTING: a stepped exposure (`LEVELS`). The screen suddenly bright, the picture dims a step or more and comes back
 *   over about 1.2 s; suddenly dark (pulled back from something bright), it starts dim and brightens in over about 1.5 s. Back
 *   up never faster than one level a 0.2 s. Measured as how many times brighter or darker (a zoom into a giant doubles the
 *   light; a starfield screen is mostly black, so a fixed amount of light would hardly ever be crossed). The far stages' cells are left as drawn, so the far stars keep DISTANT_FLOOR.
 * Under reduced motion none of the three runs.
 */
import { mix, pixel } from '../engine';

/* ------------------------------------------------------------------ BOUNCE */

/**
 * OMEGA: the most the zoom moves in a frame on CYCLICAL's web (`../cyclical/sim.ts`) and at a galaxy's far end (`step-visit.ts`).
 * A picture is three frames at the most (a busy page), so no picture moves by more than one roll of the wheel, 1.25, however much
 * is still to be caught up (SMOOTH ROLLS, 2026-12-22: past the hand-over the web went twice as fast as the galaxy had).
 */
export const ROLL_PACE = Math.log(1.25) / 3;
/** OMEGA: the zoom drawn follows the wheel as the cosmos's web does (0.3 of the way a thirtieth of a second, on its logarithm: `step-visit.ts` easeZoom). */
export const ROAD_EASE = 1 - Math.sqrt(0.7);
/** M1: the most the zoom drawn moves in a frame (C's 1.2x: what is followed grows or shrinks no faster on the screen). */
export const MOST_ZOOM = Math.log(1.2);
/**
 * INTO A GAS WORLD, near its clouds: a roll sets off softly, each step so much faster than the last at the most (its logarithm), and is on its usual pace some three steps later. Near by a
 * roll takes the view half its height in a moment: at a blow it is a jerk, and nobody could foretell it (`gas/rings.ts` works out what is near for where the camera will be).
 */
const SETS_OFF = 0.006;
/** ...and the most it moves in a step there: a flurry of rolls (ten a second) is a glide between the heads, a single roll hardly comes to it. */
export const GLIDES = 0.029;
export const softly = (step: number, last: number): number => (step > 0 ? Math.min(step, Math.max(0, last) + SETS_OFF, GLIDES) : Math.max(step, Math.min(0, last) - SETS_OFF, -GLIDES));
/** How many steps (sixtieths of a second) after the wheel the view sets off there: as long as it takes to work out what is near for the new place. Without it the first pictures of every roll were torn. */
export const HEARD = 6;
/** Where the zoom drawn will be in `steps` more, near those clouds, the wheel left as it is (`last`: its last step, the logarithm; `heard`: what the wheel said in the last `HEARD` steps, the next to be followed first). */
export function zoomIn(zoom: number, shown: number, last: number, steps: number, heard: readonly number[] = []): number {
  let at = Math.log(shown), pace = last;
  for (let n = 0; n < steps; n += 1) { pace = softly(Math.max(-MOST_ZOOM, Math.min(MOST_ZOOM, (Math.log(heard[n] ?? zoom) - at) * ROAD_EASE)), pace); at += pace; }
  return Math.exp(at);
}

/** The spring: how fast (radians a second) and how damped. One roll (x1.22) then overshoots 4% and settles in 0.6 s. */
export const SPRING = { omega: 14.5, damping: 0.435 };
/** However far it goes, never more than 4% past where it is going. */
export const OVERSHOOT_MOST = Math.log(1.04);

/** What the spring needs of a visit: where the zoom is going, the zoom drawn, and how fast that changes (its log, a second). */
export type Springy = { zoom: number; shown: number; swing: number };

/** One step (1/60 s) of the zoom drawn toward where it is going. `still` (reduced motion): it is there at once. */
export function springStep(visit: Springy, still: boolean): void {
  if (still || !(visit.shown > 0)) {
    visit.shown = visit.zoom;
    visit.swing = 0;
    return;
  }
  const goal = Math.log(visit.zoom);
  const was = Math.log(visit.shown) - goal;
  const { omega, damping } = SPRING;
  visit.swing += (-omega * omega * was - 2 * damping * omega * visit.swing) / 60;
  let off = was + visit.swing / 60;
  // Moving away from where it is going and more than 4% past it: stopped there (just come past the 4%, or across where it is
  // going in this one step: put at the 4%; already farther, the roll turned back: stopped where it is).
  if (Math.abs(off) > OVERSHOOT_MOST && off * visit.swing > 0) {
    if (Math.abs(was) <= OVERSHOOT_MOST || was * off < 0) off = Math.sign(off) * OVERSHOOT_MOST;
    visit.swing = 0;
  }
  // Settled: exactly there, so a still view is the view it always was.
  if (Math.abs(off) < 1e-5 && Math.abs(visit.swing) < 1e-4) {
    off = 0;
    visit.swing = 0;
  }
  visit.shown = Math.exp(goal + off);
}

/* ------------------------------------------------------------------ RIPPLE */

/** How long a ripple takes to cross a disc, in seconds; how much slack each side of a rung's edge (5%). */
export const RIPPLE = 0.4;
export const SLACK = 1.05;
/** The seam at the ring's front: the new look this much toward white. */
export const SEAM = 0.35;
/** Not drawn for longer than this (seconds), a body's rung is forgotten: seen again, it is picked afresh, with no ripple. */
const FORGET = 0.5;

/** A body's rung: which, the one before it, when it changed (the clock), when the body was last drawn. */
export type Rung = { rung: number; from: number; at: number; seen: number };
export type Rungs = Map<number, Rung>;

/**
 * Over an edge, with slack: `bigger` is how big it is now (or will be), `edge` the rung's edge. Seen fresh (`was` null) the
 * edge itself counts, as before the ripple; on the rung already it stays until 5% under; off it, it goes up only 5% over.
 */
export const over = (was: boolean | null, bigger: number, edge: number): boolean => bigger > (was === null ? edge : was ? edge / SLACK : edge * SLACK);

/**
 * The rung of a body this drawing, its ripple started when it changes (not under reduced motion, not seen fresh). `pick` is
 * given the rung it had (-1: seen fresh) and returns the rung it has now. Returns the entry (rung, and the ripple's start).
 */
export function rungOf(rungs: Rungs, key: number, clock: number, still: boolean, pick: (was: number) => number): Rung {
  let entry = rungs.get(key);
  if (entry !== undefined && clock - entry.seen > FORGET) entry = undefined;
  if (entry === undefined) {
    const rung = pick(-1);
    entry = { rung, from: rung, at: -Infinity, seen: clock };
    rungs.set(key, entry);
    if (rungs.size > 256) for (const [k, e] of rungs) if (clock - e.seen > FORGET) rungs.delete(k);
    return entry;
  }
  entry.seen = clock;
  const rung = pick(entry.rung);
  if (rung !== entry.rung) {
    entry.from = entry.rung;
    entry.rung = rung;
    entry.at = still ? -Infinity : clock;
  }
  return entry;
}

/** How far across its disc a ripple is, 0 to 1; 1: none (done, or never started). */
export const rippleOf = (entry: Rung, clock: number): number => Math.min(1, Math.max(0, (clock - entry.at) / RIPPLE));

const under = { cells: new Uint32Array(0) };
const fresh = { cells: new Uint32Array(0) };
const white = pixel(255, 255, 255);

/** A body covering more than this share of the screen ripples by its seam alone: drawing it twice there costs too much. */
export const TWICE_MOST = 0.25;

/**
 * A body drawn with its ripple `part` of the way across: the new look (`drawNew`) inside a ring round its middle (cx, cy), the
 * old (`drawOld`; null: the same look, so only the seam shows) outside it, a seam at the ring's front where the new look has
 * drawn something (one cell, wider on a big sweep so it is seen). The ring crosses only what is on the screen of the box
 * `reach` round the middle: from its nearest point to its farthest, so a planet at SKYLINE, its middle far under the screen,
 * ripples across what is seen over the whole `RIPPLE`. Only that box, clipped to the screen, is touched.
 */
export function rippleDraw(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, reach: number, part: number, drawOld: (() => void) | null, drawNew: () => void): void {
  const x0 = Math.max(0, Math.floor(cx - reach));
  const x1 = Math.min(w, Math.ceil(cx + reach));
  const y0 = Math.max(0, Math.floor(cy - reach));
  const y1 = Math.min(h, Math.ceil(cy + reach));
  if (x1 <= x0 || y1 <= y0 || part >= 1) {
    drawNew();
    return;
  }
  const bw = x1 - x0;
  const size = bw * (y1 - y0);
  if (size > w * h * TWICE_MOST) drawOld = null;
  if (under.cells.length < size) under.cells = new Uint32Array(size);
  if (fresh.cells.length < size) fresh.cells = new Uint32Array(size);
  const was = under.cells;
  const now = fresh.cells;
  for (let y = y0; y < y1; y += 1) was.set(pixels.subarray(y * w + x0, y * w + x1), (y - y0) * bw);
  drawNew();
  for (let y = y0; y < y1; y += 1) now.set(pixels.subarray(y * w + x0, y * w + x1), (y - y0) * bw);
  if (drawOld !== null) {
    for (let y = y0; y < y1; y += 1) pixels.set(was.subarray((y - y0) * bw, (y - y0 + 1) * bw), y * w + x0);
    drawOld();
  }
  const nearX = Math.max(x0 - cx, 0, cx - x1);
  const nearY = Math.max(y0 - cy, 0, cy - y1);
  const near = Math.hypot(nearX, nearY);
  const far = Math.min(reach, Math.hypot(Math.max(cx - x0, x1 - cx), Math.max(cy - y0, y1 - cy)));
  const span = Math.max(0, far - near);
  const ring = near + part * span;
  const in2 = ring * ring;
  const seam2 = Math.max(0, ring - Math.max(1, span / 80)) ** 2;
  for (let y = y0; y < y1; y += 1) {
    const dy = y + 0.5 - cy;
    for (let x = x0; x < x1; x += 1) {
      const dx = x + 0.5 - cx;
      const d2 = dx * dx + dy * dy;
      if (d2 >= in2) continue;
      const b = (y - y0) * bw + x - x0;
      const v = now[b];
      pixels[y * w + x] = d2 >= seam2 && v !== was[b] ? mix(v, white, SEAM) : v;
    }
  }
}

/* ------------------------------------------------------------------ the far stages' RIPPLE */

/**
 * How much later the corner of the screen catches up than the middle (seconds): the far stages (WHOLE, HALO, SPARK, DISTANT
 * STAR, `stages.ts`) are chosen by a system's size on screen, and zoomed onto a system each one's look follows its size the
 * more slowly the farther it is from the middle, so a roll's hand-overs spread out across the far field as a ring. The middle
 * takes `STAGE_MIDDLE`.
 */
export const STAGE_RIPPLE = 0.3;
export const STAGE_MIDDLE = 0.03;

/**
 * A system's size on screen as its stage shows it this drawing: `r` itself unless `watching` (zoomed onto a system, moving,
 * drawn last time too); otherwise caught up from last time's toward `r` (in log, so a doubling and a halving take as long),
 * over `STAGE_MIDDLE` plus `STAGE_RIPPLE` times how far out it is (`out`, 0 the middle of the screen to 1 a corner).
 */
export function stageSize(shown: Float32Array, k: number, r: number, out: number, dt: number, watching: boolean): number {
  const was = shown[k];
  if (!watching || !(dt > 0) || dt > 0.25 || !Number.isFinite(r) || !(r > 0) || !Number.isFinite(was) || !(was > 0)) {
    shown[k] = r;
    return r;
  }
  const next = was * Math.exp(Math.log(r / was) * Math.min(1, dt / (STAGE_MIDDLE + STAGE_RIPPLE * out)));
  shown[k] = next;
  return next;
}

/* ------------------------------------------------------------------ EYE ADJUSTING */

/** The six steps of the exposure: 0 as drawn, each one dimmer. */
export const LEVELS = [1, 0.86, 0.74, 0.63, 0.54, 0.46];
/**
 * How sudden a change must be to be noticed: this many times brighter or darker than what the eye is used to (and by at least
 * `LEAST_CHANGE` of light, so a near-black screen's flicker is never one). The eye gets used to a change over `USED_TO`
 * seconds, so a screen brightening slowly (under about 1.5 times a second) never adjusts it. A change must last two drawings
 * (of this one and the one before, the nearer to what it is used to counts), so one bright frame is not a glare.
 */
const SUDDEN = Math.log(1.3);
const LEAST_CHANGE = 0.02;
const USED_TO = 0.6;
/** Back up: the whole way in about 1.2 s after a bright screen, 1.5 s after a dark one; never faster than a level a 0.2 s. */
export const BACK_FROM_BRIGHT = 1.2;
export const BACK_FROM_DARK = 1.5;
export const LEVEL_LEAST = 0.2;

/**
 * The exposure: the light the eye is used to and the light of the drawing before (NaN: not yet), its level, how long each step
 * back up takes, when it last changed, when last drawn.
 */
export type Eye = { usedTo: number; seen: number; level: number; step: number; changed: number; drawn: number; dip: number };
export const newEye = (): Eye => ({ usedTo: Number.NaN, seen: Number.NaN, level: 0, step: LEVEL_LEAST, changed: -Infinity, drawn: Number.NaN, dip: 0 });

/** How bright a drawing is: the mean of the brightest colour of every eighth cell of every eighth row (0 to 1). */
export function lightOfScreen(pixels: Uint32Array, w: number, h: number): number {
  let sum = 0;
  let n = 0;
  for (let y = 4; y < h; y += 8) {
    for (let x = 4; x < w; x += 8) {
      const p = pixels[y * w + x];
      sum += Math.max(p & 255, (p >>> 8) & 255, (p >>> 16) & 255);
      n += 1;
    }
  }
  return n > 0 ? sum / n / 255 : 0;
}

/**
 * The eye this drawing: a sudden bright screen dims it 1 to 3 levels (1.3 times brighter: one; 1.7: two; 2.2 or more: three),
 * a sudden dark one (pulled back from something bright) 2 to 5, more on top while it is still dimmed; then back up a level at
 * a time. A gap between drawings longer
 * than `gap` (the tab asleep, the still sky) starts it afresh: it is used to what it sees. Only `watching` (zoomed onto a
 * system: the eye is for zooming, R1201-40) does a change adjust it; otherwise it is used to whatever it sees at once (a
 * RUSH's light swings between suns several times a second and would keep it dimmed) and a dimming already begun goes on
 * back up as it would, so leaving a system never flashes. Returns the level.
 */
export function eyeStep(eye: Eye, light: number, clock: number, still: boolean, gap: number, watching = true): number {
  const since = clock - eye.drawn;
  eye.drawn = clock;
  const floor = 1 / 255;
  if (still || Number.isNaN(eye.usedTo) || !(since >= 0) || since > gap) {
    eye.usedTo = eye.seen = Math.max(floor, light);
    if (eye.level > 0) eye.changed = clock;
    eye.level = 0;
    return 0;
  }
  const now = Math.max(floor, light);
  const seen = Math.abs(Math.log(now / eye.usedTo)) < Math.abs(Math.log(eye.seen / eye.usedTo)) ? now : eye.seen;
  eye.seen = now;
  const times = Math.log(seen / eye.usedTo);
  const by = Math.abs(seen - eye.usedTo);
  // At most one change a `LEVEL_LEAST` (0.2 s) either way, so never near three flashes a second: a sudden change inside that
  // waits, still unadjusted to, and is answered once the 0.2 s is up.
  const ready = clock - eye.changed >= LEVEL_LEAST;
  const sudden = Math.abs(times) > SUDDEN && by >= LEAST_CHANGE;
  if (!watching) eye.usedTo = now;
  else if (sudden && !ready) {
    // (waiting out the 0.2 s)
  } else if (times > SUDDEN && by >= LEAST_CHANGE) {
    // Still dimmed and brighter again (a zoom that keeps coming): dimmer still.
    const level = Math.min(3, eye.level + Math.floor(times / SUDDEN));
    if (level > eye.level) [eye.level, eye.step, eye.changed] = [level, Math.max(LEVEL_LEAST, BACK_FROM_BRIGHT / level), clock];
    eye.usedTo = seen;
  } else if (-times > SUDDEN && by >= LEAST_CHANGE) {
    const level = Math.min(5, Math.max(2, eye.level + Math.round(-times / SUDDEN)));
    if (level > eye.level) [eye.level, eye.step, eye.changed] = [level, Math.max(LEVEL_LEAST, BACK_FROM_DARK / level), clock];
    eye.usedTo = seen;
  } else eye.usedTo *= Math.exp(times * Math.min(1, since / USED_TO));
  if (eye.level > 0 && clock - eye.changed >= eye.step) {
    eye.level -= 1;
    eye.changed = clock;
  }
  return eye.level;
}

/** The drawing at an exposure level (every cell drawn; the far stages' cells are taken out before and put back after). */
export function expose(pixels: Uint32Array, level: number): void {
  if (level <= 0) return;
  // Each channel through its level's table (what `shade` gives, at a fraction of its cost over a whole 1920 x 1080 screen).
  const ramp = RAMPS[Math.min(LEVELS.length - 1, level)];
  for (let i = 0; i < pixels.length; i += 1) {
    const p = pixels[i];
    if (p === 0) continue;
    pixels[i] = ((p & 0xff000000) | (ramp[(p >>> 16) & 255] << 16) | (ramp[(p >>> 8) & 255] << 8) | ramp[p & 255]) >>> 0;
  }
}

/**
 * EYE ADJUSTING in OMEGA (Luke, 2026-12-11: "make it smoother and faster"): no steps. A truly sudden change (twice as bright or
 * as dark as what the eye is used to, or more) dips the picture to at most `DIP_MOST` dimmer and all the way back in
 * `DIP_WHOLE` seconds, one smooth swell; the bigger the change the deeper. The eye is used to a change in a fifth of a
 * second, so rolling in, however far, is not one. Never two within `DIP_REST` (never near three flashes a second).
 * Returns the exposure, 1 as drawn.
 */
export const DIP_MOST = 0.26;
export const DIP_WHOLE = 0.4;
export const DIP_REST = 0.6;
const DIP_IN = 0.1;
const DIP_FROM = Math.log(2);
const DIP_FULL = Math.log(5);
const DIP_LEAST = 0.04;
const DIP_USED_TO = 0.2;
const swell = (k: number): number => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
export function eyeEase(eye: Eye, light: number, clock: number, still: boolean, gap: number, watching = true): number {
  const since = clock - eye.drawn;
  eye.drawn = clock;
  const now = Math.max(1 / 255, light);
  if (still || Number.isNaN(eye.usedTo) || !(since >= 0) || since > gap) {
    eye.usedTo = eye.seen = now;
    [eye.dip, eye.changed] = [0, -Infinity];
    return 1;
  }
  // (Of this drawing and the one before, the nearer to what it is used to: one bright frame is not a glare.)
  const seen = Math.abs(Math.log(now / eye.usedTo)) < Math.abs(Math.log(eye.seen / eye.usedTo)) ? now : eye.seen;
  eye.seen = now;
  const times = Math.abs(Math.log(seen / eye.usedTo));
  if (!watching) eye.usedTo = now;
  else if (times >= DIP_FROM && Math.abs(seen - eye.usedTo) >= DIP_LEAST && clock - eye.changed >= DIP_REST) {
    eye.dip = DIP_MOST * (0.5 + 0.5 * Math.min(1, (times - DIP_FROM) / (DIP_FULL - DIP_FROM)));
    eye.changed = clock;
    eye.usedTo = seen;
  } else eye.usedTo *= Math.exp(Math.log(now / eye.usedTo) * Math.min(1, since / DIP_USED_TO));
  const t = clock - eye.changed;
  if (eye.dip <= 0 || t >= DIP_WHOLE) {
    eye.dip = 0;
    return 1;
  }
  return 1 - eye.dip * (t < DIP_IN ? swell(t / DIP_IN) : 1 - swell((t - DIP_IN) / (DIP_WHOLE - DIP_IN)));
}
/** The drawing at an exposure (1 as drawn). NIGHT SKY: `night` (0 to 1) of the way, nothing brighter than the empty sky's own colour (`ground`) is taken under it. */
export function exposeBy(pixels: Uint32Array, by: number, ground = 0, night = 0): void {
  if (by >= 0.998) return;
  for (let v = 0; v < 256; v += 1) rampNow[v] = Math.round(v * by);
  if (night > 0) {
    const least = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
    for (let c = 0; c < 3; c += 1) for (let v = 0; v < 256; v += 1) nightRamps[c][v] = Math.round(v * by + Math.max(0, Math.min(v, least[c]) - v * by) * night);
    const [red, green, blue] = nightRamps;
    for (let i = 0; i < pixels.length; i += 1) {
      const p = pixels[i];
      if (p !== 0) pixels[i] = ((p & 0xff000000) | (blue[(p >>> 16) & 255] << 16) | (green[(p >>> 8) & 255] << 8) | red[p & 255]) >>> 0;
    }
    return;
  }
  for (let i = 0; i < pixels.length; i += 1) {
    const p = pixels[i];
    if (p === 0) continue;
    pixels[i] = ((p & 0xff000000) | (rampNow[(p >>> 16) & 255] << 16) | (rampNow[(p >>> 8) & 255] << 8) | rampNow[p & 255]) >>> 0;
  }
}
const rampNow = new Uint8Array(256);
const nightRamps = [new Uint8Array(256), new Uint8Array(256), new Uint8Array(256)];

const RAMPS = LEVELS.map((by) => Uint8Array.from({ length: 256 }, (_, v) => Math.round(v * by)));
