/* The knots' weight, tried at two strengths, and how near the births then lie: node Temp/GALAXY/knots.cjs <out> */
'use strict';
const { execFileSync } = require('node:child_process'), out = process.argv[2], run = (a) => execFileSync(process.execPath, a, { stdio: 'inherit' }), S = 'M=256:dots=80000:steps=300:births=0.9:arm=0.03:blow=0.18:brake=12:hidden=0.11:shine=0.5:gasy=0.03:cold=0.045:thick=1.6';
for (const k of [0, 0.012, 0.025]) { console.log(`knots ${k}`); run(['Temp/GALAXY/first.cjs', `${out}/${k}`, `5974:as=o:${S}:knots=${k}`, `5978:as=b:${S}:knots=${k}`, `5977:as=c:${S}:knots=${k}`, `6032:as=d:${S}:knots=${k}`, `5979:as=e:${S}:knots=${k}`]); run(['Temp/GALAXY/near.cjs', `${out}/${k}`]); }
