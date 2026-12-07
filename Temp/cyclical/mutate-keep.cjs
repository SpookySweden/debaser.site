// The keep-loaded LRU's check, shown red: each plant breaks one promise in a copy of keep.ts (the real file is never touched)
// and Temp/check-cyclical-keep.cjs, pointed at the copy with KEEP_SRC, must fail on it. Unplanted it must be green (run first).
// Run: node Temp/cyclical/mutate-keep.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'keep.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-keep.cjs');
const source = fs.readFileSync(REAL, 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'keep-plant-'));
const PLANT = path.join(dir, 'keep.ts');

const PLANTS = [
  { name: 'evicts the newest first', from: 'for (const [seed, entry] of k.entries) {', to: 'for (const [seed, entry] of Array.from(k.entries).reverse()) {' },
  { name: 'a get does not make a seed recent', from: '  k.entries.delete(seed);\n  k.entries.set(seed, entry);\n  return entry.state;', to: '  return entry.state;' },
  { name: 'peek makes a seed recent', from: '  return k.entries.get(seed)?.state;', to: '  return get(k, seed);' },
  { name: 'the pinned seed can be evicted', from: '    if (k.pinned && seed === k.pinnedSeed) continue;\n', to: '' },
  { name: 'an exact fit is evicted (< for <= in the loop)', from: '    if (k.total <= k.budgetBytes) break;', to: '    if (k.total < k.budgetBytes) break;' },
  { name: 'keeps evicting after it fits', from: '    if (k.total <= k.budgetBytes) break;', to: '    if (k.total < 0) break;' },
  { name: 'unpin does not evict what the pin held', from: '  k.pinned = false;\n  trim(k);', to: '  k.pinned = false;' },
  { name: 'pinning another seed leaves the first one safe (no trim)', from: '  if (before) trim(k);', to: '' },
  { name: 'a seed pinned ahead of its put is forgotten', from: '  k.pinned = true;\n  k.pinnedSeed = seed;\n  if (k.entries.has(seed)) get(k, seed);', to: '  if (!k.entries.has(seed)) return;\n  k.pinned = true;\n  k.pinnedSeed = seed;\n  get(k, seed);' },
  { name: 'evictions are not reported', from: '  if (told !== undefined) for (const g of gone) told(g.seed, g.entry.state, g.entry.bytes);', to: '' },
  { name: 'the report hands back a copy, not the state', from: 'told(g.seed, g.entry.state, g.entry.bytes)', to: 'told(g.seed, { ...(g.entry.state as object) } as T, g.entry.bytes)' },
  { name: 'evicted bytes are not given back', from: '    k.entries.delete(seed);\n    k.total -= entry.bytes;\n    gone.push', to: '    k.entries.delete(seed);\n    gone.push' },
  { name: 'replacing a seed counts it twice', from: '    k.entries.delete(seed);\n    k.total -= old.bytes;\n  }\n  const bytes', to: '    k.entries.delete(seed);\n  }\n  const bytes' },
  { name: 'drop keeps its bytes', from: '  k.entries.delete(seed);\n  k.total -= entry.bytes;\n  return true;', to: '  k.entries.delete(seed);\n  return true;' },
  { name: 'resize does not re-measure', from: '  const bytes = measure(k, entry.state);\n  k.total += bytes - entry.bytes;', to: '  const bytes = entry.bytes;\n  k.total += bytes - entry.bytes;' },
  { name: 'junk sizes pass through (NaN poisons the total)', from: 'return Number.isFinite(n) && n > 0 ? n : 0;', to: 'return n;' },
  { name: 'the report comes before the entry leaves the keep', from: '    k.entries.delete(seed);\n    k.total -= entry.bytes;\n    gone.push({ seed, entry });', to: '    k.total -= entry.bytes;\n    gone.push({ seed, entry });' },
  { name: 'size is read on every get', from: '  k.entries.delete(seed);\n  k.entries.set(seed, entry);\n  return entry.state;', to: '  k.entries.delete(seed);\n  k.entries.set(seed, entry);\n  measure(k, entry.state);\n  return entry.state;' },
  { name: 'clear keeps the pin', from: '  k.total = 0;\n  k.pinned = false;', to: '  k.total = 0;' },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, KEEP_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in keep.ts`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(PLANT, source.replace(p.from, p.to));
    const run = runCheck(PLANT);
    const why = /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why.slice(0, 150)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-keep: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-keep: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
