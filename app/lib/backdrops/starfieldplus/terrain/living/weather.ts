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
export type Storm = { x: number; y: number; dx: number; dy: number; half: number; /** A number of its own, for its gusts. */ own: number };
export type Weather = { /** Tenths of a degree at the sea's height. */ warm: number; /** Hours of light, tenths. */ light: number; rain: number; from: number; hours: number; storm: Storm | null; strikes: readonly number[]; /** Where the wind goes (0 to 7, as DX, DY) and how hard (0 to 100). */ wind: number; blows: number };

/** The village's sky over this place. */
export const skyOf = (P: Piece, data: SkyData): Sky => new Sky(data, (P.seed ^ (P.i * 1024 + P.j)) >>> 0, { temperature: P.heat / 10, humidity: clamp(P.mm / 16, 10, 100) });

/** How wet a day is against the usual (1): the village's dry and wet months whole, and over them the valley's own fronts. Never under nought. */
function asks(sky: Sky, key: number, day: number): number {
  const F = LIVE.fronts, a = day / F.days, i = Math.floor(a), t = a - i, r = (n: number): number => pick(2001, key + 7, n, 77) / 1000 - 1;
  return Math.max(0, sky.rain(day) / (0.6 + (0.8 * sky.climate.humidity) / 100) + F.strong * (r(i) + (r(i + 1) - r(i)) * t * t * (3 - 2 * t)));
}
/** No day is surer of rain than so many in 1,000. */
const SURE = 950, LONG = 20000, shares = new WeakMap<Sky, { even: number; left: number; warm: number }>();
/** WHERE A STORM MAY GO: from which side, how far out, how wide (both dice as `weatherOf` throws them). */
const SIDE = { from: 48, more: 161 }, HALF = { from: 46, more: 40 }, WAYX = [1, 0, -1, 0, 1, -1, -1, 1], WAYY = [0, 1, 0, -1, 1, 1, -1, -1];
const track = (way: number, side: number, half: number, own: number): Storm => { const dx = WAYX[way], dy = WAYY[way]; return { x: dx === 0 ? side : 128, y: dy === 0 ? side : dx === 0 ? 128 : side, dx, dy, half, own }; };
let hole: { more: number; less: number } | null = null;
/** WHAT STORMS LEAVE DRY on warm days is made up for: a front wets every place, a storm only those under its track. Reckoned over all tracks a storm can take, not chosen: `more`, so much oftener it is wet on a warm day, that a place has as many wet days as on a cool one; `less`, so much of a wet day's rain then falls, that a place gets no more of it either. (Before, the warm quarter had up to five wet days too few.) */
function holeOf(): { more: number; less: number } {
  if (hole !== null) return hole; let n = 0, under = 0, much = 0; for (let way = 0; way < 8; way += 1) for (let a = 0; a < SIDE.more; a += 8) for (let b = 0; b < HALF.more; b += 3) { const s = track(way, SIDE.from + a, HALF.from + b, 0); for (let y = 4; y < 256; y += 8) for (let x = 4; x < 256; x += 8) { const v = inStorm(s, y * 256 + x); n += 1; if (v > 0) under += 1; much += (2 * v) / 256; } }
  const s = LIVE.storms / 100, wets = 1 - s + (s * under) / n, gives = 1 - s + (s * much) / n; hole = { more: 1 / wets, less: wets / gives }; return hole;
}
/** THE YEAR'S RAIN COMES OUT RIGHT: what is cut off at nought makes the mean of all days more than 1 (`even`: every day is divided by it), and of the chances asked for so much is left under the top (`left`, and `warm` on warm days: the rain of a wet day is so much greater). */
function shareOf(sky: Sky, key: number): { even: number; left: number; warm: number } {
  let o = shares.get(sky); if (o !== undefined) return o;
  const { more } = holeOf(); let even = 0, left = 0, warm = 0; for (let d = 0; d < LONG; d += 1) even += asks(sky, key, d); even /= LONG; for (let d = 0; d < LONG; d += 1) { const p = (LIVE.wetDays * asks(sky, key, d)) / even; left += Math.min(SURE, p); warm += Math.min(SURE, p * more) / more; } o = { even, left: left / LONG / LIVE.wetDays, warm: warm / LONG / LIVE.wetDays }; shares.set(sky, o); return o;
}
/** Day 0 is the spring evening of day and night on the valley's own half of the world. */
/** ...`under`: for a neighbour's land, the valley under whose sky it lies. Dry and wet months, warm weeks and fronts are hundreds of kilometres wide: they, and whether there is a storm that day, are that valley's own; only where its storm goes and how much falls by its own yearly rain are the neighbour's. */
export function weatherOf(P: Piece, sky: Sky, day: number, under: Piece | null = null): Weather {
  const doy = ((day % YEAR) + YEAR) % YEAR, own = P.seed + P.i * 7919 + P.j, key = under === null ? own : under.seed + under.i * 7919 + under.j, lat = P.lat < 0 ? -P.lat : P.lat;
  const most = (160 * lat * P.lean) / (1000 * 398), spell = sky.warmth(day, 0) - sky.usual(0), warm = whole(P.heat + (most * swing(whole(((doy - 30) * 1000) / YEAR))) / 1000 + spell * 10);
  const lean = (P.lean * swing(whole((doy * 1000) / YEAR))) / 1000000, l = lat / 1000, light = whole((halfTurn(clamp((-l * lean) / Math.sqrt(Math.max(1e-6, (1 - l * l) * (1 - lean * lean))), -1, 1)) * 240) / 1000);
  // How wet this time is against the usual: 0 in a drought, over 2 in a wet month's front.
  const all = shareOf(sky, key), wet = asks(sky, key, day) / all.even, dice = (n: number, s: number): number => pick(n, key, day, s);
  const out: Weather = { warm, light, rain: 0, from: 0, hours: 0, storm: null, strikes: [], wind: (pick(8, key, Math.floor(day / 3), 7) + 8 * 3 + (dice(4, 8) === 0 ? 1 : 0)) % 8, blows: 20 + dice(81, 9) };
  const hot = warm - whole((LIVE.lapse * middle(P)) / 10000) >= LIVE.thunder, { more, less } = holeOf();
  if (dice(1000, 1) >= Math.min(SURE, LIVE.wetDays * wet * (hot ? more : 1))) return out;
  // HOW MUCH: most wet days bring little, a few bring very much (a tail by the eighth root: one wet day in 120 has six times the mean, one in 800 nine times, the wettest of sixty years fourteen times. Measured over the world's gauges the tail's shape is 0.11 on the mean, Papalexiou and Koutsoyiannis 2013; here 0.125, for three square roots give it.)
  const u = (1 + dice(65535, 2)) / 65536, x = 7 * (1 / Math.sqrt(Math.sqrt(Math.sqrt(u))) - 1), mean = ((P.mm * MM * 1000) / (YEAR * LIVE.wetDays)) * (hot ? less / all.warm : 1 / all.left);
  out.rain = whole(mean * x);
  const thunder = hot && dice(100, 3) < LIVE.storms;
  if (!thunder) { out.hours = 6 + dice(13, 4); out.from = dice(25 - out.hours, 5); return out; }
  // A STORM: one cell, some 5 km across, going with the wind over the valley in the afternoon; half of the land stays dry and the rest gets twice as much.
  const way = out.wind, side = pick(SIDE.more, own, day, 10) + SIDE.from;
  // MUCH RAIN NEEDS ITS HOURS: it comes from cells that hardly move or follow one another. A place is under them for some four tenths of these hours, so that it rains 30 mm an hour there on the mean (in a middling climate 40 mm in three quarters of an hour already is a storm of a hundred years).
  out.hours = clamp(Math.ceil((out.rain * 2) / (LIVE.stormHour * MM)), 1 + dice(2, 4), 9); out.from = 13 + dice(5, 5); out.storm = track(way, side, HALF.from + pick(HALF.more, own, day, 11), pick(997, own, day, 13));
  const list: number[] = [], many = 1 + dice(2 * LIVE.strikes, 12);
  for (let k = 0; k < many; k += 1) { let c = -1; for (let t = 0; t < 3; t += 1) { const q = pick(65536, key + 31 * k, day, 20 + t); if (inStorm(out.storm, q) === 0) continue; if (c < 0 || P.high[q] > P.high[c]) c = q; } if (c >= 0) list.push(c); }
  return { ...out, strikes: list };
}
/** How much of a storm a cell gets, 0 to 256: full in the middle of its track, none beside it. */
export function inStorm(s: Storm, c: number): number { const x = (c & 255) - s.x, y = (c >> 8) - s.y, a = s.dx * y - s.dy * x, d = (a < 0 ? -a : a) * (s.dx !== 0 && s.dy !== 0 ? 0.7071 : 1); return d >= s.half ? 0 : whole(256 * (1 - (d / s.half) * (d / s.half))); }
/** HOW A STORM'S RAIN COMES DOWN on a place while its cells go over: single drops under the edge, the core soon after, a long thin tail. What has fallen (in 1,000) at each twentieth of that time. From a fifth of the time on within some ten in a hundred of Huff's middle curve for storms heaviest in their first quarter (Illinois, Bulletin 71: 33, 52, 66, 75, 82, 86, 90, 94, 97 at each tenth); the thin beginning, which those tables are too coarse to show, is ours. */
export const PASSED: readonly number[] = [0, 15, 140, 290, 425, 535, 625, 690, 742, 784, 820, 847, 870, 891, 910, 928, 944, 959, 973, 987, 1000];
/** Of the day's rain at a cell so much has fallen (0 to 4,096) when `t` (0 to 1) of its hours are over. A front begins thin, is heaviest in its middle and thins out. */
export function fallen(w: Weather, c: number, t: number): number {
  if (t <= 0) return 0; if (t >= 1) return 4096; const s = w.storm; if (s === null) return whole(4096 * t * t * (3 - 2 * t));
  const k = s.dx !== 0 && s.dy !== 0 ? 0.7071 : 1, far = 128 * (k < 1 ? 1.4143 : 1), at = (((c & 255) - 128) * s.dx + ((c >> 8) - 128) * s.dy) * k, now = -far - s.half + (2 * far + 2.6 * s.half) * t, u = ((now - at) / s.half + 1) * (20 / 2.6);
  if (u <= 0) return 0; if (u >= 20) return 4096; const i = Math.floor(u); return whole(4.096 * (PASSED[i] + (PASSED[i + 1] - PASSED[i]) * (u - i)));
}
const mids = new WeakMap<Piece, number>();
/** ...told, for a land of which only that is kept. */
export const setMiddle = (P: Piece, dm: number): void => { mids.set(P, dm); };
/** The piece's middle height (dm). */
export function middle(P: Piece): number { let m = mids.get(P); if (m === undefined) { let s = 0, n = 0; for (let c = 0; c < P.high.length; c += 37) if (P.deep[c] !== 255) { s += P.high[c]; n += 1; } m = n === 0 ? 0 : whole(s / n); mids.set(P, m); } return m; }
