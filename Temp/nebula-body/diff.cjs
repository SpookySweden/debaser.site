/* The prototype as one diff against this tree's nebula folder: node Temp/nebula-body/diff.cjs <out.diff> */
const { spawnSync } = require('child_process'), path = require('path'), fs = require('fs');
const dir = path.join(require('./proto.cjs')(), 'app/lib/backdrops/starfieldplus/nebula'), here = 'app/lib/backdrops/starfieldplus/nebula';
const d = spawnSync('git', ['diff', '--no-index', '--ignore-space-at-eol', here, dir], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout;
// (Git writes the other folder's name in quotes, its strokes doubled.)
fs.writeFileSync(process.argv[2], d.split('\n').map((l) => (/^(diff|\+\+\+) /.test(l) ? l.replace(/"?b\/[A-Za-z]:.*[\\/]([a-z.-]+\.ts)"?$/, `b/${here}/$1`) : l)).join('\n'));
console.log(d.split('\n').length, 'lines');
