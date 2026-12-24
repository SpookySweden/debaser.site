import type { Engine, EngineEnv, Palette } from '../engine';
import type { Values } from '../knobs';
import { MOST_SYSTEMS } from './universe';
import { freeCap } from './powers';
import { addBodies } from './draw-added';
import { drawBehind } from './draw-behind';
import { drawBodies, hearAir } from './draw-bodies';
import { scratch } from './draw-lists';
import { drawWell } from './draw-added';
import { skySoundMeters, spaceSoundMeters } from './draw-dust';
import { drawGas } from './draw-gas';
import { farSkyDrawn } from './inside';
import { listHoles } from './draw-holes';
import { drawBracket, drawLast } from './draw-last';
import { drawSparkle } from './draw-sparkle';
import { openFrame, openSystems } from './draw-open';
import { drawSystems } from './draw-systems';
import { pressSky } from './hands-picks';
import { actOn } from './keys';
import { newStars } from './new-stars';
import { type StarState, num } from './state';
import { stepStars } from './step';
import { IN_FRAME } from './whereabouts';
import { practise } from './terrain';
import { SEEING } from '../seeing/layers';
import { weighGalaxy } from '../seeing/weigh';

/**
 * STARFIELDPLUS (SPEC-backgrounds.md, "STARFIELDPLUS"): a universe (Luke, 2026-11-29: "instead of things rushing past make it
 * a universe with planets and systems that orbit"), a background of its own beside STARFIELD, which stays as it was. Star systems sit in a thick cloud (`./universe.ts`); each sun's planets go round it on real
 * orbits, moons round the bigger planets; the camera drifts slowly through the cloud on its own, so systems come near, show
 * their dotted orbits and pass. Behind it all the old screensaver's sky: faint far stars that twinkle.
 *
 * Still the site's own pixel style: one dot is a cell of the grid (GRID), suns are discs with a dithered glow, planets are
 * discs lit on the side that faces their sun, orbits and rings are dotted lines, all in the site's dyes. Nothing of any game
 * is copied: the ideas (real orbits, gravity, flying to a system) are Universe Sandbox's, the look is this site's.
 *
 * A press on the empty sky is a warp jump: two seconds of rushing along the way, the suns streaking.
 */

// What the rest of the site reads from here, wherever it now lives.
export { MOST_STARS, HYPER_SECONDS, MOST_DUST, REPEAT, TOP_SPEED, rushMode, warpOf, simTime } from './state';
export type { StarDots, StarState, StarFeatures, StarWorld, Visit } from './state';
export { newStars, AGE_COOL, AGE_DWARFS, AGE_HOLES, ageStars } from './new-stars';
export { stepStars } from './step';
export { starsPress, bodyUnder, STEADY_GAP, STEADY_ROLLS, pressSky } from './hands-picks';
export { TERRAIN_FLOOR, NEAR_GROUND, terrainAway } from './step-ground';
export { takeHeard } from './hear';
export {
  arrivalHalf, BLOOM_NEAR, bloomStretch, planetPlace, inFrameDrawn, freePlace, seenPlace, fromDrawn, handShare, moonDrawn, attendTo, syncRuler,
  galaxyCameraOf, setGalaxyCamera, PITCH_MOST_CLOSE, inFrameOf, MOONS,
} from './whereabouts';
export { HEART_NEAREST, heartStep, ZOOM_SYSTEM, PULL_FAR, BRACKET, MOONS_FRAME, zoomMoons, zoomMost, outOf, SKYLINE, zoomLeast } from './framing';
export { flightSeconds, goTo, goToHeart, leaveVisit } from './flights';
export { actOn } from './keys';
export { keptAt } from './step-visit';
export { THROW, setOnOrbit } from './hands';
export { deadSuns, heartVeils, unlitOff, unlitSeen, NOVAS_IN_GAS } from './draw-gas';
export { FAR_PICK, heartAt, farStarsDrawn, pairDrawn, moonsDrawn, MOST_DOTS } from './draw-lists';
export { afterglowHalf, GLOW_GAP, GLOW_SINK, layGlow, layPacked, packedOf, glowOf } from './draw-glow';
export { skySoundMeters, spaceSoundMeters } from './draw-dust';

