/**
 * LIVING: THE ORDER OF A DAY: sky, warmth, water (with snow, loose ground and rivers), fire, green, herds, the book. Always this order; each reads the maps as they then stand, and what comes back upon the earlier ones does so tomorrow.
 */
import { whole } from '../alive/whole';
import { fireDay } from './fire';
import { greenDay } from './green';
import { herdsDay } from './herds';
import { neighboursDay } from './neighbours';
import { LIVE, MM } from './laws';
import type { Line, Maps } from './maps';
import { waterDay } from './water';
import { fallsOf } from './gusts';
import { YEAR, weatherOf, type Weather } from './weather';

const T = new Int16Array(65536), lives = new WeakMap<Maps, Map<number, Line>>();
/** One day on. What the sky did. */
export function nextDay(m: Maps): Weather {
  const w = weatherOf(m.P, m.sky, m.day); let live = lives.get(m); if (live === undefined) { live = new Map(); lives.set(m, live); } m.falls = w.storm === null || w.rain <= 0 ? null : fallsOf(w);
  for (let c = 0; c < 65536; c += 1) { T[c] = w.warm + m.off[c]; m.wetted[c] = m.falls === null ? 0 : m.falls.sum[c]; }
  waterDay(m, w, T); floods(m); drought(m); fireDay(m, w, live); greenDay(m, w, T); if (m.near.length > 0) neighboursDay(m); if (m.herds.length > 0) herdsDay(m, T); m.falls = null;
  m.day += 1; if (m.day % YEAR === 0) { m.years.push(m.most.slice()); if (m.years.length > LIVE.years) m.years.shift(); m.most.fill(0); m.lasts.set(m.least); m.least.fill(1e12); if (m.years.length < LIVE.years) return w; for (let c = 0; c < 65536; c += 1) { if (m.F.brook[c] === 0) continue; const v = m.years.map((y) => y[c]).sort((a, b) => a - b); m.usual[c] = v[LIVE.years >> 1]; } usualOf(m); }
  return w;
}
/** (A brook on which no storm fell in those years has made its bed in the years before them: none is narrower than the valley's brooks are for as much land.) */
/** A flood's height grows with the land it comes from by the power of three quarters: never does all of a great one's land give its most at once. */
const power = (n: number): number => { const a = Math.sqrt(n); return a * Math.sqrt(a); };
function usualOf(m: Maps): void { const by: number[] = []; for (let c = 0; c < 65536; c += 7) if (m.F.brook[c] === 1 && m.holds[c] > 0) by.push(m.usual[c] / power(m.F.gathers[c])); by.sort((a, b) => a - b); const mid = by[by.length >> 1] ?? 0; for (let c = 0; c < 65536; c += 1) if (m.F.brook[c] === 1) m.usual[c] = Math.max(m.usual[c], mid * power(m.F.gathers[c]), 1); }
/** A DRY TIME is on when the meadows' ground holds under a third of what it can for three weeks; it is over when that is half again. */
function drought(m: Maps): void {
  let s = 0, n = 0; for (let c = 3; c < 65536; c += 53) if (m.P.meadow[c] > 50 && m.holds[c] > 0) { s += m.soil[c] / m.holds[c]; n += 1; } const has = n === 0 ? 1 : s / n; m.dryDays = has < 0.33 ? m.dryDays + 1 : has > 0.5 ? 0 : m.dryDays;
  if (m.dry < 0 && m.dryDays >= 21) { m.dry = m.book.length; m.book.push({ no: m.dry, day: m.day, what: 'dry', at: -1, size: m.dryDays, because: [], says: { holds: whole(has * 100) } }); }
  else if (m.dry >= 0) { if (has > 0.5) m.dry = -1; else m.book[m.dry].size = m.dryDays; }
}
/** A FLOOD is written down when land is under water: where it ran highest, and whose water it was, for water from black ground and from melting is told apart all the way down. */
function floods(m: Maps): void {
  // (Where most water stood, in squares of 500 m, and there the greatest brook: not the one that rose the most, which is always some rill.)
  let under = 0, volume = 0, best = -1; const fires = new Map<number, number>(), squares = new Float64Array(256), lies = m.cut.lies !== false; for (let c = 0; c < 65536; c += 1) { const d = m.flood[c] - m.lay[c]; if (d > 0) { under += 1; volume += d; squares[(c >> 12) * 16 + ((c & 255) >> 4)] += d; } }
  let most = 0; for (let k = 1; k < 256; k += 1) if (squares[k] > squares[most]) most = k; for (let c = 0; c < 65536; c += 1) if ((c >> 12) * 16 + ((c & 255) >> 4) === most && m.flood[c] > m.lay[c] && m.F.at[c] >= 0 && (best < 0 || m.F.gathers[m.F.at[c]] > m.F.gathers[best])) best = m.F.at[c]; if (best < 0) return;
  if (under < 40) return; const last = m.book.length > 0 ? m.book[m.book.length - 1] : null, of = (A: Uint8Array): number => { let s = 0; for (let c = 0; c < 65536; c += 1) { const d = m.flood[c] - m.lay[c]; if (d > 0 && m.F.at[c] >= 0) s += d * A[m.F.at[c]]; } return whole(s / volume); }, b = lies ? of(m.black) : m.black[best], h = lies ? of(m.melt) : m.melt[best]; // (Of all the water that stood, as much as its brooks told.)
  if (b >= 5) for (let c = 0; c < 65536; c += 1) if (m.ash[c] > 0 && m.ash[c] < LIVE.healed && m.burntBy[c] >= 0) { let q = c, n = 0; while (q >= 0 && q !== best && n < 900) { q = m.F.to[q]; n += 1; } if (q === best) fires.set(m.burntBy[c], (fires.get(m.burntBy[c]) ?? 0) + 1); }
  let all = 0; for (const v of fires.values()) all += v; const because = [...fires].map(([no, v]) => [no, whole((b * v) / all)] as const).filter((v) => v[1] >= 5);
  const says = { volume: whole((volume * m.P.area) / 10000), times: whole((m.peak[best] * 100) / m.usual[best]), hour: m.when[best], black: b, melt: h, flow: whole((m.peak[best] * m.P.area) / (MM * 1000) / 1000), gathers: m.F.gathers[best] };
  // (Water that stands for days is one flood, told by its worst day.)
  if (last !== null && last.what === 'flood' && m.day - last.day <= 2) { if (under > last.size) m.book[m.book.length - 1] = { ...last, day: m.day, at: best, size: under, because, says }; return; }
  m.book.push({ no: m.book.length, day: m.day, what: 'flood', at: best, size: under, because, says });
}
