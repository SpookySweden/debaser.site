/**
 * LAND FOR EVERYBODY: TODAY'S OWN CLOUDS OVER THE NEW BALL, until clouds from space are in (`docs/lanes/weather-way`). They are the same clouds in the same places (`terrain/globe.ts` `cloudAt`: the climate's grid, the world's detail map, the
 * air's own drift), so when the new ball comes over today's nothing of the sky over it goes. They fade as the ball grows, and are gone where the ground's own camera takes over, for from there the map has none yet.
 */
import type { From } from './starfieldplus/terrain/round/afar';
import { cloudAt, detailOf, type GlobeView } from './starfieldplus/terrain/globe';
import type { World } from './starfieldplus/terrain/planet';

/** Whole from so many radii off, gone at so many. */
const FADES = { whole: 4.2, gone: 2.45 };
/** On a ball of so few cells there are none, on one of so many all: as a point it has the ink of its land and sea, and that mustn't jump. */
const SMALL = { none: 3, whole: 12 };
const DETAIL = new WeakMap<World, Float32Array>();
/** How far off (radii) a ball is that has so many cells of radius in a picture of that size: `starfieldplus`'s lens, 0.55 of its longer side. */
export const awayBy = (r: number, w: number, h: number): number => Math.hypot(1, (Math.max(w, h) * 0.55) / Math.max(1e-3, r));
/** How much of them there is, so many radii off. */
export const cloudsFrom = (away: number): number => { const t = Math.min(1, Math.max(0, (away - FADES.gone) / (FADES.whole - FADES.gone))); return t * t * (3 - 2 * t); };
/** Laid into the cells of `to`, over the ball as it stands there. */
export function layClouds(world: World, view: Pick<GlobeView, 'weather' | 'clock' | 'airClock'>, d: From, r: number, to: Uint32Array, w: number, h: number): void {
  // (ORBIT TO GROUND: by how large the ball IS. `d.at` is as far off as the wheel has sent the eye, so each roll took its whole share of them in one picture.)
  const away = Math.hypot(...d.at), much = cloudsFrom(awayBy(r, w, h)) * Math.min(1, Math.max(0, (r - SMALL.none) / (SMALL.whole - SMALL.none))), { weather } = view; if (much <= 0 || weather === null || world.thick <= 0) return;
  let detail = DETAIL.get(world); if (detail === undefined) DETAIL.set(world, (detail = detailOf(world)));
  const { at, right, down, ahead, cell, sun } = d, lon = Math.atan2(sun[2], sun[0]), drift = (view.airClock ?? view.clock) * 0.004, c = away * away - 1;
  const x0 = Math.max(0, Math.floor(d.cx - r - 1)), y0 = Math.max(0, Math.floor(d.cy - r - 1)), x1 = Math.min(w, Math.ceil(d.cx + r + 1)), y1 = Math.min(h, Math.ceil(d.cy + r + 1));
  for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) {
    const u = (x + 0.5 - d.cx) * cell, v = (y + 0.5 - d.cy) * cell; let vx = ahead[0] + right[0] * u + down[0] * v, vy = ahead[1] + right[1] * u + down[1] * v, vz = ahead[2] + right[2] * u + down[2] * v; const l = Math.hypot(vx, vy, vz); vx /= l; vy /= l; vz /= l;
    const b = at[0] * vx + at[1] * vy + at[2] * vz, under = b * b - c; if (under <= 0) continue; const t = -b - Math.sqrt(under), qx = at[0] + vx * t, qy = at[1] + vy * t, qz = at[2] + vz * t;
    const cover = cloudAt(weather, detail, qx, qy, qz, lon, drift); if (cover <= 0) continue;
    // (As thick as there is of it, and lit by the sun as it stands over the place; by night a cloud is a little dimness.)
    const mu = qx * sun[0] + qy * sun[1] + qz * sun[2], day = Math.min(1, Math.max(0, (mu + 0.06) / 0.3)), lit = 26 + 214 * day, a = much * Math.min(1, 0.35 + cover * 6) * (0.35 + 0.65 * day), k = y * w + x, was = to[k];
    to[k] = ((was & 0xff000000) | (Math.round((was & 255) * (1 - a) + lit * a)) | (Math.round(((was >>> 8) & 255) * (1 - a) + lit * a) << 8) | (Math.round(((was >>> 16) & 255) * (1 - a) + Math.min(255, lit + 6) * a) << 16)) >>> 0;
  }
}
