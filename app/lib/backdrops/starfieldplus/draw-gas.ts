/* OMEGA's picture, 4: the great clouds, the near wisps, the novas in them, the heart's veils, an unlit galaxy's gas. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import type { Made } from '../shared/slices';
import { mix, pixel } from '../engine';
import { BLOOM, bloomStart } from './bloom';
import { ARRIVE_AT, GRAND_PLANE, bendPoint, grand, skyX, skyY, skyZ, spot as bent } from './grand';
import type { Portrait } from './portrait';
import { cloudLightAt, cloudsAt, drawClouds, drawWisps, noGas, wispInk } from './nebulae';
import { drawNebulae, goingTo, NEBULAE } from './nebula/live';
import { eyeOf } from '../seeing/layers';
import { WISPS, type Wisps, makeWisps, nearGas, stepWisps } from './wisps';
import { UNLIT, type UnlitGas, gulfOf as unlitGulf, heatOf, newUnlitGas, ringOf, rippleOf as wellRipple, speedAt, stepUnlit } from './unlitgas';
import { HEARTGAS } from './heartgas';
import { darkOf } from './hole-far';
import { newDeadSuns, withShells } from './deadshells';
import { type Hush as VeilHush, drawVeils, newVeils, stepVeils } from './heartveil';
import { GASLIGHT, type Nova, type Shell, newNovas, shellsOf, startNova, stepNovas } from './gaslight';
import { newWake, stepWake } from './gasflow';
import { cloudsFactor, shedOf, wispPlaces } from './skydial';
import { farCell } from './stages';
import { SEEING, looking } from '../seeing/looking';
import { type Camera, MOST_SYSTEMS, NEAR_PLANE, type Projected, project } from './universe';
import { gone } from './loose';
import { DWARF } from './powers';
import { farNow, holeOff, nightOf } from './faraway';
import { BLOOM_DOTS, farCells } from './draw-lists';
import { NO_CLOUDS, glowOver, shareOf } from './draw-marks';
import type { OpenSystems } from './draw-open';
import { putBack } from './hearth';
import { POSTS } from './posts';
import { ARMS } from './arms';
import { bandNow } from './sky-band';
import { AGE_DWARFS, ageDraw } from './new-stars';
import { type StarState, sunOn, gasTime, ownTime } from './state';
import { heatSeen, livedBy, sunHere } from './sun-now';

/**
 * The near wisps of the galaxy drawn (one sky's at a time: a new portrait, or a new sky of the same galaxy, starts them again, so
 * two skies of one galaxy never share them), and the clock they were stepped at.
 */
const wispsHeld = { portrait: null as Portrait | null, sky: null as StarState | null, wisps: null as Wisps | null };
/** The near wisps of the galaxy last drawn (read by `Temp/check-omega-world-clock.cjs`). */
export const wispsNow = (): Wisps | null => wispsHeld.wisps;
const wispClock = { at: 0, gas: 0, /** Which picture of four this is. */ turn: 0 };
/** The gas's time and the camera's place when its wake was last looked at. */
const wakeAt = { gas: Number.NaN, x: 0, y: 0, z: 0 };
/** LIVING SKY: the shells round this galaxy's dead suns, joined to its clouds (`./deadshells.ts`). */
export const deadSuns = newDeadSuns();
/**
 * LIVING SKY part 8: what the heart of a lit galaxy draws in (`./heartveil.ts`): the near wisps streaming round it, in the hot
 * disc's own plane and way, each seen past the hole where the hole bends it.
 */
