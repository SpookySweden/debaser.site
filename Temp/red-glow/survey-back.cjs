/**
 * WHOLE's way back into a galaxy, over many galaxies (check-omega-survey's "galaxy" part, as it stands, for each): its kind, stage and age as it was left
 * and as it is come back to, and how many cells the last picture of the way back differs by; and how many two pictures a moment apart, never left, do.
 *   node Temp/red-glow/survey-back.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', 'check-omega-survey.cjs');
let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (a, b) => { if (text.split(a).length !== 2) throw new Error('not once: ' + a); text = text.replace(a, () => b); };
swap(".find((i) => i !== home && cosmos.rails.matterIn[i] !== 1)", ".filter((i) => i !== home && cosmos.rails.matterIn[i] !== 1)[globalThis.NTH]");
swap("  const before = run.draw();\n  const { system,", "  const before = run.draw();\n  run.step(); const next = run.draw(); const live = same(before, next);\n  const was = { stage: state.phase.place.stage, age: galaxy.age, sky: state.sky?.length };\n  const { system,");
const at = text.indexOf("  ok(last !== null && same(last, before)");
const end = text.indexOf('\n', at);
text = `${text.slice(0, at)}  console.log(\`galaxy \${globalThis.NTH} dot \${state.dot} kind \${state.galaxy.systems.length}: left \${was.stage} \${was.age?.toFixed(3)}, back \${state.phase.place.stage} \${galaxy.age?.toFixed(3)}; \${(100 * same(last, next) / before.length).toFixed(1)}% differ (a moment apart, never left: \${(100 * live / before.length).toFixed(1)}%); lit \${before.filter((p) => p !== 0).length}\`); return;${text.slice(end)}`;
process.argv.push('--only', 'galaxy');
const Module = require('node:module');
for (const n of [0, 1, 2, 5, 40, 77, 140, 300, 500, 700, 900, 1200, 1500, 1800]) {
  globalThis.NTH = n;
  try { const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(text, file); } catch (e) { console.log(`galaxy ${n}: ${String(e.message).split('\n')[0]}`); }
}
