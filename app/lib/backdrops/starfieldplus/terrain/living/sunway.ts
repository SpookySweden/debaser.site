/**
 * LIVING: WHERE THE SUN STANDS over the valley at an hour of a day, by its latitude, its world's lean and the day of the year: the same numbers that give the length of the day (weather.ts, `light`). Noon is twelve.
 */
import type { Piece } from '../alive/land';
import { YEAR } from './weather';
import { swing, whole } from '../alive/whole';

/** `az`: degrees from north by east; `high`: degrees over the ground, under nought when it is down. */
export function sunWay(P: Piece, day: number, hour: number): { az: number; high: number } {
  const doy = ((day % YEAR) + YEAR) % YEAR, south = P.lat < 0, l = (south ? -P.lat : P.lat) / 1000, d = (P.lean * swing(whole((doy * 1000) / YEAR))) / 1000000, c = Math.sqrt(1 - l * l), e = Math.sqrt(1 - d * d), H = ((hour - 12) * Math.PI) / 12;
  // (East, toward the nearer pole, up. On the southern half that pole is the south.)
  const east = -e * Math.sin(H), pole = d * c - e * l * Math.cos(H), up = d * l + e * c * Math.cos(H), az = (Math.atan2(east, south ? -pole : pole) * 180) / Math.PI; return { az: (az + 360) % 360, high: (Math.asin(Math.max(-1, Math.min(1, up))) * 180) / Math.PI };
}
