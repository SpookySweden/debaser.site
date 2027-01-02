/**
 * HEARTH on the page (docs/lanes/hearth/BRIEF.md): how much of a galaxy is drawn as a galaxy from here (`hearthNow`), which maps it has by now, and the drawing itself
 * (`drawHearth`), called by `draw-behind.ts` beside today's body. The sums are in `hearth.ts`, the maps in `../cyclical/hearth-map.ts`, the gas in a helper (`hearth-helper.ts`).
 *
 * THE HAND-OVER. The disc is one flat sheet, true only from outside: whole while one looks down on it steeply enough and its nearest gas is far enough off; nearer or flatter than
 * that today's body, which has depth, comes in its place, evenly, dot by dot; and while both are there the body's grains wear the disc's own colours.
 * THE GAS ARRIVES. In the first picture the maps are the smooth ones; when the gas has run, each place of the disc goes over to its own in its own time, all within two seconds: both
 * maps are dressed for the slant, and in every picture each place wears its share of the two (its numbers mixed instead, a birth among them would leap out in three steps).
 */
import { type Palette, dye, mix, pixel } from '../engine';
import { coarseMap, coarseSteps, dwarfMap, dwarfSteps, finer, sideOf, unitOf, withSuns } from '../cyclical/hearth-map';
import { askGas, askYoung, gasAsked, gasIdle, hurryYoung, youngAsked } from './hearth-helper';
import { BOX, CLOUDS_GONE, HEARTH, MAPS, SIDE, drawDisc, dress, heartTable, inksAt, leavesNow, newDress, putBack, readyHeart, type Dress, type Heart, type Inks, type Left } from './hearth';
import { drawRound, drawSealed, dressIn, heartIn, heartOf, lumpsOf, middleOf, readyWays, roundIn, wayInks, type Lens, type Lump, type Round, type Sealed, type Seeing, type WayInks } from './hearth-ways';
import { starInks } from '../seeing/looking';
import { alongOf, formRows, readyForms, type Ran } from '../cyclical/form-map';
import { LIVE_SIDE, QUIET_HEART, WHOLE, YOUNG_MAPS, leansTo, thickOf, type Form, type HeartLife } from '../cyclical/form-look';
import { dealtLie, flown, namedBy, sharesOf, standsBy, staysBy, stood, swarmOf, type Lies, type Shares, type Stand, type Swarm } from './hearth-suns';
import { GALAXIES_LIVE } from '../cyclical/galaxies-switch';
import { crowdShare } from '../cyclical/any-sun';
import { SUNS as SUNS_REAL } from '../cyclical/suns-switch';
import { POSTS, cloudsNow, deepNow, hasWay, wholeNow } from './posts';
import { drawGrainsIn, foldsMade, hazeNow, hazeReady, readyFolds } from './posts-haze';
import { ARMS } from './arms';
import { GIVES_WAY, bandNow } from './sky-band';
import { SUNS as ARM_SUNS, type ArmsLook } from './arms-seam';
import { HIDES, cloudsBefore, cloudsOf, cloudsReady, drawClouds } from './arms-clouds';
import { sunsIn, sunsReady } from './arms-suns';
import { GLOW, type Glow } from '../cyclical/glow';
import { dotsOf, drawDots, leftInks, lightOf, newSown, sow, sownBetween, sunInks, type Dots, type Sown } from './hearth-dots';
import { STAYS, crowdsOf, drawStays, dustRound, newCrowds, type Crowds } from './light-stays';
import type { Portrait, PortraitGrains } from './portrait';
import type { StarState } from './state';
import type { Camera } from './universe';

/**
 * How steeply one looks down, in degrees, and how far off the nearest gas is, in radii (`ball`: a giant's middle): gone at the first, whole at the second. (OMEGA's own road out of a spiral looks down at 13 to 27
 * degrees, `Temp/hearth/angles.cjs`: 14 for whole, as first thought, would never have been whole on some.)
 */
export const HANDS = { flat: [7, 12], near: [0.2, 1], ball: [0.3, 1.4] } as const;
/** How long the gas takes to arrive (seconds), and how long each place of it. */
/**
 * GALAXY ARMS: the flat disc gives way to the march by how far off what one goes to is (the galaxy's radii), over some seven rolls, and by nothing else, so that out is in. Low in the disc the march, which looks through
 * the dust, has a third of the light the flat sheet has: given over in one roll, two thirds of the light went with it.
 */
export const GIVES = { from: 0.58, to: 0.12 };
export const ARRIVES = { all: 2, each: 1.4 };
/** A slant is reckoned with in steps of this share, a new dress for each; and the flattest. */
const SLANT_STEP = 1.02;
const FLATTEST = 0.14;
/** Today's body has gone when the disc has this much of the galaxy: to the end, both were drawn. */
export const BODY_GONE = 0.7;
/** How much of today's body, its grains and what shines among them, is still there. */
export const bodyLeft = (by: number): number => Math.max(0, 1 - coming(by) / BODY_GONE);
/** How far the disc has come, and today's body gone: from the clouds' leaving on. */
const coming = (by: number): number => Math.max(0, (by - CLOUDS_GONE) / (1 - CLOUDS_GONE));
/**
 * The disc's own share meanwhile: a fifth of it quickly, as the light the clouds had goes with them, then slowly, then the rest; so that no roll of the wheel changes the light by much (evenly, one changed it by 6.1 in
 * 100). None while there are many clouds, all at 1.
 */
const discShare = (by: number, from: number, first: number): number => (by >= 1 ? 1 : by <= from ? 0 : first * (1 - Math.exp((from - by) / 0.04)) + (1 - first) * coming(by) ** 2);
/** A spiral's begins as the last of its clouds go, a dwarf's when they have gone. (By the page as it is, with its nebulae: `Temp/hearth/browser-live.cjs`, 2026-12-24.) */
const DISC_FROM = 0.1;
/** How many of the clouds' dots are still there: slowly fewer at first. */
const cloudsLeft = (by: number): number => (by >= CLOUDS_GONE ? 0 : 1 - (by / CLOUDS_GONE) ** 1.5);
/** How much brighter a spiral's own grains are as the dust before them lifts: most when it has just gone, no more once the disc is there (else that was a dip in the light, of up to 6 in 100). */
export const LIFTED = { most: 0.2, at: 0.12, until: 0.22 };
const lifted = (by: number): number => 1 + LIFTED.most * Math.max(0, Math.min(by / LIFTED.at, (LIFTED.until - by) / (LIFTED.until - LIFTED.at)));
/** So many of its own suns are single points on a disc. */
const POINTS = 700;

type Kind = 'dwarf' | 'spiral' | 'giant';
type Way = Seeing | 'natural';
type Point = { readonly x: number; readonly y: number; readonly z: number; readonly heat: number; readonly much: number };
/** What a dress is made for. */
type Fit = { readonly name: string; readonly map: Float32Array; readonly slant: number; readonly inks: Inks; readonly left: Left; /** In another way of seeing than NATURAL. */ readonly in: { readonly way: Seeing; readonly inks: WayInks; readonly middle: Float32Array | null } | null; /** GALAXIES THAT LIVE: whose maps they are, and the shape its life has given it (none: what it grows to). */ readonly formed?: Formed | null };
/** `ran`: its own young gas, once that has run; `few`: the same by every fourth place. */
type Formed = { readonly seed: number; readonly form: Form; readonly heart: HeartLife; readonly ran: Ran | null; readonly few: Ran | null };
/** A run of its young gas: its maps at each of its young ages (null: not run yet), the same by every fourth place, where its suns stand in them, and for how many pictures it has been coming. */
type Run = { readonly maps: (Float32Array | null)[]; readonly few: (Float32Array | null)[]; readonly lies: (Float32Array | null)[]; come: number };
type Look = {
  kind: Kind; seed: number; /** How many places a side its maps and dresses have. */ readonly side: number;
  /** What is drawn now, the smooth maps or the gas's; the gas's as they came, and with the suns' light in them; and when the gas began to arrive (the sky's clock; NaN: it hasn't, or is there). */
  map: Float32Array | null; gas: Float32Array | null; lit: Float32Array | null; from: number;
  /** While it arrives: the two dresses, the smooth one and the gas's (that one made first, then it begins). */
  was: Dress | null; comes: { dress: Dress; readonly of: Fit; rows: number } | null;
  /** What it wears, for which slant and age (`worn`); the next one, so many rows of it made; and one to spare. */
  dress: Dress | null; worn: string; next: { dress: Dress; readonly of: Fit; rows: number } | null; spare: Dress | null;
  heart: Heart | null; inks: Inks | null; inked: string;
  /** The way it is seen in; its inks in any but NATURAL; how many old suns the middle of a map has (`heartOf`), and what LEFT counts there; the dark part's lumps. */
  way: Way; ways: WayInks | null; olds: { readonly of: Float32Array; readonly much: number; readonly middle: Float32Array } | null; lumps: Lump[] | null;
  points: Point[] | null; tints: Uint32Array | null; tintAt: number;
  /** DOTS AND GLOW: its suns as dots, their inks, what they wear with each of its dresses (null: they are not looked at so); and its gas, dust and glow as they are drawn, on their way to what they are. */
  few: { readonly of: Float32Array; readonly map: Float32Array } | null;
  /** GALAXIES THAT LIVE: the maps of its own young gas and where its suns stand in them (null: not run yet), and for how many pictures they have been coming; each sun's shares, and for what its places are. */
  own: { readonly quick: Run; readonly whole: Run } | null; readonly stands: { named: string; kept: (Stand | null)[][]; at: (Stand | null)[] };
  /** GALAXIES THAT LIVE: whether its grown gas's whole run has been asked for (the small one's maps are there first). */ whole: boolean;
  dealt: Float32Array | null; shares: Shares | null; stand: string; swarm: Swarm<PortraitGrains & { readonly far?: Uint8Array }> | null;
  dots: Dots | null; suns: Uint32Array | null; sown: WeakMap<Dress, Sown>; /** From one dress's to the next's they go over some pictures (`TURNS`): what they wore, how many have gone by, and between the two. */ turn: { readonly from: Sown; gone: number } | null; mid: Sown | null; mist: { gas: number; dust: number; glow: number } | null;
  /** The shape its life gives it in this picture; and the whole maps of that shape for the way into it, made and in the making (`wayMapOf`). */
  formed: Formed | null; wayMap: WayMap | null; wayMaking: WayMap | null;
  /** How much of it the last picture had. */
  last: number;
  /** What its first picture will need, a piece a picture (`readying`), and for which maps. */
  readying: Generator<void, void> | null; readyFor: Float32Array | null;
  /** THE LIGHT STAYS: its light by place, looked straight down on, and for what it was made; and the next one, so many rows of it made. */
  stays: { readonly crowds: Crowds; readonly of: string; readonly map: Float32Array } | null; staying: { readonly dress: Dress; readonly crowds: Crowds; readonly heart: Heart | null; readonly of: Fit; rows: number } | null;
  /** How much of that light is told sun by sun just now (`amongShare`), and how far they have come into their own (`STAYS.grown`) and how much of each is still there (`STAYS.lets`). */
  tells: number; grown: number; keeps: number;
};
type WayMap = { readonly of: Float32Array; readonly name: string; readonly formed: Formed | null; readonly map: Float32Array; row: number };
/** By the galaxy: kept with it, for whoever looks at it again. */
const LOOKS = new Map<number, Look>();
const KEPT = 10;
function lookOf(kind: Kind, seed: number): Look {
  let look = LOOKS.get(seed);
  if (look !== undefined && look.kind === kind) {
    LOOKS.delete(seed);
    LOOKS.set(seed, look);
    return look;
  }
  look = { kind, seed, side: GALAXIES_LIVE.on && kind === 'spiral' ? LIVE_SIDE : SIDE, whole: false, dealt: null, shares: null, stand: '', stands: { named: '', kept: [], at: [] }, swarm: null, map: null, gas: null, lit: null, from: Number.NaN, was: null, comes: null, dress: null, worn: '', next: null, spare: null, heart: null, inks: null, inked: '', way: 'natural', ways: null, olds: null, lumps: null, points: null, tints: null, tintAt: 0, few: null, own: null, dots: null, suns: null, sown: new WeakMap(), turn: null, mid: null, mist: null, last: 0, stays: null, staying: null, tells: 0, grown: 0, keeps: 1, formed: null, wayMap: null, wayMaking: null, readying: null, readyFor: null };
  LOOKS.set(seed, look);
  if (LOOKS.size > KEPT) LOOKS.delete(LOOKS.keys().next().value as number);
  return look;
}
/** Forgets every galaxy's look (the checks). */
export const forgetHearth = (): void => LOOKS.clear();

