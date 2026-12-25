/**
 * THE LAST GULF IN THE PICTURE (`last-gulf.ts`: what lies where; `last-gulf-lay.ts`: the gas): over the galaxy's body and the far sky, under the suns one can go to and the hole.
 * From the nearest suns out nothing of it is drawn and nothing worked out. It goes as the hole's own court comes (`shownAt`): the crowd and the streams of `around.ts` begin where these end.
 */
import { type Palette, dye, mix } from '../engine';
import { coldGas, hotInk, looking, SEEING } from '../seeing/looking';
import type { DrawGas } from './draw-gas';
import { shareOf } from './draw-marks';
import type { OpenSystems } from './draw-open';
import { darkOf } from './hole-far';
import { byRolls, crowdShare, eachOfCrowd, gulfOn, LY, LY_PER_SUN, makeGulf, placeOf, rootOf, roundAt, SEEN, trailOf, type Gulf, type Round } from './last-gulf';
import { dropGas, gasOf } from './last-gulf-help';
import { layGas, sampleOf, type GasInks, type Ink, type Sight } from './last-gulf-lay';
import { laidOn, overPage } from './on-page';
import { simTime } from './state';
import type { Camera, Hole } from './universe';

/** Seconds a part of the gas comes up in, once it is made. */
const RISE = 0.8;
/** From here in its making begins (light-years): beside the nearest suns, so it is there when the wheel sets off. And wherever one is, as soon as one is on one's way to the hole: the key's flight is through the rings in two seconds. */
const BEGINS = 5900;
const STARTS = 5200;
/** So much less gas than the most a galaxy has, and its rings are thinner. */
const THIN = 0.35;

/** What the last picture did (the checks and the timings read it). */
export const GULF_SEEN = { on: false, off: 0, crowd: 0, sheet: 0, last: 0, trail: 0, /** Parts of the gas there are: none, the great ring, all. */ made: 0, much: { cold: 0, small: 0, gold: 0 } };

let gulf: Gulf | null = null;
let before = new Uint8Array(0);

/* ---- inks, made again when the palette, the page or the way of seeing changes */
type Inks = { gas: GasInks; crowd: Uint32Array; young: Uint32Array; trail: number; white: number };
let inks: Inks | null = null;
let inksOf: unknown[] = [];
const parts = (c: number): Ink => [(c & 255) / 255, ((c >>> 8) & 255) / 255, ((c >>> 16) & 255) / 255];
function inksFor(f: DrawGas): Inks {
  const { palette, sunColour, white } = f;
  const layer = looking();
  const own = f.chosen === 'rainbow' || f.chosen === 'sky';
  const key = [palette, layer, f.chosen];
  if (inks !== null && key.every((v, n) => v === inksOf[n])) return inks;
  inksOf = key;
  const from = (p: Palette, a: Parameters<typeof dye>[1], b: Parameters<typeof dye>[1], t: number): number => mix(dye(p, a), dye(p, b), t);
  // (Old suns red to gold, young ones blue to white: what their heat gives them. In a way of seeing, or COLOURS of a kind, that one's.)
  const old = ['light-red', 'tangerine', 'daffodil', 'vellum'] as const;
  const crowd = Uint32Array.from({ length: 32 }, (_, n) => {
    const t = (n / 31) * 2.3;
    return layer !== null || !own ? sunColour(0.05 + 0.4 * (n / 31), n / 31) : from(palette, old[Math.floor(t)], old[Math.floor(t) + 1], t % 1);
  });
  const young = Uint32Array.from({ length: 16 }, (_, n) => (layer !== null || !own ? sunColour(0.8 + 0.2 * (n / 15), n / 15) : from(palette, 'light-blue', 'white', 0.1 + 0.75 * (n / 15))));
  const deep = mix(from(palette, 'royal-blue', 'orchid', 0.62), dye(palette, 'black'), 0.24);
  const tint = (name: Parameters<typeof dye>[1], tone: number): number => (own ? dye(palette, name) : f.fromSet(tone));
  const gas: GasInks = layer === null || layer === 'natural'
    ? { gold: parts(own ? mix(from(palette, 'tangerine', 'daffodil', 0.15), dye(palette, 'vellum'), 0.05) : f.fromSet(0.1)), pale: parts(mix(from(palette, 'tangerine', 'daffodil', 0.35), dye(palette, 'vellum'), 0.45)), red: parts(own ? from(palette, 'rose', 'light-red', 0.55) : f.fromSet(0.9)), blue: parts(own ? from(palette, 'royal-blue', 'light-blue', 0.8) : f.fromSet(0.6)), white: parts(tint('vellum', 0.5)), cold: parts(own ? deep : mix(f.fromSet(0.7), dye(palette, 'black'), 0.4)) }
    : { gold: parts(crowd[16]), pale: parts(crowd[31]), red: parts(hotInk(layer, palette)), blue: parts(young[0]), white: parts(white), cold: parts(coldGas(palette, deep)) };
  return (inks = { gas, crowd, young, trail: young[3], white });
}

