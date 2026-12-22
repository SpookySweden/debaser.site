/**
 * With THE SPARKLE off, is every dot the site's as it was? `node Temp/SPARKLE/same.cjs <a commit from before>`: the same scenes drawn by that commit's files and by
 * these, off; and STARFIELDPLUS by itself with it on (it is never given one).
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { load, ROOT } = require('./kit.cjs');
const { galaxy, enter } = require('./sky.cjs');
const old = process.argv[2];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sparkle-old-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
for (const file of execFileSync('git', ['ls-tree', '-r', '--name-only', old, '--', 'app/lib', 'app/theme'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => /\.(ts|css)$/.test(f))) {
  const to = path.join(tmp, file);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, execFileSync('git', ['show', `${old}:${file}`], { cwd: ROOT, maxBuffer: 1 << 26 }));
}
const trees = [load(tmp, 'before'), load(undefined, 'off', ['cyclical/sparkle.ts', 'on: true', 'on: false']), load(undefined, 'on')];
// (Near a hole it draws less on a slow machine, by the clock: held still, so that only the code can differ.)
for (const K of trees) K.at('starfieldplus/grand').CARE.now = () => 0;
let bad = 0;
const differs = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; return n; };
const { dot } = galaxy(trees[0]);
for (const [name, view, zoom, at] of [['whole, young', 'whole', 0.57, 20], ['close, young', 'within', 0.3, 20.5], ['whole, old', 'whole', 0.57, 45]]) {
  const [before, off, on] = trees.map((K) => { const v = enter(K, { dot, at, w: 240, h: 160, view, zoom, warm: 8 }); let p; for (let k = 0; k < 6; k += 1) p = v.frame(); return Uint32Array.from(p); });
  const n = differs(before, off);
  if (n > 0) bad += 1;
  console.log(`${n === 0 ? 'ok  ' : 'FAIL'} ${name}: ${n} dots differ with it off; ${differs(before, on)} with it on`);
}
const plain = trees.map((K) => {
  const St = K.at('starfieldplus/sim');
  const { STARFIELD_PLUS_DEF } = K.at('starfieldplus/def');
  let seed = 7;
  const env = { w: 240, h: 160, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground: K.ground, still: false };
  const state = St.starfieldplusEngine.init(env, STARFIELD_PLUS_DEF.defaults);
  const p = new Uint32Array(240 * 160);
  for (let k = 0; k < 120; k += 1) { St.starfieldplusEngine.step(state, STARFIELD_PLUS_DEF.defaults, env); if (k > 100) { p.fill(0); St.starfieldplusEngine.render(state, STARFIELD_PLUS_DEF.defaults, p, K.palette, env); } }
  return p;
});
const n = differs(plain[0], plain[2]);
if (n > 0) bad += 1;
console.log(`${n === 0 ? 'ok  ' : 'FAIL'} STARFIELDPLUS by itself: ${n} dots differ, ${plain[0].filter((c) => c !== 0).length} lit`);
process.exitCode = bad ? 1 : 0;
