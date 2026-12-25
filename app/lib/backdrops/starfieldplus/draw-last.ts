/* OMEGA's picture, 8, OVER EVERYTHING: the bracket, the eye's exposure, the afterglow, the near dust, the bloom. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { dye, mix } from '../engine';
import { bloomDraw, bloomKeep, bloomKeepNone, keptMarks } from './bloom';
import { skyShare } from '../seeing/looking';
import { farNow } from './faraway';
import { farSky } from './galaxy';
import { drawGlow, fillGlow, laySky, skyHour } from './nightsky';
import { CARE, careAfter } from './grand';
import { expose, exposeBy, eyeEase, eyeStep, lightOfScreen } from './zoomfx';
import { stepGovernor } from './skydial';
import { heatSeen, livedBy, sunHere } from './sun-now';
import { farCell, hideFar, showFar } from './stages';
import { drawFlashes, drawSparks } from './draw-added';
import type { DrawBodies } from './draw-bodies';
import { drawDust } from './draw-dust';
import { EYE_GAP, keepGlow } from './draw-glow';
import { BLOOM_DOTS, farCells, scratch } from './draw-lists';
import { SUN_HEAT } from './draw-marks';
import { BRACKET, BRACKET_LIGHT } from './framing';
import { notInFront } from './hands-picks';
import { flashing } from './inside';
import type { Field } from '../cyclical/field';
import { gone } from './loose';
import { VEIL } from './nebula/kept';
import { dustStands } from './nebula/live';
import { nearly } from './near-ways';
import { passingSuns } from './one-light';
import { dustPassing } from './dust-passing';
import { type Band, bandComes, bandGrains, bandInto, bandNow, bandStep, newBand, skiesOf } from './sky-band';
import { type Dust, type Faint, dustGrains, dustInto, dustLeft, faintSheet, layFaint, newDust, spreadFaint } from './system-dust';
import type { StarState } from './state';
import { gearOfSystem, sunIn, visitTarget } from './whereabouts';

/** NEAR WAYS: each sky's band and dust, and the sheets their light is summed on. */
type Near = { sheet: Faint | null; coarse: Faint | null; dust: Dust; band: Band };
const NEAR = new WeakMap<StarState, Near>();
function nearOf(state: StarState): Near {
  let kept = NEAR.get(state);
  if (kept === undefined) NEAR.set(state, (kept = { sheet: null, coarse: null, dust: newDust(), band: newBand() }));
  return kept;
}
/** The band's sky made a little further, for the sun one follows: begun when that is chosen, long before one is there. Gives how much of it is to be seen in this picture. */
function stepSkyBand(f: DrawBodies): number {
  const { state, still } = f, { portrait, visit } = state;
  bandNow.share = 0;
  if (!nearly('band') || !state.features.omega || state.rushing || portrait?.skyField === undefined || state.age === undefined || visit === null || visit.heart !== undefined || visit.spot !== undefined) return 0;
  const { band } = nearOf(state), goal = state.systems[visit.system];
  bandStep(band, portrait.skyField(state.age) as Field, goal.x, goal.y, goal.z, still);
  // (It is ready before one is in the gulf, and whole by its third roll.)
  return bandComes(band, still) * Math.min(1, farNow.along * 10);
}
/** So much of the band's light is lost to an eye beside a sun. */
const BESIDE = 0.6;
/** The band's own faint light where its suns are thickest (behind the clouds before it: their dust hides it), and after the rest of what is faint its suns. */
function drawBandLight(f: DrawBodies, pixels: Uint32Array, share: number, airy: number): void {
  const { state, w, h, gcam, sunColour, white, palette } = f, kept = nearOf(state);
  const sheet = (kept.sheet = faintSheet(kept.sheet, w, h)), coarse = (kept.coarse = faintSheet(kept.coarse, w, h, 8));
  for (const [one, part] of skiesOf(kept.band)) bandInto(coarse, kept.band, one, gcam, w, h, part * share * (1 - 0.15 * (state.age ?? 0)), mix(sunColour(0.3, 0.2), white, 0.35), mix(sunColour(0.8, 0.7), white, 0.35), mix(mix(dye(palette, 'tangerine'), dye(palette, 'daffodil'), 0.28), white, 0.12));
  spreadFaint(coarse, sheet);
  layFaint(pixels, w, h, sheet, airy, keptMarks(w), dustStands(w, h), VEIL);
}
function drawBandSuns(f: DrawBodies, pixels: Uint32Array, share: number): void {
  const { state, w, h, gcam, sunColour, white } = f, kept = nearOf(state);
  for (const [one, part] of skiesOf(kept.band)) bandGrains(pixels, w, h, kept.band, one, gcam, part * share * (1 - 0.12 * (state.age ?? 0)), mix(sunColour(0.3, 0.2), white, 0.45), mix(sunColour(0.8, 0.7), white, 0.2), keptMarks(w), dustStands(w, h), VEIL);
}
/** The suns one goes by on the way to one's own. */
function drawPassing(f: DrawBodies, pixels: Uint32Array, share: number): void {
  const { state, sb, w, h, gcam, sunColour, white } = f, k = f.visiting, { portrait, visit } = state;
  if (share <= 0 || k < 0 || portrait?.skyField === undefined || visit === null || visit.heart !== undefined || !state.features.omega || state.rushing) return;
  const goal = state.systems[k], old = state.age ?? 0;
  const crowd = Math.min(0.85, portrait.skyField(state.age).at(gcam.x, gcam.y, gcam.z, undefined, 'sky').stars * 2.2 + 0.15);
  const inks = old > 0.6 ? [sunColour(0.1, 0.3), sunColour(0.25, 0.5), mix(sunColour(0.35, 0.4), white, 0.5), sunColour(0.15, 0.7)] : [sunColour(0.9, 0.3), sunColour(0.25, 0.5), white, sunColour(0.12, 0.7), mix(sunColour(0.4, 0.4), white, 0.5), sunColour(0.75, 0.2)];
  passingSuns(pixels, w, h, gcam, (portrait.field?.seed ?? 0) | 0, crowd, { x: goal.x + sb.off[k * 3], y: goal.y + sb.off[k * 3 + 1], z: goal.z + sb.off[k * 3 + 2] }, share, inks, keptMarks(w));
}
const goalAt = { x: 0, y: 0, z: 0 };
/** The dust of the system one is in, laid over what is behind it. `share`: how much of it is to be seen. */
function drawSystemDust(f: DrawBodies, pixels: Uint32Array, share: number): void {
  const { state, sb, w, h, sunColour, white } = f;
  const k = f.visiting;
  if (share <= 0 || k < 0 || k !== f.rulerSun || state.visit?.heart !== undefined || !state.features.omega || state.rushing) return;
  // (No sun, no light: it is seen by its sun's alone.)
  const sun = sunHere(state, k);
  const shines = gone(sb, k) ? 0 : sun === null ? 1 : sun.state === 'unborn' ? 0 : Math.min(1, sun.light);
  if (shines <= 0) return;
  const kept = nearOf(state);
  const sheet = (kept.sheet = faintSheet(kept.sheet, w, h)), coarse = (kept.coarse = faintSheet(kept.coarse, w, h, 8));
  const system = state.systems[k], { off } = sb, camera = f.realCamera;
  const lived = livedBy(state);
  const years = lived === null || lived.book.born[k] < 0 ? (state.age ?? 0) * 200 : lived.f * 1200 - lived.book.born[k];
  const heat = heatSeen(state, k, system.heat);
  const [sx, sy, sz] = [system.x + off[k * 3] - camera.x, system.y + off[k * 3 + 1] - camera.y, system.z + off[k * 3 + 2] - camera.z];
  const ink = mix(sunColour(heat, (system.heat * 7.3) % 1, k), white, 0.5);
  dustInto(sheet, coarse, kept.dust, system, gearOfSystem(state, k, sunIn(state)), camera, w, h, sx, sy, sz, dustLeft(years), ink);
  // (One of the two has it: the coarse one, from near and inside. All of one ink.)
  layFaint(pixels, w, h, coarse.any ? coarse : sheet, share * shines, keptMarks(w));
  dustGrains(pixels, w, h, kept.dust, camera, sx, sy, sz, ink, share * shines, keptMarks(w));
  // (And the nearest go by: on the scale of how far off the world is that one goes to, or the sun.)
  const { visit } = state, to = visit !== null && visit.planet >= 0 ? visitTarget(state, visit, goalAt) : null;
  dustPassing(pixels, w, h, kept.dust, camera, sx, sy, sz, to === null ? Math.hypot(sx, sy, sz) : Math.hypot(to.x - camera.x, to.y - camera.y, to.z - camera.z), share * shines, mix(ink, white, 0.3), keptMarks(w));
}

