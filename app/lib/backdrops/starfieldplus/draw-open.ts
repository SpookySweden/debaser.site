/* OMEGA's picture, 1: the colours, the camera and the sizes every later part reads. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { type EngineEnv, type Palette, dye, mix, pixel, wheel } from '../engine';
import type { Values } from '../knobs';
import { quietSuns } from './body';
import { TERRAIN } from './terrain';
import { gasOnly, knotOf, reachRatio, systemLeast, waveOf } from './portrait';
import { nearly } from './near-ways';
import { LAND } from '../fly-the-land';
import { ownInk } from './own-ink';
import { bareInk, rockOf, trueInk } from './true-colour';
import { SEEING, looking, sunInk, worldInk, worldWarm } from '../seeing/looking';
import { warmthAt } from '../cyclical/variety';
import { coreOf } from './skydial';
import { STAGES, STAGE_FAR } from './stages';
import { wildAt } from './mix';
import { SUN_FACE } from './sun-face-switch';
import { placeOnOrbit } from './universe';
import { isBanded } from './edits';
import { gone } from './loose';
import type { ListHoles } from './draw-holes';
import { at, clumpOf, farCells, farPick, hider, hiderWhere, moonPick, pairPick, scratch } from './draw-lists';
import { PLANET_DYES, SETS, SUN_HEAT, shareOf } from './draw-marks';
import { heldCells, heldNo, moonHold } from './draw-orbits';
import { LIMB_FROM, pulledBack } from './framing';
import { hearSpace } from './hear';
import { AGE_COOL } from './new-stars';
import { DWARF } from './powers';
import { heatSeen } from './sun-now';
import { heatBySun, heatShown } from './terrain/by-sun';
import { BY_SUN } from './terrain/by-sun-switch';
import { FAR, GLOW_SWELL, REPEAT, type StarState, TOP_SPEED, num, orbitTime, sunOn, warpOf } from './state';
import { nearGround } from './step-ground';
import { NO_MOON, STRETCH_HUNG, galaxyCamera, projectNear, readableIn, sizeOf, starsOf, stretched } from './whereabouts';
import { PAGE } from './on-page';

/** The colours, the camera and the sizes of this picture. */
export function openFrame(state: StarState, values: Values, pixels: Uint32Array, palette: Palette, env?: EngineEnv) {
  const { w, h } = state;
  // G1 THE STAR GULF: the galaxy's own layers from the galaxy camera (`galaxyCamera`), then the systems in one frame `gearG`
  // (STARS) times the galaxy, every system at today's size in it: round the followed sun in its ruler (the camera's own
  // numbers), round the camera in the galaxy's. So a near plane, a reach or a size in the frame means what it means today, in
  // either ruler, and the picture is the same from both. Gear off: one camera, gearG 1, dot for dot.
  const realCamera = state.camera;
  const gcam = galaxyCamera(state);
  const gearG = state.ruler.of >= 0 ? state.ruler.g : starsOf(state);
  const camera = gcam;
  state.camera = gcam;
  pixels.fill(0);
  hearSpace(state, values);
  // SKY SOUND hears nothing until the sky over the followed planet's horizon is drawn below (out of the air: silence).
  state.hear.air = 0;
  state.hear.wind = 0;
  state.hear.storm = 0;
  const black = pixel(0, 0, 0);
  // MIX (Luke, 2026-12-11: "also yes make colours mix the default", OMEGA's): the suns and planets (and a sun's own light: its
  // glow, its flashes, the dust it lights) as SKY has them; everything else (the galaxy's band and grains, nebulae, far stars,
  // moments, sparks, the hole's light) as RAINBOW.
  // FOUR WAYS OF SEEING: a layer has its own inks, whatever COLOURS says.
  const layer = looking();
  const picked = layer === null ? (values.colours as string) : 'sky';
  const chosen = picked === 'mix' ? 'rainbow' : picked;
  const bodies = picked === 'mix' ? 'sky' : picked;
  const set = chosen === 'rainbow' || chosen === 'sky' ? null : (SETS[chosen] ?? SETS.white).map((name) => dye(palette, name));
  const fromSet = (tone: number) => (set === null ? wheel(tone) : set[Math.floor(tone * set.length) % set.length]);
  // R3: an aged galaxy's suns are cooler (undefined age: 1, the heat as it always was).
  const cool = 1 - AGE_COOL * (state.age ?? 0);
  // MIX's RAINBOW SYSTEMS (`./mix.ts`): one system in 50 keeps rainbow suns and planets. A sun or planet is asked with its
  // system's number `k`; without one it is SKY's.
  const skyFor = (k: number | undefined) => bodies === 'sky' && !(picked === 'mix' && k !== undefined && k >= 0 && k < state.systems.length && wildAt(state, state.systems[k]));
  // SUNS UP CLOSE: in NATURAL too, one system in 50 keeps the colours of the universe before.
  const strange = (k: number | undefined): boolean => SUN_FACE.on && layer === 'natural' && k !== undefined && k >= 0 && k < state.systems.length && wildAt(state, state.systems[k]);
  const sunColour = (heat: number, tone: number, k?: number) => (strange(k) ? fromSet(tone) : layer !== null ? sunInk(layer, palette, heat * cool) : skyFor(k) ? dye(palette, SUN_HEAT[Math.min(SUN_HEAT.length - 1, Math.floor(heat * cool * SUN_HEAT.length))]) : fromSet(tone));
  // (`a`: how far from its sun, where it is known: HEAT goes by it, a moon's by its planet's.)
  const planetColour = (tone: number, k?: number, a?: number) => (layer === 'heat' && a !== undefined && k !== undefined && k >= 0 && k < state.systems.length ? worldWarm(palette, warmthAt(state.systems[k].heat, state.systems[k].radius, a)) : layer !== null && layer !== 'natural' ? worldInk(layer, palette, tone) : skyFor(k) ? dye(palette, PLANET_DYES[Math.floor(tone * PLANET_DYES.length) % PLANET_DYES.length]) : fromSet(tone));
  // WORLDS BY THEIR SUN (`terrain/by-sun.ts`): how hot system `k`'s sun is as it is drawn now; null with that off, and where a sun's colour is not its heat's (a chosen set, another layer).
  const heatOver = (k: number): number | null => (!BY_SUN.on || (layer !== null && layer !== 'natural') || (layer === null && !skyFor(k)) ? null : state.sb.how[k] === DWARF ? heatShown(0.75) : heatShown(heatSeen(state, k, state.systems[k].heat) * cool));
  /** Planet `p` of system `k`'s own colour: its rock's, by its causes (with WORLDS BY THEIR SUN); else the one it was dealt. */
  const ownColour = (k: number, p: number): number => {
    const planet = state.systems[k].planets[p];
    return (BY_SUN.on && !isBanded(planet) && heatOver(k) !== null ? rockOf(state.terrain, state.systems, k, p, palette) : null) ?? planetColour(planet.tone, k, planet.a);
  };
  // TRUE COLOUR (`./true-colour.ts`): a planet whose land TERRAIN draws close up is its land's hue from afar too.
  const landed = chosen !== 'white' && (state.features.terrain || TERRAIN.on);
  const planetInk = (k: number, p: number): number => {
    const planet = state.systems[k].planets[p];
    if (SEEING.layer === 'heat') return worldWarm(palette, warmthAt(state.systems[k].heat, state.systems[k].radius, planet.a));
    const own = ownColour(k, p);
    if (!landed || isBanded(planet) || SEEING.layer === 'gases') return own;
    const heat = state.systems[k].heat;
    const under = heatBySun(heatOver(k) ?? undefined) ?? null;
    const far = trueInk(state.terrain, state.systems, k, p, palette, own, sunColour(heat, (heat * 7.3) % 1, k), under);
    const seen = SEEING.layer === 'natural' && (nearly('colour') || LAND.hand !== null) ? ownInk(state, k, p, far) : far;
    // (What grows there not all grown yet: so much of it over the bare world's own.)
    const grown = state.terrain.alive?.(k, p);
    return grown === undefined || grown.share >= 1 ? seen : mix(bareInk(state.terrain, state.systems, k, p, palette, own, sunColour(heat, (heat * 7.3) % 1, k), under, grown.bears), seen, grown.share);
  };
  const white = dye(palette, 'white');
  const size = sizeOf(state, values);
  state.drawnSize = size;
  // READABLE AT TRUE SIZE (RT2): with the true sun on, and only then.
  const readable = readableIn(state);
  moonHold.is = readable;
  if (readable) {
    if (heldCells.is.length < w * h) heldCells.is = new Uint32Array(w * h);
    heldNo.is = (heldNo.is + 1) >>> 0 || 1;
  }
  STRETCH_HUNG.planet = null;
  const orbitsShown = num(values, 'orbits') / 100;
  const glow = (num(values, 'glow') / 100) * (1 + GLOW_SWELL * state.swell) * (layer === 'gases' ? 0.25 : 1);
  const twinkle = num(values, 'twinkle') / 100;
  const warp = warpOf(state.hyper);
  const focal = camera.focal;
  const rush = state.rushing;
  // In RUSH the cosmos repeats, so nothing farther than half a repeat is drawn (it fades in before that).
  const span = state.span;
  const far = rush ? REPEAT / 2 : FAR * span;
  // THE FAR STAGES (R1201-11, `./stages.ts`): out of RUSH a system is drawn on past `far`, as a halo, a spark, a distant star,
  // out to STAGE_FAR. Everything else (black holes, what POWERS added) stops at `far` as before.
  const staged = STAGES.on;
  // R12: from outside, the far edge moves out past the far end, and no system is drawn fainter than `least` of its colour.
  const { portrait } = state;
  const risen = portrait === null || rush ? 0 : waveOf(state.outer.p);
  // (Not yet at all, however a sum is rounded.)
  const wave = risen < 1e-6 ? 0 : risen;
  const reach = portrait === null || wave <= 0 ? span : reachRatio(portrait, wave, focal, span);
  const least = systemLeast(wave);
  // (One with no sun lit yet: its gas, with no bright heart.)
  const gas = portrait !== null && wave > 0 && gasOnly(Math.round(num(values, 'systems')), coreOf(state.systems), state.age); // SKY: the lit share is of the galaxy's own suns
  // (Its knot goes as the view rises, as the GRAND look of its hole does below: put out at once, the heart dropped from 14.9
  // cells to 3.4 and its rings went in one frame. Luke, 2026-12-12: "i need the scale to be entirely retained".)
  if (portrait !== null) state.heartKnot = knotOf(portrait, camera, wave) * (gas ? 1 - wave : 1);
  const farSys = rush || !staged ? far : STAGE_FAR * reach;
  const still = env?.still === true;
  // The far stages fade toward the ground the empty sky is painted (a theme's tinted desk), so the faintest stays in sight on it.
  const farGround = env?.ground ?? black;
  PAGE.on = PAGE.rule && state.features.omega;
  PAGE.ink = PAGE.on ? farGround : 0;
  // Where the windows are: no storm's name is written over one.
  const solids = env?.solids ?? [];
  farCells.count = 0;
  // C8, INSIDE AN UNLIT GALAXY (COSMOLOGY.md; OMEGA only): `starless` draws no sun, planet, ring or moon, but a small dim clump of
  // gas where each sun will be (the blueprint); `heart` (0 to 1) is the share of its full radius the giant hole is drawn and bends
  // the sky at: 0 before its well locks (none at all), 0.12 by the end of the rush, 1 once grown. Both missing: as it was.
  const starless = state.features.omega && values.starless === true;
  const heartShare = state.features.omega ? shareOf(values, 'heart') : 1;
  const clumpInk = starless ? clumpOf(farGround) : black;
  // How strongly things streak: a warp jump, or the speed of a rush; and how long the streaks are (WARP).
  const streak = Math.max(warp, rush ? Math.min(1, Math.abs(state.velocity) / TOP_SPEED) * 0.9 : 0);
  // WARP 0: no streaks, but a warp jump always streaks a little.
  const trail = Math.max((num(values, 'warp') / 100) * 8, warp * 3);
  return {
    state, values, pixels, palette, w, h, realCamera, gcam, gearG, camera, black, picked, chosen, fromSet, cool, skyFor, layer, sunColour, planetColour,
    planetInk, heatOver, ownColour, white, size, readable, orbitsShown, glow, twinkle, focal, rush, far, staged, portrait, wave, reach, least, gas, farSys, still,
    farGround, solids, starless, heartShare, clumpInk, streak, trail,
  };
}
/** What the picture has so far: everything the stages up to this one hand on. */
export type OpenFrame = ReturnType<typeof openFrame>;

