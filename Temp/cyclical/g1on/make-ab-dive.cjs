// Builds ab-dive.cjs (not committed: it carries main's two files): check-cyclical-dive's own frame times on main's engine and on
// this branch's, taken in turn (main, mine, mine, main) in one run alone. Compiled once; the two files this branch changes are
// put in by the same transpile for both sides, so nothing else differs.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..');
const FILES = ['cyclical/sim', 'cyclical/crowd/hookup'];
const changed = execFileSync('git', ['diff', '--name-only', 'origin/main...HEAD', '--', 'app'], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n');
if (changed.length !== 2 || !FILES.every((f) => changed.includes(`app/lib/backdrops/${f}.ts`))) throw new Error(`changed: ${changed}`);
const main = Object.fromEntries(FILES.map((f) => [f, execFileSync('git', ['show', `origin/main:app/lib/backdrops/${f}.ts`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })]));
fs.writeFileSync(path.join(__dirname, 'ab-dive.cjs'), `const MAIN = ${JSON.stringify(main)};
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..');
const ts = require('typescript');
const CHECK = path.join(ROOT, 'Temp', 'check-cyclical-dive.cjs');
const line = fs.readFileSync(CHECK, 'utf8').match(/npx tsc ([^\\r\\n]*)/)[1].trim().split(/\\s+/);
const AB = path.join(ROOT, 'Temp', 'ab-dive-out');
fs.rmSync(AB, { recursive: true, force: true });
const args = line.slice();
const at = args.indexOf('--outDir');
if (at < 0) throw new Error('no --outDir in: ' + line.join(' '));
args[at + 1] = path.join(AB, 'mine');
const t = spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), ...args], { cwd: ROOT, encoding: 'utf8' });
if (!fs.existsSync(path.join(AB, 'mine', 'backdrops', 'cyclical', 'dive.js'))) throw new Error('not compiled: ' + t.stdout + t.stderr);
fs.cpSync(path.join(AB, 'mine'), path.join(AB, 'main'), { recursive: true });
const put = (side, f, text) => fs.writeFileSync(path.join(AB, side, 'backdrops', f + '.js'), ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText);
for (const f of Object.keys(MAIN)) {
  put('main', f, MAIN[f]);
  put('mine', f, fs.readFileSync(path.join(ROOT, 'app', 'lib', 'backdrops', f + '.ts'), 'utf8'));
}
for (const side of ['main', 'mine', 'mine', 'main']) {
  const r = spawnSync(process.execPath, [CHECK], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, CYCLICAL_SPEED: 'off', CYCLICAL_DIVE_OUT: path.join(AB, side) } });
  for (const l of r.stdout.split('\\n')) if (/median .* ms/.test(l)) console.log('AB ' + side + ': ' + l.trim());
  console.log('AB ' + side + ': exit ' + r.status + (r.status ? ' ' + (r.stderr.match(/AssertionError[^\\n]*|Error:[^\\n]*/) || [''])[0].slice(0, 200) : ''));
}
fs.rmSync(AB, { recursive: true, force: true });
`);
console.log('written');
