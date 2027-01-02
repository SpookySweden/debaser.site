/* OMEGA's picture, 2, BEHIND EVERYTHING: the galaxy's own body, its jets, the far stars, the old nebulae, the moments. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import type { Made } from '../shared/slices';
import { type Palette, dye, mix, pixel, wheel } from '../engine';
import type { Values } from '../knobs';
import { GAS_TONES, bodyCount, closeShare, drawBody, farHue, grainHue, grainWhite } from './body';
import { type Far, drawGalaxy, farGalaxies, farSky } from './galaxy';
import { drawOne, drawnHere, planeSeen } from './one-heart';
import { JETS_FROM, drawJets } from './jets';
import {
  CARE, DISC_PLANE, arc, drawGrand, drawnOut, grand, grandRadius, grandReach, imageOf, outOfSight, passGrand, radiiOff, setGrand, skyFrom, skyX, skyY, skyZ, spot as bent, twinOf, twinWithin,
} from './grand';
import { FAR_DIM, GAS_DYE, GAS_GATHER, GRAIN_AGE, gasOnly, grainCount, litShare, settled } from './portrait';
import { drawMoments } from './moments';
import { drawAround, setSources } from './around';
import { FARSKY, type Sky, depthAt, lightOf, stepSky, throughOf, tintOf } from './starsky';
import { twinkleOf as gasTwinkleOf } from './twinkle';
import { farSkyShut } from './inside';
import { SEEING, coldGas, farInk, grainInksInto, hotInk, looking, starInks } from '../seeing/looking';
import { coreOf, easeDial, shedOf, starDepth } from './skydial';
import { type Camera, type Hole, MOST_HOLES, NEAR_PLANE, project, seeded } from './universe';
import { gone } from './loose';
import { DWARF } from './powers';
import { heatSeen, sunHere } from './sun-now';
import { LOOSE_FROM, NO_SUNS, bodySuns, giantSeen, grainInks, heartInk, laterAt, where } from './draw-lists';
import { BAYER, type DyeName, GLINT, STAR_HEAT, STAR_HEAT_OF, SUN_HEAT, heatDyes, shareOf } from './draw-marks';
import { gasCovers } from './gas/live';
import type { OpenFrame } from './draw-open';
import { darkOf, heartGear, shownAt } from './hole-far';
import { AWAY, awayAlong, awayBy, farNow, holeOff } from './faraway';
import { bandNow } from './sky-band';
import { drawField, drawSmall, skyHour } from './nightsky';
import { grandly } from './framing';
import { ALL_ROUND, MOST_STARS, REPEAT, REPEAT_UP, SKY_KNOB_ONE, type StarState, num, wrap, holeTime } from './state';
import { followedRadii, starsOf, sunIn } from './whereabouts';
import { laidOn, overPage, PAGE } from './on-page';
import { seenWays, waysOf } from './in-view';
import { HEARTH } from './hearth';
import { amongShare, drawAmong, hearthNow, swarmNow } from './hearth-live';
import { bornGrains } from '../cyclical/form-field';
import { bornIn } from './hearth-suns';
import { formIn, heartIn } from '../cyclical/form-look';
import { glowIn } from '../cyclical/glow';
import { CARRIED, crowdShare, drawCrowd } from '../cyclical/any-sun';
import { SUNS } from '../cyclical/suns-switch';
import { smallNow } from './arms-small';

/**
 * Nebulae: great faint clouds of colour among the systems, drawn as a sparse ordered dither every other cell (so even one that
 * fills the screen costs a quarter of the screen), thickest in the middle. NEBULAE sets how thick.
 */
const NEBULA_DYES: readonly DyeName[] = ['orchid', 'light-blue', 'brilliant-pink', 'mint', 'salmon', 'royal-blue'];
type Nebula = { x: number; y: number; z: number; r: number; dye: DyeName; tone: number };
const NEBULAE: readonly Nebula[] = (() => {
  const random = seeded(4242);
  return Array.from({ length: 9 }, () => {
    const turn = random() * Math.PI * 2;
    const out = 120 + random() * 320;
    return { x: out * Math.cos(turn), y: (random() - 0.5) * 120, z: out * Math.sin(turn), r: 90 + random() * 110, dye: NEBULA_DYES[Math.floor(random() * NEBULA_DYES.length)], tone: random() };
  });
})();

const SHADES = 64;
const shades = new Uint32Array(SHADES);

function drawNebulae(state: StarState, values: Values, pixels: Uint32Array, palette: Palette, rush: boolean): void {
  // (OMEGA's galaxies, in RUSH: as thick as the gas the place has left, the knob's old 60 at the most: no knob there, LIVING SKY.)
  const thick = state.portrait?.clouds !== undefined ? 0.6 * shareOf(values, 'gasShare') : num(values, 'nebulae') / 100;
  if (thick <= 0) return;
  const { w, h, camera } = state;
  const black = pixel(0, 0, 0);
  // (MIX: nebulae as RAINBOW has them.)
  const chosen = values.colours === 'mix' ? 'rainbow' : (values.colours as string);
  // As wide apart and as big as the galaxy is (its `span`; RUSH's cosmos has none).
  const span = rush ? 1 : state.span;
  if (grand.on) {
    bentNebulae(state, pixels, palette, thick, chosen);
    return;
  }
  for (const cloud of NEBULAE) {
    const cloudR = cloud.r * span;
    const cx = rush ? camera.x + wrap(cloud.x - camera.x, REPEAT) : cloud.x * span;
    const cy = rush ? camera.y + wrap(cloud.y - camera.y, REPEAT_UP) : cloud.y * span;
    const cz = rush ? camera.z + wrap(cloud.z - camera.z, REPEAT) : cloud.z * span;
    project(camera, cx, cy, cz, w, h, where);
    // Close enough to be inside it: it is drawn as if a little way in front, filling the view thinly.
    const depth = Math.max(where.depth, cloudR * 0.6);
    if (where.depth < -cloudR) continue;
    const sx = where.depth < NEAR_PLANE ? w / 2 : where.sx;
    const sy = where.depth < NEAR_PLANE ? h / 2 : where.sy;
    const r = (cloudR * camera.focal) / depth;
    if (r < 4 || sx < -r || sx > w + r || sy < -r || sy > h + r) continue;
    const base = chosen === 'sky' || chosen === 'dyes' ? dye(palette, cloud.dye) : chosen === 'rainbow' ? wheel(cloud.tone) : dye(palette, chosen === 'warm' ? 'tangerine' : 'white');
    // Fainter far off and up close, so it neither pops in nor smothers.
    const near = Math.min(1, Math.max(0, 1 - (where.depth - 500 * span) / (600 * span))) * Math.min(1, where.depth / cloudR + 0.4);
    const strength = thick * near;
    if (strength <= 0.02) continue;
    // Its shades worked out once (in 64 steps, finer than the eye sees through the dither), not mixed again for every dot.
    for (let s = 0; s < SHADES; s += 1) shades[s] = overPage(black, base, 0.1 + ((s + 0.5) / SHADES) * strength * 0.22);
    const y0 = Math.max(0, Math.floor(sy - r)) & ~1;
    const y1 = Math.min(h - 1, Math.ceil(sy + r));
    const rr = r * r;
    for (let y = y0; y <= y1; y += 2) {
      const dy = y - sy;
      // Only the span of this row inside the circle, not the corners of the square round it.
      const half = Math.sqrt(Math.max(0, rr - dy * dy));
      const x0 = Math.max(0, Math.floor(sx - half)) & ~1;
      const x1 = Math.min(w - 1, Math.ceil(sx + half));
      const row = y * w;
      const bayerRow = ((y >> 1) & 3) << 2;
      for (let x = x0 + ((y >> 1) & 1); x <= x1; x += 2) {
        const dx = x - sx;
        const d2 = (dx * dx + dy * dy) / rr;
        if (d2 >= 1) continue;
        const fall = (1 - d2) * (1 - d2);
        const i = row + x;
        if (pixels[i] === 0 && fall * strength > BAYER[((x >> 1) & 3) + bayerRow]) pixels[i] = shades[Math.min(SHADES - 1, Math.floor(fall * SHADES))];
      }
    }
  }
}

