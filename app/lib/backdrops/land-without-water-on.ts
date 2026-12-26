/**
 * LAND WITHOUT WATER, the hand (`./land-without-water.ts` sends for it once one goes to a world on which nothing flows): the new ground laid over today's on ANY dead world, made on the page and fetched from nowhere.
 *
 * THIS IS `./land-for-all-on.ts` (LAND FOR EVERYBODY) FOR A WORLD WITHOUT FILES, almost word for word: its rules (`RULES`), its light, its ball, its patches, its way of letting go. What is left out is what a file brings: the place one is
 * steered to, the check whether the file is that body's, the way down in pieces. What is other: whose land it is changes with whoever is followed, one at a time; its inks are the world's own (`deadLook`).
 * It stands in a file of its own so that it can be thrown away as a whole on the day that hand takes a world it has no file for.
 */
import { CARE, lastHand, letGo } from './last-hand';
import type { LandHand } from './fly-the-land';
import { COMES, FOOT, Files, SEEN, STAND, WAITS, bootUp, makePatches, unit } from './fly-the-land-on';
import { LightNow, lightsOf, litOver, type Lights } from './starfieldplus/terrain/round/light-now';
import { RULES, takesWorld } from './land-without-water';
import type { OmegaState } from './cyclical/dive';
import type { TerrainCamera } from './starfieldplus/terrain/camera';
import { BIOME, BIOMES } from './starfieldplus/terrain/biome';
import { SHOWN } from './starfieldplus/terrain/land-at';
import { squareAt, liesAt } from './land-for-all-door';
import { AIR_BINS, makeAir } from './starfieldplus/terrain/atmosphere';
import { TONES, huedPaletteOf } from './starfieldplus/terrain/palette';
import type { World } from './starfieldplus/terrain/planet';
import { globeFrame, type GlobeView } from './starfieldplus/terrain/globe';
import { AFAR, cellsOf, drawAfar, fromDisc, type From } from './starfieldplus/terrain/round/afar';
import type { Stand } from './starfieldplus/terrain/round/dead-place';
import { DEEP_AND_HIGH, LAKES_AND_HIGH, deadLook, dryLook, type Own } from './starfieldplus/terrain/round/dead-land';
import { biomeOf, isDryGround, liftOf } from './starfieldplus/terrain/round/dead-square';
import { LandHelpers } from './starfieldplus/terrain/round/land-helper';
import { Round, tallAt, type Look } from './starfieldplus/terrain/round/round';
import { CORE, RADIUS, SIDE, dot, type Eye, type Three } from './starfieldplus/terrain/round/squares';
import type { TerrainView } from './starfieldplus/state';
import { pixel, type Palette } from './engine';

export type DeadLandHand = LandHand & {
  /** Everything but the small sheets let go: threads, squares, all that lies on the card. */
  drop: () => void;
  /** Whether there is anything but those. */
  readonly holds: boolean;
  /** Nothing more on this machine in this session: no card, or too slow twice. */
  readonly over_: boolean;
};
/** (Before a view has said what colour a world is.) */
const GREY: Own = { colour: [128, 128, 128], inks: null };
const own_ = new Float64Array(9);
/** The eye before a ball, in the land's own frame (as `fly-the-land-on.ts` has it for a world that isn't turned), and the suns and the night's lights there. */
const before = (view: Pick<GlobeView, 'cx' | 'cy' | 'r' | 'away' | 'lx' | 'ly' | 'lz' | 'spin' | 'tilt' | 'frame' | 'camera' | 'fovHalf'>): From => {
  const M = view.frame ?? globeFrame(view.spin, view.tilt, own_), sun = unit([0, 1, 2].map((r) => M[r * 3] * view.lx + M[r * 3 + 1] * view.ly + M[r * 3 + 2] * view.lz) as Three), b = view.camera;
  if (b !== undefined) return { at: [b.px, b.py, b.pz], right: [b.rx, b.ry, b.rz], down: [b.dx, b.dy, b.dz], ahead: [b.fx, b.fy, b.fz], cell: Math.tan(view.fovHalf ?? 0.5) / view.r, cx: view.cx, cy: view.cy, sun };
  return fromDisc(view.cx, view.cy, view.r, view.away, Float64Array.from(M), sun);
};
const lightsIn = (view: Pick<GlobeView, 'spin' | 'tilt' | 'frame' | 'second' | 'nightLights'>, sun: Three): Lights => {
  const M = view.frame ?? globeFrame(view.spin, view.tilt, own_); return lightsOf(view, sun, (x, y, z) => [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z]);
};
/** Under the terrain camera the small ball stands in for land that has been let go and is on its way again, down to here (metres). */
const STANDS_IN = 1.6e6;
/** ONE COMES DOWN AT THE FOOT OF A WALL (`dead-place.ts`), as over a prepared land at its landing: taken there at so many of one's own heights a second at the most, the look comes round so fast (radians a second), and one is let no
 * lower than so much of the way that is left. */
