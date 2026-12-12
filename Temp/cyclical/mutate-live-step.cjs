// The live stepper's check, shown red: each plant breaks one promise in a copy of live-step.ts (the real file is never
// touched) and Temp/check-cyclical-live-step.cjs, pointed at the copy with LIVESTEP_SRC, must fail on it. Unplanted it must be
// green (run first). Run: node Temp/cyclical/mutate-live-step.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'live-step.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-live-step.cjs');
const source = fs.readFileSync(REAL, 'utf8').split('\r\n').join('\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'livestep-plant-'));
const PLANT = path.join(dir, 'live-step.ts');

const FIRST_KICK = '      w.vx[i] += w.ax[i] * half;\n      w.vy[i] += w.ay[i] * half;\n      w.vz[i] += w.az[i] * half;\n';
const MASS = 'w.m[n] = b.m * (b.kind === HOLE ? strength : 1);';

/** A plant is a list of [from, to] edits, each applied everywhere it occurs and each required to be found. */
const PLANTS = [
  {
    name: 'Euler instead of leapfrog (no first kick, a whole kick after)',
    edits: [
      [FIRST_KICK, ''],
      ['b.vx = w.vx[i] + w.ax[i] * half;', 'b.vx = w.vx[i] + w.ax[i] * h;'],
      ['b.vy = w.vy[i] + w.ay[i] * half;', 'b.vy = w.vy[i] + w.ay[i] * h;'],
      ['b.vz = w.vz[i] + w.az[i] * half;', 'b.vz = w.vz[i] + w.az[i] * h;'],
    ],
  },
  {
    name: 'one-sided pairs (each pulls the later ones, the later never pull back)',
    edits: [
      [
        '    pairs(world);\n',
        '    { const w = world; const n = w.n; const e2 = w.soft * w.soft; w.ax.fill(0, 0, n); w.ay.fill(0, 0, n); w.az.fill(0, 0, n);\n' +
          '      for (let i = 0; i < n; i += 1) for (let j = i + 1; j < n; j += 1) { const dx = w.x[j] - w.x[i]; const dy = w.y[j] - w.y[i]; const dz = w.z[j] - w.z[i];\n' +
          '        const r2 = dx * dx + dy * dy + dz * dz + e2; const f = (w.g * w.m[j]) / (r2 * Math.sqrt(r2)); w.ax[i] += dx * f; w.ay[i] += dy * f; w.az[i] += dz * f; } }\n',
      ],
    ],
  },
  { name: 'the well moves', edits: [['    const free = sb.free;\n', '    const free = sb.free;\n    if (sb.well !== null) sb.well.x += 1e-3;\n']] },
  { name: 'the grab is ignored', edits: [['      if (sb.grab !== null && sb.grab.body === b) held = n;\n', '']] },
  { name: "a hole's strength is ignored", edits: [[MASS, 'w.m[n] = b.m;']] },
  { name: 'a body is skipped (the last one is never moved)', edits: [['      if (i === held) continue;\n      w.vx[i] += w.ax[i] * half;', '      if (i === held || i === n - 1) continue;\n      w.vx[i] += w.ax[i] * half;']] },
  { name: 'planets are massless (they pull nobody)', edits: [[MASS, 'w.m[n] = b.kind === PLANET ? 0 : b.m * (b.kind === HOLE ? strength : 1);']] },
  { name: "the well's strength is ignored", edits: [['G * 45 * strength) / (r2 * Math.sqrt(r2))', 'G * 45) / (r2 * Math.sqrt(r2))']] },
  { name: "a system's sun does not pull free bodies", edits: [['const a = (G * massOf(sb, systems[k], k)) / (r2 * d);', 'const a = 0 * (G * massOf(sb, systems[k], k)) / (r2 * d);']] },
  { name: 'planets pull systems', edits: [['if (!b.alive || b.kind === PLANET) continue; // planets do not pull systems', 'if (!b.alive) continue;']] },
  { name: 'a dead body is stepped too', edits: [['      if (!b.alive) continue;\n      if (sb.grab !== null && sb.grab.body === b) held = n;', '      if (sb.grab !== null && sb.grab.body === b) held = n;']] },
  { name: 'the second kick is dropped (drift-kick only)', edits: [['      b.vx = w.vx[i] + w.ax[i] * half;', '      b.vx = w.vx[i];'], ['      b.vy = w.vy[i] + w.ay[i] * half;', '      b.vy = w.vy[i];'], ['      b.vz = w.vz[i] + w.az[i] * half;', '      b.vz = w.vz[i];']] },
  { name: 'reads the clock', edits: [['    const free = sb.free;\n', '    const free = sb.free;\n    void performance.now();\n']] },
  { name: 'draws a random number', edits: [['    const free = sb.free;\n', '    const free = sb.free;\n    void Math.random();\n']] },
  { name: 'the light is never set', edits: [['          b.lx = lx;\n          b.ly = ly;\n          b.lz = lz;\n', '']] },
  { name: 'the kept pull ignores a changed mass', edits: [['seen[i * 5 + 3] !== w.m[i] || ', '']] },
  { name: 'the kept pull ignores a changed place', edits: [['seen[i * 5] !== w.x[i] || ', '']] },
  { name: 'the kept pull ignores a system pushed', edits: [['for (let k = 0; same && k < count * 3; k += 1) if (seenOff[k] !== sb.off[k]) same = false;', '']] },
  { name: 'the kept pull ignores the well', edits: [['same = well === null ? seenWell[0] === 0 : seenWell[0] === 1 && seenWell[1] === well.x && seenWell[2] === well.y && seenWell[3] === well.z;', 'void well;']] },
  { name: 'the kept pull ignores the strength', edits: [['seenStrength === strength && ', '']] },
  { name: 'the free list is rebuilt (a new array)', edits: [['    const free = sb.free;\n', '    sb.free = sb.free.slice();\n    const free = sb.free;\n']] },
  // Part 9: the hearts.
  { name: 'HEARTS: the heart pulls from anywhere', edits: [['if (!(d < reach) || d < heart.r * 0.05) continue;', 'if (d < heart.r * 0.05) continue;'], ['(reach - d) / (reach - whole)', 'Math.max(0.2, (reach - d) / (reach - whole))']] },
  { name: 'HEARTS: nothing is swallowed', edits: [['    if (hearts.length > 0) swallow(sb);\n', '']] },
  { name: 'HEARTS: the swallowed make no sparks', edits: [["if (quiet) continue;", 'continue;']] },
  { name: "HEARTS: the aim's fall sparks in the real sky", edits: [["if (quiet) continue;", '']] },
  { name: 'HEARTS: no fade (a jolt at the edge)', edits: [['const u = d <= whole ? 1 : (reach - d) / (reach - whole);', 'const u = 1;']] },
  { name: 'HEARTS: the strength is ignored', edits: [['G * heart.m * strength * u', 'G * heart.m * u']] },
  { name: 'HEARTS: the heart is pulled along (it drifts)', edits: [['      const a = (G * heart.m * strength', '      (heart as { x: number }).x -= 1e-4;\n      const a = (G * heart.m * strength']] },
  { name: 'HEARTS: pulled in the first kick only (no way back)', edits: [['for (const heart of hearts) heartPull(heart, strength);', 'if (!light) for (const heart of hearts) heartPull(heart, strength);']] },
  { name: 'HEARTS: a heart that changes is not noticed', edits: [['    if (same && !heartsAsSeen()) same = false;\n', '']] },
  { name: 'HEARTS: the hand loses what it holds', edits: [['if (!b.alive || (sb.grab !== null && sb.grab.body === b)) continue;\n        const dx = b.x - heart.x;', 'if (!b.alive) continue;\n        const dx = b.x - heart.x;']] },
  { name: 'HEARTS: the rim is the heart\'s middle', edits: [['> heart.r * heart.r) continue;', '> 1) continue;']] },
  { name: "HEARTS: a heart's mass goes with its radius, not the cube", edits: [['(0.55 * r * r * r) / G', '(0.55 * r * 100) / G']] },
  { name: 'HEARTS: pulls systems too', edits: [['    if (sb.well !== null) {\n      wellAt.x', '    for (const heart of hearts) { if (far.length <= np) far = new Uint8Array(np * 2 + 2); pulls.set([heart.x, heart.y, heart.z, heart.m], 4 * np); far[np++] = 1; }\n    if (sb.well !== null) {\n      wellAt.x']] },
  // BODY EDITOR F5: only holes and the well pull systems from across the galaxy.
  { name: 'F5: a heavy sun pulls systems from anywhere again (pm < 10, by mass)', edits: [['if (far[p] === 0 && r2 > SYS_REACH * SYS_REACH) continue;', 'if (pm < 10 && r2 > SYS_REACH * SYS_REACH) continue;']] },
  { name: 'F5: a hole pulls systems only within reach', edits: [["far[np] = b.kind === HOLE ? 1 : 0;", 'far[np] = 0;']] },
  { name: 'the moving systems do not drift', edits: [['      sb.off[k * 3] += sb.vel[k * 3] * h;\n', '']] },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, LIVESTEP_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) {
    bad += 1;
    console.log(base.stderr.slice(0, 1500));
  }
  for (const p of PLANTS) {
    let text = source;
    let missing = null;
    for (const [from, to] of p.edits) {
      if (!text.includes(from)) {
        missing = from.slice(0, 50);
        break;
      }
      text = text.split(from).join(to); // everywhere: the grid path carries the same lines
    }
    if (missing !== null) {
      console.log(`MISSING ${p.name}: text not in live-step.ts: ${JSON.stringify(missing)}`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(PLANT, text);
    const run = runCheck(PLANT);
    const why = /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why.slice(0, 150)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-live-step: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-live-step: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
