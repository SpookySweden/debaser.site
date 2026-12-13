// How far out the innermost world is, in sun radii, over the check's universes (for V4a's sinking-pair rule).
const path = require('path'); const fs = require('fs'); const ts = require('typescript');
const file = path.join(__dirname, '../../../app/lib/backdrops/starfieldplus/universe.ts');
const mod = { exports: {} };
new Function('module', 'exports', 'require', ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 1, target: 7 } }).outputText)(mod, mod.exports, require);
const r = [];
for (const s of [11, 12, 13, 14, 15]) for (const sys of mod.exports.makeUniverse(s)) if (sys.planets.length) r.push(Math.min(...sys.planets.map((p) => p.a)) / sys.radius);
r.sort((a, b) => a - b);
const q = (f) => r[Math.floor(f * (r.length - 1))].toFixed(2);
console.log('systems', r.length, 'inner/radius: min', q(0), 'p10', q(0.1), 'p50', q(0.5), 'p90', q(0.9), 'max', q(1));
