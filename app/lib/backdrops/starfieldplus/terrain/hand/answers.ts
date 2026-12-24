/**
 * THE HAND, for FIRE AND TIME: what a fire is told by the ground a hand has reached, and since when. A CELL is 4 x 4 places. It stops a fire (water across it, sand,
 * rock, lava), is SOAKED, or burns; and each change of its answer is written down with its step, so that a fire reads what stood when it began.
 *
 * Taken back is the one exception to cause before effect: the land is as if the stroke had never fallen, but what was written down before stays, for the fires that
 * went by it.
 */
import { AWAKE, FREE, SLOTS, at, glance, type Land } from './land';
import type { Run } from './past';
import { STEPS_A_SECOND } from './stroke';

/** OWN: as the world's own ground says, no hand has changed it. */
export const OWN = 0;
export const STOPS = 1;
export const SOAKED = 2;
export const BURNS = 3;

/** How often it is looked at while the land is lived through (steps). */
export const ANSWERS_EVERY = STEPS_A_SECOND;
export type Answers = {
  /** Per cell (its tile times 16, and which of the sixteen): step, answer, step, answer. */
  cells: Map<number, number[]>;
  /** Nothing is written for before this step: when strokes were last taken back. */
  since: number;
};
export const makeAnswers = (): Answers => ({ cells: new Map(), since: 0 });

/** What a fire is told by cell (cx, cy) of a slot. */
function answerNow(L: Land, slot: number, cx: number, cy: number): number {
  let [same, water, solid, green, damp, hold] = [true, 0, 0, 0, 0, 0];
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 4; x += 1) {
      const i = at(slot, cx * 4 + x, cy * 4 + y);
      if (L.ground[i] !== L.bed0[i] || L.water[i] !== L.water0[i] || L.green[i] !== L.green0[i] || L.soil[i] !== L.soil0[i] || L.sand[i] !== L.sand0[i] || L.damp[i] !== 0 || L.lava[i] !== 0 || L.ice[i] !== L.ice0[i]) same = false;
      if (L.water[i] >= 60) water |= 1 << (y * 4 + x);
      if (L.lava[i] > 0 || L.ice[i] > 60 || L.green[i] <= 140) solid += 1;
      green += L.green[i];
      damp += L.damp[i];
      hold += Math.min(64, (L.soil[i] + L.sand[i]) >> 4);
    }
  }
  if (same) return OWN;
  if (water !== 0 && (crosses(water, 0x1111, 0x8888) || crosses(water, 0x000f, 0xf000))) return STOPS;
  if (solid > 8 || green <= 140 * 16) return STOPS;
  return damp * 10 > hold * 6 && damp > 0 ? SOAKED : BURNS;
}
/** Whether water leads from one side of a cell to the other, slantwise too: a brook one place wide does. */
function crosses(water: number, from: number, to: number): boolean {
  let lit = water & from;
  for (;;) {
    const wide = lit | ((lit & 0x7777) << 1) | ((lit & 0xeeee) >> 1);
    const next = (wide | (wide << 4) | (wide >> 4)) & water;
    if ((next & to) !== 0) return true;
    if (next === lit) return false;
    lit = next;
  }
}

function write(A: Answers, cell: number, step: number, answer: number): void {
  const list = A.cells.get(cell);
  if (answer === (list === undefined ? OWN : list[list.length - 1])) return;
  if (list === undefined) A.cells.set(cell, [step, answer]);
  else list.push(step, answer);
}
/** The land is worked out again from step `from` on: what was written down since goes (but nothing from before a taking back). */
export function cut(A: Answers, from: number): void {
  const least = Math.max(from, A.since);
  for (const [cell, list] of A.cells) {
    while (list.length > 0 && list[list.length - 2] >= least) list.length -= 2;
    if (list.length === 0) A.cells.delete(cell);
  }
}
function noteTile(A: Answers, L: Land, slot: number, step: number): void {
  const key = L.key[slot];
  for (let c = 0; c < 16; c += 1) write(A, key * 16 + c, step, answerNow(L, slot, c & 3, c >> 2));
}
/** While the truth is lived through. */
export function note(A: Answers, r: Run): void {
  if (r.at < A.since) return;
  const L = r.land;
  for (let s = 0; s < SLOTS; s += 1) if (L.state[s] === AWAKE) noteTile(A, L, s, r.at);
}
/** The truth has come out: every tile that was ever written down once more, and those it left. */
export function askAgain(A: Answers, r: Run): void {
  const L = r.land;
  const step = Math.max(r.at, A.since);
  const tiles = new Set<number>(L.left.keys());
  for (const cell of A.cells.keys()) tiles.add(Math.floor(cell / 16));
  for (let s = 0; s < SLOTS; s += 1) if (L.state[s] !== FREE) tiles.add(L.key[s]);
  for (const key of tiles) {
    if (L.slotOf.has(key) || L.left.has(key)) glance(L, key, (slot) => noteTile(A, L, slot, step));
    else for (let c = 0; c < 16; c += 1) if (A.cells.has(key * 16 + c)) write(A, key * 16 + c, step, OWN);
  }
}
/** What a fire that began at `step` was told by a cell. */
export function answerAt(A: Answers, key: number, c: number, step: number): number {
  const list = A.cells.get(key * 16 + c);
  let answer = OWN;
  if (list !== undefined) for (let n = 0; n < list.length && list[n] <= step; n += 2) answer = list[n + 1];
  return answer;
}
