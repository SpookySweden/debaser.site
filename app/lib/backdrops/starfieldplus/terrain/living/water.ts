/**
 * LIVING: WATER, a day of it. Rain and thaw come down; the ground takes what it can, by what stands on it; the rest runs to the next cell and the next. On a wet day by the hour (a storm by ten minutes), on a quiet one at once. Springs run from the water table between the rains, plants drink, rivers leave their beds.
 * Nothing is made and nothing lost: `tally`.
 */
import { clamp, whole } from '../alive/whole';
import { LIVE, MM } from './laws';
import { bedOf, depths, lying, puddles, setDown } from './lying';
import { open, type Maps } from './maps';
import { inStorm, type Weather } from './weather';

const M = 65536, AREA = 961;
const share = (m: number, dt: number): number => dt / (dt + m);
/** What a cell takes in an hour (sixteenths of mm), as it is; and as it would be had it never burnt. */
function takes(m: Maps, c: number): [number, number] {
  const { P } = m, t = LIVE.takes; let well = (open(m, c) * t.meadow + m.wood[c] * t.wood + P.stone[c] * t.stone + P.reed[c] * t.reed) / 100;
  if (m.worn[c] > 900) well = Math.min(well, t.worn + (well - t.worn) * 0.5); let now = well;
  if (m.ash[c] > 0 && m.ash[c] < LIVE.healed) { const k = m.ash[c] / LIVE.healed; now = Math.min(well, t.black + (well - t.black) * k * k); }
  return [Math.floor(now * MM), Math.floor(well * MM)];
}
export function waterDay(m: Maps, w: Weather, T: Int16Array): void {
  const { P, F, run, soil, table, snow, holds, tally } = m, { order, to, brook, at, over, wide } = F, rain = new Int32Array(M), thaw = new Int32Array(M), cap = new Int32Array(M), well = new Int32Array(M);
  const lee = w.rain > 0 && m.cut.snowWind !== false ? F.shelter(w.wind) : null, push = Math.min(1, Math.max(0, (w.blows - 5) / 75)); let wet = 0, black = false, melting = false;
  /* 1. WHAT COMES DOWN, and as what; what melts: by the day's warmth, so many mm a degree, never a share. */
  for (let c = 0; c < M; c += 1) {
    if (w.rain > 0) { let r = w.storm === null ? w.rain : whole((w.rain * 2 * inStorm(w.storm, c)) / 256); if (r > 0) { if (T[c] < LIVE.snows) { if (lee !== null) r = Math.floor((r * (1000 + (lee[c] - 1000) * push)) / 1000); snow[c] += r; } else { rain[c] = r; wet += r; if (snow[c] > 0) { const t = Math.min(snow[c], Math.floor((r * T[c]) / 800)); snow[c] -= t; thaw[c] = t; } } tally.rain += r; } }
    if (snow[c] > 0 && T[c] > 0) { const t = Math.min(snow[c], Math.floor((LIVE.melts * MM * T[c]) / 10)); snow[c] -= t; thaw[c] += t; }
    if (thaw[c] > 0) { wet += thaw[c]; melting = true; }
    if (rain[c] + thaw[c] > 0) { [cap[c], well[c]] = takes(m, c); if (m.ash[c] > 0 && cap[c] < well[c]) black = true; }
  }
  /* 2. SPRINGS: a little of the water table, at the brook below. */
  for (let c = 0; c < M; c += 1) { const t = Math.floor(table[c] / LIVE.springs); if (t > 0) { table[c] -= t; if (at[c] >= 0) run[at[c]] += t; else tally.gone += t; } }
  /* 3. DOWN THE LAND, in steps. */
  const loud = wet > M * 2 * MM, dt = !loud ? 86400 : w.storm !== null ? 600 : 3600, steps = !loud ? 1 : w.storm !== null ? w.hours * 6 + 48 : 30, pour = !loud ? 1 : w.storm !== null ? w.hours * 6 : Math.max(w.hours, melting ? 12 : 1);
  const lies = m.cut.lies !== false, { pit } = F; const hill = share(31 / LIVE.overland, dt), bed = share(31 / LIVE.brook, dt), { peak, when } = m, runB = m.runB, runM = m.runM; peak.fill(0); m.black.fill(0); m.melt.fill(0);
  const carry = black || melting || m.beyond.some((v) => v > 0); const over1 = new Int32Array(M); let made = 0; const watch = m.hour === null ? null : new Float64Array(M), each = Math.round(3600 / dt) || 1;
  for (let s = 0; s < steps; s += 1) {
    made = 0; const now = s < pour;
    for (let k = 0; k < M; k += 1) {
      const c = order[k], q = to[c], r0 = now ? rain[c] : 0, h0 = now ? thaw[c] : 0; let come = 0, hot = 0;
      if (r0 > 0) come = Math.floor((r0 * (s + 1)) / pour) - Math.floor((r0 * s) / pour); if (h0 > 0) { hot = Math.floor((h0 * (s + 1)) / pour) - Math.floor((h0 * s) / pour); come += hot; }
      let all = run[c] + come; if (all === 0) continue; let b = runB[c], h = runM[c] + hot;
      if (brook[c] === 0) {
        const room = holds[c] - soil[c], can = cap[c] > 0 ? cap[c] : 24 * MM, most = Math.max(1, Math.floor((can * dt) / 3600)), into = Math.min(all, room, most); made += come > into ? come - into : 0;
        // (What a ground that never burnt would have taken of it, and this one didn't: the black ground's own share.)
        if (well[c] > cap[c] && cap[c] > 0) { const had = Math.min(all, room, Math.max(1, Math.floor((well[c] * dt) / 3600))); b += Math.min(all - into, had - into); }
        if (into > 0) { soil[c] += into; const left = all - into; if (b > left) b = left; h = Math.floor((h * left) / all); all = left; }
        if (all === 0) { run[c] = 0; runB[c] = 0; runM[c] = 0; continue; }
      } else made += come;
      let go = dt === 86400 ? all : Math.max(1, Math.floor(all * (brook[c] === 1 ? bed : hill)));
      // A BED carries so much and no more: what it made itself for, the middling year's greatest. What it can't carry it holds to its banks, and the rest goes over them.
      if (lies && brook[c] === 1 && m.usual[c] > 0 && P.deep[c] !== 255) go = Math.min(go, Math.ceil((m.usual[c] * dt) / 1000));
      let rest = all - go; if (lies && brook[c] === 1 && m.usual[c] > 0 && P.deep[c] !== 255 && rest > 0) { const full = bedOf(m, c); if (rest > full) { setDown(m, c, rest - full); rest = full; } } run[c] = rest; if (brook[c] === 0) over1[c] += go;
      let bo = 0, ho = 0; if (carry) { if (b > all) b = all; if (h > all) h = all; bo = Math.floor((b * go) / all); ho = Math.floor((h * go) / all); runB[c] = b - bo; runM[c] = h - ho; }
      if (brook[c] === 1) { const f = (go * 1000) / dt; if (watch !== null) watch[c] = f; if (f > peak[c]) { peak[c] = f; when[c] = Math.min(255, loud ? whole(((w.rain > 0 ? w.from : 9) * 3600 + s * dt) / 3600) : 12); m.black[c] = whole((bo * 100) / go); m.melt[c] = whole((ho * 100) / go); } }
      if (q >= 0 && lies && pit[q] === 1 && brook[q] === 0) setDown(m, q, go); /* (A hollow catches it.) */ else if (q >= 0) { run[q] += go; if (carry) { runB[q] += bo; runM[q] += ho; } } else tally.gone += go;
    }
    if (watch !== null && loud && m.hour !== null) m.hour((w.rain > 0 ? w.from : 9) + (s + 1) / each, watch);
    if (lies && m.wakes.length > 0) lying(m, dt === 86400 ? 2160 : dt / 10, loud ? cap : null);
    // BEYOND THE EDGE the land is taken to do as this piece does, and its water to be longer on its way.
    F.inlets.forEach(([c, n], k) => { const slow = 1.5 * Math.sqrt(n * AREA) , all = m.beyond[k] + Math.floor((made / M) * n) + (s === 0 ? Math.floor((base(m) * n)) : 0), go = Math.floor(all * share(slow, dt)); m.beyond[k] = all - go; run[c] += go; tally.given += go; });
  }
  /* 4. THE GROUND: what is too much sinks to the water table; what stands on it drinks. Beside a brook that runs the roots reach its water. */
  for (let c = 0; c < M; c += 1) {
    const room = holds[c]; if (room === 0) continue; let s = soil[c]; const keep = Math.floor((room * LIVE.keeps) / 100);
    if (s > keep) { const t = Math.floor(((s - keep) * LIVE.sinks) / 100); s -= t; table[c] += t; }
    else if (over[c] < 12 && brook[c] === 0) { const t = Math.min(keep - s, 6 * MM, table[c]); if (t > 0) { table[c] -= t; s += t; } }
    if (T[c] > 0 && snow[c] === 0) { const g = open(m, c), leaf = m.wood[c] * 1.1 + (g * (0.35 + 0.65 * Math.min(1, m.green[c] / 2000))) + P.reed[c] * 1.1 + P.stone[c] * 0.3, can = Math.min(1, s / (0.5 * room)), e = Math.min(s, Math.floor((LIVE.drinks * T[c] * w.light * leaf * can) / 12000)); s -= e; tally.drunk += e; }
    soil[c] = s;
  }
  if (lies) puddles(m, T, w.light); scour(m, over1); rivers(m);
}
/** What a middling cell's springs give a day (sixteenths of mm), for the land beyond. */
function base(m: Maps): number { let s = 0, n = 0; for (let c = 5; c < M; c += 97) if (m.holds[c] > 0) { s += m.table[c]; n += 1; } return n === 0 ? 0 : s / n / LIVE.springs; }

