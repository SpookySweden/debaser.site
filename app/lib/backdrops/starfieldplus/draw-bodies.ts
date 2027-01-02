/* OMEGA's picture, 7, EVERY BODY, the farthest first: suns, worlds with their weather, rings, air and ground, the heart. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { tableOf } from './terrain/by-cause';
import { type Palette, dye, mix, pixel } from '../engine';
import { groundInks, landPalette, landSun, worldWhite } from '../seeing/looking';
import { BURN, CLOSE, bandedDisc, cloudDisc, sunClose } from './closeup';
import { equatorOf, turnBody } from './turns';
import { fill, veilOf } from './veil';
import { type Cover, sunBurn, sunEdge } from './suns';
import { type Climate, type Eye, LAT, LON, WEATHER, conditionsOf, eyeAt, ownSeas, ready, ruleGrid } from './climate';
import { AIR, AIR_FROM, AIR_RUNGS, airSky, dayOf, descentOf } from './air';
import { BIGGEST_DISC, bendRim, bendSky } from './lensing';
import { HEART_LEAST, HEART_REACH, drawHeart } from './heart';
import { CARE, grand } from './grand';
import { darkOf } from './hole-far';
import { SKY, skyHear, skyLights } from './sky';
import { GROUND, GROUND_FROM, groundView, nightTexture } from './ground';
import { GAS_DECK, NO_DECK, anomalyGround, cloudTops, deckOf, deckRays, ringNear } from './giants';
import { drawGasWorld, goesIn } from './gas/live';
import { INSIDE, stampDisc, type Felt, drawInside, groundSeen } from './inside';
import { LAND } from '../fly-the-land';
import { TERRAIN, eyeSky, isEyeBody, terrainDraw, terrainWorld } from './terrain';
import { GAS_HEART } from './portrait';
import { over, rippleDraw, rippleOf, rungOf } from './zoomfx';
import { type Camera, NEAR_PLANE, type StarSystem, type Vec, placeOnOrbit, project } from './universe';
import { bloomHalo } from './bloom';
import { DWARF } from './powers';
import { cradleOf, drawEnds, drawFaced, drawShining, drawSwollen, sparksTo, strongOf } from './draw-ends';
import { grownAt, pulledBy } from './sun-face';
import { wildAt } from './mix';
import { SUN_FACE } from './sun-face-switch';
import { SUNS_LIVE, heatNow, heatSeen, sunHere } from './sun-now';
import { BY_SUN } from './terrain/by-sun-switch';
import { ECLIPSE } from './terrain/eclipse-switch';
import { eclipseOf } from './eclipses';
import { AGE_COOL } from './new-stars';
import { type AddBodies, listDots } from './draw-added';
import {
  LOOSE_FROM, LOOSE_OVER, backAt, backCol, bandGlow, companionsOf, dotAt, dotCol, dotDepth, dotOrder, dotSky, drawnBy, drawnLast, giveBack, glintAt,
  glintCol, glintDepth, glintInk, glintOrder, glintOver, heartInk, hider, keepCells, laterAt, laterCol, laterDepth, laterOrder, lensDepth,
  lensDisc, lensOrder, lensRing, lensX, lensY, othersSeen, othersThere, scratch, twoAt, where,
} from './draw-lists';
import { dot, dottedRing, holeDisc, litDisc, sunDisc } from './draw-marks';
import { heldCells, heldNo, moonHold } from './draw-orbits';
import { LIMB_FROM, SKY_FROM } from './framing';
import { takeHeard } from './hear';
import { PLANET_SPIN, type StarState, airClock, dayTime, gasTime, holeTime, num, orbitTime } from './state';
import { terrainAway } from './step-ground';
import { skyAir } from './edits';
import { gone } from './loose';
import { nearly } from './near-ways';
import { learnInks } from './own-ink';
import { SEEING } from '../seeing/looking';
import { stormAir, stormRings } from './storms';
import { laidOn, overPage } from './on-page';
import { type NightLight, moonlight } from './terrain/nightlight';
import { NO_MOON, face, moonsOut, slowed, stretched } from './whereabouts';
import { GAS_WAY } from './gas/way';

/** Where the world whose ground is drawn is, from its first sun. */
const HERE: Vec = { x: 0, y: 0, z: 0 };
/** The rule's grid for a planet drawn close without a climate of its own (one at a time: filled when it is drawn). */
const ruled: { grid: Climate | undefined } = { grid: undefined };
/**
 * The weather to draw on planet `planet` of system `system`: its climate grid when the visited system has one caught up with the
 * clock; else the conditions rule alone at this clock; null for a planet with no air.
 */
function weatherOf(state: StarState, system: number, planet: number): Climate | null {
  const grid = state.weather.system === system ? state.weather.grids.get(system * 16 + planet) : undefined;
  if (ready(grid, dayTime(state, system), planet)) return grid;
  const conditions = conditionsOf(state.systems, system, planet);
  if (conditions === null) return null;
  // (CLIMATE FIRST: with what is known of it already.)
  ruled.grid = ruleGrid(state.features.omega ? ownSeas(conditions, { left: 0 }) ?? conditions : conditions, dayTime(state, system), ruled.grid);
  return ruled.grid;
}
/** CLIMATE FIRST: where the world's one great storm stands in this weather (none: undefined, as on most). */
function eyeOf(state: StarState, system: number, planet: number, climate: Climate): Eye | undefined {
  if (!state.features.omega || climate === ruled.grid) return undefined;
  const conditions = conditionsOf(state.systems, system, planet);
  const own = conditions === null ? null : ownSeas(conditions, { left: 0 });
  return own === null ? undefined : eyeAt(own, climate.tick);
}
/**
 * EYE WORLDS (`terrain/eye.ts`): the same weather gathered over its living ring, for all that is drawn or heard of it outside
 * `terrainDraw` (which does so itself): so the clouds of its plain disc (`disc`: as thick as that draws them) are its ground's.
 */
function skyWeather(state: StarState, system: number, planet: number, disc = false): Climate | null {
  const climate = weatherOf(state, system, planet);
  if (climate === null || !isEyeBody(turnBody(state.systems, system, planet))) return climate;
  const { cloud, storm } = eyeSky({ cloud: climate.cloud, storm: climate.storm, rows: LAT, cols: LON, sunAt: climate.sunAt }, disc);
  return { ...climate, cloud, storm };
}
/** The planet followed hides the cells well inside its edge, once it is this many cells across its radius. */
const COVER_FROM = 24;
const COVER_IN = 0.97;
const cover: Cover = { from: new Int32Array(0), to: new Int32Array(0) };
/**
 * The cells of each row the planet followed is sure to cover, into `cover`: its disc, or through the terrain camera (`ground`)
 * the ball as that camera sees it, each a little smaller than it is drawn.
 */
function coverOf(camera: Camera, w: number, h: number, ground: boolean, sx: number, sy: number, rad: number): void {
  if (cover.from.length < h) [cover.from, cover.to] = [new Int32Array(h), new Int32Array(h)];
  const r = ground ? hider.r * COVER_IN : rad * COVER_IN - 1;
  const [cx, cy, cz] = [hider.x - camera.x, hider.y - camera.y, hider.z - camera.z];
  const right = cx * camera.rx + cy * camera.ry + cz * camera.rz;
  const up = cx * camera.ux + cy * camera.uy + cz * camera.uz;
  const ahead = cx * camera.fx + cy * camera.fy + cz * camera.fz;
  // A line of sight meets the ball where (its way . the middle)^2 >= its length^2 x q: along a row, between two ends.
  const q = cx * cx + cy * cy + cz * cz - r * r;
  const a = right * right - q;
  for (let y = 0; y < h; y += 1) {
    let [left, last] = [0, -1];
    if (ground) {
      const tall = (h / 2 - y - 0.5) / camera.focal;
      const c = ahead + tall * up;
      const b = c * right;
      const d = b * b - a * (c * c - (1 + tall * tall) * q);
      if (a < 0 && d > 0) {
        const [x0, x1] = [(-b + Math.sqrt(d)) / a, (-b - Math.sqrt(d)) / a];
        if (c + ((x0 + x1) / 2) * right > 0) [left, last] = [x0 * camera.focal + w / 2, x1 * camera.focal + w / 2];
      }
    } else {
      const off = y + 0.5 - sy;
      const half = Math.sqrt(Math.max(0, r * r - off * off));
      if (half > 0) [left, last] = [sx - half, sx + half];
    }
    cover.from[y] = Math.max(0, Math.ceil(left - 0.5));
    cover.to[y] = Math.min(w - 1, Math.floor(last - 0.5));
  }
}

