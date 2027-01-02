/**
 * MANY GALAXIES COUNTED: node Temp/PEOPLES/count.cjs --part 1/5 [--of 100] [--wake 700000] [--years 1000000] [--out file.json]
 * Of every hundred: 60 spirals, 20 giants, 20 dwarfs, each from a seed of its own. One line a galaxy, and a JSON line to add the parts up by (`add.cjs`).
 */
const { load } = require('./load.cjs');
const opt = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const ST = load('app/lib/backdrops/cyclical/structure'), W = load('app/lib/life/galaxy/worlds'), H = load('app/lib/life/galaxy/history'), R = load('app/lib/life/galaxy/realm');
const [part, parts] = opt('--part', '1/1').split('/').map(Number);
const of = Number(opt('--of', 100));
const ask = { years: Number(opt('--years', 1e6)), wake: process.argv.includes('--wake') ? Number(opt('--wake')) : undefined };
const mid = (l) => (l.length ? [...l].sort((a, b) => a - b)[l.length >> 1] : 0);
const tally = (rows, key) => { const o = {}; for (const r of rows) o[key(r)] = (o[key(r)] ?? 0) + 1; return o; };
/** What the coordinator asked: moons over the cradles, two peoples on one world, the uncharted as refuge, grudges and broken words that came to something. */
function asked(h, realm) {
  const green = realm.places.filter((p) => p.green > 0), woke = h.peoples.filter((p) => p.parent < 0);
  const wild = (k) => realm.near[k].every((w) => realm.ways[w].kind === 3);
  const home = (w) => { const u = h.peoples[w.under]; return u.home === w.sun && u.parent < 0; };
  const behind = (c, kind) => { for (let k = h.causes[c].because; k >= 0; k = h.causes[k].because) if (h.causes[k].kind === kind) return true; return false; };
  const fled = h.causes.filter((c) => c.kind === 'refuge');
  return {
    moonOfGreen: green.filter((p) => p.mooned).length / Math.max(1, green.length), moonOfCradles: woke.filter((p) => realm.places[p.home].mooned).length / Math.max(1, woke.length),
    oneWorld: new Set(h.within.filter(home).map((w) => w.people)).size, worldWars: h.wars.filter((w) => w.fronts.length === 0 && h.causes[w.cause].kind === 'freedom').length,
    wildSuns: realm.places.filter((_, k) => wild(k)).length, fled: fled.length, fledWild: fled.filter((c) => wild(c.sun)).length, wokeWild: woke.filter((p) => wild(p.home)).length, darkWars: h.wars.filter((w) => w.fronts.length === 0 && h.causes[w.cause].kind !== 'freedom').length,
    broken: h.causes.filter((c) => c.kind === 'word-broken').length, brokenRemembered: h.causes.filter((c, k) => c.because >= 0 && h.causes[c.because].kind === 'word-broken').length, warsFromWrong: h.wars.filter((w) => h.causes[w.cause].kind === 'old-wrong' || behind(w.cause, 'taken') || behind(w.cause, 'word-broken') || behind(w.cause, 'shut-out')).length,
    fearPacts: h.causes.filter((c) => c.kind === 'common-foe').length,
  };
}
/** How full it ever is, and the deepest fall from a height: a dark age, as the share of its lit suns a galaxy loses within 60,000 years. */
function peaksOf(h) {
  const lit = [];
  for (let y = 0; y < h.years; y += 10_000) lit.push(h.holds.reduce((a, r) => a + (r.from <= y && y < r.to ? 1 : 0), 0));
  let fall = 0;
  for (let i = 6; i < lit.length; i += 1) { const was = Math.max(...lit.slice(i - 6, i)); if (was >= 20) fall = Math.max(fall, 1 - lit[i] / was); }
  return { most: Math.max(...lit), fall };
}
const out = [];
// --sky: galaxies of the real sky, each with its own suns' dates, at minutes 2.6 to 6 of the hour (sky.cjs); else every sun lit with the first.
const sky = process.argv.includes('--sky') ? require('./sky.cjs').skyGalaxies({ count: of, part, parts, ...(process.argv.includes('--minutes') ? { minutes: opt('--minutes').split(',').map(Number) } : {}) }) : null;
for (let i = part - 1; i < of; i += parts) {
  const real = sky?.[(i - part + 1) / parts];
  if (sky !== null && real === undefined) break;
  const kind = real?.kind ?? (i % 5 < 3 ? 'spiral' : i % 5 === 3 ? 'giant' : 'dwarf');
  const seed = real?.seed ?? 1000 + 7919 * i;
  const galaxy = real?.galaxy ?? W.galaxyFacts(seed, ST.buildGalaxy(seed, { kind, heart: null }));
  ask.from = real?.from ?? 450e6;
  const realm = R.realmOf(galaxy, ask.from);
  const t = process.cpuUsage();
  const h = H.historyOf(galaxy, ask);
  const u = process.cpuUsage(t);
  const kindOf = (c) => (c < 0 ? 'none' : h.causes[c].kind);
  const ended = h.peoples.filter((p) => p.end >= 0 && p.to > 0);
  // Those who came in this history (not before it), and of them the young beside the ancient: in another's ground, or under old works.
  const came = h.peoples.map((p, id) => ({ ...p, id })).filter((p) => p.from >= 0);
  const beside = came.filter((p) => p.parent < 0 && (kindOf(p.cause) === 'woke-by-works' || h.within.some((w) => w.people === p.id && w.from === p.from)));
  const span = (r) => Math.min(r.to, h.years) - r.from;
  // For each fifty thousandth year: how many peoples, suns held, the greatest's share, wars, dark suns.
  const marks = [];
  for (let y = 0; y < h.years; y += 50_000) {
    const held = h.holds.filter((r) => r.from <= y && y < r.to);
    const by = tally(held, (r) => r.people);
    marks.push([h.peoples.filter((p) => p.from <= y && y < p.to).length, held.length / realm.places.length, Math.max(0, ...Object.values(by)) / Math.max(1, held.length), h.wars.filter((w) => w.from <= y && y < w.to).length, h.lights.filter((l) => l.level === 0 && l.from <= y && y < l.to).length]);
  }
  // The same two again and again; wars that moved nothing; the young met by the old.
  const pairs = tally(h.wars, (w) => [...w.sides].sort((a, b) => a - b).join('-'));
  const moved = h.wars.filter((w) => h.causes.some((c) => (c.kind === 'taken' || c.kind === 'burnt') && c.year >= w.from && c.year <= w.to && w.sides.includes(c.who) && w.sides.includes(c.whom))).length;
  const LIFE = (id) => h.peoples[id].values[0];
  out.push({
    kind, seed, minute: real?.minute ?? 0, sickness: h.causes.filter((c) => c.kind === 'sickness').length, forgot: h.causes.filter((c) => c.kind === 'forgot').length, peaks: peaksOf(h), suns: realm.places.length, green: realm.places.filter((p) => p.green > 0).length, cpu: Math.round((u.user + u.system) / 1000), rows: Object.values(h).filter(Array.isArray).reduce((a, l) => a + l.length, 0),
    old: h.peoples.filter((p) => p.from < 0 && p.to > 0).length, beside: beside.length, woke: came.filter((p) => p.parent < 0).length, parted: came.filter((p) => p.parent >= 0).length, ever: h.peoples.length, gone: ended.length, life: mid(ended.map(span)), longest: Math.max(0, ...h.peoples.map(span)), lives: ended.map(span),
    ends: tally(ended, (p) => kindOf(p.end)), wars: h.wars.length, why: tally(h.wars, (w) => kindOf(w.cause)), over: tally(h.wars.filter((w) => w.end >= 0), (w) => kindOf(w.end)), long: mid(h.wars.filter((w) => w.end >= 0).map(span)), moved,
    oftenest: Math.max(0, ...Object.values(pairs)), stance: tally(h.within.filter((w, k) => h.within.findIndex((x) => x.people === w.people) === k), (w) => w.stance), within: new Set(h.within.map((w) => w.people)).size, left: tally(h.within.filter((w) => w.end >= 0 && ['let-go', 'freedom', 'outgrew'].includes(kindOf(w.end))), (w) => kindOf(w.end)),
    works: tally(h.works, (w) => w.kind), woken: tally(came.filter((p) => p.parent < 0), (p) => kindOf(p.cause)), trade: h.bonds.filter((b) => b.kind === 'trade').length, ally: h.bonds.filter((b) => b.kind === 'ally').length, closed: new Set(h.closed.map((c) => c.cause)).size, burnt: h.burnt.length,
    lifeOfAttackers: h.wars.reduce((a, w) => a + LIFE(w.sides[0]), 0) / Math.max(1, h.wars.length), lifeOfAll: h.peoples.reduce((a, _, k) => a + LIFE(k), 0) / Math.max(1, h.peoples.length), first: h.wars[0]?.from ?? null, marks,
    ...asked(h, realm),
    chains: mid(h.wars.map((w) => { let n = 0; for (let k = w.cause; k >= 0; k = h.causes[k].because) n += 1; return n; })),
  });
  const o = out.at(-1);
  console.log(`${kind} ${seed}: ${o.cpu} ms, rows ${o.rows}, minute ${o.minute}, green ${o.green}/${o.suns}, most held ${o.peaks.most}, deepest fall ${(100 * o.peaks.fall).toFixed(0)}%, sickness ${o.sickness}, there already ${o.old}, woke ${o.woke} (beside the ancient ${o.beside}), parted ${o.parted}, gone ${o.gone} (life ${o.life}), wars ${o.wars} ${JSON.stringify(o.why)}`);
}
console.log(`ADD ${JSON.stringify(out)}`);
const file = opt('--out', '');
if (file) { require('node:fs').mkdirSync(require('node:path').dirname(file), { recursive: true }); require('node:fs').writeFileSync(file, JSON.stringify(out)); }
