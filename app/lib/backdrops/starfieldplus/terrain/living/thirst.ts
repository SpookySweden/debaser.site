/**
 * LIVING: WHERE THEY CAN DRINK TODAY, and how far it is from every place: a brook that runs, a pool that stands, a lake. Not where there usually is water: in a drought the small brooks fall dry one after another, and the ways grow longer, until all are at the river.
 */
import { LAWS } from '../alive/laws';
import { LIES } from './lying';
import type { Maps } from './maps';
import { MM } from './laws';

const M = 65536, N = 256, FAR = 65535;
/** Metres to the nearest water by foot (65,535: none), and the next cell on the way there (-1). */
export type Ways = { far: Uint16Array; next: Int32Array };
/** A brook they can drink from runs at least so much (litres a second), a pool stands so deep (mm). Ours: a herd of seventy wants four cubic metres in an hour or so. */
export const SIP = { runs: 2, stands: 40 } as const;
export function toWater(m: Maps): Ways {
  const { P, F, pond, peak } = m, far = new Uint16Array(M).fill(FAR), next = new Int32Array(M).fill(-1), least = (SIP.runs * 1000 * MM) / P.area /* (as `peak` counts: thousandths of a sixteenth of a mm a second over a cell) */, list: number[] = [];
  const wall = (c: number): boolean => P.steep[c] > LAWS.steepest;
  for (let c = 0; c < M; c += 1) if ((F.brook[c] === 1 && peak[c] >= least) || pond[c] > SIP.stands * MM + LIES.dips * MM || (P.deep[c] > 0 && P.deep[c] === 255)) { far[c] = 0; list.push(c); }
  // (From all waters at once outward, a ring at a time; eight ways, the slant ones longer: near enough for a herd.)
  let ring = list; while (ring.length > 0) { const then: number[] = []; for (const c of ring) { const x = c & 255, y = c >> 8; for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) { const X = x + i, Y = y + j, q = Y * N + X; if ((i === 0 && j === 0) || X < 0 || Y < 0 || X >= N || Y >= N || wall(q)) continue; const d = far[c] + (i !== 0 && j !== 0 ? 44 : 31) + (P.steep[q] >> 1); if (d < far[q] && d < 60000) { far[q] = d; next[q] = c; then.push(q); } } } ring = then; }
  return { far, next };
}