export const heartVeils = newVeils();
const DISC_WAY = [GRAND_PLANE.NX, GRAND_PLANE.NY, GRAND_PLANE.NZ] as const;
const veilAt: Projected = { sx: 0, sy: 0, depth: 0 };
/** Steps and draws the veils, and says where the still wisps go quiet (null: no heart here). */
function drawHeartVeils(state: StarState, pixels: Uint32Array, w: number, h: number, camera: Camera, wisps: Wisps, look: { seed: number; clock: number; gas: number; still: boolean; ground: number; white: number }): VeilHush | null {
  const heart = state.holes.find((hole) => hole.giant === true);
  if (heart === undefined) return null;
  stepVeils(heartVeils, { heart, wisps, seed: look.seed, normal: DISC_WAY, clock: look.clock, gas: look.gas, still: look.still, share: look.still ? 1 : state.care.share });
  drawVeils(heartVeils, {
    ground: look.ground,
    white: look.white,
    see: (x, y, z, out) => {
      project(camera, x, y, z, w, h, veilAt);
      if (veilAt.depth < NEAR_PLANE) return false;
      const bends = grand.on && bendPoint(camera, x, y, z, w, h);
      out.sx = bends ? bent.x : veilAt.sx;
      out.sy = bends ? bent.y : veilAt.sy;
      return true;
    },
    put: (x, y, colour) => farCell(farCells, pixels, w, h, x, y, colour),
  });
  return heartVeils.hush;
}
/**
 * C8 part 2 (COSMOLOGY.md, INSIDE AN UNLIT GALAXY): the gas falling toward a heart that has no suns yet (`./unlitgas.ts` moves it): places of gas
 * along three to five lanes, the nearest streaming round and down as `heartgas.ts` has them, the well's one ripple, and the lanes shown by
 * the far stars they bend. One galaxy's at a time. Cells only (farCell), under the bodies, nothing allocated a frame.
 */
const unlitHeld = { sky: null as StarState | null, gas: null as UnlitGas | null, seed: -1, at: 0, own: 0 };
const unlitA: Projected = { sx: 0, sy: 0, depth: 0 };
const unlitB: Projected = { sx: 0, sy: 0, depth: 0 };
const unlitC: Projected = { sx: 0, sy: 0, depth: 0 };
/** The cool blue of far gas and the white-hot of the ring, mixed by heat (0 to 1) and dimmed by `level`. */
const gasInk = (heat: number, level: number): number => {
  const k = Math.max(0, Math.min(1, heat));
  const r = 70 + 185 * k;
  const g = 110 + 135 * k;
  const b = 230 - 10 * k;
  const l = Math.max(0, Math.min(1, level));
  return pixel(Math.round(r * l), Math.round(g * l), Math.round(b * l));
};
/** What the last picture drew (read by `Temp/check-omega-unlit-gas.cjs`). */
/** The check's switch: the gas off, the same view (the picture beside it that shows what the gas adds). */
export const unlitOff = { on: false };
export const unlitSeen = { phase: 'groove' as 'groove' | 'rush' | 'seed', places: 0, streams: 0, lanes: 0, ring: 0, speed: 0, cells: 0, fallen: 0 };
/**
 * From this many cells across its half on, an unlit galaxy's gas is drawn as from close by; under it everything of it that is so many CELLS (how far a lane's
 * two rows of stars stand off it, how long a run is) goes with its size on the screen. Before, a lane seen from far off was as broad as it was long, two dead
 * straight edges and all (Luke stands there now through the dark: `../cyclical/opening-inside.ts`): from there it is a soft arm, thick by the middle, thinner outward and to its sides.
 */
