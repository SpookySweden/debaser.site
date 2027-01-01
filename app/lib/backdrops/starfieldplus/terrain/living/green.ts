/**
 * LIVING: WHAT GROWS, a day of it. Grass makes as much as warmth, light and the water in its own ground allow; thirst and cold turn it to straw; straw rots. Wood drops its needles and leaves, and where it burnt it comes back in some fifty years. Straw and the wood's floor take up rain and give it off again: the floor four times as slowly.
 */
import { clamp, whole } from '../alive/whole';
import { LIVE, MM } from './laws';
import { open, type Maps } from './maps';
import type { Weather } from './weather';

export function greenDay(m: Maps, w: Weather, T: Int16Array): void {
  const { soil, holds, green, straw, litter, damp, floor, ash, rich, snow } = m, G = LIVE.grass, turn = m.day;
  for (let c = 0; c < 65536; c += 1) {
    if (holds[c] === 0) continue; const t = T[c], water = soil[c] / (0.5 * holds[c]), thirsty = water < 0.5, g = green[c];
    const heat = t <= 50 ? 0 : t < 170 ? (t - 50) / 120 : t < 300 ? 1 : Math.max(0.2, 1 - (t - 300) / 100), all = g + straw[c];
    const gift = 1 + rich[c] / 1000 + (ash[c] > 0 && ash[c] < 365 ? 0.25 : 0), up = snow[c] > 0 ? 0 : Math.max(0, G.makes * heat * Math.min(1, water) * Math.min(1.15, w.light / 130) * gift * (1 - all / G.most) * Math.min(1, (g + 250) / 1200));
    // (A little of every day's share is decided by chance at the place, so that whole kilos add up right.)
    const dice = ((c * 7919 + turn * 104729) & 1023) / 1024, dies = (g * (G.age + (thirsty ? G.thirst * (1 - water * 2) : 0) + (t < 30 ? G.cold : 0))) / 1000, rot = (straw[c] * G.rots * clamp(t, 0, 200) * (30 + damp[c])) / 1000 / 200 / 65;
    const out = Math.floor(dies + dice), gone = Math.floor(rot + dice); green[c] = clamp(g + Math.floor(up + dice) - out, 40, G.most); straw[c] = clamp(straw[c] + out - gone, 0, G.most);
    if (m.wood[c] > 0) { const f = LIVE.litter, more = (f.falls * m.wood[c]) / 100, less = (litter[c] * f.rots * clamp(t, 0, 200) * (30 + floor[c])) / 100000 / 200 / 50; litter[c] = clamp(litter[c] + Math.floor(more + dice) - Math.floor(less + dice), 0, f.most); }
    // HOW WET the fuel is: soaked by rain, then day by day nearer to what the air gives it.
    const fell = w.rain > 0 && T[c] >= LIVE.snows && w.storm === null ? w.rain : m.wetted[c]; const air = clamp(whole(28 - t / 11), 6, 28);
    if (fell > 2 * MM || snow[c] > 0) { damp[c] = 100; floor[c] = Math.min(100, floor[c] + whole(fell / MM) * 6 + (snow[c] > 0 ? 20 : 0)); } else { damp[c] = air + Math.floor(Math.max(0, damp[c] - air) * 0.55); floor[c] = air + Math.floor(Math.max(0, floor[c] - air) * 0.86); }
    if (ash[c] > 0 && ash[c] < 20000) ash[c] += 1;
    if (ash[c] > 700 && m.wood[c] < m.woodTo[c] && (c + turn) % 180 === 0) m.wood[c] += 1;
    if (rich[c] > 0 && (c + turn) % 12 === 0) rich[c] -= 1; if (m.eaten[c] > 0 && (c + turn) % 3 === 0) m.eaten[c] = Math.floor(m.eaten[c] * 0.97); if (m.worn[c] > 0) m.worn[c] = Math.floor(m.worn[c] * 0.985);
  }
}