/** What a galaxy's first picture from outside needs, made with it, a piece at a time (`galaxies.ts`): so none of it falls into one picture. */
export function* hearthSteps(kind: Kind, seed: number, made: { readonly systems: readonly { readonly x: number; readonly z: number; readonly heat: number }[]; readonly portrait: Portrait }): Generator<void, void, void> {
  if (!HEARTH.on) return;
  if (kind !== 'dwarf') readyHeart(kind === 'giant' ? 'giant' : 'disc');
  if (GALAXIES_LIVE.on) readyForms();
  yield* readyWays();
  yield;
  if (kind === 'giant') return;
  const { radius, grains } = made.portrait;
  const smooth = kind === 'dwarf' ? yield* dwarfSteps(seed, radius, grains) : yield* coarseSteps(kind, seed);
  yield;
  const look = lookOf(kind, seed);
  look.map ??= withSuns(look.side === SIDE ? smooth : finer(smooth), unitOf(kind, radius), made.systems);
  waitsNow();
  leavesNow();
  if (POSTS.on && kind === 'spiral') yield* readyFolds();
  yield;
  // (GALAXIES THAT LIVE: where its suns stand till its gas has run.)
  if (look.side !== SIDE) {
    look.dealt ??= dealtLie(seed);
    yield;
  }
  look.points ??= pointsOf(grains, unitOf(kind, radius));
  if (!GLOW.on) return;
  yield;
  look.dots ??= dotsOf(grains, unitOf(kind, radius));
}

/** From so few lumps on a young one begins to wear its grown gas (the last of its young ages goes over to it). */
const GROWN_FROM = 0.34;
/** Spiral `seed` is being made ahead: its gas may run. */
export function hearthAhead(kind: Kind, seed: number, rag = 1): void {
  if (!HEARTH.on || kind !== 'spiral') return;
  // (GALAXIES THAT LIVE: while it is lumps there is nothing of its grown gas to see, and the helper has its young gas to run.)
  if (GALAXIES_LIVE.on && rag >= GROWN_FROM) return;
  const look = lookOf(kind, seed);
  if (look.gas === null && !gasAsked(seed)) askGas(seed, (map) => void (look.gas = map), look.side === SIDE ? null : 'small');
}

const over = ([a, b]: readonly [number, number], v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** (By how many times as far: each roll of the wheel is as great a step.) */
const LOG_NEAR = [Math.log(HANDS.near[0]), Math.log(HANDS.near[1])] as const;
const LOG_BALL = [Math.log(HANDS.ball[0]), Math.log(HANDS.ball[1])] as const;
const evenly = ([a, b]: readonly [number, number], v: number): number => Math.max(0, Math.min(1, (v - a) / (b - a)));
/** GALAXIES THAT LIVE: a young one is thick (`form-look.ts` thickOf): its maps are one sheet, so the sheet is leaned toward the eye by as much. The camera itself is nobody's to move. */
/** The camera as it stands to a sheet leaned so (turned about the galaxy's middle by its own level line: the middle stays where it is on the screen). `by`: how much of that. */
export function leaned(camera: Camera, thick: number, by: number): Camera {
  const far = Math.hypot(camera.x, camera.y, camera.z);
  if (thick <= 0 || by <= 0 || far < 1e-6) return camera;
  const high = Math.abs(camera.y) / far;
  const more = (Math.asin(leansTo(high, thick)) - Math.asin(Math.min(1, high))) * by;
  if (more < 1e-4) return camera;
  const { rx, ry, rz } = camera;
  const up = rz * camera.x - rx * camera.z;
  const s = Math.sin(more) * (up * (camera.y >= 0 ? 1 : -1) >= 0 ? 1 : -1);
  const c = Math.cos(more);
  const turned = (x: number, y: number, z: number): readonly [number, number, number] => {
    const along = (rx * x + ry * y + rz * z) * (1 - c);
    return [x * c + (ry * z - rz * y) * s + rx * along, y * c + (rz * x - rx * z) * s + ry * along, z * c + (rx * y - ry * x) * s + rz * along];
  };
  const [[x, y, z], [fx, fy, fz], [ux, uy, uz]] = [turned(camera.x, camera.y, camera.z), turned(camera.fx, camera.fy, camera.fz), turned(camera.ux, camera.uy, camera.uz)];
  return { ...camera, x, y, z, fx, fy, fz, ux, uy, uz };
}
/** How much of the galaxy is drawn as a galaxy, from where `camera` stands (0 to 1): by how steeply one looks down on it, and how far off its nearest gas is. (`size`, `thick`: as its life has made it.) */
export function outsideNow(kind: Kind, camera: { readonly x: number; readonly y: number; readonly z: number }, unit: number, size = 1, thick = 0): number {
  const [rho, high] = [Math.hypot(camera.x, camera.z) / unit, Math.abs(camera.y) / unit];
  const far = Math.hypot(rho, high);
  if (kind === 'giant') return evenly(LOG_BALL, Math.log(Math.max(1e-6, far)));
  const near = size === 1 ? Math.hypot(Math.max(0, rho - 1), high) : Math.hypot(Math.max(0, rho - size), high) / size;
  const steep = high / Math.max(1e-6, far);
  return evenly(LOG_NEAR, Math.log(Math.max(1e-6, near))) * over(HANDS.flat, (Math.asin(thick > 0 ? leansTo(Math.min(1, steep), thick) : steep) * 180) / Math.PI);
}

/** How long each place of the maps waits before its gas arrives, 0 to 1: by lumps some ten places wide, so that it comes in patches and not as a curtain. */
let waits: Float32Array | null = null;
function waitsNow(): Float32Array {
  if (waits !== null) return waits;
  waits = new Float32Array(SIDE * SIDE);
  const at = (x: number, y: number): number => ((Math.imul(Math.imul(x + 37, 374761393) ^ Math.imul(y + 91, 668265263), 1274126177) >>> 8) & 0xffff) / 65535;
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
    const [u, v] = [x / 10, y / 10];
    const [X, Y] = [Math.floor(u), Math.floor(v)];
    const [p, q] = [u - X, v - Y].map((t) => t * t * (3 - 2 * t));
    waits[y * SIDE + x] = (at(X, Y) * (1 - p) + at(X + 1, Y) * p) * (1 - q) + (at(X, Y + 1) * (1 - p) + at(X + 1, Y + 1) * p) * q;
  }
  return waits;
}
/** The dress `since` seconds after the gas began to arrive, place by place, into `out`. */
export function arriving(was: Dress, comes: Dress, since: number, out: Dress): void {
  const wait = waitsNow();
  const [a, b, c, n] = [was.cells, comes.cells, out.cells, out.n];
  // (By the places of `waits`, and of the one before, which may have half as many a side.)
  const [waited, had] = [n / SIDE, n / was.n];
  const late = (ARRIVES.all - ARRIVES.each) / Math.max(1e-6, ARRIVES.each);
  const now = since / Math.max(1e-6, ARRIVES.each);
  const byWait = 1 / waited;
  const byHad = 1 / had;
  for (let y = 0, i = 0; y < n; y += 1) for (let x = 0, w = Math.floor(y * byWait) * SIDE, o = Math.floor(y * byHad) * was.n; x < n; x += 1, i += 1) {
    const t = now - wait[w + ((x * byWait) | 0)] * late;
    const k = t <= 0 ? 0 : t >= 1 ? 256 : (t * 256) | 0;
    const p = a[o + ((x * byHad) | 0)];
    const q = b[i];
    c[i] = ((((p & 0xff00ff) * (256 - k) + (q & 0xff00ff) * k) >>> 8) & 0xff00ff) | ((((p >>> 8) & 0xff00ff) * (256 - k) + ((q >>> 8) & 0xff00ff) * k) & 0xff00ff00);
  }
}

