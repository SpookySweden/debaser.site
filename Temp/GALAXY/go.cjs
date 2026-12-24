/* Gas and pictures in one go: node Temp/GALAXY/go.cjs <out folder> "<gas arguments as first.cjs takes them, with as=>" ... [-- draw arguments] */
'use strict';
const { spawn } = require('node:child_process'), os = require('node:os'), at = process.argv.indexOf('--', 3), list = process.argv.slice(3, at === -1 ? undefined : at), more = at === -1 ? [] : process.argv.slice(at + 1), out = process.argv[2];
const run = (args) => new Promise((done) => spawn(process.execPath, args, { stdio: 'inherit' }).on('close', done)); let next = 0;
const lane = async () => { while (next < list.length) { const it = list[next++], kv = Object.fromEntries(it.split(':').slice(1).map((m) => m.split('='))), patch = it.split(':')[0]; await run(['Temp/GALAXY/first.cjs', out, it]); await run(['Temp/GALAXY/draw.cjs', `${out}/${kv.as}.maps.gz`, `${out}/${kv.as}`, '--patch', patch, '--n', kv.n || '456', ...more]); } };
Promise.all(Array.from({ length: Math.min(6, os.cpus().length - 1) }, lane)).then(() => process.exit(0));