/** What the systems are drawn by: how many, which is visited, how near the ground. */
export function openSystems(f: ListHoles) {
  const { state, values, w, h, realCamera, camera, size, rush, staged, portrait, wave, still } = f;
  // The systems: what is near enough and in front is worked out, its orbits dotted in, its bodies listed to be drawn in depth order.
  const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
  const most = Math.round(num(values, 'planets'));
  const moons = values.moons === true;
  const drawn = 0;
  scratch.two.fill(0);
  const systemsInView = 0;
  const bodiesInView = 0;
  const s = scratch;
  const visiting = state.visit === null ? -1 : state.visit.system;
  const followedPlanet = state.visit === null ? -1 : state.visit.planet;
  // TERRAIN H2: the terrain camera, while it holds the view (`features.terrain` only).
  const terrainNow = state.visit !== null && state.visit.terrain !== undefined ? state.visit.terrain : null;
  // Near the ground the orbits' dots and the glow go (1 everywhere else, so everything is as it was).
  const airy = nearGround(state);
  // The PULL-BACK's bracket round the sun followed (NEVER LOST): where that sun is on the screen, NaN while it is not drawn.
  // It goes as a galaxy's far stars come: from outside it would be as big as the galaxy.
  const bracket = state.visit?.spot !== undefined ? 0 : pulledBack(state.visit, true) * (1 - wave);
  // RIPPLE: the body followed is picked a rung by where the zoom is going (its size there: `ahead` times its size now), and
  // the planet followed by how many radii off it is (`followedAway`; Infinity: none).
  const ahead = state.visit === null ? 1 : state.visit.shown / state.visit.zoom;
  // The far stages' RIPPLE: zoomed onto a system (not under reduced motion), a far system's look follows its size from the
  // middle of the screen out, so a roll's hand-overs spread as a ring (`stageSize`).
  const stageDt = state.clock - state.stageAt;
  state.stageAt = state.clock;
  const stageWatching = staged && state.visit !== null && !still;
  const halfDiagonal = Math.hypot(w / 2, h / 2);
  // SECTION 24: the room the arrival framing uses (visitDistance's own: the bare patch of desk, else the view's half), a world's moons at 0.8 of it (RT3's zoomMoons).
  const gearRoom = Math.max(8, Number.isNaN(state.aim.r) ? Math.min(w, h) / 2 : state.aim.r);
  const gearFrameMoons = gearRoom * 0.8;
  const followedAway = Infinity;
  const bracketX = Number.NaN;
  const bracketY = Number.NaN;
  state.pickX.fill(Number.NaN);
  farPick.n = 0;
  pairPick.n = 0;
  moonPick.n = 0;
  state.sunR = 0;
  const sb = state.sb;
  // THE 7a SWEEP, B9: the planet followed, as a ball, where this drawing puts it (none in RUSH, whose repeats move it).
  hider.r = 0;
  if (state.visit !== null && !rush && state.visit.planet >= 0 && state.visit.planet < most && sunOn(state, state.visit.system, count) && !gone(sb, state.visit.system)) {
    const vs = state.systems[state.visit.system];
    placeOnOrbit(vs.planets[state.visit.planet], orbitTime(state, state.visit.system), at);
    const k3 = state.visit.system * 3;
    stretched(state, vs, vs.planets[state.visit.planet], vs.x + sb.off[k3], vs.y + sb.off[k3 + 1], vs.z + sb.off[k3 + 2], at, NO_MOON, hider);
    hider.r = vs.planets[state.visit.planet].radius * size;
    hider.depth = projectNear(realCamera, hider.x, hider.y, hider.z, w, h, hiderWhere).depth;
    // Only within LIMB_FROM radii, where it is drawn at the true size of its ball. Farther out it is drawn bigger than its
    // moons' rails (the SIZE knob swells the planets, not the orbits), so a ball that size would hide them all: the old order.
    const off = Math.hypot(hider.x - realCamera.x, hider.y - realCamera.y, hider.z - realCamera.z);
    if (off >= hider.r * LIMB_FROM) hider.r = 0;
    // TERRAIN H2: through the terrain camera it is put down as far off as its middle is (below), whichever way that lies:
    // what is past its horizon goes down before that. (By its middle's depth, a moon was drawn over the sea.)
    hider.horizon = terrainNow === null ? 0 : Math.sqrt(Math.max(0, off * off - hider.r * hider.r));
    if (terrainNow !== null) hider.depth = off;
  }
  const quiet = portrait === null || rush ? null : quietSuns(state.systems, sb.off, count, camera, visiting);
  return {
    count, most, moons, drawn, systemsInView, bodiesInView, s, visiting, followedPlanet, terrainNow, airy, bracket, ahead, stageDt,
    stageWatching, halfDiagonal, gearRoom, gearFrameMoons, followedAway, bracketX, bracketY, sb, quiet,
  };
}
/** What the picture has so far: everything the stages up to this one hand on. */
export type OpenSystems = ListHoles & ReturnType<typeof openSystems>;
