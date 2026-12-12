// Plants bugs in a copy of field.ts; Temp/check-omega-field.cjs (FIELD_SRC) must go red on each. Unplanted: green first.
// Run: node Temp/LIVING-SKY/mutate-field.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 15 * 60_000).unref();
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'field.ts');
const CHECK = path.join(__dirname, '..', 'check-omega-field.cjs');
const source = fs.readFileSync(REAL, 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'field-plant-'));
const PLANTS = [
  { name: 'the gas as wide as the stars (armNarrow = armWide)', from: 'armNarrow: 0.05,', to: 'armNarrow: 0.09,' },
  { name: 'the stage ignored by the gas', from: 'const stageGas = STAGE_GAS[stage] ?? 1;', to: 'const stageGas = 1;' },
  { name: 'the stage ignored by the young gas', from: 'const stageYoung = STAGE_YOUNG[stage] ?? 0;', to: 'const stageYoung = 1;' },
  { name: 'lumps off (every stretch alike)', from: 'return FIELD.lumpLeast + (1 - FIELD.lumpLeast) * smooth(0.25, 0.65, u);', to: 'return 1;' },
  { name: 'the lumps drawn without their blocks (an arm can be all poor)', from: 'for (let i = 0; i < 4 && n + i < count; i += 1) out[n + i] = (quarter[i] + random()) / 4;', to: 'for (let i = 0; i < 4 && n + i < count; i += 1) out[n + i] = random();' },
  { name: 'the dust on the gas line (not the inner edge)', from: 'dustShift: 0.035,', to: 'dustShift: 0,' },
  { name: 'the young gas on the dust side', from: 'youngShift: -0.03,', to: 'youngShift: 0.035,' },
  { name: 'the gas as tall as the stars', from: 'gasHeight: 90,', to: 'gasHeight: 900,' },
  { name: 'the middle not cleared of gas', from: 'clearFrom: 0.1,\n  clearTo: 0.24,', to: 'clearFrom: 0.001,\n  clearTo: 0.002,' },
  { name: 'a giant as gassy as a spiral', from: 'giant: 0.12 };', to: 'giant: 1 };' },
  { name: 'dust gone with the stage', from: 'export const DUST_KEEPS = 0.5;', to: 'export const DUST_KEEPS = 0;' },
  { name: 'young gas kept when fading', from: 'burning: 0.5, fading: 0,', to: 'burning: 0.5, fading: 1,' },
  { name: 'Math.random in the lumps', from: 'const random = seeded((seed ^ 0x2c1b3c6d ^ Math.imul(arm + 1, 0x9e3779b1)) >>> 0);', to: 'const random = Math.random;' },
  { name: 'the gas never ends at the edge', from: 'const outer = 1 - smooth(R, FIELD.gasEdge * R, r);', to: 'const outer = 1;' },
  { name: 'the stars follow the arms hard', from: 'starsLift: 0.5,', to: 'starsLift: 0.95,' },
  { name: 'the stars with no arm lift (a smooth disc)', from: 'starsLift: 0.5,', to: 'starsLift: 0,' },
  { name: 'the stars never fade at the edge (a giant fills the frame)', from: 'const edge = 1 - smooth(FIELD.starsEdge * R, FIELD.starsOut * R, kind', to: 'const edge = 1 - 0 * smooth(FIELD.starsEdge * R, FIELD.starsOut * R, kind' },
  { name: 'a dwarf whose stars are thinner than its gas', from: 'dwarfStars: 330,\n  dwarfGas: 230,', to: 'dwarfStars: 150,\n  dwarfGas: 230,' },
  { name: "a lump blended without the arm's life (a pop where a spur begins)", from: 'const weight = alive * Math.exp(', to: 'const weight = Math.exp(' },
  { name: 'a dwarf as starry as a spiral', from: 'dwarfShare: 0.35,', to: 'dwarfShare: 1,' },
  { name: 'the sun you stand at counted near', from: 'if (d < 1e-6) continue;', to: '' },
  { name: 'gas between the arms as thick as in them', from: 'flat: 0.12,', to: 'flat: 0.6,' },
  { name: 'no vertical thinning of the stars', from: 'sky = Math.exp(-ay / FIELD.starsHeight);', to: 'sky = 1;' },
  { name: 'the arms drawn without their own pitch (all one angle)', from: 'const side = r * l.sin * d;', to: 'const side = r * 0.3 * d;' },
  { name: 'the stage moves the stars', from: 'o.stars = clamp01(stars * sky * edge);', to: 'o.stars = clamp01(stars * sky * edge * Math.max(0.3, stageGas));' },
  { name: 'starsAt reads the gas', from: 'return field.at(x, y, z, SCRATCH).stars;', to: 'return field.at(x, y, z, SCRATCH).gas;' },
  { name: 'fieldFor forgets (a new field each ask)', from: 'let f = KEPT.get(key);', to: 'let f: Field | undefined;' },
  { name: 'a giant with arms', from: "      nGas = 0.3;\n      nDust = 0.3;\n      nYoung = 0.3;\n      bulge = Math.exp(-(x * x + z * z + 4 * y * y) / (bulgeW * bulgeW));", to: "      nGas = 0.3;\n      nDust = 0.3;\n      nYoung = 0.3;\n      armBump = 0.5;\n      bulge = Math.exp(-(x * x + z * z + 4 * y * y) / (bulgeW * bulgeW));" },
];
const run = (src) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, FIELD_SRC: src } });
const copy = path.join(dir, 'field.ts');
// The copy lives in a temp folder; its imports are resolved by the check's own loader (./layout, ../starfieldplus/universe), as the real file's are.
fs.writeFileSync(copy, source);
const first = run(copy);
if (first.status !== 0) {
  console.log('UNPLANTED IS RED:\n' + first.stdout + first.stderr);
  process.exit(1);
}
let missed = 0;
for (const plant of PLANTS) {
  if (!source.includes(plant.from)) { console.log(`PLANT NOT FOUND: ${plant.name}`); missed += 1; continue; }
  fs.writeFileSync(copy, source.replace(plant.from, plant.to));
  const out = run(copy);
  if (out.status === 0) { console.log(`MISSED: ${plant.name}`); missed += 1; } else console.log(`caught: ${plant.name}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(missed === 0 ? 'all planted faults caught' : `${missed} not caught`);
process.exit(missed === 0 ? 0 : 1);
