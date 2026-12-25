/**
 * FIRE AND TIME on LAND GROWN BY RAIN: the thread that works out the past grows the land under the countries it reads, itself (the same land to the bit, whoever grows it: `pieces.ts`), and lets go of the
 * longest unasked. Loaded only in that thread, and does nothing while either switch is off.
 */
import type { World } from '../planet';
import { facePoint, landUnder } from '../tiles';
import { FINEST, WHO, whoAt } from './ball';
import { banksAt } from './banks';
import { landFor } from './fire-land';
import { groundAt } from './ground';
import { isGrown, makeLand, pieceSteps, whole, worldSteps, type Land } from './pieces';
import { GROWN as FROST, iceKind, lakeFrozen } from './ice';
import { GROWN } from './switch';

/** Pieces kept (about a third of a megabyte each). */
const MOST = 60;
const P = new Float64Array(3);
let land: Land | null = null;

function country(w: World, face: number, x: number, y: number, side: number): void {
  if (!GROWN.rain || !isGrown(w)) {
    land = null;
    landUnder.read = null;
    landUnder.water = null;
    return;
  }
  if (land === null || land.w !== w) {
    const mine = makeLand(w);
    mine.world = whole(worldSteps(w));
    land = mine;
    landUnder.turn += 1;
    landUnder.read = (_, a, b, c, wide) => groundAt(mine, a, b, c, wide);
    landUnder.water = (_, a, b, c, h, fp) => banksAt(mine, a, b, c, h, fp);
    // (No wood stands on ice, so none burns there.)
    landUnder.ice = FROST.ice ? { kind: iceKind, frozen: lakeFrozen } : null;
  }
  // (Every piece that has a say anywhere in it: it is a quarter of one wide.)
  const { kept } = land;
  for (let v = 0; v <= 4; v += 1) {
    for (let u = 0; u <= 4; u += 1) {
      facePoint(face, x + (u / 4) * side, y + (v / 4) * side, P);
      const n = whoAt(FINEST, P[0], P[1], P[2]);
      const names = Array.from(WHO.name.subarray(0, n));
      for (const name of names) {
        const had = kept.get(name);
        if (had === undefined) {
          whole(pieceSteps(land, name));
          landUnder.turn += 1;
        } else {
          // (The last asked for is the last in the row.)
          kept.delete(name);
          kept.set(name, had);
        }
      }
    }
  }
  while (kept.size > MOST) kept.delete(kept.keys().next().value as number);
}

export function readGrownLand(): void {
  landFor.country = country;
}