/* ---- a sun on the screen */
/** So little of a light is none. */
const UNSEEN = 0.02;
const seen = { x: 0, y: 0, x2: 0, y2: 0, twice: false, past: false };
/** Where the place (light-years from the hole) is seen: light from behind the hole goes round it, so a sun there stands aside, and one all but behind it is seen on both sides. */
function find(c: Sight, w: number, h: number, off: number, rs: number, bends: number, x: number, y: number, z: number): boolean {
  const dx = x - c.x;
  const dy = y - c.y;
  const dz = z - c.z;
  const ahead = dx * c.fx + dy * c.fy + dz * c.fz;
  if (ahead < off * 0.004) return false;
  let sx = ((dx * c.rx + dy * c.ry + dz * c.rz) / ahead) * c.focal;
  let sy = ((dx * c.ux + dy * c.uy + dz * c.uz) / ahead) * c.focal;
  // How far behind the hole, along the way to it.
  const back = -(dx * c.x + dy * c.y + dz * c.z) / off - off;
  seen.past = back > 0;
  seen.twice = false;
  if (back > 0 && bends > 0) {
    const hy = sy - holeAt.y;
    const hx = sx - holeAt.x;
    const q2 = hx * hx + hy * hy;
    const e2 = ((2 * rs * back) / (off * (back + off))) * c.focal * c.focal * bends;
    if (e2 > q2 * 0.0002) {
      const q = Math.sqrt(q2) || 1e-6;
      const s = Math.sqrt(q2 + 4 * e2);
      const first = (q + s) / 2 / q;
      sx = holeAt.x + hx * first;
      sy = holeAt.y + hy * first;
      if (s - q > 2) {
        seen.twice = true;
        seen.x2 = w / 2 + holeAt.x + (hx * (q - s)) / 2 / q;
        seen.y2 = h / 2 - holeAt.y - (hy * (q - s)) / 2 / q;
      }
    }
  }
  seen.x = w / 2 + sx;
  seen.y = h / 2 - sy;
  return seen.x > -4 && seen.x < w + 4 && seen.y > -4 && seen.y < h + 4;
}
const holeAt = { x: 0, y: 0 };
function put(f: DrawGas, sx: number, sy: number, colour: number, light: number): void {
  const { w, h, pixels, farGround } = f;
  const x = Math.floor(sx);
  const y = Math.floor(sy);
  if (x < 0 || y < 0 || x >= w || y >= h || light <= UNSEEN) return;
  const i = y * w + x;
  pixels[i] = laidOn(pixels[i], overPage(farGround, colour, Math.min(1, light)));
}
/** A sun: its cell, and for a great one the light round it, `size` cells. */
function sun(f: DrawGas, sx: number, sy: number, colour: number, light: number, size: number, far: boolean): void {
  const x = Math.floor(sx);
  const y = Math.floor(sy);
  if (x < 0 || y < 0 || x >= f.w || y >= f.h) return;
  const much = far ? light * (0.3 + (0.7 * before[sampleOf(x, y, f.w)]) / 255) : light;
  put(f, sx, sy, colour, much);
  if (size < 0.3) return;
  const reach = Math.ceil(size * 2.2);
  for (let j = -reach; j <= reach; j += 1) for (let i = -reach; i <= reach; i += 1) {
    const e = Math.sqrt(i * i + j * j);
    if (e > 0 && e <= size * 2.2) put(f, sx + i, sy + j, colour, much * ((i === 0 || j === 0) && size > 1 ? 0.85 : 0.55) * Math.exp((-1.25 * e) / size));
  }
}
const at = { x: 0, y: 0, z: 0 };

