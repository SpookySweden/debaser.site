// WHICH WORLD A UNIVERSE'S PREPARED ONE IS, AND WHERE ONE LANDS ON IT (BRIEF.md, step 1, point 1): node Temp/land-for-all/choose.cjs <n> [--minutes 60|10] into out/chosen/<minutes>-<n>.json
// 1. The living worlds of the twenty galaxies nearest to where the page opens. 2. The thirty of them whose sun shines the longest (by three minutes of sixty; among those the whitest light, for a red sun leaves green and blue dark). 3. Some hundred river stretches of each, by COUNTRY's land alone.
// 4. On the best eight a bank, by the bench's rule, and what is in sight from it. A stretch with a top 2.5 degrees over the middle of the skyline goes before any without. Ties by seed. LAND_HANDS: how many helpers (2).
const fs = require('node:fs'), path = require('node:path'), { fork } = require('node:child_process'), K = require('./sky.cjs'), OUT = path.join(__dirname, 'out', 'chosen'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const HANDS = +(process.env.LAND_HANDS ?? 2), LOW = Math.sin((-6 * Math.PI) / 180), DAY = Math.sin((3 * Math.PI) / 180), THIRTY = 30, BEST = 8, MOUNTAINS = 2.5;
/** Seconds that a flight there, a fall and a look round take: so long at the least a chosen world's sun has to shine, or in a universe of ten minutes one would be put out in the middle of it. */
const VISIT = 150;
/** The thirty, each with what its World is made from and when its sun shines (shares of the universe). */
function pool(n, minutes = 60) {
  const all = K.galaxiesOf(n).flatMap((g) => K.worldsOf(g).map((w) => ({ g, w, long: w.day[1] - w.day[0] }))).filter((a) => a.long * minutes * 60 >= VISIT), best = Math.max(...all.map((a) => a.long));
  return all.sort((a, b) => Math.floor((best - a.long) / 0.05) - Math.floor((best - b.long) / 0.05) || b.w.sun.heat - a.w.sun.heat || a.w.seed - b.w.seed || a.g.seed - b.g.seed).slice(0, THIRTY);
}
/** The sun's ways over a world while it shines, some 300 moments. */
function suns(g, w, minutes) { const [a, b] = w.day.map((f) => f * minutes * 60), out = []; for (let k = 0; k < 300; k += 1) out.push(K.sunAt(g, w, a + ((b - a) * (k + 0.5)) / 300)); return out; }
/** How much of that time it is day at a place (the sun 3 degrees up), and how much it isn't dark (no lower than 6 under). */
const lightAt = (ways, q) => { let day = 0, dim = 0; for (const s of ways) { const d = s[0] * q[0] + s[1] * q[1] + s[2] * q[2]; if (d > DAY) day += 1; if (d > LOW) dim += 1; } return { day: day / ways.length, dim: dim / ways.length }; };
const lit = (ways) => (q) => { const l = lightAt(ways, q); return l.dim >= 0.52 && l.day >= 0.42 ? l.day : 0; };
const key = (o) => `${o.g.seed}/${o.w.system}/${o.w.planet}`;
function cheap(o, minutes) { const Q = require('./land.cjs'), l = Q.lib(), { w, land } = Q.begin(K.madeOf(o.w)), ways = suns(o.g, o.w, minutes), s = Q.stretches(l, land, w, { light: lit(ways) }); return { many: s.length, mountains: s.filter((v) => v.top >= MOUNTAINS).length, best: s.slice(0, 60).map(({ q, top, day }) => ({ q, top, day })) }; }
function dear(o, minutes, best) {
  const Q = require('./land.cjs'), l = Q.lib(), { land } = Q.begin(K.madeOf(o.w)), ways = suns(o.g, o.w, minutes), tried = [], out = [];
  // (River stretches sixty kilometres and more from one another, till four banks are found that nothing speaks against.)
  for (const v of best) { if (tried.length >= 8 || out.length >= 4) break; if (tried.some((t) => Q.dot(t, v.q) > Math.cos(60 / 6371))) continue; tried.push(v.q); for (const b of Q.bank(l, land, v.q, { tries: 5 })) out.push(b); }
  // (What is in sight from the bank itself is asked only of the best few: it costs most.)
  out.sort((a, b) => b.mark - a.mark); for (const b of out.slice(0, 3)) { const s = Q.sight(l, land, b), t = lightAt(ways, b.at), seen = Math.min(1, Math.max(0, s.top - s.middle) / 5) + (s.far >= 8000 ? 0.5 : 0); Object.assign(b, { sight: s, day: t.day, dim: t.dim, seen, all: b.mark + seen + 2 * (t.day - 0.5) + (b.top >= MOUNTAINS ? 1 : 0) }); }
  return out.filter((b) => b.all !== undefined && b.dim >= 0.5).sort((a, b) => b.all - a.all)[0] ?? null;
}
/** Jobs dealt to the helpers one by one. */
async function crew(n, minutes, jobs) {
  const got = new Array(jobs.length); let next = 0; await Promise.all(Array.from({ length: Math.min(HANDS, jobs.length) }, () => new Promise((ok, no) => { const c = fork(__filename, [String(n), '--minutes', String(minutes), '--hand']); let at = -1; const go = () => { if (next >= jobs.length) { c.removeAllListeners('exit'); c.kill(); ok(); return; } at = next; next += 1; c.send(jobs[at]); }; c.on('message', (m) => { if (m === 'ready') return go(); if (m.wrong) console.log('  ', jobs[at].key, 'could not be looked through:', m.wrong); got[at] = m.wrong ? null : m; go(); }); c.on('exit', (e) => no(new Error(`a helper ended with ${e}`))); }))); return got;
}
async function choose(n, minutes = 60, { say = console.log } = {}) {
  const t0 = Date.now(), at = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`, list = pool(n, minutes); say(`universe ${n} of ${minutes} minutes: ${list.length} worlds with the longest days, ${(list[0].long * minutes).toFixed(1)} to ${(Math.min(...list.map((o) => o.long)) * minutes).toFixed(1)} min of sun`, at());
  const first = await crew(n, minutes, list.map((o) => ({ do: 'cheap', key: key(o) }))), marked = list.map((o, k) => ({ o, c: first[k] })).filter((v) => v.c && v.c.best.length > 0).sort((a, b) => (b.c.best[0].top >= MOUNTAINS) - (a.c.best[0].top >= MOUNTAINS) || Math.min(5, b.c.best[0].top) * b.c.best[0].day - Math.min(5, a.c.best[0].top) * a.c.best[0].day || a.o.w.seed - b.o.w.seed);
  for (const { o, c } of marked.slice(0, BEST)) say(`  ${key(o)} ${o.w.kind}: ${c.many} river stretches, ${c.mountains} with mountains, the best ${c.best[0].top.toFixed(1)} degrees over the middle, day ${(c.best[0].day * 100).toFixed(0)} in 100`);
  say('  looked through', at()); const top = marked.slice(0, BEST), second = await crew(n, minutes, top.map(({ o, c }) => ({ do: 'dear', key: key(o), best: c.best }))), ends = top.map(({ o, c }, k) => ({ o, c, b: second[k] })).filter((v) => v.b).sort((a, b) => b.b.all - a.b.all || a.o.w.seed - b.o.w.seed);
  for (const { o, b } of ends) say(`  ${key(o)} ${o.w.kind}: mark ${b.all.toFixed(2)} (skyline ${b.top.toFixed(1)}, from the bank a top of ${b.sight.top} over ${b.sight.middle} degrees, sight to ${(b.sight.far / 1000).toFixed(0)} km, day ${(b.day * 100).toFixed(0)}, not dark ${(b.dim * 100).toFixed(0)} in 100, river ${(b.half * 2).toFixed(0)} m, bank ${(b.height - b.level).toFixed(1)} m over it, ${b.height.toFixed(0)} m up)`);
  if (ends.length === 0) throw new Error(`no landing in universe ${n}`); say('  chosen', at());
  const told = ends.map(({ o, b, c }) => ({ n, minutes, patch: o.g.patch, galaxy: o.g.seed, system: o.w.system, planet: o.w.planet, id: o.w.seed, kind: o.w.kind, shines: o.w.day, made: K.madeOf(o.w), thick: o.w.thick, water: o.w.water, land: { at: b.at, height: b.height, river: b.river, water: b.water, half: b.half, level: b.level, yaw: b.yaw }, marks: { mark: b.all, skyline: b.top, sight: b.sight, day: b.day, dim: b.dim, stretches: c.many, mountains: c.mountains }, ms: Date.now() - t0 }));
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, `${minutes}-${n}.json`), JSON.stringify(told[0], null, 1));
  // (All that hold the rules, the best first, as one line and as one file: day.cjs deals a day's worlds out of them.)
  const all8 = JSON.stringify({ ranked: 1, minutes, n, worlds: told.map((c) => ({ ...c, marks: { ...c.marks, sight: undefined } })) }), dir = path.join(__dirname, 'out', 'ranked'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `${minutes}-${n}.json`), all8); say(`RANKED ${all8}`); return told[0];
}
/** What the day has dealt this universe (day.cjs), else what was kept, else chosen now. (The bench reads it from OUT, so there it lies too.) */
const chosen = async (n, minutes) => { const f = path.join(OUT, `${minutes}-${n}.json`), g = require('./day.cjs').given(n, minutes); if (g) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(f, JSON.stringify(g, null, 1)); return g; } return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : choose(n, minutes); };
module.exports = { choose, chosen, pool, suns, lightAt, OUT, opt };
if (process.argv.includes('--hand')) { const n = +process.argv[2], minutes = +opt('minutes', 60), all = new Map(pool(n, minutes).map((o) => [key(o), o])); process.on('message', (j) => { try { const o = all.get(j.key); process.send(j.do === 'cheap' ? cheap(o, minutes) : dear(o, minutes, j.best) ?? { wrong: 'no bank' }); } catch (e) { process.send({ wrong: String(e?.message ?? e).slice(0, 200) }); } }); process.send('ready'); }
else if (require.main === module) (async () => { const n = +(process.argv[2] ?? K.Y.cycleAt(Date.now(), +opt('minutes', 60)).n); const c = await choose(n, +opt('minutes', 60)); console.log(JSON.stringify({ ...c, marks: { ...c.marks, sight: undefined } })); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
