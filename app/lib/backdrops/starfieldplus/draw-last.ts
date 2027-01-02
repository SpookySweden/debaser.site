/* OMEGA's picture, 8, OVER EVERYTHING: the bracket, the eye's exposure, the afterglow, the near dust, the bloom. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { dye, mix } from '../engine';
import { bloomDraw, bloomKeep, bloomKeepNone, keptMarks } from './bloom';
import { ARMS } from './arms';
import { POSTS } from './posts';
import { skyShare } from '../seeing/looking';
import { farNow } from './faraway';
import { farSky } from './galaxy';
import { staysCells } from './light-stays';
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
import { GAS_NEAR } from './gas/way';
import { BLOOM_DOTS, farCells, scratch } from './draw-lists';
import { SUN_HEAT } from './draw-marks';
import { BRACKET, BRACKET_LIGHT } from './framing';
import { notInFront } from './hands-picks';
import { flashing } from './inside';
import type { Field } from '../cyclical/field';
import { formIn } from '../cyclical/form-look';
import { unitOf } from '../cyclical/hearth-map';
import type { Kind } from '../cyclical/layout';
import type { Palette } from '../engine';
import { type Heart, heartTable, inksAt } from './hearth';
import { gone } from './loose';
import { VEIL } from './nebula/kept';
import { dustShares, dustStands } from './nebula/live';
import { nearly } from './near-ways';
import { passingSuns } from './one-light';
import { type Band, bandComes, bandGrains, bandInto, bandNow, bandStep, drowned, heartInto, heartSuns, keepLight, lightKept, newBand, seamAt, skiesOf, GIVES_WAY } from './sky-band';
import { dustPassing } from './dust-passing';
import { dustSpecks } from './dust-specks';
import { type Dust, type Faint, dustGrains, dustInto, dustLeft, faintSheet, layFaint, newDust, grainedOf } from './system-dust';
import { RED_AGE } from './draw-behind';
import type { StarState } from './state';
import { gearOfSystem, sunIn, visitTarget } from './whereabouts';

/** NEAR WAYS: each sky's band and dust, and the sheets their light is summed on. */
type Near = { sheet: Faint | null; coarse: Faint | null; dust: Dust; band: Band; /** How far over the seam it was in the last picture. */ seam: number; /** (`bandNow`) */ goal: number; lit: number };
const NEAR = new WeakMap<StarState, Near>();
function nearOf(state: StarState): Near {
  let kept = NEAR.get(state);
  if (kept === undefined) NEAR.set(state, (kept = { sheet: null, coarse: null, dust: newDust(), band: newBand(), seam: 0, goal: -1, lit: 0 }));
  return kept;
}
/** So far over the seam one goes at most in a picture (a click on another sun takes one from beside it to far off at once). */
const SEAM_PACE = 1 / 25;
/** The heart of a galaxy so old, as HEARTH has it (a twelfth of a millisecond, and kept). */
const HEARTS_KEPT = new Map<string, Heart>();
let heartsOf: Palette | null = null;
/** So much of its light from among its suns: its crowd carries the rest. (All of it as one glow was a blob that outshone the sun one goes to.) */
const HEART_WITHIN = { young: 0.33, old: 0.42 };
/** ...and that falls off so much sooner than it does from outside (`heartInto`), the older the more: from beside a world it was a glow over a third of the sky. */
const SOONER = { young: 1.2, old: 2.8 };
function heartOfAge(palette: Palette, giant: boolean, age: number): Heart {
  const old = Math.round(age * 50) / 50, key = `${giant}|${old}`;
  if (heartsOf !== palette || HEARTS_KEPT.size > 60) HEARTS_KEPT.clear();
  heartsOf = palette;
  let heart = HEARTS_KEPT.get(key);
  if (heart === undefined) HEARTS_KEPT.set(key, (heart = heartTable(inksAt((name) => dye(palette, name), old), giant ? 'giant' : 'disc')));
  return heart;
}
/** How the band's share rises as the suns that stay go: 1 less what is left of them, to this power. */
const RISES = 2.5;
/** The band's sky made a little further, for the sun one follows: begun when that is chosen, long before one is there. Gives how much of it is to be seen in this picture. */
function stepSkyBand(f: DrawBodies): number {
  const { state, still } = f, { portrait, visit } = state;
  Object.assign(bandNow, { share: 0, seam: 0, goal: -1, lit: 0 });
  if (!nearly('band') || !state.features.omega || state.rushing || portrait?.skyField === undefined || state.age === undefined || visit === null || visit.heart !== undefined) return 0;
  const kept = nearOf(state), { band } = kept, goal = state.systems[visit.system], { gcam } = f;
  bandStep(band, portrait.skyField(state.age, formIn(f.values)) as Field, goal.x, goal.y, goal.z, still, state.age);
  // (It comes by just so much as the galaxy's own drawing goes: that is seen from where one stands, this from the sun one goes to, and by then the two are the same.)
  // (GALAXY ARMS: a galaxy with arms hands over to this sky by itself, evenly, and the band is just what its picture is not: no rule of its own for where the sky begins. A giant has no arms, and keeps it.)
  const armed = ARMS.on && kindOf(f) !== 'giant';
  const want = armed ? (1 - f.hearth) * (1 - f.wave) : !nearly('seam') ? 0 : seamAt(Math.hypot(goal.x - gcam.x, goal.y - gcam.y, goal.z - gcam.z) / portrait.radius) * (1 - f.hearth) * (1 - f.wave);
  kept.seam = still ? want : kept.seam + Math.max(-SEAM_PACE, Math.min(SEAM_PACE, want - kept.seam));
  bandNow.seam = kept.seam;
  // (Gone to another sun meanwhile, the one's rays draw in before the other's grow.)
  if (kept.goal !== visit.system && (kept.lit = Math.max(0, kept.lit - SEAM_PACE)) === 0) kept.goal = visit.system;
  if (kept.goal === visit.system) kept.lit = still ? want : Math.min(kept.seam, kept.lit + SEAM_PACE);
  Object.assign(bandNow, { goal: kept.goal, lit: kept.lit });
  return bandComes(band, still) * Math.max(kept.seam, Math.min(1, farNow.along * 10));
}
/** What is faint beside each sun seen as a disc: lost in its glare. */
function drownedBySuns(f: DrawBodies, sheet: Faint): void {
  for (let n = 0; n < f.drawn; n += 1) if (scratch.kind[n] === 0 && scratch.rad[n] > 1.5) drowned(sheet, scratch.sx[n], scratch.sy[n], scratch.rad[n]);
}
const kindOf = (f: DrawBodies): Kind | null => (f.state.portrait?.field as { readonly kind?: Kind } | undefined)?.kind ?? null;
/** The band's own faint light where its suns are thickest (behind the clouds before it: their dust hides it), and after the rest of what is faint its suns. */
function drawBandLight(f: DrawBodies, pixels: Uint32Array, share: number, airy: number, marks: Uint8Array | null): void {
  const { state, w, h, gcam, sunColour, white, palette } = f, kept = nearOf(state);
  const coarse = (kept.coarse = faintSheet(kept.coarse, w, h, 8));
  const { band } = kept, kind = kindOf(f), old = Math.min(1, (state.age ?? 0) / RED_AGE), unit = unitOf(kind ?? 'spiral', state.portrait?.radius ?? 1), cool = mix(sunColour(0.3, 0.2), white, 0.48), hot = mix(sunColour(0.8, 0.7), white, 0.35);
  // (While the view rests it is what it was: `lightKept`. The camera's place counts for the heart alone, in the galaxy's one.)
  const view = [gcam.fx, gcam.fy, gcam.fz, gcam.rx, gcam.ry, gcam.rz, gcam.ux, gcam.uy, gcam.uz], exact = [gcam.focal, w, h, cool, hot], near = [share, old, (gcam.x / unit) * 10, (gcam.y / unit) * 10, (gcam.z / unit) * 10];
  if (!lightKept(coarse, band, view, exact, near)) {
    const { open } = band;
    for (const [one, part] of skiesOf(band)) bandInto(coarse, band, one, gcam, w, h, part * share * (1 - 0.5 * (state.age ?? 0)), cool, hot);
    // (And its heart, the one it has from outside: in the same place, behind this sky's dust.)
    if (kind !== null && kind !== 'dwarf') for (const [one, part] of skiesOf(band)) heartInto(coarse, one, heartOfAge(palette, kind === 'giant', old), gcam, unit, w, h, part * share * (kind === 'giant' ? 1 : HEART_WITHIN.young + (HEART_WITHIN.old - HEART_WITHIN.young) * old), kind === 'giant' ? 1 : SOONER.young + (SOONER.old - SOONER.young) * old);
    keepLight(coarse, band, view, exact, near, open);
  }
  drownedBySuns(f, coarse);
  layFaint(pixels, w, h, coarse, airy, marks, dustShares(w, h));
}
function drawBandSuns(f: DrawBodies, pixels: Uint32Array, share: number, marks: Uint8Array | null): void {
  const { state, w, h, gcam, sunColour, white, palette } = f, kept = nearOf(state);
  for (const [one, part] of skiesOf(kept.band)) bandGrains(pixels, w, h, kept.band, one, gcam, part * share * (1 - 0.15 * (state.age ?? 0)), mix(sunColour(0.3, 0.2), white, 0.45), mix(sunColour(0.8, 0.7), white, 0.2), marks, dustStands(w, h), VEIL);
  if (kindOf(f) !== 'spiral' || state.portrait === null) return;
  const gold = mix(dye(palette, 'tangerine'), dye(palette, 'vellum'), 0.42), cream = mix(gold, white, 0.45), butter = mix(gold, dye(palette, 'daffodil'), 0.2);
  for (const [one, part] of skiesOf(kept.band)) heartSuns(pixels, w, h, one, gcam, unitOf('spiral', state.portrait.radius), part * share, [butter, cream, gold, dye(palette, 'tangerine'), mix(cream, white, 0.4), dye(palette, 'light-red')], marks, dustStands(w, h), VEIL, Math.min(1, (state.age ?? 0) / RED_AGE) ** 2);
}
/** The suns one goes by on the way to one's own. */
function drawPassing(f: DrawBodies, pixels: Uint32Array, share: number, marks: Uint8Array | null): void {
  const { state, sb, w, h, gcam, sunColour, white } = f, k = f.visiting, { portrait, visit } = state;
  if (share <= 0 || k < 0 || portrait?.skyField === undefined || visit === null || visit.heart !== undefined || !state.features.omega || state.rushing) return;
  const goal = state.systems[k], old = state.age ?? 0;
  const crowd = Math.min(0.85, portrait.skyField(state.age, formIn(f.values)).at(gcam.x, gcam.y, gcam.z, undefined, 'sky').stars * 2.2 + 0.15);
  const inks = old > 0.6 ? [sunColour(0.1, 0.3), sunColour(0.25, 0.5), mix(sunColour(0.35, 0.4), white, 0.5), sunColour(0.15, 0.7)] : [sunColour(0.9, 0.3), sunColour(0.25, 0.5), white, sunColour(0.12, 0.7), mix(sunColour(0.4, 0.4), white, 0.5), sunColour(0.75, 0.2)];
  passingSuns(pixels, w, h, gcam, (portrait.field?.seed ?? 0) | 0, crowd, { x: goal.x + sb.off[k * 3], y: goal.y + sb.off[k * 3 + 1], z: goal.z + sb.off[k * 3 + 2] }, share, inks, marks);
}
const goalAt = { x: 0, y: 0, z: 0 };
/** The dust of the system one is in, laid over what is behind it. `share`: how much of it is to be seen. */
function drawSystemDust(f: DrawBodies, pixels: Uint32Array, share: number, marks: Uint8Array | null): void {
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
  drownedBySuns(f, coarse.any ? coarse : sheet);
  const { nx, ny, nz } = kept.dust, grained = grainedOf(kept.dust, sx, sy, sz);
  dustSpecks(pixels, w, h, coarse.any ? coarse : sheet, kept.dust, camera, Math.hypot(sx, sy, sz), Math.abs(sx * nx + sy * ny + sz * nz), grained, share * shines, f.still, mix(ink, white, 0.2), marks);
  // (One of the two has it: the coarse one, from near and inside. All of one ink.)
  layFaint(pixels, w, h, coarse.any ? coarse : sheet, share * shines, marks);
  dustGrains(pixels, w, h, kept.dust, camera, sx, sy, sz, ink, share * shines, marks, grained);
  // (And the nearest go by: on the scale of how far off the world is that one goes to, or the sun.)
  const { visit } = state, to = visit !== null && visit.planet >= 0 ? visitTarget(state, visit, goalAt) : null;
  dustPassing(pixels, w, h, kept.dust, camera, sx, sy, sz, to === null ? Math.hypot(sx, sy, sz) : Math.hypot(to.x - camera.x, to.y - camera.y, to.z - camera.z), share * shines, mix(ink, white, 0.3), marks);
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

/** Over a world so near that its ground is drawn, only what is still empty sky takes any of the near ways' light (grains lay on the planet): a mark for every cell something stands in. */
let standing = new Uint8Array(0);
function emptyOnly(pixels: Uint32Array): Uint8Array {
  if (standing.length !== pixels.length) standing = new Uint8Array(pixels.length);
  for (let n = 0; n < pixels.length; n += 1) standing[n] = (pixels[n] & 0xffffff) === 0 ? 0 : 1;
  return standing;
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
  // (The galaxy's own suns round one, too: `light-stays.ts`.)
  hideFar(staysCells, pixels);
  // EYE ADJUSTING (R1201-40 push 4): the picture at the exposure the eye has (the far stages' cells, out just now, left as drawn);
  // it adjusts only while zoomed onto a system.
  // (OMEGA's is smooth and quick; STARFIELDPLUS, frozen, keeps its steps.)
  // (A flash of lightning is over before an eye can follow it: `inside.ts`.)
  if (state.features.omega) exposeBy(pixels, eyeEase(state.eye, flashing(state) ? state.eye.seen : lightOfScreen(pixels, w, h), state.clock, still, EYE_GAP, state.visit !== null), farGround, 1);
  else expose(pixels, eyeStep(state.eye, lightOfScreen(pixels, w, h), state.clock, still, EYE_GAP, state.visit !== null));
  // (HEARTH: none from outside a galaxy, whose bright births would drag red shadows after them at every roll.)
  // (INTO A GAS WORLD: none with a gas world large before one: on the way out its bright edge stood round it as a torn green smear.)
  keepGlow(state, values, pixels, airy * (1 - f.hearth) * (1 - GAS_NEAR.part), farGround);
  GAS_NEAR.part = 0;
  showFar(staysCells, pixels);
  showFar(farCells, pixels);
  drawDust(state, values, pixels, palette, trail, count, (k) => sunColour(heatSeen(state, k, state.systems[k].heat), (state.systems[k].heat * 7.3) % 1, k));
  // THE BLOOM, on what is still empty sky (and as light on its faintest dots): never on a planet, a moon or a hole, and AFTERGLOW
  // never keeps it.
  // (The two are one light: by this curve what the suns lose at a roll the band gains, measured on a young and a grown galaxy, `docs/omega-files.md`.)
  const banded = stepSkyBand(f) * (1 - bandNow.stays ** RISES);
  bandNow.stays = 0;
  if (blooming) {
    bloomKeepNone(h);
    // (A planet's or a moon's dot, however small, keeps its own colour: the glow lights only the sky and the faint stars, never a world: Luke, 2026-12-11, planets changing colour with distance.)
    for (let n = 0; n < drawn; n += 1) if (s.kind[n] !== 0 && !notInFront(n) && (s.rad[n] >= 1.5 || s.kind[n] <= 2)) bloomKeep(w, h, s.sx[n], s.sy[n], s.kind[n] >= 3 ? s.rad[n] * 1.06 + 1 : Math.max(0.8, s.rad[n]));
    for (let n = 0; n < BLOOM_DOTS.length; n += 2) bloomKeep(w, h, BLOOM_DOTS[n] + 0.5, BLOOM_DOTS[n + 1] + 0.5, 0.8);
    // (It is there all the way in, to the world: only close round a sun's disc is it lost.)
    const marks = terrainNow === null ? keptMarks(w) : emptyOnly(pixels);
    if (banded > 0 && airy > 0) drawBandLight(f, pixels, banded, airy, marks);
    if (nearly('dust')) drawSystemDust(f, pixels, farNow.along * airy, marks);
    // (Nor where the arms' own suns still stand, nor where the galaxy's real ones do: nothing is there twice.)
    if (nearly('pass')) drawPassing(f, pixels, Math.max(bandNow.seam ** 2, Math.min(1, farNow.along * 5)) * airy * (ARMS.on && kindOf(f) !== 'giant' ? 1 - f.hearth : 1) * (GIVES_WAY.passing ? 1 - bandNow.real : 1), marks);
    const points = GIVES_WAY.bandPoints ? 1 - bandNow.real : 1;
    if (banded > 0 && airy > 0 && points > 0) drawBandSuns(f, pixels, banded * airy * points, marks);
    bandNow.share = banded;
    // (NEBULAE: among its clouds the glow is added in its own dots all the way, or on their faint light its first whole step is the edge of a disc.)
    bloomDraw(pixels, w, h, farGround, POSTS.on ? airy * (1 - f.hearth) : airy, terrainNow === null, clouded ? 1 : farNow.along);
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
