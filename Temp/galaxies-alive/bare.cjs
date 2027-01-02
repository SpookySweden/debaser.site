// For a run on another computer alone: GALAXIES THAT LIVE without the way into a galaxy, to set the two side by side. Changes the copy it is run in.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const file = path.join(__dirname, '..', '..', 'app/lib/backdrops/starfieldplus/arms.ts'), was = fs.readFileSync(file, 'utf8');
if (!was.includes('way: true as boolean,')) throw new Error('arms.ts has no such switch');
fs.writeFileSync(file, was.replace('way: true as boolean,', 'way: false as boolean,'));