/** The sun of a system as it was put down to be drawn this frame, on the screen; undefined: not drawn. */
function sunDiscOf(system: number, drawn: number): { x: number; y: number; r: number } | undefined {
  const s = scratch;
  for (let n = 0; n < drawn; n += 1) if (s.kind[n] === 0 && s.which[n] === system && s.system[n] === system) return { x: s.sx[n], y: s.sy[n], r: s.rad[n] };
  return undefined;
}

/** GRAND part 6: another planet of the system, seen from the ground of one: a bright cell with arms of light (the air's sky goes over it by day). */
function neighbourStar(pixels: Uint32Array, w: number, h: number, x: number, y: number, r: number, ink: number, white: number): void {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  const put = (px: number, py: number, colour: number): void => {
    if (px >= 0 && px < w && py >= 0 && py < h) pixels[py * w + px] = colour;
  };
  const long = 1 + Math.min(3, Math.round(r * 2));
  for (let n = 1; n <= long; n += 1) {
    const faint = overPage(pixel(0, 0, 0), ink, 0.85 * (1 - (n - 1) / long));
    const out = Math.round(r) + n - 1;
    put(cx + out, cy, faint);
    put(cx - out, cy, faint);
    put(cx, cy + out, faint);
    put(cx, cy - out, faint);
  }
  put(cx, cy, white);
}

/** GRAND part 6: what lights the night ground of a system's worlds: its galaxy's heart's own gold, for one in its court. */
const COURT = 420;
function nightLightOf(state: StarState, system: StarSystem, palette: Palette, face: Pick<Camera, 'rx' | 'ry' | 'rz' | 'ux' | 'uy' | 'uz' | 'fx' | 'fy' | 'fz'>): { nightLight?: number; nightFrom?: { x: number; y: number; z: number } } {
  for (const hole of state.holes) {
    const [x, y, z] = [hole.x - system.x, hole.y - system.y, hole.z - system.z];
    if (hole.giant !== true || Math.hypot(x, y, z) >= COURT * Math.max(1, state.span / 8)) continue;
    // (The way to it as a planet's sun is given: in the frame facing the planet.)
    return {
      nightLight: mix(pixel(0, 0, 0), dye(palette, 'tangerine'), 0.75),
      nightFrom: { x: x * face.rx + y * face.ry + z * face.rz, y: -(x * face.ux + y * face.uy + z * face.uz), z: x * face.fx + y * face.fy + z * face.fz },
    };
  }
  return {};
}

/**
 * SECOND SUNS 4: what lights the night of planet `p` of system `k`: each of its moons as it hangs there (where `drawMoons` puts it, as wide, by how much of its lit side is seen), the other worlds
 * of its system big enough in that sky, and its galaxy's heart. The ways are in `face`, as its sun's is; which of them are up the ground asks for itself.
 */
export function nightLightsOf(state: StarState, k: number, p: number, size: number, tones: (tone: number, k: number, a: number) => number, heart: { nightLight?: number; nightFrom?: { x: number; y: number; z: number } }, face: Pick<Camera, 'rx' | 'ry' | 'rz' | 'ux' | 'uy' | 'uz' | 'fx' | 'fy' | 'fz'>): NightLight[] {
  const system = state.systems[k];
  const planet = system.planets[p];
  const time = orbitTime(state, k);
  const lights: NightLight[] = [];
  const own = { ...placeOnOrbit(planet, time, NIGHT_AT) };
  // (Where the drawing has it and them: worlds and moons stand farther out there than their plain rails, `stretched`.)
  const home = { ...stretched(state, system, planet, 0, 0, 0, own, NO_MOON, NIGHT_AT) };
  /** A body at `at` from its sun, drawn at `drawn`, `r` wide by half: as bright as it is wide in that sky, and as its first sun's light on it is turned this way. */
  const put = (at: Vec, drawn: Vec, r: number, ink: number): void => {
    const [x, y, z] = [drawn.x - home.x, drawn.y - home.y, drawn.z - home.z];
    const far = Math.hypot(x, y, z) || 1;
    const [tx, ty, tz] = [at.x - own.x, at.y - own.y, at.z - own.z];
    const full = (1 + (at.x * tx + at.y * ty + at.z * tz) / ((Math.hypot(at.x, at.y, at.z) || 1) * (Math.hypot(tx, ty, tz) || 1))) / 2;
    const strength = moonlight(r / far, full);
    if (strength > 0.03) lights.push({ x: (x * face.rx + y * face.ry + z * face.rz) / far, y: -(x * face.ux + y * face.uy + z * face.uz) / far, z: (x * face.fx + y * face.fy + z * face.fz) / far, ink, strength });
  };
  const cool = pixel(168, 192, 240);
  const out = state.features.omega ? moonsOut(planet, size) : 0;
  for (const moon of planet.moons) {
    if (moon.lost === true) continue;
    const hung = { ...placeOnOrbit(moon, out > 0 ? time * slowed(moon, out) : time, NIGHT_AT) };
    if (out > 0) for (const way of ['x', 'y', 'z'] as const) hung[way] *= 1 + out / moon.a;
    put({ x: own.x + hung.x, y: own.y + hung.y, z: own.z + hung.z }, stretched(state, system, planet, 0, 0, 0, own, hung, NIGHT_AT), moon.radius * size, mix(cool, tones(moon.tone * 0.3 + 0.55, k, planet.a), 0.25));
  }
  system.planets.forEach((other, n) => {
    if (n === p || other.lost === true || other.gone === true) return;
    const at = { ...placeOnOrbit(other, time, NIGHT_AT) };
    put(at, stretched(state, system, other, 0, 0, 0, at, NO_MOON, NIGHT_AT), other.radius * size, mix(cool, tones(other.tone, k, other.a), 0.5));
  });
  if (heart.nightLight !== undefined && heart.nightFrom !== undefined) {
    const l = Math.hypot(heart.nightFrom.x, heart.nightFrom.y, heart.nightFrom.z) || 1;
    lights.push({ x: heart.nightFrom.x / l, y: heart.nightFrom.y / l, z: heart.nightFrom.z / l, ink: mix(heart.nightLight, pixel(255, 214, 150), 0.6), strength: 0.8 });
  }
  return lights;
}
const NIGHT_AT: Vec = { x: 0, y: 0, z: 0 };

