/** THE HAND, lava: runs like honey, stiffens to rock, boils water off, bakes sand to glass, melts ice, sets the green about it on fire. */
import { heatAt } from './heat';
import { ROW as ROW_, SLOT as SLOT_, at, borders, type Land } from './land';
import { overBorder } from './slides';
import { light } from './fire';

// (An import is looked up anew at every use, and these are used in the innermost loops: once each, here.)
const ROW = ROW_;
const SLOT = SLOT_;

/** It stands this much higher than what is beside it before it runs on. */
const STANDS = 40;

function lavaPair(L: Land, i: number, j: number, act: boolean): boolean {
  const { ground, lava } = L;
  if ((lava[i] | lava[j]) === 0) return false;
  let a = i;
  let b = j;
  let d = ground[i] + lava[i] - ground[j] - lava[j];
  if (d < 0) {
    d = -d;
    a = j;
    b = i;
  }
  const m = Math.min((d - STANDS) >> 3, (lava[a] * 85) >> 8);
  if (m <= 0) return false;
  if (act) {
    lava[a] -= m;
    lava[b] += m;
    L.hot[(b / SLOT) | 0] = 1;
  }
  return true;
}

/** Green beside lava catches. */
function catches(L: Land, i: number, j: number, act: boolean): boolean {
  const { lava, green, fire, water } = L;
  const to = lava[i] > 0 && green[j] > 120 && fire[j] === 0 && water[j] < 100 && lava[j] === 0 ? j : lava[j] > 0 && green[i] > 120 && fire[i] === 0 && water[i] < 100 && lava[i] === 0 ? i : -1;
  if (to < 0) return false;
  if (act) light(L, to, 44);
  return true;
}

function stiffen(L: Land, i: number, k: number): void {
  const { lava, ground, fresh, soil, sand, glass, green } = L;
  if (k > lava[i]) k = lava[i];
  lava[i] -= k;
  ground[i] += k;
  fresh[i] = 255;
  soil[i] -= Math.min(soil[i], k * 6);
  const b = Math.min(sand[i], k * 6);
  sand[i] -= b;
  glass[i] += b;
  green[i] = 0;
}

export function runLava(L: Land): void {
  const { awake, hot, moved, lava, ice, water, damp, warm } = L;
  let any = false;
  for (let n = 0; n < awake.length; n += 1) if (hot[awake[n]] !== 0) any = true;
  if (!any) return;
  const flow = (i: number, j: number, act: boolean): boolean => lavaPair(L, i, j, act);
  const fires = (i: number, j: number, act: boolean): boolean => catches(L, i, j, act);
  const over = (a: number, side: number, b: number): void => {
    if ((hot[a] | hot[b]) === 0) return;
    overBorder(L, a, side, b, flow);
    overBorder(L, a, side, b, fires);
  };
  for (let way = 0; way < 2; way += 1) {
    const by = way === 0 ? 1 : ROW;
    for (let n = 0; n < awake.length; n += 1) {
      const s = awake[n];
      if (hot[s] === 0) continue;
      const back = (L.t & 1) !== 0;
      const w = way === 0 ? 15 : 16;
      const h = way === 0 ? 16 : 15;
      for (let r = 0; r < h; r += 1) {
        const from = at(s, 0, back ? h - 1 - r : r);
        for (let c = 0; c < w; c += 1) {
          const i = back ? from + w - 1 - c : from + c;
          if ((lava[i] | lava[i + by]) === 0) continue;
          lavaPair(L, i, i + by, true);
          catches(L, i, i + by, true);
        }
      }
    }
    borders(L, way, over);
  }
  for (let c = 2; c < 5; c += 1) borders(L, c, over);
  for (let n = 0; n < awake.length; n += 1) {
    const s = awake[n];
    if (hot[s] === 0) continue;
    let on = 0;
    for (let y = 0; y < 16; y += 1) {
      for (let i = at(s, 0, y), end = i + 16; i < end; i += 1) {
        if (lava[i] === 0) continue;
        on = 1;
        let k = lava[i] < 80 ? 4 : 2;
        if (warm[i] < -80 || heatAt(L, i) < -100) k += 30;
        if (ice[i] > 0) {
          const m = Math.min(ice[i], 100);
          ice[i] -= m;
          water[i] += m;
          L.wet[s] = 1;
          k += 4;
        }
        if (water[i] > 0) {
          const m = Math.min(water[i], 40 + lava[i]);
          water[i] -= m;
          L.sky += m;
          k += (m >> 2) + 1;
        }
        if (damp[i] > 0) {
          L.sky += damp[i];
          damp[i] = 0;
        }
        if (warm[i] < 9000) warm[i] = 9000;
        L.warmed[s] = 1;
        stiffen(L, i, k);
      }
    }
    if (on !== 0) {
      moved[s] = L.t;
      L.dug[s] = L.t;
    }
    hot[s] = on;
  }
}
