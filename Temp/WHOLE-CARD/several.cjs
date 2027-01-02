/* Several sets of stills in one step: node Temp/WHOLE-CARD/several.cjs --file x.whole -- <what stills.cjs takes> -- <and again> */
'use strict';
const { spawnSync } = require('node:child_process'), path = require('node:path'), [head, ...sets] = process.argv.slice(2).join(' ').split(' -- ');
let bad = 0; for (const set of sets) { console.log('=== ' + set); bad += spawnSync(process.execPath, ['--max-old-space-size=6000', path.join(__dirname, 'stills.cjs'), ...head.split(' '), ...set.split(' ')], { stdio: 'inherit' }).status === 0 ? 0 : 1; }
process.exit(bad ? 1 : 0);
