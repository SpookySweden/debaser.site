/* The prototype as one diff against this tree's nebula folder: node Temp/nebula-body/diff.cjs <out.diff> */
const { spawnSync } = require('child_process'), path = require('path'), fs = require('fs');
const dir = path.join(require('./proto.cjs')(), 'app/lib/backdrops/starfieldplus/nebula'), here = 'app/lib/backdrops/starfieldplus/nebula';
const d = spawnSync('git', ['diff', '--no-index', '--ignore-space-at-eol', here, dir], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout;
fs.writeFileSync(process.argv[2], d.split(dir.replace(/\\/g, '/')).join(here).split(`b/${here}`).join(`b/${here}`));
console.log(d.split('\n').length, 'lines');
