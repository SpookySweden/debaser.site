// Plants 20 bugs in a compiled copy of starfieldplus/sim.js; Temp/check-starfieldplus-dots.cjs (run on the copy, timing off)
// must go red on each. Run: node Temp/OMEGA-CROWD/plants-dots.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 15 * 60_000).unref();
const ROOT = path.join(__dirname, '..', '..');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'dots-plants-'));
const B = 'app/lib/backdrops';
const tsc = spawnSync(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), ...['sim', 'def', 'universe', 'powers'].map((n) => `${B}/starfieldplus/${n}.ts`), `${B}/engine.ts`, `${B}/knobs.ts`, '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, encoding: 'utf8' });
const F = 'backdrops/starfieldplus/sim.js';
if (!fs.existsSync(path.join(OUT, F))) {
  console.log(tsc.stdout.slice(0, 2000));
  process.exit(1);
}
const src = fs.readFileSync(path.join(OUT, F), 'utf8');
// (Timing is off for the plants that are about what is drawn; the one that is about speed runs with it on.)
const run = (timed = false) => spawnSync(process.execPath, [path.join(ROOT, 'Temp/check-starfieldplus-dots.cjs'), OUT], { encoding: 'utf8', env: timed ? Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== 'DOTS_PLANTS')) : { ...process.env, DOTS_PLANTS: '1' } });
const first = run();
if (first.status !== 0) {
  console.log('UNPLANTED IS RED:\n' + first.stdout + first.stderr);
  process.exit(1);
}
console.log('unplanted: green');
// [name, what to find (once), what to put there]
const P = [
  ['drawn over a nearer disc (all last)', '        handedTo(s.depth[n]);\n', ''],
  ['drawn under everything', 'handedTo(s.depth[n]);', 'handedTo(-Infinity);'],
  ['drawn when the list is absent', 'state.dots ? listDots(state, state.dots,', 'true ? listDots(state, state.dots ?? { count: 1, x: [10], y: [4], z: [0], tone: [0.3], light: [1] },'],
  ['an older state throws', 'state.dots ? listDots', 'state.dots !== null ? listDots'],
  ['never finished off', '    handedTo(-Infinity);\n', ''],
  ['unlit drawn', 'if (!(lit > 0))', 'if (lit < -5)'],
  ['light ignored', 'lit < 1 ? ', 'false ? '],
  ['tone ignored', 'Math.floor(tone[k] * DOT_TONES)', '7'],
  ['count ignored', 'Math.min(dots.count, x.length)', 'x.length'],
  ['behind the camera', 'layerWhere.depth >= universe_1.NEAR_PLANE && gx', 'gx'],
  ['off the left wraps', 'gx >= 0 && gx < w', 'gx < w'],
  ['off the right wraps', 'gx >= 0 && gx < w', 'gx >= 0'],
  ['the followed ball hides nothing', 'if (hiddenByFollowed(camera, dotSeen.x, dotSeen.y, dotSeen.z))', 'if (false)'],
  ['nearest first', 'Math.min(0xffffffff, Math.floor(layerWhere.depth * 64))', '0xffffffff - Math.min(0xffffffff, Math.floor(layerWhere.depth * 64))'],
  ['the last pass left out', 'shift < 32', 'shift < 24'],
  ['the last two passes left out', 'shift < 32', 'shift < 16'],
  // (A pass too many, shift < 40, was planted and is not here: a fifth pass lands in the spare array and is never read: an equal bug.)
  ['not sorted', '    sortDots(n);\n    return n;', '    return n;'],
  // ("no most" was planted and is not here: the arrays are only MOST_DOTS long and a write past their end is dropped, so taking the limit out changes nothing seen: the same picture, an equal bug.)
  ['two cells each', 'pixels[dotAt[d]] = dotCol[d];', 'pixels[dotAt[d]] = dotCol[d]; pixels[dotAt[d] + 1] = dotCol[d];'],
  ['on empty sky only', 'pixels[dotAt[d]] = dotCol[d];', 'if (pixels[dotAt[d]] === 0) pixels[dotAt[d]] = dotCol[d];'],
  ['in white', 'dotTones[k] = colourOf((k + 0.5) / DOT_TONES)', 'dotTones[k] = 0xffffffff'],
  ['sorted with a function', '    sortDots(n);\n    return n;', '    const q = Array.from(dotOrder.subarray(0, n).fill(0).map((_, i) => i)).sort((a, b) => dotKey[a] - dotKey[b]);\n    q.forEach((v, i) => { dotOrder[i] = v; });\n    return n;'],
];
let missed = 0;
for (const [name, a, b] of P) {
  const places = src.split(a).length - 1;
  if (places !== 1) {
    console.log('PLACES', places, name);
    missed += 1;
    continue;
  }
  fs.writeFileSync(path.join(OUT, F), src.split(a).join(b));
  const r = run(name === 'sorted with a function');
  if (r.status === 0) missed += 1;
  console.log(r.status === 0 ? 'MISSED' : 'caught', '|', name, '|', r.stderr.split('\n')[0].slice(0, 120));
}
fs.writeFileSync(path.join(OUT, F), src);
console.log(missed === 0 ? `all ${P.length} caught` : `missed ${missed}`);
process.exit(missed === 0 ? 0 : 1);
