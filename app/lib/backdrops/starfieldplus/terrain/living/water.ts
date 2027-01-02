/**
 * LIVING: WATER, a day of it. Rain and thaw come down; the ground takes what it can, by what stands on it; the rest runs to the next cell and the next. On a wet day by the hour (a storm by ten minutes), on a quiet one at once. Springs run from the water table between the rains, plants drink, rivers leave their beds.
 * Nothing is made and nothing lost: `tally`.
 */
import { clamp, whole } from '../alive/whole';
import { LIVE, MM, part } from './laws';
import { bedOf, depths, lying, puddles, setDown, stir } from './lying';
import { open, type Maps } from './maps';
import { fallen, type Weather } from './weather';

const M = 65536, AREA = 961;
const share = (m: number, dt: number): number => dt / (dt + m);
/** What a cell takes in an hour (sixteenths of mm), as it is; and as it would be had it never burnt. */
function takes(m: Maps, c: number): [number, number] {
  const { P } = m, t = LIVE.takes; let well = (open(m, c) * t.meadow + m.wood[c] * t.wood + P.stone[c] * t.stone + P.reed[c] * t.reed) / 100;
  if (m.worn[c] > 900) well = Math.min(well, t.worn + (well - t.worn) * 0.5); let now = well;
  if (m.ash[c] > 0 && m.ash[c] < LIVE.healed) { const k = m.ash[c] / LIVE.healed; now = Math.min(well, t.black + (well - t.black) * k * k); }
  return [Math.floor(now * MM), Math.floor(well * MM)];
}
/** What a ground that takes `rate` an hour takes in step `s` of so many seconds: over an hour exactly that. */
export const inStep = (rate: number, dt: number, s: number): number => Math.floor((rate * dt * (s + 1)) / 3600) - Math.floor((rate * dt * s) / 3600);
export function waterDay(m: Maps, w: Weather, T: Int16Array): void {
  const { P, F, run, soil, table, rock, rocks, snow, holds, tally } = m, { order, to, brook, at, over, wide } = F, rain = new Int32Array(M), thaw = new Int32Array(M), cap = new Int32Array(M), well = new Int32Array(M);
  const lee = w.rain > 0 && m.cut.snowWind !== false ? F.shelter(w.wind) : null, push = Math.min(1, Math.max(0, (w.blows - 5) / 75)); let wet = 0, black = false, melting = false;
  /* 1. WHAT COMES DOWN, and as what; what melts: by the day's warmth, so many mm a degree, never a share. */
  for (let c = 0; c < M; c += 1) {
    if (w.rain > 0) { let r = m.falls === null ? w.rain : m.falls.sum[c]; if (r > 0) { if (T[c] < LIVE.snows) { if (lee !== null) r = Math.floor((r * (1000 + (lee[c] - 1000) * push)) / 1000); snow[c] += r; } else { rain[c] = r; wet += r; if (snow[c] > 0) { const t = Math.min(snow[c], part((r * T[c]) / 800, c, m.day + 619)); snow[c] -= t; thaw[c] = t; } } tally.rain += r; } }
    if (snow[c] > 0 && T[c] > 0) { const t = Math.min(snow[c], part((LIVE.melts * MM * T[c]) / 10, c, m.day + 89)); snow[c] -= t; thaw[c] += t; }
    if (thaw[c] > 0) { wet += thaw[c]; melting = true; }
    if (rain[c] + thaw[c] > 0) { [cap[c], well[c]] = takes(m, c); if (m.ash[c] > 0 && cap[c] < well[c]) black = true; }
  }
  /* 2. SPRINGS: a little of the water table, and less but for longer of what the rock holds, at the brook below, the whole day long. */
  const spring = new Float64Array(M);
  for (let c = 0; c < M; c += 1) { const t = Math.min(table[c], part(table[c] / LIVE.springs, c, m.day)), u = Math.min(rock[c], part(rock[c] / LIVE.rock.days, c, m.day + 823)); if (t + u > 0) { table[c] -= t; rock[c] -= u; if (at[c] >= 0) spring[at[c]] += t + u; else tally.gone += t + u; } }
  /* 3. DOWN THE LAND, in steps. */
  const loud = wet > M * 2 * MM, dt = !loud ? 86400 : w.storm !== null ? 300 : 3600, steps = !loud ? 1 : w.storm !== null ? Math.max(w.hours * 12 + 36, Math.round(((m.until ?? 24) - w.from) * 12)) : 30, pour = !loud ? 1 : w.storm !== null ? w.hours * 12 : Math.max(w.hours, melting ? 12 : 1);
  const fell = new Uint16Array(M), through = new Float64Array(M), { skin } = m; if (m.cut.lies !== false) depths(m, 0);
  const lies = m.cut.lies !== false, { pit } = F; const hill = share(31 / LIVE.overland, dt), bed = share(31 / LIVE.brook, dt), { peak, when } = m, runB = m.runB, runM = m.runM; peak.fill(0); m.black.fill(0); m.melt.fill(0);
  const carry = black || melting || m.beyond.some((v) => v > 0); const over1 = new Int32Array(M); let made = 0; const watch = m.hour === null ? null : new Float64Array(M), each = Math.round(3600 / dt) || 1;
  // BEYOND THE EDGE the land is taken to do as this piece does, and its water to be longer on its way; of a storm's rain only so much as lies under storms. What comes in on a quiet day goes on the same day: left standing in its bed it would be a day's water for the next storm's first ten minutes.
  const under = (n: number): number => (w.storm === null ? n : Math.min(n, 2 * M) + (Math.max(0, n - 2 * M) * LIVE.scattered) / 100);
  const beyond = (first: boolean, s: number): void => F.inlets.forEach(([c, n], k) => { const slow = 1.5 * Math.sqrt(n * AREA), all = m.beyond[k] + (first ? Math.floor(base(m) * n) : 0), go = Math.min(all, part(all * share(slow, dt), c, m.day * 307 + s)); m.beyond[k] = all - go; run[c] += go; tally.given += go; });
  for (let s = 0; s < steps; s += 1) {
    made = 0; if (dt === 86400) beyond(true, s); const falls = loud && s < pour ? m.falls : null; if (falls !== null) falls.next(s); const now = s < pour;
    for (let k = 0; k < M; k += 1) {
      const c = order[k], q = to[c], r0 = now ? rain[c] : 0, h0 = now ? thaw[c] : 0; let come = 0, hot = 0;
      if (r0 > 0) { const f = falls === null ? fallen(w, c, (s + 1) / pour) : Math.floor(falls.share[c] * 4096); come = Math.floor((r0 * f) / 4096) - Math.floor((r0 * fell[c]) / 4096); fell[c] = f;
        // (Leaves, litter and the top of the ground get wet first.)
        if ((brook[c] === 0 || wide[c] < LIVE.ground) && come > 0) { const t = Math.min(come, whole(((LIVE.wets[0] * (100 - m.wood[c]) + LIVE.wets[1] * m.wood[c]) * MM) / 100) - skin[c]); if (t > 0) { skin[c] += t; come -= t; } } } if (h0 > 0) { hot = Math.floor((h0 * (s + 1)) / pour) - Math.floor((h0 * s) / pour); come += hot; }
      // (The rain that falls beside a brook goes into the ground there first, like any; only what it can't take runs into the brook. What the brook brings from above goes by.)
      if (brook[c] === 1 && come > 0 && wide[c] < LIVE.ground && holds[c] > 0) { const into = Math.min(come, holds[c] - soil[c], inStep(cap[c] > 0 ? cap[c] : 24 * MM, dt, s)); if (into > 0) { soil[c] += into; come -= into; } }
      const own = spring[c] === 0 ? 0 : Math.floor((spring[c] * (s + 1)) / steps) - Math.floor((spring[c] * s) / steps); let all = run[c] + come + own;
      // (What lies over a bed goes down it, as far as the bed can carry more.)
      const most1 = brook[c] === 0 ? 0 : m.usual[c] > 0 && P.deep[c] !== 255 ? Math.ceil((m.usual[c] * dt) / 1000) : 1e300; if (lies && most1 > all && m.pond[c] > 0) { const t = Math.min(m.pond[c], most1 - all); m.pond[c] -= t; all += t; if (t > 0) stir(m, c); }
      if (all === 0) continue; let b = runB[c], h = runM[c] + hot;
      if (brook[c] === 0) {
        const room = holds[c] - soil[c], can = cap[c] > 0 ? cap[c] : 24 * MM, most = inStep(can, dt, s), into = Math.min(all, room, most); made += come > into ? come - into : 0;
        // (What a ground that never burnt would have taken of it, and this one didn't: the black ground's own share.)
        if (well[c] > cap[c] && cap[c] > 0) { const had = Math.min(all, room, inStep(well[c], dt, s)); b += Math.max(0, Math.min(all - into, had - into)); }
        if (into > 0) { soil[c] += into; const left = all - into; if (b > left) b = left; h = Math.floor((h * left) / all); all = left; }
        if (all === 0) { run[c] = 0; runB[c] = 0; runM[c] = 0; continue; }
      } else made += come;
      let go = dt === 86400 ? all : Math.max(1, Math.floor(all * (brook[c] === 1 ? bed : hill)));
      // A BED carries so much and no more: what it made itself for, the middling year's greatest. What it can't carry it holds to its banks, and the rest goes over them.
      const wants = go; /* (Its bed learns from what would run, not from what gets through: else it would shrink year by year.) */ if (lies && brook[c] === 1) go = Math.min(go, most1);
      let rest = all - go; if (lies && brook[c] === 1 && m.usual[c] > 0 && P.deep[c] !== 255 && rest > 0) { const full = bedOf(m, c); if (rest > full) { setDown(m, c, rest - full); rest = full; } } run[c] = rest; if (brook[c] === 0) over1[c] += go;
      let bo = 0, ho = 0; if (carry) { if (b > all) b = all; if (h > all) h = all; bo = Math.floor((b * go) / all); ho = Math.floor((h * go) / all); runB[c] = b - bo; runM[c] = h - ho; }
      if (brook[c] === 1) { through[c] += go; const f = (wants * 1000) / dt; if (watch !== null) watch[c] = f; if (f > peak[c]) { peak[c] = f; when[c] = Math.min(255, loud ? whole(((w.rain > 0 ? w.from : 9) * 3600 + s * dt) / 3600) : 12); m.black[c] = whole((bo * 100) / go); m.melt[c] = whole((ho * 100) / go); } }
      if (q >= 0 && lies && pit[q] === 1 && brook[q] === 0) setDown(m, q, go); /* (A hollow catches it.) */ else if (q >= 0) { run[q] += go; if (carry) { runB[q] += bo; runM[q] += ho; } } else tally.gone += go;
    }
    if (lies && m.wakes.length > 0) { lying(m, dt === 86400 ? 2160 : dt / 10, loud ? cap : null, m.day * 977 + s * 30); depths(m, dt === 86400 ? 360 : dt / 60); }
    if (watch !== null && loud && m.hour !== null) m.hour((w.rain > 0 ? w.from : 9) + (s + 1) / each, watch);
    F.inlets.forEach(([, n], k) => { m.beyond[k] += Math.floor((made / M) * under(n)); }); if (dt !== 86400) beyond(s === 0, s);
  }
  /* 4. THE GROUND: what is too much sinks to the water table; what stands on it drinks. Beside a brook that runs the roots reach its water. */
  for (let c = 0; c < M; c += 1) {
    const room = holds[c]; if (room === 0) continue; let s = soil[c]; const keep = Math.floor((room * LIVE.keeps) / 100);
    if (s > keep) { const t = Math.min(s - keep, part(((s - keep) * LIVE.sinks) / 100, c, m.day + 211)); s -= t; table[c] += t; }
    else if (over[c] < 12 && (brook[c] === 0 || wide[c] < LIVE.ground)) { const t = Math.min(keep - s, 6 * MM, table[c]); if (t > 0) { table[c] -= t; s += t; } }
    if (T[c] > 0 && snow[c] === 0) { const g = open(m, c), leaf = m.wood[c] * 1.1 + (g * (0.35 + 0.65 * Math.min(1, m.green[c] / 2000))) + P.reed[c] * 1.1 + P.stone[c] * 0.3, can = Math.min(1, s / (0.5 * room)), e = Math.min(s, part((LIVE.drinks * T[c] * w.light * leaf * can) / 12000, c, m.day + 433)); s -= e; tally.drunk += e; }
    soil[c] = s;
    // (Into the rock below, as fast as its cracks let it and as far as it has room over its brook.)
    const down = Math.min(table[c], rocks[c] - rock[c], LIVE.rock.takes * MM); if (down > 0) { table[c] -= down; rock[c] += down; }
  }
  for (let c = 0; c < M; c += 1) { if (skin[c] === 0) continue; const t = Math.min(skin[c], Math.max(MM >> 2, Math.floor((LIVE.drinks * Math.max(0, T[c]) * w.light) / 120))); skin[c] -= t; tally.drunk += t; }
  if (lies) puddles(m, T, w.light); scour(m, over1); rivers(m, through);
}
/** What a middling cell's springs give a day (sixteenths of mm), for the land beyond. */
function base(m: Maps): number { let s = 0, n = 0; for (let c = 5; c < M; c += 97) if (m.holds[c] > 0) { s += m.table[c] / LIVE.springs + m.rock[c] / LIVE.rock.days; n += 1; } return n === 0 ? 0 : s / n; }