export const UNLIT_NEAR = 150;
/** A star of a lane's own luck, 0 to 1: always the same. */
const laneLuck = (n: number, m: number): number => {
  let t = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(m + 1, 0x85ebca6b);
  t = Math.imul(t ^ (t >>> 15), 0xc2b2ae35);
  return ((t ^ (t >>> 13)) >>> 0) / 4294967296;
};
function drawUnlitGas(state: StarState, pixels: Uint32Array, w: number, h: number, camera: Camera, hole: { x: number; y: number; z: number; r: number }, share: number, clock: number, still: boolean, ground: number): void {
  const gulf = unlitGulf(hole.r);
  const reach = HEARTGAS.reach * gulf;
  project(camera, hole.x, hole.y, hole.z, w, h, unlitA);
  const half = (UNLIT.outTo * reach * camera.focal) / Math.max(NEAR_PLANE, unlitA.depth);
  const near = unlitA.depth < NEAR_PLANE ? 1 : Math.min(1, half / UNLIT_NEAR);
  const key = ((Math.imul(Math.round(hole.x), 73856093) ^ Math.imul(Math.round(hole.y), 19349663) ^ Math.imul(Math.round(hole.z), 83492791)) >>> 0) % 1000003;
  const own = ownTime(state);
  if (unlitHeld.sky !== state || unlitHeld.gas === null || unlitHeld.seed !== key) Object.assign(unlitHeld, { sky: state, gas: newUnlitGas(key, reach), seed: key, at: clock, own });
  const g = unlitHeld.gas as UnlitGas;
  const dt = still ? 0 : Math.max(0, Math.min(0.5, own - unlitHeld.own));
  const fell = still ? 0 : Math.max(-0.5, Math.min(0.5, clock - unlitHeld.at));
  unlitHeld.at = clock;
  unlitHeld.own = own;
  stepUnlit(g, { heart: hole, share, dt, gas: fell });
  const before = farCells.count;
  const top = reach / UNLIT.crossing;
  const rush = g.phase === 'rush';
  const ringWorld = ringOf(hole.r);
  let places = 0;
  // The places of gas: each a run of cells along its fall toward the heart (along its lane), cool blue at its outer end and white-hot at the
  // inner, the longer the faster it goes (a dot or two in the groove, up to 4 times its width in the rush).
  for (let i = 0; i < UNLIT.places; i += 1) {
    const p = g.list[i];
    project(camera, p.x, p.y, p.z, w, h, unlitA);
    if (unlitA.depth < NEAR_PLANE) continue;
    const v = speedAt(g.phase, g.rho[i], reach, g.lane[i] >= 0);
    const n = Math.max(1, Math.round((rush ? Math.round(3 + 11 * Math.min(1, v / (top * 4))) : g.phase === 'seed' ? 3 : 2) * near));
    places += 1;
    const heat0 = heatOf(g.rho[i], ringWorld);
    project(camera, p.x - g.dx[i] * 10, p.y - g.dy[i] * 10, p.z - g.dz[i] * 10, w, h, unlitB);
    const ux = unlitB.depth < NEAR_PLANE ? 0 : unlitB.sx - unlitA.sx;
    const uy = unlitB.depth < NEAR_PLANE ? 0 : unlitB.sy - unlitA.sy;
    const l = Math.hypot(ux, uy) || 1;
    for (let c = 0; c < n; c += 1) {
      const along = n > 1 ? c / (n - 1) : 0;
      farCell(farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 + (ux / l) * c), Math.round(unlitA.sy - 0.5 + (uy / l) * c), gasInk(Math.min(1, heat0 + 0.5 * along), (rush ? 0.7 : 0.5) + 0.4 * along));
    }
  }
  // The streamers (`heartgas.ts`): the nearest, each a dotted run along its way round and down, tinted by how near the ring it is.
  const sg = g.streams;
  let streams = 0;
  const longer = rush ? 1 + (UNLIT.streak - 1) * 0.5 : 1;
  for (let k = 0; k < HEARTGAS.most; k += 1) {
    if (!(sg.light[k] > 0)) continue;
    project(camera, sg.x[k], sg.y[k], sg.z[k], w, h, unlitA);
    if (unlitA.depth < NEAR_PLANE) continue;
    project(camera, sg.x[k] + sg.tx[k] * 10, sg.y[k] + sg.ty[k] * 10, sg.z[k] + sg.tz[k] * 10, w, h, unlitB);
    if (unlitB.depth < NEAR_PLANE) continue;
    const ux = unlitB.sx - unlitA.sx;
    const uy = unlitB.sy - unlitA.sy;
    const l = Math.hypot(ux, uy) || 1;
    const heat = heatOf(Math.hypot(sg.x[k] - hole.x, sg.y[k] - hole.y, sg.z[k] - hole.z), ringWorld);
    const n = Math.max(1, Math.round(sg.run[k] * longer * near));
    streams += 1;
    for (let c = 0; c < n; c += 1) farCell(farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 + (ux / l) * c), Math.round(unlitA.sy - 0.5 + (uy / l) * c), gasInk(Math.min(1, heat + 0.3 * (c / n)), 0.9 * Math.min(1, sg.light[k])));
  }
  // The lanes, shown by the far stars they bend: along each lane two rows of faint stars, pushed out from its axis (the more the nearer the heart),
  // so a lane reads as a band with clear ground between and the stars bunched along its edges.
  const flank = pixel(104, 134, 220);
  const SAMPLES = 90;
  for (let k = 0; k < g.laneCount; k += 1) {
    for (let side = -1; side <= 1; side += 2) {
      for (let j = 1; j <= SAMPLES; j += 1) {
        const at = (0.04 + 0.96 * (j / SAMPLES)) * UNLIT.outTo * reach;
        const lx = hole.x + side * g.lanes[k * 3] * at;
        const ly = hole.y + side * g.lanes[k * 3 + 1] * at;
        const lz = hole.z + side * g.lanes[k * 3 + 2] * at;
        project(camera, lx, ly, lz, w, h, unlitA);
        if (unlitA.depth < NEAR_PLANE) continue;
        project(camera, lx + g.lanes[k * 3] * 10, ly + g.lanes[k * 3 + 1] * 10, lz + g.lanes[k * 3 + 2] * 10, w, h, unlitC);
        if (unlitC.depth < NEAR_PLANE) continue;
        const ux = unlitC.sx - unlitA.sx;
        const uy = unlitC.sy - unlitA.sy;
        const l = Math.hypot(ux, uy) || 1;
        const off = 2 + 7 * Math.exp(-at / reach) + 1.2 * Math.sin(j * 1.9 + k * 2.3);
        const out = j / SAMPLES;
        for (let row = -1; row <= 1; row += 2) {
          const lane = k * 4 + (side + 1) + (row + 1) / 2;
          // (From far off: fewer of them the farther out, each its own way off the axis, most of them close to it, and fainter outward.)
          if (near < 1 && laneLuck(lane, j) >= near + (1 - near) * Math.min(1, (0.9 * half) / SAMPLES) * (1 - out) ** 0.8) continue;
          const stray = near < 1 ? (1 - near) * half * 0.16 * laneLuck(lane, j + 1000) * laneLuck(lane, j + 2000) * (1.3 - out) : 0;
          const by = row * (off * near + stray);
          farCell(farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 - (uy / l) * by), Math.round(unlitA.sy - 0.5 + (ux / l) * by), near < 1 ? mix(ground, flank, near + (1 - near) * (1 - 0.7 * out)) : flank);
        }
      }
    }
  }
  // The well: a ring 1.6 times the hole's full radius snaps in and one ripple runs out through the gas.
  const rip = wellRipple(g, hole.r);
  let ring = 0;
  if (rip !== null) {
    project(camera, hole.x, hole.y, hole.z, w, h, unlitA);
    if (unlitA.depth > NEAR_PLANE) {
      const rc = (rip.radius * camera.focal) / unlitA.depth;
      const n = Math.max(12, Math.min(260, Math.round(rc * 2.2)));
      const level = g.ripple < 0.4 ? 1 : rip.left;
      const ink = gasInk(1, 0.35 + 0.65 * level);
      for (let c = 0; c < n; c += 1) {
        const a = (c / n) * Math.PI * 2;
        farCell(farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 + Math.cos(a) * rc), Math.round(unlitA.sy - 0.5 + Math.sin(a) * rc), ink);
      }
      ring = rc;
    }
  }
  unlitSeen.phase = g.phase;
  unlitSeen.places = places;
  unlitSeen.streams = streams;
  unlitSeen.lanes = g.laneCount;
  unlitSeen.ring = ring;
  unlitSeen.speed = g.speed;
  unlitSeen.cells = farCells.count - before;
  unlitSeen.fallen = sg.fallen;
}
const WISP_FIELD = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
function wispsFor(portrait: Portrait, seed: number, sky: StarState): Wisps {
  if (wispsHeld.portrait !== portrait || wispsHeld.sky !== sky || wispsHeld.wisps === null) Object.assign(wispsHeld, { portrait, sky, wisps: makeWisps(seed, WISPS.most) });
  return wispsHeld.wisps as Wisps;
}
/**
 * LIVING SKY part 6: the novas lighting a galaxy's gas (`./gaslight.ts`: a shell over 9 s, an afterglow over a minute), and part 7's wake (`./gasflow.ts`), one
 * sky's at a time (as the wisps), and those blown since the last picture (started there, where the sun's colour is known; each
 * with its sky, so one blown in another sky is never started in this one).
 */
