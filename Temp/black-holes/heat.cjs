// What colours the rings have in a way of seeing: how many dots, of which run of heat, and a still. node Temp/black-holes/heat.cjs <out>
'use strict';
const { engine, random, png } = require('../THE-VIEW/load.cjs');
const out = process.argv[2];
const hex = (c) => (c >>> 0).toString(16);
for (const [layer, on] of [['heat', true], ['gases', true], ['heat', false]]) for (const whole of [false, true]) {
  const e = engine();
  const law = e.lib('cyclical/drawing-in.ts'), O = e.lib('cyclical/one-hole.ts'), M = e.lib('cyclical/one-hole-map.ts');
  [law.DRAWN.from, law.MASS.on, O.ONE_HOLE.on] = [0, false, on];
  const [w, h] = [600, 338];
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
  const values = { ...e.values({ minutes: 10 }), layer };
  const px = new Uint32Array(w * h);
  const go = (m) => { e.clock.now = e.moment(456, m / 60, 10); e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); };
  e.clock.now = e.moment(456, 33 / 60, 10);
  const state = e.V.surveyEngine.init(env, values);
  if (whole) e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
  const table = e.lib('cyclical/ring-inks.ts').heatsOf(layer, e.palette);
  const { layDots } = O;
  let big = [];
  O.layDots = (...a) => { if (a[4] === false) big.push(...O.DOTS.ink.slice(0, O.DOTS.n)); return layDots(...a); };
  for (let k = 0; k <= 4; k += 1) { big = []; go(33 + k / 300); }
  if (on) {
    const tiny = M.LAST.shown.flatMap((one) => [...(M.tinyDots(state.cosmos.cycle, one.id)?.ink ?? [])]);
    for (const [name, inks] of [['tiny', tiny], ['larger', big]]) {
      const many = new Map();
      for (const i of inks) many.set(i, (many.get(i) ?? 0) + 1);
      console.log(`COST ${layer} whole ${whole} ${name}: ${inks.length} dots, ${inks.filter((i) => table.includes(i)).length} of its run (${inks.filter((i) => table.includes(i) && O.HEATED.natural.includes(i)).length} in both), ${inks.filter((i) => O.HEATED.natural.includes(i)).length} of the plain one; most: ${[...many].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([c, n]) => `${hex(c)} ${n}`).join(', ')}; run ${[0, 16, 32, 48, 64].map((n) => hex(table[n])).join(' ')}; discs ${M.LAST.shown.length}, now is its run: ${O.HEATED.now === table}`);
    }
  }
  png(`${out}/seen-${layer}-${on ? 'new' : 'today'}-${whole ? 'whole' : 'rest'}.png`, px.map((c) => c || env.ground), w, h, 1);
}
