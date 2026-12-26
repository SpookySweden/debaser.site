/* Scenes for `patch.cjs` at any stops on the way in: node Temp/nebula-near/scenes-at.cjs <cloud> <off,off,..> <name>      (first stop so near or nearer; kept as Temp/shots/near/haze/scene-<name>.v8; no cloud is looked at, only the way) */
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), { ride } = require('./ride.cjs'), { ROOT } = require('../nebula-body/world.cjs'), [g, at, name] = process.argv.slice(2), want = at.split(',').map(Number), got = [];
ride({ told: '0', galaxy: g, stop: 0.01, past: 999, rolls: { 0: 40, 1: 38, 2: 38, 3: 38 }[g], thin: 5, rest: 0.3 }, (p, i) => { while (got.length < want.length && i.off <= want[got.length]) got.push({ off: i.off, eye: p.eyeAt(), making: p.it.making, age: p.it.ageAt(p.hour()), on: [...p.it.on], inks: p.inks, ground: p.env.ground, px: Uint32Array.from(p.px) }); });
fs.writeFileSync(path.join(ROOT, `Temp/shots/near/haze/scene-${name}.v8`), v8.serialize(got));
console.log(name, got.map((s) => s.off.toFixed(2)).join(' '));
process.exit(0);