const novasHeld = { portrait: null as Portrait | null, sky: null as StarState | null, novas: newNovas(), at: 0, flow: { wake: newWake(), moving: false }, blown: [] as { x: number; y: number; z: number; k: number; sky: StarState }[] };
/** Which sun each nova was, and the layer (FOUR WAYS OF SEEING) their colours were made in: another layer, and they are made again. */
const novaOf = new WeakMap<Nova, number>();
let novasIn: string = 'off';
/** The shells the wisps are handed each picture (kept, so none is made a picture). */
const wispShells: Shell[] = [];
/** (Read by `Temp/check-omega-gaslight-real.cjs`.) */
export const NOVAS_IN_GAS = novasHeld;
export function novaInGas(state: StarState, k: number): void {
  if (state.portrait?.clouds === undefined || novasHeld.blown.length >= GASLIGHT.kept) return;
  const s = state.systems[k];
  novasHeld.blown.push({ x: s.x + state.sb.off[k * 3], y: s.y + state.sb.off[k * 3 + 1], z: s.z + state.sb.off[k * 3 + 2], k, sky: state });
}

/** GALAXY ARMS: the clouds come and go by their light and by what they hide, `left` of both, as the arms' own do, and not by holes in them (`putBack`). */
function comeEvenly(pixels: Uint32Array, bare: Uint32Array, left: number, ground: number): void {
  const t = Math.round(left * 256), o = 256 - t;
  for (let i = 0; i < pixels.length; i += 1) {
    if (pixels[i] === bare[i]) continue;
    const a = pixels[i] === 0 ? ground : pixels[i], b = bare[i] === 0 ? ground : bare[i];
    const ink = ((((a & 0xff00ff) * t + (b & 0xff00ff) * o) >>> 8) & 0xff00ff) | ((((a & 0xff00) * t + (b & 0xff00) * o) >>> 8) & 0xff00);
    pixels[i] = ink === (ground & 0xffffff) ? 0 : ink | 0xff000000;
  }
}
/** A picture kept for a moment (one buffer, used again). */
let kept = new Uint32Array(0);
const copyOf = (pixels: Uint32Array): Uint32Array => {
  if (kept.length !== pixels.length) kept = new Uint32Array(pixels.length);
  kept.set(pixels);
  return kept;
};
/** NIGHT SKY (`./faraway.ts`): the camera as far from a hole as the hole is drawn, for what is drawn round it. */
const awayFrom = (hole: { x: number; y: number; z: number; r?: number; born?: number }, camera: Camera): Camera => {
  const by = holeOff(hole, camera);
  return by === 1 ? camera : { ...camera, x: hole.x + (camera.x - hole.x) * by, y: hole.y + (camera.y - hole.y) * by, z: hole.z + (camera.z - hole.z) * by };
};