export type HearthAsk = { /** How far the view has risen out of the galaxy (`waveOf`). */ readonly wave: number; readonly palette: Palette; readonly still: boolean; readonly ground: number; /** 0 its first suns, 1 burnt out. */ readonly age: number; /** How much of its gas, and of its young suns, it has left. */ readonly gas: number; readonly young: number; /** The way it is seen in (none: NATURAL). */ readonly way?: Way; /** DOTS AND GLOW: its gas, dust and glow by the law (none: as galaxies were). */ readonly mist?: Glow | null; /** GALAXIES THAT LIVE: its shape by now (none: what it grows to), and how its heart lives. */ readonly form?: Form | null; readonly heart?: HeartLife };
/** What the last picture had of a galaxy seen whole: how much, and whether the way asked for is still being made (then the picture before it stands: `../seeing/passage.ts`). */
export const hearthSeen = { by: 0, waits: false };
/** So many rows of a new dress a picture: a quarter of it, a millisecond (and of one with more places a side as many places). */
const ROWS = SIDE / 4;
const rowsOf = (n: number): number => Math.max(1, Math.floor((ROWS * SIDE) / n));
/** The maps a dress is made of, rows `from` to `to`: a galaxy's own, or as its life has made them by now (each row read right after it is written, so one sheet serves them all). */
let formedSheet: Float32Array | null = null;
function mapFor({ map, formed }: Pick<Fit, 'map' | 'formed'>, n: number, from: number, to: number): Float32Array {
  const own = sideOf(map);
  if (own === n && (formed === undefined || formed === null)) return map;
  if (n !== FEW && (formedSheet === null || formedSheet.length < n * n * MAPS)) formedSheet = new Float32Array(n * n * MAPS);
  const sheet = n === FEW || formedSheet === null ? new Float32Array(n * n * MAPS) : formedSheet;
  // (A dress with half as many places a side as its maps, a first picture's, reads between them.)
  if (formed === undefined || formed === null) {
    formRows(map, own, 0, WHOLE, sheet, from, to, null, own / n);
    return sheet;
  }
  // (At its full size, all of the maps: it is drawn as small as it is, `sizeOf`. Made small in them, it had a quarter of their places and was soft.)
  formRows(map, own, formed.seed, { ...formed.form, size: 1 }, sheet, from, to, own === FEW ? formed.few : formed.ran, own / n, formed.heart.clear);
  return sheet;
}
/** GALAXIES THAT LIVE: how large it is by now, against its full size, as it is drawn (a giant, which is only its heart, and one that doesn't live: whole). */
const sizeOf = (formed: { readonly form: Form } | null | undefined): number => (formed === undefined || formed === null ? 1 : formed.form.size);
/** A shape in the steps a dress is made anew at: a fortieth. */
const fortieth = (v: number): number => Math.round(v * 40) / 40;
/** `goesOn`: the picture's first asking, by which its own young gas comes on; else it only looks. */
function formStep(look: Look, ask: HearthAsk, goesOn = true): Formed | null {
  const { form } = ask;
  // (A giant has no disc; a dwarf's maps are lumps as they are: it only grows.)
  if (!GALAXIES_LIVE.on || form === undefined || form === null || look.kind === 'giant') return null;
  const of: Form = look.kind === 'dwarf' ? { size: fortieth(form.size), rag: 0, arms: 1, round: 0 } : { size: fortieth(form.size), rag: fortieth(form.rag), arms: fortieth(form.arms), round: fortieth(form.round) };
  const { feeds, blaze, clear } = look.kind === 'spiral' ? ask.heart ?? QUIET_HEART : QUIET_HEART;
  const heart: HeartLife = { feeds, blaze: fortieth(blaze), clear: fortieth(clear) };
  if (of.size === 1 && of.rag === 0 && of.arms === 1 && of.round === 0 && heart.blaze === 0 && heart.clear === 0) return null;
  // (Its own young gas runs while it is lumps; it comes over the dealt ones in some steps, and once it is a disc it is let go: some four megabytes.)
  const { own } = look;
  if (!goesOn) return { seed: look.seed, form: of, heart, ran: null, few: null };
  if (of.rag === 0) look.own = null;
  else youngAhead(look, of.rag, ask.still);
  const quick = ranOf(look.own?.quick, QUICK_COMES, null);
  const whole = ranOf(look.own?.whole, OWN_COMES, quick);
  return { seed: look.seed, form: of, heart, ran: whole?.[0] ?? null, few: whole?.[1] ?? null };
}
const noRun = (come: number): Run => ({ maps: Array.from({ length: YOUNG_MAPS }, () => null), few: Array.from({ length: YOUNG_MAPS }, () => null), lies: Array.from({ length: YOUNG_MAPS }, () => null), come });
/**
 * Spiral `seed`'s young gas asked for while one is still on the map: the small run of the two ages it stands between, so that it is there when one arrives; and kept with the galaxy, for the way back. `perhaps`: it is only one of
 * those one might go to, so only when the helper has nothing else to do. Whether it is there already (or none is needed).
 */
export function gasSoon(seed: number, rag: number, perhaps: boolean): boolean {
  if (!HEARTH.on || !GALAXIES_LIVE.on) return true;
  const known = LOOKS.get(seed);
  // (Near enough to grown, its grown gas too: `hearthAhead`.)
  if (rag < GROWN_FROM && (known?.gas ?? null) === null && !gasAsked(seed) && (!perhaps || gasIdle())) {
    hearthAhead('spiral', seed, rag);
    return false;
  }
  if (rag <= 0) return (known?.gas ?? null) !== null;
  const wants = agesOf(rag).find((k) => (known?.own?.quick.maps[k] ?? null) === null && (known?.own?.whole.maps[k] ?? null) === null);
  if (wants === undefined) return true;
  if (youngAsked(seed, wants, true)) {
    if (!perhaps) hurryYoung(seed, wants, true);
    return false;
  }
  if (perhaps && !gasIdle()) return false;
  askYoung(seed, wants, true, (map, lie) => held(lookOf('spiral', seed), wants, true, map, lie));
  return false;
}
/** So many galaxies' young gas is kept at once (some ten megabytes each). */
const HELD = 4;
/** What of galaxy `look`'s young gas has run, put where it belongs; the longest not looked at of too many lets its own go. */
function held(look: Look, which: number, quick: boolean, map: Float32Array, lie: Float32Array): void {
  // (Come while nobody looks, it is simply there.)
  const at = look.last === 0;
  if (look.own === null) {
    const others = [...LOOKS.values()].filter((each) => each !== look && each.own !== null);
    for (const each of others.slice(0, Math.max(0, others.length - HELD + 1))) if (each.last === 0) each.own = null;
  }
  const runs = (look.own ??= { quick: noRun(at ? QUICK_COMES : 0), whole: noRun(at ? OWN_COMES : 0) });
  const to = quick ? runs.quick : runs.whole;
  to.maps[which] = map;
  to.few[which] = fewer(map);
  to.lies[which] = lie;
}
/** Which of its young ages it stands between (the grown one is the last). */
const agesOf = (rag: number): readonly number[] => {
  const first = Math.min(YOUNG_MAPS - 1, Math.floor(alongOf(rag, YOUNG_MAPS)));
  return [first, first + 1].filter((k) => k < YOUNG_MAPS);
};
/** Asks for its young gas, one run at a time: first the small ones of the two ages it stands between, which are there in a moment, then the whole ones, and then the age after; and brings on by a picture those that have come. */
function youngAhead(look: Look, rag: number, still: boolean): void {
  const needs = agesOf(rag);
  const after = needs[needs.length - 1] + 1;
  const { own } = look;
  const lacks = (run: Run | undefined, k: number): boolean => run === undefined || run.maps[k] === null;
  const small = needs.find((k) => lacks(own?.quick, k) && lacks(own?.whole, k));
  const wants = small ?? [...needs, after].find((k) => k < YOUNG_MAPS && lacks(own?.whole, k));
  const quick = small !== undefined;
  // (Asked for from the map, it may lie under what has been pointed at since.)
  if (wants !== undefined) hurryYoung(look.seed, wants, quick);
  if (wants !== undefined && ![0, 1, 2].some((k) => youngAsked(look.seed, k, true) || youngAsked(look.seed, k, false))) askYoung(look.seed, wants, quick, (map, lie) => held(look, wants, quick, map, lie));
  if (own === null) return;
  for (const [run, most] of [[own.quick, QUICK_COMES], [own.whole, OWN_COMES]] as const) if (run.come < most && needs.every((k) => run.maps[k] !== null)) run.come = still || look.last === 0 ? most : run.come + 1;
}
/** What of a run is drawn, over the one before it: its maps, and the same by every fourth place. */
function ranOf(run: Run | undefined, most: number, under: readonly [Ran, Ran] | null): readonly [Ran, Ran] | null {
  const share = run === undefined ? 0 : Math.floor((run.come / most) * 12) / 12;
  if (run === undefined || (share === 0 && under === null)) return null;
  return [{ maps: run.maps, share, quick: under?.[0] ?? null }, { maps: run.few, share, quick: under?.[1] ?? null }];
}
/** The same runs, for where its suns stand, over the lumps it is dealt. */
const liesOf = (look: Look): Lies[] => {
  const { own } = look;
  const dealt = (look.dealt ??= dealtLie(look.seed));
  return [{ lies: Array.from({ length: YOUNG_MAPS }, () => dealt), share: 1 }, ...(own === null ? [] : [{ lies: own.quick.lies, share: Math.floor((own.quick.come / QUICK_COMES) * 12) / 12 }, { lies: own.whole.lies, share: Math.floor((own.whole.come / OWN_COMES) * 24) / 24 }])];
};
/** In so many pictures the small run comes over the dealt lumps. */
const QUICK_COMES = 30;
/** In so many pictures its own young gas comes over the dealt lumps (two seconds). */
const OWN_COMES = 120;
const ranName = (ran: Ran | null | undefined): string => (ran === null || ran === undefined ? '' : `${ran.share.toFixed(2)}${ran.maps.map((map) => (map === null ? 0 : 1)).join('')}${ran.share >= 1 ? '' : ranName(ran.quick)}`);
const formName = (formed: Formed | null): string => (formed === null ? '' : `|${formed.form.size}/${formed.form.rag}/${formed.form.arms}/${formed.form.round}/${formed.heart.blaze}/${formed.heart.clear}/${ranName(formed.ran)}`);
/** Goes on with a dress; whether it is done. */
function sewn(job: { dress: Dress; readonly of: Fit; rows: number }, rows: number): boolean {
  const { slant, inks, left } = job.of;
  const { n } = job.dress;
  const to = Math.min(n, job.rows + rows);
  const map = mapFor(job.of, n, job.rows, to);
  if (job.of.in === null) dress(map, n, slant, inks, left, job.dress, job.rows, to);
  else dressIn(job.of.in.way, map, n, slant, job.of.in.inks, left, job.of.in.middle, job.dress, job.rows, to);
  // (DOTS AND GLOW: its dots are sown in the picture after its last rows, so that no picture has both to make.)
  const done = to === n && (left.glow === undefined || job.rows === n || rows === n);
  job.rows = to;
  return done;
}
/** DOTS AND GLOW: its suns are dots where one sees them, in NATURAL and in what is left of them. */
const dotted = (way: Way): boolean => way === 'natural' || way === 'left';
/** How far a galaxy's gas, dust and glow may go in a picture: they are slow (minutes), but the meetings may come to be known while one looks, and then it goes there evenly, in seconds. */
const MIST_STEP = 0.0015;
/** The law's gas, as the cold gas shows it: whole while over five parts in eight are left. */
const COLD = 1.6;
/** Its gas, dust and glow brought on by a picture; (`at once`: there is no picture before this one). */
function misted(look: Look, law: Glow | null, atOnce: boolean): void {
  if (law === null) {
    look.mist = null;
    return;
  }
  const { mist } = look;
  const on = (was: number, to: number): number => (atOnce ? to : was + Math.max(-MIST_STEP, Math.min(MIST_STEP, to - was)));
  if (mist === null) look.mist = { gas: law.gas, dust: law.dust, glow: law.glow };
  else [mist.gas, mist.dust, mist.glow] = [on(mist.gas, law.gas), on(mist.dust, law.dust), on(mist.glow, law.glow)];
}
const fiftieth = (v: number): number => Math.round(v * 50) / 50;
/** So many pictures: fewer than the next dress takes to make, for it is made in the last one's place. (At once, a dot behind thick dust leapt by a seventh.) */
const TURNS = 4;
/**
 * GALAXIES THAT LIVE: what of a young one's light is a glow whatever its dust: gas round suns just born shines by itself (that is what the rose and the pale blue of it are), and while it is lumps nearly all its suns are just born.
 */
