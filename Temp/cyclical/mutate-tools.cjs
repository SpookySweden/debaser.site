// The body tools' check, shown red: each plant breaks one promise in a copy of sandbox-tools.ts (the real file is never
// touched) and Temp/check-cyclical-tools.cjs, pointed at the copy with TOOLS_SRC, must fail on it. Unplanted it must be
// green (run first). Run: node Temp/cyclical/mutate-tools.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'sandbox-tools.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-tools.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tools-plant-'));
const PLANT = path.join(dir, 'sandbox-tools.ts');

const PLANTS = [
  { name: 'NOVA loses momentum (the remnant keeps its old velocity)', from: 'kind, vx: vx - sx / rem, vy: vy - sy / rem, vz: vz - sz / rem }', to: 'kind }' },
  { name: 'PLANET gets a straight-line (radial) velocity, not an orbital one', from: 'return [w.vx[i] + tx * speed, w.vy[i] + ty * speed, w.vz[i] + tz * speed];', to: 'return [w.vx[i] + (dx / d) * speed, w.vy[i] + (dy / d) * speed, w.vz[i] + (dz / d) * speed];' },
  { name: 'PLANET orbit speed doubled (it escapes)', from: 'const speed = Math.sqrt((w.g * (w.m[i] + m) * d2)', to: 'const speed = 2 * Math.sqrt((w.g * (w.m[i] + m) * d2)' },
  { name: 'PLANET forgets its sun is moving', from: 'return [w.vx[i] + tx * speed, w.vy[i] + ty * speed, w.vz[i] + tz * speed];', to: 'return [tx * speed, ty * speed, tz * speed];' },
  { name: 'MOVE scales the drag twice', from: 'setBody(w, id, { vx: drag[0] * THROW_SCALE,', to: 'setBody(w, id, { vx: drag[0] * THROW_SCALE * 2,' },
  { name: 'aimPath steps at twice the flight\'s step', from: 'seconds, out, options);\n}', to: 'seconds, out, { ...options, h: 1 / 30 });\n}' },
  { name: 'HOLE is not a hole (nothing swallowed)', from: 'HOLE_BODY = { kind: HOLE,', to: 'HOLE_BODY = { kind: SUN,' },
  { name: 'WELL swallows like a hole', from: 'WELL_BODY = { kind: SUN, m: 45, r: 0.02 }', to: 'WELL_BODY = { kind: HOLE, m: 45, r: 1.2 }' },
  { name: 'toolBody writes into its input (`at`)', from: '  const base = BODIES[tool];', to: '  const base = BODIES[tool];\n  (at as number[])[0] += 0;' },
  { name: 'NOVA sheds less mass than it takes (mass lost)', from: 'const shed = m - rem;', to: 'const shed = (m - rem) * 0.9;' },
  { name: 'NOVA and MOVE pick the farthest body, not the nearest', from: 'if (d < bestD) {', to: 'if (d > bestD || best < 0) {' },
  { name: 'PLANET orbits the nearest body, not the strongest pull', from: 'const pull = w.m[i] / (d2 + e2);', to: 'const pull = 1 / (d2 + e2);' },
  { name: 'NOVA sheds six fragments, not eight', from: 'export const NOVA_FRAGMENTS = 8;', to: 'export const NOVA_FRAGMENTS = 6;' },
  { name: 'NOVA fragments are too slow to leave (they fall back)', from: 'export const NOVA_KICK = 1.1;', to: 'export const NOVA_KICK = 0.1;' },
  { name: 'STAR adds a body but reports none', from: 'return { added: [addBody(w, toolBody(w, tool, at, drag))], changed: [] };', to: 'addBody(w, toolBody(w, tool, at, drag));\n  return { added: [], changed: [] };' },
  { name: 'a throw ignores the drag (STAR lands still)', from: '  if (drag) {\n    b.vx = drag[0] * THROW_SCALE;', to: '  if (false as boolean) {\n    b.vx = drag[0] * THROW_SCALE;' },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, TOOLS_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in sandbox-tools.ts`);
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
console.log(bad === 0 ? `mutate-tools: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-tools: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
