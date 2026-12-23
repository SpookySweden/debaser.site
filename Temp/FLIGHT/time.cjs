/*
 * FLIGHT SPEED on the clock: two trees in turns, each flight in a process of its own, and the table. For the laptop (never SERVER: speed is not measured there).
 *   node Temp/FLIGHT/time.cjs origin/main . [--rounds 3] [--only "spiral long,round heart"] [--jobs 1] [--reps 1]
 * On a machine that does other things too: --reps 3, each picture's least of three.
 * A and B: a folder holding app/lib, or a commit. ms a picture (one step and one drawing): the middle of the rounds.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { FLIGHTS, ROOT } = require('./fly.cjs');
if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'time-flight-'));
const tree = (x, tag) => { if (fs.existsSync(path.join(x, 'app', 'lib'))) return path.resolve(x); const to = path.join(tmp, tag); fs.mkdirSync(to); execFileSync('git', ['archive', '-o', `${to}.tar`, x, 'app/lib'], { cwd: ROOT }); execFileSync('tar', ['-xf', `${tag}.tar`, '-C', tag], { cwd: tmp }); return to; };
const trees = [tree(process.argv[2], 'a'), tree(process.argv[3], 'b')];
const names = arg('--only', '') ? arg('--only').split(',') : Object.keys(FLIGHTS);
const got = Object.fromEntries(names.map((n) => [n, [[], []]]));
const one = (root, name) => new Promise((done) => { const c = spawn(process.execPath, ['--max-old-space-size=3000', path.join(__dirname, 'one.cjs'), root, name], { env: { REPS: arg('--reps', '1'), ...process.env } }); let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.pipe(process.stderr); c.on('close', () => done(JSON.parse(o.split('\n')[0]))); });
const jobs = [];
for (let r = 0; r < Number(arg('--rounds', 3)); r += 1) for (const n of names) jobs.push(async () => { for (const k of r % 2 ? [1, 0] : [0, 1]) got[n][k].push(await one(trees[k], n)); });
const lane = async () => { while (jobs.length) await jobs.shift()(); };
Promise.all(Array.from({ length: Number(arg('--jobs', 1)) }, lane)).then(() => {
  const med = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
  const row = (n, k) => ['rest', 'off', 'mid', 'end', 'slow', 'worst'].map((q) => med(got[n][k].map((g) => g[q])));
  console.log('| flight | at rest | setting off | the middle | coming in | slowest 1 in 20 | the worst |\n|---|---|---|---|---|---|---|');
  const sum = [[], []];
  for (const n of names) { const [a, b] = [row(n, 0), row(n, 1)]; sum[0].push(a); sum[1].push(b); console.log(`| ${n} | ${a.map((x, i) => `${x.toFixed(1)} -> ${b[i].toFixed(1)}`).join(' | ')} |`); }
  console.log(`| all of them, the mean | ${sum[0][0].map((_, i) => sum.map((s) => (s.reduce((t, x) => t + x[i], 0) / s.length).toFixed(1)).join(' -> ')).join(' | ')} |`);
  fs.rmSync(tmp, { recursive: true, force: true });
});