/**
 * How much of it all is left on the way to where the hole itself is seen, by its dark disc's cells: the crowd, the glow and the gas go over twelve rolls (`from`), the last suns over nine (`last`), evenly by the roll,
 * and none is left when all of the hole is there. (It went in the last four, and the galaxy's own dots, two in three, were back within one of them: a bunch at once.)
 */
const GOES = { from: 0.065, last: 0.125, none: 0.96 };
const goneBeside = (cells: number, from: number = GOES.from): number => (cells <= from ? 0 : cells >= GOES.none ? 1 : Math.log(cells / from) / Math.log(GOES.none / from));
const leftBeside = (cells: number, from: number = GOES.from): number => 1 - byRise(goneBeside(cells, from));
/** One of the suns by its own luck (0 to 1): each goes in a quarter of that way, one after another. */
const ownLeft = (gone: number, luck: number): number => 1 - byRise((gone - 0.75 * luck) / 0.25);
/**
 * THE GALAXY'S OWN CLOUDS DIM round about while one is among the last suns, so those stand against the dark: an eye that has them before it is set by them. Evenly by the roll, and back as the hole comes. (`nebula/live.ts` `hush`; the dots stay where they are and only their ink goes down.)
 */
const HUSH = { from: 3.2, to: 0.5, most: 0.74 };
export function gulfHush(f: Pick<OpenSystems, 'state' | 'rush' | 'starless' | 'portrait' | 'heartShare'>, camera: Camera): number {
  const hole = gulfHole(f);
  if (hole === null) return 0;
  const off = Math.hypot(camera.x - hole.x, camera.y - hole.y, camera.z - hole.z) * LY;
  if (off >= HUSH.from * 40) return 0;
  const root = rootOf((darkOf(hole) * LY) / DARK / LY_PER_SUN);
  return HUSH.most * byRolls(off, HUSH.from * Math.max(1, root / 4), HUSH.to * Math.max(1, root / 4)) * leftBeside((darkOf(hole) * LY * camera.focal) / off, GOES.last);
}
/** How much the hole's weight bends the way of light from far behind it, before its own look takes that over (`grand.ts` FADE_FROM, FADE_TO, in its own radii). */
export const bendsAt = (far: number): number => Math.min(1, Math.max(0, (far - 500) / 600));

/**
 * What the galaxy's own body gives for it, before it is drawn: where the hole's weight draws its stars aside, and how many of its grains stay (`body.ts` `aside`, `leaving`).
 * The crowd is paid for: as many grains go out, one after another, as suns of the gulf come (`Temp/last-gulf/check.cjs`, "dots").
 */
