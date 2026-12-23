/** One thing SUNS LIVE AND DIE touches taken out, then the laws' first quarter: what is left of STILL MEANS STILL. node Temp/SUNS-LIVES/without.cjs <name> (on a computer of its own: it changes the files) */
const fs = require('node:fs'), { spawnSync } = require('node:child_process');
const D = 'app/lib/backdrops/starfieldplus/', seen = (t) => t.split('heatSeen(state, k, state.systems[k].heat)').join('state.systems[k].heat');
const OUT = {
  'gas-lit-by-them': [D + 'draw-gas.ts', seen],
  'the-body-and-the-sources': [D + 'draw-behind.ts', seen],
  'the-dust': [D + 'draw-last.ts', seen],
  'the-suns-colour': [D + 'draw-systems.ts', (t) => t.replace('const heatNow = heatSeen(state, k, system.heat);', 'const heatNow = system.heat;')],
  'the-sparkle': [D + 'draw-sparkle.ts', (t) => t.replace('if (source === undefined ||', 'if (source !== undefined || source === undefined ||')],
  'the-bodies': [D + 'draw-bodies.ts', (t) => t.replace('if (shining !== null && state.features.omega && r >= 2.5)', 'if (shining !== null && r < -9)').replace('if (swells > 0) swollen();', '').replace('if (swells >= 1) {', 'if (swells >= 9) {')],
  'the-old-shells-back': [D + 'draw-gas.ts', (t) => t.replace('livedBy(state) !== null ? shown :', 'false ? shown :')],
};
const [file, change] = OUT[process.argv[2]], was = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), now = change(was);
if (now === was) throw new Error(`nothing taken out: ${process.argv[2]}`);
fs.writeFileSync(file, now);
const said = String(spawnSync(process.execPath, ['Temp/check-omega-laws.cjs', '--shard', '1/4'], { encoding: 'utf8', maxBuffer: 1 << 28 }).stdout);
console.log(`LEFT without ${process.argv[2]}: ${said.split('\n').filter((l) => /0\.72\/burning\/gulf\/still/.test(l)).join(' | ') || 'nothing red there'}`);