const SHINES = 0.85;
/**
 * ...and its arms stay lit longer than its light as a whole does: with less gas suns are born only where it is still pressed, and that is in the arms, so there it thins later. The share of a whole one's young light its arms show
 * is its own share to this power (while it has arms; with none, its own share). An ESTIMATE, by the bench's grown one.
 */
const ARMS_LIT = 0.3;
/** How white its greatest births burn in their middle. */
const HOT = 0.35;
const youngIn = (look: Look, ask: HearthAsk): number => (GALAXIES_LIVE.on && look.kind === 'spiral' && ask.form ? Math.max(0, ask.young) ** (1 - (1 - ARMS_LIT) * ask.form.arms) : ask.young);
/** How much of everything a dress is made with, in steps of a fiftieth. (With a glow the young suns go by half steps: it takes from them too, and where both fell at once a birth leapt by a tenth.) */
function leftNow(look: Look, ask: HearthAsk): Left {
  const { mist } = look;
  const lit = youngIn(look, ask);
  const young = fiftieth(lit);
  if (GALAXIES_LIVE.on && look.kind === 'spiral' && mist !== null && ask.form) return { gas: fiftieth(Math.min(1, COLD * mist.gas) ** (1 - (1 - ARMS_LIT) * ask.form.arms)), young: Math.round(lit * 100) / 100, dust: fiftieth(mist.dust), glow: fiftieth(mist.glow + (1 - mist.glow) * SHINES * ask.form.rag), hot: HOT };
  return mist === null ? { gas: fiftieth(ask.gas), young } : { gas: fiftieth(Math.min(1, COLD * mist.gas)), young: Math.round(lit * 100) / 100, dust: fiftieth(mist.dust), glow: fiftieth(mist.glow) };
}
/** A galaxy's maps by every fourth place, and a dress for them. */
const FEW = SIDE / 4;
const FULL = [newDress(FEW), newDress(FEW)] as const;
function fewer(map: Float32Array): Float32Array {
  const out = new Float32Array(FEW * FEW * MAPS);
  const n = sideOf(map);
  const by = n / FEW;
  for (let y = 0; y < FEW; y += 1) for (let x = 0; x < FEW; x += 1) for (let q = 0; q < MAPS; q += 1) out[(y * FEW + x) * MAPS + q] = map[((y * by + by / 2) * n + x * by + by / 2) * MAPS + q];
  return out;
}
/** How much light a heart sends, seen from a slant, as `lightOf` counts a disc's. */
function heartOn({ a, reach, flat }: Heart, slant: number): number {
  const many = a.length / 3;
  let s = 0;
  // (Its place in the table is the root of how near a line of sight passes.)
  for (let i = 0; i < many; i += 1) s += (0.3 * a[i * 3] + 0.5 * a[i * 3 + 1] + 0.2 * a[i * 3 + 2]) * ((i + 1) ** 4 - i ** 4);
  const down = 1 / (slant * slant);
  return s * Math.PI * (reach / many ** 2) ** 2 * Math.sqrt(down + (1 - down) / (flat * flat));
}
/** GALAXIES THAT LIVE: how many of a spiral's suns are seen one by one whatever its glow is (as if that share of it were gone): fewer while it is lumps, for fewer are born; never next to none. ESTIMATES, by eye. */
const SUNS = { young: 0.11, grown: 0.3 } as const;
/** Its suns brought to where they stand by now: in steps too small to see, for it goes on for minutes. */
function standing(look: Look, form: Form | null | undefined, portrait: Portrait, unit: number): void {
  if (look.kind !== 'spiral' || !GALAXIES_LIVE.on) return;
  look.dots ??= dotsOf(portrait.grains, unit);
  const [rag, arms] = form === null || form === undefined ? [0, 1] : [form.rag, Math.min(form.arms, 1 - form.round)];
  const runs = rag > 0 ? liesOf(look) : [];
  const named = namedBy(runs);
  const stand = `${Math.round(rag * 400)}|${Math.round(arms * 400)}|${named}`;
  if (look.stand === stand || (look.stand === '' && rag <= 0 && arms >= 1)) return;
  look.stand = stand;
  const shares = (look.shares ??= sharesOf(look.dots));
  const { stands } = look;
  if (stands.named !== named) Object.assign(stands, { named, at: standsBy(shares, runs, stands.kept) });
  stood(shares, stands.at, alongOf(rag, stands.at.length), arms, look.dots.at);
}
/** The grains one flies among, as its young gas has those of them by now that its dots are too (null: where they always stood). */
export function swarmNow(portrait: Portrait, form: Form | null): Swarm<PortraitGrains & { readonly far?: Uint8Array }> | null {
  const field = portrait.field as { readonly kind?: Kind; readonly seed: number } | undefined;
  if (!GALAXIES_LIVE.on || form === null || field?.kind !== 'spiral') return null;
  const look = LOOKS.get(field.seed);
  const arms = Math.min(form.arms, 1 - form.round);
  if (look === undefined || look.kind !== 'spiral' || (form.rag <= 0 && form.size > 0.999 && arms > 0.999)) return null;
  const unit = unitOf('spiral', portrait.radius);
  if (look.swarm === null || look.swarm.of !== portrait.grains) look.swarm = swarmOf(portrait.grains, unit);
  const runs = form.rag > 0 ? liesOf(look) : [];
  flown(look.swarm, runs, alongOf(form.rag, runs[0]?.lies.length ?? 0), arms, unit * form.size);
  return look.swarm;
}
/** What its dots wear with a dress (made with it, before it is worn). */
function sown(look: Look, d: Dress, of: Omit<Fit, 'name'>, age: number, portrait: Portrait, unit: number, palette: Palette): void {
  if (of.left.glow === undefined || !(of.in === null || dotted(of.in.way))) return;
  look.dots ??= dotsOf(portrait.grains, unit);
  look.suns ??= of.in === null ? sunInks(palette) : leftInks(of.in.inks.left);
  let own = look.sown.get(d);
  if (own === undefined) look.sown.set(d, (own = newSown(look.dots.n)));
  const spent = look.kind !== 'spiral' || of.formed === undefined || of.formed === null ? 0 : 1 - of.formed.form.arms;
  const { shares } = look;
  sow(look.dots, d, BOX, look.suns, age, of.left.glow, look.kind === 'dwarf', own, 1, spent, spent > 0 && shares !== null ? (n, far) => staysBy(shares, n, far, spent) : null);
  // (What the glow loses as it goes, by every fourth place of the maps: the same dress with all of it, and with less; and the heart's. By a dress's own step of the glow it would jump with each new dress.)
  if (look.few?.of !== of.map) look.few = { of: of.map, map: fewer(of.map) };
  const less = Math.min(0.8, of.left.glow);
  const [whole, dim] = [1, less].map((glow, k) => {
    const left = { ...of.left, glow };
    const small = mapFor({ map: (look.few as { readonly map: Float32Array }).map, formed: of.formed }, FEW, 0, FEW);
    return lightOf(of.in === null ? dress(small, FEW, of.slant, of.inks, left, FULL[k]) : dressIn(of.in.way, small, FEW, of.slant, of.in.inks, left, of.in.middle, FULL[k]), BOX, of.slant);
  });
  own.lost = Math.max(0, whole - dim) / (1 - less);
  if (of.in !== null || look.kind !== 'spiral') return;
  const [all, some] = [1, HEART_KEEPS].map((much) => heartOn(heartTable(of.inks, 'disc', much), of.slant));
  own.lost += Math.max(0, all - some);
}

