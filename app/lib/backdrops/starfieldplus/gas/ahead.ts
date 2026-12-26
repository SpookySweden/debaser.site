/**
 * INTO A GAS WORLD, what is made ready out of sight, one piece a picture: on the way there its drawing is practised on a small world of no name, for the first pictures of anything are slow till the browser
 * has learned the code; and as a world's own air has come, its helper threads are told it and its kernel is laid out before it is shown. `live.ts` says when; till a world is ready the ball stays as it was.
 */
import { bandedDisc } from '../closeup';
import { GAS_DECK, cloudTops } from '../giants';
import { drawGas, drawGasRing, roomAhead, viewed } from './draw';
import { practiceSkin, practised } from './helper';
import type { GasLook } from './looks';
import { LEAN, leaveRings, noRings, ringShown, tellRings } from './rings';
import { leaveRows } from './rows';
import type { Skin } from './skin';
import { SPARE, leaveRoom } from './tops';
import { GROWN } from './grow';
import { GAS_WAY } from './way';

/**
 * A buffer goes to a helper thread and back with every ring and every asking for rows. The first one ever given away that more than one array looks into makes Chromium throw away ALL the quick code it has made
 * over arrays (it was made believing no buffer is ever taken from under several of them), some two hundred functions of the whole page's, and make it again: one picture of 90 to 150 ms, wherever one was. It
 * happens once in a page's life; so it is brought about as the page opens, when there is nothing to throw away yet. (Its name there: the ArrayBufferDetaching protector. `Temp/gas-air/given.cjs`.)
 */
let given = false;
export function giveOnce(): void {
  if (given) return;
  given = true;
  if (typeof structuredClone !== 'function') return;
  const room = new ArrayBuffer(64), one = new Uint8Array(room), two = new Uint32Array(room, 32, 4);
  one[0] = two.length;
  structuredClone(room, { transfer: [room] });
}
if (GAS_WAY.on) giveOnce();

