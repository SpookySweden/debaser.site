// The raycast check shown red: each plant breaks one promise in a copy of raycast.ts (the real file is never touched) and
// Temp/check-terrain-raycast.cjs, pointed at the copy with RAYCAST_SRC, must fail on it. Unplanted it must be green (run
// first). Run: node Temp/terrain/mutate-raycast.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 14 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain', 'raycast.ts');
const CHECK = path.join(__dirname, '..', 'check-terrain-raycast.cjs');
// (Line ends made plain: a Windows checkout (core.autocrlf) has CRLF, and the plants spanning lines are written with \n.)
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'raycast-plant-'));
const PLANT = path.join(dir, 'raycast.ts');

const PLANTS = [
  { name: "the skyline taken where the ground starts, not its farthest reach (TERRAIN T5c)", from: 'const lo = yb < psiStart ? yb : psiStart;', to: 'const lo = psiStart;' },
  { name: 'the skyline a part of a row low (TERRAIN T5c)', from: '(Math.tan(Math.max(-HALF_PI, Math.min(HALF_PI, topPsi))) * alen) / k;', to: '(Math.tan(Math.max(-HALF_PI, Math.min(HALF_PI, topPsi))) * alen) / k + 0.02;' },
  { name: 'no y-buffer (every far point repaints from the nearest row: far overwrites near)', from: '          if (far > 0 ? psi > yb : psi < yb) {', to: '          ri = far > 0 ? 0 : rows - 1;\n          if (true) {' },
  { name: "curvature's sign flipped (the walk circles from the far side)", from: 'const c = Math.cos(theta);', to: 'const c = -Math.cos(theta);' },
  { name: 'heights ignored', from: '\n          h = heightAt(qx, qy, qz, fp) || 0;', to: '\n          h = (heightAt(qx, qy, qz, fp), 0);' },
  { name: 'columns taken as vertical planes (tilt dropped)', from: '    let nx = eay * dz - eaz * dy;\n    let ny = eaz * dx - eax * dz;\n    let nz = eax * dy - eay * dx;', to: '    let nx = cy * eaz - cz * eay;\n    let ny = cz * eax - cx * eaz;\n    let nz = cx * eay - cy * eax;' },
  { name: 'no interpolation (stairs: a row takes the nearer march point)', from: 'let mu = den !== 0 ? -(prevA * rb - prevB * alen) / den : 0;', to: 'let mu = 0;' },
  { name: 'fixed steps', from: 'let nt = tau + fp / rho;', to: 'let nt = tau + 0.02 / rho;' },
  { name: 'fp stepped (rounded to a power of two)', from: '          fp = kp * Math.sqrt(rax * rax + ray * ray + raz * raz);\n          if (fp < FP_MIN) fp = FP_MIN;', to: '          fp = kp * Math.sqrt(rax * rax + ray * ray + raz * raz);\n          if (fp < FP_MIN) fp = FP_MIN;\n          fp = Math.pow(2, Math.round(Math.log2(fp)));' },
  { name: 'hit flag inverted for misses', from: '      out.hit[idx] = 0;\n      out.gx[idx] = gxx;', to: '      out.hit[idx] = 1;\n      out.gx[idx] = gxx;' },
  { name: 'gap wrong (height over the middle, not over the ground)', from: '      let gap = ml - 1;', to: '      let gap = ml;' },
  { name: 'an input mutated', from: '  const cols = us.length;', to: '  (us as number[])[0] = us[0];\n  const cols = us.length;' },
  { name: 'Math.random', from: '    const u = us[c];', to: '    const u = us[c] + Math.random() * 0;' },
  { name: 'no landing on the horizon', from: 'if (tau < thT && nt > thT) nt = thT;', to: '' },
  { name: 'the tallest ground ignored (no walk past the horizon)', from: 'Math.min(Math.PI, thT + Math.acos(Math.min(1, rho / rhoE)))', to: 'thT' },
  { name: 'the second side never walked (a camera looking down loses rows)', from: 'if (far > 0 ? psiMax < psiB0 - SKIP_MARGIN : psiMin > psiB0 + SKIP_MARGIN) continue;', to: 'if (side === 1) continue;' },
  { name: 'far is always up the screen', from: 'const far = wrap(psiBT - psiB0) >= 0 ? 1 : -1;', to: 'const far = 1;' },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, RAYCAST_SRC: src }, timeout: 120_000 });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).trim().split('\n').slice(-1)[0]}`);
  if (base.status !== 0) {
    console.log(base.stdout + base.stderr);
    bad += 1;
  }
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in raycast.ts`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(PLANT, source.replace(p.from, p.to));
    const run = runCheck(PLANT);
    const why = /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? /Error: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why.slice(0, 170)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-raycast: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-raycast: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
