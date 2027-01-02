/**
 * THE FILM of one galaxy's peoples, as a page that plays itself: node Temp/PEOPLES/film.cjs out.html [--seed 16838] [--story 2] [--seconds 40]
 * The story is found, not written: the first pair of an old people and one that woke in its ground and outlived it, told from the history's own rows (`--list` shows which pairs there are).
 */
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('./load.cjs');
const opt = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const ST = load('app/lib/backdrops/cyclical/structure'), W = load('app/lib/life/galaxy/worlds'), H = load('app/lib/life/galaxy/history'), N = load('app/lib/life/galaxy/words');
const seed = Number(opt('--seed', 16838)), kind = opt('--kind', 'spiral'), seconds = Number(opt('--seconds', 40));
// --find 1/4 --of 100: every spiral of count.cjs's list looked through for its best stories.
if (process.argv.includes('--find')) {
  const [part, parts] = opt('--find', '1/1').split('/').map(Number);
  const { execFileSync } = require('node:child_process');
  for (let i = part - 1; i < Number(opt('--of', 100)); i += parts) process.stdout.write(`${1000 + 7919 * i}: ${execFileSync(process.execPath, [__filename, 'x', '--list', '--seed', String(1000 + 7919 * i)], { encoding: 'utf8' }).split('\n').slice(0, 2).join(' || ')}\n`);
  process.exit(0);
}
const built = ST.buildGalaxy(seed, { kind, heart: null });
const galaxy = W.galaxyFacts(seed, built);
// --frozen file: a history made once by the laws of its day (freeze.cjs), for a story already told.
const thaw = (v) => (Array.isArray(v) ? v.map(thaw) : v !== null && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, (k === 'to' || k === 'dark') && x === null ? Infinity : thaw(x)])) : v);
const h = process.argv.includes('--frozen') ? thaw(JSON.parse(fs.readFileSync(opt('--frozen'), 'utf8')).history) : H.historyOf(galaxy);
const names = { history: h, suns: galaxy.suns.map((s) => s.name) };
const short = (p) => N.peopleName(names, p).slice(4);
const the = (p) => `The ${short(p)}`;
const end = (r) => Math.min(r.to, h.years);
const sunsOf = (p, y) => h.holds.filter((r) => r.people === p && r.from <= y && y < r.to).map((r) => r.sun);
const held = (p) => h.holds.filter((r) => r.people === p).reduce((a, r) => a + end(r) - r.from, 0);
const won = (w, by) => h.causes.filter((c) => (c.kind === 'taken' || c.kind === 'burnt') && c.who === by && w.sides.includes(c.whom) && c.year >= w.from && c.year <= w.to).map((c) => c.sun);

