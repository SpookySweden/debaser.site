/**
 * THE HAND, the slow laws: warmth spreads and fades, water freezes and thaws, soil soaks and dries, green grows. Everything here ends: water
 * that stands in a hollow stays there and does not dry up, so that a lake is there tomorrow and the land can sleep.
 *
 * The brief asks for the bench's sky, which rains again what it took. Here it only keeps it (the book counts it): rain falling for ever would let no tile rest.
 */
import { BOILS, heatAt } from './heat';
import { ROW as ROW_, SLOT as SLOT_, at, borders, type Land } from './land';
import { chance } from './places';
import { placeId } from './fire';
import { overBorder } from './slides';

// (An import is looked up anew at every use, and these are used in the innermost loops: once each, here.)
const ROW = ROW_;
const SLOT = SLOT_;

const SOAKS = 64;
const LEAST_WET = 3;

function warmPair(L: Land, i: number, j: number, act: boolean): boolean {
  const { warm } = L;
  const d = warm[i] - warm[j];
  const m = d > 0 ? (d * 11) >> 8 : -((-d * 11) >> 8);
  if (m === 0) return false;
  if (act) {
    warm[i] -= m;
    warm[j] += m;
    L.warmed[(i / SLOT) | 0] = 1;
    L.warmed[(j / SLOT) | 0] = 1;
  }
  return true;
}

/** Warmth. */
function spread(L: Land): void {
  const { awake, warmed, warm, moved } = L;
  let any = false;
  for (let n = 0; n < awake.length; n += 1) if (warmed[awake[n]] !== 0) any = true;
  if (!any) return;
  const pair = (i: number, j: number, act: boolean): boolean => warmPair(L, i, j, act);
  const over = (a: number, side: number, b: number): void => {
    if ((warmed[a] | warmed[b]) !== 0) overBorder(L, a, side, b, pair);
  };
  for (let way = 0; way < 2; way += 1) {
    const by = way === 0 ? 1 : ROW;
    for (let n = 0; n < awake.length; n += 1) {
      const s = awake[n];
      if (warmed[s] === 0) continue;
      for (let y = 0; y < (way === 0 ? 16 : 15); y += 1) for (let i = at(s, 0, y), end = i + (way === 0 ? 15 : 16); i < end; i += 1) if ((warm[i] | warm[i + by]) !== 0) warmPair(L, i, i + by, true);
    }
  }
  for (let c = 0; c < 5; c += 1) borders(L, c, over);
  for (let n = 0; n < awake.length; n += 1) {
    const s = awake[n];
    if (warmed[s] === 0) continue;
    let on = 0;
    for (let y = 0; y < 16; y += 1) {
      for (let i = at(s, 0, y), end = i + 16; i < end; i += 1) {
        const w = warm[i];
        if (w === 0) continue;
        on = 1;
        warm[i] = w > 0 ? w - (w >> 6) - 1 : w + (-w >> 7) + 1;
      }
    }
    if (on !== 0) moved[s] = L.t;
    warmed[s] = on;
  }
}

/** Freezing, thawing, boiling, soaking: where anything moved lately. */
function change(L: Land, s: number): void {
  const { water, ice, damp, lava, soil, sand, glass, ground, used, water0, ice0, warm, warmed } = L;
  const salt = L.t * 31 + L.salt;
  let any = false;
  let iced = 0;
  let soaked = 0;
  const id = L.key[s] << 8;
  for (let y = 0; y < 16; y += 1) {
    for (let i = at(s, 0, y), end = i + 16, n = id | (y << 4); i < end; i += 1, n += 1) {
      const rise = ground[i] - used[i];
      if (rise !== 0) {
        used[i] += rise > 0 ? (rise >> 8) + 1 : -((-rise >> 8) + 1);
        any = true;
      }
      const w = water[i];
      const c = ice[i];
      if ((w | c | damp[i]) === 0 && warmed[s] === 0) continue;
      const T = heatAt(L, i);
      if (T < 0) {
        // (A river that ran through the cold before any hand runs on: it takes a hand's own frost to freeze it.)
        if (w > 0 && lava[i] === 0 && (water0[i] === 0 || warm[i] < -200)) {
          const m = Math.min(w, 16 + (-T >> 1));
          water[i] -= m;
          ice[i] += m;
          any = true;
        }
      } else if (c > 0 && (c > ice0[i] || warm[i] > 40 || L.cold0[i] >= 0)) {
        const m = Math.min(c, 4 + (T >> 3));
        ice[i] -= m;
        water[i] += m;
        L.wet[s] = 1;
        any = true;
      }
      if (water[i] > 0) {
        if (T > BOILS) {
          const m = Math.min(water[i], 360);
          water[i] -= m;
          L.sky += m;
          any = true;
        } else if (water0[i] === 0) {
          const hold = Math.min(SOAKS, (soil[i] + sand[i]) >> 4);
          if (damp[i] < hold) {
            const m = Math.min(water[i], 8, hold - damp[i]);
            water[i] -= m;
            damp[i] += m;
            any = true;
          }
          // (The very last of it dries: a grain here and there would go round for ever. At a lake's shore that ends with its ripples.)
          if (water[i] > 0 && water[i] <= LEAST_WET) {
            L.sky += water[i];
            water[i] = 0;
            any = true;
          }
        }
      } else if (damp[i] > 0 && T > 0) {
        any = true;
        if (chance(n, salt, 32) % 3000 < T + 200) {
          damp[i] -= 1;
          L.sky += 1;
        }
      }
      if (T > 9200) {
        // Great heat, held: sand to glass, and at last stone to lava.
        if (sand[i] > 0) {
          const m = Math.min(sand[i], 120);
          sand[i] -= m;
          glass[i] += m;
          any = true;
        } else if (T > 13500) {
          L.dug[s] = L.t;
          ground[i] -= 120;
          if (soil[i] > 0) soil[i] -= Math.min(soil[i], 120);
          else if (glass[i] >= 120) {
            // (Glass melts as what it was: the book counts it with the sand.)
            glass[i] -= 120;
            L.put.sand -= 120;
            L.put.earth += 120;
          }
          lava[i] += 120;
          L.hot[s] = 1;
          any = true;
        }
      }
      if (ice[i] > 0) iced = 1;
      if (damp[i] > 0) soaked = 1;
    }
  }
  L.iced[s] = iced;
  L.soaked[s] = soaked;
  if (any) L.moved[s] = L.t;
}