/** GROUND: water that runs over bare, black or trodden ground takes some of it along; where a river stands over its banks it lays some of that down. */
function scour(m: Maps, ran: Int32Array): void {
  const { P, F, earth, tally } = m, mud = new Int32Array(M); let any = false;
  for (let c = 0; c < M; c += 1) { if (ran[c] < 2 * MM || m.holds[c] === 0) continue; const g = m.green[c] + m.straw[c], bare = m.ash[c] > 0 && m.ash[c] < 500 ? 0.02 : m.worn[c] > 900 ? 0.02 : P.stone[c] > 60 ? 0.0002 : g < 400 && open(m, c) > 50 ? 0.01 : 0.0004; const e = Math.min(6 * MM, Math.floor(Math.min(ran[c], 400 * MM) * bare * (Math.min(60, P.steep[c]) / 30))); if (e > 0 && F.at[c] >= 0) { mud[F.at[c]] += e; earth[c] -= e; tally.worn += e; any = true; } }
  if (!any) { m.mud.fill(0); return; }
  for (const c of F.order) if (mud[c] > 0 && F.brook[c] === 1 && F.to[c] >= 0) mud[F.to[c]] += mud[c]; m.mud.set(mud);
}
/** RIVERS: what runs at its most, against the bed the river has made itself (the middling year's greatest). Over that it stands on the land beside it as high as that much water must. */
function rivers(m: Maps): void {
  const { F, peak, most, flood, earth, rich, tally } = m; for (let c = 0; c < M; c += 1) { if (F.brook[c] === 0) continue; if (peak[c] > most[c]) most[c] = peak[c]; if (peak[c] < m.least[c]) m.least[c] = peak[c]; }
  const many = m.cut.lies === false ? banks(m, peak, flood) : new Int32Array(M); if (m.cut.lies !== false) { depths(m); for (let c = 0; c < M; c += 1) if (flood[c] > 0 && F.at[c] >= 0) many[F.at[c]] += 1; }
  for (let c = 0; c < M; c += 1) { if (flood[c] === 0) continue; const b = F.at[c], lay = Math.min(20 * MM, Math.floor((m.mud[b] * 0.02) / many[b])); if (lay > 0) { earth[c] += lay; rich[c] = Math.min(400, rich[c] + lay); tally.laid += lay; } }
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