/** GROUND: water that runs over bare, black or trodden ground takes some of it along; where a river stands over its banks it lays some of that down. */
export function scour(m: Maps, ran: Int32Array): void {
  const { P, F, earth, tally } = m, mud = new Int32Array(M); let any = false;
  for (let c = 0; c < M; c += 1) { if (ran[c] < 2 * MM || m.holds[c] === 0) continue; const g = m.green[c] + m.straw[c], bare = m.ash[c] > 0 && m.ash[c] < 500 ? 0.02 : m.worn[c] > 900 ? 0.02 : P.stone[c] > 60 ? 0.0002 : g < 400 && open(m, c) > 50 ? 0.01 : 0.0004; const e = Math.min(6 * MM, part(Math.min(ran[c], 400 * MM) * bare * (Math.min(60, P.steep[c]) / 30), c, m.day + 727)); if (e > 0 && F.at[c] >= 0) { mud[F.at[c]] += e; earth[c] -= e; tally.worn += e; any = true; } }
  if (!any) { m.mud.fill(0); return; }
  for (const c of F.order) if (mud[c] > 0 && F.brook[c] === 1 && F.to[c] >= 0) mud[F.to[c]] += mud[c]; m.mud.set(mud);
}
/** RIVERS: what runs at its most, against the bed the river has made itself (the middling year's greatest). Over that it stands on the land beside it as high as that much water must. */
export function rivers(m: Maps, through: Float64Array): void {
  const { F, peak, most, flood, earth, rich, tally } = m; for (let c = 0; c < M; c += 1) { if (F.brook[c] === 0) continue; if (peak[c] > most[c]) most[c] = peak[c]; if (peak[c] < m.least[c]) m.least[c] = peak[c]; }
  // SILT: what the brook had in it that day for each drop, as deep as the water stood there, and the more of it the longer it stood still (fine silt needs some three hours to come down through a few decimetres).
  if (m.cut.lies === false) { const many = banks(m, peak, flood); for (let c = 0; c < M; c += 1) { if (flood[c] === 0) continue; const b = F.at[c], lay = Math.min(20 * MM, Math.floor((m.mud[b] * 0.02) / many[b])); if (lay > 0) { earth[c] += lay; rich[c] = Math.min(400, rich[c] + lay); tally.laid += lay; } } return; }
  const falls = (c: number): number => { const b = F.at[c]; return flood[c] === 0 || b < 0 || m.mud[b] <= 0 || through[b] <= 0 ? 0 : (Math.min(0.1, m.mud[b] / through[b]) * flood[c] * 100 * MM * m.stood[c]) / (m.stood[c] + 180); };
  const wants = new Float64Array(M); for (let c = 0; c < M; c += 1) { const v = falls(c); if (v > 0) wants[F.at[c]] += v; }
  for (let c = 0; c < M; c += 1) { const v = falls(c); if (v === 0) continue; const b = F.at[c], lay = Math.min(20 * MM, part(wants[b] > m.mud[b] * 0.5 ? (v * m.mud[b] * 0.5) / wants[b] : v, c, m.day + 149)); if (lay > 0) { earth[c] += lay; rich[c] = Math.min(400, rich[c] + lay); tally.laid += lay; } }
}
/** Where water stands beside its bed when so much runs (`flow`, as `peak` counts it): into `flood`, decimetres. Gives back how many cells each brook has covered. */
export function banks(m: Maps, flow: Float64Array, flood: Uint8Array): Int32Array {
  const { F, usual } = m, peak = flow, rise = new Int16Array(M); flood.fill(0);
  for (let c = 0; c < M; c += 1) { if (F.brook[c] === 0) continue; if (usual[c] > 0 && peak[c] > usual[c]) { const x = peak[c] / usual[c]; rise[c] = whole(F.bank[c] * (root(x) - 1)); } }
  // (It covers no more land than it has water for: three hours of what is more than the bed holds.)
  const many = new Int32Array(M), wants = new Float64Array(M); for (let c = 0; c < M; c += 1) { const b = F.at[c]; if (b >= 0 && rise[b] > 0 && F.brook[c] === 0 && rise[b] > F.over[c]) wants[b] += (rise[b] - F.over[c]) * 100 * MM; }
  for (let c = 0; c < M; c += 1) if (wants[c] > 0) { const has = ((peak[c] - usual[c]) / 1000) * 10800; if (has < wants[c]) rise[c] = Math.floor(rise[c] * Math.sqrt(has / wants[c])); }
  for (let c = 0; c < M; c += 1) { const b = F.at[c]; if (b < 0 || rise[b] === 0 || m.P.deep[c] === 255 || F.brook[c] === 1) continue; const up = rise[b] - F.over[c]; if (up > 0) { flood[c] = clamp(up, 1, 255); many[b] += 1; } }
  return many;
}
/** x to the 0.6: how deep water stands goes so with how much of it runs (Manning's law for a wide bed). By two square roots and a correction, the same in every browser; good to 1 in 100 up to thirty times. */
export function root(x: number): number { const a = Math.sqrt(x), b = Math.sqrt(a), c = Math.sqrt(b), d = Math.sqrt(c), e = Math.sqrt(d), f = Math.sqrt(e), g = Math.sqrt(f), h = Math.sqrt(g); /* 1/2 + 1/16 + 1/32 + 1/256 = 0.598 */ return a * d * e * h; }
