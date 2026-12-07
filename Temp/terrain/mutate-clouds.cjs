// The clouds' check, shown red: each plant breaks one promise in a copy of clouds.ts (the real file is never touched) and
// Temp/check-terrain-clouds.cjs, pointed at the copy with CLOUDS_SRC, must fail on it. Unplanted it must be green (run
// first). The copy sits beside the real one's folder name only in a temp dir; clouds.ts imports ./noise, which the check loads
// from the real terrain folder, so the copy needs no neighbours. Run (one heavy step):
//   node <heavy-step.cjs> TERRAIN -- node Temp/terrain/mutate-clouds.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 12 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain', 'clouds.ts');
const CHECK = path.join(__dirname, '..', 'check-terrain-clouds.cjs');
const source = fs.readFileSync(REAL, 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clouds-plant-'));
const PLANT = path.join(dir, 'clouds.ts');

// `edits`: [from, to] pairs, every occurrence of `from` replaced.
const PLANTS = [
  { name: 'seed ignored (every world gets seed 0)', edits: [['export function makeClouds(seed: number): CloudField {', 'export function makeClouds(seed: number): CloudField {\n  seed = 0;']] },
  { name: 'time ignored (frozen clouds)', edits: [['const a = (t + f.phase) / DRIFT_PERIOD;', 'const a = f.phase / DRIFT_PERIOD;']] },
  { name: 'grid ignored (always half cloud)', edits: [['const share = GRID[0];', 'const share = 0.5;']] },
  { name: 'longitude seam (the grid\'s columns are clamped, not wrapped)', edits: [['fc -= Math.floor(fc / cols) * cols;', 'fc = fc < 0 ? 0 : fc > cols - 1 ? cols - 1 : fc;']] },
  { name: 'pole seam (no fade to the row\'s mean at the poles)', edits: [['pole = Math.min(1, -fr * 2);', 'pole = 0;'], ['pole = Math.min(1, (fr - (rows - 1)) * 2);', 'pole = 0;']] },
  { name: 'shadow cast away from the sun (the ray read the wrong way)', edits: [['let sx = x + lx * d;', 'let sx = x - lx * d;'], ['let sy = y + ly * d;', 'let sy = y - ly * d;'], ['let sz = z + lz * d;', 'let sz = z - lz * d;']] },
  { name: 'rain under clear sky (rain ignores the storm)', edits: [['if (storm <= 0.12) return 0;', ''], ['smooth(0.12, 0.6, storm) * (0.55 + 0.45 * veil)', '(0.55 + 0.45 * veil)']] },
  { name: 'storm in clear sky (not masked by the cloud)', edits: [['out.storm = clamp01(stormGrid * 1.25) * body;', 'out.storm = clamp01(stormGrid * 1.25);']] },
  { name: 'density above the top (the top neither cuts nor fades)', edits: [['if (h <= base || h >= top) return 0;', 'if (h <= base) return 0;'], ['const fall = 1 - smooth(top - 0.4 * thick, top, h);', 'const fall = 1;']] },
  { name: 'density steps at the base (no rise)', edits: [['const rise = smooth(base, base + 0.3 * thick, h);', 'const rise = 1;']] },
  { name: 'the grid read without smoothing (nearest cell: blocky)', edits: [['const u = fr - r0;', 'const u = fr - r0 < 0.5 ? 0 : 1;'], ['const v = fc - c0;', 'const v = fc - c0 < 0.5 ? 0 : 1;']] },
  { name: 'Math.random in the cover', edits: [['const share = GRID[0];', 'const share = GRID[0] + Math.random() * 1e-12;']] },
  { name: 'an input mutated (the grid\'s cloud array written)', edits: [['const share = GRID[0];', 'const share = GRID[0];\n  g.cloud[0] += 1e-3;']] },
  { name: 'clouds carried against the wind', edits: [['x - dx * sa', 'x + dx * sa'], ['y - dy * sa', 'y + dy * sa'], ['z - dz * sa', 'z + dz * sa'], ['x - dx * sb', 'x + dx * sb'], ['y - dy * sb', 'y + dy * sb'], ['z - dz * sb', 'z + dz * sb']] },
  { name: 'winds ignored (clouds stand still)', edits: [['const east = GRID[2] * WIND_RATE;', 'const east = 0;'], ['const north = GRID[3] * WIND_RATE;', 'const north = 0;']] },
  { name: 'clouds race (time runs 600x in the noise: they jump between frames)', edits: [['const a = (t + f.phase) / DRIFT_PERIOD;', 'const a = (t * 600 + f.phase) / DRIFT_PERIOD;']] },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, CLOUDS_SRC: src, CLOUDS_QUIET: '1' } });
}

let bad = 0;
try {
  const base = spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, CLOUDS_SRC: REAL } });
  console.log(base.stdout);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${base.status === 0 ? 'all claims held' : (base.stderr || '').slice(0, 600)}`);
  if (base.status !== 0) bad += 1;
  if (base.status === 0) {
    for (const p of PLANTS) {
      let text = source;
      let missing = false;
      for (const [from, to] of p.edits) {
        if (!text.includes(from)) { console.log(`MISSING ${p.name}: text not in clouds.ts: ${from.slice(0, 60)}`); missing = true; break; }
        text = text.split(from).join(to);
      }
      if (missing) { bad += 1; continue; }
      fs.writeFileSync(PLANT, text);
      const run = runCheck(PLANT);
      const why = /(?:AssertionError|Error)[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
      if (run.status === 0) bad += 1;
      console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why.slice(0, 170)}`);
    }
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-clouds: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-clouds: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
