/* Many tables, some side by side, each in a program of its own (this is what runs on the other computers; asked for by scripts/omega-tables.cjs). node Temp/TRUE-WEB/many.cjs --n 681,682 --out Temp/omega-tables [--at-once 4] [--minutes 45]
   After `--minutes` it stops by itself, and what it started with it: so nobody has to reach this computer to end it. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const left = String(opt('n', '')).split(',').map(Number), out = opt('out', 'Temp/omega-tables'), began = Date.now(), all = left.length, limit = Number(opt('minutes', '45'));
if (!left.every((n) => Number.isInteger(n) && n > 0) || !(limit > 0)) { console.error('--n 681,682'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
let made = 0;
const runs = new Set();
const end = () => { console.log(`${limit} minutes are over: it stops, with ${made} of ${all} tables`); left.length = 0; for (const run of runs) run.kill('SIGKILL'); process.exitCode = 1; setTimeout(() => process.exit(1), 3000); };
const over = setTimeout(end, limit * 60_000);
const one = async () => {
  for (let n = left.shift(); n !== undefined; n = left.shift()) await new Promise((done) => {
    const run = spawn(process.execPath, [path.join(__dirname, 'make.cjs'), '--n', String(n), '--out', out], { stdio: 'inherit', windowsHide: true, env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=6000' } });
    runs.add(run);
    run.on('close', (code) => { runs.delete(run); made += code === 0 ? 1 : 0; done(); });
    run.on('error', () => { runs.delete(run); done(); });
  });
};
Promise.all(Array.from({ length: Math.min(all, Number(opt('at-once', '4'))) }, one)).then(() => { clearTimeout(over); console.log(`${made} of ${all} tables in ${Math.round((Date.now() - began) / 1000)} s`); if (made < all) process.exitCode = 1; });