/* the pairs: an old one, a young one that woke inside its ground, and a war between them the young one won suns in */
const pairs = [];
h.within.forEach((w) => {
  if (w.from !== h.peoples[w.people].from) return;
  const wars = h.wars.filter((x) => x.sides.includes(w.people) && x.sides.includes(w.under) && won(x, w.people).length > 0);
  const [old, young] = [h.peoples[w.under], h.peoples[w.people]];
  if (wars.length === 0 || old.to === Infinity || end(young) <= old.to) return;
  const why = new Set(wars.map((x) => h.causes[x.cause].kind));
  pairs.push({ old: w.under, young: w.people, wars, n: Math.log(1 + held(w.under)) + Math.log(1 + held(w.people)) + (why.has('rich-lane') || why.has('choke') ? 4 : 0) + (w.stance === 'teach' || w.stance === 'shield' ? 2 : 0) + (wars.some((x) => h.causes[x.cause].kind === 'freedom') ? 1 : 0) });
});
pairs.sort((a, b) => b.n - a.n);
if (process.argv.includes('--list')) { for (const p of pairs.slice(0, 8)) console.log(short(p.old), h.peoples[p.old].from, end(h.peoples[p.old]), '->', short(p.young), h.peoples[p.young].from, end(h.peoples[p.young]), p.wars.map((w) => `${w.from}:${h.causes[w.cause].kind}:${won(w, p.young).length}`).join(' '), p.n.toFixed(1)); process.exit(0); }
if (pairs.length === 0) throw new Error('no such story in this galaxy');
const { old, young, wars } = pairs[Number(opt('--story', 0))];
const INK = { [old]: '#ffcf4a', [young]: '#ff6a5c' };
const more = ['#5cc8ff', '#b99aff'];
const WHY = { 'rich-lane': 'They want the goods on this lane.', choke: 'A lane they live by has been shut to them.', 'penned-in': 'They are hungry, and there is room nowhere else.', hunger: 'They are hungry.', 'old-wrong': 'They have not forgotten an old wrong.', fear: 'They are afraid, and strike first.', 'word-kept': 'They gave an ally their word.', freedom: 'They will not live under them any longer.' };
const beats = [];
const beat = (from, to, secs, big, small, p, near, ring) => beats.push({ from, to: Math.max(to, from + 200), seconds: secs, big, small, ink: INK[p], near, ring });
const many = (n) => `${n} sun${n === 1 ? '' : 's'}`;
{
  const [o, y] = [h.peoples[old], h.peoples[young]];
  beat(o.from, o.from + 1_000, 3, `${the(old)} wake.`, h.peoples.every((p) => p.from >= o.from) ? 'The first people of this galaxy.' : `One people among ${h.peoples.filter((p) => p.from <= o.from && p.to > o.from).length}.`, old, [], o.home);
  let [best, when] = [0, o.from];
  for (const r of h.holds) if (r.people === old && r.from < y.from) { const n = sunsOf(old, r.from).length; if (n > best) [best, when] = [n, r.from]; }
  beat(Math.max(o.from + 1_100, when - 1_200), when, 2.6, `${the(old)} spread to ${many(best)}.`, 'Sun by sun, along the lanes.', old, []);
  const first = h.within.find((w) => w.people === young);
  const does = { teach: `${the(old)} teach them.`, shield: `${the(old)} keep them safe.`, use: `${the(old)} put them to work.`, overlook: `${the(old)} take no notice.` }[first.stance];
  beat(y.from, y.from + 1_500, 4.2, `Somebody young wakes among them: the ${short(young)}.`, does, young, [...sunsOf(old, y.from), y.home], y.home);
  const grown = h.within.findLast((w) => w.people === young);
  if (grown.end >= 0 && h.causes[grown.end].kind === 'let-go') beat(grown.to, grown.to + 2_000, 2.6, `${the(young)} are grown.`, 'They are given their own sun.', young, []);
  // (Two of the wars are shown, the first and the last in which suns fell: a film has no time to say one thing four times.)
  const told = [...new Set([[...wars].sort((a, b) => a.from - b.from)[0], [...wars].filter((w) => won(w, young).length > 1).sort((a, b) => b.from - a.from)[0]].filter(Boolean))];
  told.forEach((w, i) => {
    const [a] = w.sides, suns = won(w, young), fronts = w.fronts.flatMap((f) => [f.a, f.b]);
    // (The years in which the suns fall, no more than the pace bears: some hundreds of years a second.)
    const fell = h.causes.filter((c) => c.kind === 'taken' && suns.includes(c.sun) && c.who === young && c.year >= w.from && c.year <= w.to).map((c) => c.year);
    const begins = Math.max(w.from, Math.min(...fell) - 1_200), ends = Math.min(begins + (i === 0 ? 2_600 : 2_000), Math.max(...fell) + 400);
    beat(begins, ends, i === 0 ? 6.4 : 4.4, a !== young ? `${the(old)} strike back.` : i > 0 ? `${the(young)} attack again${wars.length > 2 ? ', and again' : ''}.` : first.stance === 'teach' ? `${the(young)} attack those who taught them.` : `${the(young)} attack the ${short(old)}.`, i === 0 ? WHY[h.causes[w.cause].kind] : `${the(old)} lose sun after sun.`, a, [...new Set([...fronts, ...suns])]);
  });
  beat(o.to, o.to + 3_000, 3.2, `${the(old)} are gone.`, `They lasted ${(Math.round((o.to - o.from) / 1000) * 1000).toLocaleString('en-GB')} years.`, old, []);
  // What becomes of the young one: does it come apart in its turn, and does somebody new wake by what is left?
  const split = h.peoples.findIndex((p) => p.parent === young && p.from > o.to && h.causes[p.cause].kind === 'came-apart');
  const cast = [old, young];
  if (split >= 0) {
    INK[split] = more[0];
    cast.push(split);
    beat(h.peoples[split].from, h.peoples[split].from + 2_000, 3.6, `${the(young)} come apart.`, `No foe was left. ${many(sunsOf(split, h.peoples[split].from).length)} go their own way.`, young, [], h.peoples[split].home);
  }
  const after = split >= 0 ? h.peoples[split].from : o.to;
  const heirs = h.peoples.map((p, i) => i).filter((i) => h.peoples[i].from > after + 5_000 && h.causes[h.peoples[i].cause].kind === 'woke-by-works' && end(h.peoples[i]) - h.peoples[i].from > 40_000);
  const heir = heirs.sort((a, b) => held(b) - held(a))[0];
  if (heir !== undefined) {
    INK[heir] = more[1];
    cast.push(heir);
    const makers = h.causes[h.peoples[heir].cause].whom;
    beat(h.peoples[heir].from, h.peoples[heir].from + 2_000, 3.8, `Somebody new wakes: the ${short(heir)}.`, `Old dark works of the ${short(makers)} stand over them.`, heir, [], h.peoples[heir].home);
  }
  beats.sort((a, b) => a.from - b.from);
  // (Two beats never overlap: the later one waits for the earlier.)
  for (let i = 1; i < beats.length; i += 1) if (beats[i].from < beats[i - 1].to) beats[i].from = beats[i - 1].to, beats[i].to = Math.max(beats[i].to, beats[i].from + 200);
  const until = Math.min(h.years, beats.at(-1).to + 30_000);
  beats.push({ from: until - 1_000, to: until, seconds: 2.4, big: 'It goes on.', small: `${h.peoples.filter((p) => p.from <= until && until < p.to).length} peoples live here now.`, ink: '#f2f0e6', near: [] });
  // Each line stands as long as it takes to read it slowly: time is shared out by the words.
  const words = (b) => `${b.big} ${b.small}`.split(' ').length + 2;
  const sum = beats.reduce((a, b) => a + words(b), 0);
  for (const b of beats) b.seconds = (seconds * 0.9 * words(b)) / sum;
  const cut = (rows) => rows.filter((r) => r.from <= until);
  const to = (r) => (r.to === Infinity ? null : r.to);
  const grains = built.portrait.grains;
  const dust = [];
  for (let i = 0; i < grains.n; i += 1) if (grains.light[i] > 0 || i % 2 === 0) dust.push(Math.round(grains.x[i]), Math.round(grains.z[i]), grains.heat[i]);
  const homes = [];
  for (const p of cast) { // a name stands where the home is, as long as it is theirs
    const runs = h.holds.filter((r) => r.people === p && r.sun === h.peoples[p].home);
    for (const r of runs) homes.push([r.from, to(r), r.sun, short(p), p]);
  }
  const DATA = {
    seed, years: until, seconds, radius: galaxy.suns.map((s) => Math.hypot(s.x, s.z)).sort((a, b) => a - b)[Math.floor(galaxy.suns.length * 0.97)] * 1.04, suns: galaxy.suns.map((s) => [Math.round(s.x), Math.round(s.z)]), lanes: galaxy.lanes.map((l) => [Math.min(l.a, l.b), Math.max(l.a, l.b), l.kind]), grains: dust, beats, inks: INK, names: homes,
    cast: cast.map((id) => ({ id, name: short(id), from: h.peoples[id].from, to: to(h.peoples[id]) })),
    ways: cut(h.ways).map((r) => [r.from, to(r), r.a, r.b, r.people]), lights: cut(h.lights).map((r) => [r.from, to(r), r.sun, r.people, r.level]), works: cut(h.works).filter((r) => r.kind !== 'mark').map((r) => [r.from, null, r.kind, r.sun]),
    within: cut(h.within).map((r) => [r.from, to(r), r.sun, r.people]), fronts: h.wars.flatMap((w) => w.fronts.map((f) => [f.from, f.to === Infinity ? to(w) : f.to, f.a, f.b])).filter((f) => f[0] <= until),
  };
  const page = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>One galaxy's peoples</title><meta name="claude:search" content="A forty-second film that plays in the page: a spiral galaxy seen from above, near-black, its suns and lanes taking the colours of the peoples who live by them. An old people teaches a young one, which later goes to war with it over a lane. Play, pause and drag along the years."><style>
:root{color-scheme:dark}body{margin:0;background:#07070d;color:#f2f0e6;font-family:'Segoe UI','Helvetica Neue',Arial,sans-serif}main{max-width:1600px;margin:0 auto;padding:16px}canvas{display:block;width:100%;height:auto;background:#07070d}
.keys{display:flex;gap:20px;min-width:0;align-items:center;padding:14px 4px}button{font:700 26px inherit;font-size:26px;padding:12px 30px;min-width:150px;background:#f2f0e6;color:#07070d;border:0;border-radius:6px;cursor:pointer}button:focus-visible,input:focus-visible{outline:4px solid #ffcf4a;outline-offset:3px}input{flex:1;min-width:0;height:44px;accent-color:#ffcf4a}p{font-size:22px;line-height:1.5;max-width:60ch;margin:10px 4px 40px;color:#c9cad6}</style></head><body><main>
<canvas id="sky" role="img" aria-label="A galaxy seen from above. Its suns and the lanes between them take the colour of the people who live by them."></canvas>
<div class="keys"><button id="key" type="button">Pause</button><input id="bar" type="range" min="0" max="40" step="0.05" value="0" aria-label="Where in the film"></div>
<p>Nobody wrote this story. Each people chose for itself, from what it needed, what it remembered and who it was. A lane has the colour of whoever holds it. A white spark is a front. An empty ring is a sun where somebody once lived.</p></main>
<script>const DATA=${JSON.stringify(DATA)};\n${fs.readFileSync(path.join(__dirname, 'film-page.js'), 'utf8')}</script></body></html>`;
  const out = path.resolve(process.argv[2]);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, page);
  console.log(`${out}: ${(page.length / 1024) | 0} KB, years 0 to ${until}`);
  for (const b of beats) console.log(`${String(b.from).padStart(8)} ${b.seconds.toFixed(1)} s  ${b.big} ${b.small}`);
}
