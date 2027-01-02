/* The pulse drawn with the live law and with the lean one: every cell the same? And how long a picture takes in the pulse, against the same pictures without it.   node Temp/black-holes/fire-same.cjs <universe:share:zoom> */
'use strict';
const fs = require('node:fs'), path = require('node:path'), L = require('../THE-VIEW/load.cjs'), [w, h] = [600, 323], [N, f, zoom] = process.argv[2].split(':').map(Number);
const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8'), OLD = { 'cyclical/own-fire.ts': read('own-fire-was.ts'), 'cyclical/one-hole-map.ts': read('one-hole-map-was.ts') };
const make = (edit) => {
  const own = L.engine(edit); own.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
  const from = own.moment(N, f, 10), epoch = own.C.CYCLE_EPOCH, env = { w, h, pointer: null, solids: [], random: L.random(7), ground: 0 }, values = own.values({ minutes: 10 }), px = new Uint32Array(w * h); let pulse = 0;
  for (let slot = Math.floor((from - epoch) / own.S.REALM.slot); pulse <= from + 500; slot += 1) pulse = epoch + own.S.realmStart(slot);
  own.clock.now = pulse - 400; const state = own.V.surveyEngine.init(env, values), { root, rails } = state.cosmos, rest = 1 / own.spreadAt(f); let big = 0; rails.holeMass.forEach((m, k) => { if (m > rails.holeMass[big]) big = k; });
  root.cam = zoom === 1 ? { x: 0.5, y: 0.25, z: rest, lift: 0 } : { x: rails.holeX[big], y: rails.holeY[big], z: rest * zoom, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true;
  const B = own.lib('cyclical/one-hole-map.ts');
  return (ms, on = true) => { own.clock.now = pulse + ms; B.PULSED.on = on; own.V.surveyEngine.step(state, values, env); px.fill(0); const t0 = process.hrtime.bigint(); own.V.surveyEngine.render(state, values, px, own.palette, env); return [px, Number(process.hrtime.bigint() - t0) / 1e6]; };
};
const sides = { live: make((file, text) => { const k = Object.keys(OLD).find((name) => file.replace(/\\/g, '/').endsWith(name)); return k ? OLD[k] : text; }), lean: make(null), none: make(null) }, took = { live: [], lean: [], none: [] };
let [other, pictures] = [0, 0];
for (let ms = -400; ms < 5600; ms += 1000 / 60) { const a = sides.live(ms), b = sides.lean(ms), c = sides.none(ms, false); pictures += 1; for (let k = 0; k < a[0].length; k += 1) if (a[0][k] !== b[0][k]) other += 1; if (ms > 800) { took.live.push(a[1]); took.lean.push(b[1]); took.none.push(c[1]); } }
const mid = (v) => [...v].sort((x, y) => x - y)[v.length >> 1].toFixed(2);
console.log(`${process.argv[2]}: ${pictures} pictures, ${other} cells another; a picture in the pulse (middle, ms): live ${mid(took.live)}, lean ${mid(took.lean)}, without the pulse ${mid(took.none)}`);
process.exit(other ? 1 : 0);
