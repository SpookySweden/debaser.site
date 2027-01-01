/**
 * LIVING: THE SKY over the valley, for any day, from the seed and the day alone. Its warm and cold weeks, its dry months and wet ones are the VILLAGE'S own (life/core/sim/Sky.ts: the same seed, the same days), so that valley and village have one weather.
 * What that sky calls "1, what a crop drinks" is turned into days with rain and without, and a wet day into a front or a storm.
 */
import { Sky, type SkyData } from '../../../../life/core/sim/Sky';
import { clamp, halfTurn, pick, swing, whole } from '../alive/whole';
import type { Piece } from '../alive/land';
import { LIVE, MM } from './laws';

export const YEAR = 365;
/** `cells`: where a storm's cell passes (cell numbers and half width); null: rain everywhere. `hours`: from, how many. `mm` in sixteenths. */
export type Storm = { x: number; y: number; dx: number; dy: number; half: number };
export type Weather = { /** Tenths of a degree at the sea's height. */ warm: number; /** Hours of light, tenths. */ light: number; rain: number; from: number; hours: number; storm: Storm | null; strikes: readonly number[]; /** Where the wind goes (0 to 7, as DX, DY) and how hard (0 to 100). */ wind: number; blows: number };

/** The village's sky over this place. */
export const skyOf = (P: Piece, data: SkyData): Sky => new Sky(data, (P.seed ^ (P.i * 1024 + P.j)) >>> 0, { temperature: P.heat / 10, humidity: clamp(P.mm / 16, 10, 100) });

/** Day 0 is the spring evening of day and night on the valley's own half of the world. */
export function weatherOf(P: Piece, sky: Sky, day: number): Weather {
  const doy = ((day % YEAR) + YEAR) % YEAR, key = P.seed + P.i * 7919 + P.j, lat = P.lat < 0 ? -P.lat : P.lat;
  const most = (160 * lat * P.lean) / (1000 * 398), spell = sky.warmth(day, 0) - sky.usual(0), warm = whole(P.heat + (most * swing(whole(((doy - 30) * 1000) / YEAR))) / 1000 + spell * 10);
  const lean = (P.lean * swing(whole((doy * 1000) / YEAR))) / 1000000, l = lat / 1000, light = whole((halfTurn(clamp((-l * lean) / Math.sqrt(Math.max(1e-6, (1 - l * l) * (1 - lean * lean))), -1, 1)) * 240) / 1000);
  // How wet this time is against the usual: 0 in a drought, over 2 in a wet month's wet week.
  const usual = 0.6 + (0.8 * sky.climate.humidity) / 100, wet = sky.rain(day) / usual, dice = (n: number, s: number): number => pick(n, key, day, s);
  const out: Weather = { warm, light, rain: 0, from: 0, hours: 0, storm: null, strikes: [], wind: (pick(8, key, Math.floor(day / 3), 7) + 8 * 3 + (dice(4, 8) === 0 ? 1 : 0)) % 8, blows: 20 + dice(81, 9) };
  if (dice(1000, 1) >= Math.min(950, LIVE.wetDays * wet)) return out;
  // HOW MUCH: most wet days bring little, a few bring very much (a tail by the fourth root: one wet day in 120 has seven times the mean, one in 800 thirteen times).
  const u = (1 + dice(65535, 2)) / 65536, x = 3 * (1 / Math.sqrt(Math.sqrt(u)) - 1), mean = (P.mm * MM * 1000) / (YEAR * LIVE.wetDays);
  out.rain = whole(mean * x);
  const thunder = warm - whole((LIVE.lapse * middle(P)) / 10000) >= LIVE.thunder && dice(100, 3) < LIVE.storms;
  if (!thunder) { out.hours = 6 + dice(13, 4); out.from = dice(25 - out.hours, 5); return out; }
  // A STORM: one cell, some 5 km across, going with the wind over the valley in the afternoon; half of the land stays dry and the rest gets twice as much.
  const way = out.wind, side = dice(161, 10) + 48, WX = [1, 0, -1, 0, 1, -1, -1, 1][way], WY = [0, 1, 0, -1, 1, 1, -1, -1][way];
  out.hours = 1 + dice(2, 4); out.from = 13 + dice(5, 5); out.storm = { x: WX === 0 ? side : 128, y: WY === 0 ? side : WX === 0 ? 128 : side, dx: WX, dy: WY, half: 46 + dice(40, 11) };
  const list: number[] = [], many = 1 + dice(2 * LIVE.strikes, 12);
  for (let k = 0; k < many; k += 1) { let c = -1; for (let t = 0; t < 3; t += 1) { const q = pick(65536, key + 31 * k, day, 20 + t); if (inStorm(out.storm, q) === 0) continue; if (c < 0 || P.high[q] > P.high[c]) c = q; } if (c >= 0) list.push(c); }
  return { ...out, strikes: list };
}
/** How much of a storm a cell gets, 0 to 256: full in the middle of its track, none beside it. */
export function inStorm(s: Storm, c: number): number { const x = (c & 255) - s.x, y = (c >> 8) - s.y, a = s.dx * y - s.dy * x, d = (a < 0 ? -a : a) * (s.dx !== 0 && s.dy !== 0 ? 0.7071 : 1); return d >= s.half ? 0 : whole(256 * (1 - (d / s.half) * (d / s.half))); }
const mids = new WeakMap<Piece, number>();
/** The piece's middle height (dm). */
export function middle(P: Piece): number { let m = mids.get(P); if (m === undefined) { let s = 0, n = 0; for (let c = 0; c < P.high.length; c += 37) if (P.deep[c] !== 255) { s += P.high[c]; n += 1; } m = n === 0 ? 0 : whole(s / n); mids.set(P, m); } return m; }
