/**
 * INTO A GAS WORLD, what is made ready out of sight, one piece a picture: on the way there its drawing is practised on a small world of no name, for the first pictures of anything are slow till the browser
 * has learned the code; and as a world's own air has come, its helper threads are told it and its kernel is laid out before it is shown. `live.ts` says when; till a world is ready the ball stays as it was.
 */
import { drawGas, roomAhead } from './draw';
import { practiceSkin, practised } from './helper';
import type { GasLook } from './looks';
import { leaveRings, noRings, tellRings } from './rings';
import { leaveRows } from './rows';
import type { Skin } from './skin';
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

/** The heights it is practised at (radii over the tops), from the whole ball to the deep; so many pictures at each, on a sheet so wide and high. */
const HEIGHTS = [2, 0.4, 0.05, 0.004, 0.0025, 0.0008, -0.0015, -0.004], EACH = 15, WIDE = 150, HIGH = 81;
/** (`left`: pictures still to come; for the checks as well.) */
export const PRACTICE = { left: HEIGHTS.length * EACH, sheet: new Uint32Array(0) };
/** The first pictures at each height are small: what the browser meets for the first time it does ten times as slowly. */
const GROWS = 8;
let laid = false;
/** One picture of it; false: there is none to do now. */
export function practise(look: GasLook, clock: number): boolean {
  const skin = PRACTICE.left > 0 ? practiceSkin() : null;
  if (skin === null) return false;
  // (Its threads know it first, one told a picture: near clouds and windows' rows made here would be longer than any picture may be. No threads to be had: only from far, where there are none.)
  const alone = noRings();
  if (!alone && !tellRings(skin)) return true;
  if (!laid) { laid = true; roomAhead(skin, WIDE, HIGH); return true; }
  PRACTICE.left -= 1;
  const n = HEIGHTS.length * EACH - 1 - PRACTICE.left, at = Math.floor(n / EACH), base = HEIGHTS[at], of = n % EACH;
  if (alone && base < 0.05) { endPractice(); return true; }
  if (PRACTICE.sheet.length === 0) PRACTICE.sheet = new Uint32Array(WIDE * HIGH);
  const w = Math.round(WIDE * Math.min(1, (of + 2) / GROWS)), h = Math.round(HIGH * Math.min(1, (of + 2) / GROWS));
  const heightOf = (k: number): number => base * (1.17 - k * 0.012), height = heightOf(of), focal = w * 0.55, r = focal / Math.sqrt(Math.max(4e-5, (1 + height) ** 2 - 1));
  drawGas(PRACTICE.sheet.subarray(0, w * h), w, h, { cx: w / 2, cy: height > 1 ? h / 2 : h / 3 + r, r, height, focal, lx: -0.5, ly: -0.4, lz: -0.75, frame: [1, 0, 0, 0, -1, 0, 0, 0, -1], sun: [1, 1, 1], black: 0xff000000, clock, goes: heightOf(of + 6), now: Math.round(clock * 60), later: (steps) => heightOf(of + steps) }, look, skin, alone ? 6 : 80);
  if (PRACTICE.left <= 0) endPractice();
  return true;
}
/** All of it is let go. */
function endPractice(): void {
  const skin = practiceSkin();
  PRACTICE.left = 0; PRACTICE.sheet = new Uint32Array(0);
  if (skin !== null) { leaveRings(skin); leaveRows(skin); }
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
/** One piece of making a world ready: a thread told, or its kernel laid out; false: there is nothing left to do. (`goes`: one goes there, so the threads are to know it.) */
export function makeReady(skin: Skin | null, goes: boolean, w: number, h: number): boolean {
  const one = skin ?? waits;
  if (one === null || readied.has(one)) { waits = null; return false; }
  if (PRACTICE.left > 0 && practiceSkin() !== null) endPractice();
  if (goes && !noRings() && !tellRings(one)) return true;
  roomAhead(one, w, h);
  readied.add(one);
  if (waits === one) waits = null;
  return true;
}