/** The same clouds, bent round GRAND's hole: each cell by the sky it shows (`skyFrom`), so the bend carries their shapes. */
function bentNebulae(state: StarState, pixels: Uint32Array, palette: Palette, thick: number, chosen: string): void {
  const { w, h, camera, span } = state;
  const black = pixel(0, 0, 0);
  const across = (w + 1) >> 1;
  const down = (h + 1) >> 1;
  for (const cloud of NEBULAE) {
    const r = cloud.r * span;
    const [x, y, z] = [cloud.x * span - camera.x, cloud.y * span - camera.y, cloud.z * span - camera.z];
    const distance = Math.hypot(x, y, z);
    if (distance < 1e-3) continue;
    const near = Math.min(1, Math.max(0, 1 - (distance - 500 * span) / (600 * span))) * Math.min(1, distance / r + 0.4);
    const strength = thick * near;
    if (strength <= 0.02) continue;
    const base = chosen === 'sky' || chosen === 'dyes' ? dye(palette, cloud.dye) : chosen === 'rainbow' ? wheel(cloud.tone) : dye(palette, chosen === 'warm' ? 'tangerine' : 'white');
    for (let s = 0; s < SHADES; s += 1) shades[s] = overPage(black, base, 0.1 + ((s + 0.5) / SHADES) * strength * 0.22);
    const [dx, dy, dz] = [x / distance, y / distance, z / distance];
    const t = r / Math.max(distance, r * 0.6);
    const least = 1 / Math.sqrt(1 + t * t);
    const inv = 1 / (t * t);
    for (let gy = 0; gy < down; gy += 1) {
      const row = gy * across;
      const out = gy * 2 * w + (gy & 1);
      const bayerRow = (gy & 3) << 2;
      for (let gx = 0; gx < across; gx += 1) {
        const i = row + gx;
        const c = skyX[i] * dx + skyY[i] * dy + skyZ[i] * dz;
        if (c <= least) continue;
        const d2 = (1 / (c * c) - 1) * inv;
        if (d2 >= 1) continue;
        const fall = d2 > 0 ? (1 - d2) * (1 - d2) : 1;
        if (fall * strength <= BAYER[(gx & 3) + bayerRow]) continue;
        const px = gx * 2 + (gy & 1);
        if (px < w && pixels[out + gx * 2] === 0) pixels[out + gx * 2] = shades[Math.min(SHADES - 1, (fall * SHADES) | 0)];
      }
    }
  }
}

/** A sun behind GRAND's hole: the arc it is drawn out to where it is seen (`sx`, `sy`), and its second picture on the hole's far side. */
export function sunArcs(pixels: Uint32Array, w: number, h: number, camera: Camera, x: number, y: number, z: number, sx: number, sy: number, spread: number, colour: number, black: number, lit: number): void {
  if (spread > ARC_FROM) arc(pixels, w, h, sx, sy, spread, overPage(black, colour, drawnOut(0.5 * lit, spread)), black);
  const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
  const length = Math.hypot(dx, dy, dz);
  const light = twinOf(dx / length, dy / length, dz / length);
  if (light <= 0.05) return;
  const depth = bent.x * camera.fx + bent.y * camera.fy + bent.z * camera.fz;
  if (depth < 0.05) return;
  const tx = w / 2 + ((bent.x * camera.rx + bent.y * camera.ry + bent.z * camera.rz) / depth) * camera.focal;
  const ty = h / 2 - ((bent.x * camera.ux + bent.y * camera.uy + bent.z * camera.uz) / depth) * camera.focal;
  arc(pixels, w, h, tx, ty, bent.spread, overPage(black, colour, drawnOut(0.6 * light * lit, bent.spread)), black);
}

/** Past this spread, a star seen through GRAND's bend is drawn out to an arc. */
const ARC_FROM = 1.4;

/** A far star's second picture, on the far side of GRAND's hole. */
function bentTwin(state: StarState, n: number, pixels: Uint32Array, chosen: string, black: number, fromSet: (tone: number) => number): void {
  const { w, h, camera } = state;
  const light = twinOf(state.stars[n * 3], state.stars[n * 3 + 1], state.stars[n * 3 + 2]);
  if (light <= 0.05) return;
  const depth = bent.x * camera.fx + bent.y * camera.fy + bent.z * camera.fz;
  if (depth < 0.05) return;
  const sx = w / 2 + ((bent.x * camera.rx + bent.y * camera.ry + bent.z * camera.rz) / depth) * camera.focal;
  const sy = h / 2 - ((bent.x * camera.ux + bent.y * camera.uy + bent.z * camera.uz) / depth) * camera.focal;
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) return;
  const tone = state.starTone[n];
  const base = chosen === 'sky' ? heatDyes[STAR_HEAT_OF[Math.floor(((tone * 7.31) % 1) * STAR_HEAT_OF.length)]] : fromSet(tone);
  arc(pixels, w, h, sx, sy, bent.spread, overPage(black, base, drawnOut(light * (0.2 + 0.5 * ((tone * 13) % 1) ** 2.2), bent.spread)), black);
}

