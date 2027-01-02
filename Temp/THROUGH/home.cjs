/* Is home everybody's whole map? Four tabs at one moment: home from the crossing; one that was always on the map; one older; one that pressed W inside a galaxy. node Temp/THROUGH/home.cjs */
'use strict';
const { crossing } = require('./kit.cjs');
const size = { w: 320, h: 180 }, STEP = 1000 / 60;
const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; return n; };
const viewOf = (c) => { const { cam, camTo } = c.state.cosmos.root, r = c.state.cosmos.rails; return `cam ${cam.x.toFixed(6)} ${cam.y.toFixed(6)} ${cam.z.toFixed(6)} lift ${cam.lift ?? '-'} to ${camTo.z.toFixed(6)}; f ${r.f.toFixed(9)}; line ${c.T.THROUGH.line}; tick ${c.state.cosmos.tick}; rung ${c.state.rung}`; };
for (const rest of [150, 600]) {
  const d = crossing(size);
  d.step(3);
  d.act('survey');
  d.rest(rest);
  const at = d.e.clock.now, home = d.draw(), shots = { home }, views = { home: viewOf(d) };
  const ordinary = (steps, inside) => {
    const c = crossing({ ...size, line: 0 });
    c.e.clock.now = at - (steps + (inside ? 201 : 0)) * STEP;
    c.step(1);
    if (inside) {
      const { cycle } = c.state.cosmos;
      let dot = 0;
      while (!(cycle.ignite[dot] < 0.3 && cycle.swallow[dot] > 0.6)) dot += 1;
      c.e.O.dive(c.state, dot, c.values, c.env);
      c.rest(200);
    }
    c.act('survey');
    c.rest(inside ? steps : steps - 1);
    return [c.draw(), viewOf(c)];
  };
  [shots.map, views.map] = ordinary(rest, false);
  [shots.older, views.older] = ordinary(rest + 111, false);
  [shots.inside, views.inside] = ordinary(rest, true);
  console.log(`after ${rest} steps`);
  for (const [name, view] of Object.entries(views)) console.log(' ', name.padEnd(7), view);
  for (const [a, b] of [['home', 'map'], ['older', 'map'], ['inside', 'map'], ['home', 'inside']]) console.log(' ', `${a} against ${b}: ${differ(shots[a], shots[b])} of 57600 cells`);
}
