/**
 * LIVING: THE ORDER OF A DAY: sky, warmth, water (with snow, loose ground and rivers), fire, green, herds, the book. Always this order; each reads the maps as they then stand, and what comes back upon the earlier ones does so tomorrow.
 */
import { whole } from '../alive/whole';
import { fireDay } from './fire';
import { greenDay } from './green';
import { herdsDay } from './herds';
import { LIVE, MM } from './laws';
import type { Line, Maps } from './maps';
import { waterDay } from './water';
import { YEAR, inStorm, weatherOf, type Weather } from './weather';

const T = new Int16Array(65536), lives = new WeakMap<Maps, Map<number, Line>>();
/** One day on. What the sky did. */
export function nextDay(m: Maps): Weather {
  const w = weatherOf(m.P, m.sky, m.day); let live = lives.get(m); if (live === undefined) { live = new Map(); lives.set(m, live); }
  for (let c = 0; c < 65536; c += 1) { T[c] = w.warm + m.off[c]; m.wetted[c] = w.storm === null ? 0 : Math.min(30000, whole((w.rain * 2 * inStorm(w.storm, c)) / 256)); }
  waterDay(m, w, T); floods(m); drought(m); fireDay(m, w, live); greenDay(m, w, T); if (m.herds.length > 0) herdsDay(m);
  m.day += 1; if (m.day % YEAR === 0) { m.years.push(m.most.slice()); if (m.years.length > LIVE.years) m.years.shift(); m.most.fill(0); m.lasts.set(m.least); m.least.fill(1e12); if (m.years.length < LIVE.years) return w; for (let c = 0; c < 65536; c += 1) { if (m.F.brook[c] === 0) continue; const v = m.years.map((y) => y[c]).sort((a, b) => a - b); m.usual[c] = v[LIVE.years >> 1]; } usualOf(m); }
  return w;
}
/** (A brook on which no storm fell in those years has made its bed in the years before them: none is narrower than the valley's brooks are for as much land.) */
function usualOf(m: Maps): void { const by: number[] = []; for (let c = 0; c < 65536; c += 7) if (m.F.brook[c] === 1 && m.holds[c] > 0) by.push(m.usual[c] / m.F.gathers[c]); by.sort((a, b) => a - b); const mid = by[by.length >> 1] ?? 0; for (let c = 0; c < 65536; c += 1) if (m.F.brook[c] === 1) m.usual[c] = Math.max(m.usual[c], mid * m.F.gathers[c], 1); }
/** A DRY TIME is on when the meadows' ground holds under a third of what it can for three weeks; it is over when that is half again. */
function drought(m: Maps): void {
  let s = 0, n = 0; for (let c = 3; c < 65536; c += 53) if (m.P.meadow[c] > 50 && m.holds[c] > 0) { s += m.soil[c] / m.holds[c]; n += 1; } const has = n === 0 ? 1 : s / n; m.dryDays = has < 0.33 ? m.dryDays + 1 : has > 0.5 ? 0 : m.dryDays;
  if (m.dry < 0 && m.dryDays >= 21) { m.dry = m.book.length; m.book.push({ no: m.dry, day: m.day, what: 'dry', at: -1, size: m.dryDays, because: [], says: { holds: whole(has * 100) } }); }
  else if (m.dry >= 0) { if (has > 0.5) m.dry = -1; else m.book[m.dry].size = m.dryDays; }
}
/** A FLOOD is written down when land is under water: where it ran highest, and whose water it was, for water from black ground and from melting is told apart all the way down. */
function floods(m: Maps): void {
  let under = 0, best = -1, top = 0; const fires = new Map<number, number>(); for (let c = 0; c < 65536; c += 1) { if (m.flood[c] > 0) { under += 1; const b = m.F.at[c], v = (m.peak[b] / m.usual[b]) * Math.sqrt(Math.sqrt(m.F.gathers[b])); if (v > top) { top = v; best = b; } } }
  if (under < 40) return; const last = m.book.length > 0 ? m.book[m.book.length - 1] : null, b = m.black[best], h = m.melt[best];
  if (b >= 5) for (let c = 0; c < 65536; c += 1) if (m.ash[c] > 0 && m.ash[c] < LIVE.healed && m.burntBy[c] >= 0) { let q = c, n = 0; while (q >= 0 && q !== best && n < 900) { q = m.F.to[q]; n += 1; } if (q === best) fires.set(m.burntBy[c], (fires.get(m.burntBy[c]) ?? 0) + 1); }
  let all = 0; for (const v of fires.values()) all += v; const because = [...fires].map(([no, v]) => [no, whole((b * v) / all)] as const).filter((v) => v[1] >= 5);
  const says = { times: whole((m.peak[best] * 100) / m.usual[best]), hour: m.when[best], black: b, melt: h, flow: whole((m.peak[best] * m.P.area) / (MM * 1000) / 1000), gathers: m.F.gathers[best] };
  // (Water that stands for days is one flood, told by its worst day.)
  if (last !== null && last.what === 'flood' && m.day - last.day <= 2) { if (under > last.size) m.book[m.book.length - 1] = { ...last, day: m.day, at: best, size: under, because, says }; return; }
  m.book.push({ no: m.book.length, day: m.day, what: 'flood', at: best, size: under, because, says });
}