/** DOTS AND GLOW: a spiral's heart keeps so much of its light whatever it has lost: it is a crowd of suns. */
const HEART_KEEPS = 0.35;
/** GALAXIES THAT LIVE: its heart is what has sunk to its middle: three parts in ten while it is lumps (the bench's own), and more with every meeting. */
const heartBy = (look: Look, formed: { readonly form: Form; readonly heart: HeartLife } | null): number => (formed === null ? 1 : 1 + 7 * formed.heart.blaze - 0.6 * formed.heart.clear * (1 - formed.heart.blaze)) * (GALAXIES_LIVE.on && look.kind === 'spiral' ? 1 - (1 - HEART) * (formed?.form.arms ?? 1) : 1) * (formed === null ? 1 : (1 - 0.55 * formed.form.rag) * (1 + 0.8 * formed.form.round));
/** ...and with finer gas about it a whole one's heart is so much of HEARTH's: as bright as it was it stood as one flat ball before the clumps that go round it; as they go it has the middle to itself again. By eye. */
const HEART = 0.5;
const AMBER = 0.42;
/** Its inks and the light in its middle, for its age and the way it is seen in. */
function inked(look: Look, wants: string, age: number, gas: number, much: number, ask: HearthAsk, glow = 1, heart = 1): void {
  if (look.inks !== null && look.inked === wants) return;
  look.inked = wants;
  // (GALAXIES THAT LIVE: an old spiral's light stays amber: to light red it goes only as the last of it goes out, and its dots, which are amber too, lay before a salmon glow.)
  look.inks = inksAt((name) => dye(ask.palette, name), GALAXIES_LIVE.on && look.kind === 'spiral' ? Math.min(age, AMBER) : age, look.kind === 'dwarf');
  if (look.way === 'natural') {
    look.ways = null;
    look.heart = look.kind === 'dwarf' ? null : heartTable(look.inks, look.kind === 'giant' ? 'giant' : 'disc', look.kind === 'giant' ? 1 : (HEART_KEEPS + (1 - HEART_KEEPS) * glow) * heart);
  } else {
    look.ways = wayInks((name) => dye(ask.palette, name));
    look.heart = heartIn(look.way, look.kind, look.ways, much * heart, gas);
  }
}
/** A dress to make its next one in: the one to spare, if it has as many places. */
const spareOf = (look: Look): Dress => (look.spare?.n === look.side ? look.spare : newDress(look.side));
/** The maps, the dress and the heart brought up to this picture. */
function readied(look: Look, camera: Camera, clock: number, unit: number, state: StarState, portrait: Portrait, ask: HearthAsk): void {
  misted(look, ask.mist ?? null, ask.still || look.last === 0);
  if (look.mist !== null) standing(look, ask.form, portrait, unit);
  if (look.turn !== null && (ask.still || look.last === 0 || (look.turn.gone += 1) >= TURNS)) look.turn = null;
  const left = leftNow(look, ask);
  const { gas, young, dust, glow } = left;
  const age = fiftieth(ask.age);
  const way = ask.way ?? 'natural';
  if (look.way !== way) {
    look.way = way;
    look.spare ??= look.next?.dress ?? null;
    look.next = look.tints = look.suns = null;
    // (Gas on its way in is simply there: the picture goes over to another light just then.)
    if (look.was !== null) look.map = look.lit;
    look.was = look.comes = null;
    look.from = Number.NaN;
  }
  // (`gas` counts for the light at the great hole, in the ways that show it.)
  const formed = formStep(look, ask);
  look.formed = formed;
  const wants = `${way === 'natural' ? (glow === undefined ? `${age}` : `${age}|${glow}`) : `${age}|${way}|${gas}`}${formName(formed)}`;
  if (look.kind === 'giant') inked(look, wants, age, gas, 1, ask, glow);
  if (look.kind === 'giant') return;
  if (look.kind === 'spiral' && look.gas === null) hearthAhead(look.kind, look.seed, ask.form?.rag ?? 0);
  // (The gas's maps, with the suns' light in them; as they came they are not needed any more.)
  if (look.gas !== null && look.lit === null) look.gas = look.lit = withSuns(look.gas, unit, state.systems);
  // (GALAXIES THAT LIVE: once the small run's maps are on it, and it is near enough to grown to wear them, the whole run's come over them as those came.)
  if (look.side !== SIDE && !look.whole && look.lit !== null && look.map === look.lit && (ask.form?.rag ?? 0) < GROWN_FROM && !gasAsked(look.seed) && ![0, 1, 2].some((k) => youngAsked(look.seed, k, true) || youngAsked(look.seed, k, false))) {
    look.whole = true;
    askGas(look.seed, (map) => void Object.assign(look, { gas: map, lit: null }), 'whole');
  }
  const coarse = (kind: Kind): Float32Array => (look.side === SIDE ? coarseMap(kind, look.seed) : finer(coarseMap(kind, look.seed)));
  look.map ??= look.lit ?? withSuns(look.kind === 'dwarf' ? dwarfMap(look.seed, portrait.radius, portrait.grains) : coarse(look.kind), unit, state.systems);
  if (way !== 'natural' && look.olds?.of !== look.map) {
    const much = heartOf(look.map);
    look.olds = { of: look.map, much, middle: middleOf(look.kind === 'dwarf' ? 0 : much) };
  }
  inked(look, wants, age, gas, look.olds?.much ?? 1, ask, glow, heartBy(look, formed));
  // (Ready before anybody looked, or while they looked away, the gas is simply there; motion off, only so.)
  if (look.lit !== null && look.map !== look.lit && (look.last === 0 || (ask.still && look.comes !== null))) {
    look.map = look.lit;
    look.was = look.comes = null;
    look.from = Number.NaN;
  }
  // (In steps, the same whichever way one came: so rolled out and in again every dot is what it was.)
  const step = Math.round(-Math.log(Math.max(FLATTEST, Math.abs(camera.y) / Math.max(1e-6, Math.hypot(camera.x, camera.y, camera.z)))) / Math.log(SLANT_STEP));
  const fit = (map: Float32Array): Fit => ({ name: `${step}|${age}|${gas}|${young}${glow === undefined ? '' : `|${dust}|${glow}`}|${map === look.lit}${formName(formed)}|${way}`, formed, map, slant: SLANT_STEP ** step, inks: look.inks as Inks, left, in: way === 'natural' ? null : { way, inks: look.ways as WayInks, middle: look.olds?.middle ?? null } });
  const wears = look.worn.endsWith(`|${way}`);
  // The gas arrives: its own dress is made, then each place goes over to it. (The slant stands meanwhile, two seconds at most.)
  if (look.lit !== null && look.map !== look.lit && !ask.still && look.dress !== null && wears) {
    look.comes ??= { dress: newDress(look.side), of: fit(look.lit), rows: 0 };
    if (Number.isNaN(look.from)) {
      if (!sewn(look.comes, rowsOf(look.side))) return;
      sown(look, look.comes.dress, look.comes.of, age, portrait, unit, ask.palette);
      look.next = null;
      look.was = look.dress;
      look.dress = spareOf(look);
      if (look.dots !== null && look.sown.get(look.was) !== undefined && look.sown.get(look.dress) === undefined) look.sown.set(look.dress, newSown(look.dots.n));
      look.spare = null;
      look.from = clock;
    }
    const since = clock - look.from;
    if (since >= 0 && since < ARRIVES.all) {
      arriving(look.was as Dress, look.comes.dress, since, look.dress);
      const [a, b, mid] = [look.was as Dress, look.comes.dress, look.dress].map((d) => look.sown.get(d));
      if (a !== undefined && b !== undefined && mid !== undefined) sownBetween(a, b, since / ARRIVES.all, mid);
      return;
    }
    look.map = look.lit;
    [look.spare, look.dress, look.worn] = [look.was, look.comes.dress, look.comes.of.name];
    look.was = look.comes = null;
    if (look.side === SIDE) look.tints = null;
    look.from = Number.NaN;
  }
  const now = fit(look.map);
  if (look.dress === null || ask.still || (look.last === 0 && !wears)) {
    if (look.dress !== null && look.worn === now.name) return;
    // (All of it in one picture: with half as many places a side where there are more, and the whole one comes next. Motion off, it is all there is.)
    const job = { dress: ask.still ? (look.dress?.n === look.side ? look.dress : newDress(look.side)) : look.dress ?? newDress(SIDE), of: now, rows: 0 };
    sewn(job, job.dress.n);
    sown(look, job.dress, now, age, portrait, unit, ask.palette);
    look.dress = job.dress;
    look.worn = job.dress.n === look.side ? now.name : `first|${way}`;
    look.next = null;
    return;
  }
  // Another slant, or older: the next dress is made over some pictures, and worn when it is whole.
  if (look.next === null) {
    if (look.worn === now.name) return;
    look.next = { dress: spareOf(look), of: now, rows: 0 };
    look.spare = null;
  }
  if (!sewn(look.next, rowsOf(look.side))) {
    hearthSeen.waits = !wears;
    return;
  }
  sown(look, look.next.dress, look.next.of, age, portrait, unit, ask.palette);
  const from = wears ? look.sown.get(look.dress) : undefined;
  look.turn = from === undefined ? null : { from, gone: 1 };
  [look.spare, look.dress, look.worn, look.next] = [look.dress, look.next.dress, look.next.of.name, null];
}

/** A sun's ink by its heat, from the coolest. */
const HEATS = ['light-red', 'tangerine', 'vellum', 'white', 'light-blue'] as const;
/** The brightest of its grains that show from far outside, spread as they lie: the single suns on top. */
function pointsOf(grains: PortraitGrains & { readonly far?: Uint8Array }, unit: number): Point[] {
  const { far, light, heat } = grains;
  const by: number[] = [];
  for (let n = 0; n < grains.n; n += 1) if (far === undefined || far[n] > 0) by.push(n);
  // (Their own order among equals is a seeded shuffle.)
  const first: number[] = [];
  for (let l = 255; l >= 0 && first.length < POINTS; l -= 1) for (const n of by) if (light[n] === l && first.length < POINTS) first.push(n);
  return first.map((n) => {
    const luck = ((Math.imul(n + 5, 0x9e3779b1) >>> 16) & 255) / 255;
    return { x: grains.x[n] / unit, y: grains.y[n] / unit, z: grains.z[n] / unit, heat: heat[n] / 255, much: 0.32 + 0.6 * luck ** 3 };
  });
}
/** A place of the dress (its four bytes), or nothing outside it. */
const placeOf = (d: Dress, x: number, z: number): number => {
  const [u, v] = [Math.round((x / BOX + 0.5) * d.n - 0.5), Math.round((z / BOX + 0.5) * d.n - 0.5)];
  return u < 0 || v < 0 || u >= d.n || v >= d.n ? 0xff000000 : d.cells[v * d.n + u];
};
/** How bright a place of the dress is. */
function lightAt(d: Dress | null, x: number, z: number): number {
  const c = d === null ? 0 : placeOf(d, x, z);
  return Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255);
}
function drawPoints(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, look: Look, by: number, ground: number, palette: Palette): void {
  const [ox, oy, oz] = [camera.x / unit, camera.y / unit, camera.z / unit];
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  // (From very far they would cover it: as many as its size on the screen has room for.)
  const wide = focal / Math.max(1e-6, Math.hypot(ox, oy, oz));
  const points = look.points as Point[];
  const dwarf = look.kind === 'dwarf';
  // (GASES' filters let little of a sun by; in HEAT the old ones are one light, and the single suns stand back in it.)
  const { way } = look;
  const other = way === 'gases' || way === 'heat' ? starInks(way, palette, new Uint32Array(HEATS.length)) : null;
  const scale = other === null ? HEATS.map((name) => dye(palette, name)) : [...other].reverse();
  const share = way === 'natural' ? 1 : 0.5;
  const many = Math.min(points.length, Math.round(wide * wide * 0.06));
  for (let n = 0; n < many; n += 1) {
    const p = points[n];
    const [x, y, z] = [p.x - ox, p.y - oy, p.z - oz];
    const depth = x * fx + y * fy + z * fz;
    if (depth < 0.01) continue;
    const X = Math.floor(w / 2 + ((x * rx + y * ry + z * rz) * focal) / depth);
    const Y = Math.floor(h / 2 - ((x * ux + y * uy + z * uz) * focal) / depth);
    if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    // (Behind the gas it is dimmed by it; before it, hardly.)
    const comes = look.dress === null ? 1 : Math.max(0, ((placeOf(look.dress, p.x, p.z) >>> 24) / 255 - 0.5) * 2);
    // (A dwarf thins out: so do its suns.)
    const lit = dwarf ? Math.min(1, lightAt(look.dress, p.x, p.z) / 40) : 1;
    const much = share * lit * by * p.much * (p.y * oy > 0 ? 0.5 + 0.5 * comes : comes);
    const i = Y * w + X;
    const under = pixels[i] === 0 ? ground : pixels[i];
    const hot = p.heat * (scale.length - 1);
    const c = Math.min(scale.length - 2, Math.floor(hot));
    const laid = mix(under, mix(scale[c], scale[c + 1], hot - c), much);
    // (The brighter of the two in each channel: a sun never darkens the light it stands before.)
    pixels[i] = pixel(Math.max(under & 255, laid & 255), Math.max((under >>> 8) & 255, (laid >>> 8) & 255), Math.max((under >>> 16) & 255, (laid >>> 16) & 255));
  }
}

/** Its single suns: as many as its glow leaves (DOTS AND GLOW), or the few of them HEARTH had. */
function drawSuns(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, look: Look, by: number, ground: number, palette: Palette, many = 0): void {
  const own = look.dress === null || look.mist === null || look.dots === null || !dotted(look.way) ? undefined : look.sown.get(look.dress);
  if (own === undefined) drawPoints(pixels, w, h, camera, unit, look, by, ground, palette);
  else {
    let now = own;
    if (look.turn !== null) sownBetween(look.turn.from, own, look.turn.gone / TURNS, (now = look.mid ??= newSown(own.ink.length)));
    drawDots(pixels, w, h, camera, unit, look.dots as Dots, now, (look.mist as Glow).glow, by, ground, many);
  }
}