/** The galaxy's gas, over its grains and under its systems. */
/** (The pauses: as `drawBehind`'s.) */
export function* drawGas(f: OpenSystems) {
  const {
    state, values, pixels, palette, w, h, camera, chosen, sunColour, white, glow, rush, portrait, wave, still, farGround, starless, heartShare,
    count, visiting, airy, sb,
  } = f;
  // OMEGA GRAND part 3: a galaxy's own nebulae, over its grains and under its systems.
  // LIVING SKY part 2: which it has, and how thick, come from the place (`cloudsAt`: the gas its galaxy has left), not a knob.
  // LIVING SKY part 9: the SKY dial says how many of them, and what the governor has shed (the flow, then a third of their samples).
  const shed = shedOf(state.gov.level);
  noGas();
  // ROUND EIGHT's ground step (skydial.ts GROUND_GOVERN): whether the terrain's camera was in the wide band this picture.
  const groundNear = false;
  const groundMs = -1;
  const unlit = () => {
    glowOver.is = false;
    return { groundNear, groundMs, blooming: false, clouded: false };
  };
  if (SEEING.layer === 'weight' && (portrait?.clouds === undefined || rush)) return unlit();
  const olden = portrait?.clouds === undefined ? NO_CLOUDS : cloudsAt(portrait.clouds, shareOf(values, 'gasShare'), shareOf(values, 'youngShare'), cloudsFactor(state.dial), portrait.moreClouds);
  glowOver.is = olden.length > 0 && !rush;
  // HEARTH: seen from outside, the galaxy's gas is the disc's own; the clouds one flies among go as it comes (what lies under them is put back).
  const left = f.hearth <= 0 ? 1 : f.cloudsLeft;
  const bare = left < 1 && left > 0 ? copyOf(pixels) : null;
  // (Gone, what keeps a state of its own goes on where nobody sees it: so it is there at once on the way back in.)
  if (left <= 0 && kept.length !== pixels.length) kept = new Uint32Array(pixels.length);
  const on = left > 0 ? pixels : kept;
  // NEBULAE (`./nebula/live.ts`, one switch): clouds made and lit by the suns that are there, in place of the old coloured ones.
  const layer = SEEING.layer === 'off' ? 'natural' : SEEING.layer;
  bandNow.arms = ARMS.on ? f.hearth : 0;
  const made = NEBULAE.on && SEEING.layer !== 'weight' && portrait?.clouds !== undefined && !rush && drawNebulae(state, on, w, h, camera, { to: goingTo(state.visit?.spot) ?? state.systems[visiting], left: state.visit !== null && state.visit.planet < 0 && state.visit.heart === undefined ? state.visit.zoom / state.visit.shown : 1, eye: eyeOf(layer, palette), inks: `${layer} ${farGround} ${palette.rose}`, ground: farGround, gone: left <= 0, expose: 1, now: performance.now() / 1000, still, night: nightOf(farNow.along) });
  const shown = made ? NO_CLOUDS : olden;
  if (portrait?.clouds !== undefined && !rush) {
    const colourOfSun = (k: number) => (k < 0 || sunHere(state, k)?.light === 0 || sunHere(state, k)?.state === 'ember' || !sunOn(state, k, count) || gone(sb, k) || sb.how[k] === DWARF ? 0 : sunColour(heatSeen(state, k, state.systems[k].heat), (state.systems[k].heat * 7.3) % 1));
    // LIVING SKY part 6: the novas in the gas step once a picture (a new galaxy starts them afresh), and those blown since the
    // last start here, in their sun's colour (motion off: no shell, the afterglow at once).
    if (novasHeld.portrait !== portrait || novasHeld.sky !== state) Object.assign(novasHeld, { portrait, sky: state, novas: newNovas(), at: state.t + state.heldT, flow: { wake: newWake(), moving: false } });
    const gasDt = Math.max(0, Math.min(0.25, state.t + state.heldT - novasHeld.at));
    stepNovas(novasHeld.novas, gasDt);
    // LIVING SKY part 7: the camera's last places, its wake in the gas (`./gasflow.ts`), once a picture; motion off, none.
    // (OMEGA, time stopped and the camera too: it stands as it is. A place is kept each second even where you hang still, and the air round you breathed with them.)
    const stands = state.features.omega === true && novasHeld.flow.wake.n > 0 && wakeAt.gas === gasTime(state) && wakeAt.x === camera.x && wakeAt.y === camera.y && wakeAt.z === camera.z;
    if (!stands) stepWake(novasHeld.flow.wake, camera.x, camera.y, camera.z, gasDt, !still);
    Object.assign(wakeAt, { gas: gasTime(state), x: camera.x, y: camera.y, z: camera.z });
    novasHeld.flow.moving = !still;
    novasHeld.at = state.t + state.heldT;
    for (const b of novasHeld.blown) if (b.sky === state) {
      startNova(novasHeld.novas, b.x, b.y, b.z, sunColour(state.systems[b.k].heat, (state.systems[b.k].heat * 7.3) % 1), !still);
      const born = [...novasHeld.novas.list, ...novasHeld.novas.waiting].find((nova) => nova.x === b.x && nova.y === b.y && nova.z === b.z);
      if (born !== undefined) novaOf.set(born, b.k);
    }
    if (novasIn !== SEEING.layer) {
      novasIn = SEEING.layer;
      for (const nova of [...novasHeld.novas.list, ...novasHeld.novas.waiting]) {
        const k = novaOf.get(nova);
        if (k !== undefined) nova.colour = sunColour(state.systems[k].heat, (state.systems[k].heat * 7.3) % 1);
      }
    }
    novasHeld.blown.length = 0;
    // (WEIGHT: no gas is lit, so none is worked out; but a sun blown up in it, and the shell going out, went on all the same.)
    if (SEEING.layer === 'weight') return unlit();
    // LIVING SKY: and the shells round the suns that have died of the galaxy's age (`./deadshells.ts`; not beside NEBULAE's clouds: they are the old clouds' own make. HOME, whose suns live by no book, has none at all then).
    // (SUNS LIVE AND DIE: the shells of those the book has put out are drawn close by with them, `draw-ends.ts`, and far off by NEBULAE.)
    const gassed = made || livedBy(state) !== null ? shown : state.features.omega === true && !starless ? withShells(deadSuns, shown, { systems: state.systems, count: MOST_SYSTEMS, drawOf: ageDraw, dwarfs: AGE_DWARFS, age: state.age, radius: portrait.radius, seed: portrait.field?.seed ?? 0 }) : shown;

    // (Motion off, a picture is the only one there will be: its gas is worked out whole for it, never kept from a view a little way off.)
    // (HEARTH: gone, they are not drawn.)
    if (!f.shut && left > 0) drawClouds(pixels, w, h, camera, gassed, { thick: 1, palette, colours: looking() === null ? chosen : SEEING.layer, ground: farGround, clock: still ? 0 : gasTime(state), own: still ? 0 : ownTime(state), keep: !still, fade: state.features.omega === true, owner: state, radius: portrait.radius, endCells: portrait.endCells, suns: state.systems, sunColour: colourOfSun, sun: colourOfSun(visiting) === 0 ? null : { ...state.systems[visiting], colour: colourOfSun(visiting) }, sky: grand.on ? { x: skyX, y: skyY, z: skyZ, hole: grand } : null, novas: novasHeld.novas, flow: shed.flow ? novasHeld.flow : null, samples: shed.samples, soft: made });
    yield;
    // LIVING SKY part 4: the near wisps, the gas you fly through (`./wisps.ts` moves them, `./nebulae.ts` draws them): over the
    // great clouds, under the systems. Where the field's gas is, plus half a great cloud's light; none from outside the galaxy.
    if (portrait.field !== undefined) {
      const field = portrait.field;
      const gasNow = shareOf(values, 'gasShare');
      const gasMost = field.gasMost ?? Infinity;
      const clock = ownTime(state);
      const gas = gasTime(state);
      const wisps = wispsFor(portrait, field.seed, state);
      yield;
      const heart = state.visit?.heart;
      const nearHeart = heart !== undefined && Math.hypot(heart.x - camera.x, heart.y - camera.y, heart.z - camera.z) < ARRIVE_AT * darkOf(heart);
      const look = { palette, colours: chosen, suns: state.systems, sunColour: colourOfSun };
      // (GALAXY ARMS, beside NEBULAE's clouds: no wisp is drawn, and all they do is light the slow veils of the galaxy's heart. Moved in every fourth picture, by the time that has gone by, it is the same to the eye.)
      wispClock.turn = (wispClock.turn + 1) % 4;
      const waits = ARMS.on && made && !still && !nearHeart && wisps.last !== null && wispClock.turn !== 0;
      if (!waits) stepWisps(wisps, {
        camera,
        dt: wisps.last === null ? 0 : clock - wispClock.at,
        drift: wisps.last === null ? 0 : gas - wispClock.gas,
        width: w,
        height: h,
        motion: !still,
        places: wispPlaces(state.dial),
        share: shed.wisps,
        // (Where the most gas the galaxy has anywhere, with the cloud's light there, is too little for a wisp, the place is not asked.)
        gasAt: nearGas((x, y, z) => {
          const light = 0.5 * cloudLightAt(shown, x, y, z);
          return gasMost * gasNow + light <= WISPS.floor ? light : field.at(x, y, z, WISP_FIELD, 'gas').gas * gasNow + light;
        }),
        inkAt: (x, y, z) => wispInk(shown, x, y, z, look),
        ...(nearHeart ? { most: 24 } : {}),
        // LIVING SKY part 6: a nova's shell crossing a wisp brightens it and carries it outward.
        shells: shellsOf(novasHeld.novas, wispShells),
      });
      if (!waits) Object.assign(wispClock, { at: clock, gas });
      yield;
      // LIVING SKY part 8: round the galaxy's heart the near wisps stream instead of drifting (an unlit galaxy has its own: below).
      const hush = state.features.omega === true && !starless ? drawHeartVeils(state, on, w, h, camera, wisps, { seed: field.seed, clock, gas, still, ground: farGround, white }) : null;
      // (Not beside NEBULAE's clouds: with none of the old ones to light them they were flat dotted discs, and the new ones are the gas you fly through.)
      if (!made && !f.shut && left > 0) drawWisps(pixels, w, h, camera, wisps, { ground: farGround, clock: still ? 0 : gas, hush });
    }
    if (bare !== null && ARMS.on) comeEvenly(pixels, bare, left, farGround);
    else if (bare !== null) putBack(pixels, bare, w, left);
  }
  // C8 part 2: the gas falling toward an unlit galaxy's heart (`unlitgas.ts`), over the far stars and under the bodies.
  if (starless && !rush && !unlitOff.on) {
    const unlitHole = state.holes.find((hole) => hole.giant === true);
    // (NIGHT SKY: it draws away with its hole, and is out by half way in: its lines are cells wide however far off, and closed up into a blot.)
    const left = Math.max(0, 1 - 2 * farNow.along);
    const under = left > 0 && left < 1 ? copyOf(pixels) : null;
    if (unlitHole !== undefined && left > 0) drawUnlitGas(state, pixels, w, h, awayFrom(unlitHole, camera), unlitHole, heartShare, gasTime(state), still, farGround);
    if (under !== null) for (let i = 0; i < pixels.length; i += 1) if (pixels[i] !== under[i]) pixels[i] = mix(under[i] === 0 ? farGround : under[i], pixels[i], left);
  }
  const blooming = BLOOM.on && state.features.omega === true && glow > 0 && airy > 0 && wave < 1 && !(POSTS.on && f.hearth >= 1); // (THE POSTS: in the galaxy's own light, on the way down through it, there is no empty sky for it.)
  if (blooming) bloomStart(w, h);
  BLOOM_DOTS.length = 0;
  return { groundNear, groundMs, blooming, clouded: made };
}
/** What the picture has so far: everything the stages up to this one hand on. */
export type DrawGas = OpenSystems & Made<typeof drawGas>;
