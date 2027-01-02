/**
 * LIVING: WATER THAT LIES. On each cell stands so much (`pond`, sixteenths of a mm), and it runs to its four neighbours by the height of its SURFACE. So a hollow fills from its lowest place, spills at its lip, drains by its outlet and keeps a puddle, and nobody writes any of that.
 * The pipes are PLANET HAND's (`land.js`, flowWater: what is on its way between two places speeds up by the difference of their surfaces, tires, and no place gives more than three quarters of what it has), in this valley's measures: steps of ten seconds, 31 m.
 * THE MINUTE LAW WAKES ONLY WHERE WATER STANDS and sleeps again: water on its way down a slope or in a bed stays with the quick way (`water.ts`), and hands over what a bed can't hold or a hollow catches. Nothing is made or lost at either handing over.
 */
import { LIVE, MM, part } from './laws';
import type { Maps } from './maps';

const M = 65536, N = 256;
export const LIES = {
  /** Seconds to a step; steps to ten minutes. */ step: 10, steps: 60,
  /** A decimetre of ground, in sixteenths of a mm. */ dm: 100 * MM,
  /** So little stays in the dips between tussocks and moves no more (mm): grass and litter hold some 3 to 8. */ dips: 5,
  /** How rough ground is for water over it (Manning): grass and brush on a flood plain 0.03 to 0.08. */ rough: 0.06,
} as const;
/** What a bed holds when it is full to its banks (sixteenths of a mm over its cell). */
export const bedOf = (m: Maps, c: number): number => Math.floor((m.F.wide[c] * (m.F.bank[c] / 10) * 31 * 1000 * MM) / m.P.area);
/** Water set down on a place: it wakes. */
export function setDown(m: Maps, c: number, much: number): void { if (much <= 0) return; m.pond[c] += much; if (m.awake[c] === 0) { m.awake[c] = 1; m.wakes.push(c); } }
/** Water was taken out of a place: it wakes. */
export function stir(m: Maps, c: number): void { if (m.awake[c] === 0) { m.awake[c] = 1; m.wakes.push(c); } }
/** So many steps of ten seconds, over what is awake. `cap`: what the ground takes in an hour there (0: not told, a wet meadow's). `turn`: of the day, a number of its own for each call. */
export function lying(m: Maps, steps: number, cap: Int32Array | null, turn = 0): void {
  const { pond, awake, flowX, flowY, flowD, F, P, soil, holds, run } = m, high = P.high, dm = LIES.dm, dips = LIES.dips * MM, g = (9.81 * LIES.step * LIES.step) / P.area, tire = 9.81 * LIES.rough * LIES.rough * LIES.step;
  const corner = (c: number): boolean => { const q = F.to[c]; if (q < 0) return false; const o = q > c ? q - c : c - q; return o !== 1 && o !== N; };
  for (let s = 0; s < steps && m.wakes.length > 0; s += 1) {
    const list = m.wakes, many = list.length; for (let q = 0; q < many; q += 1) awake[list[q]] = 2; // (2: it tells its own pairs; whoever wakes in this step does so from the next on.)
    // THE PIPES between a place and the next to the right and above: told once for each pair, by whichever of the two is awake.
    const pipe = (a: number, b: number, flow: Float64Array): void => {
      const ha = pond[a], hb = pond[b], za = high[a] * dm, zb = high[b] * dm, sa = za + ha, sb = zb + hb, sill = za > zb ? za : zb, deep = (sa > sb ? sa : sb) - sill - dips; let f = flow[a];
      if (deep <= 0) { flow[a] = 0; return; } const h = deep / (1000 * MM); /* (metres of water over the sill between them) */ let k = g * h; if (k > 0.24) k = 0.24;
      f += k * (sa - sb); const v = ((f < 0 ? -f : f) * P.area) / (1000 * MM * 31 * LIES.step * h); /* (metres a second) */ f /= 1 + (tire * v) / (h * Math.sqrt(Math.sqrt(h)) + 1e-9); flow[a] = f < 0 ? -Math.floor(-f) : Math.floor(f);
    };
    for (let q = 0; q < many; q += 1) { const c = list[q], x = c & 255, y = c >> 8; if (x < N - 1) pipe(c, c + 1, flowX); if (y < N - 1) pipe(c, c + N, flowY); if (x > 0 && awake[c - 1] !== 2) pipe(c - 1, c, flowX); if (y > 0 && awake[c - N] !== 2) pipe(c - N, c, flowY); if (corner(c)) { pipe(c, F.to[c], flowD); if (flowD[c] < 0) flowD[c] = 0; } /* (Over a corner only the way out of a hollow: without it many a hollow had none.) */ }
    // No place gives more than three quarters of what lies there over its dips.
    for (let q = 0; q < many; q += 1) { const c = list[q], x = c & 255, y = c >> 8, a = x < N - 1 && flowX[c] > 0 ? flowX[c] : 0, b = x > 0 && flowX[c - 1] < 0 ? -flowX[c - 1] : 0, d = y < N - 1 && flowY[c] > 0 ? flowY[c] : 0, e = y > 0 && flowY[c - N] < 0 ? -flowY[c - N] : 0, z = flowD[c], out = a + b + d + e + z; if (out === 0) continue; const has = Math.max(0, pond[c] - dips), can = Math.floor(has * 0.75); if (out <= can) continue; if (a) flowX[c] = Math.floor((a * can) / out); if (b) flowX[c - 1] = -Math.floor((b * can) / out); if (d) flowY[c] = Math.floor((d * can) / out); if (e) flowY[c - N] = -Math.floor((e * can) / out); if (z) flowD[c] = Math.floor((z * can) / out); }
    const move = (a: number, b: number, f: number): void => { if (f === 0) return; const from = f > 0 ? a : b, to = f > 0 ? b : a, n = Math.min(pond[from], f > 0 ? f : -f); pond[from] -= n; setDown(m, to, n); };
    for (let q = 0; q < many; q += 1) { const c = list[q], x = c & 255, y = c >> 8; if (x < N - 1) move(c, c + 1, flowX[c]); if (y < N - 1) move(c, c + N, flowY[c]); if (x > 0 && awake[c - 1] !== 2) move(c - 1, c, flowX[c - 1]); if (y > 0 && awake[c - N] !== 2) move(c - N, c, flowY[c - N]); if (flowD[c] > 0) move(c, F.to[c], flowD[c]); }
    // INTO THE BED where there is room in it again, and into the ground; at the piece's rim it is gone.
    for (let q = 0; q < list.length; q += 1) { const c = list[q], x = c & 255, y = c >> 8; if (F.brook[c] === 1) { const room = bedOf(m, c) - run[c]; if (room > 0 && pond[c] > 0) { const t = Math.min(pond[c], room); pond[c] -= t; run[c] += t; } } else if (s % 6 === 5 && pond[c] > 0) { const soaks = ((cap !== null && cap[c] > 0 ? cap[c] : LIVE.takes.reed * MM) * LIES.step * 6) / 3600, t = Math.min(pond[c], holds[c] - soil[c], part(soaks, c, turn + s)); if (t > 0) { pond[c] -= t; soil[c] += t; } } if ((x === 0 || y === 0 || x === N - 1 || y === N - 1) && pond[c] > dips) { const t = pond[c] - dips; pond[c] -= t; m.tally.gone += t; } }
    // ASLEEP again: where nothing is on its way, be it a dry place or a still lake. Whoever pours in or takes out wakes it (`setDown`, `stir`).
    if (s % 6 === 5 || s === steps - 1) { const stay: number[] = []; for (const c of list) { const x = c & 255, y = c >> 8, moves = flowD[c] !== 0 || flowX[c] !== 0 || flowY[c] !== 0 || (x > 0 && flowX[c - 1] !== 0) || (y > 0 && flowY[c - N] !== 0); if (moves) stay.push(c); else { awake[c] = 0; flowX[c] = 0; flowY[c] = 0; flowD[c] = 0; } } m.wakes = stay; }
  }
}
/** What lies there by the day, asleep or not: the ground goes on drinking it and the sun takes some. */
export function puddles(m: Maps, T: Int16Array, light: number): void { const { pond, soil, holds } = m; for (let c = 0; c < M; c += 1) { if (pond[c] === 0) continue; let t = Math.min(pond[c], holds[c] - soil[c], 24 * 2 * MM); if (t > 0) { pond[c] -= t; soil[c] += t; } t = Math.min(pond[c], Math.max(0, part((LIVE.drinks * T[c] * light) / 120, c, m.day + 331))); if (t > 0) { pond[c] -= t; m.tally.drunk += t; } } }
/** How deep it stood at its most today, as `flood` tells it (decimetres; less than half of one isn't a flood), and how long. `minutes` 0: the day begins. */
export function depths(m: Maps, minutes: number): void {
  const { pond, flood, stood } = m, see = (c: number): void => { const d = Math.min(255, Math.floor(pond[c] / LIES.dm + 0.5)); if (d > flood[c]) flood[c] = d; if (pond[c] > 2 * LIES.dips * MM) stood[c] = Math.min(65535, stood[c] + minutes); };
  if (minutes === 0) { flood.fill(0); stood.fill(0); } for (let c = 0; c < M; c += 1) if (pond[c] > 0) see(c); if (minutes === 0) m.lay.set(flood); // (All of them: a still lake sleeps, and stands there all the same.)
}
