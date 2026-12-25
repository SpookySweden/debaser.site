/* OMEGA's picture, 8, OVER EVERYTHING: the bracket, the eye's exposure, the afterglow, the near dust, the bloom. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { dye, mix } from '../engine';
import { bloomDraw, bloomKeep, bloomKeepNone, isKept } from './bloom';
import { POSTS } from './posts';
import { skyShare } from '../seeing/looking';
import { farNow } from './faraway';
import { farSky } from './galaxy';
import { drawGlow, fillGlow, laySky, skyHour } from './nightsky';
import { CARE, careAfter } from './grand';
import { expose, exposeBy, eyeEase, eyeStep, lightOfScreen } from './zoomfx';
import { stepGovernor } from './skydial';
import { heatSeen, livedBy } from './sun-now';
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
import { dustStands } from './nebula/live';
import { NEAR_WAYS, bandNow, bandComes, bandGrains, bandInto, bandStep, skiesOf, dustInto, dustLeft, faintSheet, passingSuns, layFaint, newBand, newDust, spreadFaint, heartInto, heartSuns, drowned, dustGrains, dustPassing, type Band, type Dust, type Faint } from './near-ways';
import { type Heart, heartTable, inksAt } from './hearth';
import { unitOf } from '../cyclical/hearth-map';
import type { Kind } from '../cyclical/layout';
import type { StarState } from './state';
import { gearOfSystem, sunIn, visitTarget } from './whereabouts';

/** NEAR WAYS: the heart of a galaxy so old, as HEARTH has it (a twelfth of a millisecond, and kept). */
const HEARTS_KEPT = new Map<string, Heart>();
let heartsOf: object | null = null;
/** So much of its light from among its suns: they carry the rest themselves (as on the way in). */
const HEART_WITHIN = { young: 0.25, old: 0.4 };
function heartOfAge(palette: Parameters<typeof dye>[0], giant: boolean, age: number): Heart {
  const old = Math.round(age * 50) / 50, key = `${giant}|${old}`;
  if (heartsOf !== palette) {
    HEARTS_KEPT.clear();
    heartsOf = palette;
  }
  let heart = HEARTS_KEPT.get(key);
  if (heart === undefined) {
    if (HEARTS_KEPT.size > 60) HEARTS_KEPT.clear();
    HEARTS_KEPT.set(key, (heart = heartTable(inksAt((name) => dye(palette, name), old), giant ? 'giant' : 'disc')));
  }
  return heart;
}
const goalAt = { x: 0, y: 0, z: 0 };
const NEAR = new WeakMap<StarState, { sheet: Faint | null; coarse: Faint | null; band: Band; dust: Dust }>();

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
  // (NEAR WAYS: the sky of the sun one follows, made from when it is chosen, long before one is there: for the whole gulf it is that one sky.)
  let comes = 0;
  const isIn = Math.max(Math.min(1, farNow.along * 3), NEAR_WAYS.seam && state.visit !== null && state.visit.heart === undefined && state.visit.spot === undefined ? (1 - f.hearth) * (1 - f.wave) : 0);
  if (NEAR_WAYS.on && NEAR_WAYS.band && state.features.omega && !state.rushing && state.portrait?.skyField !== undefined && state.age !== undefined && state.visit !== null && state.visit.heart === undefined && state.visit.spot === undefined) {
    let kept = NEAR.get(state);
    if (kept === undefined) NEAR.set(state, (kept = { sheet: null, coarse: null, band: newBand(), dust: newDust() }));
    const goal = state.systems[state.visit.system];
    bandStep(kept.band, state.portrait.skyField(state.age), state.portrait.radius, goal.x, goal.y, goal.z, still, state.age, (state.portrait.field as { readonly kind?: string } | undefined)?.kind === 'spiral');
    if (isIn > 0) comes = bandComes(kept.band, still);
  }
  bandNow.share = 0;
  if (blooming) {
    bloomKeepNone(h);
    // (A planet's or a moon's dot, however small, keeps its own colour: the glow lights only the sky and the faint stars, never a world: Luke, 2026-12-11, planets changing colour with distance.)
    for (let n = 0; n < drawn; n += 1) if (s.kind[n] !== 0 && !notInFront(n) && (s.rad[n] >= 1.5 || s.kind[n] <= 2)) bloomKeep(w, h, s.sx[n], s.sy[n], s.kind[n] >= 3 ? s.rad[n] * 1.06 + 1 : Math.max(0.8, s.rad[n]));
    for (let n = 0; n < BLOOM_DOTS.length; n += 2) bloomKeep(w, h, BLOOM_DOTS[n] + 0.5, BLOOM_DOTS[n + 1] + 0.5, 0.8);
    // THE NEAR WAYS: the galaxy's band all round, and the dust of the worlds' plane, on empty sky alone.
    bandNow.share = NEAR_WAYS.on ? comes * isIn : 0;
    if (NEAR_WAYS.on && state.features.omega && !state.rushing && isIn > 0 && airy > 0 && state.portrait !== null) {
      let kept = NEAR.get(state);
      if (kept === undefined) NEAR.set(state, (kept = { sheet: null, coarse: null, band: newBand(), dust: newDust() }));
      const sheet = (kept.sheet = faintSheet(kept.sheet, w, h));
      const coarse = (kept.coarse = faintSheet(kept.coarse, w, h, 8));
      // (Over a world so near that its ground is drawn, what is there stays as it is: only the empty sky takes any of this.)
      const keeps = terrainNow === null ? isKept : () => true;
      const old = state.age ?? 0;
      const kind = (state.portrait.field as { readonly kind?: Kind } | undefined)?.kind;
      // (The heart's gold: an old sun's own colour, of the dyes there are; its suns between that and red.)
      const gold = mix(dye(palette, 'tangerine'), dye(palette, 'vellum'), 0.42);
      const warm = mix(gold, sunColour(0.2, 0.2), 0.3);
      const k = f.visiting;
      if (NEAR_WAYS.dust && k >= 0 && k === f.rulerSun && state.visit?.heart === undefined) {
        const system = state.systems[k];
        const { off } = sb;
        const camera = f.realCamera;
        const heat = heatSeen(state, k, system.heat);
        const full = sunIn(state);
        const lived = livedBy(state);
        const [sx, sy, sz] = [system.x + off[k * 3] - camera.x, system.y + off[k * 3 + 1] - camera.y, system.z + off[k * 3 + 2] - camera.z];
        const sunInk = mix(sunColour(heat, (system.heat * 7.3) % 1, k), white, 0.5);
        dustInto(sheet, coarse, kept.dust, system, gearOfSystem(state, k, full), camera, w, h, sx, sy, sz, dustLeft(lived === null || lived.book.born[k] < 0 ? old * 200 : lived.f * 1200 - lived.book.born[k]), sunInk);
        const away = Math.hypot(sx, sy, sz);
        // (From near and inside its even light goes over into its own grains, and the nearest go by.)
        dustGrains(pixels, w, h, coarse, kept.dust, camera, away, airy, still, keeps);
        const goal = state.visit !== null && state.visit.planet >= 0 ? visitTarget(state, state.visit, goalAt) : null;
        if (NEAR_WAYS.way) dustPassing(pixels, w, h, kept.dust, camera, sx, sy, sz, goal === null ? away : Math.hypot(goal.x - camera.x, goal.y - camera.y, goal.z - camera.z), airy, mix(sunInk, white, 0.3), keeps);
      }
      if (NEAR_WAYS.band && state.portrait.skyField !== undefined && state.age !== undefined) {
        // (Behind the clouds before it: their dust hides it, as it hides any light.)
        for (const [one, part] of skiesOf(kept.band)) bandInto(coarse, kept.band, one, gcam, w, h, part * comes * isIn * (1 - 0.6 * old), warm, mix(sunColour(0.95, 0.7), white, 0.25), dustStands(w, h));
        // (And its heart, the one it has from outside.)
        if (kind !== undefined && kind !== 'dwarf') for (const [one, part] of skiesOf(kept.band)) heartInto(sheet, one, heartOfAge(palette, kind === 'giant', old / 0.85), gcam, unitOf(kind, state.portrait.radius), w, h, part * comes * isIn * (kind === 'giant' ? 1 : HEART_WITHIN.young + (HEART_WITHIN.old - HEART_WITHIN.young) * Math.min(1, old / 0.66)), dustStands(w, h));
      }
      // (The suns one goes by on the way: over what is behind them.)
      if (NEAR_WAYS.way && state.portrait.skyField !== undefined && state.visit !== null && state.visit.heart === undefined && k >= 0) {
        const goal = state.systems[k];
        const crowd = Math.min(0.85, state.portrait.skyField(state.age).at(gcam.x, gcam.y, gcam.z, undefined, 'sky').stars * 2.2 + 0.15);
        const inks = old > 0.6 ? [sunColour(0.1, 0.3), sunColour(0.25, 0.5), mix(sunColour(0.35, 0.4), white, 0.5), sunColour(0.15, 0.7)] : [sunColour(0.9, 0.3), sunColour(0.25, 0.5), white, sunColour(0.12, 0.7), mix(sunColour(0.4, 0.4), white, 0.5), sunColour(0.75, 0.2)];
        passingSuns(pixels, w, h, gcam, (state.portrait.field?.seed ?? 0) | 0, crowd, { x: goal.x + sb.off[k * 3], y: goal.y + sb.off[k * 3 + 1], z: goal.z + sb.off[k * 3 + 2] }, Math.min(1, farNow.along * 5) * airy, inks, keeps);
      }
      spreadFaint(coarse, sheet);
      for (let n = 0; n < drawn; n += 1) if (s.kind[n] === 0 && s.rad[n] > 1.5) drowned(sheet, s.sx[n], s.sy[n], s.rad[n]);
      layFaint(pixels, w, h, sheet, airy, keeps);
      if (NEAR_WAYS.band && state.portrait.skyField !== undefined) for (const [one, part] of skiesOf(kept.band)) bandGrains(pixels, w, h, kept.band, one, gcam, part * comes * isIn * airy * (1 - 0.3 * old), mix(warm, white, 0.25), mix(sunColour(0.95, 0.7), white, 0.25), keeps, dustStands(w, h));
      if (NEAR_WAYS.band && kind === 'spiral') {
        const cream = mix(gold, white, 0.45), butter = mix(gold, dye(palette, 'daffodil'), 0.2);
        for (const [one, part] of skiesOf(kept.band)) heartSuns(pixels, w, h, one, gcam, unitOf(kind, state.portrait.radius), part * comes * isIn * airy, [butter, cream, gold, dye(palette, 'tangerine'), white, dye(palette, 'light-red')], keeps, dustStands(w, h));
      }
    }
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

/** NEAR WAYS, for a check: how far the band's sky is (its block, its lines of sight, its grains, how far it has come in). */
export function nearBand(state: StarState): string {
  const band = NEAR.get(state)?.band;
  if (band === undefined) return 'none';
  return `${band.folds === null ? 'no block' : 'block'}/${band.at}/${band.next}/${band.now === null ? 'no sky' : `${band.now.grains.reduce((n, one) => n + one.length / 6, 0)} suns`}/${band.shown.toFixed(2)}/eye ${band.open.toFixed(2)}`;
}
