/**
 * LIVING: FIRE. Lightning strikes where the storm is; whether it takes, and whether fire goes from one place to the next, is asked of the ground alone: how much there is to burn, how much of it is straw, how wet that is, which way it is uphill, where the wind goes. Nobody tells it where to stop; the book writes down what stopped it.
 */
import { DX, DY, clamp, pick, whole } from '../alive/whole';
import { LIVE } from './laws';
import { open, type Line, type Maps } from './maps';
import type { Weather } from './weather';

/** How ready a place is to burn, 0 to 1,000 (`ready`), and what held a place back (`held`; NOTHING: it might as well have burnt, the night or the wind let it stand). */
export const HELD = { NOTHING: 0, WATER: 1, STONE: 2, EATEN: 3, GREEN: 4, WET: 5, BURNT: 6, EDGE: 7 } as const;
export function ready(m: Maps, c: number): number {
  const { P, green, straw, litter, damp, floor } = m, F = LIVE.fire; if (P.deep[c] > 5 || m.snow[c] > 0 || m.holds[c] === 0) return 0; const load = green[c] + straw[c]; let out = 0;
  if (load >= F.least) { const cured = clamp(((straw[c] * 100) / load - F.cured[0]) / (F.cured[1] - F.cured[0]), 0, 1), dry = clamp((F.straw[0] - damp[c]) / (F.straw[0] - F.straw[1]), 0, 1); out += open(m, c) * 10 * Math.min(1, 0.4 + 0.6 * cured) * (cured > 0 ? 1 : 0) * dry; }
  if (litter[c] > 2500) { const dry = clamp((F.floor[0] - floor[c]) / (F.floor[0] - F.floor[1]), 0, 1), thirst = clamp((60 - (m.soil[c] * 100) / m.holds[c]) / 30, 0, 1); out += m.wood[c] * 10 * dry * thirst; }
  return whole(P.deep[c] > 0 ? out / 3 : out);
}
function held(m: Maps, c: number): number {
  const { P } = m; if (P.deep[c] > 0) return HELD.WATER; if (m.ash[c] > 0 && m.ash[c] < 400) return HELD.BURNT; const load = m.green[c] + m.straw[c]; if (P.stone[c] + P.reed[c] > 55) return HELD.STONE;
  if (open(m, c) >= 40) { if (load < LIVE.fire.least + 250 && load + m.eaten[c] >= LIVE.fire.least + 250 && m.eaten[c] > 150) return HELD.EATEN; if (m.straw[c] * 100 < LIVE.fire.cured[0] * load || load < LIVE.fire.least) return HELD.GREEN; }
  return ready(m, c) >= 350 ? HELD.NOTHING : HELD.WET;
}
/** A day of fire. A line of the book for each that took more than a few places. */
export function fireDay(m: Maps, w: Weather, live: Map<number, Line>): void {
  if (m.cut.fire === false) return; const { fire, P } = m, key = P.seed + P.i * 131 + P.j * 17; let front: number[] = [];
  for (let c = 0; c < 65536; c += 1) if (fire[c] === 1) front.push(c);
  for (const [k, c] of w.strikes.entries()) { if (fire[c] === 1 || pick(1000, key + k, m.day, 41) * 1000 >= ready(m, c) * LIVE.fire.strikes) continue; const no = 1000000 + m.day * 16 + k; fire[c] = 1; m.burntBy[c] = no; front.push(c); live.set(no, { no, day: m.day, what: 'fire', at: c, size: 0, because: m.dry >= 0 ? [[m.dry, 100]] : [], says: { grass: 0, wood: 0 } }); }
  if (front.length === 0) return; const WX = DX[w.wind], WY = DY[w.wind], rounds = LIVE.fire.day + LIVE.fire.night;
  for (let r = 0; r < rounds && front.length > 0; r += 1) {
    const next: number[] = [], night = r >= LIVE.fire.day ? 0.45 : 1;
    for (const c of front) {
      const x = c % 256, y = (c - x) / 256;
      for (let d = 0; d < 4; d += 1) {
        const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X > 255 || Y > 255) continue; const q = Y * 256 + X; if (fire[q] !== 0) continue; const can = ready(m, q); if (can === 0) continue;
        const wind = DX[d] * WX + DY[d] * WY, up = clamp((P.high[q] - P.high[c]) / P.far[d], -0.5, 0.5), p = can * LIVE.fire.catches * (1 + (wind * 0.3 * w.blows) / 100) * (1 + 0.6 * up) * night;
        if (pick(1000000, key + q, m.day * 128 + r, 50 + d) < Math.min(940000, p)) { fire[q] = 2; m.burntBy[q] = m.burntBy[c]; next.push(q); }
      }
      // It has burnt: straw and grass to their foot, the floor nearly bare, and of the wood the more the drier it stood.
      const F = live.get(m.burntBy[c]); if (F !== undefined) { F.size += 1; F.says.grass += whole(open(m, c)); F.says.wood += m.wood[c]; } m.straw[c] = Math.floor(m.straw[c] / 20); m.green[c] = Math.min(m.green[c], 60); m.litter[c] = Math.floor(m.litter[c] / 12);
      m.wood[c] = Math.floor((m.wood[c] * (25 + pick(30, c, m.day, 60))) / 100); m.ash[c] = 1; fire[c] = 3;
    }
    front = next; for (const c of front) fire[c] = 1;
    if (m.blaze !== null && r % 10 === 9) m.blaze(r + 1);
  }
  const on = new Set(front.map((c) => m.burntBy[c])), wrote = [...live.keys()].filter((k) => !on.has(k)); if (wrote.length === 0) return;
  /* OUT. What stood round it, and why each place of that didn't burn. */
  const stops = new Map(wrote.map((k) => [k, { n: new Int32Array(8), who: new Int32Array(100) }]));
  for (let c = 0; c < 65536; c += 1) { if (fire[c] !== 3) continue; const s = stops.get(m.burntBy[c]); if (s === undefined) continue; const x = c % 256, y = (c - x) / 256; for (let d = 0; d < 4; d += 1) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X > 255 || Y > 255) { s.n[HELD.EDGE] += 1; continue; } const q = Y * 256 + X; if (m.burntBy[q] === m.burntBy[c] && fire[q] !== 0) continue; const h = held(m, q); s.n[h] += 1; if (h === HELD.EATEN && m.eater[q] >= 0) s.who[m.eater[q]] += 1; } }
  for (const k of wrote) { const F = live.get(k)!, s = stops.get(k)!; live.delete(k); const no = F.size >= 40 ? m.book.length : -1; for (let c = 0; c < 65536; c += 1) if (fire[c] === 3 && m.burntBy[c] === k) { fire[c] = 0; m.burntBy[c] = no; } if (no < 0) continue;
    let rim = 0; for (const v of s.n) rim += v; const pct = (v: number): number => (rim === 0 ? 0 : whole((v * 100) / rim)), most = s.who.reduce((a, v, h) => (v > s.who[a] ? h : a), 0);
    m.book.push({ ...F, no, says: { grass: whole(F.says.grass / 100), wood: whole(F.says.wood / 100), luck: pct(s.n[HELD.NOTHING]), water: pct(s.n[HELD.WATER]), stone: pct(s.n[HELD.STONE]), eaten: pct(s.n[HELD.EATEN]), green: pct(s.n[HELD.GREEN]), wet: pct(s.n[HELD.WET]), burnt: pct(s.n[HELD.BURNT]), edge: pct(s.n[HELD.EDGE]), herd: s.n[HELD.EATEN] > 0 ? most : -1 } }); }
}
