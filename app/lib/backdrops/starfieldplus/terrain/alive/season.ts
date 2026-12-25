/**
 * ALIVE: THE YEAR of a piece of land: warmth, light, how fast grass grows, when it is straw, when snow lies. From how high the sun stands over the year (the lean and the latitude) and nothing else; a world that doesn't lean has none.
 * A herd's year is 365 days and BEGINS WITH THE NEW GRASS; `begins` says which day of the sun's year that is (day 0: the spring evening of day and night on the piece's own half of the world).
 */
import { LAWS } from './laws';
import type { Piece } from './land';
import { clamp, halfTurn, pick, swing, whole } from './whole';

export const DAYS = 365;
export type Season = {
  begins: number;
  /** For each day: warmth (tenths), minutes of day from midnight when the sun comes up and goes down; thousandths of the year's grass that have grown by its end; thousandths of it that have fallen again; how thirsty the land is (0 to 100: over 50 grass turns to straw), whether snow lies. */
  warm: Int16Array; up: Int16Array; down: Int16Array; grown: Int32Array; fallen: Int32Array; thirst: Uint8Array; snow: Uint8Array;
  /** Kilos a hectare of whole meadow makes this year. */
  makes: number;
};
/** Middle height of the piece (dm), for its warmth. */
const middle = (P: Piece): number => { let s = 0, n = 0; for (let c = 0; c < P.high.length; c += 37) if (P.meadow[c] > 50) { s += P.high[c]; n += 1; } return n === 0 ? P.high[0] : whole(s / n); };
export function seasonOf(P: Piece, year: number): Season {
  // Half the year's swing: 16 degrees at a pole's latitude on a world that leans as Earth does (11 at 45 degrees, 7 at 25: Earth's zonal means).
  const lat = Math.abs(P.lat), most = whole((160 * lat * P.lean) / (1000 * 398)), mean = P.heat - whole((65 * middle(P)) / 10000), sun = new Int16Array(DAYS);
  // (Warmth runs a month behind the light.)
  for (let d = 0; d < DAYS; d += 1) sun[d] = mean + whole((most * swing(whole(((d - 30) * 1000) / DAYS))) / 1000);
  // THE NEW GRASS: the first day it is warm enough after it wasn't; where it always is, the day the light begins to win.
  let begins = 0; for (let d = 0; d < DAYS; d += 1) if (sun[d] > LAWS.grows && sun[(d + DAYS - 1) % DAYS] <= LAWS.grows) begins = d;
  const S: Season = { begins, warm: new Int16Array(DAYS), up: new Int16Array(DAYS), down: new Int16Array(DAYS), grown: new Int32Array(DAYS), fallen: new Int32Array(DAYS), thirst: new Uint8Array(DAYS), snow: new Uint8Array(DAYS), makes: 0 };
  const grows = new Int32Array(DAYS); let all = 0, soil = 60;
  // This year's rain, a fifth more or less, and which month of it is dry: by the world, the place and the year.
  const wet = 80 + pick(41, P.seed, P.i * 1024 + P.j, year * 4 + 1);
  for (let d = 0; d < DAYS; d += 1) {
    const s = (begins + d) % DAYS, week = Math.floor(d / 7), t = sun[s] + pick(41, P.seed + P.i, P.j, year * 512 + week) - 20;
    S.warm[d] = t;
    // Day's length: cos(hour) = -tan(lat) tan(sun's lean).
    const lean = (P.lean * swing(whole((s * 1000) / DAYS))) / 1000 / 1000, l = P.lat < 0 ? -P.lat / 1000 : P.lat / 1000, x = (-l * lean) / Math.sqrt(Math.max(1e-6, (1 - l * l) * (1 - lean * lean))), half = whole((halfTurn(clamp(x, -1, 1)) * 720) / 1000);
    S.up[d] = 720 - half; S.down[d] = 720 + half;
    // The ground holds 100 of water: rain fills it, warmth empties it (some 4 mm a day at 20 degrees: a warm meadow's).
    const falls = pick(100, P.seed + P.j, P.i, year * 512 + week + 256) < 55 ? 180 : 2, rain = (P.mm * wet * falls) / 100 / 100 / DAYS, drinks = Math.max(0, t) / 50;
    soil = clamp(soil + rain - (drinks * (30 + soil)) / 100, 0, 100);
    S.thirst[d] = clamp(100 - whole(soil * 1.6), 0, 100); S.snow[d] = t < -10 ? 1 : 0;
    const heat = t <= LAWS.grows ? 0 : t < LAWS.best ? (t - LAWS.grows) / (LAWS.best - LAWS.grows) : t < LAWS.tooHot ? 1 : Math.max(0.2, 1 - (t - LAWS.tooHot) / 100);
    grows[d] = whole(heat * Math.min(100, 12 + soil * 2) * (S.down[d] - S.up[d]) / 72); all += grows[d];
  }
  let sum = 0; for (let d = 0; d < DAYS; d += 1) { sum += grows[d]; S.grown[d] = all === 0 ? 0 : whole((sum * 1000) / all); }
  // Grass FALLS once most of it has grown, and by the year's end it is where it began: so a year ends as the next one begins, and nobody has to know the year before.
  let ends = 0; while (ends < DAYS - 61 && S.grown[ends] < 960) ends += 1;
  for (let d = ends; d < DAYS; d += 1) S.fallen[d] = whole(((d - ends + 1) * 1000) / (DAYS - ends));
  // (100 good days of a year are enough to make what the rain allows.)
  S.makes = whole((clamp(LAWS.perMm * (whole((P.mm * wet) / 100) - LAWS.dryMm), 0, LAWS.mostGrass) * Math.min(100, whole(all / 1000 * 1))) / 100);
  return S;
}
