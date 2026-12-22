/**
 * NIGHT SKY, THE LAW (Luke, 2026-12-22: "the stretching that occurs as we zoom in, needs to also stretch away everything that is
 * far"): how much farther off than the galaxy's own numbers say every far thing is drawn, by how near you are to a star. 1 out in
 * the galaxy, `MOST` from a little before a system fills the view and all the way down to a world's ground.
 *
 * A thing drawn `away` times farther in the same direction keeps its place in the sky and is `away` times smaller: so the great
 * hole, the other galaxies and the clouds draw off and shrink, and what is a point stays a point where it was. One rule, one
 * number a picture, for everything far.
 *
 * PURE: no clock, no state, no memory: only where the camera is. Rolling out gives every picture back.
 */
import { gearAlong } from './stretch';

/** One switch for the whole of it (as `SPREAD.on`): off, every picture is as it was, cell for cell. */
export const AWAY = {
  on: true,
  /** How many times farther everything far is, close to a star. */
  most: 1000,
  /** It begins so many rolls out from a system's own arrival, and is whole so many rolls out (before you arrive, so inside a system nothing stretches). */
  from: 30,
  whole: 4,
  /** Near the galaxy's own heart it begins only this share of the way from it to a star, so flying to the heart stays as grand as it was. */
  heart: 0.15,
  /** ...but never over fewer rolls than this. */
  least: 10,
};

const LOG_ROLL = Math.log(1.25);

/**
 * How far along the drawing away is (0: none, 1: whole), for a camera `far` from a star whose arrival is `arrival` off (both in
 * the galaxy's units) and `heart` from the galaxy's heart (Infinity: it has none).
 */
export function awayAlong(far: number, arrival: number, heart: number): number {
  const n = Math.log(Math.max(1e-9, far / arrival)) / LOG_ROLL;
  if (n <= AWAY.whole) return 1;
  if (n >= AWAY.from) return 0;
  const near = Math.log(Math.max(1e-9, (AWAY.heart * heart) / arrival)) / LOG_ROLL;
  const rolls = Math.min(AWAY.from, Math.max(AWAY.whole + AWAY.least, near)) - AWAY.whole;
  return 1 - gearAlong(n - AWAY.whole, rolls);
}

/** That many times farther: the same share every roll. */
export const awayBy = (along: number): number => (along <= 0 ? 1 : AWAY.most ** along);

/** What this picture is drawn with: how far along (0 to 1), and how many times farther. Set once a picture, before anything far is drawn. */
export const farNow = { along: 0, by: 1 };
