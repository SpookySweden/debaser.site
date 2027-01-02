/* OMEGA's picture, 5, THE SUNS: each system in view, from a far cell to an open system: its spark, its glare, its halo, its place in the list of bodies. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { mix } from '../engine';
import { line } from '../starfield/sim';
import { bloomSun } from './bloom';
import { glareOf } from '../cyclical/any-sun';
import { QUIET_LIGHT } from './body';
import { bendPoint, grand, spot as bent } from './grand';
import { EMBERS, emberOf } from './portrait';
import { stageSize } from './zoomfx';
import { ARM_FLOOR, ARM_LIGHT, HALO_LIGHT, WHOLE_FROM, armReach, farCell, farFade, haloWeight, signatureOf, sparkWeight, twinkleOf } from './stages';
import { BEACONS, GLARE_CELLS, fallOf, glareFor, lightOfSun, ownCrossFor, ownCrossWeight, sunTiers } from './beacons';
import { kelvinOf } from '../cyclical/variety';
import { veilAt } from './nebulae';
import { throughNebulae } from './nebula/live';
import { bloomInk, looking } from '../seeing/looking';
import { MOST_SYSTEMS, NEAR_PLANE, placeOnOrbit, project } from './universe';
import { RATIOS, SUN_ROLLS, gearOf } from './stretch';
import { formIn } from '../cyclical/form-look';
import { farthest, gone } from './loose';
import { DWARF, sunRadiusOf } from './powers';
import { sunArcs } from './draw-behind';
import type { DrawGas } from './draw-gas';
import {
  BLOOM_DOTS, CLUMP_X, CLUMP_Y, TWO_AT, at, came, cameFrom, comerFar, comersOf, companionsOf, depthBehind, farCells, farPick, haloAt, pairPicked, scratch, where,
} from './draw-lists';
import { drawWorlds } from './draw-worlds';
import { pickLines } from './draw-orbits';
import { farNow, ownSun } from './faraway';
import { MOST_DRAWN, REPEAT, REPEAT_UP, type StarState, orbitTime, sunOn, sunTop, wrap } from './state';
import { drawnAt } from './step-visit';
import { IN_FRAME, LOG_ROLL, NO_MOON, arrivalHalf, bloomStretch, gearOfSystem, rulerAt, stretched, sunIn } from './whereabouts';
import { overPage } from './on-page';
import { GLIDE, endSeen, noEnds } from './draw-ends';
import { bodyLeft } from './hearth-live';
import { SUNS_LIVE, heatSeen, sunHere } from './sun-now';
import { nearly } from './near-ways';
import { bandNow } from './sky-band';
import { HAZE, SUN_TOLD, raysAt, raysOf } from './one-light';
import { UNITS } from '../cyclical/edit-model';

/**
 * R1201-11 push (b): in RUSH the cosmos repeats every REPEAT (REPEAT_UP upward) and a system was drawn only at its nearest
 * repeat, out to half a repeat. Under the far stages every repeat of it out to RUSH_FAR is a distant star as well: one cell
 * in the system's own colour, fading in from a quarter repeat as the nearest repeat's body fades out, at a distant star's
 * light (`farFade`), twinkling past DISTANT_FROM as the drift's do, and fading out over the last RUSH_EDGE, so nothing pops
 * in or out. Kept with the far stages' cells: no AFTERGLOW trail.
 */
const RUSH_FAR = 1800;
const RUSH_EDGE = 300;
const rushAt = { sx: 0, sy: 0, depth: 0 };
function rushRepeats(state: StarState, pixels: Uint32Array, count: number, far: number, ground: number, twinkle: number, still: boolean, colourOf: (k: number) => number): void {
  const { camera, w, h, sb } = state;
  const fromNear = far * 0.5;
  const reach2 = RUSH_FAR * RUSH_FAR;
  const across = Math.ceil((RUSH_FAR + REPEAT / 2) / REPEAT) - 1;
  const up = Math.ceil((RUSH_FAR + REPEAT_UP / 2) / REPEAT_UP) - 1;
  for (let k = 0; k < sunTop(state, count); k += 1) {
    if (!sunOn(state, k, count)) continue; // SKY
    if (gone(sb, k)) continue;
    const system = state.systems[k];
    // The nearest repeat, from the camera.
    const nx = wrap(system.x + sb.off[k * 3] - camera.x, REPEAT);
    const ny = wrap(system.y + sb.off[k * 3 + 1] - camera.y, REPEAT_UP);
    const nz = wrap(system.z + sb.off[k * 3 + 2] - camera.z, REPEAT);
    let colour = -1;
    for (let i = -across; i <= across; i += 1) {
      const x = nx + i * REPEAT;
      for (let l = -across; l <= across; l += 1) {
        const z = nz + l * REPEAT;
        const flat = x * x + z * z;
        if (flat > reach2) continue;
        for (let j = -up; j <= up; j += 1) {
          const y = ny + j * REPEAT_UP;
          if (flat + y * y > reach2) continue;
          const depth = x * camera.fx + y * camera.fy + z * camera.fz;
          if (depth <= fromNear || depth > RUSH_FAR) continue;
          project(camera, camera.x + x, camera.y + y, camera.z + z, w, h, rushAt);
          if (rushAt.sx < 0 || rushAt.sx >= w || rushAt.sy < 0 || rushAt.sy >= h) continue;
          // Each repeat twinkles in its own time.
          const shine = farFade(depth) * Math.min(1, (depth - fromNear) / fromNear) * Math.min(1, (RUSH_FAR - depth) / RUSH_EDGE) * twinkleOf(state.t + state.heldT, k + i * 7 + l * 13 + j * 31, twinkle, depth, still);
          if (shine < ARM_FLOOR) continue;
          if (colour < 0) colour = colourOf(k);
          farCell(farCells, pixels, w, h, Math.round(rushAt.sx - 0.5), Math.round(rushAt.sy - 0.5), mix(ground, colour, shine));
        }
      }
    }
  }
}