/** NIGHT SKY (`./faraway.ts`): how far along everything far has drawn away in this picture: by the star the camera is nearest to, for its size. OMEGA's, never in RUSH. */
const SHOWN_ALONG = new WeakMap<StarState, { along: number; clock: number }>();
function farAlong(state: StarState, camera: Camera, still: boolean): number {
  farNow.nearest = 0;
  const g = starsOf(state);
  if (!AWAY.on || g === 1 || state.rushing || (state.portrait === null && state.alone !== true)) {
    SHOWN_ALONG.delete(state);
    return 0;
  }
  const heart = state.holes.find((hole) => hole.giant === true);
  const toHeart = heart === undefined ? Infinity : Math.hypot(heart.x - camera.x, heart.y - camera.y, heart.z - camera.z);
  const room = Math.min(state.w, state.h) / 2;
  const { off } = state.sb;
  let along = 0;
  if (farNow.each.length < state.systems.length) farNow.each = new Float32Array(state.systems.length);
  // (One destroyed counts still: the sky over the place does not rush back in.)
  for (let k = 0; k < state.systems.length; k += 1) {
    const s = state.systems[k];
    const arrival = ((s.reach * sunIn(state) * 1.1 + s.radius * 2) * camera.focal) / room / g;
    along = Math.max(along, farNow.each[k] = awayAlong(Math.hypot(s.x + off[k * 3] - camera.x, s.y + off[k * 3 + 1] - camera.y, s.z + off[k * 3 + 2] - camera.z), arrival, toHeart));
  }
  farNow.nearest = along;
  // (On a flight to the heart it is let go at once: a star passed on the way never draws off the hole you are going to.)
  // (THE HOLE IS FAR: none is drawn off, so the night falls and lifts by where one is alone, and coming back gives it back.)
  const want = state.visit?.heart === undefined || state.visit.heart.truly !== undefined ? along : along * (1 - Math.min(1, state.visit.arrive)) ** 4;
  // (A flight leaves a star, and comes to the next, through all of it in a few pictures: then it follows on at `AWAY.pace`. At rest it
  // is there to the last bit; motion off, at once.)
  const was = still ? undefined : SHOWN_ALONG.get(state);
  // (By the sky's own clock, so it takes as long on a slow machine as on a quick one.)
  const go = was === undefined ? 0 : AWAY.pace * Math.min(3, Math.max(1, Math.round((state.clock - was.clock) * 60)));
  const now = was === undefined ? want : want > was.along ? Math.min(want, was.along + go) : Math.max(want, was.along - go);
  SHOWN_ALONG.set(state, { along: now, clock: state.clock });
  return now;
}

/** How many times farther off than it is a hole is drawn (`./faraway.ts`). */
export const holeAway = (hole: Hole, camera: Camera): number => holeOff(hole, camera);
/** How much of a hole drawn away is still drawn (`own`: its dark radius as it is): all of it while that is a cell on the screen, none under a quarter (its bright disc is five times as wide); all of it, always, out in the galaxy. */
export function holeLight(hole: Hole, own: number, camera: Camera): number {
  if (hole.truly !== undefined) return shownAt((own * camera.focal) / Math.max(1e-30, Math.hypot(hole.x - camera.x, hole.y - camera.y, hole.z - camera.z)));
  const by = holeAway(hole, camera);
  if (by === 1) return 1;
  const cells = ((own / by) * camera.focal) / Math.max(1e-6, Math.hypot(hole.x - camera.x, hole.y - camera.y, hole.z - camera.z));
  const shown = Math.max(0, Math.min(1, (cells - 0.25) / 0.75));
  return 1 - (1 - shown) * Math.min(1, by - 1);
}

/** How much of the galaxy's own body goes as it draws away: of its suns, of their light, of its haze (it is left as the faint river a night sky has). */
const NIGHT_BODY = { count: 0.45, light: 0.4, haze: 1 };

/** How much of its gas's light goes in a galaxy with no sun lit yet. */
const UNLIT_LESS = 0.6;
/** The least share of the river's dots that stays close by a world. */
const RIVER_KEPT = 0.8;
/** By night a far star is up to that much brighter: a hard point, where a galaxy is soft. And the brightest have arms of light up to so many cells long. */
const STAR_MORE = 0.3;
const STAR_ARMS = 7;
/** How many of the small far galaxies there are in the clearest sky, how soon the galaxy's own suns hide them, and their inks (pale, warm and cool). */
const SMALL_SHARE = 0.16;
const SMALL_HID = 2.6;
/** What the last picture's far galaxies were laid over. */
export const farLaid = { black: 0 };
/** How much of a far galaxy in that direction the last picture showed, 0 to 1: less while one comes to a star, and where the galaxy's own suns stand in front (what `drawSmall` makes of `shown` and `before`, for who asks what is seen there: LOOK BACK's words). */
export function farShown(state: StarState, x: number, y: number, z: number): number {
  if (state.sky === null) return 0;
  const t = Math.max(0, Math.min(1, (1 - Math.min(1, SMALL_HID * depthAt(state.sky, x, y, z))) / 0.5));
  return farNow.along * t * t * (3 - 2 * t);
}
const YOUNG_DYES: readonly DyeName[] = ['light-blue', 'white', 'light-blue', 'candy', 'mint'];
const FAR_DYES: readonly DyeName[] = ['vellum', 'salmon', 'light-blue', 'candy', 'coral', 'white', 'light-blue', 'vellum'];

/** The web's galaxies as they are drawn, drawn away (kept: nothing is made a picture; a painted one has no ink of its own, so the last one's is taken off it). */
const drawnFar: Far[] = [];
function farDrawn(list: readonly Far[], by: number): Far[] {
  drawnFar.length = list.length;
  for (let n = 0; n < list.length; n += 1) drawnFar[n] = Object.assign(drawnFar[n] ?? {}, list[n], { size: list[n].size / by, ink: list[n].ink });
  return drawnFar;
}