/** The grains' inks while both are there: the disc's own where each stands (their colours hardly go by the slant: once for the maps it has). */
function tintsOf(look: Look, grains: PortraitGrains, unit: number): Uint32Array | null {
  const d = look.dress;
  if (d === null) return null;
  // (GALAXIES THAT LIVE: where they stand by now; and as they go on, and as its gas comes, their colours are taken anew, a few thousand a picture.)
  const own = look.swarm !== null && look.swarm.of === grains ? look.swarm.grains : grains;
  if (look.tints !== null && look.tints.length === grains.n) {
    if (look.side !== SIDE) {
      const to = Math.min(grains.n, look.tintAt + 3000);
      tinted(look, d, own, unit, look.tints, look.tintAt, to);
      look.tintAt = to >= grains.n ? 0 : to;
    }
    return look.tints;
  }
  return (look.tints = tinted(look, d, own, unit, new Uint32Array(grains.n), 0, grains.n));
}
/** Those of the grains `from` to `to`, into `out`. */
function tinted(look: Look, d: Dress, grains: PortraitGrains, unit: number, out: Uint32Array, from: number, to: number): Uint32Array {
  const middle = look.way === 'heat' ? look.ways?.suns : look.way === 'gases' ? look.ways?.grey : undefined;
  const heart = middle !== undefined ? pixel(255 * middle[0], 255 * middle[1], 255 * middle[2]) : look.inks === null ? 0 : pixel(255 * look.inks.amber[0], 255 * look.inks.amber[1], 255 * look.inks.amber[2]);
  for (let n = from; n < to; n += 1) {
    const c = placeOf(d, grains.x[n] / unit, grains.z[n] / unit);
    const [r, g, b] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
    const top = Math.max(r, g, b);
    const near = look.kind === 'spiral' ? Math.max(0, 1 - Math.hypot(grains.x[n], grains.z[n]) / (0.3 * unit)) : 0;
    const own = top < 6 ? pixel(120, 90, 150) : pixel((r * 255) / top, (g * 255) / top, (b * 255) / top);
    out[n] = near > 0 ? mix(own, heart, Math.min(1, near * 1.6)) : own;
  }
  return out;
}

/** A sheet to practise on, and a look at a disc from outside it; and for how many pictures. */
const PRACTICE = { w: 96, h: 54, times: 24, done: 0 };
/**
 * WHAT ITS FIRST PICTURE NEEDS, a piece a picture while one is still among its arms: the suns' light in its maps, its inks, its grains' colours; and once for the page the drawing itself, practised on a small sheet
 * nobody sees, for code is slow the first time it is gone through. (Without it that picture took 50 ms on the gaming PC: a hitch one saw, on the way out of every first galaxy.) Its own first dress is
 * still made in it, for the slant it has there: so whatever was ready, the same is drawn.
 */
function* readying(look: Look, state: StarState, portrait: Portrait, unit: number, ask: HearthAsk): Generator<void, void> {
  if (look.gas !== null && look.lit === null) {
    look.gas = look.lit = withSuns(look.gas, unit, state.systems);
    yield;
  }
  const map = look.lit ?? look.map;
  if (map === null) return;
  const age = fiftieth(ask.age);
  misted(look, ask.mist ?? null, true);
  const left = leftNow(look, ask);
  const formed = formStep(look, ask);
  look.formed = formed;
  inked(look, `${left.glow === undefined ? `${age}` : `${age}|${left.glow}`}${formName(formed)}`, age, ask.gas, 1, ask, left.glow, heartBy(look, formed));
  const inks = look.inks as Inks;
  yield;
  look.points ??= pointsOf(portrait.grains, unit);
  yield;
  if (look.mist !== null) {
    look.dots ??= dotsOf(portrait.grains, unit);
    yield;
  }
  // (Seen at ten degrees, as it will be: a grain's colour hardly goes by the slant.)
  const like = look.spare?.n === SIDE ? look.spare : newDress(SIDE);
  look.spare = null;
  for (let row = 0; row < SIDE; row += ROWS / 2) {
    dress(mapFor({ map, formed }, SIDE, row, row + ROWS / 2), SIDE, 5.76, inks, look.mist === null ? { gas: ask.gas, young: ask.young } : left, like, row, row + ROWS / 2);
    yield;
  }
  sown(look, like, { map, slant: 5.76, inks, left, in: null, formed }, age, portrait, unit, ask.palette);
  const { grains } = portrait;
  const tints = new Uint32Array(grains.n);
  for (let from = 0; from < grains.n; from += 3000) {
    tinted(look, like, grains, unit * sizeOf(formed), tints, from, Math.min(grains.n, from + 3000));
    yield;
  }
  look.tints = tints;
  const { w, h, times } = PRACTICE;
  const [sheet, bare] = [new Uint32Array(w * h), new Uint32Array(w * h)];
  const [down, level] = [Math.sin(0.35), Math.cos(0.35)];
  const from: Camera = { x: 0, y: 2 * down, z: -2 * level, yaw: 0, pitch: -0.35, focal: w * 0.7, fx: 0, fy: -down, fz: level, rx: 1, ry: 0, rz: 0, ux: 0, uy: level, uz: down };
  for (; PRACTICE.done < times; PRACTICE.done += 1) {
    const part = (PRACTICE.done + 1) / (times - 4);
    sheet.fill(0);
    drawDisc(sheet, w, h, from, 1, like, look.heart, Math.min(1, part), ask.ground);
    drawSuns(sheet, w, h, from, 1, { ...look, dress: like }, Math.min(1, part), ask.ground, ask.palette);
    putBack(sheet, bare, w, 1 - Math.min(1, part));
    yield;
  }
  look.spare = like;
}

/** The ways of seeing a galaxy whole that are practised, and a made-up galaxy for it: something of all there is in the maps at every place, so that every branch is gone through. */
export const PRACTISED: readonly Seeing[] = ['gases', 'heat', 'left', 'happening', 'goo', 'sealed', 'hot'];
let madeUp: { readonly map: Float32Array; readonly dress: Dress; readonly middle: Float32Array; readonly lumps: Lump[] } | null = null;
/**
 * ONE WAY OF SEEING, PRACTISED on a small sheet nobody sees, a piece at a time (`ways-ahead.ts` says why, and when). `round`: which time it is.
 */
export function* practiseWay(way: Seeing, palette: Palette, round: number): Generator<void, void> {
  if (madeUp === null) {
    yield* readyWays();
    const map = new Float32Array(SIDE * SIDE * MAPS);
    for (let i = 0; i < map.length; i += 1) map[i] = ((Math.imul(i + 1, 0x9e3779b1) >>> 20) / 4096) * 3;
    yield;
    madeUp = { map, dress: newDress(SIDE), middle: middleOf(1), lumps: lumpsOf(1) };
    yield;
  }
  const { map, dress: like, middle, lumps } = madeUp;
  const inks = wayInks((name) => dye(palette, name));
  const own = inksAt((name) => dye(palette, name), 0.3, false);
  yield;
  // (With as many numbers in `left` as the page hands over, or the browser would learn it anew.)
  const left: Left = GLOW.on ? { gas: 1, young: 1, dust: 0.5, glow: 0.5 } : { gas: 1, young: 1 };
  const job = { dress: like, of: { name: '', map, slant: 1.5, inks: own, left, in: { way, inks, middle } }, rows: 0 };
  for (let k = 0; k < 6; k += 1) {
    sewn(job, SIDE / 32);
    yield;
  }
  const heart = heartIn(way, round % 2 === 0 ? 'spiral' : 'giant', inks, 1, 1);
  yield;
  const { w, h } = PRACTICE;
  const sheet = new Uint32Array(w * h);
  const [down, level] = [Math.sin(0.35), Math.cos(0.35)];
  const from: Camera = { x: 0, y: 2 * down, z: -2 * level, yaw: 0, pitch: -0.35, focal: w * 0.7, fx: 0, fy: -down, fz: level, rx: 1, ry: 0, rz: 0, ux: 0, uy: level, uz: down };
  if (way === 'goo' || way === 'hot') {
    const round1 = roundIn(way, inks, 0);
    yield;
    for (let k = 0; k < 4; k += 1) drawRound(sheet, w, h, from, 1, round1, way === 'goo' ? lumps : []);
    yield;
  }
  drawDisc(sheet, w, h, from, 1, like, heart, 1, 0);
  if (way === 'sealed') drawSealed(sheet, w, h, from, 1, [{ x: 0, y: 0, z: 0, weight: 1, great: true }, { x: 0.3, y: 0, z: 0.2, weight: 0.3, great: false }], [{ x: 0.1, y: 0, z: 0.4, weight: 0, great: false }], inks, 0);
  yield;
}

