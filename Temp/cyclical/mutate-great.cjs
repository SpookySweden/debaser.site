// GL2b's check, shown red: each plant breaks one promise in a copy of great.ts (the real file is never touched) and
// Temp/check-cyclical-great.cjs, pointed at the copy with GREAT_SRC, must fail on it. Unplanted it must be green (run first).
//   node Temp/cyclical/mutate-great.cjs [--only <word in a plant's name>]
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 50 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'great.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-great.cjs');
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const SRC = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');

// `from` is replaced (everywhere it occurs) by `to`.
const PLANTS = [
  { name: "reads the detail's dots (spacing from this cycle's own lattice)", from: 'const spacing = Math.sqrt((W * H) / n);', to: 'const spacing = Math.sqrt((W * H) / cycle.matter.n);' },
  { name: 'two partners at once (the busy test dropped)', from: 'if (busy[a] === 1 || busy[b] === 1) continue;', to: '' },
  { name: 'an unfit one kept (fit always true)', from: 'fit: f + len <= Math.min(rails.swallow[a], rails.swallow[b]),', to: 'fit: true,' },
  { name: 'widthAt dropped (comoving distance)', from: 'const width = widthAt(f);', to: 'const width = 1;' },
  { name: 'no wrap round the edge', from: ['dx = dx > halfW ? dx - W : dx < -halfW ? dx + W : dx;', 'dy = dy > halfH ? dy - H : dy < -halfH ? dy + H : dy;'], to: ['', ''] },
  { name: 'a flyby kept as a meeting', from: 'if (!taken) flybys += 1;\n    else if (!m.fit)', to: 'if (false) flybys += 1;\n    else if (!m.fit)' },
  { name: 'not nearest first (by index)', from: 'fresh.sort((x, y) => x.d - y.d || x.a - y.a || x.b - y.b);', to: 'fresh.sort((x, y) => x.a - y.a || x.b - y.b);' },
  { name: 'every pair within reach counts, not only the newly met (first step too)', from: 'if (havePrev) {', to: 'if (true) {' },
  { name: 'the four-minute form lost from the fit (always eight)', from: 'const len = f >= GREAT.shortFrom ? GREAT.short : GREAT.long;', to: 'const len = GREAT.long;' },
  { name: 'the reported length is always eight minutes', from: 'len: m.start >= GREAT.shortFrom ? GREAT.short : GREAT.long,', to: 'len: GREAT.long,' },
  { name: 'major at one half, not a third', from: '>= 1 / 3,', to: '>= 1 / 2,' },
  { name: 'B window closed (lights within 0)', from: 'lightWithin: 0.02,', to: 'lightWithin: 0,' },
  { name: 'the grid tries only a cell with itself (no neighbours)', from: 'for (let t = 0; t < 5; t += 1) {', to: 'for (let t = 0; t < 1; t += 1) {' },
  { name: 'the grid forgets the wrapped neighbour column', from: 'if (nx === gc) nx = 0;', to: 'if (nx === gc) nx = gc - 1;' },
  { name: 'a taken galaxy stays in the grid (its hole is a crowd)', from: 'if (p.gone[a] === 1) {', to: 'if (false) {' },
  { name: 'the previous step is not remembered (every pair is new each step)', from: 'if (stamp[b] !== tick && busy[b] === 0) fresh.push', to: 'if (busy[b] === 0) fresh.push' },
  { name: 'the squared-distance pre-cut is too tight', from: 'const cutoff = cellSize * cellSize * 1.0000001;', to: 'const cutoff = cellSize * cellSize * 0.5;' },
  { name: 'the reach argument is ignored', from: 'const reachTrue = reach * spacing;', to: 'const reachTrue = 1 * spacing;' },
  { name: 'the cache ignores the reach', from: 'const kept = byReach.get(reach);', to: 'const kept = byReach.values().next().value;' },
  { name: 'a number keeps the first N, not a spread', from: 'v: luck(m) }))', to: 'v: at }))' },
  { name: "'early' never falls", from: 'f <= GREAT.fallFrom ? 1 :', to: 'true ? 1 :' },
  { name: 'not sorted by start (in order of ending)', from: 'done.sort((a, b) => a.start - b.start || a.i - b.i || a.j - b.j);', to: '' },
  { name: "keptOf 'all' reorders the list it was given", from: "if (policy === 'all') return meetings;", to: "if (policy === 'all') { (meetings as Meeting[]).reverse(); return meetings; }" },
  { name: 'the first step is skipped (a meeting begun there is lost)', from: 'const first = Math.ceil(GREAT.from * GREAT.steps);', to: 'const first = Math.ceil(GREAT.from * GREAT.steps) + 1;' },
  { name: 'place is the lower of the pair, not the higher', from: 'place: Math.max(places.place[a], places.place[b]),', to: 'place: Math.min(places.place[a], places.place[b]),' },
  { name: 'the default policy is no longer all', from: "keep: 'all' as KeepPolicy,", to: "keep: 'early' as KeepPolicy," },
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'great-plant-'));
const run = (env) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
const first = (r) => (/AssertionError[^:]*: ([^\n]*)/.exec(r.stderr)?.[1] ?? r.stderr.split('\n').find((l) => l.trim()) ?? '').slice(0, 190);

let bad = 0;
let planted = 0;
try {
  const base = run({});
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (only && !p.name.includes(only)) continue;
    const from = [].concat(p.from);
    const to = [].concat(p.to);
    let src = SRC;
    let missing = false;
    from.forEach((f, i) => {
      if (!src.includes(f)) missing = true;
      else src = src.split(f).join(to[i]);
    });
    if (missing) {
      console.log(`MISSING ${p.name}: text not in the source`);
      bad += 1;
      continue;
    }
    planted += 1;
    const file = path.join(dir, 'great.ts');
    fs.writeFileSync(file, src);
    const r = run({ GREAT_SRC: file });
    if (r.status === 0) bad += 1;
    console.log(`${r.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${first(r)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-great: unplanted green, all ${planted} plants turned the check red` : `mutate-great: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
