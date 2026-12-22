// The dive's hand-over speed on one computer: main (d38a58d8), main again (the control, its own copy) and EYE WORLDS (dc0696f7), in turns.
// Each round runs all three, the order turned by one each round. Differences are taken inside a round, so a slow minute falls on all three.
const { execSync, spawnSync } = require('node:child_process'); const fs = require('node:fs'); const path = require('node:path'); const os = require('node:os');
const ROUNDS = 7; const [MAIN, MINE] = process.argv.slice(2);
const tsc = require.resolve('typescript/bin/tsc'); const files = ['cyclical/dive', 'cyclical/def', 'starfieldplus/def', 'backdrop.worker', 'knobs', 'engine'].map((f) => `app/lib/backdrops/${f}.ts`);
const ck = path.resolve('Temp/eye-dive-check.cjs'); fs.writeFileSync(ck, execSync(`git show ${MINE}:Temp/check-cyclical-dive.cjs`, { maxBuffer: 1 << 26 }));
const out = {}; const names = ['main', 'control', 'mine'];
for (const name of names) { const src = path.resolve(`Temp/eye-src-${name}`); fs.mkdirSync(src, { recursive: true }); execSync(`git archive ${name === 'mine' ? MINE : MAIN} app/lib tsconfig.json | tar -x -C "${src}"`, { shell: '/bin/bash' }); out[name] = path.resolve(`Temp/eye-dive-${name}`);
  spawnSync(process.execPath, [tsc, ...files, '--outDir', out[name], '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strictNullChecks'], { cwd: src }); if (!fs.existsSync(out[name])) throw new Error('not compiled: ' + name); }
console.log('DIVE', os.cpus()[0].model, os.cpus().length); const got = { main: [], control: [], mine: [] };
for (let n = 0; n < ROUNDS; n += 1) { const row = []; for (let k = 0; k < 3; k += 1) { const name = names[(n + k) % 3]; const r = spawnSync(process.execPath, [ck], { encoding: 'utf8', env: { ...process.env, CYCLICAL_DIVE_OUT: out[name], CYCLICAL_SPEED: 'off' } }); const m = /median ([\d.]+) ms, 95th ([\d.]+) ms/.exec(r.stdout + r.stderr); if (m === null) throw new Error(`${name}: no figure: ${(r.stdout + r.stderr).slice(-400)}`); got[name].push([Number(m[1]), Number(m[2])]); row.push(`${name} ${m[1]}/${m[2]}`); } console.log('DIVE round', n + 1, row.join('  ')); }
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
for (const [w, i] of [['median', 0], ['95th', 1]]) { const of = (x) => mid(got[x].map((v) => v[i])); const d = (x) => got[x].map((v, n) => v[i] - got.main[n][i]); const s = (a) => `${mid(a) >= 0 ? '+' : ''}${mid(a).toFixed(2)} (${Math.min(...a).toFixed(2)} to ${Math.max(...a).toFixed(2)})`;
  console.log(`DIVE ${w}: main ${of('main').toFixed(2)}  control ${of('control').toFixed(2)}  mine ${of('mine').toFixed(2)} ms | control-main ${s(d('control'))} | mine-main ${s(d('mine'))}`); }