export type Hearth = {
  /** How much of the galaxy is HEARTH's, 0 to 1; and how much of today's body is left beside it (a giant keeps its own: it is its glow and its grains). */
  readonly by: number; readonly body: number; /** How much brighter what is left of it shines (`lifted`); how many of the clouds' dots are left (`cloudsLeft`). */ readonly shines: number; readonly clouds: number;
  /** How much of it is drawn as one without the way into it (GALAXY ARMS): what the galaxy's real suns go by. */
  readonly plain?: number;
  /** What the body's grains wear meanwhile. */
  readonly tints: Uint32Array | null;
  /** What comes over the body's grains; and over the jets as well (a giant's glow: seen from above they stand right in its middle, and it was a pattern of rings). */
  draw(): void; last(): void;
};
const NONE: Hearth = { by: 0, body: 1, shines: 1, clouds: 1, tints: null, draw: () => undefined, last: () => undefined };
/** This picture's: asked before today's body is drawn, `draw` after it, `last` after its jets. */
export function hearthNow(state: StarState, portrait: Portrait, camera: Camera, pixels: Uint32Array, w: number, h: number, ask: HearthAsk): Hearth {
  const field = portrait.field as { readonly kind?: Kind; readonly seed: number } | undefined;
  if (!HEARTH.on || field?.kind === undefined) return NONE;
  const unit = unitOf(field.kind, portrait.radius);
  // (Never beside a sun one is at, however far out of the disc it stands.)
  const form = GALAXIES_LIVE.on ? ask.form : null;
  const kept = LOOKS.get(field.seed);
  // THE POSTS (`posts.ts`): the way down through a spiral's disc: it is seen whole all the way to where one arrives among its arms, by the flat disc from outside and, nearer, by the march (`deep`).
  const size = form?.size ?? 1;
  const way = hasWay(state) && (ask.way ?? 'natural') === 'natural' ? throughNow(state, camera, unit, size, ask, kept) : NO_WAY;
  // (As today's law has it, by what its life has made of its size and thickness.)
  const plain = over([0, 0.3], ask.wave) * (form === null || form === undefined ? outsideNow(field.kind, camera, unit) : outsideNow(field.kind, camera, unit, size, thickOf(field.kind === 'spiral', form)));
  const by = way.there <= 0 ? plain : plain + (way.whole - plain) * way.there;
  // (The sheet is leaned as today's law has it: by today's share, which goes as one nears, so that inside the disc nothing is leaned.)
  const seen = leaned(camera, thickOf(field.kind === 'spiral', form), plain);
  if (by <= 0) {
    if (kept !== undefined) Object.assign(kept, { last: 0, tells: 0 });
    // (GALAXIES THAT LIVE: a young one's gas is asked for from the first picture among its suns, or it is not there yet when one rolls out.)
    if (kept !== undefined && field.kind === 'spiral' && form !== null && form !== undefined && fortieth(form.rag) > 0) youngAhead(kept, fortieth(form.rag), ask.still);
    if (kept !== undefined && field.kind === 'spiral' && kept.gas === null && GALAXIES_LIVE.on) hearthAhead('spiral', field.seed, form?.rag ?? 0);
    else hearthAhead(field.kind, field.seed, form?.rag ?? 0);
    // (Motion off, there is no picture after this one to be ready for. And only NATURAL is made ready: another way of seeing has inks and a middle of its own, and would be left with these.)
    if (kept !== undefined && kept.kind !== 'giant' && !ask.still && (ask.way ?? 'natural') === 'natural' && kept.way === 'natural') {
      const needs = kept.lit ?? kept.gas ?? kept.map;
      if (kept.readying === null && needs !== null && kept.readyFor !== needs) kept.readying = readying(kept, state, portrait, unit, ask);
      if (kept.readying?.next().done === true) Object.assign(kept, { readying: null, readyFor: kept.lit ?? kept.map });
    }
    return NONE;
  }
  const look = lookOf(field.kind, field.seed);
  readied(look, seen, state.clock, unit, state, portrait, ask);
  look.last = by;
  hearthSeen.by = by;
  if (look.kind === 'giant') return { by, body: 1, shines: 1, clouds: cloudsLeft(by), tints: null, draw: () => undefined, last: () => drawDisc(pixels, w, h, camera, unit, null, look.heart, by, ask.ground) };
  const off = Math.log(Math.max(1e-6, way.away ?? 9)), nearer = ([from, to]: readonly [number, number]): number => evenly([Math.log(from), Math.log(to)], off);
  look.tells = way.away === undefined ? 0 : way.there * nearer(STAYS.tells) * (1 + STAYS.more * nearer(STAYS.moreAt));
  // (They go by a share of each dot's own light, taken after that is at its most: off `tells`, which is up to four times what a dot can show, they stood at full and then were gone in one roll.)
  look.keeps = way.away === undefined ? 1 : 1 - nearer(STAYS.lets);
  if (look.keeps <= 0) look.tells = 0;
  if (ARMS.on && look.kind === 'spiral' && way.away !== undefined) bandNow.stays = Math.max(0, look.keeps) * way.there;
  look.grown = way.away === undefined ? 0 : nearer(STAYS.grown);
  look.points ??= pointsOf(portrait.grains, unit);
  const dwarf = look.kind === 'dwarf';
  const own = unit * sizeOf(formStep(look, ask, false));
  // (GALAXY ARMS: on the way down as much as there is, evenly.)
  const share = ARMS.on && way.there >= 1 ? by : dwarf ? discShare(by, CLOUDS_GONE, 0.22) : discShare(by, DISC_FROM, 0.17);
  return {
    by,
    plain,
    body: bodyLeft(by),
    clouds: cloudsLeft(by),
    shines: dwarf ? 1 : lifted(by),
    tints: by < 1 ? tintsOf(look, portrait.grains, own) : null,
    last: () => undefined,
    draw() {
      const deep = way.there * (ARMS.on && way.away !== undefined ? Math.min(way.deep, evenly([Math.log(GIVES.from), Math.log(GIVES.to)], Math.log(Math.max(1e-6, way.away)))) : way.deep);
      const real = SUNS_REAL.on && way.there > 0 ? crowdShare(state, camera, plain) : 0;
      // GALAXY ARMS, LEVEL FROM OUTSIDE: before the disc begins to give way one can already look along it, where a flat sheet is dim and the march is not: there each dot is the brighter of the two.
      const fill = ARMS.on && way.there > 0 && share > 0 ? way.there * way.deep * Math.max(0, 1 - deep / way.there / FILLS) : 0;
      const bare = fill > 0 ? bareOf(pixels, w * h) : null;
      if (deep < 1) {
        // (With the way there, all but a hair of it: that is the kernel's to draw, in half the time.)
        drawDisc(pixels, w, h, seen, own, look.dress, look.heart, way.there > 0 ? Math.min(share, 0.9995) : share, ask.ground);
        // (In the disc's own frame, as small as it is by now: at their full places they hung outside it.)
        const rag = form?.rag ?? 0;
        if (share > 0) drawSuns(pixels, w, h, seen, own, look, share * (1 - deep), ask.ground, ask.palette, GALAXIES_LIVE.on && look.kind === 'spiral' ? SUNS.grown + (SUNS.young - SUNS.grown) * rag : 0);
      }
      if (bare !== null) {
        hazeNow(bare, w, h, seen, own, look.inks as Inks, look.heart, share * fill, ask.ground, way.deep, `${look.seed}|${look.inked}`, share * fill);
        brighter(pixels, bare, w * h, ask.ground);
      }
      if (ARMS.on && deep <= 0 && share > 0 && way.there > 0) drawArms(pixels, w, h, seen, own, look, share * way.there, 0, ask, real);
      if (deep <= 0 || share <= 0) return;
      hazeNow(pixels, w, h, seen, own, look.inks as Inks, look.heart, share * deep, ask.ground, way.deep, `${look.seed}|${look.inked}`, share * deep, ARMS.on ? armsBefore(w, h, seen, own, look, share * way.there, ask) : null);
      if (ARMS.on && drawArms(pixels, w, h, seen, own, look, share * way.there, share * deep, ask, real)) return;
      drawGrainsIn(pixels, w, h, seen, unit, portrait.grains, grainScale(ask.palette), share * deep, 1 - (look.mist?.glow ?? 1));
    },
  };
}

/**
 * THE GLOW AND THE BAND ARE ONE LIGHT (`light-stays.ts`; with GALAXY ARMS alone): come down among a galaxy's suns, the even glow of its disc is less and less a glow and more and more single suns, each in its place; close to the one gone to
 * they are the near ways' band. Between the glow and the band these tell it, `share` of it (`amongShare`): over the arms, under the galaxy's jets.
 */
export function drawAmong(portrait: Portrait, camera: Camera, pixels: Uint32Array, w: number, h: number, ask: HearthAsk, share: number): void {
  const field = portrait.field as { readonly kind?: Kind; readonly seed: number } | undefined;
  if (share <= 0 || field?.kind === undefined) return;
  const look = lookOf(field.kind, field.seed);
  if (look.stays === null) return;
  const unit = unitOf(field.kind, portrait.radius) * sizeOf(look.formed);
  dustRound(look.stays.map, look.mist?.dust ?? ask.gas, camera.x / unit, camera.z / unit);
  look.suns ??= sunInks(ask.palette);
  const { grown } = look;
  drawStays(pixels, w, h, camera, unit, look.stays.crowds, grown > 0 ? grownInks(ask.palette, look.suns, grown) : look.suns, 64 * (1 - 0.5 * Math.min(1, ask.age)), 0.25 + 0.65 * grown, share, ask.ground, grown, look.keeps);
}
/** From near, a galaxy's suns by their own heat, amber to white to blue, come in by `by` over the place's colours in `from` (an old galaxy has no suns hot enough for the blue: `cools`). Its disc's own ink, brought up to full, was pink. */
const GROWN = ['tangerine', 'daffodil', 'vellum', 'white', 'light-blue'] as const;
/** (The yellow of that row, alone, is a lemon: halfway to the orange it is a sun's amber.) */
const grownDye = (palette: Palette, c: number): number => (GROWN[c] === 'daffodil' ? mix(dye(palette, 'tangerine'), dye(palette, 'daffodil'), 0.5) : dye(palette, GROWN[c]));
const grownSheet = { inks: new Uint32Array(0) };
function grownInks(palette: Palette, from: Uint32Array, by: number): Uint32Array {
  if (grownSheet.inks.length !== from.length) grownSheet.inks = new Uint32Array(from.length);
  for (let i = 0; i < from.length; i += 1) {
    const at = (i / (from.length - 1)) * (GROWN.length - 1);
    const c = Math.min(GROWN.length - 2, Math.floor(at));
    grownSheet.inks[i] = mix(from[i], mix(grownDye(palette, c), grownDye(palette, c + 1), at - c), by);
  }
  return grownSheet.inks;
}
/** How much of it is told so in this picture: by how far off what is followed is. A step of what it needs is made: asked once a picture. */
export function amongShare(portrait: Portrait, ask: HearthAsk): number {
  const field = portrait.field as { readonly kind?: Kind; readonly seed: number } | undefined;
  if (!ARMS.on || !HEARTH.on || field?.kind !== 'spiral' || (ask.way ?? 'natural') !== 'natural') return 0;
  const look = LOOKS.get(field.seed);
  if (look === undefined || look.tells <= 0 || !stayed(look, ask)) return 0;
  return look.tells * (1 - STAYS.young * Math.min(1, ask.young));
}
/** Sees to its light by place: whether there is one. (Of all its suns, those that are single dots from outside too: so the glow of `Left` is whole.) */
function stayed(look: Look, ask: HearthAsk): boolean {
  // (GALAXIES THAT LIVE: by the maps of the shape it has now; while those are made, what stood stands.)
  const map = wayMapOf(look, look.last > 0);
  if (map === null) return look.stays !== null;
  misted(look, ask.mist ?? null, look.mist === null);
  const age = fiftieth(ask.age);
  const { gas, young, dust } = leftNow(look, ask);
  const name = `${age}|${gas}|${young}|${dust}`;
  if (look.stays?.of === name && look.stays.map === map) return true;
  if (look.staying === null || look.staying.of.name !== name || look.staying.of.map !== map) {
    const inks = inksAt((n) => dye(ask.palette, n), age, look.kind === 'dwarf');
    look.staying = { dress: look.staying?.dress ?? newDress(SIDE), crowds: look.staying?.crowds ?? newCrowds(), heart: look.kind === 'spiral' ? heartTable(inks) : null, of: { name, map, slant: 1, inks, left: dust === undefined ? { gas, young } : { gas, young, dust, glow: 1 }, in: null }, rows: 0 };
  }
  const job = look.staying;
  const to = look.stays === null || ask.still ? SIDE : Math.min(SIDE, job.rows + ROWS / 2);
  dress(map, SIDE, 1, job.of.inks, job.of.left, job.dress, job.rows, to);
  crowdsOf(map, young, job.dress, job.heart, job.crowds, job.rows, to);
  job.rows = to;
  if (to < SIDE) return true;
  look.stays = { crowds: job.crowds, of: name, map };
  look.staying = null;
  return true;
}
/** ...and that has gone by when so much of the disc's place is the march's. */
const FILLS = 0.3;
let bareSheet = new Uint32Array(0);
/** The picture as it stands before the disc is drawn, kept. */
function bareOf(pixels: Uint32Array, cells: number): Uint32Array {
  if (bareSheet.length !== cells) bareSheet = new Uint32Array(cells);
  bareSheet.set(pixels.length === cells ? pixels : pixels.subarray(0, cells));
  return bareSheet;
}
/** Each dot the brighter of the two, channel by channel (0: nothing there, the page's ground). */
function brighter(pixels: Uint32Array, other: Uint32Array, cells: number, ground: number): void {
  for (let i = 0; i < cells; i += 1) {
    const b = other[i];
    if (b === 0 || b === pixels[i]) continue;
    const a = pixels[i] === 0 ? ground : pixels[i];
    pixels[i] = pixel(Math.max(a & 255, b & 255), Math.max((a >>> 8) & 255, (b >>> 8) & 255), Math.max((a >>> 16) & 255, (b >>> 16) & 255));
  }
}
/** GALAXY ARMS: what of the picture their clouds hide, asked before the march is laid under them. */
function armsBefore(w: number, h: number, camera: Camera, unit: number, look: Look, clouds: number, ask: HearthAsk): { readonly through: Float32Array; readonly hides: number } | null {
  const [map, folds] = [wayMapOf(look, true), foldsMade()];
  if (map === null || folds === null) return null;
  const through = cloudsBefore(w, h, camera, unit, cloudsOf(look.seed & 0xffff, map, fiftieth(ask.gas), fiftieth(ask.young)), folds, clouds * cloudsNow(camera, unit));
  return through === null ? null : { through, hides: HIDES };
}
/** GALAXY ARMS (`arms.ts`): the clouds of its arms before the march, and what they hide left for the suns. Whether the suns are drawn too (`SUNS`: else the galaxy's own grains are). */
function drawArms(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, look: Look, clouds: number, share: number, ask: HearthAsk, real = 0): boolean {
  const [map, folds] = [wayMapOf(look, true), foldsMade()];
  if (map === null || folds === null) return false;
  // (The gas it has left, not how much of that shows as cold.)
  const [gas, young] = [fiftieth(ask.gas), fiftieth(ask.young)];
  const ink = (name: Parameters<typeof dye>[1]): [number, number, number] => {
    const c = dye(ask.palette, name);
    return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  };
  drawClouds(pixels, w, h, camera, unit, cloudsOf(look.seed & 0xffff, map, gas, young), folds, { rose: ROSE, blue: ink('light-blue') }, clouds * cloudsNow(camera, unit), ask.ground);
  if (share <= 0) return false;
  if (ARM_SUNS.in === null) return false;
  // (EVERY SPECK A SUN: whether these give way to the galaxy's real ones, `GIVES_WAY`.)
  const own = GIVES_WAY.armSuns ? 1 - real : 1;
  if (own > 0) ARM_SUNS.in(pixels, w, h, camera, unit, sunsLook(look, map, ask), share * own);
  return true;
}
// (The two lanes joined: who draws the suns, and who makes them ahead.)
Object.assign(ARM_SUNS, { in: sunsIn, ready: sunsReady });
/** What the suns are told of a galaxy. */
const sunsLook = (look: Look, map: Float32Array, ask: HearthAsk): ArmsLook => ({ seed: look.seed, map, gas: fiftieth(ask.gas), young: fiftieth(ask.young), ground: ask.ground, dye: (name) => dye(ask.palette, name as Parameters<typeof dye>[1]) });
/** A birth's rose, as HEARTH has it over the arms. */
const ROSE: [number, number, number] = [255, 92, 150];
/** What the checks ask: a galaxy's maps as they are drawn now. */
export const armsLook = (seed: number): { readonly seed: number; readonly map: Float32Array | null } | null => {
  const look = LOOKS.get(seed);
  return look === undefined ? null : { seed: look.seed, map: wayMapOf(look, true) };
};

