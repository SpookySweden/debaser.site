// check-omega-rolls, one seed, with each roll of the steady roll in at a galaxy (rule 6) traced: the camera, the pending dive,
// the hint, where the galaxy aimed at is drawn against the pointer, and what the dive would take there. Compiles this tree
// first (the check's header line) into Temp/cyclical/rolls-trace-out. Log Temp/cyclical/rolls-trace.log.
//   node Temp/cyclical/rolls-trace.cjs [seed]
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const seed = Number(process.argv[2] || 1);
const out = path.resolve('Temp/cyclical/rolls-trace-out');
fs.rmSync(out, { recursive: true, force: true });
const files = ['cyclical/dive.ts', 'cyclical/def.ts', 'starfieldplus/def.ts', 'knobs.ts', 'wheel.ts', 'engine.ts'].map((f) => path.join('app/lib/backdrops', f));
const tsc = spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), ...files, '--outDir', out, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { encoding: 'utf8' });
if (tsc.status !== 0) console.log(`tsc: ${(tsc.stdout + tsc.stderr).slice(0, 600)}`);
let src = fs.readFileSync('Temp/check-omega-rolls.cjs', 'utf8').replace(/\r\n/g, '\n');
const swap = (from, to) => {
  if (src.split(from).length !== 2) throw new Error(`not there once: ${from}`);
  src = src.replace(from, to);
};
swap('for (let seed = 1; seed <= SEEDS; seed += 1) {', `for (let seed = ${seed}; seed <= ${seed}; seed += 1) {`);
swap(
  "      for (let m = 0; m < 60 && state.rung === 'cosmos'; m += 1) {\n        act('wheel-in');\n        run(4);\n      }",
  `      const TR = [];
      const dotK = idx[k];
      TR.push('steady roll at dot ' + dotK + ' pointer ' + env.pointer.x.toFixed(1) + ',' + env.pointer.y.toFixed(1));
      for (let m = 0; m < 60 && state.rung === 'cosmos'; m += 1) {
        act('wheel-in');
        run(4);
        const r = state.cosmos.root;
        const at = S.dotAt(state.cosmos, dotK, env);
        const under = S.dotUnder(state.cosmos, env.pointer.x, env.pointer.y, env, O.DIVE.reach, true);
        TR.push(m + ' cam z ' + r.cam.z.toFixed(2) + ' lift ' + (r.cam.lift ?? 0).toFixed(4) + ' to ' + r.camTo.z.toFixed(2) + ' liftTo ' + (r.camTo.lift ?? 0).toFixed(4) +
          ' | dot at ' + at.x.toFixed(1) + ',' + at.y.toFixed(1) + ' zoom ' + S.dotZoom(state.cosmos, dotK).toFixed(2) +
          ' | under ' + under + (under >= 0 ? ' zoom ' + S.dotZoom(state.cosmos, under).toFixed(2) : '') +
          ' | due ' + (state.due ? JSON.stringify(state.due) : '-') + ' hint ' + (state.hint ? 'y' : '-') + ' glide ' + (r.glide ? 'y' : '-') + ' rung ' + state.rung);
      }
      if (state.rung === 'cosmos') require('fs').writeFileSync('Temp/cyclical/rolls-trace.log', TR.join('\\n') + '\\n');`,
);
src = src.replace("const OUT = path.join(process.env.OMEGA_ROLLS_OUT || path.join(__dirname, 'omega-rolls-out'), 'backdrops');", `const OUT = ${JSON.stringify(path.join(out, 'backdrops'))};`);
const file = path.resolve('Temp/cyclical/rolls-trace-copy.cjs');
fs.writeFileSync(file, src);
fs.rmSync('Temp/cyclical/rolls-trace.log', { force: true });
const run = spawnSync(process.execPath, [file], { encoding: 'utf8', maxBuffer: 1 << 28 });
console.log(`exit ${run.status}`);
console.log((run.stdout + run.stderr).trim().split('\n').slice(-4).join('\n').slice(0, 1500));
console.log(fs.existsSync('Temp/cyclical/rolls-trace.log') ? 'trace written' : 'no failing steady roll');
