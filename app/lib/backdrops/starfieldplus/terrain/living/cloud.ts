/**
 * LIVING: THE STORM'S CLOUD, the same cell that rains (weather.ts, `fallen`): where it stands at any minute, how wide it is, how low its foot hangs, and how hard it rains under each part of it. Before its first drop it is already on its way, and after its last it goes on: so nothing comes or goes.
 * From this one thing whoever draws has the shadow on the land, the grey under it and the curtain of rain. Nothing here is drawn, and no law reads it back.
 */
import type { Sky } from '../../../../life/core/sim/Sky';
import { clamp } from '../alive/whole';
import { ageOf, gust } from './gusts';
import { LIVE, MM } from './laws';
import { PASSED, middle, type Weather } from './weather';
import type { Piece } from '../alive/land';

/** Cells: its middle; the way it goes (one cell long); half its rain's width. Metres over the valley's middle height: its foot and its top. `rates`: mm an hour under the middle of its track, at 21 places from its front edge (one half width before the middle) to the end of its rain (1.6 behind). */
export type Cloud = { x: number; y: number; dx: number; dy: number; half: number; foot: number; top: number; rates: number[]; /** For its gusts (gusts.ts). */ age: number };
export const CLOUD = {
  /** How high a storm's top stands over its foot (m). Ours: of 8 to 12 km in the books the low end, for a cell so narrow. */ tall: 7500,
  /** The cloud reaches farther than its rain: so many half widths before and behind its middle, and to either side. Ours. */ before: 1.55, behind: 1.95, beside: 1.35,
  /** Rain hides what is behind it: 0.248 R^0.67 of the light is lost in a km at R mm an hour (1.076 R^0.67 decibels: Joss and others; ITU-R P.1814). */ hides: 0.248, power: 0.67,
} as const;
/** The cloud of a day's storm at an hour of that day; null: no storm that day. */
export function cloudOf(P: Piece, sky: Sky, w: Weather, hour: number): Cloud | null {
  const s = w.storm; if (s === null) return null;
  const k = s.dx !== 0 && s.dy !== 0 ? 0.7071 : 1, far = 128 * (k < 1 ? 1.4143 : 1), long = 2 * far + 2.6 * s.half, now = -far - s.half + (long * (hour - w.from)) / w.hours, dx = s.dx * k, dy = s.dy * k, mid = (s.x - 128) * dx + (s.y - 128) * dy;
  // (Its foot hangs where rising air turns wet: 20 m and a fifth of the degrees for each of a hundred the air lacks. Lawrence 2005, Bulletin of the AMS 86.)
  const warm = (w.warm - (LIVE.lapse * middle(P)) / 10000) / 10, foot = (20 + warm / 5) * (100 - clamp(sky.climate.humidity, 10, 98));
  const most = (w.rain * 2) / MM, each = (20 / 2.6 / s.half) * (long / w.hours), rates: number[] = []; for (let i = 0; i <= 20; i += 1) { const a = i === 0 ? 0 : PASSED[i] - PASSED[i - 1], b = i === 20 ? 0 : PASSED[i + 1] - PASSED[i]; rates.push((most * (a + b) * 0.5 * each) / 1000); }
  return { x: s.x + dx * (now - mid), y: s.y + dy * (now - mid), dx, dy, half: s.half, foot, top: foot + CLOUD.tall, rates, age: ageOf(w, hour) };
}
/** How hard it rains at a cell (mm an hour). */
export function rainAt(c: Cloud, x: number, y: number): number { const X = x - c.x, Y = y - c.y, a = X * c.dx + Y * c.dy, b = (X * c.dy - Y * c.dx) / c.half, u = (1 - a / c.half) * (20 / 2.6); if (u <= 0 || u >= 20 || b * b >= 1) return 0; const i = Math.floor(u); return (c.rates[i] + (c.rates[i + 1] - c.rates[i]) * (u - i)) * (1 - b * b) * gust(a * 31, b * c.half * 31, 0, c.age); }
