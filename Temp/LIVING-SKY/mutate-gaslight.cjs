// Plants bugs in a copy of gaslight.ts; Temp/check-omega-gaslight.cjs (GASLIGHT_SRC) must go red on each. Unplanted: green first.
// Run: node Temp/LIVING-SKY/mutate-gaslight.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 20 * 60_000).unref();
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'gaslight.ts');
const CHECK = path.join(__dirname, '..', 'check-omega-gaslight.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gaslight-plant-'));
const PLANTS = [
  { name: 'the light taken from the first sun only (one colour again)', from: 'out.share[i] = w;', to: 'out.share[i] = i === 0 ? w : 0;' },
  { name: 'the farthest suns kept, not the nearest', from: 'if (d2 >= NEAR[at - 1]) continue;', to: 'if (d2 <= NEAR[at - 1]) continue;' },
  { name: 'a dark cloud lit as any', from: "cloud.kind === 'dark' ? 0 : cloud.kind === 'blue'", to: "cloud.kind === 'blue'" },
  { name: 'a blue cloud lit in full', from: "cloud.kind === 'blue' ? GASLIGHT.blue : 1", to: '1' },
  { name: 'hidden suns light it', from: 'if (d2 > most2 || !shown(k)) continue;', to: 'if (d2 > most2) continue;' },
  { name: 'suns light from any distance', from: 'const most = cloud.reach * GASLIGHT.within;', to: 'const most = cloud.reach * 100;' },
  { name: 'heat not in the reach', from: 'out.len[at] = GASLIGHT.base + GASLIGHT.perHeat * s.heat;', to: 'out.len[at] = GASLIGHT.base;' },
  { name: 'shell speed 0', from: '  speed: 260,', to: '  speed: 0,' },
  { name: 'shell 4 times as thick', from: '  thick: 180,', to: '  thick: 720,' },
  { name: 'no falling with the radius', from: '(radius / GASLIGHT.fall) ** 2', to: '0 * (radius / GASLIGHT.fall) ** 2' },
  { name: 'the afterglow never fading', from: '(1 - (v.age - GASLIGHT.life) / GASLIGHT.fade)', to: '1' },
  { name: 'the afterglow reaches 6,000', from: '  range: 600,', to: '  range: 6000,' },
  { name: 'novas never end', from: 'if (n.list[i].age >= GASLIGHT.life + GASLIGHT.fade) n.list.splice(i, 1);', to: ';' },
  { name: 'motion off still shells', from: 'age: motion ? 0 : GASLIGHT.life', to: 'age: 0' },
  { name: 'five shells at once', from: '  atOnce: 2,', to: '  atOnce: 5,' },
  { name: 'the shell not brightening (boost 1)', from: '  boost: 2.2,', to: '  boost: 1,' },
  { name: 'Math.random in the nova', from: 'const nova: Nova = { x, y, z, age: motion ? 0 : GASLIGHT.life, colour };', to: 'const nova: Nova = { x, y, z, age: motion ? 0 : GASLIGHT.life, colour: colour + Math.random() };' },
];
function run(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, GASLIGHT_SRC: src } });
}
const copy = path.join(dir, 'gaslight.ts');
fs.writeFileSync(copy, source);
const first = run(copy);
if (first.status !== 0) {
  console.log('UNPLANTED IS RED:\n' + first.stdout + first.stderr);
  process.exit(1);
}
console.log('unplanted: green');
let bad = 0;
for (const p of PLANTS) {
  if (!source.includes(p.from)) {
    console.log(`PLANT NOT APPLIED: ${p.name}`);
    bad += 1;
    continue;
  }
  fs.writeFileSync(copy, source.replace(p.from, () => p.to));
  const red = run(copy).status !== 0;
  if (!red) bad += 1;
  console.log(`${red ? 'caught' : 'MISSED'}: ${p.name}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad === 0 ? 'all planted faults caught' : `${bad} not caught`);
process.exit(bad === 0 ? 0 : 1);