const GLIDES = 1.5, LOOKS_ROUND = 0.8, OFF = 0.7;
/** WHERE ONE COMES DOWN IS ASKED FOUR TIMES, from under these heights (metres), each time so far about (radians) as one still can be taken: at first the day is in reach from the middle of the night. For from high up the world turns under one a hundred
 * times as fast as when one stands there, so how far on its sun will be hangs on how fast one falls. It turns by h / (h + `HALF_AS_FAST`) of what it does far out (measured on the way down, 8,000 to 11 km: within a few in a hundred), and one falls by so much of
 * one's height a second (`FALLS`, until it is seen how fast): out of the two comes what is still to turn. On the ground it goes on by `STAYS` while one looks round. */
const ROUNDS = [Infinity, 2.5e6, 7e5, 1.3e5] as const, REACH = [1.35, 0.65, 0.19, 0.035] as const, HALF_AS_FAST = 7.44e5, FALLS = 2, MOST_LEFT = 2.3, STAYS = 0.3;
/** Seconds' worth of the present turning that are still to come for one so high up (metres) who falls so fast. */
const leftOf = (high: number, falls: number): number => ((1 + HALF_AS_FAST / high) * Math.log(1 + high / HALF_AS_FAST)) / falls;
/** A sun that has gone so far from one picture to the next (radians) hasn't turned: it was another view's, and what was asked for that one is asked anew. */
const LEAP = 0.2;
/** ...and it is believed once it has gone the same way so many times running: in the first pictures over a world its sun was still another's, and one was sent into the night by it. */
const STEADY = 4;
/** The look of whichever it is. */
const lookFor = (w: World, look: Look, own: Own, high: number): Look => (isDryGround(w) ? dryLook(look, own, w.thick) : deadLook(look, own, high));
/** How often the pictures were too slow in this session, over all worlds. */
let slowVisits = 0;

/** A dead world's own colour: its highland's middle tone, as today's ground has it without its past. */
const owns = new WeakMap<World, Own>();
function ownOf(w: World, view: Pick<GlobeView, 'colour' | 'sun' | 'palette'>): Own {
  const had = owns.get(w); if (had !== undefined) return had;
  const all = huedPaletteOf({ ...w, past: undefined }, view.palette, { world: view.colour, sun: view.sun }), c = all[((all.length > BIOMES * TONES ? BIOMES : 0) + (w.kind === 'desert' ? BIOME.DUNES : w.kind === 'volcanic' ? BIOME.ASH : BIOME.REGOLITH)) * TONES + 2], parts = (v: number): [number, number, number] => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255], of = (b: number): [number, number, number] => parts(all[((all.length > BIOMES * TONES ? BIOMES : 0) + b) * TONES + 2]);
  // (One of metal: its dust, high ground, floods, rays, frost and rock as today's ground has them for it, biome.ts; and a gorge's floor.)
  const own: Own = { colour: parts(c), inks: w.kind !== 'metal' ? null : [BIOME.METAL, BIOME.RUST, BIOME.MIRROR, BIOME.MIRROR, BIOME.FROST, BIOME.RUST].flatMap(of).concat(of(BIOME.RUST).map((v) => v * 0.2)) };
  if (isDryGround(w) && w.thick > 0) {
    // (The site's own air over such a world, against a mild one's: the light's sums know only that.)
    const sky = (kind: World['kind']): [number, number, number] => parts(makeAir(view.palette, c, view.sun, w.thick, 0.02, kind).sky[AIR_BINS - 1]), a = sky(w.kind), b = sky('temperate'), y = (v: readonly number[]): number => Math.max(1, 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]), by = y(b) / y(a); own.sky = [0, 1, 2].map((n) => (a[n] / Math.max(24, b[n])) * by) as unknown as Three;
  }
  owns.set(w, own); return own;
}

