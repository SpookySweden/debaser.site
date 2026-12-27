/* THE HAND RESTS out there while the hour runs on, at a cycle of 10 minutes: pictures into a folder, 20 a second; then node Temp/WEB-HAIRS/leaps.cjs <folder> --still
   node --max-old-space-size=4000 Temp/ONE-MORE-ROLL/rests.cjs <folder> [--at 2] [--seconds 18] [--minute 26] */
'use strict';
const { page, opt } = require('./kit.cjs'), fs = require('node:fs'), out = process.argv[2], at = opt('at', '2'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const p = page({ w: 480, h: 270, cycle: 10, minute: Number(opt('minute', 27)) }).stand(); p.at(at === 'shape' ? at : Number(at)); for (let f = 0; f < Number(opt('seconds', 18)) * 60; f += 1) { p.tick(); p.draw(); if (f % 3 === 0) p.png(`${out}/${String(f / 3).padStart(4, '0')}.png`, 1); } console.log(`to ${p.minute().toFixed(2)}`);
