/*
 * ONE MINUTE, for the gaming PC (nothing beside it): today's whole universe against THE WEB IN DEPTH, a picture of each in turns, at 384 x 216 and at a 3440-wide window's own size; and one moment of the web made.
 *   node Temp/WEB-DEPTH/speed.cjs          The hold: 6 ms a picture at 384 x 216, none over 16.7.
 */
'use strict';
const view = require('../THE-VIEW/load.cjs'), os = require('node:os'), e = view.engine(), lib = (n) => e.lib(`cyclical/${n}`), P = lib('web-paint.ts'), E = lib('web-eye.ts'), t0 = performance.now();
const m = lib('web-moment.ts').makeMoments()({ u: 0, n: 456, spread: 0.5, minute: 27 }); console.log(`${os.cpus()[0].model.trim()}, node ${process.version}: a moment of the web ${((performance.now() - t0) / 1000).toFixed(1)} s (once a cycle ${m.ms[0].toFixed(0)}, gathering ${m.ms[1].toFixed(0)}, grains ${m.ms[2].toFixed(0)} ms)`);
const caster = lib('web-cast.ts').newCaster(); caster.hold(m.grains.map((grains, level) => ({ grains, level, falling: P.fallingOf(grains, m.centre.place, 1.3), late: false })));
const block = [0.5, 0.25, 0].map((v, q) => v + 2 * Math.round((m.centre.place[q] - v) / 2));
for (const [w, h] of [[384, 216], [860, 360]]) {
  const S = e.S, V = e.V, values = e.values({ detail: 'high', minutes: 60 }); e.clock.now = e.moment(456, 27 / 60, 60); const env = { w, h, pointer: null, solids: [], random: view.random(7), ground: 0xff050703, still: false }, state = V.surveyEngine.init(env, values), px = new Uint32Array(w * h); void S; V.surveyEngine.action(state, V.SURVEY_ACTION, values, env); for (let k = 0; k < 90; k += 1) { e.clock.now += 1000 / 60; V.surveyEngine.step(state, values, env); }
  const times = { today: [], shape: [], fill: [], room: [] }, one = (name, run) => { const a = performance.now(); run(); times[name].push(performance.now() - a); };
  for (let k = 0; k < 330; k += 1) { e.clock.now += 1000 / 60; V.surveyEngine.step(state, values, env); one('today', () => V.surveyEngine.render(state, values, px, e.palette, env)); for (const [name, to, size] of [['shape', m.centre.place, E.SIZES.far], ['fill', block, 1.15], ['room', block, 0.6]]) { const s0 = { at: [0, 0, 0], turn: k * 0.01, tip: 0.2, size }, a = E.eyeOf(s0).ahead, s = { ...s0, at: to.map((v, q) => v - a[q] * size) }; one(name, () => caster.paint(px, w, h, 0, E.eyeOf(s), E.lookOf(s), m.scale, e.palette, 0xff050703, 27)); } }
  for (const [name, t] of Object.entries(times)) { t.splice(0, 30); t.sort((a, b) => a - b); console.log(`  ${w} x ${h}  ${name === 'today' ? "TODAY'S MAP    " : `NEW, ${name.padEnd(10)}`} ${t[150].toFixed(1)} ms middle, ${t[285].toFixed(1)} one in twenty, ${t[299].toFixed(1)} the longest`); }
}
