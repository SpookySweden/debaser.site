// The sandbox rewind's check, shown red: each plant breaks one promise in a copy of sandbox-rewind.ts (the real file is never
// touched) and Temp/check-cyclical-rewind.cjs, pointed at the copy with REWIND_SRC, must fail on it. Unplanted it must be
// green (run first). Run: node Temp/cyclical/mutate-rewind.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'sandbox-rewind.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-rewind.cjs');
const source = fs.readFileSync(REAL, 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rewind-plant-'));
const PLANT = path.join(dir, 'sandbox-rewind.ts');

const PLANTS = [
  { name: 'a shallow copy of free (the bodies are shared)', from: 'free: sb.free.map((f) => ({ ...f })),', to: 'free: sb.free.slice(),' },
  { name: 'a shallow copy of free on restore (the ring shares its bodies with the live state)', from: 'for (const f of s.free) sb.free.push({ ...f });', to: 'for (const f of s.free) sb.free.push(f);' },
  { name: 'grown is not kept', from: '    grown: sb.grown.slice(),\n', to: '    grown: new Float32Array(sb.grown.length).fill(1),\n' },
  { name: 'how is not kept', from: '    how: sb.how.slice(),\n', to: '    how: new Uint8Array(sb.how.length),\n' },
  { name: 'off is not kept', from: '    off: sb.off.slice(),\n', to: '    off: new Float32Array(sb.off.length),\n' },
  { name: 'moving is not restored', from: '  sb.moving.length = 0;\n  for (const m of s.moving) sb.moving.push(m);\n', to: '' },
  { name: 'the well is shared, not copied', from: 'well: sb.well === null ? null : { x: sb.well.x, y: sb.well.y, z: sb.well.z },', to: 'well: sb.well,' },
  { name: 'touched is not restored', from: '  sb.touched = s.touched;\n', to: '' },
  { name: 'the grab is not let go', from: '  sb.grab = null;\n', to: '' },
  { name: 'keeps the newest instead of the oldest-first drop', from: 'if (r.snaps.length >= r.most) r.snaps.splice(0, r.snaps.length - r.most + 1);\n  r.snaps.push(takeSnapshot(sb));', to: 'if (r.snaps.length >= r.most) return false;\n  r.snaps.push(takeSnapshot(sb));' },
  { name: 'the ring grows past most', from: 'if (r.snaps.length >= r.most) r.snaps.splice(0, r.snaps.length - r.most + 1);', to: '' },
  { name: 'the newer snapshots are not dropped after a rewind', from: '  r.snaps.length = at + 1; // the newer ones go; this one stays, as the state now is\n', to: '' },
  { name: 'an off-by-one in seconds (one too far back)', from: 'const at = n - 1 - back;', to: 'const at = Math.max(0, n - 2 - back);' },
  { name: 'an off-by-one in seconds (rounds up a snapshot)', from: 'Math.max(0, Math.round(seconds / r.every))', to: 'Math.max(0, Math.round(seconds / r.every) + 1)' },
  { name: 'seconds ignore `every`', from: 'Math.round(seconds / r.every)', to: 'Math.round(seconds)' },
  { name: 'a tick stores before every has passed', from: '    if (clockS - r.last < r.every) return false;\n', to: '' },
  { name: 'the spacing is measured from the first snapshot, not the last', from: '  r.snaps.push(takeSnapshot(sb));\n  r.last = clockS;', to: '  r.snaps.push(takeSnapshot(sb));\n  if (r.snaps.length === 1) r.last = clockS;' },
  { name: 'time going backwards does not restart the spacing', from: 'if (Number.isNaN(r.last) || clockS < r.last) {', to: 'if (Number.isNaN(r.last)) {' },
  { name: 'rewindBack on an empty ring clears the grab', from: '  if (n === 0 || Number.isNaN(seconds)) return false;', to: '  if (n === 0) sb.grab = null;\n  if (n === 0 || Number.isNaN(seconds)) return false;' },
  { name: 'an empty ring answers true', from: '  if (n === 0 || Number.isNaN(seconds)) return false;', to: '  if (n === 0) return true;\n  if (Number.isNaN(seconds)) return false;' },
  { name: 'the ring holds a function (not structured-clone safe)', from: '    last: Number.NaN,\n    snaps: [],', to: '    last: Number.NaN,\n    snaps: [],\n    done: () => 0,' },
  { name: 'reads the clock itself', from: '  if (!Number.isFinite(clockS)) return false;', to: '  if (!Number.isFinite(clockS)) return false;\n  clockS = clockS + 0 * Date.now();' },
  { name: 'uses Math.random', from: '  if (!Number.isFinite(clockS)) return false;', to: '  if (!Number.isFinite(clockS)) return false;\n  void Math.random();' },
  { name: 'a rewind does not restart the spacing', from: '  sb.grab = null;\n  r.last = Number.NaN;', to: '  sb.grab = null;' },
  { name: 'the restore replaces the sandbox arrays (identity lost)', from: '  sb.off.set(s.off);', to: '  sb.off = s.off.slice();' },
  { name: 'a tick mutates its input', from: '  r.snaps.push(takeSnapshot(sb));\n  r.last = clockS;', to: '  r.snaps.push(takeSnapshot(sb));\n  sb.touched = sb.touched;\n  r.last = clockS;' },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, REWIND_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in sandbox-rewind.ts`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(PLANT, source.replace(p.from, p.to));
    const run = runCheck(PLANT);
    const why = /(?:AssertionError|Error)[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why.slice(0, 150)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-rewind: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-rewind: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
