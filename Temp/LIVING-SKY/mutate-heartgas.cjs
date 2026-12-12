// Plants bugs in a copy of heartgas.ts; Temp/check-omega-heartgas.cjs (HEARTGAS_SRC) must go red on each.
// Run: node Temp/LIVING-SKY/mutate-heartgas.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 25 * 60_000).unref();
const BD = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const CHECK = path.join(__dirname, '..', 'check-omega-heartgas.cjs');
const SRC = fs.readFileSync(path.join(BD, 'starfieldplus', 'heartgas.ts'), 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'heartgas-plant-'));
const file = path.join(dir, 'heartgas.ts');
const P = (name, from, to) => ({ name, from, to });
const PLANTS = [
  P('the inward part\'s sign flipped (it climbs out)', 'g.rho[k] -= HEARTGAS.inward * turn * g.rho[k];', 'g.rho[k] += HEARTGAS.inward * turn * g.rho[k];'),
  P('the heart\'s own way ignored (always one way)', 'g.phi[k] += way * turn;', 'g.phi[k] += turn;'),
  P('its way (the run\'s line) ignores the heart\'s way', 'let [tx, ty, tz] = [way * (-s * e1[0] + c * e2[0]), way * (-s * e1[1] + c * e2[1]), way * (-s * e1[2] + c * e2[2])];', 'let [tx, ty, tz] = [-s * e1[0] + c * e2[0], -s * e1[1] + c * e2[1], -s * e1[2] + c * e2[2]];'),
  P('slower the nearer (the law upside down)', 'Math.pow((HEARTGAS.discIn * unit) / Math.max(1e-6, rho), 1.5)', 'Math.pow(Math.max(1e-6, rho) / (HEARTGAS.discIn * unit), 1.5)'),
  P('the law with the wrong power', 'Math.max(1e-6, rho), 1.5)', 'Math.max(1e-6, rho), 1)'),
  P('48 not 24', 'most: 24,', 'most: 48,'),
  P('the reach four gulfs, not three', 'reach: 3,', 'reach: 4,'),
  P('runs up to 9 cells', 'runMost: 6,', 'runMost: 9,'),
  P('runs of one cell at the least', 'runLeast: 2,', 'runLeast: 1,'),
  P('the run the same everywhere', 'g.run[k] = Math.round(HEARTGAS.runLeast + (HEARTGAS.runMost - HEARTGAS.runLeast) * clamp01((quick - far) / (1 - far)));', 'g.run[k] = HEARTGAS.runLeast;'),
  P('dealt again at the edge, not the reach', 'g.rho[k] = reach * (1 - HEARTGAS.spread * hash01(k * 13 + 5, g.cycle[k] * 3 + 2));', 'g.rho[k] = edge;'),
  P('never dealt again (it sinks through the disc)', '    if (g.rho[k] <= edge) {\n      g.fallen += 1;\n      deal(g, k, reach);\n    }\n', ''),
  P('the disc\'s edge not kept (drawn inside it)', '    if (g.rho[k] <= edge) {', '    if (g.rho[k] <= edge * 0.5) {'),
  P('farthest taken first', 'if (d < bestD) [best, bestD] = [i, d];', 'if (-d < bestD) [best, bestD] = [i, -d];'),
  P('the still cloud off only where taken', 'if (Math.hypot(w.x - heart.x, w.y - heart.y, w.z - heart.z) < reach) g.stillOff[i] = 1;', 'if (false) g.stillOff[i] = 1;'),
  P('the still cloud off for the unlit too', 'if (!(w.light > 0)) continue;\n    if (Math.hypot(w.x - heart.x, w.y - heart.y, w.z - heart.z) < reach) g.stillOff[i] = 1;', 'if (Math.hypot(w.x - heart.x, w.y - heart.y, w.z - heart.z) < reach) g.stillOff[i] = 1;'),
  P('the still cloud off beyond the reach', 'if (Math.hypot(w.x - heart.x, w.y - heart.y, w.z - heart.z) < reach) g.stillOff[i] = 1;', 'if (Math.hypot(w.x - heart.x, w.y - heart.y, w.z - heart.z) < reach * 1.5) g.stillOff[i] = 1;'),
  P('the care share ignored', 'const room = Math.max(0, Math.min(most, Math.floor(most * clamp01(share) + 1e-9)));', 'const room = most;'),
  P('the care share sheds one at a time', 'Math.floor(most * clamp01(share) + 1e-9)', 'Math.ceil(most * Math.sqrt(clamp01(share)))'),
  P('a streamer pops (no fade)', 'g.light[k] += Math.max(-step * 0.3, Math.min(step * 0.3, to - g.light[k]));', 'g.light[k] = to;'),
  P('the heart never waits', 'typeof p95 === \'number\' && Number.isFinite(p95) && p95 <= HEARTGAS.waitOver', 'true'),
  P('it waits at 40 ms, not 25', 'waitOver: 25,', 'waitOver: 40,'),
  P('not in the plane (rises with the heart\'s normal)', 'const up = g.rise[k] * rho;', 'const up = g.rise[k] * rho * 40;'),
  P('the way not unit', 'g.tx[k] = tx / t;', 'g.tx[k] = tx / t * 2;'),
  P('the heat never rises', 'g.heat[k] = smooth(2 * edge, edge, rho);', 'g.heat[k] = 0;'),
  P('not deterministic (Math.random)', 'g.phi[k] = hash01(k * 31 + 7, g.cycle[k]) * Math.PI * 2;', 'g.phi[k] = Math.random() * Math.PI * 2;'),
  P('the disc\'s edge of 9 radii, not 13', 'discOut: 13,', 'discOut: 9,'),
  P('the inward share 0.05, the old number (one a 14 s, so one a second fails)', 'inward: 0.8,', 'inward: 0.05,'),
];
const run = (src) => {
  fs.writeFileSync(file, src);
  return spawnSync(process.execPath, [CHECK], { env: { ...process.env, HEARTGAS_SRC: file }, encoding: 'utf8', timeout: 5 * 60_000 });
};
const first = run(SRC);
if (first.status !== 0) {
  console.log('UNPLANTED IS RED:\n' + first.stdout + first.stderr);
  process.exit(1);
}
console.log('unplanted: green');
let bad = 0;
for (const p of PLANTS) {
  if (SRC.split(p.from).length !== 2) {
    console.log(`PLANT NOT APPLIED: ${p.name}`);
    bad += 1;
    continue;
  }
  const red = run(SRC.replace(p.from, () => p.to)).status !== 0;
  if (!red) bad += 1;
  console.log(`${red ? 'caught' : 'MISSED'}: ${p.name}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad === 0 ? 'all planted faults caught' : `${bad} not caught`);
process.exit(bad === 0 ? 0 : 1);
