/** One galaxy's history as the laws of an older commit made it, as plain facts: node Temp/PEOPLES/freeze.cjs 2a4e269ab spiral:16838 out.json   ("for ever" is null in the file) */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { load, ROOT } = require('./load.cjs');
const [commit, which, out] = process.argv.slice(2);
const [kind, seed] = which.split(':');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'peoples-'));
for (const file of execFileSync('git', ['ls-tree', '-r', '--name-only', commit, 'app/lib/life/galaxy', 'app/lib/life/where.ts', 'app/lib/life/core/sim/brainMath.ts', 'app/lib/life/core/sim/Memories.ts', 'app/lib/life/core/sim/Values.ts', 'app/lib/life/core/sim/steady.ts', 'app/lib/life/data'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), execFileSync('git', ['show', `${commit}:${file}`], { cwd: ROOT }));
}
const ST = load('app/lib/backdrops/cyclical/structure'), W = load('app/lib/life/galaxy/worlds');
const old = (f) => load(path.relative(ROOT, path.join(dir, 'app/lib/life/galaxy', f)));
const galaxy = W.galaxyFacts(Number(seed), ST.buildGalaxy(Number(seed), { kind, heart: null }));
const h = old('history').historyOf(galaxy);
for (const list of ['holds', 'ways', 'wars', 'lights', 'within', 'bonds', 'closed', 'burnt']) h[list] = h[list].filter((r) => r.to > r.from);
for (const w of h.wars) w.fronts = w.fronts.filter((f) => f.to > f.from);
const rows = Object.fromEntries(Object.entries(h).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length]));
fs.writeFileSync(out, JSON.stringify({ madeBy: commit, kind, suns: galaxy.suns.map((s) => s.name), lanes: galaxy.lanes, history: h }, (_, v) => (v === Infinity ? null : v)));
console.log(JSON.stringify(rows), Object.values(rows).reduce((a, b) => a + b, 0), 'rows,', (fs.statSync(out).size / 1024) | 0, 'KB');
const P = (p) => h.peoples[p].name;
console.log(h.peoples.slice(0, 3).map((p) => `${p.name} ${p.from}-${p.to}`).join(' | '), '|', h.works.filter((w) => P(w.people) === 'YU').map((w) => `${w.kind} at ${galaxy.suns[w.sun].name} (sun ${w.sun}) ${w.from}, dark ${w.dark}`).join(' | '));
console.log(h.wars.filter((w) => w.sides.map(P).sort().join() === 'NARCY,YU').map((w) => `war ${w.from}-${w.to} ${h.causes[w.cause].kind} fronts ${w.fronts.map((f) => `${f.a}-${f.b}`).join(' ')}`).join(' | '));