/** The universe as colours: far stars, then dotted orbits, then suns, planets and moons from the farthest to the nearest. */
export function renderStars(state: StarState, values: Values, pixels: Uint32Array, palette: Palette, env?: EngineEnv): void {
  // G1: the galaxy's layers are drawn with `state.camera` set to the galaxy camera; whatever happens, it is the camera again after.
  const own = state.camera;
  try {
    drawStars(state, values, pixels, palette, env);
  } finally {
    state.camera = own;
    IN_FRAME.on = false;
  }
}

/** One picture, stage by stage: each reads what those before it made, and hands on what it makes (docs/omega-files.md). */
function drawStars(state: StarState, values: Values, pixels: Uint32Array, palette: Palette, env?: EngineEnv): void {
  // (SOFT LANDING: the ground's drawing practised out of sight, on the way to a world: `terrain/globe.ts`.)
  const { visit } = state;
  if (visit !== null && state.features.terrain) practise(state.terrain, palette, state.w, state.h, (1 - visit.arrive) * visit.seconds, visit.arrive >= 1 && (!!visit.terrain || visit.zoom < visit.shown * 0.995));
  const open = openFrame(state, values, pixels, palette, env);
  const behind = { ...open, ...drawBehind(open) };
  const holed = { ...behind, ...listHoles(behind) };
  const ready = { ...holed, ...openSystems(holed) };
  const gassed = { ...ready, ...drawGas(ready) };
  farSkyDrawn(state, pixels);
  // (Light, and marked as such: none of it in WEIGHT.)
  if (SEEING.layer !== 'weight') drawSparkle(gassed);
  const listed = { ...gassed, ...drawSystems(gassed) };
  const all = { ...listed, ...addBodies(listed) };
  // FOUR WAYS OF SEEING: WEIGHT has no light in it: a chart of what weighs, from the places just listed.
  if (SEEING.layer === 'weight') {
    // (As the bodies are drawn: the picture's own camera, not the galaxy's, for whatever asks the state for it.)
    state.camera = all.realCamera;
    weighGalaxy(all);
    // (Marks, not light: the bracket round the sun you follow, and the rings of a hand that pulls.)
    const { w, h } = state;
    drawBracket(all, (x, y, ink) => { if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = ink; });
    if (all.sb.touched) drawWell(state, pixels, all.white);
    for (let n = 0; n < all.drawn; n += 1) if (scratch.kind[n] === 1 && scratch.system[n] === all.visiting && scratch.which[n] === all.visiting * 16 + all.followedPlanet + 1) hearAir(all, n);
    return;
  }
  const drawn = { ...all, ...drawBodies(all) };
  drawLast(drawn);
}

export const starfieldplusEngine: Engine<StarState> = {
  id: 'starfieldplus',
  cell: (values) => num(values, 'cell'),
  rate: () => 60,
  init: (env) => newStars(env.w, env.h),
  step: stepStars,
  render: renderStars,
  press: pressSky,
  action: actOn,
  meters: (state, values) => [
    // SKY SOUND (R1205-18): only for a state with `features.skySound` (CYCLICAL OMEGA's; STARFIELDPLUS is frozen and has no
    // knob) and while its knob is up, what the page's sound plays from (`app/components/backdrops/SkySound.tsx`).
    ...(state.features.skySound && Number(values.skysound) > 0 ? skySoundMeters(state) : []),
    // SPACE SOUND: the three voices, only while its own knob is up (OMEGA's).
    ...(state.features.skySound && state.features.omega === true && Number(values.spacesound) > 0 ? spaceSoundMeters(state) : []),
    { id: 'systems', label: 'SYSTEMS IN VIEW', value: state.systemsInView, most: MOST_SYSTEMS },
    { id: 'bodies', label: 'PLANETS IN VIEW', value: state.bodiesInView, most: 400 },
    {
      id: 'visit',
      label: state.visit === null ? `FREE FLIGHT, ATLAS ${state.atlasCount}` : `AT ${state.systems[state.visit.system].name}${state.newFind === state.visit.system ? ' (NEW)' : ''}${state.visit.planet >= 0 ? `, PLANET ${state.visit.planet + 1}` : ''}`,
      value: state.visit === null ? state.atlasCount : state.systems[state.visit.system].planets.length,
      most: state.visit === null ? MOST_SYSTEMS : 8,
    },
    { id: 'added', label: 'ADDED', value: state.sb.free.length, most: freeCap(state.sb) },
  ],
  stillSteps: 30,
};