/** The age at which its suns are as old as they get (`cyclical/phase-layer.ts`'s own number). */
export const RED_AGE = 0.85;

/** How often the far stars' sky has changed (`drawField`), and whose it is. */
const skyAsked = { of: null as Sky | null, times: 0 };

/**
 * THE LONG RED GLOW, for a galaxy's grains at `state.age` (none, as in STARFIELDPLUS: nothing changes). The hot grains are the short-lived
 * suns, so as it ages each place is left with its cooler ones: `cool`, how much cooler its light is at age 1; `fade`, how much of it
 * the hottest place has lost. `heat`: in COLOURS MIX its body goes from every colour to its suns' own between these two ages (the
 * second is where the phase layer turns to SKY, `phase-layer.ts` 0.6 of `RED_AGE`), so it never changes colour at a stroke while you are in it.
 */
const ARMS = { cool: 0.5, fade: 0.55, heat: [0.21, 0.51] } as const;
type FarStars = {
  readonly state: StarState; readonly pixels: Uint32Array; readonly w: number; readonly h: number; readonly camera: Camera; readonly focal: number; readonly chosen: string; readonly black: number; readonly white: number;
  readonly fromSet: (tone: number) => number; readonly nightInk: (heat: number, tint: number) => number; readonly skyOn: boolean; readonly sky: Sky | null; readonly twinkle: number; readonly gasTwinkle: number;
  readonly along: number; readonly picked: string; readonly seen: Uint32Array; /** How much of them is left as a crowd of suns comes in their place (1: all). */ readonly left: number;
};
/** The far stars of `seen`'s words `from` to `to`, `drawn` of them drawn already; says how many are now. (By itself, as `body.ts`'s `someGrains` is and for its reason.) */
function someStars(now: FarStars, from: number, to: number, drawn: number): number {
  const { state, pixels, w, h, camera, focal, chosen, black, fromSet, skyOn, sky, twinkle, gasTwinkle, along, picked, white, nightInk, seen, left } = now;
  let skyDrawn = drawn;
  for (let word = from; word < to; word += 1) for (let bits = seen[word]; bits !== 0; bits &= bits - 1) {
    const n = (word << 5) + 31 - Math.clz32(bits & -bits);
    const lit = skyOn ? lightOf(sky as Sky, n) : 1;
    if (lit <= 0) continue;
    let x = state.stars[n * 3], y = state.stars[n * 3 + 1], z = state.stars[n * 3 + 2];
    let spread = 1;
    if (grand.on) {
      bentTwin(state, n, pixels, chosen, black, fromSet);
      imageOf(x, y, z);
      [x, y, z, spread] = [bent.x, bent.y, bent.z, bent.spread];
    }
    const depth = x * camera.fx + y * camera.fy + z * camera.fz;
    if (depth < 0.05) continue;
    const sx = w / 2 + ((x * camera.rx + y * camera.ry + z * camera.rz) / depth) * focal;
    const sy = h / 2 - ((x * camera.ux + y * camera.uy + z * camera.uz) / depth) * focal;
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
    if (skyOn && (skyDrawn += 1) > FARSKY.most) continue;
    const tone = state.starTone[n];
    const flicker = (1 - twinkle * 0.7 * (0.5 + 0.5 * Math.sin((state.t + state.heldT) * (3 + tone * 7) + tone * 40))) * lit * left * (gasTwinkle > 0 ? gasTwinkleOf(throughOf(sky as Sky, n) * gasTwinkle, n, state.t + state.heldT) : 1);
    const bright = (tone * 13) % 1;
    const heat = STAR_HEAT_OF[Math.floor(((tone * 7.31) % 1) * STAR_HEAT_OF.length)];
    const base = chosen === 'sky' ? heatDyes[skyOn ? Math.max(0, Math.min(STAR_HEAT.length - 1, Math.round(heat + tintOf(sky as Sky, n) * (STAR_HEAT.length - 1)))) : heat] : along > 0 ? mix(fromSet(tone), nightInk(heat, tintOf(sky as Sky, n)), picked === 'mix' ? along : 0) : fromSet(tone);
    const px = Math.floor(sx);
    const py = Math.floor(sy);
    const i = py * w + px;
    const under = pixels[i];
    pixels[i] = laidOn(under, overPage(black, base, Math.min(0.95, 0.14 + STAR_MORE * along * ((tone * 29) % 1) + 0.6 * bright ** 2.2) * flicker));
    if (spread > ARC_FROM) {
      arc(pixels, w, h, sx, sy, spread, overPage(black, base, drawnOut(0.2 + 0.6 * bright ** 2.2, spread) * flicker), black);
      continue;
    }
    if (bright > GLINT && px > 0 && px < w - 1 && py > 0 && py < h - 1) {
      // The glint: the four cells round it, fainter, and its middle nearly white.
      pixels[i] = laidOn(under, mix(base, white, 0.5 * flicker));
      const arm = overPage(black, base, 0.35 * flicker);
      pixels[i - 1] = laidOn(pixels[i - 1], arm);
      pixels[i + 1] = laidOn(pixels[i + 1], arm);
      pixels[i - w] = laidOn(pixels[i - w], arm);
      pixels[i + w] = laidOn(pixels[i + w], arm);
      const long = along > 0 ? along * STAR_ARMS * ((bright - GLINT) / (1 - GLINT)) ** 1.6 : 0;
      for (let a = 1; a <= long; a += 1) {
        const ray = overPage(black, base, 0.75 * (1 - a / (long + 1)) * flicker);
        if (px - a >= 0) pixels[i - a] = laidOn(pixels[i - a], ray);
        if (px + a < w) pixels[i + a] = laidOn(pixels[i + a], ray);
        if (py - a >= 0) pixels[i - a * w] = laidOn(pixels[i - a * w], ray);
        if (py + a < h) pixels[i + a * w] = laidOn(pixels[i + a * w], ray);
      }
    }
  }
  return skyDrawn;
}

