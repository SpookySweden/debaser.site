/**
 * THE HAND, what the eye is given of a tile: only the DIFFERENCE from what was there before any hand: how much higher its face stands (whole amounts), and what
 * lies there now if that is another kind of ground (its BIOME and one; nought: as before). Nothing here decides land.
 *
 * Made calm for the eye (the bench's cures): water's height eases, a trickle comes at one depth and goes at a lesser one and then stays a while, snow is read
 * over the places round it, and a place unlike all about it takes its neighbours' kind.
 */
import { BIOME } from '../biome';
import { FREE as FREE_, ROW as ROW_, SLOT as SLOT_, glance, type Land } from './land';

const FREE = FREE_;
const ROW = ROW_;
const SLOT = SLOT_;

/** Water is seen from this deep, till it is less than that, and either for so many looks at least. */
const SHOWS = 40;
const GOES = 22;
const STAYS = 40;

export type Look = { key: number; rise: Int16Array; kind: Uint8Array };

type Calm = { water: Float32Array; ice: Float32Array; wet: Uint8Array; rest: Uint8Array; at: number; still: boolean };
const PLACES = 256;
const kinds = new Uint8Array(PLACES);
const soft = new Float32Array(PLACES);
const rises = new Int16Array(PLACES);
const shown = new Uint8Array(PLACES);
const WATER = BIOME.SHELF + 1;
const HOT = BIOME.LAVA + 1;

export type Eye = { calm: Map<number, Calm>; last: Map<number, Look> };
export const makeEye = (): Eye => ({ calm: new Map(), last: new Map() });

/** The kind of ground a place has now, 0: as it was. */
function kindNow(L: Land, i: number, wet: boolean, snow: number): number {
  const { lava, fire, water, water0, ice0, ash, green, green0, fresh, glass, sand, sand0, soil, soil0, ground, bed0, cold0 } = L;
  if (lava[i] > 24 || fire[i] > 0) return BIOME.LAVA + 1;
  const was = water0[i] > 0;
  if (snow > 60 && snow > ice0[i] + 40) return (was ? BIOME.SEA_ICE : BIOME.SNOW) + 1;
  if (was && water[i] * 4 > water0[i]) return 0;
  if (wet) return BIOME.SHELF + 1;
  if (ash[i] > 0 && green[i] < 220) return BIOME.ASH + 1;
  if (fresh[i] > 0 && green[i] < 220) return BIOME.BASALT + 1;
  if (glass[i] > 60) return BIOME.SALT + 1;
  if (sand[i] > sand0[i] + 80 && sand[i] > 300) return BIOME.SAND + 1;
  if (was) return (sand[i] > 60 ? BIOME.SAND : BIOME.ROCK) + 1;
  if (green0[i] > 0 && green[i] * 5 < green0[i] * 2) return (soil[i] > 60 ? BIOME.COLD_DESERT : BIOME.ROCK) + 1;
  if (green[i] >= 300 && green0[i] < 300) return (green[i] > 700 ? (cold0[i] < 100 ? BIOME.BOREAL : BIOME.FOREST) : BIOME.GRASS) + 1;
  if (soil0[i] + sand0[i] > 100 && soil[i] + sand[i] < 40 && ground[i] < bed0[i]) return BIOME.ROCK + 1;
  if (ice0[i] > 100 && L.ice[i] < 30) return (soil[i] > 60 ? BIOME.TUNDRA : BIOME.ROCK) + 1;
  return 0;
}

