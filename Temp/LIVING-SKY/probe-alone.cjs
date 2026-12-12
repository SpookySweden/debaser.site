// Scratch: check-cyclical-dive section 9 ("the picture is the galaxy's alone") read rather than asserted. Runs the check's own
// text (its compiled copy, Temp/cyclical-dive-out: run `node scripts/run-checks.cjs --only check-cyclical-dive` first) with every
// claim logged instead of thrown, and at each section 9 picture: where the cells part, and whether a second plain render of the same
// sky parts from the first (the sky's own state moving between two pictures, not OMEGA drawing over it).
// Run: node Temp/LIVING-SKY/probe-alone.cjs
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
// (It compiles first itself, so one heavy-step run does both wherever it lands.)
require('node:child_process').spawnSync(process.execPath, ['scripts/run-checks.cjs', '--only', 'check-cyclical-dive'], { cwd: path.join(__dirname, '..', '..'), stdio: 'ignore' });
const file = path.join(__dirname, '..', 'check-cyclical-dive.cjs');
let src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const swap = (from, to) => {
  if (!src.includes(from)) throw new Error(`anchor missing: ${from.slice(0, 60)}`);
  src = src.replace(from, to);
};
swap('const ok = (condition, message) => {\n  assert.ok(condition, message);', 'const ok = (condition, message) => {\n  if (!condition) console.log(`RED  ${message}`);');
swap("  assert.deepEqual(through, own, 'every picture", "  ok(JSON.stringify(through) === JSON.stringify(own), 'every picture");
swap(
  "      ok(over === 0, `the picture is the galaxy's alone",
  `      {
        const again = new Uint32Array(w * h);
        SFP.render(state.galaxy, O.galaxyValues(state, v), again, palette, env);
        let twice = 0;
        for (let i = 0; i < bare.length; i += 1) if (again[i] !== bare[i]) twice += 1;
        let x0 = w, x1 = -1, y0 = h, y1 = -1;
        const some = [];
        for (let i = 0; i < bare.length; i += 1) if (shown[i] !== bare[i] && (bare[i] !== 0 || zoom !== far)) {
          const x = i % w, y = Math.floor(i / w);
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
          if (some.length < 6) some.push(\`(\${x},\${y}) \${shown[i].toString(16)} vs \${bare[i].toString(16)}\`);
        }
        console.log(\`9: \${stage} zoom \${zoom.toFixed(0)}: \${over} cells part [x \${x0}-\${x1}, y \${y0}-\${y1}] \${some.join(' ')}; a second plain render parts from the first by \${twice}\`);
      }
      ok(over === 0, \`the picture is the galaxy's alone`,
);
const m = new Module(file, module);
m.filename = file;
m.paths = Module._nodeModulePaths(path.dirname(file));
m._compile(src, file);
