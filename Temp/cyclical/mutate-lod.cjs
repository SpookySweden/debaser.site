// The LOD picker's check, shown red: each plant breaks one promise in a copy of lod.ts (the real file is never touched) and
// Temp/check-cyclical-lod.cjs, pointed at the copy with LOD_SRC, must fail on it. Unplanted it must be green (run first).
// Run: node Temp/cyclical/mutate-lod.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'lod.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-lod.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lod-plant-'));
const PLANT = path.join(dir, 'lod.ts');

const PLANTS = [
  { name: 'no margin on the way up (flaps at the edge)', from: 'up[i] = e + m;', to: 'up[i] = e;' },
  { name: 'no margin on the way down (flaps at the edge)', from: 'down[i] = e - m;', to: 'down[i] = e;' },
  { name: 'the margin is signed (a negative edge inverts it)', from: 'Math.abs(e) * hysteresis', to: 'e * hysteresis' },
  { name: 'a jump skips rungs (loops without a teleport)', from: '  } else {\n    step(l, z);\n  }', to: '  } else {\n    for (let i = 0; i <= l.bands.length && step(l, z); i += 1);\n  }' },
  { name: 'teleport is ignored (walks instead)', from: 'opts.teleport === true', to: 'opts.teleport === 12345' },
  { name: 'a step down goes two rungs', from: 'l.rung = r - 1;', to: 'l.rung = r - 2;' },
  { name: 'prefetch names two rungs ahead', from: 'out.prefetch = r + 1;', to: 'out.prefetch = r + 2;' },
  { name: 'prefetch names the rung it is on (going down)', from: 'out.prefetch = r - 1;', to: 'out.prefetch = r;' },
  { name: 'prefetch looks at the bare edge, not the hysteresis line', from: 'z + vz * l.prefetchS >= l.up[r]', to: 'z + vz * l.prefetchS >= l.bands[r]' },
  { name: 'prefetch ignores the horizon', from: 'z + vz * l.prefetchS >= l.up[r]', to: 'z + vz * 1e9 >= l.up[r]' },
  { name: 'a non-finite z is not ignored', from: 'if (!Number.isFinite(z)) {', to: 'if (false) {' },
  { name: 'lodAt allocates an object per call', from: '  out.prefetch = null;\n  if (!Number.isFinite(z)) {', to: '  out.prefetch = null;\n  (l as unknown as { tmp: unknown }).tmp = { z, vz };\n  if (!Number.isFinite(z)) {' },
  { name: 'lodAt returns a fresh result each call', from: '  const out = l.out;', to: '  const out: LodOut = { rung: 0, prefetch: null };\n  l.out = out;' },
  { name: 'a function in the Lod (not clone-safe)', from: 'out: { rung: 0, prefetch: null } };', to: 'out: { rung: 0, prefetch: null, f: () => 1 } as unknown as LodOut };' },
  { name: 'unsorted bands accepted', from: 'if (i > 0 && !(e > b[i - 1])) throw', to: 'if (i > 0 && e < b[i - 1] - 1e9) throw' },
  { name: 'empty bands accepted', from: 'bands.length === 0', to: 'false' },
  { name: 'NaN and Infinity bands accepted', from: "typeof e !== 'number' || !Number.isFinite(e)", to: "typeof e !== 'number'" },
  { name: 'the caller\'s bands are kept, not copied', from: 'const b = new Array<number>(n);', to: 'const b = bands;' },
  { name: 'a hysteresis of 1 or more accepted', from: '!(hysteresis >= 0 && hysteresis < 1)', to: 'false' },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, LOD_SRC: src } });
}

let bad = 0;
try {
  fs.writeFileSync(PLANT, source);
  const base = runCheck(PLANT);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in lod.ts`);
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
console.log(bad === 0 ? `mutate-lod: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-lod: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
