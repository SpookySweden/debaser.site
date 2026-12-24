/** THE HAND itself: what it gives a step, and takes back. Every grain is written in the book (`put`). */
import { light } from './fire';
import { ROW as ROW_, SLOT as SLOT_, hasRoom, reach, slotFor, wake, type Land } from './land';
import { around, chance, faceIn, iIn, jIn, type Laid } from './places';

// (An import is looked up anew at every use, and these are used in the innermost loops: once each, here.)
const ROW = ROW_;
const SLOT = SLOT_;

export const HANDS = ['rain', 'sand', 'raise', 'lower', 'lava', 'frost', 'seeds', 'fire'] as const;
export type Hand = (typeof HANDS)[number];
/** How wide a hand may be (places from its middle), and as it is first. */
export const NARROW = 3;
export const WIDE = 40;
export const WIDTH = 12;
/** No place goes further than this over or under what it was (twelve unit sheets). */
const MOST = 12288;

let last: { key: number; width: number; tiles: Laid[] } = { key: -1, width: 0, tiles: [] };
let reached: { land: Land | null; key: number } = { land: null, key: -1 };

/** A slow swell over the land, 0 to 256: raised rock is not a pudding. */
function crag(key: number, inX: number, inY: number, salt: number): number {
  const x = iIn(key) * 16 + inX;
  const y = jIn(key) * 16 + inY;
  const i = x >> 2;
  const j = y >> 2;
  const u = (x & 3) * 2 + 1;
  const v = (y & 3) * 2 + 1;
  const a = (p: number, q: number): number => 150 + (chance(p, q, salt + faceIn(key)) & 127);
  return ((a(i, j) * (8 - u) + a(i + 1, j) * u) * (8 - v) + (a(i, j + 1) * (8 - u) + a(i + 1, j + 1) * u) * v) >> 6;
}

/** One step of a hand held at a place (tile `key`, place x, y in it), `width` places wide from its middle. */
export function act(L: Land, what: Hand, key: number, cx: number, cy: number, width: number, take: boolean): void {
  if (what === 'raise' && take) {
    what = 'lower';
    take = false;
  } else if (what === 'lower' && take) {
    what = 'raise';
    take = false;
  }
  if (last.key !== key || last.width !== width) last = { key, width, tiles: around(key, Math.ceil(width / 8) + 1) };
  if (reached.land !== L || reached.key !== key) {
    reach(L, key);
    reached = { land: L, key };
  }
  const { put } = L;
  L.louder = L.t;
  L.loud = L.t;
  const rr = width * width;
  for (const tile of last.tiles) {
    // (Its middle is within the width, and half a tile's own reach.)
    const mx = tile.ox + 7.5 * (tile.ax + tile.bx) - cx;
    const my = tile.oy + 7.5 * (tile.ay + tile.by) - cy;
    if (Math.max(Math.abs(mx), Math.abs(my)) > width + 8) continue;
    // (Too many are awake: no new one is brought in, or a wide hand drawn along would fill the pool with tiles that only watch.)
    if (!L.slotOf.has(tile.key) && !hasRoom(L)) {
      L.refused += 1;
      continue;
    }
    const slot = slotFor(L, tile.key);
    if (!wake(L, slot)) continue;
    const { ground, bed0, soil, sand, glass, ice, lava, water, warm, green, fire } = L;
    let any = false;
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        const px = tile.ox + tile.ax * x + tile.bx * y - cx;
        const py = tile.oy + tile.ay * x + tile.by * y - cy;
        const dd = px * px + py * py;
        if (dd > rr) continue;
        any = true;
        const i = slot * SLOT + (y + 1) * ROW + x + 1;
        const id = (tile.key << 8) | (y << 4) | x;
        // 256 at the middle, 0 at the rim.
        const full = Math.floor(((rr + 1 - dd) * 256) / (rr + 1));
        const dose = (most: number): number => (most * full + (chance(id, L.t, 51 + L.salt) & 255)) >> 8;
        if (what === 'rain') {
          if (!take) {
            const m = dose(9);
            water[i] += m;
            put.water += m;
            if (fire[i] > 0 && full > 20) {
              fire[i] = 0;
              L.lit[i] = 0;
            }
          } else {
            const m = Math.min(water[i], dose(40));
            water[i] -= m;
            const c = Math.min(ice[i], dose(24));
            ice[i] -= c;
            put.water -= m + c;
          }
          L.wet[slot] = 1;
        } else if (what === 'sand') {
          if (!take) {
            const m = ground[i] - bed0[i] < MOST ? dose(14) : 0;
            sand[i] += m;
            ground[i] += m;
            put.sand += m;
          } else {
            const m = Math.min(sand[i], dose(36));
            sand[i] -= m;
            ground[i] -= m;
            put.sand -= m;
          }
        } else if (what === 'raise') {
          const m = ground[i] - bed0[i] < MOST ? (dose(20) * crag(tile.key, x, y, L.salt)) >> 8 : 0;
          ground[i] += m;
          put.earth += m;
          // (Rock from below comes through: first the green on it goes, then its soil is rock. A dam is bare rock, seen from above.)
          if (green[i] > 0) green[i] = Math.max(0, green[i] - m * 4);
          if (soil[i] > 0) soil[i] = Math.max(0, soil[i] - m * 2);
        } else if (what === 'lower') {
          let m = ground[i] - bed0[i] > -MOST ? dose(20) : 0;
          const a = Math.min(m, sand[i]);
          sand[i] -= a;
          ground[i] -= a;
          put.sand -= a;
          m -= a;
          const b = Math.min(m, soil[i]);
          soil[i] -= b;
          ground[i] -= b;
          put.earth -= b;
          m -= b;
          const c = Math.min(m, glass[i]);
          glass[i] -= c;
          ground[i] -= c;
          put.sand -= c;
          m -= c;
          ground[i] -= m;
          put.earth -= m;
        } else if (what === 'lava') {
          if (!take) {
            const m = ground[i] - bed0[i] < MOST ? dose(18) : 0;
            lava[i] += m;
            put.earth += m;
          } else {
            const m = Math.min(lava[i], dose(60));
            lava[i] -= m;
            put.earth -= m;
          }
          L.hot[slot] = 1;
        } else if (what === 'frost') {
          if (!take) {
            if (warm[i] > -900) warm[i] -= dose(warm[i] > 400 ? 300 : 40);
          } else if (warm[i] < 500) warm[i] += dose(30);
          L.warmed[slot] = 1;
        } else if (what === 'seeds') {
          if (!take) {
            if ((chance(id, L.t, 52 + L.salt) & 1023) < full >> 3 && green[i] < 300 && lava[i] === 0 && water[i] < 60 && L.cold0[i] > 0) green[i] = 300;
          } else green[i] = Math.max(0, green[i] - dose(20));
        } else {
          if (!take) {
            if (L.cold0[i] > -500 && green[i] > 60 && fire[i] === 0 && water[i] < 60 && full > 40) light(L, i, 44);
            if (warm[i] < 15000) warm[i] += dose(90);
            const c = Math.min(ice[i], dose(60));
            ice[i] -= c;
            water[i] += c;
            if (c > 0) L.wet[slot] = 1;
          } else {
            fire[i] = 0;
            if (warm[i] > 0) warm[i] = (warm[i] * 7) >> 3;
          }
          L.warmed[slot] = 1;
        }
      }
    }
    if (any) {
      L.moved[slot] = L.t;
      L.dug[slot] = L.t;
    }
  }
}
