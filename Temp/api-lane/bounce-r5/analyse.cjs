// Frame-by-frame comparison of TODAY's drawOpening (git sha, default 8300559c) and this tree's: mean luma per frame, per-frame
// mean abs difference, the lit reach per frame. Run from the worktree root: node Temp/api-lane/bounce-r5/analyse.cjs [sha] [wallMs] [frames]
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const MAIN = process.env.DEB_MAIN || 'C:/DRIVES/G/debaser.site/node_modules';
const harness = require('./motion-harness.cjs');
const sha = process.argv[2] || '8300559c';
const WALL = Number(process.argv[3] || 100);
const TO = Number(process.argv[4] || 450);
const TMP = path.join('Temp', 'api-lane', 'analyse-tmp');
function compile(srcLib, outDir) {
  fs.rmSync(outDir, { recursive: true, force: true });
  const files = ['sim.ts', 'def.ts', 'dive.ts'].map((f) => path.join(srcLib, 'backdrops', 'cyclical', f));
  const r = spawnSync(process.execPath, [MAIN + '/typescript/bin/tsc', ...files, '--outDir', outDir, '--rootDir', srcLib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { encoding: 'utf8' });
  if (!fs.existsSync(path.join(outDir, 'backdrops', 'cyclical', 'darkmatter.js'))) throw new Error('compile: ' + (r.stdout + r.stderr).slice(0, 500));
}
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
const todayLib = path.join(TMP, 'today-lib');
fs.cpSync(path.join('app', 'lib'), todayLib, { recursive: true });
const old = spawnSync('git', ['show', `${sha}:app/lib/backdrops/cyclical/darkmatter.ts`], { encoding: 'utf8', maxBuffer: 1 << 26 });
fs.writeFileSync(path.join(todayLib, 'backdrops', 'cyclical', 'darkmatter.ts'), old.stdout);
compile(todayLib, path.join(TMP, 'today-out'));
compile(path.join('app', 'lib'), path.join(TMP, 'mine-out'));
const [W, H] = [480, 270];
function frames(dir) {
  const h = harness(dir, 1169, [W, H]);
  const out = [h.at(0)];
  for (let i = 1; i <= TO; i += 1) out.push(h.frame(WALL));
  return out;
}
const a = frames(path.join(TMP, 'today-out'));
const b = frames(path.join(TMP, 'mine-out'));
const luma = (f) => { let s = 0; for (let i = 0; i < f.length; i += 3) s += 0.3 * f[i] + 0.59 * f[i + 1] + 0.11 * f[i + 2]; return s / (f.length / 3); };
const diff = (f, g) => { let s = 0; for (let i = 0; i < f.length; i += 1) s += Math.abs(f[i] - g[i]); return s / f.length; };
const rows = [];
for (let i = 0; i <= TO; i += 1) rows.push({ t: (i * WALL) / 1000, la: luma(a[i]), lb: luma(b[i]), d: diff(a[i], b[i]) });
console.log('t(s)  lumaToday lumaNew  absdiff');
for (let i = 0; i <= TO; i += 5) console.log(rows[i].t.toFixed(1).padStart(5), rows[i].la.toFixed(2).padStart(9), rows[i].lb.toFixed(2).padStart(8), rows[i].d.toFixed(3).padStart(8));
let firstSame = -1;
for (let i = TO; i >= 0; i -= 1) if (rows[i].d > 0.0001) { firstSame = i + 1; break; }
console.log('last differing frame at', ((firstSame - 1) * WALL) / 1000, 's; identical after:', firstSame <= TO);
let jumpA = 0, jumpB = 0, at = '';
for (let i = 1; i <= TO; i += 1) { const ja = Math.abs(rows[i].la - rows[i - 1].la), jb = Math.abs(rows[i].lb - rows[i - 1].lb); if (ja > jumpA) jumpA = ja; if (jb > jumpB) { jumpB = jb; at = rows[i].t; } }
console.log('max frame-to-frame luma step: today', jumpA.toFixed(3), 'new', jumpB.toFixed(3), 'at', at);
