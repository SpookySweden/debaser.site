/* One cloud of NEBULA LOOK's at growing sizes, twice (on black and before a glow, so that one knows what it hides): node Temp/GALAXY/clouds.cjs <out> */
'use strict';
const { spawn } = require('node:child_process'), out = process.argv[2], R = 0.016, run = (args) => new Promise((ok) => spawn(process.execPath, args, { stdio: 'inherit' }).on('close', ok));
require('node:fs').mkdirSync(out, { recursive: true });
const at = process.argv.indexOf('--between'), { eyeAt } = require('./way.cjs'), S0 = { x: 1, z: 0 }, list = at === -1 ? [0.2, 0.1, 0.05, 0.027, 0.012].map((D) => [D, D]) : (() => { const [a, b] = process.argv[at + 1].split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => [String(a + i).padStart(4, '0'), eyeAt(a + i, S0).D]); })();
const jobs = list.flatMap(([n, D]) => ['0', 'glow'].map((stars) => () => { const l = D / R / Math.hypot(0.8, 0.41, -1.2), from = [0.8 * l, 0.41 * l, -1.2 * l].map((v) => v.toFixed(3)).join(','); return run(['Temp/GALAXY/nebula/Temp/NEBULA-LOOK/still.cjs', `${out}/cloud-${n}-${stars}.png`, 'seed=21', 'age=0.45', `from=${from}`, 'lamps=0.1,0.2,0,0.95,1;-0.35,-0.1,0.2,0.85,0.7;0.3,-0.2,-0.1,0.8,0.5', 'size=384x216', 'focal=1.42', 'big=1', `hands=${at === -1 ? 3 : 2}`, 'lampmarks=0', `stars=${stars}`]); })); let next = 0;
Promise.all(Array.from({ length: 4 }, async () => { while (next < jobs.length) await jobs[next++](); }));
