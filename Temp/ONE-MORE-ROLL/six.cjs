/* THE SHEET OF SIX: the way out at 27:00. node --max-old-space-size=4000 Temp/ONE-MORE-ROLL/six.cjs <out folder> [--w 600] [--h 323] [--minute 27] [--at 1,1.1,1.4,2,2.8,shape] [--by 2] */
'use strict';
const { page, opt } = require('./kit.cjs'), out = process.argv[2], p = page({ w: Number(opt('w', 600)), h: Number(opt('h', 323)), minute: Number(opt('minute', 27)), n: Number(opt('n', 480)) }).stand(); console.log(`ready at ${p.now.toFixed(1)} s`);
for (const q of opt('at', '1,1.1,1.4,2,2.8,shape').split(',')) { if (q === '1') p.tick(); else p.at(q === 'shape' ? q : Number(q)); p.draw(); p.png(`${out}/${q}.png`, Number(opt('by', 2))); console.log(q, `k ${p.out().pose.k.toFixed(3)}, minute ${p.minute().toFixed(2)}, dots ${p.out().sheet.dots.count}`); }