export function gulfAsks(f: Pick<DrawGas, 'state' | 'rush' | 'starless' | 'portrait' | 'heartShare' | 'w' | 'h'>, camera: Camera): { readonly aside?: { readonly x: number; readonly y: number; readonly off: number; readonly wide2: number }; readonly stay: number } {
  const hole = gulfHole(f);
  if (hole === null) return NOTHING;
  const c = sightOf(camera, hole);
  const off = Math.sqrt(c.x * c.x + c.y * c.y + c.z * c.z);
  if (off >= STARTS) return NOTHING;
  const rs = (darkOf(hole) * LY) / DARK;
  const cells = (darkOf(hole) * LY * camera.focal) / off;
  const last = 2.6 * rootOf(rs / LY_PER_SUN);
  const stay = 1 - Math.min(PAYS.most, PAYS.crowd * crowdShare(off) * leftBeside(cells) + PAYS.last * byRolls(off, last, 0.38 * last) * leftBeside(cells, GOES.last));
  const ahead = -(c.x * c.fx + c.y * c.fy + c.z * c.fz);
  const wide2 = ((2 * rs) / off) * camera.focal * camera.focal * bendsAt(off / rs);
  // (Under a tenth of a cell nothing moves.)
  if (ahead <= 0 || wide2 < 0.01) return { stay };
  return { stay, aside: { x: (-(c.x * c.rx + c.y * c.ry + c.z * c.rz) / ahead) * c.focal, y: (-(c.x * c.ux + c.y * c.uy + c.z * c.uz) / ahead) * c.focal, off: ahead / LY, wide2 } };
}
const NOTHING = { stay: 1 };
/** The black disc's radius in the hole's own. */
const DARK = Math.sqrt(27) / 2;
/** So much of the body's grains goes for the whole of the crowd, and for the last suns with their trails. */
const PAYS = { crowd: 0.5, last: 0.34, most: 0.66 };

/** Whether there is any of it here: the great hole, one standing within the nearest suns of it, and the galaxy lit. */
export function gulfHole(f: Pick<OpenSystems, 'state' | 'rush' | 'starless' | 'portrait' | 'heartShare'>): Hole | null {
  if (!gulfOn() || f.rush || f.starless || f.portrait === null || f.heartShare < 1 || SEEING.layer === 'weight') return null;
  const { state } = f;
  return state.features.omega ? state.holes.find((hole) => hole.giant === true && hole.truly !== undefined) ?? null : null;
}