/** A planet's ring, dotted, in the plane of its orbit: the half behind it (`behind`) before the planet, the half in front after. */
function drawRing(pixels: Uint32Array, state: StarState, n: number, p: number, size: number, behind: boolean, close: boolean): void {
  const { w, h, camera } = state;
  const s = scratch;
  const planet = state.systems[s.system[n]].planets[p];
  // TURNS (T3): round its middle, square to its axis (turns.ts).
  const round = equatorOf(state.systems, s.system[n], p) ?? planet;
  // Close up (closeup.ts) a ring is three, a gap between them, the middle one the brightest.
  for (let band = close ? 0 : 1; band < (close ? 3 : 2); band += 1) {
    const reach = planet.radius * size * (close ? 1.55 + band * 0.32 : 2.1);
    const dots = Math.max(12, Math.min(close ? 220 : 90, Math.round(s.rad[n] * (close ? 6 + band * 3 : 9))));
    const colour = overPage(pixel(0, 0, 0), s.colour[n], close ? (band === 1 ? 0.75 : 0.45) : 0.55);
    for (let d = 0; d < dots; d += 1) {
      const turn = (d / dots) * Math.PI * 2;
      const c = Math.cos(turn) * reach;
      const sn = Math.sin(turn) * reach;
      project(camera, s.wx[n] + round.px * c + round.qx * sn, s.wy[n] + round.py * c + round.qy * sn, s.wz[n] + round.pz * c + round.qz * sn, w, h, where);
      if (where.depth < NEAR_PLANE || (where.depth > s.depth[n]) !== behind) continue;
      const x = Math.floor(where.sx);
      const y = Math.floor(where.sy);
      if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = colour;
    }
  }
}

/**
 * What is heard of the air round body `n`, the planet followed, into `state.hear`, nothing drawn: down under the terrain camera; and, where no air sky is
 * drawn that would be heard (WEIGHT, `../seeing/weigh.ts`: a layer changes how you look, never what you hear), from over a horizon too.
 */
export function hearAir(f: AddBodies, n: number): void {
  const { state, values, pixels, w, h, white, terrainNow, followedAway } = f;
  const s = scratch;
  if (!(state.features.skySound && AIR.on && SKY.on && s.air[n] > 0)) return;
  const down = terrainNow !== null;
  const d = descentOf(down ? terrainAway(state) ?? followedAway : followedAway);
  if (!down && d <= 0) return;
  const planet = (s.which[n] - 1) % 16;
  const climate = WEATHER.on && s.system[n] >= 0 ? skyWeather(state, s.system[n], planet) : null;
  const ground = climate === null ? null : { lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], tilt: s.bands[n] > 0 ? s.tilt[n] : 0, grid: airWeather(state, climate, feltOf(state) !== null) };
  skyHear(pixels, w, h, s.sx[n], s.sy[n], s.rad[n], d, s.air[n], dayOf(s.lz[n]), airClock(state), Math.max(0, s.system[n]) * 16 + planet + 1, values.manmade === true, ground, white, state.heard, down);
  hearInside(state);
  takeHeard(state);
}

const PARTNER = { x: 0, y: 0, z: 0 };
/** Where sun `k`'s near partner is from it on the picture (radians; NaN: it has none). */
function towardPartner(state: StarState, k: number, camera: Camera): number {
  const close = companionsOf(state.systems[k])?.find((c) => c.role === 'close');
  if (close === undefined) return Number.NaN;
  placeOnOrbit(close.orbit, orbitTime(state, k), PARTNER);
  const { x, y, z } = PARTNER;
  return Math.atan2(-(x * camera.ux + y * camera.uy + z * camera.uz), x * camera.rx + y * camera.ry + z * camera.rz);
}
/**
 * SUNS UP CLOSE: which way on the picture body `n`, a sun, is drawn out toward its near partner, and how far: by where the two stand AS THEY ARE DRAWN, which is their true distance (in the sums suns are far larger than they
 * are, and would touch); the less the more that way lies along our line of sight. Nothing where that partner is not in the picture's list.
 */
const PULL = { toward: 0, drawn: 0 };
function pullOn(state: StarState, n: number, drawn: number, camera: Camera): { readonly toward: number; readonly drawn: number } {
  const s = scratch;
  PULL.drawn = 0;
  const mate = s.which[n] < 0, k = mate ? (-s.which[n] - 1) >> 2 : s.which[n], list = k < 0 ? null : companionsOf(state.systems[k]);
  const at = list === null ? -1 : list.findIndex((c) => c.role === 'close' && c.shows === undefined);
  if (list === null || at < 0 || (mate && ((-s.which[n] - 1) & 3) !== at)) return PULL;
  const want = mate ? k : -(k * 4 + at) - 1;
  for (let m = 0; m < drawn; m += 1) {
    if (s.kind[m] !== 0 || s.which[m] !== want) continue;
    const [x, y, z] = [s.wx[m] - s.wx[n], s.wy[m] - s.wy[n], s.wz[m] - s.wz[n]], apart = Math.hypot(x, y, z);
    if (!(apart > 0)) break;
    const [right, up] = [x * camera.rx + y * camera.ry + z * camera.rz, x * camera.ux + y * camera.uy + z * camera.uz];
    const [own, other] = mate ? [list[at].mass, state.systems[k].mass] : [state.systems[k].mass, list[at].mass];
    PULL.toward = Math.atan2(-up, right);
    PULL.drawn = (Math.hypot(right, up) / apart) * pulledBy(own, (s.rad[n] * s.depth[n]) / camera.focal, other, apart);
    break;
  }
  return PULL;
}
/** What it is like inside a storm in the picture being drawn (`inside.ts`): null where none was looked through. */
const feltNow: { is: Felt | null; of: StarState | null; at: number } = { is: null, of: null, at: NaN };
/** ...and only of this sky's picture now: seen as WEIGHT (`../seeing/weigh.ts`) nothing is drawn, and what was last felt is no longer so. */
const feltOf = (state: StarState): Felt | null => (INSIDE.on && feltNow.of === state && feltNow.at === state.clock ? feltNow.is : null);
/** INSIDE A STORM: thunder is the lightning seen, and no other: each flash once, as strong and as near as it is. */
function hearInside(state: StarState): void {
  const felt = feltOf(state);
  if (!state.features.omega || felt === null) return;
  const { heard } = state;
  heard.storm = Math.max(felt.storm, heard.storm);
  heard.slot = state.storms.inside.count;
  heard.lit = felt.lit > 0 && state.storms.inside.count > 0 ? 1 : 0;
  heard.loud = felt.storm;
  heard.far = felt.far;
}
/** The planet's weather as its air's lights read it: the storm ridden all round (`stormAir`); where INSIDE's storms have their own lightning (`own`), with none. */
const CALM = new Float32Array(LAT * LON);
const airWeather = (state: StarState, climate: Climate, own: boolean): Climate => (!state.features.omega ? climate : own ? { ...climate, storm: CALM } : stormAir(state.storms, climate));

