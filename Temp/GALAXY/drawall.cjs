/* Pictures of several galaxies side by side: node Temp/GALAXY/drawall.cjs <out folder> name:patch[:views[:looks[:set]]] ... (maps in Temp/GALAXY/maps) */
'use strict';
const { spawn } = require('node:child_process'), [, , out, ...list] = process.argv; let next = 0;
const run = (args) => new Promise((done) => spawn(process.execPath, args, { stdio: 'inherit', env: { ...process.env, ...(/box=([\d.]+)/.test(args.join(' ')) ? { BOX: /box=([\d.]+)/.exec(args.join(' '))[1] } : {}) } }).on('close', done));
const lane = async () => { while (next < list.length) { const [name, patch, views = 'whole', looks = '', set = '', as = ''] = list[next++].split(':'); await run(['Temp/GALAXY/draw.cjs', `${process.env.MAPS || (name.startsWith("l") ? "Temp/GALAXY/life" : "Temp/GALAXY/maps")}/${name}.maps.gz`, `${out}/${name}`, '--patch', patch, '--views', views, ...(looks ? ['--looks', looks] : []), ...(set ? ['--set', set] : []), ...(as ? ['--as', as] : [])]); } };
Promise.all(Array.from({ length: 2 }, lane)).then(() => process.exit(0));