/** NIGHT SKY: how wide the glow of the sun you are at is, against how far off it is. */
const SUN_ABOUT = 0.05;

/** NEAR WAYS: how wide the glow is that the sun one goes to keeps from among the arms (cells, on a picture 600 wide). */
const MIST = 26;
/** Every system in view. */
export function drawSystems(f: DrawGas) {
  const {
    state, values, pixels, palette, w, h, realCamera, gcam, gearG, black, sunColour, planetColour, planetInk, white, size, readable, orbitsShown, glow,
    twinkle, focal, rush, far, staged, wave, reach, least, gas, farSys, still, farGround, starless, clumpInk, cool, streak, trail, count, most,
    moons, visiting, followedPlanet, terrainNow, airy, bracket, stageDt, stageWatching, halfDiagonal, gearRoom, gearFrameMoons, sb, quiet,
    blooming, clouded, crowd,
  } = f;
  let { camera, drawn, systemsInView, bodiesInView, followedAway, bracketX, bracketY } = f;
  const s = scratch;
  // G1: the systems in the frame, gearG times as far apart round `rf` (the followed sun, where it is; or the camera). Light
  // and fade by distance read the galaxy's (`gd`, rule 3).
  camera = realCamera;
  const rulerSun = state.ruler.of;
  const rf = gearG === 1 ? null : rulerSun >= 0 ? { ...rulerAt(state, rulerSun) } : { x: gcam.x, y: gcam.y, z: gcam.z };
  // (Where the camera was last frame, in the same frame: for the streaks.)
  const L = state.lastCamera;
  const lastCam = rf === null || rulerSun >= 0 ? L : { ...L, x: rf.x + (L.x - rf.x) * gearG, y: rf.y + (L.y - rf.y) * gearG, z: rf.z + (L.z - rf.z) * gearG };
  IN_FRAME.on = true;
  if (SUNS_LIVE.on) noEnds(state);
  pickLines(state, still);
  // (GALAXIES THAT LIVE: the suns one can go to have their places on the grown one's arms. Seen from outside while it is lumps they lay in strings beside its gas: so they come as its arms do. Among them, they are all there.)
  const form = formIn(values);
  const armsCome = form === null ? 1 : 1 - wave * Math.min(1, 2.5 * form.rag);
  for (let k = 0; k < sunTop(state, count); k += 1) {
    if (!sunOn(state, k, count)) continue; // SKY
    if (armsCome <= 0.02 && k !== visiting) {
      state.lastX[k] = Number.NaN;
      state.stageShown[k] = Number.NaN;
      continue;
    }
    const system = state.systems[k];
    const how = sb.how[k];
    // SUNS LIVE AND DIE: this sun as it is now (null: as it always was). Its own years redden it, in place of its galaxy's (`cool`, which `sunColour` still takes off, is put back).
    const sun = sunHere(state, k);
    const heatNow = heatSeen(state, k, system.heat);
    const shineNow = sun === null ? 1 : sun.light;
    const wideNow = sun === null ? 1 : sun.state === 'ember' ? 0.7 : Math.min(5, sun.size);
    const radiusNow = sun === null ? sunRadiusOf(sb, system, k) : (sun.state === 'ember' ? system.radius : sunRadiusOf(sb, system, k)) * sun.size;
    // (Burnt out by itself it is a sun still, small and hot: only one a hand put out is the plain white one.)
    const dead = how === DWARF && sun === null;
    const left = sun !== null && (sun.puffs > 0 || sun.flash > 0);
    if (gone(sb, k) && !left) {
      state.lastX[k] = Number.NaN;
      state.stageShown[k] = Number.NaN;
      continue;
    }
    // Where it is (pushed about by POWERS): in RUSH the nearest of its repeats, so the cosmos never ends.
    const ux = system.x + sb.off[k * 3], uy = system.y + sb.off[k * 3 + 1], uz = system.z + sb.off[k * 3 + 2];
    const gbx = rush ? gcam.x + wrap(ux - gcam.x, REPEAT) : ux;
    const gby = rush ? gcam.y + wrap(uy - gcam.y, REPEAT_UP) : uy;
    const gbz = rush ? gcam.z + wrap(uz - gcam.z, REPEAT) : uz;
    // (In the frame another sun is gearG times as far from the followed one (or the camera) as in the galaxy.)
    const spread = rf !== null && k !== rulerSun;
    const bx = spread ? rf.x + (gbx - rf.x) * gearG : gbx;
    const by = spread ? rf.y + (gby - rf.y) * gearG : gby;
    const bz = spread ? rf.z + (gbz - rf.z) * gearG : gbz;
    project(camera, bx, by, bz, w, h, where);
    const depth = where.depth;
    // Its true distance in the galaxy, whichever ruler the camera is in.
    const gd = depth / gearG;
    if ((starless || sun?.state === 'unborn') && how !== DWARF && !sb.moving.includes(k)) {
      state.lastX[k] = Number.NaN;
      state.stageShown[k] = Number.NaN;
      if (depth > NEAR_PLANE && gd <= farSys) {
        const gathers = starless || sun === null ? 0 : sun.gathers;
        // (Near enough to be more than a speck, a clump falling in on itself is drawn as one: `cradle.ts`.)
        if (gathers > 0 && sun !== null && (gd <= far || k === visiting) && (system.radius * size * focal) / depth > 0.35) {
          endSeen(k, sun, depth, where.sx, where.sy, (size * focal) / depth, 1 - wave, k === visiting);
          continue;
        }
        const cx = Math.round(where.sx - 0.5), cy = Math.round(where.sy - 0.5);
        if (starless) for (let c = 0; c < CLUMP_X.length; c += 1) farCell(farCells, pixels, w, h, cx + CLUMP_X[c], cy + CLUMP_Y[c], clumpInk);
        else {
          // (SUNS LIVE AND DIE: farther off its clump is one cell that comes up as it falls together, and from outside it goes with the galaxy's own grains; before that there is only the gas it will be made of, and nothing to
          // see. Five cells in a cross stood for each sun not yet born, at any distance and long before: dark little crosses beside a galaxy seen whole, 2026-12-25.)
          const glows = 0.6 * gathers * (1 - wave) * bodyLeft(f.hearth);
          if (glows > 0.02) farCell(farCells, pixels, w, h, cx, cy, mix(farGround, 0xff2a3cb8, glows));
        }
      }
      continue;
    }
    // GRAND: one behind the hole is seen where the hole bends its light to, with all it has round it.
    let [bentX, bentY] = [0, 0];
    if (grand.on && (k !== visiting || state.visit?.heart !== undefined) && depth > NEAR_PLANE && bendPoint(gcam, gbx, gby, gbz, w, h)) {
      [bentX, bentY] = [bent.x - where.sx, bent.y - where.sy];
      [where.sx, where.sy] = [bent.x, bent.y];
      if (!dead) sunArcs(pixels, w, h, gcam, gbx, gby, gbz, bent.x, bent.y, bent.spread, sunColour(heatNow, (system.heat * 7.3) % 1, k), black, gas ? emberOf(k < EMBERS, wave) : 1);
    }
    if (left && sun !== null) {
      // (As bright as a star is at that distance, and from outside as one that is seen from there.)
      const starHere = (gas ? emberOf(true, wave) : 1) * Math.max(least, gd <= far ? Math.min(1, Math.max(rush ? 0 : 0.25, 1 - (gd - far * 0.5) / (far * 0.5))) : farFade(gd / reach));
      // (What it let go of is seen from any distance, one drawing of it: `draw-ends.ts` GLIDE.)
      if (depth > NEAR_PLANE && (gd <= farSys || (GLIDE.on && !rush && sun.puffs > 0))) endSeen(k, sun, depth, where.sx, where.sy, (gearOfSystem(state, k, sunIn(state)) * focal) / depth, 1 - wave, k === visiting, k === visiting || !clouded ? 1 : throughNebulae(state, w, h, where.sx, where.sy, Math.hypot(gbx - gcam.x, gby - gcam.y, gbz - gcam.z)), starHere);
      if (gone(sb, k)) {
        state.lastX[k] = Number.NaN;
        continue;
      }
    }
    // THE BLOOM: its sun's colour, as the glow of its whole system, whether or not the sun itself is in view (and where a hole bends it to).
    const [aside, above] = [(bentX * depth) / focal, (-bentY * depth) / focal];
    // (G1: its glow by how far it truly is, whichever ruler: today's round a sun the camera is near, today's galaxy glow far off,
    // and in between a glare that keeps its size on the screen, `bloomStretch`.)
    // (SECTION 24: and a system drawn wider glows wider: its glow is the whole system's, as wide as its orbits are drawn now, its gear; 1 as it was with the true width off.)
    // (EVERY SPECK A SUN: among the crowd it is as large as it is from there, a point from afar that grows as one comes: one that keeps its size on the screen looks as if it went away.)
    const bloomGear = sunIn(state) === 1 ? 1 : gearOfSystem(state, k, sunIn(state));
    const glowBy = gearG === 1 ? 1 : bloomStretch(Math.hypot(bx - camera.x, by - camera.y, bz - camera.z), Math.max(system.reach, 6) * bloomGear, gearG) ** (1 - crowd);
    // FOUR WAYS OF SEEING: the dust in front of a sun hides it, in the layers dust stops.
    // (NEBULAE: with its clouds in place of the old ones, by theirs, in every layer.)
    const hidden = k !== visiting && depth > NEAR_PLANE && (clouded || looking() !== null);
    const off3 = hidden ? Math.hypot(gbx - gcam.x, gby - gcam.y, gbz - gcam.z) : 0;
    const veil = !hidden ? 1 : clouded ? throughNebulae(state, w, h, where.sx, where.sy, off3) : veilAt(where.sx, where.sy, off3);
    // (NIGHT SKY: another sun's glow draws off with everything far, till it is a star with a small halo; the sun you are at keeps most of its own.)
    // (Your own is kept close about it, a small share of how far off it is, so the sky past it is black.)
    // (Which is your own goes by nearness, never by which is followed: a click on another star changes no glow.)
    const own = farNow.along > 0 ? ownSun(k) : 0;
    const about = Math.hypot(bx - camera.x, by - camera.y, bz - camera.z) * SUN_ABOUT;
    // (EVERY SPECK A SUN: a great sun glares from afar, by its light: `glareOf`.)
    const glare = crowd > 0 && sun !== null ? crowd * sun.light * glareOf(sun, Math.hypot(gbx - gcam.x, gby - gcam.y, gbz - gcam.z)) : 0;
    const wide = Math.max(Math.max(system.reach, 6) * bloomGear * glowBy, (glare * about) / (SUN_ABOUT * focal));
    const off = 1 / (1 + 11 * farNow.along);
    const offBy = off + ((wide > about ? (about / wide) ** farNow.along : 1) - off) * own;
    const discBy = off + (1 - off) * own;
    const dimBy = 1 - (0.92 - 0.72 * own) * farNow.along;
    // (NEAR WAYS: its veil by the light that comes, as one is alone with it.)
    const ahead = nearly('light') && state.features.omega && !rush && depth > NEAR_PLANE ? Math.max(bandNow.seam, Math.min(1, farNow.along * 2.5)) : 0;
    // (On the way over the seam no sun is one's own by nearness yet: there it is the one gone to.)
    const mine = ahead > 0 && k === bandNow.goal ? Math.max(own, bandNow.lit) : own;
    const outBy = about / SUN_ABOUT;
    const light3 = ahead <= 0 ? 0 : lightOfSun((state.rushing ? system.radius : system.radius / state.span) * wideNow, kelvinOf(heatNow)), au3 = (outBy / sunIn(state)) * UNITS.auPerUnit;
    const rays3 = ahead <= 0 ? 0 : raysAt(light3, au3, w);
    if (ahead > 0 && k === visiting) Object.assign(SUN_TOLD, { light: light3, au: au3, rays: rays3 });
    // (Only one's own has a glow on the plate: the others are points, or all together they are a red mist.)
    const veiled = (rays3 * HAZE * mine * outBy) / (focal * 0.55);
    const glowing = (reach: number, light: number): void => bloomSun(camera, w, h, bx + camera.rx * aside + camera.ux * above, by + camera.ry * aside + camera.uy * above, bz + camera.rz * aside + camera.uz * above, reach, system.radius * wideNow * glowBy * discBy, dead ? white : bloomInk(palette, sunColour(heatNow, (system.heat * 7.3) % 1, k)), shineNow * (sun?.state === 'ember' ? 0.7 : 1) * veil * Math.min(1, glow * 1.8) * dimBy * light * (1 - wave) * (k === visiting ? 1 : armsCome) * (gas ? emberOf(k < EMBERS || k === visiting, wave) : 1));
    if (blooming && ahead > 0) {
      // (The mist each had among the arms fades where it is, as the band comes and one's own sun's rays grow: drawn in to a point it looked as if the suns went away, and the sky was dark for some rolls.)
      if (ahead < 1) glowing(wide * offBy, (1 - ahead * ahead) * (1 - mine));
      if (mine > 0.02) {
        // (One's own keeps it, no wider than it was, till its rays are as long: the sun gone to never gets smaller on the way.)
        const mist = wide * offBy, held = Math.min(mist, (MIST * (w / 600) * outBy) / (focal * 0.55));
        glowing(mist * (held / mist) ** ahead, mine * (1 - Math.min(1, farNow.along * 1.7)));
        glowing(veiled, ahead);
      }
    } else if (blooming) glowing(wide * offBy, 1);
    const reachOnScreen = depth > NEAR_PLANE ? (system.reach * sunIn(state) * focal) / depth : Infinity; // (G2: its orbits drawn SUN times as wide: the TRUE width, whatever its gear)
    // SECTION 24, THE WIDTH GROWS AS YOU ZOOM: this system's gear from how near it is: n rolls out from its own arrival framing (its true width filling the view), full width there and nearer,
    // 1 from SUN_ROLLS out. Worked from the true width on the screen, so a roll is 1.25 everywhere and it winds back exactly when you roll out.
    // (BODY EDITOR B6: off its rails a world may be farther out than the system reached (`loose.ts`): drawn, and at its full width, out to there, so the camera with it does not lose it.)
    const out = farthest(sb, k, system.reach) / system.reach;
    const sunTrue = sunIn(state);
    let gearHere = sunTrue;
    if (sunTrue !== 1) {
      // (By the sun's true DISTANCE, not its depth, so it does not change as the camera turns, and a system behind the camera has its own.)
      const away = Math.max(1e-6, Math.hypot(bx - camera.x, by - camera.y, bz - camera.z));
      gearHere = gearOf(Math.log((away * arrivalHalf(out === 1 ? system : { ...system, reach: system.reach * out }, sunTrue, state.drawnSize, gearRoom)) / (system.reach * out * sunTrue * focal)) / LOG_ROLL, sunTrue, SUN_ROLLS);
      state.gear[k] = gearHere;
    }
    // (Which look it gets goes by its DRAWN size: its true width on the screen as wide as its gear lets the orbits be.)
    const drawnReach = reachOnScreen * (gearHere / sunTrue);
    // (SECOND SUNS: one that has come to it is out past its worlds: the system is drawn while that one may be in view, though the first sun is not.)
    const comer = state.features.omega ? comerFar(system) : 0;
    // Behind the camera and not reaching round it, or too far: not drawn.
    if (depth < -Math.max(system.reach * out, comer) * sunIn(state) || gd > farSys) {
      state.lastX[k] = Number.NaN;
      state.stageShown[k] = Number.NaN;
      continue;
    }
    if (depth > NEAR_PLANE && comer === 0 && (where.sx < -reachOnScreen * out || where.sx > w + reachOnScreen * out || where.sy < -reachOnScreen * out || where.sy > h + reachOnScreen * out)) {
      state.lastX[k] = Number.NaN;
      state.stageShown[k] = Number.NaN;
      continue;
    }
    const sunInFront = depth > NEAR_PLANE;
    // Its size as its stage shows it (fresh, or off the screen last time: as it is).
    const middleOut = Math.min(1, Math.hypot(where.sx - w / 2, where.sy - h / 2) / halfDiagonal);
    const stageR = stageSize(state.stageShown, k, drawnReach, middleOut, stageDt, stageWatching);
    if (k === visiting && bracket > 0 && sunInFront) [bracketX, bracketY] = [where.sx, where.sy];
    // Inside the old reach a sun is a body as it always was (counted, clicked, glowing); past it, a far stage's cell.
    const near = gd <= far;
    if (near && sunInFront && where.sx >= 0 && where.sx < w && where.sy >= 0 && where.sy < h) systemsInView += 1;
    // A sun that went nova is a small white dead one, with nothing left going round it.
    const sunCol = dead ? white : sunColour(heatNow, (system.heat * 7.3) % 1, k);
    // Far off: a sun is one dot, its planets too small to tell apart; past the old reach, fading on to a distant star's floor.
    const lit = (k === visiting ? 1 : armsCome) * shineNow * veil * (gas ? emberOf(k < EMBERS || k === visiting, wave) : 1) * (quiet === null ? 1 : 1 - (1 - QUIET_LIGHT) * (1 - wave) * quiet[k]);
    const fade = lit * Math.max(least, near ? Math.min(1, Math.max(rush ? 0 : 0.25, 1 - (gd - far * 0.5) / (far * 0.5))) : farFade(gd / reach));
    // The far stages: how much HALO and SPARK this system shows at its size on screen, and its own colour from SPARK on.
    const loud = quiet === null ? 1 : 1 - (1 - wave) * quiet[k];
    const halo = dead || !sunInFront || !staged ? 0 : loud * haloWeight(stageR, k);
    const spark = sunInFront && staged ? loud * (BEACONS.on && state.features.omega && spread ? sunTiers(stageR, k, gearG).spark : sparkWeight(stageR, k)) : 0;
    let signature = sunCol;
    // (OMEGA: TRUE COLOUR, a sun is its own colour from afar.)
    if (spark > 0 && !dead && !state.features.omega) {
      let biggest = -1;
      for (let p = 0; p < Math.min(most, system.planets.length); p += 1) if (biggest < 0 || system.planets[p].radius > system.planets[biggest].radius) biggest = p;
      signature = signatureOf(sunCol, biggest < 0 ? null : planetColour(system.planets[biggest].tone, k));
    }
    const centre = spark > 0 ? mix(sunCol, signature, spark) : sunCol;
    // TWO SUNS (OMEGA, SCALE STRETCH V2): a pair's or triple's other suns (a dealt galaxy's; HOME has none).
    const pair = state.features.omega && !dead ? companionsOf(system) : null;
    // (SECOND SUNS: at a burnt-out sun the one that has come is still drawn, and it alone.)
    const others = state.features.omega && dead ? comersOf(system) : pair;
    if (!near) {
      state.lastX[k] = Number.NaN;
      if (sunInFront) {
        const cx = Math.round(where.sx - 0.5), cy = Math.round(where.sy - 0.5);
        const shine = Math.max(lit * least, fade * twinkleOf(state.t + state.heldT, k, twinkle, gd / reach, still));
        farCell(farCells, pixels, w, h, cx, cy, mix(farGround, centre, shine));
        // TWO SUNS: far off a pair is two cells of two colours, never one: a companion's cell is where it is on the screen, stepped
        // aside off a cell already used (`two-suns.ts` `sparkCells`'s rule), as bright as its light is to the brightest's.
        if (others !== null) {
          let most = lightOfSun(system.radius, kelvinOf(system.heat));
          for (const comp of others) most = Math.max(most, lightOfSun(comp.radius, kelvinOf(comp.heat)));
          let [lastX, lastY] = [0, 0];
          for (let c = 0; c < others.length; c += 1) {
            const comp = others[c];
            if (pair === null && comp.shows === undefined) continue;
            placeOnOrbit(comp.orbit, orbitTime(state, k), TWO_AT);
            const ex = ((TWO_AT.x * camera.rx + TWO_AT.y * camera.ry + TWO_AT.z * camera.rz) * focal) / depth;
            const ey = (-(TWO_AT.x * camera.ux + TWO_AT.y * camera.uy + TWO_AT.z * camera.uz) * focal) / depth;
            let [dx, dy] = [Math.round(ex), Math.round(ey)];
            const alongX = Math.abs(ex) >= Math.abs(ey);
            const sign = (alongX ? ex : ey) < 0 ? -1 : 1;
            for (let tries = 0; tries < 4 && ((dx === 0 && dy === 0) || (c > 0 && dx === lastX && dy === lastY)); tries += 1) {
              if (alongX) dx += sign;
              else dy += sign;
            }
            [lastX, lastY] = [dx, dy];
            const share = 0.4 + (0.6 * lightOfSun(comp.radius, kelvinOf(comp.heat))) / most;
            farCell(farCells, pixels, w, h, cx + dx, cy + dy, mix(farGround, sunColour(heatSeen(state, k, comp.heat, comp.mass / system.mass), (comp.heat * 7.3) % 1, k), shine * share));
            pairPicked(k, c, cx + dx + 0.5, cy + dy + 0.5);
          }
        }
        if (cx >= 0 && cx < w && cy >= 0 && cy < h && farPick.n < MOST_SYSTEMS) {
          farPick.k[farPick.n] = k;
          farPick.sx[farPick.n] = where.sx;
          farPick.sy[farPick.n] = where.sy;
          farPick.n += 1;
        }
        const arm = ARM_LIGHT * shine * spark * armReach(stageR, k);
        if (arm >= ARM_FLOOR) {
          const armCol = mix(farGround, signature, arm);
          farCell(farCells, pixels, w, h, cx - 1, cy, armCol);
          farCell(farCells, pixels, w, h, cx + 1, cy, armCol);
          farCell(farCells, pixels, w, h, cx, cy - 1, armCol);
          farCell(farCells, pixels, w, h, cx, cy + 1, armCol);
        }
      }
    } else if (sunInFront && ARM_LIGHT * fade * spark * armReach(stageR, k) >= ARM_FLOOR) {
      // A SPARK inside the old reach: the sun is the body it always was, in the system's own colour, with the glint round it.
      const cx = Math.round(where.sx - 0.5), cy = Math.round(where.sy - 0.5);
      const armCol = mix(farGround, signature, ARM_LIGHT * fade * spark * armReach(stageR, k));
      farCell(farCells, pixels, w, h, cx - 1, cy, armCol);
      farCell(farCells, pixels, w, h, cx + 1, cy, armCol);
      farCell(farCells, pixels, w, h, cx, cy - 1, armCol);
      farCell(farCells, pixels, w, h, cx, cy + 1, armCol);
    }
    // SCALE STRETCH L1, the GLARE (OMEGA): a sun still one cell, far or inside the old reach, its cross lengthening and
    // brightening as you fall toward it (`beacons.ts` `glareFor`: in as the SPARK goes, out as the HALO opens). Only a sun drawn
    // gearG times farther in the frame (`spread`: the gear on, not the followed sun); gear off, nothing here runs.
    if (BEACONS.on && state.features.omega && spread && sunInFront && !dead) {
      const cells = glareFor(stageR, k, gearG, (state.rushing ? system.radius : system.radius / state.span) * wideNow, kelvinOf(sun === null ? system.heat : heatNow * cool), GLARE_CELLS);
      const gx = Math.round(where.sx - 0.5), gy = Math.round(where.sy - 0.5);
      for (let c = 0; c < cells; c += 1) farCell(farCells, pixels, w, h, gx + GLARE_CELLS.dx[c], gy + GLARE_CELLS.dy[c], mix(farGround, signature, GLARE_CELLS.w[c] * fade));
    } else if (BEACONS.on && state.features.omega && RATIOS.SUN !== 1 && sunInFront && !dead) {
      // THE SUN KEEPS ITS CROSS INSIDE ITS OWN SYSTEM (SCALE-STRETCH 23.4 rule 2): at true size the sun you are in is under a cell, so its cross
      // (its own at the end of its fall) and its cell at full light hand over to its disc by 6 cells of radius. Only with trueSun on.
      // (And out of its system it fades to a SPARK as any sun does: from the far end of its galaxy no cross stands over it.)
      const disc = (radiusNow * size * focal) / depth;
      const shown = 1 - sunTiers(stageR, k, gearG).spark;
      const cells = ownCrossFor((state.rushing ? system.radius : system.radius / state.span) * wideNow, kelvinOf(sun === null ? system.heat : heatNow * cool), disc, GLARE_CELLS, fallOf(stageR, k, gearG), shown);
      const gx = Math.round(where.sx - 0.5), gy = Math.round(where.sy - 0.5);
      const keep = ownCrossWeight(disc) * shown;
      if (keep > 0) farCell(farCells, pixels, w, h, gx, gy, mix(farGround, signature, keep * fade));
      for (let c = 0; c < cells; c += 1) farCell(farCells, pixels, w, h, gx + GLARE_CELLS.dx[c], gy + GLARE_CELLS.dy[c], mix(farGround, signature, GLARE_CELLS.w[c] * fade));
    }
    if (ahead > 0 && mine > 0.02 && sunInFront && !dead && (radiusNow * size * focal) / depth < 9) {
      // (NEAR WAYS: a hard point and its rays.)
      const gx = Math.round(where.sx - 0.5), gy = Math.round(where.sy - 0.5);
      const come = Math.min(1, ahead * 1.6, mine * 2);
      // (White where the plate is full; round that its own colour, whole. Its middle is several cells from the first, and grows with every roll: nothing else in that sky is as bright.)
      const core = Math.min(4.5, 0.6 + rays3 * 0.085), far3 = Math.ceil(core + 1);
      for (let dy = -far3; dy <= far3; dy += 1) for (let dx = -far3; dx <= far3; dx += 1) { const off = Math.hypot(dx, dy); if (off <= core + 0.9) farCell(farCells, pixels, w, h, gx + dx, gy + dy, mix(farGround, mix(signature, white, off <= core * 0.5 ? 0.85 : 0.2), come * Math.min(1, core + 0.9 - off))); }
      raysOf(rays3 * mine, (dx, dy, share) => farCell(farCells, pixels, w, h, gx + dx, gy + dy, mix(farGround, mix(signature, white, 0.35 * share), share * come)));
    }
    if (halo > 0.02) {
      // The HALO: each planet one cell of its colour where it is on its orbit, at least a cell out from the sun.
      for (let p = 0; p < Math.min(most, system.planets.length); p += 1) {
        const planet = system.planets[p];
        if (planet.lost === true) continue;
        placeOnOrbit(planet, orbitTime(state, k), at);
        const hp = stretched(state, system, planet, bx, by, bz, at, NO_MOON, drawnAt);
        project(camera, hp.x, hp.y, hp.z, w, h, haloAt);
        if (haloAt.depth < NEAR_PLANE) continue;
        haloAt.sx += bentX;
        haloAt.sy += bentY;
        let dx = haloAt.sx - where.sx, dy = haloAt.sy - where.sy;
        const gap = Math.hypot(dx, dy);
        if (gap < 1e-6) continue;
        if (gap < 1) [dx, dy] = [dx / gap, dy / gap];
        const [hx, hy] = [Math.round(where.sx - 0.5 + dx), Math.round(where.sy - 0.5 + dy)];
        farCell(farCells, pixels, w, h, hx, hy, mix(farGround, planetInk(k, p), HALO_LIGHT * fade * halo));
        if (blooming) BLOOM_DOTS.push(hx, hy);
      }
    }
    if (near && sunInFront && drawn < MOST_DRAWN) {
      s.kind[drawn] = 0;
      s.sx[drawn] = where.sx;
      s.sy[drawn] = where.sy;
      s.depth[drawn] = terrainNow === null ? depth : depthBehind(camera, bx, by, bz, depth);
      s.rad[drawn] = (radiusNow * size * focal) / depth;
      s.colour[drawn] = fade < 1 ? overPage(black, centre, fade) : centre;
      s.night[drawn] = mix(centre, white, 0.6);
      s.ring[drawn] = -1;
      s.which[drawn] = k;
      s.system[drawn] = k;
      drawn += 1;
      // A warp jump, or a rush: the sun streaks back along the way it came, longer with WARP.
      // (OMEGA: back along the way the camera came, as it faces now (`cameFrom`): the view turning streaks nothing. Its last spot
      // on the screen moved with every turn, so a turn of the view drew every sun streaking the same way, the long lines at one
      // angle Luke saw (and rainbow dashes over the gas, each sun in its own colour).)
      if (streak > 0.05 && trail > 0.2 && !Number.isNaN(state.lastX[k]) && (!state.features.omega || cameFrom(camera, lastCam, bx, by, bz, w, h, bentX, bentY))) {
        const [lx, ly] = state.features.omega ? [came.sx, came.sy] : [state.lastX[k], state.lastY[k]];
        const ex = where.sx + (lx - where.sx) * trail, ey = where.sy + (ly - where.sy) * trail;
        if (Math.abs(ex - where.sx) + Math.abs(ey - where.sy) < (w + h) / 3) line(pixels, w, h, where.sx, where.sy, ex, ey, 1, overPage(black, sunCol, 0.25 + streak * 0.45));
      }
      state.lastX[k] = where.sx;
      state.lastY[k] = where.sy;
      if (k === visiting) state.sunR = s.rad[drawn - 1];
    } else state.lastX[k] = Number.NaN;
    // TWO SUNS: near, each other sun is its own disc in its own heat, on its rail round the first (through `seen`, as a planet).
    // Not a system's own sun (`system` -1: no ripple, no discovery ring, never the visit's); `which` -(k x 4 + c + 1) for its burn.
    if (others !== null && near) {
      for (let c = 0; c < others.length && drawn < MOST_DRAWN; c += 1) {
        const comp = others[c];
        if (pair === null && comp.shows === undefined) continue;
        placeOnOrbit(comp.orbit, orbitTime(state, k), TWO_AT);
        const cp = stretched(state, system, null, bx, by, bz, TWO_AT, NO_MOON, drawnAt);
        project(camera, cp.x, cp.y, cp.z, w, h, where);
        if (where.depth <= NEAR_PLANE || where.depth / gearG > farSys) continue;
        where.sx += bentX;
        where.sy += bentY;
        const cr = (comp.radius * size * focal) / where.depth;
        if (where.sx < -cr * 3 - 4 || where.sx > w + cr * 3 + 4 || where.sy < -cr * 3 - 4 || where.sy > h + cr * 3 + 4) continue;
        const cc = sunColour(heatSeen(state, k, comp.heat, comp.mass / system.mass), (comp.heat * 7.3) % 1, k);
        s.kind[drawn] = 0;
        s.sx[drawn] = where.sx;
        s.sy[drawn] = where.sy;
        s.depth[drawn] = terrainNow === null ? where.depth : depthBehind(camera, cp.x, cp.y, cp.z, where.depth);
        s.rad[drawn] = cr;
        s.colour[drawn] = fade < 1 ? overPage(black, cc, fade) : cc;
        s.night[drawn] = mix(cc, white, 0.6);
        s.ring[drawn] = -1;
        s.which[drawn] = -(k * 4 + c + 1);
        s.system[drawn] = -1;
        drawn += 1;
        pairPicked(k, c, where.sx, where.sy);
      }
    }
    if (stageR < WHOLE_FROM || dead || loud <= 0) continue;

    ({ drawn, bodiesInView, followedAway } = drawWorlds({
      state, values, pixels, w, h, gearG, camera, black, planetColour, planetInk, white, size, readable, orbitsShown, focal, staged, farSys,
      farGround, most, moons, drawn, bodiesInView, visiting, followedPlanet, terrainNow, airy, gearFrameMoons, followedAway, blooming, k,
      system, bx, by, bz, depth, bentX, bentY, gearHere, near, sunCol, fade, pair,
    }));
  }
  if (rush && staged) rushRepeats(state, pixels, count, far, farGround, twinkle, still, (k) => {
    const system = state.systems[k];
    const sunCol = sb.how[k] === DWARF ? white : sunColour(heatSeen(state, k, system.heat), (system.heat * 7.3) % 1, k);
    let biggest = -1;
    for (let p = 0; p < Math.min(most, system.planets.length); p += 1) if (biggest < 0 || system.planets[p].radius > system.planets[biggest].radius) biggest = p;
    return sb.how[k] === DWARF || state.features.omega ? sunCol : signatureOf(sunCol, biggest < 0 ? null : planetColour(system.planets[biggest].tone, k));
  });
  return { camera, drawn, systemsInView, bodiesInView, followedAway, bracketX, bracketY, rulerSun, rf };
}
/** What the picture has so far: everything the stages up to this one hand on. */
export type DrawSystems = DrawGas & ReturnType<typeof drawSystems>;
