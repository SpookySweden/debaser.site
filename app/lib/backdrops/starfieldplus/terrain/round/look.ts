/**
 * ROUND GROUND: colour and light as the card wants them, out of the two files of ONE INK (`one-ink.ts`, `one-air.ts`), which stay as they are. The only file here that knows them by name.
 */
import { airForCard, airOf, type AirWorld } from '../one-air';
import { GROWN, KINDS, MATTERS, NOON_UP, SEEN, inksFor, sunOn, type GroundLight } from '../one-ink';
import { paperInks } from './paper';
import type { Look } from './round';
import type { Three } from './squares';

/** `light` now and `noon` as the site's evening gives them, the sky low down toward one (`there`) and all round (`round`), 0 to 1. */
export type Hour = { heat: number; sun: Three; light: GroundLight; noon: GroundLight; there: Three; round: Three; air: AirWorld };
/** CLOUDS: their four lights as counted in the lane's aim, dark to light, and the light they were counted under (the fall's own hour, as `sunInk` and `skyInk` tell it). Under another each goes with the light it is made of: the dark one the sky's, the brightest the sun's. */
const CLOUD = [[148, 156, 172], [187, 194, 206], [211, 217, 225], [228, 230, 235]] as const, CLOUD_SUN: Three = [0.943, 0.878, 0.778], CLOUD_SKY: Three = [0.358, 0.404, 0.474], SUNNY = [0.1, 0.45, 0.75, 0.95] as const;
const cloudInks = (sun: Three, sky: Three): number[] => CLOUD.flatMap((ink, k) => ink.map((v, c) => (v / 255) * (SUNNY[k] * (sun[c] / CLOUD_SUN[c]) + (1 - SUNNY[k]) * (sky[c] / CLOUD_SKY[c]))));
export function lookOf(h: Hour): Look {
  const T = inksFor(h.heat), NEAR = ['GRAVEL', 'SCREE', 'HEATH', 'SEDGE', 'REED'] as const, ink = new Float32Array((KINDS.length + NEAR.length) * 3), grown = new Float32Array(5 * 3), flat = sunOn(NOON_UP), three = (f: (c: number) => number): Three => [f(0), f(1), f(2)];
  KINDS.forEach((k, n) => T.kinds[k].forEach((v, c) => { ink[n * 3 + c] = v / 255; }));
  // (What METRE tells apart, after them: `LAND` in finer.ts.)
  NEAR.forEach((m, n) => { const s = SEEN(m); for (let c = 0; c < 3; c += 1) ink[(KINDS.length + n) * 3 + c] = (T.matters[m][c] * s[c]) / 255; });
  // (What grows in a meadow, each as one sees it as a whole: `SEEN` is what stands on it shading it.)
  for (let n = 0; n < 5; n += 1) { const m = GROWN[n], s = SEEN(m); for (let c = 0; c < 3; c += 1) grown[n * 3 + c] = (T.matters[m][c] * s[c]) / 255; }
  const matters = new Float32Array(MATTERS.length * 3); MATTERS.forEach((m, n) => { for (let c = 0; c < 3; c += 1) matters[n * 3 + c] = T.matters[m][c] / 255; });
  const all = three((c) => h.noon.sky * h.noon.skyInk[c] + h.noon.sun * h.noon.sunInk[c] * flat);
  const sunInk = three((c) => (h.light.sun * h.light.sunInk[c]) / all[c]), skyInk = three((c) => (h.light.sky * h.light.skyInk[c]) / all[c]);
  return { paper: paperInks(h.heat), ink, grown, matters, sun: h.sun, sunInk, skyInk, cloud: cloudInks(sunInk, skyInk), there: h.there, round: h.round, air: airForCard(airOf(h.air)) };
}