/** What lies behind every system. */
/** (The pauses are for a picture nobody sees, drawn in pieces: `renderSteps` in `sim.ts`.) */
export function* drawBehind(f: OpenFrame) {
  const {
    state, values, pixels, palette, w, h, realCamera, gcam, camera, picked, chosen, fromSet, cool, sunColour, white, size, twinkle, focal,
    rush, portrait, wave, still, farGround, starless, heartShare,
  } = f;
  // THE GALAXY behind everything (`./galaxy.ts`): its band, its glow, the far galaxies. GALAXY 0 draws none of it and leaves
  // the far stars as they were.
  const galaxy = num(values, 'galaxy') / 100;
  // NIGHT SKY: how far off everything far is drawn (1 out in the galaxy: as it always was).
  farNow.along = farAlong(state, gcam, still || wave > 0.5); // (seen from outside, or just come to: at once, whatever it was when last left)
  const { along } = farNow;
  // (Before its first suns a galaxy has no stars to show anywhere in it: its sky is black, with a little gas.)
  const unlit = starless ? 0 : 1;
  // (A faint dot goes toward the empty sky's own colour there, never darker than it: on a dark violet page black specks showed.)
  const black = along > 0 ? mix(f.black, farGround, along) : f.black;
  farLaid.black = black;
  // GRAND (`./grand.ts`): OMEGA's giant hole bends the whole sky, each thing as it is drawn.
  grand.on = false;
  grand.drawn = false;
  // One that is out between the suns does too, when it is near enough to look bigger.
  let grandHole: Hole | null = null;
  let mainHole: Hole | null = null;
  let mainSize = 0;
  // HEARTH (`./hearth-live.ts`): how much of the galaxy is drawn as one seen from outside.
  let hearth = 0;
  let cloudsLeft = 1;
  // EVERY SPECK A SUN (`../cyclical/any-sun.ts`; off: 0): a crowd of suns one can go to, and as it comes the far stars go, which are no places, and the body gives up the light they carry of it.
  let crowd = 0;
  // (A galaxy of gas too: its hole's look fades by 1 - wave where it is drawn, as a lit one's does.)
  if (grandly(state) && wave < 1) {
    if (heartShare > 0) for (const hole of state.holes) if (hole.giant === true) { grandHole = hole; break; }
    if (grandHole !== null) {
      mainHole = grandHole;
      mainSize = (darkOf(grandHole) * heartShare) / holeAway(grandHole, gcam);
      setGrand(camera, grandHole.x, grandHole.y, grandHole.z, mainSize, w, h);
      Object.assign(giantSeen, { hx: grand.hx, hy: grand.hy, front: grand.front, edge: grand.edge, distance: grand.distance, ahead: grand.ex * camera.fx + grand.ey * camera.fy + grand.ez * camera.fz, reach: grandReach(camera.focal) });
    }
    let biggest = Math.max(LOOSE_FROM, (camera.focal * mainSize) / Math.max(1e-6, grandHole === null ? 1 : giantSeen.distance));
    let plain = 0;
    for (const hole of state.holes) {
      if (hole.giant === true) continue;
      if (plain >= Math.round((MOST_HOLES * num(values, 'holes')) / 100)) break;
      plain += 1;
      const by = holeAway(hole, gcam);
      const rad = ((hole.r / by) * (0.5 + 0.5 * num(values, 'size')) * camera.focal) / Math.max(1e-6, Math.hypot(hole.x - camera.x, hole.y - camera.y, hole.z - camera.z));
      if (rad > biggest) [biggest, mainHole, mainSize] = [rad, hole, (hole.r / by) * (0.5 + 0.5 * num(values, 'size'))];
    }
    if (mainHole !== null) {
      if (mainHole !== grandHole) setGrand(camera, mainHole.x, mainHole.y, mainHole.z, mainSize, w, h);
      grand.on &&= Math.round(num(values, 'holes')) > 0 || (starless && mainHole === grandHole);
      if (grand.on && (galaxy > 0 || (portrait?.clouds !== undefined ? portrait.clouds.length > 0 : num(values, 'nebulae') > 0))) skyFrom(camera, w, h);
    }
  }
  const from = CARE.now();
  const holed = { is: false };
  /** A hole drawn GRAND, with all it has round it, behind it and in front. */
  // (G1: a hole is the galaxy's: from the galaxy camera, also when drawn in among the systems.)
  const drawWhole = (hole: Hole, own: number, colour: number, whole: number): void => {
    // (NIGHT SKY: drawn away it is that much smaller, and gone from the picture before it is a speck.)
    const dark = own / holeAway(hole, gcam);
    const part = whole * holeLight(hole, own, gcam);
    if (part <= 0) return;
    const ink = laterAt.length > 0 ? heartInk : undefined;
    // (One out between the suns, behind you or far aside: nothing of it is worked out. Not where its colours are asked for.)
    const past = hole !== mainHole && ink === undefined ? outOfSight(gcam, hole.x, hole.y, hole.z, dark, w, h) : 0;
    if (past > 0) {
      holed.is = true;
      passGrand(past);
      if (mainHole !== null) {
        const { on } = grand;
        setGrand(gcam, mainHole.x, mainHole.y, mainHole.z, mainSize, w, h);
        grand.on = on;
      }
      return;
    }
    if (hole !== mainHole) setGrand(gcam, hole.x, hole.y, hole.z, dark, w, h);
    const look = { camera: gcam, clock: still ? 0 : holeTime(state), colour, white, black: f.black, light: hole.giant === true ? state.heartLight : 0, part, share: still ? 1 : state.care.share, page: PAGE.on ? PAGE.ink : undefined };
    holed.is = true;
    // (C8: an unlit galaxy has no sun yet to light round its heart. By the hole's own size, not the drawn one: its streams keep
    // their places as it draws away, and are worked out once.)
    setSources(starless ? NO_SUNS : state.systems, (k) => sunColour(heatSeen(state, k, state.systems[k].heat), (state.systems[k].heat * 7.3) % 1, k), hole.x, hole.y, hole.z, radiiOff(own * (hole.giant === true ? heartGear(hole) : 1), 1));
    drawAround(pixels, w, h, look, true, ink);
    // ONE BLACK HOLE: as everywhere, until one is so near that only its light's true ways will do (`one-heart.ts`).
    const tangent = Math.tan(Math.min(1.5, grand.edge));
    const here = drawnHere(tangent, grand.front);
    if (here < 1) drawGrand(pixels, w, h, here > 0 ? { ...look, part: part * (1 - here) } : look, ink);
    if (here > 0) drawOne(pixels, w, h, { x: grand.hx, y: grand.hy, r: gcam.focal * tangent, plane: planeSeen(gcam, DISC_PLANE.p, DISC_PLANE.q), id: Math.round(hole.x * 97 + hole.z * 31), clock: look.clock, colour, white, black: f.black, part: part * here }, ink);
    drawAround(pixels, w, h, look, false, ink);
    if (hole !== mainHole && mainHole !== null) {
      const { on } = grand;
      setGrand(gcam, mainHole.x, mainHole.y, mainHole.z, mainSize, w, h);
      grand.on = on;
    }
  };
  // (WEIGHT: no light comes from behind, so none is worked out; what follows still needs to know the holes.)
  if (SEEING.layer === 'weight') return { galaxy, grandHole, from, holed, drawWhole, shut: false, hearth, cloudsLeft, crowd };
  // INSIDE A STORM: not a cell of what follows would be seen (`inside.ts`): not worked out. (What goes on by itself does.)
  // (Nor under the tops of a gas world: `gas/live.ts`.)
  const shut = farSkyShut(state) || gasCovers(state);
  const web = farSky.list;
  // (A galaxy put back from a saved scene has no list of the web's: the painted ones it falls back to draw off like any.)
  if (along > 0) farSky.list = farDrawn(web ?? farGalaxies(), awayBy(along, Infinity));
  if (!shut) drawGalaxy(camera, w, h, pixels, galaxy, palette, { sky: chosen === 'sky', set: fromSet }, portrait === null || rush ? 1 : 0, 1 - FAR_DIM * wave);
  farSky.list = web;
  yield;
  const hour = skyHour(farSky.hour);
  // NIGHT SKY: the far galaxies, small and soft, where the galaxy's own suns do not stand in front (`./nightsky.ts`).
  if (along > 0 && state.sky !== null && !shut) drawSmall(pixels, w, h, gcam, { seed: portrait?.field?.seed ?? 0, share: along * SMALL_SHARE * (farSky.share ?? hour.galaxies), real: farSky.near, shown: along, grow: hour.grow, before: (x, y, z) => SMALL_HID * depthAt(state.sky as Sky, x, y, z), inks: FAR_DYES.map((name, n) => farInk(palette, dye(palette, name), n)), youngInks: YOUNG_DYES.map((name, n) => farInk(palette, dye(palette, name), n)), young: hour.young, black });
  // (THE DEVICE: with no galaxy of its own to stand before them, and none painted in.)
  if (state.alone === true && along > 0 && !shut) drawSmall(pixels, w, h, gcam, { seed: 0, share: 0, real: farSky.near, shown: along, grow: hour.grow, before: () => 0, inks: [], youngInks: [], young: 0, black });
  if (portrait !== null && !rush && !shut) {
    // THE GALAXY'S BODY (OMEGA GRAND parts 2 and 9, `./body.ts`): its other suns, in place of the band.
    const suns = Math.min(state.systems.length, Math.round(num(values, 'systems')));
    const gasBody = starless || gasOnly(Math.round(num(values, 'systems')), coreOf(state.systems), state.age); // SKY
    const old = state.age ?? 0;
    const heated = picked === 'mix' ? Math.min(1, Math.max(0, (old - ARMS.heat[0]) / (ARMS.heat[1] - ARMS.heat[0]))) : 1;
    const band = (heat: number, tone: number) => (heated === 0 ? fromSet(tone) : heated === 1 ? sunColour(heat * (1 - ARMS.cool * old), tone) : mix(fromSet(tone), sunColour(heat * (1 - ARMS.cool * old), tone), heated));
    if (gasBody) grainInks.fill(coldGas(palette, dye(palette, GAS_DYE)));
    // (A galaxy's body is its band, not its suns: in MIX, every colour, as V4's grains had it.)
    else if (looking() !== null) {
      grainInksInto(looking()!, palette, wave, grainInks);
      // (An old place's light is that of its cooler suns: the ink they have when young, from the hottest down, so none is read after it is changed.)
      if (old > 0) for (let n = 255; n >= 0; n -= 1) grainInks[n] = mix(grainInks[Math.floor(n * cool * (1 - old))], farGround, ARMS.fade * old * (n / 256));
    } else for (let n = 0; n < 256; n += 1) {
      const heat = n / 256;
      const ink = mix(mix(band(heat, grainHue(heat)), white, grainWhite(heat) * (1 - old)), band(heat, farHue(heat)), wave);
      grainInks[n] = old === 0 ? ink : mix(ink, farGround, ARMS.fade * old * heat);
    }
    for (let k = 0; k < state.systems.length; k += 1) bodySuns[k] = gasBody || sunHere(state, k)?.light === 0 || (k >= suns && state.sb.pins[k] !== 1) || gone(state.sb, k) ? 0 : state.sb.how[k] === DWARF && sunHere(state, k) === null ? white : sunColour(heatSeen(state, k, state.systems[k].heat), (state.systems[k].heat * 7.3) % 1, k);
    yield;
    const close = closeShare(followedRadii(state, size, realCamera));
    // HEARTH: seen from outside in its own light, today's body is what is left of it.
    const ask = HEARTH.on && state.features.omega && !gasBody && SEEING.lens === null && (SEEING.layer === 'natural' || SEEING.layer === 'gases' || SEEING.layer === 'heat') ? { wave, palette, still, ground: farGround, age: old / RED_AGE, gas: shareOf(values, 'gasShare'), young: shareOf(values, 'youngShare'), way: SEEING.layer, mist: glowIn(values), form: formIn(values), heart: heartIn(values) } : null;
    const asked = ask === null ? null : hearthNow(state, portrait, camera, pixels, w, h, ask);
    // GALAXY SUNS: a small galaxy from within, by its own suns (`arms-small.ts`): as it comes, today's round glows and body go, as they do for HEARTH; its clouds stay.
    const small = asked !== null && SEEING.layer === 'natural' ? smallNow(state, portrait, camera, pixels, w, h, { palette, ground: farGround, gas: shareOf(values, 'gasShare'), young: shareOf(values, 'youngShare'), whole: asked.by, size: formIn(values)?.size ?? 1 }) : null;
    hearth = Math.max(asked?.by ?? 0, small?.there ?? 0);
    cloudsLeft = asked?.clouds ?? 1;
    // (The way into a galaxy is a picture of it that its real suns need not stand back for: they come as they do without it, and what is painted gives way to them.)
    if (SEEING.layer === 'natural') crowd = crowdShare(state, camera, SUNS.on ? (asked?.plain ?? hearth) : hearth);
    bandNow.real = SUNS.on ? crowd : 0;
    // (NIGHT SKY: with its haze gone the river is only its dots, so by a world more of them stay than there were.)
    // (HEARTH: as it comes the grains go one by one, each as bright as ever till it goes: dimmer and still there they cost as much, and hung before the disc as a veil.)
    const body = Math.min(asked?.body ?? 1, 1 - (small?.there ?? 0));
    const kept = Math.max(close, RIVER_KEPT * along) * (1 - NIGHT_BODY.count * along) * body * (1 - 0.85 * (1 - body));
    const shown = gasBody ? 1 : litShare(suns, coreOf(state.systems)) /* SKY */;
    const form = formIn(values);
    const own = portrait.field as { readonly kind?: 'dwarf' | 'spiral' | 'giant'; readonly seed: number } | undefined;
    const born = form === null || own?.kind === undefined ? null : bornGrains(portrait.grains, own.kind, own.seed, portrait.radius, form);
    // (Those of them that are its dots from outside stand where those do.)
    const swarm = body > 0 ? swarmNow(portrait, form) : null;
    if (body > 0) drawBody(pixels, w, h, camera, swarm === null ? portrait : { ...portrait, grains: swarm.grains }, {
      ...(born === null && swarm === null ? {} : { born: swarm === null ? born ?? undefined : bornIn(swarm, born, form === null ? 1 : 1 - 0.6 * form.rag, form === null ? 0 : 1 - form.arms, portrait.grains.n) }),
      // (NEAR WAYS: the band is this galaxy's own suns, seen from inside: as it comes this body goes, or they are there twice.)
      count: Math.round((1 - bandNow.share ** 2) * bodyCount(portrait, grainCount(portrait, camera, shown), shown, wave) * kept),
      stands: 1 / kept,
      // (GALAXIES THAT LIVE: where the disc comes, its own glow is there: the haze of the grains, laid in an even pattern, was a grid over the gas.)
      haze: body * (form === null ? 1 : Math.max(0, 1 - 4 * (1 - body))) * (1 - NIGHT_BODY.haze * along) * (1 - bandNow.share),
      sun: state.outer.sun,
      light: (1 - CARRIED * crowd) * (asked?.shines ?? 1) * (gasBody ? 1 : 1 - GRAIN_AGE * (state.age ?? 0)) * (1 - NIGHT_BODY.light * along) * (starless ? 1 - UNLIT_LESS * along : 1),
      small: (gasBody ? GAS_GATHER : 1) * settled(state.outer.p),
      bend: 1 - wave,
      outside: wave,
      heart: grandHole?.r ?? 0,
      near: grandHole?.truly !== undefined,
      gulf: grandHole?.truly?.gulf ?? 0,
      clock: still ? 0 : holeTime(state),
      ground: farGround,
      white,
      inks: grainInks,
      suns: bodySuns,
      tones: gasBody ? GAS_TONES : undefined,
      care: still ? 1 : state.care.share,
      tints: asked?.tints ?? undefined,
      tinted: asked?.by ?? 0,
    });
    asked?.draw();
    // (GALAXY ARMS: the disc's glow told sun by sun, till the band has it.)
    if (ask !== null) drawAmong(portrait, camera, pixels, w, h, ask, amongShare(portrait, ask));
    small?.draw();
    const jetsOf = gasBody ? undefined : state.holes.find((hole) => hole.giant === true);
    // (GALAXIES THAT LIVE: a spiral's only while its heart feeds.)
    const lives = heartIn(values);
    const feeds = form !== null && own?.kind === 'spiral' ? Math.max(0.55 * lives.feeds, lives.blaze) : 1;
    if (jetsOf !== undefined && feeds > 0) {
      const was = jetsOf.truly === undefined ? jetsOf : { ...jetsOf, truly: undefined };
      // (GALAXIES THAT LIVE: a heart that feeds throws them however small it is.)
      const thrower = form !== null && own?.kind === 'spiral' && jetsOf.r < JETS_FROM ? { ...jetsOf, r: JETS_FROM } : jetsOf;
      const jets = { radius: portrait.radius, heart: thrower, clock: still ? 0 : holeTime(state), ground: farGround, white, gold: looking() !== null ? hotInk(looking()!, palette) : chosen === 'sky' ? dye(palette, 'tangerine') : fromSet(0.08), light: feeds * (1 - 0.55 * settled(state.outer.p)) * holeLight(was, grandRadius(was.r) * heartShare, gcam), away: holeAway(was, gcam) }; // (NIGHT SKY: they draw off with their hole, and go when it does.)
      // (Over its own white light they were dark lines: the more it blazes, the whiter they are.)
      if (form !== null && own?.kind === 'spiral') jets.gold = mix(jets.gold, white, Math.min(1, 0.35 + lives.blaze));
      if (jetsOf.truly === undefined) drawJets(pixels, w, h, camera, jets);
      else {
        // THE HOLE IS FAR: the galaxy's great jets are seen from outside it, as they were, out of a point (from a sun they would point at a thing too far off to see); and come right to the hole, their foot is, by the hole's own size.
        const beside = holeLight(jetsOf, darkOf(jetsOf) * heartShare, gcam);
        drawJets(pixels, w, h, camera, { ...jets, light: jets.light * (1 - beside) * wave, foot: heartGear(jetsOf) });
        drawJets(pixels, w, h, camera, { ...jets, light: feeds * beside, away: heartGear(jetsOf), unit: 1 / heartGear(jetsOf) });
      }
    }
    asked?.last();
  }

  yield;
  // The far stars: directions only, so they turn with the camera and never come nearer.
  // LIVING SKY part 3: in a galaxy with a field the sky says which are lit where the camera is (FAR STARS, 360 = as the field says, is then only its share).
  const { sky } = state;
  const skyField = portrait?.skyField;
  // The SKY dial (SPARSE 0 to RICH 100, 50 as designed; OMEGA's knob, so STARFIELDPLUS alone has none: 50) scales the depth, eased over half a second; the governor's last step puts the stars over rank 0.7 out.
  const dialWanted = typeof values.sky === 'number' ? values.sky : 50;
  state.dial = still || state.dial < 0 ? dialWanted : easeDial(state.dial, dialWanted, 1 / 60);
  if (sky !== null && portrait !== null && skyField !== undefined) if (stepSky(sky, { x: camera.x, y: camera.y, z: camera.z, radius: portrait.radius, field: skyField(state.age, formIn(values)), share: (num(values, 'stars') / SKY_KNOB_ONE) * starDepth(state.dial) * unlit, ceil: shedOf(state.gov.level).starRank, outside: wave, night: along, snap: still }) || skyAsked.of !== sky) Object.assign(skyAsked, { of: sky, times: skyAsked.times + 1 });
  yield;
  const skyOn = sky !== null && skyField !== undefined;
  // LIVING SKY: a far star seen through lit gas twinkles more (`./twinkle.ts`), by the TWINKLE dial; held still, not at all.
  const gasTwinkle = skyOn && !still ? twinkle * shareOf(values, 'gasShare') : 0;
  let skyDrawn = 0;
  const starCount = skyOn ? FARSKY.stars : Math.min(MOST_STARS, Math.round(num(values, 'stars')) * ALL_ROUND);
  // NIGHT SKY: close to a star every other is the colour its heat gives it, as the suns you visit are (MIX's; RAINBOW keeps its own).
  const nightInk = (heat: number, tint: number): number => heatDyes[Math.max(0, Math.min(STAR_HEAT.length - 1, Math.round(heat + tint * (STAR_HEAT.length - 1))))];
  if (galaxy > 0 && !shut && crowd < 1) {
    // With the galaxy: each star its heat's colour (COLOURS SKY), most faint and a few bright, the brightest with a small glint.
    for (let s = 0; s < STAR_HEAT.length; s += 1) heatDyes[s] = dye(palette, STAR_HEAT[s]);
    const seen = looking();
    if (seen !== null) starInks(seen, palette, heatDyes);
    // (Only those that lie where they can be seen, or where they have a twin.)
    const ways = waysOf(state.stars, starCount);
    if (grand.on) seenWays(ways, starCount, camera.fx, camera.fy, camera.fz, grand.view, grand.ex, grand.ey, grand.ez, twinWithin());
    else seenWays(ways, starCount, camera.fx, camera.fy, camera.fz, Math.cos(Math.atan(Math.hypot(w / 2, h / 2) / focal) + 0.001), 0, 0, 0, 2);
    const now: FarStars = { state, pixels, w, h, camera, focal, chosen, black, fromSet, skyOn, sky, twinkle, gasTwinkle, along, picked, white, nightInk, seen: ways.seen, left: 1 - crowd };
    for (let word = 0; word < ways.seen.length; word += 16) skyDrawn = someStars(now, word, Math.min(ways.seen.length, word + 16), skyDrawn);
  }
  yield;
  // NIGHT SKY: and the very many faint ones behind them, thick along the river.
  if (along > 0 && skyOn && !starless && !shut && crowd < 1) {
    for (let s = 0; s < STAR_HEAT.length; s += 1) heatDyes[s] = dye(palette, STAR_HEAT[s]);
    const seen = looking();
    if (seen !== null) starInks(seen, palette, heatDyes);
    drawField(pixels, w, h, gcam, { seed: portrait?.field?.seed ?? 0, share: (1 - crowd) * along * Math.min(1, (num(values, 'stars') / SKY_KNOB_ONE) * starDepth(state.dial)), keep: state.gov.night, sky: skyAsked.times, through: (x, y, z) => depthAt(sky as Sky, x, y, z), inkOf: (heat) => heatDyes[STAR_HEAT_OF[Math.floor(heat * STAR_HEAT_OF.length)]], black });
  }
  for (let n = 0; galaxy <= 0 && n < starCount; n += 1) {
    const lit = skyOn ? lightOf(sky, n) : 1;
    if (lit <= 0) continue;
    let x = state.stars[n * 3], y = state.stars[n * 3 + 1], z = state.stars[n * 3 + 2];
    if (grand.on) {
      imageOf(x, y, z);
      [x, y, z] = [bent.x, bent.y, bent.z];
    }
    const depth = x * camera.fx + y * camera.fy + z * camera.fz;
    if (depth < 0.05) continue;
    const sx = w / 2 + ((x * camera.rx + y * camera.ry + z * camera.rz) / depth) * focal;
    const sy = h / 2 - ((x * camera.ux + y * camera.uy + z * camera.uz) / depth) * focal;
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
    if (skyOn && (skyDrawn += 1) > FARSKY.most) continue;
    const tone = state.starTone[n];
    const flicker = (1 - twinkle * 0.7 * (0.5 + 0.5 * Math.sin((state.t + state.heldT) * (3 + tone * 7) + tone * 40))) * lit * (gasTwinkle > 0 ? gasTwinkleOf(throughOf(sky as Sky, n) * gasTwinkle, n, state.t + state.heldT) : 1);
    const base = chosen === 'sky' ? (tone < 0.8 ? white : dye(palette, SUN_HEAT[Math.floor(tone * 37) % SUN_HEAT.length])) : fromSet(tone);
    pixels[Math.floor(sy) * w + Math.floor(sx)] = overPage(black, base, (0.15 + 0.4 * ((tone * 13) % 1)) * flicker);
  }

  if (crowd > 0) drawCrowd(state, pixels, w, h, camera, palette, farGround, crowd);

  if (portrait?.clouds === undefined || rush) drawNebulae(state, values, pixels, palette, rush);

  // MOMENTS (`./moments.ts`): over the clouds, under the systems. MOMENTS 0 has none, nor has a galaxy with no suns.
  if (num(values, 'moments') > 0 && !starless && !shut) {
    const bySky = chosen === 'sky';
    const blue = dye(palette, 'light-blue');
    drawMoments(state.moments, camera, w, h, pixels, state.stars, {
      streak: (tone) => (bySky ? mix(white, blue, 0.15) : fromSet(tone)),
      comet: (tone) => (bySky ? mix(blue, white, 0.35) : fromSet(tone)),
      star: (n) => {
        const tone = state.starTone[n];
        return bySky ? dye(palette, STAR_HEAT[STAR_HEAT_OF[Math.floor(((tone * 7.31) % 1) * STAR_HEAT_OF.length)]]) : fromSet(tone);
      },
      lit: (n) => !skyOn || lightOf(sky, n) > 0,
      white,
    });
  }
  return { galaxy, grandHole, from, holed, drawWhole, shut, hearth, cloudsLeft, crowd };
}
/** What the picture has so far: everything the stages up to this one hand on. */
export type DrawBehind = OpenFrame & Made<typeof drawBehind>;