/** The list of bodies, drawn the farthest first. */
export function drawBodies(f: AddBodies) {
  const {
    state, values, pixels, palette, w, h, realCamera, gcam, gearG, black, cool, skyFor, layer, sunColour, planetColour, heatOver, ownColour, white, size, glow, focal, portrait,
    wave, gas, still, heartShare, grandHole, drawWhole, holesShown, drawn, visiting, followedPlanet, terrainNow, ahead, followedAway, sb,
    blooming, rf, solids,
  } = f;
  // (FOUR WAYS OF SEEING: what is white on a world, its clouds and ice.)
  const pale = worldWhite(palette, white);
  let { camera, groundNear, groundMs } = f;
  const s = scratch;
  camera = realCamera;
  state.camera = realCamera;
  // Farthest first, so nearer bodies cover farther ones.
  const order = s.order;
  drawnBy.is = state;
  drawnLast.is = drawn;
  order.length = drawn;
  for (let n = 0; n < drawn; n += 1) order[n] = n;
  order.sort((a, b) => s.depth[b] - s.depth[a]);
  // The holes, farthest first, each bent just before the first body that is not behind it (its own disc among them).
  lensOrder.length = lensX.length;
  for (let k = 0; k < lensX.length; k += 1) lensOrder[k] = k;
  lensOrder.sort((a, b) => lensDepth[b] - lensDepth[a]);
  laterOrder.length = laterAt.length;
  for (let k = 0; k < laterAt.length; k += 1) laterOrder[k] = k;
  laterOrder.sort((a, b) => laterDepth[b] - laterDepth[a]);
  let laterNext = 0;
  // The orbit dots held back, as far as this depth (on the empty sky only, as all orbit dots are).
  const dotsTo = (depth: number) => {
    for (; laterNext < laterOrder.length && laterDepth[laterOrder[laterNext]] >= depth; laterNext += 1) {
      const d = laterOrder[laterNext];
      if (pixels[laterAt[d]] === 0 || heartInk.has(pixels[laterAt[d]])) pixels[laterAt[d]] = laterCol[d];
    }
  };
  glintOrder.length = glintAt.length;
  for (let k = 0; k < glintAt.length; k += 1) glintOrder[k] = k;
  glintOrder.sort((a, b) => glintDepth[b] - glintDepth[a]);
  let glintNext = 0;
  const glintsTo = (depth: number) => {
    for (; glintNext < glintOrder.length && glintDepth[glintOrder[glintNext]] >= depth; glintNext += 1) {
      const g = glintOrder[glintNext];
      const i = glintAt[g];
      if (moonHold.is && glintOver[g] >= 0 && heldCells.is[i] === heldNo.is) continue; // (RT2: a near orbit dot goes round a small world's moon, as round a drawn one)
      pixels[i] = glintOver[g] < 0 || pixels[i] === 0 ? glintCol[g] : mix(pixels[i], glintInk[g] || white, glintOver[g]);
    }
  };
  // The handed dots (C6), as far as this depth: each covers a body behind it, as a satellite does; over the open sky and its clouds it is a light, and darkens nothing (`on-page.ts`).
  if (SUNS_LIVE.on) drawEnds(state, pixels, w, h, camera, f.farGround, white, still, f.hearth, palette);
  let handed = state.dots ? listDots(state, state.dots, w, h, planetColour, black, rf, gearG) : 0;
  for (let d = 0; d < handed; d += 1) dotSky[d] = pixels[dotAt[d]];
  const handedTo = (depth: number) => {
    for (; handed > 0; handed -= 1) {
      const d = dotOrder[handed - 1];
      if (dotDepth[d] < depth) break;
      pixels[dotAt[d]] = pixels[dotAt[d]] === dotSky[d] ? laidOn(dotSky[d], dotCol[d]) : dotCol[d];
    }
  };
  const bendAt = (k: number) => {
    if (lensDisc[k] === Infinity) return;
    if (lensDisc[k] <= 0) bendSky(pixels, w, h, lensX[k], lensY[k], lensRing[k]);
    // (HEARTH: from outside, the heart's light stands round its hole, not behind it: bent, it was hollow.)
    else if (holesShown > 0 && f.hearth < 0.5) bendRim(pixels, w, h, lensX[k], lensY[k], lensDisc[k], bandGlow);
  };
  // (NEAR WAYS: the worlds' own colours learnt, out of sight, while none is near enough to show its land.)
  if (nearly('colour') && state.features.omega && state.features.terrain && SEEING.layer === 'natural' && visiting >= 0 && state.visit?.heart === undefined && f.rulerSun === visiting && terrainNow === null && !gone(sb, visiting) && !(followedAway < 40)) {
    const system = state.systems[visiting], itsHeat = heatSeen(state, visiting, system.heat);
    const itsInk = landSun(palette, state.sb.how[visiting] === DWARF ? white : sunColour(itsHeat, (system.heat * 7.3) % 1, visiting));
    learnInks(state, visiting, followedPlanet, state.visit !== null && Math.abs(state.visit.zoom / state.visit.shown - 1) < 0.01, still, (p) => {
      const planet = system.planets[p], climate = WEATHER.on ? weatherOf(state, visiting, p) : null;
      return {
        colour: ownColour(visiting, p), sun: itsInk, sunHeat: heatOver(visiting), airHeight: skyAir(planet), palette: landPalette(palette), inks: groundInks(palette), clock: state.clock,
        airClock: airClock(state), manmade: false, weather: climate === null ? null : { cloud: climate.cloud, storm: climate.storm, rows: LAT, cols: LON, sunAt: climate.sunAt },
      };
    }, (p) => {
      for (let n = 0; n < drawn; n += 1) if (s.kind[n] === 1 && s.system[n] === visiting && (s.which[n] - 1) % 16 === p) return { lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], spin: s.spun[n], tilt: s.tilt[n], frame: s.frame.slice(n * 9, n * 9 + 9) };
      return null;
    });
  }
  let lensNext = 0;
  // OMEGA's burning sun is not drawn where the planet followed will cover it (but whole if a hole between bends it).
  let front = -1;
  if (BURN.cover && state.features.omega && followedPlanet >= 0) for (let n = 0; n < drawn; n += 1) if (s.kind[n] === 1 && s.which[n] === visiting * 16 + followedPlanet + 1 && s.rad[n] >= COVER_FROM) front = n;
  if (front >= 0) coverOf(camera, w, h, terrainNow !== null, s.sx[front], s.sy[front], s.rad[front]);
  for (const n of order) {
    glintsTo(s.depth[n]);
    handedTo(s.depth[n]);
    const mine = s.system[n] >= 0 && s.system[n] === visiting && (s.kind[n] === 0 ? followedPlanet < 0 : s.which[n] === visiting * 16 + followedPlanet + 1);
    // TERRAIN H2: the planet followed seen through the terrain camera: drawn whole by the terrain, through that camera, with
    // no ring, no ripple and no air sky of the disc's (the terrain draws its own air).
    const terraHere = mine && terrainNow !== null && s.kind[n] === 1;
    // Seen from the ground (the terrain camera), every hole bends the sky before the ground and its air are drawn over it,
    // never after: a bend laid over the ground was 4-terrain's pale stepped rectangle.
    while (lensNext < lensOrder.length && (terraHere || lensDepth[lensOrder[lensNext]] >= s.depth[n])) {
      const k = lensOrder[lensNext++];
      dotsTo(lensDepth[k]);
      bendAt(k);
    }
    if (SUNS_LIVE.on) sparksTo(s.depth[n], pixels, w, h, camera, f.farGround, still);
    // RIPPLE (R1201-40 push 4): suns and planets of a system are drawn at their rung (`rungOf`, with slack, from where the
    // zoom is going for the body followed), and a change of rung spreads across the disc (`rippleDraw`).
    const ah = mine ? ahead : 1;
    if (s.kind[n] === 0) {
      const r = s.rad[n];
      const entry = s.system[n] < 0 || r < 2 ? null : rungOf(state.rungs, s.which[n] * 2, state.clock, still, (was) => (over(was < 0 ? null : was >= 1, r * ah, CLOSE.sun) ? 1 : 0));
      const level = entry === null ? (r > CLOSE.sun ? 1 : 0) : entry.rung;
      const drawSun = (close: boolean) => {
        const lived = s.which[n] >= 0 ? sunHere(state, s.which[n]) : null;
        // (It is a while between the two: the sun it was shows through, less and less.)
        const swells = lived === null || lived.state === 'shining' || lived.size <= 1.08 || r < 2.5 ? 0 : lived.state === 'ember' ? Number(lived.size > 1.5) : Math.min(1, (lived.size - 1.08) / 1.6);
        const swollen = () => {
          if (lived === null) return;
          // SUNS LIVE AND DIE: swollen, it is another kind of thing: soft, huge, boiling, dim at its rim (`giant.ts`).
          const k = s.which[n];
          const seen = (heat: number): number => sunColour(heat / cool, SUN_FACE.on ? (state.systems[k].heat * 7.3) % 1 : 0, k);
          const colour = SUN_FACE.on ? strongOf(seen, grownAt(r, CLOSE.sun), wildAt(state, state.systems[k])) : seen;
          drawSwollen(state, pixels, w, h, k, lived, s.sx[n], s.sy[n], r, heatNow(lived, state.systems[k].heat, AGE_COOL), colour, f.farGround, still, towardPartner(state, k, camera), camera, swells);
          // (Its light begins well inside its rim, so that it shows wherever that thin gas has come apart.)
          if (glow > 0) bloomHalo(k, s.sx[n], s.sy[n], r * (lived.great ? 0.55 : 0.7), r * (lived.great ? 2.2 : 2.6), (lived.great ? 0.62 : 0.54) * Math.min(1, glow * 1.8) * lived.beat, SUN_FACE.on ? 5 : 0, 2.1, colour(heatNow(lived, state.systems[k].heat, AGE_COOL)), 0, 0, 0, 1, 0);
        };
        if (swells >= 1) {
          swollen();
          return;
        }
        const burning: { heat: number; radius: number; mass: number } = s.which[n] < 0 ? (companionsOf(state.systems[(-s.which[n] - 1) >> 2]) ?? [])[(-s.which[n] - 1) & 3] : state.systems[s.which[n]];
        // SUNS LIVE AND DIE: in its long quiet life it is a hot, fine-grained ball (`quiet.ts`), and so is a partner beside it, by its own weight; newly lit, what it was born in is still round it.
        const mate = s.which[n] < 0 ? (-s.which[n] - 1) >> 2 : -1;
        const shining = mate < 0 ? lived : sunHere(state, mate);
        const cradled = mate < 0 && lived !== null && lived.clears > 0.01;
        if (cradled && lived !== null) cradleOf(state, pixels, w, h, s.which[n], lived, s.sx[n], s.sy[n], r, camera, f.farGround, 'back', s.which[n] === visiting);
        if (shining !== null && state.features.omega && r >= 2.5) {
          const share = mate < 0 ? 0 : burning.mass / state.systems[mate].mass;
          const heat = heatSeen(state, mate < 0 ? s.which[n] : mate, burning.heat, share) * cool;
          const pull = SUN_FACE.on ? pullOn(state, n, drawn, camera) : PULL;
          if (SUN_FACE.on) drawFaced(state, pixels, w, h, s.which[n], mate < 0 ? s.which[n] : mate, shining, shining.weight * (mate < 0 ? 1 : share), s.sx[n], s.sy[n], r, CLOSE.sun, heat, (at) => sunColour(at / cool, (burning.heat * 7.3) % 1, mate < 0 ? s.which[n] : mate), f.farGround, still, camera, glow, pull.toward, pull.drawn);
          else drawShining(state, pixels, w, h, s.which[n], shining, shining.weight * (mate < 0 ? 1 : share), s.sx[n], s.sy[n], r, CLOSE.sun, heat, (at) => sunColour(at / cool, 0, mate < 0 ? s.which[n] : mate), f.farGround, still);
          if (glow > 0 && !SUN_FACE.on) bloomHalo(s.which[n], s.sx[n], s.sy[n], r, r * 2.5, 0.56 * Math.min(1, glow * 1.8) * shining.light, 0, 1.7, sunColour(heat / cool, 0, mate < 0 ? s.which[n] : mate), 0, 0, 0, 1, 0);
        } else if (close && BURN.on && state.features.omega) sunBurn(pixels, w, h, s.sx[n], s.sy[n], r, glow, s.colour[n], s.night[n], state.clock, s.which[n], burning.heat * cool, burning.radius, s.which[n] >= 0 && sb.how[s.which[n]] === DWARF, front >= 0 && s.depth[front] < s.depth[n] && lensDepth.every((d) => d >= s.depth[n]) ? cover : undefined);
        else if (close) sunClose(pixels, w, h, s.sx[n], s.sy[n], r, glow, s.colour[n], s.night[n], state.clock * 0.05, s.which[n]);
        else if (r < 0.9) {
          // (Smaller than a cell it hides nothing: it adds its light to what shines behind it.)
          const [x, y] = [Math.round(s.sx[n] - 0.5), Math.round(s.sy[n] - 0.5)];
          dot(pixels, w, h, x, y, 1, x >= 0 && x < w && y >= 0 && y < h ? laidOn(pixels[y * w + x], s.colour[n]) : s.colour[n]);
        }
        else sunDisc(pixels, w, h, s.sx[n], s.sy[n], r, glow, s.colour[n], s.night[n]);
        if (cradled && lived !== null) cradleOf(state, pixels, w, h, s.which[n], lived, s.sx[n], s.sy[n], r, camera, f.farGround, 'front', s.which[n] === visiting);
        if (swells > 0) swollen();
      };
      const part = entry === null ? 1 : rippleOf(entry, state.clock);
      if (part < 1 && entry !== null) rippleDraw(pixels, w, h, s.sx[n], s.sy[n], r * 2.5 + 3, part, entry.from === level ? null : () => drawSun(entry.from >= 1), () => drawSun(level >= 1));
      else drawSun(level >= 1);
      // DISCOVERY: a sun you have been to wears a faint dotted ring, so you can see where you have been.
      if (s.system[n] >= 0 && state.atlas[s.system[n]] === 1 && r < 24 && !((sunHere(state, s.system[n])?.size ?? 1) > 1.5)) dottedRing(pixels, w, h, s.sx[n], s.sy[n], Math.max(4, r * 2.4 + 2), overPage(black, white, 0.32));
      continue;
    }
    if (s.kind[n] === 4) {
      if (grand.drawn) {
        // (Seen from outside its galaxy it gives way to the knot the rest of the galaxy's heart is.)
        if (grandHole !== null) drawWhole(grandHole, darkOf(grandHole) * heartShare, s.colour[n], 1 - wave);
        if (wave <= 0) continue;
        // (That comes as the hole goes, a few cells more at a time.)
        keepCells(pixels, w, h, s.sx[n], s.sy[n], Math.max(s.rad[n] * HEART_REACH, HEART_LEAST, state.heartKnot) + 12);
      }
      drawHeart(pixels, w, h, { cx: s.sx[n], cy: s.sy[n], r: s.rad[n], camera: gcam, clock: holeTime(state), colour: gas ? mix(black, s.colour[n], 1 - GAS_HEART * wave) : s.colour[n], white: gas ? mix(black, white, 1 - GAS_HEART * wave) : white, black, light: state.heartLight, knot: state.heartKnot, risen: portrait === null ? 1 : wave, undark: state.holes.some((hole) => hole.giant === true && hole.truly !== undefined) }, laterAt.length > 0 ? heartInk : undefined);
      if (grand.drawn) giveBack(pixels, w, 1 - wave);
      continue;
    }
    if (s.kind[n] === 3) {
      const hole = s.which[n] > 0 ? state.holes[s.which[n] - 1] : undefined;
      const whole = hole === undefined ? 0 : Math.min(1, (s.rad[n] - LOOSE_FROM) / LOOSE_OVER);
      if (hole !== undefined && whole > 0) {
        if (whole < 1) holeDisc(pixels, w, h, s.sx[n], s.sy[n], s.rad[n], holeTime(state) * 1.4, s.colour[n]);
        drawWhole(hole, hole.r * size, s.colour[n], whole * (1 - wave));
        continue;
      }
      // With BLACK HOLES on, no bigger than its bent ring allows (a close pass shows the ring round it, not a black screen).
      if (holesShown > 0) s.rad[n] = Math.min(s.rad[n], BIGGEST_DISC);
      holeDisc(pixels, w, h, s.sx[n], s.sy[n], s.rad[n], holeTime(state) * 1.4, s.colour[n]);
      continue;
    }
    const ring = s.ring[n];
    const r = s.rad[n];
    const away = mine ? followedAway / ah : Infinity;
    // (ORBIT TO GROUND: how far off it IS, for its land: by where the wheel had sent the eye each roll moved the land on the ball by 4 cells in one picture. The rungs go by where it goes.)
    const stands = mine ? followedAway : Infinity;
    // A planet's rungs: banded close up (CLOSE.planet), and for the planet followed, drawn true size (LIMB_FROM radii) and
    // tipped to its skyline (SKY_FROM): those two look as they did, so only the ripple's seam shows them coming in.
    const entry =
      s.kind[n] !== 1 || s.system[n] < 0 || r < 2
        ? null
        : rungOf(state.rungs, s.which[n] * 2 + 1, state.clock, still, (was) => {
            const fresh = was < 0;
            let rung = over(fresh ? null : was >= 1, r * ah, CLOSE.planet) ? 1 : 0;
            if (over(fresh ? null : was >= 2, LIMB_FROM / away, 1)) rung = 2;
            if (over(fresh ? null : was >= 3, SKY_FROM / away, 1)) rung = 3;
            return rung;
          });
    // (OMEGA: a moon big on the screen has its patches, as a planet has: it was one flat colour.)
    const level = entry === null ? ((s.kind[n] === 1 || (s.kind[n] === 2 && state.features.omega && s.system[n] >= 0)) && r > CLOSE.planet ? 1 : 0) : entry.rung;
    // LOW ACROSS THE GROUND (DESCENT push 7a, `./ground.ts`): at the bottom of the descent onto a rocky or metal world, its
    // ground seen across, a rung of its own (picked by where the zoom is going), so it ripples in from the planet's middle out.
    // (GAS GIANTS, DESCENT 7b, `./giants.ts`: in OMEGA a gas giant's cloud tops or an odd world's pattern comes in the same way.)
    const deck = state.features.omega && mine && s.kind[n] === 1 && !terraHere ? deckOf(state.systems, s.system[n], (s.which[n] - 1) % 16) : NO_DECK;
    const groundRung =
      GROUND.on && AIR.on && mine && s.kind[n] === 1 && (s.bands[n] === 0 || deck !== NO_DECK) && followedAway < Infinity
        ? rungOf(state.rungs, -0.5 - s.which[n] /* the half-steps between the air sky's keys */, state.clock, still, (was) => (over(was < 0 ? null : was > 0, descentOf(1 + (followedAway - 1) / ah), GROUND_FROM) ? 1 : 0))
        : null;
    const groundPart = groundRung === null ? 0 : groundRung.rung === 1 ? rippleOf(groundRung, state.clock) : groundRung.from === 1 ? 1 - rippleOf(groundRung, state.clock) : 0;
    // TURNS (turns.ts): a planet on its rails has its own frame and turning; a moon or a loose body turns as before.
    const own = s.kind[n] === 1 && s.system[n] >= 0;
    const frame = own ? s.frame.subarray(n * 9, n * 9 + 9) : undefined;
    const spun = own ? s.spun[n] : dayTime(state, s.system[n]) * PLANET_SPIN;
    // (Both suns' heats as they are seen, for the light on its land: only where suns have the colour of their heat, not one from a set or a layer.)
    const heatsHere = (at: number, dealt: number): { heats?: readonly [number, number] } => {
      const k = s.system[at];
      if (layer !== null || !skyFor(k)) return {};
      const seen = (heat: number): number => heatSeen(state, k, heat, 0.7) * cool;
      // (A white dwarf is drawn white: the heat that dye is for.)
      return { heats: [state.sb.how[k] === DWARF ? 0.75 : heatSeen(state, k, dealt) * cool, seen(s.heat2[at]) * (1 - s.part3[at]) + seen(s.heat3[at]) * s.part3[at]] };
    };
    // TWO SUNS: its other sun's light too, in that sun's own colour, close up and from low over its clouds; and the day there is by whichever is higher.
    const second = twoAt(n, (heat) => sunColour(heatSeen(state, s.system[n], heat, 0.7), (heat * 7.3) % 1, s.system[n]));
    const day = second === undefined || deck === NO_DECK ? dayOf(s.lz[n]) : Math.max(dayOf(s.lz[n]) * second.lit1, dayOf(second.z) * second.lit2);
    const low = deck === NO_DECK || frame === undefined ? null : { two: second, colour: s.colour[n], night: s.night[n], white: pale, which: s.which[n], bands: s.bands[n], lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], frame, away: followedAway, focal, air: s.air[n], day, clock: airClock(state), pattern: deck };
    const drawDeck = (part: number) => low !== null && (deck === GAS_DECK ? cloudTops : anomalyGround)(pixels, w, h, s.sx[n], s.sy[n], r, part, low);
    // (INSIDE A STORM: a giant under thick cloud is drawn a row in eight: `veil.ts`. Not while one rung ripples over another.)
    const veil = INSIDE.on && deck === GAS_DECK && state.features.omega && (entry === null || rippleOf(entry, state.clock) >= 1) ? veilOf(state.storms, w, h, state.clock) : null;
    // (A WORLD FROM AFAR: with FLY THE LAND's key a world whose land it draws is its small ball from 2.5 cells on, followed or not.)
    const its = LAND.hand === null || s.kind[n] !== 1 || s.system[n] < 0 ? null : state.terrain.worlds.get(`${s.system[n]}:${(s.which[n] - 1) % 16}:-1`);
    const afar = !terraHere && !!its && LAND.hand?.small(its, { r, away: stands, lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], spin: spun, tilt: s.tilt[n], frame, palette: landPalette(palette) }) === true;
    // INTO A GAS WORLD (`gas/`, `GAS_WAY.on`): one drawer from ball to deep, in place of the disc, its night, its weather, its cloud tops and its air.
    let gassy = false;
    const drawPlanet = (close: boolean) => {
      if (close && own && !terraHere && s.bands[n] > 0 && frame !== undefined) {
        const planet = state.systems[s.system[n]];
        // (Its ring is a band, and its own; so small that one can't tell, the dots every ring is.)
        const dots = ring >= 0 && r < 22;
        if (dots && GAS_WAY.on) drawRing(pixels, state, n, ring, size, true, close);
        gassy = drawGasWorld(pixels, w, h, state, { n, mine, focal, frame, facing: followedAway < LIMB_FROM && mine ? face : realCamera, black: black === 0 ? pixel(0, 0, 0) : black, ground: f.farGround, pale, sun: sunColour(heatSeen(state, s.system[n], planet.heat), (planet.heat * 7.3) % 1, s.system[n]), clock: airClock(state), still, second, size }, () => { drawPlanetOld(close); goingSky(); });
        if (gassy) {
          if (dots) drawRing(pixels, state, n, ring, size, false, close);
          return;
        }
      }
      drawPlanetOld(close);
    };
    // (While the ball goes over into the new one, today's sky over its horizon goes with it: else it was gone in one picture.)
    const goingSky = (): void => {
      const d = AIR.on && mine && s.air[n] > 0 ? descentOf(followedAway) : 0;
      if (d > 0) airSky(pixels, w, h, s.sx[n], s.sy[n], r, d, rungOf(state.rungs, -1 - s.which[n], state.clock, still, (was) => Math.max(0, was)).rung, s.colour[n], s.air[n], day, black, pale);
    };
    const drawPlanetOld = (close: boolean) => {
      const ringDots = ring >= 0 && (low === null || groundPart === 0);
      if (ringDots && !terraHere) drawRing(pixels, state, n, ring, size, true, close);
      // TERRAIN (R1206-09, hook H1): with its gate on (or this state's `features.terrain`: CYCLICAL OMEGA's), the planet followed, rocky with no bands, is drawn by the terrain (its
      // disc, night side, ground and clouds, from tiles), in place of the four draws below. Gas giants and anomalies keep
      // today's (`terrainWorld` gives none for them), as does every planet with the gate off.
      const world = afar && its ? its : close && (state.features.terrain || TERRAIN.on) && mine && s.kind[n] === 1 && s.bands[n] === 0 && s.system[n] >= 0 ? terrainWorld(state.terrain, state.systems, s.system[n], (s.which[n] - 1) % 16) : null;
      if (world !== null) {
        const system = state.systems[s.system[n]];
        const climate = WEATHER.on ? weatherOf(state, s.system[n], (s.which[n] - 1) % 16) : null;
        const groundFrom = CARE.now();
        const nightsOf = (face: Parameters<typeof nightLightOf>[3]) => {
          const heart = nightLightOf(state, system, landPalette(palette), face);
          return { ...heart, nightLights: nightLightsOf(state, s.system[n], (s.which[n] - 1) % 16, size, planetColour, heart, face) };
        };
        const groundDrawn = terrainDraw(state.terrain, world, pixels, w, h, {
          crispStep: state.gov.ground,
          cx: terraHere ? w / 2 : s.sx[n],
          cy: terraHere ? h / 2 : s.sy[n],
          r: terraHere ? h / 2 : r,
          away: terraHere ? away : stands,
          ...(terraHere && terrainNow !== null ? { camera: terrainNow.basis, fovHalf: Math.atan(h / 2 / focal), sunDisc: sunDiscOf(visiting, drawn) } : {}),
          lx: s.lx[n],
          ly: s.ly[n],
          lz: s.lz[n],
          spin: spun,
          tilt: s.tilt[n],
          frame,
          colour: ownColour(s.system[n], (s.which[n] - 1) % 16),
          ...(terraHere && terrainNow !== null ? nightsOf(terrainNow.face) : {}),
          sun: landSun(palette, state.sb.how[s.system[n]] === DWARF ? white : sunColour(heatSeen(state, s.system[n], system.heat), (system.heat * 7.3) % 1, s.system[n])),
          // (WORLDS BY THEIR SUN: what that light makes of its land, its sea and its air.)
          ...(BY_SUN.on ? { sunHeat: heatOver(s.system[n]) } : {}),
          // (A TRUE ECLIPSE: what stands before its suns now.)
          ...(ECLIPSE.on ? { eclipse: eclipseOf(state, s.system[n], (s.which[n] - 1) % 16, size, terraHere && terrainNow !== null ? terrainNow.face : realCamera, (state.simRate ?? num(values, 'time')) * state.ease) } : {}),
          // SECOND SUNS: its other sun's light on its land and in its air, and from the ground every other sun of its system in its sky.
          ...(second === undefined
            ? {}
            : { second: { x: second.x, y: second.y, z: second.z, lit1: second.lit1, lit2: second.lit2, ink: landSun(palette, second.ink), ...heatsHere(n, system.heat), ...(terraHere && terrainNow !== null ? { discs: othersSeen(system, s.system[n], placeOnOrbit(system.planets[(s.which[n] - 1) % 16], orbitTime(state, s.system[n]), HERE), orbitTime(state, s.system[n]), terrainNow.face, drawn, (heat) => landSun(palette, sunColour(heatSeen(state, s.system[n], heat, 0.7), (heat * 7.3) % 1, s.system[n]))), suns: othersThere(system, HERE, orbitTime(state, s.system[n]), terrainNow.face, (heat) => landSun(palette, sunColour(heatSeen(state, s.system[n], heat, 0.7), (heat * 7.3) % 1, s.system[n]))) } : {}) } }),
          airHeight: s.air[n],
          lived: state.age,
          palette: landPalette(palette),
          inks: groundInks(palette),
          clock: state.clock,
          airClock: airClock(state),
          manmade: values.manmade === true,
          weather: climate === null ? null : { cloud: climate.cloud, storm: climate.storm, rows: LAT, cols: LON, sunAt: climate.sunAt, eye: eyeOf(state, s.system[n], (s.which[n] - 1) % 16, climate) },
        });
        if (groundDrawn.near) groundNear = true;
        groundMs = (groundMs < 0 ? 0 : groundMs) + (CARE.now() - groundFrom);
      } else if (close && low !== null && groundPart === 1) drawDeck(1);
      else if (close) {
        bandedDisc(pixels, w, h, s.sx[n], s.sy[n], r, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], s.bands[n], s.tilt[n], spun, s.which[n], pale, s.air[n], s.cap[n], frame, second, veil);
        if (GROUND.on) {
          // NIGHT TEXTURE (R1202-08): its patches or bands, very dim, on its night side, close up only (the planet visited: the
          // open sky as before), and not where the ground covers it all.
          // THE 7a SWEEP, B5: the ground first, so it still finds bandedDisc's night cells (texture first, they were recoloured
          // and the ground drew them as lit day: a flash of day on the night side through every ripple); the texture then
          // takes only the night cells the ground has not reached.
          if (groundPart > 0 && low === null) groundView(pixels, w, h, s.sx[n], s.sy[n], r, groundPart, { colour: s.colour[n], night: s.night[n], which: s.which[n], spin: spun, lx: s.lx[n], ly: s.ly[n], air: s.air[n], day: dayOf(s.lz[n]), manmade: values.manmade === true, clock: state.clock, white: pale });
          if (mine && groundPart < 1) nightTexture(pixels, w, h, s.sx[n], s.sy[n], r, s.colour[n], s.night[n], s.bands[n], s.tilt[n], spun, s.which[n], pale, veil);
        }
        // Its weather: the visited system's own climate once it has caught up with the clock, else the conditions rule alone.
        const weather = WEATHER.on && s.system[n] >= 0 ? skyWeather(state, s.system[n], (s.which[n] - 1) % 16, true) : null;
        if (weather !== null) cloudDisc(pixels, w, h, s.sx[n], s.sy[n], r, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], pale, s.bands[n] > 0 ? s.tilt[n] : 0, s.cap[n], weather.cloud, weather.storm, LAT, LON, weather.sunAt, frame, second, veil);
        if (veil !== null) fill(veil, pixels, w);
        // (Gone through on a stamp on the way there, so the first cloudy picture is as quick as the next: `inside.ts` PRACTICE.)
        const stamp = INSIDE.on && deck === GAS_DECK && state.features.omega ? stampDisc() : null;
        if (stamp !== null) {
          bandedDisc(stamp.pixels, stamp.w, stamp.h, 64, 90, 88, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], s.bands[n], s.tilt[n], spun, s.which[n], pale, s.air[n], s.cap[n], frame, second, stamp.veil);
          if (mine && groundPart < 1) nightTexture(stamp.pixels, stamp.w, stamp.h, 64, 90, 88, s.colour[n], s.night[n], s.bands[n], s.tilt[n], spun, s.which[n], pale, stamp.veil);
          if (weather !== null) cloudDisc(stamp.pixels, stamp.w, stamp.h, 64, 90, 88, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], pale, s.bands[n] > 0 ? s.tilt[n] : 0, s.cap[n], weather.cloud, weather.storm, LAT, LON, weather.sunAt, frame, second, stamp.veil);
          fill(stamp.veil, stamp.pixels, stamp.w);
        }
        if (groundPart > 0) drawDeck(groundPart);
      } else litDisc(pixels, w, h, s.sx[n], s.sy[n], r, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], second);
      // THE BLOOM: its sun's colour along its lit edge (the terrain's own planets have their light from their sun already).
      if (blooming && world === null && r >= 3 && s.system[n] >= 0) sunEdge(pixels, w, h, s.sx[n], s.sy[n], r, s.lx[n], s.ly[n], s.lz[n], sunColour(heatSeen(state, s.system[n], state.systems[s.system[n]].heat), (state.systems[s.system[n]].heat * 7.3) % 1, s.system[n]));
      // (And its other sun's along the edge that one lights; not on ground the terrain draws, which that sun does not light yet.)
      if (blooming && close && world === null && r >= 3 && second !== undefined) sunEdge(pixels, w, h, s.sx[n], s.sy[n], r, second.x, second.y, second.z, mix(black, second.ink, second.lit2));
      if (ringDots) drawRing(pixels, state, n, ring, size, false, close);
    };
    const part = entry === null ? 1 : rippleOf(entry, state.clock);
    // (A WORLD FROM AFAR: nothing changes on the way to such a world, so no ripple with its pale front runs over it.)
    if (terraHere || afar) drawPlanet(true);
    else if (GAS_WAY.on && part < 1 && entry !== null && entry.from >= 1 && level >= 1 && own && s.bands[n] > 0) drawPlanet(true); // (No seam runs over a world whose look hasn't changed.)
    else if (part < 1 && entry !== null) rippleDraw(pixels, w, h, s.sx[n], s.sy[n], r * (ring >= 0 ? 2.3 : 1.15) + 3, part, (entry.from >= 1) === (level >= 1) ? null : () => drawPlanet(entry.from >= 1), () => drawPlanet(level >= 1));
    else drawPlanet(level >= 1);
    // INSIDE A STORM (OMEGA's, `inside.ts`): seen through the storms, from low down; over the ground here, over a giant after its air.
    const inside = (): void => {
      if (gassy || !INSIDE.on || !state.features.omega || !mine || frame === undefined || (level < 1 && !terraHere)) return;
      const planet = (s.which[n] - 1) % 16;
      const grid = WEATHER.on ? state.weather.grids.get(state.storms.key) : undefined;
      if (grid === undefined || state.storms.key !== s.system[n] * 16 + planet) return;
      const world = deck === GAS_DECK ? null : terrainWorld(state.terrain, state.systems, s.system[n], planet);
      const camera = terraHere && terrainNow !== null ? terrainNow.basis : null;
      const felt = drawInside(state.storms, grid, pixels, w, h, {
        cx: s.sx[n], cy: s.sy[n], r, cap: s.cap[n], frame, lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], globe: world !== null, camera, fovHalf: Math.atan(h / 2 / focal), aim: state.aim, solids,
        kind: deck === GAS_DECK ? 'gas' : world === null ? 'rocky' : tableOf(world), colour: s.colour[n], white: pale,
        rays: low !== null && deck === GAS_DECK && followedAway < AIR_FROM * 1.02 ? deckRays(w, h, s.sx[n], s.sy[n], r, low) : null,
        ...(camera !== null && world !== null ? groundSeen(state.terrain, world.key, state.clock, camera, frame) : { ground: null, height: null }),
        away: followedAway, clock: airClock(state), real: state.clock, still,
      });
      Object.assign(feltNow, { is: felt, of: state, at: state.clock });
    };
    feltNow.is = null;
    const overAir = !terraHere && s.kind[n] === 1 && descentOf(followedAway) > 0;
    if (!overAir) inside();
    // STORMS (OMEGA's): their rings, over the planet (and the cloud you are in) and under whatever is nearer.
    const rings = (): void => {
      if (state.features.omega && mine && frame !== undefined && (level >= 1 || terraHere)) {
        const globe = (state.features.terrain || TERRAIN.on) && s.bands[n] === 0 && terrainWorld(state.terrain, state.systems, s.system[n], (s.which[n] - 1) % 16) !== null;
        stormRings(state.storms, state.weather, pixels, w, h, white, {
          cx: s.sx[n], cy: s.sy[n], r, cap: s.cap[n], frame, lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], globe,
          camera: terraHere && terrainNow !== null ? terrainNow.basis : null, fovHalf: Math.atan(h / 2 / focal), aim: state.aim, solids, ...(goesIn(state, s.system[n], (s.which[n] - 1) % 16) ? { bare: true } : {}),
        });
      }
    };
    // (LAND FOR EVERYBODY: none over the new land, for it has no clouds yet that they could belong to.)
    if ((gassy ? followedAway > 1.03 : !INSIDE.on || !overAir) && LAND.hand?.bare?.(its) !== true) rings();
    if (gassy && overAir) hearAir(f, n);
    if (terrainNow !== null && s.kind[n] === 1 && s.system[n] === visiting && r >= 0.25 && r < 3) neighbourStar(pixels, w, h, s.sx[n], s.sy[n], r, mix(s.colour[n], white, 0.35), white);
    // INTO THE AIR (DESCENT push 4): under SKYLINE, the sky over the followed planet's horizon fills with its air (over what
    // is farther, drawn already; under what is nearer, drawn after). Its bands are a rung, picked by where the zoom is going,
    // so a new band ripples in from the horizon.
    if (AIR.on && mine && s.kind[n] === 1 && s.air[n] > 0 && !terraHere && !gassy) {
      const d = descentOf(followedAway);
      if (d > 0) {
        const going = descentOf(1 + (followedAway - 1) / ah);
        const sky = rungOf(state.rungs, -1 - s.which[n], state.clock, still, (was) => AIR_RUNGS.reduce((count, edge, i) => (over(was < 0 ? null : was > i, going, edge) ? i + 1 : count), 0));
        const drawSky = () => airSky(pixels, w, h, s.sx[n], s.sy[n], r, d, sky.rung, s.colour[n], s.air[n], day, black, pale);
        const skyPart = rippleOf(sky, state.clock);
        if (skyPart < 1) rippleDraw(pixels, w, h, s.sx[n], s.sy[n], r + h * 2, skyPart, null, drawSky);
        else drawSky();
        // THE SKY (DESCENT push 6): lightning in its storms, meteors, and with MAN-MADE on glints, contrails and missile
        // trails, over the sky bands. The storms and the wind are its own climate's.
        if (SKY.on) {
          const planet = (s.which[n] - 1) % 16;
          const climate = WEATHER.on && s.system[n] >= 0 ? skyWeather(state, s.system[n], planet) : null;
          const ground = climate === null ? null : { lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], tilt: s.bands[n] > 0 ? s.tilt[n] : 0, grid: airWeather(state, climate, INSIDE.on && deck === GAS_DECK) };
          skyLights(pixels, w, h, s.sx[n], s.sy[n], r, d, s.air[n], day, airClock(state), Math.max(0, s.system[n]) * 16 + planet + 1, values.manmade === true, ground, white, state.features.skySound ? state.heard : undefined);
          if (state.features.skySound && !(INSIDE.on && overAir)) takeHeard(state);
        }
      }
    }
    if (INSIDE.on && overAir && !gassy) {
      inside();
      rings();
      if (state.features.skySound && state.features.omega && AIR.on && SKY.on && s.air[n] > 0 && mine) {
        hearInside(state);
        takeHeard(state);
      }
    }
    // A ringed giant's ring across the sky, over its air (or the day would hide it).
    if (low !== null && ring >= 0 && groundPart > 0 && !gassy) ringNear(pixels, w, h, s.sx[n], s.sy[n], r, groundPart, low);
    // SKY SOUND under TERRAIN's camera (OMEGA's `features.skySound` only): down in the air the terrain view is the sky, so
    // nothing of the air sky is drawn over it, but its wind, storm and lightning are heard as they would be, as far down as
    // the terrain camera is.
    if (terraHere) hearAir(f, n);
  }
  // Holes with nothing in front of them: bent over everything drawn (not the sparks, flashes and dust close by).
  for (; lensNext < lensOrder.length; lensNext += 1) {
    const k = lensOrder[lensNext];
    dotsTo(lensDepth[k]);
    bendAt(k);
  }
  if (SUNS_LIVE.on) sparksTo(-Infinity, pixels, w, h, camera, f.farGround, still);
  dotsTo(-Infinity);
  glintsTo(-Infinity);
  handedTo(-Infinity);
  for (let k = 0; k < backAt.length; k += 1) if (pixels[backAt[k]] === 0) pixels[backAt[k]] = backCol[k];
  return { camera, groundNear, groundMs };
}
/** What the picture has so far: everything the stages up to this one hand on. */
export type DrawBodies = AddBodies & ReturnType<typeof drawBodies>;
