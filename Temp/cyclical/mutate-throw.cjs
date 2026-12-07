// The thrown galaxy' check, shown red: each plant breaks one promise in a copy of throw.ts (the real file is never
// touched) and Temp/check-cyclical-throw.cjs, pointed at the copy with THROW_SRC, must fail on it. Unplanted it must be
// green (run first). Run: node Temp/cyclical/mutate-throw.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'throw.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-throw.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'throw-plant-'));
const PLANT = path.join(dir, 'throw.ts');

const PLANTS = [
  { name: "the disc is built with Math.random", from: "const rand = seeded(seed);", to: "const rand = Math.random;" },
  { name: "the seed is ignored (every seed the same disc)", from: "const rand = seeded(seed);", to: "const rand = seeded(1);" },
  { name: "the disc has more mass than asked (stars carry the whole mass again)", from: "(mass - coreM) / (n - 1)", to: "mass / (n - 1)" },
  { name: "stars on twice the circular speed (unbound)", from: "const v = Math.sqrt(", to: "const v = 2 * Math.sqrt(" },
  { name: "the velocity is not added (momentum is not mass x velocity)", from: "vx: vx + velocity[0], vy: vy + velocity[1], vz: vz + velocity[2]", to: "vx, vy, vz" },
  { name: "the stars' own drift is not taken out (x)", from: "let vx = (s.vx ?? 0) - ux;", to: "let vx = (s.vx ?? 0);" },
  { name: "spin is ignored", from: "if (tn > 0 && spin !== 1) {", to: "if (false) {" },
  { name: "spin is applied twice over", from: "vx += (spin - 1) * along * tx;", to: "vx += (spin - 1) * 2 * along * tx;" },
  { name: "a negative spin does not turn the disc round", from: "vx += (spin - 1) * along * tx;", to: "vx += (Math.abs(spin) - 1) * along * tx;" },
  { name: "the disc is not re-centred on `from` (x)", from: "x: from[0] + x,", to: "x: from[0] + s.x," },
  { name: "stars start out to twice the radius", from: "radius * (INNER + (1 - INNER) * Math.sqrt(rand()))", to: "radius * 2 * (INNER + (1 - INNER) * Math.sqrt(rand()))" },
  { name: "ids come back reversed", from: "ids.push(addBody(", to: "ids.unshift(addBody(" },
  { name: "throwGalaxy writes into the stars it was given", from: "    // Own velocity with the galaxy", to: "    (s as { x: number }).x += 0;\n    // Own velocity with the galaxy" },
  { name: "the disc is thick, not flat", from: "export const THICKNESS = 0.02;", to: "export const THICKNESS = 0.8;" },
  { name: "the disc turns clockwise", from: "vx: v * (-Math.sin(p.phi)", to: "vx: v * (Math.sin(p.phi)" },
  { name: "the core is only half its mass", from: "vz: 0, m: coreM,", to: "vz: 0, m: coreM * 0.5," },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, THROW_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in throw.ts`);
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
console.log(bad === 0 ? `mutate-throw: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-throw: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
