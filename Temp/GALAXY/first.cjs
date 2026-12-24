/* One call for the workers: the galaxies asked for, side by side, their gas and a flat look at each. node Temp/GALAXY/first.cjs <out folder> <patch[:key=value...]> ... */
'use strict';
const { spawn } = require('node:child_process'), os = require('node:os');
const [, , out, ...list] = process.argv, run = (args) => new Promise((done) => spawn(process.execPath, args, { stdio: 'inherit', env: { ...process.env, ...(args.box ? { BOX: args.box } : {}) } }).on('close', done));
console.log(`${os.cpus().length} threads`);
let at = 0; const lane = async () => { while (at < list.length) { const it = list[at++], [patch, ...more] = it.split(':'), kv = more.map((m) => m.split('=')), name = (kv.find(([k]) => k === 'as') || [0, it.replace(/[:=]/g, '_')])[1], n = (kv.find(([k]) => k === 'n') || [0, 456])[1]; const box = (kv.find(([k]) => k === 'box') || [])[1], as = (list) => Object.assign(list, { box }); await run(as(['Temp/GALAXY/gas.cjs', `${out}/${name}.maps.gz`, '--patch', patch, '--n', n, ...kv.filter(([k]) => k !== 'as' && k !== 'n' && k !== 'box').flatMap(([k, v]) => [`--${k}`, v])])); await run(as(['Temp/GALAXY/flat.cjs', `${out}/${name}.maps.gz`, `${out}/${name}-flat.png`])); } };
Promise.all(Array.from({ length: Math.max(1, Math.min(8, os.cpus().length - 1)) }, lane)).then(() => process.exit(0));