/** One tile looked at: what there is to tell of it, or null when that is what was told last. */
function lookAt(L: Land, eye: Eye, slot: number): Look | null {
  const key = L.key[slot];
  let c = eye.calm.get(key);
  const first = c === undefined;
  if (c === undefined) {
    c = { water: new Float32Array(PLACES), ice: new Float32Array(PLACES), wet: new Uint8Array(PLACES), rest: new Uint8Array(PLACES), at: -1, still: false };
    eye.calm.set(key, c);
  }
  const { water, ice, ground, lava, top0, water0, ice0, green, green0, soil, soil0, sand, sand0, glass, fire, ash, fresh, bed0 } = L;
  const { water: easedW, ice: easedI, wet, rest } = c;
  const before = eye.last.get(key);
  const o = slot * SLOT + ROW + 1;
  let still = true;
  let snowy = 0;
  for (let y = 0, n = 0; y < 16; y += 1) {
    for (let i = o + y * ROW, end = i + 16; i < end; i += 1, n += 1) {
      const w = water[i];
      const f = ice[i];
      snowy |= f;
      if (first) {
        easedW[n] = w;
        easedI[n] = f;
        wet[n] = before !== undefined ? (before.kind[n] === WATER ? 1 : 0) : w > SHOWS ? 1 : 0;
      } else {
        const was = easedW[n];
        const d = w - was;
        if (d > 1 || d < -1) {
          easedW[n] = was + d * (was > 200 || w > 400 ? 0.3 : 0.12);
          still = false;
        } else if (d !== 0) easedW[n] = w;
        const e = f - easedI[n];
        if (e > 1 || e < -1) {
          easedI[n] += e * 0.12;
          still = false;
        } else if (e !== 0) easedI[n] = f;
      }
      if (rest[n] > 0) {
        rest[n] -= 1;
        still = false;
      } else if (wet[n] === 0 ? easedW[n] > SHOWS : easedW[n] < GOES) {
        wet[n] ^= 1;
        rest[n] = first ? 0 : STAYS;
      }
    }
  }
  // Snow lies in sheets.
  if (snowy === 0) soft.set(easedI);
  else {
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        let s = 0;
        let m = 0;
        for (let b = y > 0 ? y - 1 : 0; b <= y + 1 && b < 16; b += 1) {
          for (let a = x > 0 ? x - 1 : 0; a <= x + 1 && a < 16; a += 1) {
            s += easedI[b * 16 + a];
            m += 1;
          }
        }
        soft[y * 16 + x] = s / m;
      }
    }
  }
  let some = 0;
  let news = before === undefined ? 1 : 0;
  for (let y = 0, n = 0; y < 16; y += 1) {
    for (let i = o + y * ROW, end = i + 16; i < end; i += 1, n += 1) {
      const deep = wet[n] !== 0 || water0[i] > 0 ? Math.round(easedW[n]) : 0;
      const r = ground[i] + lava[i] + Math.round(easedI[n]) + deep - top0[i];
      rises[n] = r;
      some |= r;
      // (Most places of most tiles: nothing here is another than it was.)
      const same = (ground[i] ^ bed0[i]) | (green[i] ^ green0[i]) | (soil[i] ^ soil0[i]) | (sand[i] ^ sand0[i]) | (ice[i] ^ ice0[i]) | lava[i] | fire[i] | ash[i] | fresh[i] | glass[i];
      kinds[n] = same === 0 && (wet[n] === 0 || water0[i] > 0) && (water0[i] === 0 || water[i] * 4 > water0[i]) && soft[n] <= 60 ? 0 : kindNow(L, i, wet[n] !== 0, soft[n]);
    }
  }
  for (let n = 0; n < PLACES; n += 1) {
    let k = kinds[n];
    const x = n & 15;
    if (x > 0 && x < 15 && n > 15 && n < 240 && k !== HOT) {
      const a = kinds[n - 1];
      const b = kinds[n + 1];
      const d = kinds[n - 16];
      const e = kinds[n + 16];
      if ((a === k ? 1 : 0) + (b === k ? 1 : 0) + (d === k ? 1 : 0) + (e === k ? 1 : 0) < 2) k = a === b || a === d || a === e ? a : b === d || b === e ? b : d === e ? d : k;
    }
    shown[n] = k;
    some |= k;
    if (before !== undefined && (before.kind[n] !== k || before.rise[n] !== rises[n])) news = 1;
  }
  c.still = still;
  if (news === 0 || (before === undefined && some === 0)) return null;
  const look = { key, rise: rises.slice(), kind: shown.slice() };
  eye.last.set(key, look);
  return look;
}

/** Every tile that may look another way than it was last told. `all`: nothing moves any more, so what still eases is taken as it is. */
export function looks(L: Land, eye: Eye, out: Look[], all = false): Look[] {
  for (let s = 0; s < L.state.length; s += 1) {
    if (L.state[s] === FREE) continue;
    const c = eye.calm.get(L.key[s]);
    if (L.moved[s] < 0 && c === undefined && !L.left.has(L.key[s])) continue;
    if (c !== undefined && c.still && c.at > L.moved[s] && !all) continue;
    const look = lookAt(L, eye, s);
    (eye.calm.get(L.key[s]) as Calm).at = L.t;
    if (look !== null) out.push(look);
  }
  return out;
}
/** Tiles that sleep are eased no more. */
export function forget(L: Land, eye: Eye): void {
  for (const key of eye.calm.keys()) if (!L.slotOf.has(key)) eye.calm.delete(key);
}

/** A tile as it is on a land that has just taken another's place, eased by nobody here; null when it looks as it was last told. (One the hand never touched: nought all over.) */
export function lookAnew(L: Land, eye: Eye, key: number): Look | null {
  eye.calm.delete(key);
  if (L.slotOf.has(key) || L.left.has(key)) {
    let look: Look | null = null;
    glance(L, key, (slot) => (look = lookAt(L, eye, slot)));
    const c = eye.calm.get(key);
    if (!L.slotOf.has(key)) eye.calm.delete(key);
    else if (c !== undefined) c.at = L.t;
    return look;
  }
  if (!eye.last.delete(key)) return null;
  return { key, rise: new Int16Array(PLACES), kind: new Uint8Array(PLACES) };
}
