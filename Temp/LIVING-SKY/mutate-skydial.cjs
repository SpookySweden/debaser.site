// Plants bugs in a copy of skydial.ts; Temp/check-omega-skydial.cjs (SKYDIAL_SRC) must go red on each. Unplanted: green first.
// Run: node Temp/LIVING-SKY/mutate-skydial.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 20 * 60_000).unref();
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'skydial.ts');
const CHECK = path.join(__dirname, '..', 'check-omega-skydial.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skydial-plant-'));
const PLANTS = [
  { name: "the middle stop not 1 (clouds)", from: "threeStops(dial, 0.6, 1, 1.3)", to: "threeStops(dial, 0.6, 1.1, 1.3)" },
  { name: "wisps constant", from: "Math.round(threeStops(dial, 48, 96, 144))", to: "96" },
  { name: "wisps 48 at the middle", from: "threeStops(dial, 48, 96, 144)", to: "threeStops(dial, 48, 48, 144)" },
  { name: "depth backwards", from: "threeStops(dial, 0.6, 1, 1.4)", to: "threeStops(dial, 1.4, 1, 0.6)" },
  { name: "suns ignore today", from: "Math.round(threeStops(dial, today * 0.6, today, rich))", to: "Math.round(threeStops(dial, 132, 220, rich))" },
  { name: "a giant offered more than 320", from: "spiral: 320, giant: 320", to: "spiral: 320, giant: 600" },
  { name: "a dwarf at RICH 320", from: "dwarf: 144,", to: "dwarf: 320," },
  { name: "suns below today at RICH", from: "const rich = Math.max(today, RICH_SUNS[kind]);", to: "const rich = RICH_SUNS[kind];" },
  { name: "no clamp on the dial", from: "Math.max(0, Math.min(1, d / SKYDIAL.most))", to: "d / SKYDIAL.most" },
  { name: "a bad dial is 0, not 50", from: "Number.isFinite(dial) ? dial : SKYDIAL.dflt", to: "Number.isFinite(dial) ? dial : 0" },
  { name: "ranks dealt again as the line moves (things jump)", from: "export const shownAt = (rank: number, line: number, soft = 0.04): number => Math.max(0, Math.min(1, (line - rank) / soft + 0.5));", to: "export const shownAt = (rank: number, line: number, soft = 0.04): number => Math.max(0, Math.min(1, (line - ((rank * 7 + line * 13) % 1)) / soft + 0.5));" },
  { name: "a cut, not a fade", from: "(line - rank) / soft + 0.5", to: "(line - rank) / 1e-9 + 0.5" },
  { name: "the dial snaps", from: "return Math.abs(target - cur) <= step ? target : cur + Math.sign(target - cur) * step;", to: "return target;" },
  { name: "the dial takes 5 s", from: "over = 0.5", to: "over = 5" },
  { name: "the dial overshoots", from: "return Math.abs(target - cur) <= step ? target : cur + Math.sign(target - cur) * step;", to: "return Math.abs(target - cur) <= 0 ? target : cur + Math.sign(target - cur) * step;" },
  { name: "sheds at once", from: "shedAfter: 0.4", to: "shedAfter: 0" },
  { name: "gives back as fast as it sheds", from: "backAfter: 4", to: "backAfter: 0.4" },
  { name: "never gives back", from: "g.quickFor >= GOVERN.backAfter && g.level > 0", to: "false" },
  { name: "sheds in the gap between quick and slow", from: "if (g.took > GOVERN.slow) {", to: "if (g.took > GOVERN.quick) {" },
  { name: "one spike sheds (no smoothing)", from: "smooth: 0.15", to: "smooth: 1" },
  { name: "six levels", from: "most: 5, smooth", to: "most: 9, smooth" },
  { name: "wisps none first", from: "wisps: level >= 2 ? 0 : level >= 1 ? 0.5 : 1,", to: "wisps: level >= 1 ? 0 : 1," },
  { name: "part 7 never shed", from: "flow: level < 3,", to: "flow: true," },
  { name: "samples never down", from: "samples: level >= 4 ? 2 / 3 : 1,", to: "samples: 1," },
  { name: "far stars cut at 0.3", from: "starRank: level >= 5 ? 0.7 : 1,", to: "starRank: level >= 5 ? 0.3 : 1," },
  { name: "far stars cut first", from: "starRank: level >= 5 ? 0.7 : 1,", to: "starRank: level >= 1 ? 0.7 : 1," },
];
function run(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, SKYDIAL_SRC: src } });
}
const copy = path.join(dir, 'skydial.ts');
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
