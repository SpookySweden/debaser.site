/**
 * LIVING: THE HERDS, a day of them, on the shared grass. Who goes where is LIFE ON THE LAND's own law (alive/year.ts): the nearest grass that isn't eaten yet; another ground when this one doesn't fill them, the one that gives most for the walk. New: the grass is the valley's, so drought, fire, snow and flood are felt, and a hungry year shows in next year's calves.
 */
import { LAWS } from '../alive/laws';
import { between } from '../alive/places';
import { pick, wayDown } from '../alive/whole';
import { LIVE, MM } from './laws';
import { open, type Maps } from './maps';
import { YEAR } from './weather';

const KILO = 1000000;
/** Kilos a mouth can get on a cell. */
export function kilos(m: Maps, c: number): number { if (m.snow[c] > 50 * MM || m.flood[c] > 0) return 0; const v = m.green[c] + m.straw[c] - LAWS.foot; return v <= 0 ? 0 : Math.floor((v * m.P.area * open(m, c)) / KILO); }
export function herdsDay(m: Maps): void {
  const { L, P } = m, doy = m.day % YEAR, key = P.seed + 977;
  for (const H of m.herds) {
    if (H.many <= 0) continue; const own = L.herds[H.no], need = H.many * LAWS.eats, on = (g: number): number => { let s = 0; for (const c of L.grounds[g].cells) s += kilos(m, c); return s; };
    if (on(H.ground) < need) { let best = H.ground, top = on(H.ground), by = 5000; for (const k of own.grounds) { if (k === H.ground) continue; const way = between(L, H.ground, k); if (way >= 90000) continue; const v = Math.min(7 * need, on(k)), w = 5000 + way; if (v * by > top * w) { best = k; top = v; by = w; } } if (best !== H.ground) { H.ground = best; H.x = L.grounds[best].seed % 256; H.y = Math.floor(L.grounds[best].seed / 256); } }
    const near = (x: number, y: number) => (a: number[], b: number[]): number => ((a[0] - x) ** 2 + (a[1] - y) ** 2) - ((b[0] - x) ** 2 + (b[1] - y) ** 2) || a[2] - b[2];
    const list: number[][] = []; for (const c of L.grounds[H.ground].cells) { const k = kilos(m, c); if (k > 0) list.push([c % 256, Math.floor(c / 256), c, k]); }
    let want = need; if (list.length > 0) { let f = list[0]; const by = near(H.x, H.y); for (const o of list) if (by(o, f) < 0) f = o; list.sort(near(f[0], f[1])); }
    let first = -1; for (const [x, y, c, k] of list) {
      if (want <= 0) break; const t = Math.min(want, k), ha = Math.ceil((t * KILO) / (P.area * open(m, c))), a = Math.min(m.green[c], Math.ceil((ha * (m.green[c] + 400)) / (m.green[c] + m.straw[c] + 400))); want -= t; m.green[c] -= a; m.straw[c] = Math.max(0, m.straw[c] - (ha - a)); m.eaten[c] = Math.min(30000, m.eaten[c] + ha); m.eater[c] = H.no; m.worn[c] += H.many >> 1; if (first < 0) { first = c; H.x = x; H.y = y; }
    }
    if (first >= 0) { H.at = first; for (const way of [wayDown(L.water, first), wayDown(L.night, first)]) for (const c of way) m.worn[c] += H.many * 2; }
    const short = Math.max(0, want); H.short += short; H.hungry = short > need / 4 ? H.hungry + 1 : Math.max(0, H.hungry - 1);
    /* BIRTHS in the second month of grass, by how the year before fed them; DEATHS all year, more when there are more than the land feeds well, and by hunger. */
    if (doy === 45) { const fed = Math.max(0, 1 - (H.short * 4) / (need * YEAR)); H.many += Math.floor((H.many * LIVE.calves * fed) / 100 + pick(100, key, m.day, H.no) / 100); H.short = 0; }
    if (m.day % 10 === 3) { const crowd = H.many / own.many, rate = (LIVE.dies * crowd * 10) / YEAR / 100 + (H.hungry > 15 ? 0.03 : 0); H.many -= Math.min(H.many, Math.floor(H.many * rate + pick(100, key + 5, m.day, H.no) / 100)); }
    if (H.hungry === 30) { const c = L.grounds[own.home].seed, b = burntShare(m, own.grounds); m.book.push({ no: m.book.length, day: m.day, what: 'hunger', at: c, size: H.many, because: b.no >= 0 && b.share >= 15 ? [[b.no, b.share]] : m.dry >= 0 ? [[m.dry, 100]] : [], says: { herd: H.no, snow: m.snow[H.at] > 50 * MM ? 1 : 0 } }); }
  }
}
function burntShare(m: Maps, grounds: readonly number[]): { no: number; share: number } { const by = new Map<number, number>(); let all = 0; for (const g of grounds) for (const c of m.L.grounds[g].cells) { all += 1; if (m.ash[c] > 0 && m.ash[c] < 150 && m.burntBy[c] >= 0) by.set(m.burntBy[c], (by.get(m.burntBy[c]) ?? 0) + 1); } let no = -1, n = 0; for (const [k, v] of by) if (v > n) { no = k; n = v; } return { no, share: all === 0 ? 0 : Math.floor((n * 100) / all) }; }
