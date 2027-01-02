// For a run on another computer alone: one part of the near ways taken away (node Temp/galaxies-alive/near-part.cjs way). Changes the copy it is run in.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const file = path.join(__dirname, '..', '..', 'app/lib/backdrops/starfieldplus/near-ways.ts'), was = fs.readFileSync(file, 'utf8'), name = process.argv[2], from = `\n  ${name}: true,`;
if (!was.includes(from)) throw new Error('no such part: ' + name);
fs.writeFileSync(file, was.replace(from, `\n  ${name}: false,`));