/**
 * GALAXY ARMS: the maps the march, the clouds and the suns go by: the galaxy's own, or as its life has made them by now (GALAXIES THAT LIVE), so that what is flown into is what was seen whole. A new sheet for each
 * new shape, made some rows a picture; while one is looked into (`hold`) the last whole one stands, or the clouds and the suns would be dealt anew in the middle of the way. It stands too while the next is made: a young
 * galaxy changes its shape faster than all of that is made, and with nothing meanwhile the way was turned down roll after roll and came all at once, with two thirds of the light gone.
 */
function wayMapOf(look: Look, hold: boolean): Float32Array | null {
  const map = look.lit ?? look.map;
  const { formed } = look;
  if (map === null) return null;
  const side = sideOf(map);
  if (formed === null && side === SIDE) return map;
  const { wayMap: has } = look;
  // (Its size is no part of the sheet, which is always made whole: so by a size alone it is not made again.)
  const name = formed === null ? '' : formName({ ...formed, form: { ...formed.form, size: 1 } });
  if (has !== null && has.of === map && (has.name === name || hold)) return has.map;
  let it = look.wayMaking;
  if (it === null || it.of !== map || it.name !== name) it = look.wayMaking = { of: map, name, formed, map: new Float32Array(SIDE * SIDE * MAPS), row: 0 };
  const to = Math.min(SIDE, it.row + ROWS / 2);
  // (Whole, as your dress has it: it is drawn as small as it is, `own`.)
  if (it.formed === null) formRows(map, side, 0, WHOLE, it.map, it.row, to, null, side / SIDE);
  else formRows(map, side, it.formed.seed, { ...it.formed.form, size: 1 }, it.map, it.row, to, it.formed.ran, side / SIDE, it.formed.heart.clear);
  it.row = to;
  if (to < SIDE) return has?.map ?? null;
  look.wayMap = it;
  look.wayMaking = null;
  return it.map;
}

/** How much of the way there is (`there`: it takes half a second to come where its maps were not ready in time), how much of the galaxy is drawn whole and how much of that is the march's. */
type Through = { there: number; whole: number; deep: number; /** How far off what is followed is, in radii (none: undefined). */ away?: number };
const NO_WAY: Through = { there: 0, whole: 0, deep: 0 };
/** When a galaxy's maps were first ready for it, by the sky's clock. */
const SINCE = new Map<number, number>();
const THERE = 0.5;
function throughNow(state: StarState, camera: Camera, unit: number, size: number, ask: HearthAsk, look: Look | undefined): Through {
  const { visit } = state;
  if (look === undefined || (look.lit ?? look.map) === null) return NO_WAY;
  const to = visit === null || visit.arrive < 1 ? undefined : visit.heart ?? visit.spot ?? state.systems[visit.system];
  const away = visit !== null && visit.planet >= 0 ? 0 : to === undefined ? undefined : Math.hypot(to.x - camera.x, to.y - camera.y, to.z - camera.z) / unit;
  const [whole, deep] = [wholeNow(away, ask.wave, Math.hypot(camera.x, camera.y, camera.z) / unit), deepNow(camera, unit * size)];
  // (Till the march, the clouds and the suns have all taken the first sheet, no other is made: each would begin anew with it, and none would ever be done.)
  const map = wayMapOf(look, (whole > 0 && deep > 0 && look.last > 0) || !SINCE.has(look.seed));
  if (map === null) return NO_WAY;
  if (!hazeReady(look.seed, map, leftNow(look, ask), whole > 0 && deep > 0 && look.last > 0)) return NO_WAY;
  if (ARMS.on && !cloudsReady(look.seed & 0xffff, map, foldsMade(), whole > 0 && deep > 0 && look.last > 0)) return NO_WAY;
  if (ARMS.on && !(whole > 0 && deep > 0 && look.last > 0) && ARM_SUNS.ready?.(sunsLook(look, map, ask)) === false) return NO_WAY;
  let since = SINCE.get(look.seed);
  if (since === undefined || since > state.clock) SINCE.set(look.seed, (since = look.last > 0 && deep > 0 ? state.clock : state.clock - THERE));
  if (SINCE.size > KEPT) SINCE.delete(SINCE.keys().next().value as number);
  return { there: ask.still ? 1 : Math.min(1, (state.clock - since) / THERE), whole, deep, away };
}
/** A grain's ink by its heat, 256 of them, for the palette last asked with. */
const scaled = { of: null as Palette | null, inks: new Uint32Array(256) };
function grainScale(palette: Palette): Uint32Array {
  if (scaled.of === palette) return scaled.inks;
  const inks = HEATS.map((name) => dye(palette, name));
  for (let n = 0; n < 256; n += 1) {
    const hot = (n / 256) * (inks.length - 1);
    scaled.inks[n] = mix(inks[Math.floor(hot)], inks[Math.floor(hot) + 1], hot % 1);
  }
  scaled.of = palette;
  return scaled.inks;
}

/** How much of the galaxy one of the five ways (the key I) draws, from here: as `hearthNow` has it. */
export const lensShare = (kind: Kind, camera: { readonly x: number; readonly y: number; readonly z: number }, radius: number, wave: number): number => over([0, 0.3], wave) * outsideNow(kind, camera, unitOf(kind, radius));

const rounds: Partial<Record<string, { readonly of: string; readonly round: Round }>> = {};
function roundOf(way: 'goo' | 'hot', inks: WayInks, ground: number, much: number): Round {
  const of = `${ground} ${much} ${inks.thin.join()} ${inks.dark[0]}`;
  const kept = rounds[way];
  if (kept?.of === of) return kept.round;
  const round = roundIn(way, inks, ground, much);
  rounds[way] = { of, round };
  return round;
}
/**
 * The galaxy in one of the five ways, whole, on an empty picture (0 where nothing is). `holes`, `shut`: what WHAT IS SEALED marks, in the galaxy's own units. (`by`: how much of it
 * the picture will have: the mixing is `hearth-lens.ts`'s.)
 */
export function drawLens(state: StarState, portrait: Portrait, camera: Camera, pixels: Uint32Array, w: number, h: number, ask: HearthAsk & { readonly way: Lens }, by: number, holes: readonly Sealed[], shut: readonly Sealed[]): void {
  const field = portrait.field as { readonly kind?: Kind; readonly seed: number } | undefined;
  if (field?.kind === undefined) return;
  const unit = unitOf(field.kind, portrait.radius);
  const look = lookOf(field.kind, field.seed);
  readied(look, camera, state.clock, unit, state, portrait, ask);
  look.last = by;
  hearthSeen.by = by;
  const inks = look.ways as WayInks;
  pixels.fill(0);
  // (What is round and wide goes by the galaxy's radius: a dwarf's is a dwarf's.)
  if (ask.way === 'goo') drawRound(pixels, w, h, camera, unit, roundOf('goo', inks, ask.ground, 1), (look.lumps ??= lumpsOf(field.seed)));
  // (A round one holds the most of the thin hot gas, a dwarf hardly any.)
  if (ask.way === 'hot') drawRound(pixels, w, h, camera, unit, roundOf('hot', inks, ask.ground, field.kind === 'giant' ? 1.8 : field.kind === 'dwarf' ? 0.35 : 1), []);
  if (look.kind === 'giant') {
    if (look.heart !== null) drawDisc(pixels, w, h, camera, unit, null, look.heart, 1, ask.ground);
  } else {
    drawDisc(pixels, w, h, camera, unit * sizeOf(formStep(look, ask, false)), look.dress, look.heart, 1, ask.ground);
    // (DOTS AND GLOW: what is left of a galaxy is in its suns, so they are dots here too.)
    if (ask.way === 'left' && look.mist !== null) drawSuns(pixels, w, h, camera, unit, look, 1, ask.ground, ask.palette);
  }
  if (ask.way === 'sealed') drawSealed(pixels, w, h, camera, unit, holes, shut, inks, ask.ground);
}
/** Whether a way has nothing to show of a galaxy (the words say so). */
export function nothingIn(way: Way, kind: Kind, gas: number, young: number, holes: number): boolean {
  if (way === 'happening' || way === 'gases') return kind === 'giant' || gas * young < 0.03;
  return way === 'sealed' && holes === 0;
}
