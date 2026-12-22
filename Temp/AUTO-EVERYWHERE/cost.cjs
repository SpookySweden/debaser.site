/*
 * AUTO EVERYWHERE, what a frame's parts cost: OMEGA at 600 x 322 cells, HOME, standing at each place.
 *   node Temp/AUTO-EVERYWHERE/cost.cjs [--places star,world] [--top 14]
 * Each place: 60 frames to warm, 90 timed (a step and a picture), at each of the sky's levels held; then where the time goes (V8's own profiler).
 */
const inspector = require('node:inspector');
const P = require('../NIGHT-SKY/pictures.cjs');
const arg = (name, dflt) => { const at = process.argv.indexOf('--' + name); return at < 0 ? dflt : process.argv[at + 1]; };
const only = arg('places', 'galaxy,system,star,world,ground,air').split(',');
const top = Number(arg('top', 14));
const S = P.L.of('starfieldplus/sim.ts');
const go = {
  galaxy: (p) => { P.stand(p, P.near(p.sky, 0.45)); p.sky.visit.zoom = p.sky.visit.shown = Math.min(S.zoomMost(p.sky, p.sky.visit, p.gv()), 1.25 ** 36); },
  system: (p) => P.stand(p, P.near(p.sky, 0.45), { zoom: 1 }),
  star: (p) => P.stand(p, P.near(p.sky, 0.45), { zoom: 0.02 }),
  world: (p) => { const k = P.near(p.sky, 0.45); P.stand(p, k, { planet: P.worldOf(p.sky.systems[k]), radii: 6 }); },
  ground: (p) => P.ground(p, P.near(p.sky, 0.45), 0.5),
  air: (p) => { const a = P.airy(p.sky); P.ground(p, a.k, 0, a.n); },
};
const p = P.into();
const med = (v, q = 0.5) => [...v].sort((a, b) => a - b)[Math.floor(v.length * q)];
const frame = () => { const t = process.hrtime.bigint(); p.skip(1); p.draw(); return Number(process.hrtime.bigint() - t) / 1e6; };
for (const place of only) {
  go[place](p);
  const said = [];
  for (const [level, ground] of [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [5, 1], [5, 2]]) {
    const hold = () => { p.sky.gov.level = level; p.sky.gov.ground = ground; };
    for (let n = 0; n < 60; n += 1) { hold(); frame(); }
    const took = []; for (let n = 0; n < 90; n += 1) { hold(); took.push(frame()); }
    said.push(`${level}/${ground} ${med(took).toFixed(1)}(${med(took, 0.95).toFixed(1)})`);
  }
  console.log(place.padEnd(8), 'level/ground: middle (1 in 20) ms:', said.join('  '));
  p.sky.gov.level = 0; p.sky.gov.ground = 0;
  for (let n = 0; n < 60; n += 1) frame();
  const s = new inspector.Session(); s.connect(); s.post('Profiler.enable'); s.post('Profiler.setSamplingInterval', { interval: 200 }); s.post('Profiler.start');
  for (let n = 0; n < 200; n += 1) frame();
  s.post('Profiler.stop', (_, { profile }) => {
    const at = new Map(profile.nodes.map((n) => [n.id, n])); const self = new Map(); const dt = profile.timeDeltas;
    profile.samples.forEach((id, n) => { const c = at.get(id).callFrame; const key = `${c.functionName || '(anon)'} ${c.url.split('/').pop()}`; self.set(key, (self.get(key) ?? 0) + dt[n] / 1000 / 200); });
    for (const [k, ms] of [...self].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log('   ', ms.toFixed(2).padStart(6), k);
  });
  s.disconnect();
}
