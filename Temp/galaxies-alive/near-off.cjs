// For a run on another computer alone: the near ways taken away, to see whether a red claim is theirs. Changes the copy it is run in.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const file = path.join(__dirname, '..', '..', 'app/lib/backdrops/starfieldplus/near-ways.ts'), was = fs.readFileSync(file, 'utf8');
if (!was.includes('asked: null as boolean | null,')) throw new Error('near-ways.ts has no such switch');
fs.writeFileSync(file, was.replace('asked: null as boolean | null,', 'asked: false as boolean | null,').replace('this.asked = asked;', 'void asked;'));
