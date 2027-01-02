/* The lean law against the one that is live (Temp/black-holes/own-fire-was.ts): every ink the same? And how long each takes.   node Temp/black-holes/fire-lean.cjs */
'use strict';
const fs = require('node:fs'), path = require('node:path'), L = require('../THE-VIEW/load.cjs'), was = fs.readFileSync(path.join(__dirname, 'own-fire-was.ts'), 'utf8');
const old = L.engine((file, text) => (file.replace(/\\/g, '/').endsWith('cyclical/own-fire.ts') ? was : text)).lib('cyclical/own-fire.ts'), is = L.engine().lib('cyclical/own-fire.ts'), ground = (255 << 24 | 5 << 16 | 6 << 8 | 2) >>> 0;
let [other, n] = [0, 0];
for (const much of [0.01, 0.2, 0.43, 0.75, 1]) for (let r = 0; r < 256; r += 3) for (let g = 0; g < 256; g += 3) for (let b = 0; b < 256; b += 3) { const ink = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0; n += 1; if (old.hotter(ink, much, ground) !== is.hotter(ink, much, ground) || old.lighter(ink, much) !== is.lighter(ink, much)) other += 1; }
console.log(`${n} inks, twice: ${other} are another`);
const inks = Uint32Array.from({ length: 10000 }, (_, k) => (0xff000000 | ((k * 7) % 90 << 16) | ((k * 13) % 160 << 8) | (90 + (k * 29) % 166)) >>> 0);
for (const what of ['hotter', 'lighter']) for (const [name, law] of [['live', old], ['lean', is], ['live', old], ['lean', is]]) { let sum = 0; for (let q = 0; q < 60; q += 1) for (const ink of inks) sum += law[what](ink, 0.5, ground); const t0 = process.hrtime.bigint(); for (let q = 0; q < 60; q += 1) for (const ink of inks) sum += law[what](ink, 0.5, ground); console.log(`${what.padEnd(8)} ${name}: ${(Number(process.hrtime.bigint() - t0) / 60e6).toFixed(3)} ms for 10,000 dots (${sum % 7})`); }
process.exit(other ? 1 : 0);