/** `v` turned about the unit way `a`. */
const turnedBy = (v: ArrayLike<number>, a: Three, w: number): Three => {
  const c = Math.cos(w), s = Math.sin(w), k = (a[0] * v[0] + a[1] * v[1] + a[2] * v[2]) * (1 - c);
  return [v[0] * c + (a[1] * v[2] - a[2] * v[1]) * s + a[0] * k, v[1] * c + (a[2] * v[0] - a[0] * v[2]) * s + a[1] * k, v[2] * c + (a[0] * v[1] - a[1] * v[0]) * s + a[2] * k];
};
const cross = (a: ArrayLike<number>, b: ArrayLike<number>): Three => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const apart = (a: ArrayLike<number>, b: ArrayLike<number>): number => Math.atan2(Math.hypot(...cross(a, b)), a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);

export function makeDeadHand(): DeadLandHand {
  const patches = makePatches();
  let boot: Awaited<ReturnType<typeof bootUp>> = null;
  void bootUp().then((its) => { boot = its; if (its === null) stop('its threads did not come'); });
  /** What stays of each world: its small sheet, and whether the new land has been wholly over it. */
  const sheets = new WeakMap<World, Uint16Array>(), beenOver = new WeakSet<World>();
  /** Whose land it is, and what of it can be let go and come again. */
  let mine: World | null = null, files: Files | null = null, round: Round | null = null;
  /** `ready`: the card has drawn all of the ball once. `share`: how much of the new land is over today's; `came`: it has been wholly there. */
  let ready = false, rises = false, share = 0, over = 0, tired = false, dead = false;
  let gone = 0, last = 0, drawn = false, up = Infinity, fence: { gl: WebGL2RenderingContext; sync: WebGLSync; whole: boolean } | null = null;
  let eye: Eye | null = null, owes = false, ground = NaN;
  const hours = new LightNow(), points = new LightNow(), aside = new LightNow();

  /* ---- Taking and letting go. */
  const drop = (): void => {
    if (over_ !== null) giveBack(over_.c); round?.helpers?.end(); files?.end(); if (round !== null) { round.lost(); letGo(); }
    files = null; round = null; ready = false; fence = null; over = 0; eye = null; owes = false; hours.anew(); aside.anew(); ground = NaN; SHOWN.land = null; beside = null;
    Object.assign(SEEN, { eye: null, look: null, round: null, files: null, camera: null, land: false, come: 0, afar: null });
  };
  /** Nothing more of it, from this very picture on. */
  const stop = (because: string): void => { SEEN.failed = because; dead = true; share = 0; drop(); };
  /** Another world's land from now on: the one before goes at once, all of it. */
  const take = (world: World): void => { if (files !== null) drop(); mine = world; share = 0; rises = false; paces = []; files = new Files(); files.dead(world); };

  /* ---- The light and the eye. */
  const lookNow = (g: Three, L: Lights, way: Three, palette: Palette, world: World): Look => lookFor(world, hours.now(g, way, palette, L.heat ?? world.sunHeat ?? 0.4, world.thick, L), owns.get(world) ?? GREY, dot(g, L.sun));
  const drawer = (look: Look): Round => {
    if (round === null) { round = new Round(files as Files, look); ready = false; over = 0; ground = NaN; if (boot !== null) round.helpers = new LandHelpers(files as Files, boot.startLand);
      // (Its land lies lifted: by a living world's bounds pieces close by would be taken for out of sight, and never asked for.)
      for (const n of round.roots) [n.low, n.high] = mine?.hasSea === true ? LAKES_AND_HIGH : DEEP_AND_HIGH; }
    round.look = look; SEEN.round = round; SEEN.files = files; return round;
  };
  /** The card is never asked for a second picture before it has drawn the first, until the land is ready: nobody waits for it. */
  const rested = (): boolean => { if (fence === null) return true; const { gl, sync, whole } = fence; if (gl.isContextLost()) return true; if (gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) return false; gl.deleteSync(sync); fence = null; if (whole) ready = true; return true; };
  const drew = (its: Round): void => { if (its.drawn.length > 0) over += 1; const { card } = CARE, sync = card?.fenceSync(card.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? null; if (card !== null && sync !== null) { card.flush(); fence = { gl: card, sync, whole: over > 0 && (its.told.waiting === 0 || over > 60) }; } };
  /** A picture by the card over `behind`; null: none (it isn't through with its own programs yet, or it is gone and all of this with it). */
  const byCard = (behind: ImageData, it: Eye, its: Round): { picture: OffscreenCanvas; gl: WebGL2RenderingContext } | null => {
    let gl: WebGL2RenderingContext | null = null, failed = false;
    const picture = lastHand(behind, (on) => { gl = on; try { its.prepare(on, it, gone); its.draw(on, it); } catch { failed = true; } }, null);
    if (picture === null && !CARE.waits) stop('no card'); else if (failed) stop('the card would not draw'); else if (picture !== null && CARE.lost()) stop('the card was lost');
    return dead || picture === null || gl === null ? null : { picture, gl };
  };

  /* ---- The ball, before the terrain camera. */
  const stands = new WeakMap<World, { stood: Pick<GlobeView, 'r' | 'away' | 'lx' | 'ly' | 'lz' | 'spin' | 'tilt' | 'frame' | 'palette'>; point: number | null }>(), POINT = 3;
  let empty: ImageData | null = null, bytes = new Uint8Array(0);
  /** The card's ball laid into the cells of `to`. False: not yet. */
  const cardBall = (d: From, look: Look, r: number, to: Uint32Array | null, w: number, h: number): boolean => {
    const its = drawer(look), high = (Math.hypot(...d.at) - 1) * RADIUS, aside = (d.cx - w / 2) * d.cell, below = (d.cy - h / 2) * d.cell, lean = (v: Three, by: number): Three => [v[0] - by * d.ahead[0], v[1] - by * d.ahead[1], v[2] - by * d.ahead[2]];
    const it: Eye = { at: d.at.map((v) => v * RADIUS) as Three, right: lean(d.right, -aside), down: lean(d.down, -below), ahead: d.ahead, cell: d.cell, w, h, tall: tallAt(high), up: high };
    if (empty === null || empty.width !== w || empty.height !== h) empty = new ImageData(w, h);
    const x0 = Math.max(0, Math.floor(d.cx - r * 1.03 - 3)), y0 = Math.max(0, Math.floor(d.cy - r * 1.03 - 3)), x1 = Math.min(w, Math.ceil(d.cx + r * 1.03 + 3)), y1 = Math.min(h, Math.ceil(d.cy + r * 1.03 + 3)), wide = x1 - x0, tall = y1 - y0; if (wide <= 0 || tall <= 0) return ready;
    if (!ready && !rested()) return false;
    const got = byCard(empty, it, its); if (got === null) return false;
    if (!ready || to === null) { if (!ready) drew(its); return false; }
    const { gl } = got; if (bytes.length < wide * tall * 4) bytes = new Uint8Array(wide * tall * 4); gl.readPixels(x0, h - y1, wide, tall, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    if (CARE.lost()) { stop('the card was lost'); return false; }
    for (let y = 0; y < tall; y += 1) for (let x = 0, o = (tall - 1 - y) * wide * 4, k = (y0 + y) * w + x0; x < wide; x += 1, o += 4, k += 1) {
      const a = bytes[o + 3]; if (a === 0) continue;
      const was = to[k], left = (255 - a) / 255; to[k] = pixel(Math.min(255, Math.round(bytes[o] + (was & 255) * left)), Math.min(255, Math.round(bytes[o + 1] + ((was >>> 8) & 255) * left)), Math.min(255, Math.round(bytes[o + 2] + ((was >>> 16) & 255) * left)));
    }
    return true;
  };
  /** A ball drawn beside the page's own cells, waiting to be laid over today's by the patch. */
  let beside: { cells: Uint32Array; x0: number; y0: number; x1: number; y1: number; on: boolean } | null = null;

  /* ---- The camera over it. */
  let over_: TerrainView | null = null, floor = 0, steered = false, going = false, aimed = NaN, asked = NaN, held: { g: Three; t: Three } | null = null;
  const placeOf = (c: TerrainCamera): { g: Three; t: Three } => ({ g: [c.gAim[0], c.gAim[1], c.gAim[2]], t: [c.tAim[0], c.tAim[1], c.tAim[2]] });
  /** The camera's own floor given back, and one who stood lower lifted to it. */
  const giveBack = (c: TerrainCamera): void => { if (floor > 0 && c.floor !== floor) { c.floor = floor; c.lhAim = Math.max(c.lhAim, Math.log(floor)); } };
  /** Where the fall goes: told by a helper for the sun as it will stand, and once more as one nears. */
  let points_ = false, sunWas: Three | null = null, sunTurns: Three = [0, 0, 0], turning = 0, since = 0, steady = 0, falls_ = FALLS, upWas = NaN;
  const landing = (c: TerrainCamera): Stand | null => {
    const sun = SEEN.look?.sun; if (sun === undefined || files === null) return null;
    // (How fast one falls, over the last seconds; not while one stands still for land or hasn't begun.)
    if (gone > 0) { const by = Math.log(upWas / up) / gone; if (by > 0.2 && by < 8) falls_ += (by - falls_) * Math.min(1, gone / 2.5); upWas = up; }
    since += gone; if (sunWas !== null) { const a = cross(sunWas, sun), l = Math.hypot(...a); if (l > LEAP || dot(sunWas, sun) < 0) { sunWas = null; turning = steady = 0; files.fallsTo('anew'); } else if (l > 1e-7) { const to: Three = [a[0] / l, a[1] / l, a[2] / l]; steady = dot(to, sunTurns) > 0.95 ? steady + 1 : 1; sunTurns = to; turning = l / Math.max(since, 0.016); since = 0; } }
    if (sunWas === null) since = 0; sunWas = [sun[0], sun[1], sun[2]];
    if (steady < STEADY && up > ROUNDS[3]) return files.fallsTo(null);
    let n = 0; while (n < 3 && up < ROUNDS[n + 1]) n += 1; const on = Math.min(MOST_LEFT, turning * leftOf(up, falls_)); return files.fallsTo({ at: [c.g[0], c.g[1], c.g[2]], sun: unit(turnedBy(sun, sunTurns, on)), later: unit(turnedBy(sun, sunTurns, on + STAYS)), wide: REACH[n], round: n });
  };
  const overLand = (t: TerrainView, p: Stand | null): void => {
    const c = t.c, h = Math.exp(c.lh), dt = Math.min(0.1, gone); SEEN.camera = c; c.floor = STAND / RADIUS;
    if (Number.isNaN(aimed)) { aimed = asked = c.lhAim; steered = true; going = false; held = null; }
    // ONE FALLS THERE by the wheel, until a hand has slid the land or a key has walked: the land goes by beneath one, never faster than a look can follow.
    if (c.held !== null || t.turning || (going && held !== null && c.lhAim === aimed && apart(held.g, c.gAim) > 1e-9)) steered = going = false;
    // (A roll goes toward what the pointer is on, which moves the place too: on the way to the landing it doesn't.)
    if (going && held !== null) { c.gAim.set(held.g); c.tAim.set(held.t); }
    if (c.lhAim < aimed && points_) steered = going = false;
    if (c.lhAim < aimed && steered && p !== null) { going = true; t.sun = null; }
    if (c.lhAim !== aimed) asked = c.lhAim > aimed ? c.lhAim : asked + c.lhAim - aimed;
    let left = 0;
    if (going && p !== null) {
      left = apart(c.gAim, p.at);
      if (left > 1e-12) { const a = cross(c.gAim, p.at), l = Math.hypot(...a), axis: Three = l < 1e-14 ? unit(cross(c.gAim, Math.abs(c.gAim[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])) : [a[0] / l, a[1] / l, a[2] / l], by = Math.min(left, GLIDES * h * dt); c.gAim.set(turnedBy(c.gAim, axis, by)); c.tAim.set(turnedBy(c.tAim, axis, by)); left -= by; }
      // (Its look comes round as one nears.)
      if (left < h * 2) { const { to } = p, g = [...c.gAim] as unknown as Three, w = apart(c.tAim, to), s = Math.sign(dot(cross(c.tAim, to), g)) || 1; if (w > 1e-9) c.tAim.set(turnedBy(c.tAim, g, s * Math.min(w, LOOKS_ROUND * dt))); }
      held = placeOf(c);
    }
    const under: Three = [c.g[0], c.g[1], c.g[2]], finest = Math.min(files?.finest(under) ?? 0, round?.closeReady !== true ? 7 : 8), land = finest >= 8 ? c.floor : (WAITS * ((2 / 4 ** finest) * RADIUS)) / CORE / RADIUS, least = Math.max(c.floor, land, going ? Math.min(1.2, OFF * left) : 0);
    asked = Math.max(Math.log(c.floor), asked); c.lhAim = aimed = Math.max(asked, Math.log(least)); files?.waitsAt(finest < 8 && asked < aimed ? under : null);
    c.idle = Math.min(c.idle, 1);
    if (up < FOOT && c.held === null) { const d = [0, 1, 2].map((k) => c.gAim[k] - c.g[k]), far = Math.hypot(...d) * RADIUS, most = Math.max(1, up * 0.6); if (far > most) { for (let k = 0; k < 3; k += 1) c.gAim[k] = c.g[k] + (d[k] * most) / far; const l = Math.hypot(...c.gAim); for (let k = 0; k < 3; k += 1) c.gAim[k] /= l; if (going) held = placeOf(c); } }
  };

  /* ---- The pace: pictures too slow, for three seconds. */
  let paces: [at: number, ms: number][] = [], shownAt = 0;
  const pace = (): void => {
    const now = performance.now(), ms = now - shownAt; shownAt = now; if (share < 1 || ms > 1000) { paces = []; return; }
    paces.push([now, ms]); while (paces.length > 0 && now - paces[0][0] > RULES.slowFor) paces.shift();
    if (paces.length < 4 || now - paces[0][0] < RULES.slowFor * 0.9) return;
    const s = paces.map(([, v]) => v).sort((a, b) => a - b); if (s[s.length >> 1] <= RULES.slow) return;
    paces = []; tired = true; slowVisits += 1; SEEN.failed = 'too slow'; if (slowVisits >= RULES.visits) SEEN.failed = 'too slow for this session';
  };

  /** Whether the new land has been over a world and isn't giving way there: then its small sheet stands for it. */
  const isOver = (w: World): boolean => sheets.has(w) && beenOver.has(w) && (w !== mine || share >= 1 || files === null);
  let lastThere = 0;
  const hand: DeadLandHand = {
    drop,
    get holds() { return files !== null; },
    get over_() { return dead || slowVisits >= RULES.visits; },
    small(world, view) {
      if (dead || !world || !isOver(world)) return false;
      if (view.r < AFAR.point) stands.set(world, { stood: view, point: null });
      return view.r >= AFAR.point;
    },
    ink(world) {
      const its = world ? stands.get(world) : undefined; const sheet = world ? (sheets.get(world) ?? null) : null; if (dead || sheet === null || !world || !isOver(world) || its === undefined) return null;
      if (its.point !== null) return its.point; const { stood } = its;
      const { lx, ly, lz } = stood, l = Math.hypot(lx, ly, lz) || 1, side = 2 * POINT + 4, cells = new Uint32Array(side * side), sum = [0, 0, 0]; let many = 0;
      for (let k = 0; k < 9; k += 1) {
        const cx = POINT + 1.5 + (k % 3) / 3, cy = POINT + 1.5 + Math.floor(k / 3) / 3, d = before({ ...stood, cx, cy, r: POINT, away: Math.max(60, stood.away), camera: undefined }); cells.fill(0);
        drawAfar(cells, side, side, sheet, lookFor(world, points.now(litOver(unit(d.at), d.sun, 60), d.ahead, stood.palette, world.sunHeat ?? 0.4, world.thick, { sun: d.sun, heat: null, two: null, nights: [] }), owns.get(world) ?? GREY, 1), d);
        for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1) { const c = cells[y * side + x], u = (x + 0.5 - cx) / POINT, v = (y + 0.5 - cy) / POINT, deep = 1 - u * u - v * v; if (c === 0 || deep <= 0 || u * lx + v * ly - Math.sqrt(deep) * lz < 0.13 * l) continue; sum[0] += c & 255; sum[1] += (c >>> 8) & 255; sum[2] += (c >>> 16) & 255; many += 1; }
      }
      return many === 0 ? null : (its.point = pixel(Math.round(sum[0] / many), Math.round(sum[1] / many), Math.round(sum[2] / many)));
    },
    step(given, _values, env) {
      // (WHO POINTS SOMEWHERE FALLS THERE, always: only who comes in straight on is taken to the best place in the light.)
      const at = env.pointer; points_ = at !== null && Math.hypot(at.x - env.w / 2, at.y - env.h / 2) > 0.17 * env.h;
      const now = performance.now(), dt = SEEN.dt ?? Math.min(0.1, Math.max(0, (now - last) / 1000)); if (SEEN.dt === null) last = now; gone = dt;
      const state = given as OmegaState, galaxy = state.cosmos !== undefined && state.rung !== 'cosmos' ? state.galaxy : null, visit = galaxy?.visit ?? null, its = visit === null ? null : (galaxy?.terrain.worlds.get(`${visit.system}:${visit.planet}:-1`) ?? null);
      if (dead) return given;
      files?.tidy(); // (what the fall waits for is asked for though the picture lacks nothing, and a helper that says nothing is started afresh)
      // WHICH WORLD: the one that is followed, if nothing flows there. (On the way to another one, dead or living, the last one's is held until that one is there, or its two minutes are over.)
      if (its !== null && its !== mine && takesWorld(its) && boot !== null && slowVisits < RULES.visits) { tired = false; take(its); } else if (its !== null && its === mine && files === null && !tired && boot !== null) { files = new Files(); files.dead(its); }
      const followed = its !== null && its === mine, t = followed && visit !== null ? (visit.terrain ?? null) : null; up = t === null ? Infinity : Math.exp(t.c.lh) * RADIUS;
      if (followed) lastThere = now; else if (its !== null && files !== null) { share = 0; drop(); } else if (files !== null && now - lastThere > RULES.left) drop();
      // (The six coarsest squares come before all else, and are asked for here till they are there: the drawer by itself wants nothing under a ball it has no square of. Back at a world whose small sheet is kept nobody asked, and its land never came.)
      if (mine !== null && files !== null && files.get(0, 5, 0, 0) === null) files.ask([]);
      if (mine !== null && files !== null && !sheets.has(mine)) { const small = files.get(0, 5, 0, 0)?.small; if (small !== undefined) sheets.set(mine, small); }
      if (!followed && tired && slowVisits < RULES.visits) tired = false; // (a new visit)
      if (files?.failed || round?.helpers?.failed === true) { tired = true; slowVisits = RULES.visits; SEEN.failed = 'a helper ended'; }
      // How much of it is over today's.
      const falls = t === null ? 0 : (t.c.lhAim - t.c.lh) * (1 - Math.exp(-(COMES * 2) / 0.35)), high = t === null || (up >= RULES.from && up * Math.exp(Math.min(0, falls)) >= RULES.from);
      const came = mine !== null && beenOver.has(mine), lies = ready || (came && (t === null || up > STANDS_IN)), can = !tired && lies;
      if (drawn && mine !== null) { if (can && high) rises = true; if (!can) rises = false; if (rises) share = Math.min(1, share + gone / COMES); else if (!can) share = Math.max(0, share - gone / COMES); if (share >= 1) beenOver.add(mine); }
      drawn = false; SEEN.come = share; if (tired && share <= 0 && files !== null) drop();
      if (t !== null && t !== over_) { over_ = t; floor = t.c.floor; aimed = NaN; }
      if (t === null) { over_ = null; eye = null; }
      const shown = t !== null && share >= 1 && ready;
      if (t !== null) { if (shown) overLand(t, landing(t.c)); else { giveBack(t.c); aimed = NaN; } }
      if (shown && SHOWN.land === null && files !== null) {
        // (Told in the ground's own heights: the card's land lies lifted. And in today's kinds for it.)
        const own = files; SHOWN.land = (w, x, y, z, wide, to) => { if (w !== mine || !liesAt(own, x, y, z, wide, to)) return false; const at = squareAt(own, [x, y, z], wide); to.h -= liftOf(w); to.grown = false; if (at !== null) to.kind = biomeOf(at.S.kind[Math.round(at.v) * SIDE + Math.round(at.u)]); return true; };
      } else if (!shown) SHOWN.land = null;
      return given;
    },
    afar(world, view, pixels, w, h) {
      if (beside !== null) beside.on = false;
      const sheet = sheets.get(world) ?? null; if (dead || (world !== mine && !(sheet !== null && beenOver.has(world)))) return false;
      // (Not the one that is followed, or drawn out of sight for its colour: its small sheet once the new land has been over it, else as ever.)
      if (world !== mine || !Number.isFinite(view.away) || w <= 64) { if (sheet === null || !isOver(world)) return false; const d = before(view), L = lightsIn(view, d.sun); d.sun = L.sun; drawAfar(pixels, w, h, sheet, lookFor(world, aside.now(litOver(unit(d.at), d.sun, Math.hypot(...d.at)), d.ahead, view.palette, world.sunHeat ?? 0.4, world.thick, L), ownOf(world, view), 1), d); return true; }
      ownOf(world, view); const came = beenOver.has(world); drawn = true; if (view.camera !== undefined && (ready || !came)) return false; // (the terrain camera's own way: `takes`)
      if (sheet === null || (files === null && !came)) return false;
      const d = before(view), r = cellsOf(d), L = lightsIn(view, d.sun); d.sun = L.sun; const look = lookNow(litOver(unit(d.at), d.sun, Math.hypot(...d.at)), L, d.ahead, view.palette, world); Object.assign(SEEN, { afar: { d, r, look }, look });
      if (view.camera === undefined) pace();
      // (The card is busy with its programs meanwhile, out of sight.)
      const can = files !== null && !tired; if (share <= 0) { if (can && !ready && view.camera === undefined) cardBall(d, look, r, null, w, h); return false; }
      const to = share >= 1 ? pixels : (beside !== null && beside.cells.length === pixels.length ? beside.cells : new Uint32Array(pixels.length)); if (to !== pixels) to.set(pixels);
      const laid = can && view.camera === undefined && (!ready || r > AFAR.from) && cardBall(d, look, r, ready ? to : null, w, h); if (dead) return false;
      if (!laid) drawAfar(to, w, h, sheet, look, d);
      stands.set(world, { stood: view, point: null }); SEEN.pictures += 1;
      if (view.camera !== undefined) this.takes(world, view, w, h);
      if (to === pixels) return true;
      beside = { cells: to, x0: Math.max(0, Math.floor(d.cx - r * 1.1 - 4)), y0: Math.max(0, Math.floor(d.cy - r * 1.1 - 4)), x1: Math.min(w, Math.ceil(d.cx + r * 1.1 + 4)), y1: Math.min(h, Math.ceil(d.cy + r * 1.1 + 4)), on: true };
      return false;
    },
    over(world, pixels, w, h) {
      if (beside === null || !beside.on || world !== mine) return; beside.on = false; patches.ready(w, h); const { cells, x0, y0, x1, y1 } = beside, turnOf = patches.turn(), to = share * 256;
      for (let y = y0; y < y1; y += 1) for (let x = x0, k = y * w + x0; x < x1; x += 1, k += 1) if (turnOf[k] < to) pixels[k] = cells[k];
    },
    takes(world, view, w, h) {
      if (dead || world !== mine || files === null || view.frame === undefined || view.fovHalf === undefined || view.camera === undefined || tired && share <= 0) return null;
      ownOf(world, view); drawn = true; if (share <= 0 && ready && up < RULES.from) return null; // (lower than that nothing comes, so nothing is drawn for it)
      const M = view.frame, b = view.camera, sun = unit([0, 1, 2].map((r) => M[r * 3] * view.lx + M[r * 3 + 1] * view.ly + M[r * 3 + 2] * view.lz) as Three), L = lightsIn(view, sun);
      const away = Math.hypot(b.px, b.py, b.pz), g: Three = [b.px / away, b.py / away, b.pz / away], high = Math.max(STAND * 0.5, (away - 1) * RADIUS), tall = tallAt(high);
      const under_ = files.height(g, Math.max(0, Math.min(10, Math.ceil(Math.log((2 * RADIUS) / CORE / Math.max(0.05, high / 60)) / Math.log(4))))), want = mine?.hasSea === true ? Math.max(0, under_) : under_; // (Over a lake its face, not its floor.)
      ground = Number.isNaN(ground) || Math.abs(want - ground) < 1e-3 ? want : ground + (want - ground) * (1 - Math.exp(-gone / (Math.abs(want - ground) > 3 ? 0.4 : 0.12)));
      const r = RADIUS + ground * tall + high, ahead: Three = [b.fx, b.fy, b.fz];
      eye = { at: [g[0] * r, g[1] * r, g[2] * r], right: [b.rx, b.ry, b.rz], down: [b.dx, b.dy, b.dz], ahead, cell: Math.tan(view.fovHalf) / view.r, w, h, tall, up: high };
      const look = lookNow(litOver(g, L.sun, away), L, ahead, view.palette, world); drawer(look); Object.assign(SEEN, { eye, look });
      owes = ready && share >= 1; if (!owes) { patches.ready(w, h); return null; }
      // (The page's ball a little smaller than the land's, or it stands out past it by a cell.)
      const top = Math.max(r, RADIUS + high) / RADIUS, rim = Math.asin(1 / top) - 1.5 * eye.cell;
      return 1 / Math.sin(rim) - away;
    },
    show(context, image) {
      const it = eye, owed = owes, its = round; eye = null; owes = false; if (dead || it === null || its === null) return owed ? 'again' : 'old';
      if (!owed && !ready && !rested()) return 'old';
      const got = byCard(image, it, its); if (got === null) return owed ? 'again' : 'old';
      if (!ready) { drew(its); return 'old'; }
      pace();
      if (!owed) { if (share <= 0) return 'old'; context.putImageData(image, 0, 0); patches.lay(context, got.picture, share); SEEN.pictures += 1; return 'shown'; }
      context.globalCompositeOperation = 'copy'; context.imageSmoothingEnabled = false; context.drawImage(got.picture, 0, 0); context.globalCompositeOperation = 'source-over';
      if (CARE.lost()) { stop('the card was lost'); return 'again'; }
      SEEN.land = true; SEEN.pictures += 1; return 'shown';
    },
  };
  return hand;
}
