/** THE HAND, fire: goes from green to green, a little weaker at every leap, and stops at water and soaked ground. */
import { ROW as ROW_, SLOT as SLOT_, at, borders, type Land } from './land';
import { chance } from './places';
import { overBorder } from './slides';

// (An import is looked up anew at every use, and these are used in the innermost loops: once each, here.)
const ROW = ROW_;
const SLOT = SLOT_;

/** How long a place burns (its own steps, four of the land's), and under what strength a fire no longer leaps. */
const LASTS = 60;
export const LEAST_FIRE = 8;

/** A place lit. (LASTS + 1: lit this very step, so that a fire makes one leap a step whichever way it is looked for.) */
export function light(L: Land, i: number, strong: number): void {
  if (L.fire[i] === 0) L.fire[i] = LASTS + 1;
  else if (L.fire[i] !== LASTS + 1) return;
  if (L.lit[i] < strong) L.lit[i] = strong;
  L.burns[(i / SLOT) | 0] = 1;
}

const canBurn = (L: Land, i: number): boolean => (L.fire[i] === 0 || L.fire[i] === LASTS + 1) && L.green[i] > 140 && L.water[i] < 60 && L.lava[i] === 0;

function leaps(L: Land, i: number, j: number, act: boolean): boolean {
  const { fire, lit } = L;
  if ((fire[i] | fire[j]) === 0) return false;
  let any = false;
  for (let turn = 0; turn < 2; turn += 1) {
    const [from, to] = turn === 0 ? [i, j] : [j, i];
    if (fire[from] === 0 || fire[from] > LASTS || lit[from] <= LEAST_FIRE || !canBurn(L, to)) continue;
    const r = chance(placeId(L, from), placeId(L, to), L.t + L.salt);
    if ((r & 7) !== 0 || ((r >>> 4) & 1023) >= L.green[to] - L.damp[to] * 12 + 60) continue;
    any = true;
    if (act) light(L, to, lit[from] - 1);
  }
  return any;
}
export const placeId = (L: Land, i: number): number => {
  const s = (i / SLOT) | 0;
  const k = i - s * SLOT;
  return (L.key[s] << 8) | ((((k / ROW) | 0) - 1) << 4) | ((k % ROW) - 1);
};

export function burn(L: Land): void {
  const { awake, burns, moved, fire, lit, green, water, damp, warm, ash } = L;
  let any = false;
  for (let n = 0; n < awake.length; n += 1) if (burns[awake[n]] !== 0) any = true;
  if (!any) return;
  const pair = (i: number, j: number, act: boolean): boolean => leaps(L, i, j, act);
  const over = (a: number, side: number, b: number): void => {
    if ((burns[a] | burns[b]) !== 0) overBorder(L, a, side, b, pair);
  };
  for (let way = 0; way < 2; way += 1) {
    const by = way === 0 ? 1 : ROW;
    for (let n = 0; n < awake.length; n += 1) {
      const s = awake[n];
      if (burns[s] === 0) continue;
      for (let y = 0; y < (way === 0 ? 16 : 15); y += 1) for (let i = at(s, 0, y), end = i + (way === 0 ? 15 : 16); i < end; i += 1) if ((fire[i] | fire[i + by]) !== 0) leaps(L, i, i + by, true);
    }
  }
  for (let c = 0; c < 5; c += 1) borders(L, c, over);
  for (let n = 0; n < awake.length; n += 1) {
    const s = awake[n];
    if (burns[s] === 0) continue;
    let on = 0;
    for (let y = 0; y < 16; y += 1) {
      for (let i = at(s, 0, y), end = i + 16; i < end; i += 1) {
        const f = fire[i];
        if (f === 0) continue;
        on = 1;
        if (water[i] > 100) {
          fire[i] = 0;
          lit[i] = 0;
          continue;
        }
        green[i] = green[i] > 16 ? green[i] - 16 : 0;
        if (damp[i] > 0) {
          damp[i] -= 1;
          L.sky += 1;
        }
        if (warm[i] < 2400) warm[i] += 160;
        L.warmed[s] = 1;
        if (green[i] === 0 || f === 1) {
          fire[i] = 0;
          lit[i] = 0;
          green[i] = 0;
          ash[i] = 255;
        } else fire[i] = f - 1;
      }
    }
    if (on !== 0) moved[s] = L.t;
    burns[s] = on;
  }
}