/**
 * NEVER LOST: a small dotted bracket round the sun followed, fading in over the PULL-BACK's first stretch. Its four corners
 * are three dots each, BRACKET cells out; kept with the far stages' cells, so it leaves no AFTERGLOW trail as the view turns.
 */
export function drawBracket(f: Pick<DrawBodies, 'bracket' | 'bracketX' | 'bracketY' | 'farGround' | 'white'>, put: (x: number, y: number, ink: number) => void): void {
  const { bracket, bracketX, bracketY, farGround, white } = f;
  if (Number.isNaN(bracketX)) return;
  const cx = Math.round(bracketX - 0.5);
  const cy = Math.round(bracketY - 0.5);
  const ink = mix(farGround, white, BRACKET_LIGHT * bracket);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      put(cx + sx * BRACKET, cy + sy * BRACKET, ink);
      put(cx + sx * (BRACKET - 2), cy + sy * BRACKET, ink);
      put(cx + sx * BRACKET, cy + sy * (BRACKET - 2), ink);
    }
  }
}

let soupLit = new Uint32Array(0);
/** What goes over everything. */
export function drawLast(f: DrawBodies): void {
  const {
    state, values, pixels, palette, w, h, gcam, chosen, fromSet, sunColour, white, still, farGround, trail, from, holed, count, drawn,
    systemsInView, bodiesInView, terrainNow, airy, sb, groundNear, groundMs, blooming, clouded,
  } = f;
  const s = scratch;
  if (sb.touched) {
    drawSparks(state, pixels, gcam, (tone) => (chosen === 'sky' ? dye(palette, SUN_HEAT[Math.floor(tone * SUN_HEAT.length) % SUN_HEAT.length]) : fromSet(tone)));
    drawFlashes(state, pixels, (heat) => sunColour(heat, heat), white);
  }
  // AFTERGLOW before the near dust: the dust already draws its own speed streaks, and glowing those turned a RUSH into a web
  // of lines (the first look renders, STARFIELDPLUS-3 step 5), so the dust is drawn over the glow and never kept in it.
  // The far stages' cells are kept out of the glow: a twinkle or a hand-over fading leaves nothing behind (R1201-11).
  drawBracket(f, (x, y, ink) => farCell(farCells, pixels, w, h, x, y, ink));
  hideFar(farCells, pixels);
  // EYE ADJUSTING (R1201-40 push 4): the picture at the exposure the eye has (the far stages' cells, out just now, left as drawn);
  // it adjusts only while zoomed onto a system.
  // (OMEGA's is smooth and quick; STARFIELDPLUS, frozen, keeps its steps.)
  // (A flash of lightning is over before an eye can follow it: `inside.ts`.)
  if (state.features.omega) exposeBy(pixels, eyeEase(state.eye, flashing(state) ? state.eye.seen : lightOfScreen(pixels, w, h), state.clock, still, EYE_GAP, state.visit !== null), farGround, 1);
  else expose(pixels, eyeStep(state.eye, lightOfScreen(pixels, w, h), state.clock, still, EYE_GAP, state.visit !== null));
  // (HEARTH: none from outside a galaxy, whose bright births would drag red shadows after them at every roll.)
  keepGlow(state, values, pixels, airy * (1 - f.hearth), farGround);
  showFar(farCells, pixels);
  drawDust(state, values, pixels, palette, trail, count, (k) => sunColour(heatSeen(state, k, state.systems[k].heat), (state.systems[k].heat * 7.3) % 1, k));
  // THE BLOOM, on what is still empty sky (and as light on its faintest dots): never on a planet, a moon or a hole, and AFTERGLOW
  // never keeps it.
  const banded = stepSkyBand(f);
  if (blooming) {
    bloomKeepNone(h);
    // (A planet's or a moon's dot, however small, keeps its own colour: the glow lights only the sky and the faint stars, never a world: Luke, 2026-12-11, planets changing colour with distance.)
    for (let n = 0; n < drawn; n += 1) if (s.kind[n] !== 0 && !notInFront(n) && (s.rad[n] >= 1.5 || s.kind[n] <= 2)) bloomKeep(w, h, s.sx[n], s.sy[n], s.kind[n] >= 3 ? s.rad[n] * 1.06 + 1 : Math.max(0.8, s.rad[n]));
    for (let n = 0; n < BLOOM_DOTS.length; n += 2) bloomKeep(w, h, BLOOM_DOTS[n] + 0.5, BLOOM_DOTS[n + 1] + 0.5, 0.8);
    // (An eye beside a sun sees less of the sky: the band steps back behind its system.)
    const beside = Math.max(0, Math.min(1, (farNow.along - 0.65) / 0.35)), seen = banded * (1 - BESIDE * beside * beside * (3 - 2 * beside));
    if (seen > 0 && airy > 0) drawBandLight(f, pixels, seen, airy);
    if (nearly('dust')) drawSystemDust(f, pixels, farNow.along * airy);
    if (nearly('pass')) drawPassing(f, pixels, Math.min(1, farNow.along * 5) * airy);
    if (seen > 0 && airy > 0) drawBandSuns(f, pixels, seen * airy);
    bandNow.share = banded;
    // (NEBULAE: among its clouds the glow is added in its own dots all the way, or on their faint light its first whole step is the edge of a disc.)
    bloomDraw(pixels, w, h, farGround, airy, terrainNow === null, clouded ? 1 : farNow.along);
  }
  // NIGHT SKY: the light the empty sky has of its own at this hour of the universe (none through the long middle: black).
  // (Close to a star only, never over the whole galaxy: there the black round it stays black. Luke: "the space itself needs to be blacker".)
  // (While the universe is a hot soup it is all round you wherever you are, and is all the sky's light.)
  if (farSky.soup !== undefined) {
    const hour = skyHour(farSky.hour);
    if (soupLit.length !== pixels.length) soupLit = new Uint32Array(pixels.length);
    fillGlow(soupLit, w, h, farGround, dye(palette, 'tangerine'), hour.glow * farNow.along * skyShare());
    if (farSky.soup(soupLit, w, h, gcam)) laySky(pixels, soupLit, w, h, farGround);
    else drawGlow(pixels, w, h, farGround, dye(palette, 'tangerine'), hour.glow * farNow.along * skyShare(), hour.first);
  } else if (farNow.along > 0) {
    const hour = skyHour(farSky.hour);
    drawGlow(pixels, w, h, farGround, dye(palette, hour.first ? 'tangerine' : 'light-red'), hour.glow * farNow.along * skyShare(), hour.first);
  }
  state.systemsInView = systemsInView;
  state.bodiesInView = bodiesInView;
  if (holed.is && !still) careAfter(state.care, CARE.now() - from);
  // (In OMEGA with DETAIL on AUTO, what this comes to is AUTO's to let through: `cyclical/auto-near.ts` shedNear. A DETAIL picked: as it is.)
  if (!still) stepGovernor(state.gov, CARE.now() - from, 1 / 60, groundNear, groundMs);
}