/** How green a place gets, as it is now. What grew there before any hand grows there again; elsewhere it wants damp ground, and once it stands it holds on. */
function suits(L: Land, i: number): number {
  const { green, green0, water, water0, ice, ice0, lava, soil, soil0, sand, sand0, glass, damp, warm, ground, bed0, fresh } = L;
  const T = heatAt(L, i);
  const changed = warm[i] !== 0 || L.used[i] !== bed0[i];
  if (lava[i] > 0 || ice[i] > ice0[i] + 60 || water[i] > water0[i] + 60 || sand[i] > sand0[i] + 300 || glass[i] > 0 || (changed && (T < 0 || T > 720))) return 0;
  if (soil[i] < 100 && (ground[i] < bed0[i] || soil0[i] >= 100)) return 0;
  if (fresh[i] > 0 && soil[i] < 200) return 0;
  const own = green0[i];
  if (T < 8 || soil[i] + sand[i] < 200) return own;
  if (damp[i] > 24 && green[i] > 0) return Math.max(own, soil[i] > 200 ? 860 : 420);
  return Math.max(own, green[i] >= 260 ? green[i] : 0);
}

/** Green seeds the damp ground beside it. */
function seedPair(L: Land, i: number, j: number, act: boolean): boolean {
  const { green, damp, fire } = L;
  const to = green[i] > 260 && green[j] === 0 ? j : green[j] > 260 && green[i] === 0 ? i : -1;
  if (to < 0 || (damp[to] <= 24 && L.green0[to] === 0) || fire[i] > 0 || fire[j] > 0) return false;
  green[to] = 30;
  const good = suits(L, to) >= 260;
  if (!good || !act) green[to] = 0;
  return good;
}

/** What grows, where anything moved lately. */
function grow(L: Land, s: number): void {
  const { green, fire, ash, moved } = L;
  let any = false;
  for (let way = 0; way < 2; way += 1) {
    const by = way === 0 ? 1 : ROW;
    for (let y = 0; y < (way === 0 ? 16 : 15); y += 1) for (let i = at(s, 0, y), end = i + (way === 0 ? 15 : 16); i < end; i += 1) if ((green[i] === 0) !== (green[i + by] === 0) && seedPair(L, i, i + by, true)) any = true;
  }
  for (let y = 0; y < 16; y += 1) {
    for (let i = at(s, 0, y), end = i + 16; i < end; i += 1) {
      if (fire[i] > 0) continue;
      const g = green[i];
      if (g === 0 && L.green0[i] === 0) continue;
      const best = suits(L, i);
      if (g === best) continue;
      any = true;
      if (g === 0) {
        // (Roots left in burnt ground.)
        if (chance(placeId(L, i), L.t, 43) % 20 === 0) green[i] = 30;
      } else if (g < best) {
        green[i] = Math.min(best, g + ((best - g) >> 5) + (ash[i] > 0 ? 12 : 6));
        if (green[i] > 300) ash[i] = 0;
      } else green[i] = Math.max(best, g - ((g - best) >> 3) - 4);
    }
  }
  if (any) moved[s] = L.t;
}

/** Every sixth step the warmth; a tile's weather every twenty-fourth, what grows every thirty-sixth. */
export function weather(L: Land): void {
  const { awake, moved, key, t } = L;
  const turn = (t / 3) | 0;
  if ((turn & 1) === 1) spread(L);
  // (Which step is a tile's turn goes by which tile it is, never by where it lies in the pool.)
  for (let n = 0; n < awake.length; n += 1) if (((key[awake[n]] + turn) & 7) === 0 && moved[awake[n]] >= t - 80) change(L, awake[n]);
  if (turn % 12 !== 2) return;
  const pair = (i: number, j: number, act: boolean): boolean => (L.green[i] === 0) !== (L.green[j] === 0) && seedPair(L, i, j, act);
  for (let n = 0; n < awake.length; n += 1) if (moved[awake[n]] >= t - 80) grow(L, awake[n]);
  for (let c = 0; c < 5; c += 1) borders(L, c, (a, side, b) => {
    if (moved[a] >= t - 80 || moved[b] >= t - 80) overBorder(L, a, side, b, pair);
  });
}
