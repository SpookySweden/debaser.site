/* Several pictures at once, each a run of still.cjs: node pc.cjs --host gaming-pc -- ../NEBULA-LIGHT/set.cjs out <list.json>   ([[name, args], ...]; `base`: args for all) */
const { spawn } = require('node:child_process'), path = require('node:path'), fs = require('node:fs');
const { base, all } = JSON.parse(fs.readFileSync(path.join(__dirname, process.argv[3]), 'utf8'));
fs.mkdirSync('out', { recursive: true });
let next = 0, left = all.length;
const go = () => { if (next >= all.length) return; const [name, args] = all[next++]; const c = spawn(process.execPath, [path.join(__dirname, 'still.cjs'), path.join('out', name + '.png'), ...base.split(' '), ...args.split(' ').filter(Boolean).map((a) => a.replace('OLD', path.resolve('old'))), 'hands=2'], { stdio: 'inherit' }); c.on('close', () => { left -= 1; go(); if (left === 0) process.exit(0); }); };
for (let n = 0; n < 4; n += 1) go();