/** The heights it is practised at (radii over the tops): the near clouds first, for they are the dearest to meet unpractised; then the whole ball, and the deep. So many pictures at each, on a sheet so wide and high. */
const HEIGHTS = [0.018, 0.012, 0.004, 0.013, 2, 0.4, 0.05, 0.0025, 0.0008, -0.0015, -0.004], /** How fast one goes in at each (its share a picture; at the fourth quickly OUT: a ring is bent the other way then, and at the first roll back that was met unpractised). */ PACE = [0.02, 0.02, 0.04, -0.045, 0.012, 0.012, 0.02, 0.02, 0.02, 0.02, 0.02], /** And which way one looks at each. */ TURNS = [0, 3.04, 3.04, 3.04, 0, 0, 1.9, 4.4, 0.1, 2.5, 5.2], NEAREST = 4, EACH = 15, WIDE = 150, HIGH = 81;
/** (`left`: pictures still to come; for the checks as well.) */
export const PRACTICE = { left: HEIGHTS.length * EACH, sheet: new Uint32Array(0) };
/** The first pictures at each height are small: what the browser meets for the first time it does ten times as slowly. */
const GROWS = 8;
/** And from this one on at each height it hangs still. */
const HOLDS = 7;
let laid = false;
/** How it lies, a little aslant (as the page has it, in a list of its own kind). */
const FRAME = Float64Array.from([0.998, 0.04, 0.05, 0.05, -0.98, -0.19, 0.04, 0.19, -0.98]);
/** The same, turned so far about one's line of sight: so that one looks north, over the place where the ring's columns meet themselves, and every other way. */
function turned(by: number): Float64Array {
  const out = new Float64Array(9), sin = Math.sin(by), cos = Math.cos(by);
  for (let n = 0; n < 9; n += 3) { out[n] = FRAME[n] * cos - FRAME[n + 1] * sin; out[n + 1] = FRAME[n] * sin + FRAME[n + 1] * cos; out[n + 2] = FRAME[n + 2]; }
  return out;
}
/** In how many of its pictures the striped ball is practised, before all else; and from which on its cloud tops. */
const STRIPES = 78, TOPS_FROM = 50;
let stripes = 0;
/** How many pictures were waited in for a ring, and how many are at most. */
let waited = 0;
const WAITS = 90;
/** One picture of it; false: there is none to do now. (`ball`: the striped one too; whose air is here already never sees it large.) */
export function practise(look: GasLook, clock: number, w: number, h: number, ball = true): boolean {
  const skin = PRACTICE.left > 0 ? practiceSkin() : null;
  if (skin === null) return false;
  // The striped ball as it always was, which stands till the air comes, first: it asks for no helper, so it can be done while the air grows. (From 200 cells across its radius up it is drawn a run at a time, seen as a cap, and the first picture of that took 70 ms.)
  if (PRACTICE.sheet.length === 0) PRACTICE.sheet = new Uint32Array(WIDE * HIGH);
  if (ball && stripes < STRIPES) {
    const n = stripes, high = Math.round(HIGH * Math.min(1, (n % TOPS_FROM + 1) / GROWS)), sin = Math.sin(n * 0.21), cos = Math.cos(n * 0.21); stripes += 1;
    // (By light from every side, and its edge and its middle by turns: each asks for its own part of the drawing. Its cloud tops, close by, are met for the first time over a ball that fills the picture.)
    if (n < TOPS_FROM) bandedDisc(PRACTICE.sheet, WIDE, high, WIDE / 2 + 0.4, (n % 2 ? 190.3 : 70.3) + n * 0.7, 201.5 + n * 1.5, -0.8 * sin, -0.4, -0.85 * cos, 0xffa0b060, 0xff302418, 5, 0.21, 1.3 + n * 0.01, 2, 0xfff0f0e0, 0.021, (n % 4 < 2 ? 1 : 1.4) - n * 0.005, FRAME, undefined, null);
    else {
      const away = 1.05 * 0.9985 ** (n - TOPS_FROM), focal = Math.max(w, h) * 0.55, r = focal / Math.sqrt(away * away - 1); // (Its look in the very order `draw-bodies.ts` says it in: in another it is another kind of thing to the browser.)
      const low = { two: undefined, colour: 0xffa0b060, night: 0xff302418, white: 0xfff0f0e0, which: 2, bands: 5, lx: -0.8 * sin, ly: -0.4, lz: -0.85 * cos, frame: FRAME, away, focal, air: 0.021, day: 0.9, clock: 3.1 + n * 0.1, pattern: GAS_DECK };
      cloudTops(PRACTICE.sheet, WIDE, high, WIDE / 2 + 0.4, high / 3 + r, r, 1, low);
    }
    return true;
  }
  // (Its threads know it first, one told a picture: near clouds and windows' rows made here would be longer than any picture may be. No threads to be had: only from far, where there are none.)
  const alone = noRings();
  if (!alone && !tellRings(skin)) return true;
  // (With room for a grown world's map: it is that one's kernel later.)
  if (!laid) { laid = roomAhead(skin, w, h, GROWN.w * GROWN.h); return true; }
  const n = HEIGHTS.length * EACH - PRACTICE.left, at = Math.floor(n / EACH), base = HEIGHTS[at], of = n % EACH;
  if (alone && base < 0.03) { PRACTICE.left -= 1; if (PRACTICE.left <= 0) endPractice(); return true; }
  // (Among the near clouds a picture counts when there is a ring of them to draw: the threads take most of a second to wake, and it was gone through without a single one. Not for ever.)
  if (base > 0.03 || ringShown().of === skin || waited >= WAITS) PRACTICE.left -= 1; else { waited += 1; if (waited % 6 !== 1) return true; }
  const wide = Math.round(WIDE * Math.min(1, (of + 2) / GROWS)), high = Math.round(HIGH * Math.min(1, (of + 2) / GROWS));
  const near = base < 0.06, heightOf = (k: number): number => base * ((PACE[at] < 0 ? 0.8 : 1.17) - Math.min(k, HOLDS) * PACE[at]), height = heightOf(of);
  // (Near by through the page's own lens, a small window cut out of its picture: with a small one's the clouds went by a quarter as fast, and what a ring bent by many cells asks for was met for the first time among the first real ones.)
  const focal = near ? Math.max(w, h) * 0.55 : wide * 0.55, r = focal / Math.sqrt(Math.max(4e-5, (1 + height) ** 2 - 1));
  const sheet = PRACTICE.sheet.subarray(0, wide * high), ringed = of % 3 === 0;
  // (No round numbers: a field that was whole once is another kind of field when it isn't. By its own quick clock, so that lightning strikes. Every third with a ring.)
  const v = viewed({ cx: wide / 2 + 0.3, cy: (height > 1 ? high / 2 : near && of % 4 === 3 ? high * 0.96 + r : high / 3 + r) + 0.3, r, height, focal, lx: -0.5, ly: -0.4, lz: -0.75, frame: near ? turned(TURNS[at] + of * 0.013) : FRAME, sun: [0.99, 0.98, 0.97], black: 0xff000000, ground: 0xff0e0812, clock: 0.1 + n * 0.3, still: false, goes: heightOf(of + 6), now: Math.round(clock * 60), later: (steps) => heightOf(of + steps), comes: of < 5 ? 0.37 + of * 0.13 : 1, comesIn: of < 5 ? 0.0021 : 0, ring: ringed ? [1.45, 2.3] : undefined, ringOf: ringed ? 3 : undefined, sunWide: ringed ? 0.021 : undefined });
  // (And with a ring made in haste, half as fine, as at a sudden roll: nearly every dear picture among the first clouds had one.)
  LEAN.rough = near && of % 8 > 3;
  if (ringed && height > 0) drawGasRing(sheet, wide, high, v, look, 3, 1);
  drawGas(sheet, wide, high, v, look, skin, alone ? 6 : 80);
  if (ringed && height > 0.4) drawGasRing(sheet, wide, high, v, look, 3, 1, true);
  LEAN.rough = false;
  if (PRACTICE.left <= 0) endPractice();
  return true;
}
/** Whether the first near clouds are still to be practised: the one part that can't wait. */
export const nearestLeft = (): boolean => PRACTICE.left > (HEIGHTS.length - NEAREST) * EACH;
/** The threads it is practised with are woken and told its world early on the way, for that takes them most of a second: one at the start, the other when the ball is half done. False: nothing was done. */
let woken = false;
export function wakePractice(): boolean {
  const skin = PRACTICE.left > 0 ? practiceSkin() : null;
  if (skin === null || noRings() || (woken && stripes < STRIPES / 2)) return false;
  woken = true;
  return !tellRings(skin);
}
/** Whether that ball is still to be practised. */
export const ballLeft = (): boolean => PRACTICE.left > 0 && stripes < STRIPES;
/** All of it is let go. */
function endPractice(): void {
  const skin = practiceSkin();
  PRACTICE.left = 0; PRACTICE.sheet = new Uint32Array(0);
  if (skin !== null) { leaveRings(skin); leaveRows(skin); leaveRoom(skin, true); }
  practised();
}

/** Which worlds can be shown, and one that merely stands in the picture and waits for it. */
const readied = new WeakSet<Skin>();
let waits: Skin | null = null;
/** Whether a world can be shown; if not, it is made ready in the pictures to come. */
export function isReady(skin: Skin): boolean {
  if (readied.has(skin)) return true;
  waits = skin;
  return false;
}
/** Nobody is near a gas world: the room kept for the next goes too. */
export function dropSpare(): void { SPARE.room = null; }
/** One piece of making a world ready: a thread told, or some of its kernel laid out; false: there is nothing left to do. (`goes`: one goes there, so the threads are to know it.) */
export function makeReady(skin: Skin | null, goes: boolean, w: number, h: number): boolean {
  const one = skin ?? waits;
  if (one === null || readied.has(one)) { waits = null; return false; }
  if (PRACTICE.left > 0 && practiceSkin() !== null) endPractice();
  if (goes && !noRings() && !tellRings(one)) return true;
  if (!roomAhead(one, w, h)) return true;
  readied.add(one);
  if (waits === one) waits = null;
  return true;
}
