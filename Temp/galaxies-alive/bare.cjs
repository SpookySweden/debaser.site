// For a run on another computer alone: GALAXIES THAT LIVE without the way into a galaxy, to set the two side by side. Changes the copy it is run in.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const file = path.join(__dirname, '..', '..', 'app/lib/backdrops/starfieldplus/arms.ts'), was = fs.readFileSync(file, 'utf8');
if (!was.includes('way: true as boolean,')) throw new Error('arms.ts has no such switch');
fs.writeFileSync(file, was.replace('way: true as boolean,', 'way: false as boolean,'));
const near = path.join(path.dirname(file), 'near-ways.ts'), had = fs.readFileSync(near, 'utf8');
if (!had.includes('asked: null as boolean | null,')) throw new Error('near-ways.ts has no such switch');
fs.writeFileSync(near, had.replace('asked: null as boolean | null,', 'asked: false as boolean | null,'));
