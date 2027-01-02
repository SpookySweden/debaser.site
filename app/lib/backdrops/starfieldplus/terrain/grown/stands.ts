/**
 * THE TWO WOODS (docs/lanes/land-for-all/HOURS.md, the ruled edge): how much of a wood is needle and how much broadleaf, and at a place where both grow, which of them stands there. The bench (`Temp/land-record/record.cjs`) and the page's record (`record-made.ts`, `record-above.ts`) both ask here.
 *
 * Until 25 December the climate's zone said it, yes or no, and a sample was drawn as the one it had more of: so a wood that went over from one to the other in three kilometres ended in a straight line some 18 km long.
 */
import { snoise, type Noise } from '../noise';
import { smooth } from './life';

/** The switch. Off: the climate's zone says it, yes or no, and a sample is the wood it has more of, as the prepared world's files have it (`public/land`). Read by every thread out of this file: it stands here or nowhere. */
export const STANDS = { on: false };

/** Between these degrees, the year round and at the place's own height, one wood goes over into the other: about the warmth at which the climate's two zones part (10). */
const PARTS = { cold: 8, warm: 12, /** How many degrees the record's patches of soil and old burns tear at that border. */ torn: 4 };
/** How much of a wood is needle wood, 0 to 1: by the place's own warmth, whatever zone it lies in. `patch`: the record's own patches there. */
export const needleOf = (heat: number, patch: number): number => 1 - smooth(PARTS.cold, PARTS.warm, heat + PARTS.torn * patch);

/** WHERE BOTH GROW THEY STAND APART, in stands of these sizes (kilometres), each with how much it has to say. */
const SIZES = [[4, 0.6], [1, 1], [0.25, 0.75]] as const;
/** A size is told from two samples on, wholly from four: a level that can't hold one leaves it out, and the finer ones put it in where it belongs. */
const HOLDS = { from: 2, whole: 4 };
const RADIUS = 6.371e6;
/** The noise's own spread, and the shape of the sum's: found by counting (`Temp/land-for-all/stands.cjs`), so that as many places lie under a share as the share says. */
const SPREAD = 0.43, STEEP = 1.68;
/**
 * The dice of a place, 0 to 1, each number as often as any other: needle stands there where more of the wood is needle than this says. The same at every level but for the sizes a level can't hold; where it holds none, a half: there the greater share has it, as ever.
 */
export function rollAt(n: Noise, x: number, y: number, z: number, step: number): number {
  let sum = 0, all = 0;
  for (let k = 0; k < SIZES.length; k += 1) {
    const [km, much] = SIZES[k], there = much * smooth(HOLDS.from, HOLDS.whole, (km * 1000) / step); if (there <= 0) continue;
    const f = RADIUS / (km * 1000); sum += there * snoise(n, x * f + 11.7 * k + 3.1, y * f - 7.3 * k + 8.9, z * f + 2.9 * k - 5.3); all += there * there;
  }
  return all <= 0 ? 0.5 : 1 / (1 + Math.exp((-STEEP * sum) / (SPREAD * Math.sqrt(all))));
}
/** Whether a sample is drawn as needle wood: `needle` and `broad` its shares. */
export function isNeedle(n: Noise, x: number, y: number, z: number, step: number, needle: number, broad: number): boolean {
  if (needle <= 0) return false; if (broad <= 0) return true;
  return needle / (needle + broad) >= rollAt(n, x, y, z, step);
}
