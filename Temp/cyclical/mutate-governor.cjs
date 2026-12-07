// The frame governor's check, shown red: each plant breaks one promise in a copy of governor.ts (the real file is never
// touched) and Temp/check-cyclical-governor.cjs, pointed at the copy with GOVERNOR_SRC, must fail on it. Unplanted it must be
// green (run first). Run: node Temp/cyclical/mutate-governor.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'governor.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-governor.cjs');
const source = fs.readFileSync(REAL, 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'governor-plant-'));
const PLANT = path.join(dir, 'governor.ts');

const PLANTS = [
  { name: 'a step down skips two rungs', from: '    g.rung += 1;\n    return g.rung;', to: '    g.rung = Math.min(g.rungs - 1, g.rung + 2);\n    return g.rung;' },
  { name: 'the median is the slowest frame (a spike steps down)', from: 'return a[m >> 1];', to: 'return a[m - 1];' },
  { name: 'no dead band: calm is up to the budget itself', from: 'export const CALM = 0.6;', to: 'export const CALM = 1;' },
  { name: 'climbs without waiting for quietMs', from: 'nowMs - g.calmFrom >= g.quietMs', to: 'nowMs - g.calmFrom >= 0' },
  { name: 'a window in the dead band does not break the run of calm', from: '  g.calmFrom = -1;\n  return null;\n}\n\n/**\n * One frame', to: '  return null;\n}\n\n/**\n * One frame' },
  { name: 'a failed climb does not back off', from: 'g.quietMs = Math.min(g.quietMs0 * QUIET_CAP, g.quietMs * g.backoff);', to: 'g.quietMs = g.quietMs;' },
  { name: 'the backoff has no cap', from: 'Math.min(g.quietMs0 * QUIET_CAP, g.quietMs * g.backoff)', to: 'g.quietMs * g.backoff' },
  { name: 'a time jump counts as a frame', from: 'g.from < 0 || gap > JUMP_MS || gap < 0 || frameMs > JUMP_MS', to: 'g.from < 0' },
  { name: 'a jump does not break the run of calm', from: '    g.n = 0;\n    g.calmFrom = -1;\n    return null;\n  }\n  let moved', to: '    g.n = 0;\n    return null;\n  }\n  let moved' },
  { name: 'climbs past the best rung', from: 'if (g.rung > 0 && nowMs - g.calmFrom', to: 'if (nowMs - g.calmFrom' },
  { name: 'steps down past the last rung', from: '    if (g.rung >= g.rungs - 1) return null;\n', to: '' },
  { name: 'a climb leaves the quiet running (climbs again at once)', from: '      g.rung -= 1;\n      g.calmFrom = -1;', to: '      g.rung -= 1;' },
  { name: 'reset keeps the backed-off quietMs', from: '  g.quietMs = g.quietMs0;\n  g.from = -1;', to: '  g.from = -1;' },
  { name: 'feed allocates an object per call', from: '  g.buf[g.n % SAMPLES] = frameMs;', to: '  (g as unknown as { tmp: unknown }).tmp = { f: frameMs, t: nowMs };\n  g.buf[g.n % SAMPLES] = frameMs;' },
  { name: 'the window never closes on a slow median (no step down at all)', from: 'if (med > g.budgetMs) {', to: 'if (med > g.budgetMs * 1e9) {' },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, GOVERNOR_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in governor.ts`);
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
console.log(bad === 0 ? `mutate-governor: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-governor: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