export function drawGulf(f: DrawGas): void {
  GULF_SEEN.on = false;
  if (!gulfOn()) return;
  const hole = gulfHole(f);
  const { state, camera, w, h, pixels, farGround, still, portrait } = f;
  if (hole === null || f.shut) return;
  const c = sightOf(camera, hole);
  const off = Math.sqrt(c.x * c.x + c.y * c.y + c.z * c.z);
  if (off > BEGINS && state.visit?.heart === undefined) {
    if (off > BEGINS * 1.5) {
      dropGas();
      gulf = null;
    }
    return;
  }
  const seed = (portrait?.field?.seed ?? 0) >>> 0;
  const dark = darkOf(hole) * LY;
  const suns = Math.round(dark / DARK / LY_PER_SUN);
  if (gulf === null || gulf.seed !== seed || gulf.suns !== suns) gulf = makeGulf(seed, suns);
  const now = performance.now() / 1000;
  const gas = gasOf(seed, gulf.root, now);
  GULF_SEEN.made = (gas.cold < Infinity ? 1 : 0) + (gas.small < Infinity ? 1 : 0);
  const gone = goneBeside((dark * camera.focal) / off);
  const left = 1 - byRise(gone);
  const later = goneBeside((dark * camera.focal) / off, GOES.last);
  if (off >= STARTS || (left <= 0 && later >= 1)) return;
  const own = inksFor(f);
  if (before.length < w * h) before = new Uint8Array(w * h);
  before.fill(255);
  const risen = (since: number): number => (since === Infinity ? 0 : still || since === now ? 1 : byRise((now - since) / RISE));
  const thick = Math.min(1, shareOf(f.values, 'gasShare') / THIN);
  const { much } = GULF_SEEN;
  much.cold = SEEN.cold(off) * risen(gas.cold) * thick;
  much.small = SEEN.small(off) * risen(gas.small) * thick * left;
  much.gold = SEEN.gold(off) * left;
  layGas(pixels, w, h, c, gas.gases, much, own.gas, farGround, before);
  Object.assign(GULF_SEEN, { on: true, off, crowd: 0, sheet: 0, last: 0, trail: 0 });
  const ahead = -(c.x * c.fx + c.y * c.fy + c.z * c.fz);
  holeAt.x = ahead > 0 ? (-(c.x * c.rx + c.y * c.ry + c.z * c.rz) / ahead) * c.focal : 0;
  holeAt.y = ahead > 0 ? (-(c.x * c.ux + c.y * c.uy + c.z * c.uz) / ahead) * c.focal : 0;
  const bends = ahead > 0 ? 1 : 0;
  const { rs } = gulf;
  // The crowd of old suns.
  eachOfCrowd(gulf, off, (x, y, z, warm, luck, light) => {
    const tone = light * ownLeft(gone, (luck * 97) % 1) * (luck > 0.985 ? 1 : luck > 0.85 ? 0.85 : luck > 0.5 ? 0.62 : 0.42);
    if (tone <= UNSEEN) return;
    if (!find(c, w, h, off, rs, bends, x, y, z)) return;
    GULF_SEEN.crowd += 1;
    sun(f, seen.x, seen.y, own.crowd[(warm * 31) | 0], tone, luck > 0.985 ? 0.9 : 0, seen.past);
  });
  const day = simTime(state);
  // The young ones in their sheet, and the last.
  for (const o of gulf.sheet) {
    const light = ownLeft(later, o.great) * byRolls(off, o.from, o.from / 2.5);
    if (light <= UNSEEN) continue;
    placeOf(o, roundAt(o, day), at);
    if (!find(c, w, h, off, rs, bends, at.x, at.y, at.z)) continue;
    GULF_SEEN.sheet += 1;
    sun(f, seen.x, seen.y, own.young[(o.great * 15) | 0], light * (0.8 + 0.2 * o.great), (1.25 + 1.5 * o.great ** 3) * byRolls(off, 24, 6), seen.past);
  }
  for (const o of gulf.last) {
    const light = ownLeft(later, o.great) * byRolls(off, o.from, o.from / 1.9);
    if (light > UNSEEN) round(f, c, o, day, light, off, rs, bends, own);
  }
}
const byRise = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Dots in a trail. */
const TRAIL = 26;
/** One of the last suns, and the dotted trail of the way it came. */
function round(f: DrawGas, c: Sight, o: Round, day: number, light: number, off: number, rs: number, bends: number, own: Inks): void {
  const { w, h } = f;
  const here = roundAt(o, day);
  let from = roundAt(o, day - trailOf(o, off) * o.year);
  if (from > here) from -= Math.PI * 2;
  // (Dots, never a line: where they would lie closer than two cells every second one is let go, by its light, and then every fourth.)
  const apart = (trailOf(o, off) * Math.PI * 2 * o.a * c.focal) / off / TRAIL;
  for (let n = 1; n <= TRAIL; n += 1) {
    const stays = n % 2 === 1 ? byRise((apart - 1.5) / 0.8) : n % 4 === 2 ? byRise((apart * 2 - 1.5) / 0.8) : 1;
    if (light * stays <= UNSEEN) continue;
    const t = n / (TRAIL + 1);
    placeOf(o, from + (here - from) * t, at);
    if (!find(c, w, h, off, rs, bends, at.x, at.y, at.z)) continue;
    GULF_SEEN.trail += 1;
    put(f, seen.x, seen.y, own.trail, light * stays * Math.min(1, 1.15 * t ** 0.9));
  }
  placeOf(o, here, at);
  if (!find(c, w, h, off, rs, bends, at.x, at.y, at.z)) return;
  GULF_SEEN.last += 1;
  const { x, y, x2, y2, twice, past } = seen;
  const size = 0.6 + 0.9 * o.great + (0.7 + 0.5 * o.great) * byRolls(off, 0.05, 0.015);
  sun(f, x, y, own.young[(o.great * 15) | 0], light, size, past);
  if (twice) sun(f, x2, y2, own.young[(o.great * 15) | 0], light * 0.55, 0, false);
}
const sightOf = (camera: Camera, hole: Hole): Sight => ({ ...camera, x: (camera.x - hole.x) * LY, y: (camera.y - hole.y) * LY, z: (camera.z - hole.z) * LY });
