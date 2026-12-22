/* AUTO EVERYWHERE: where near a star a picture is dearest. node Temp/AUTO-EVERYWHERE/near.cjs : HOME, ten zooms from far to closest, middle ms and the four dearest parts. */
const inspector = require('node:inspector');
const P = require('../NIGHT-SKY/pictures.cjs');
const p = P.into(); const S = P.L.of('starfieldplus/sim.ts');
P.stand(p, P.near(p.sky, 0.45), { zoom: 1 });
const frame = () => { const t = process.hrtime.bigint(); p.skip(1); p.draw(); return Number(process.hrtime.bigint() - t) / 1e6; };
for (const z of [40, 8, 2, 0.5, 0.2, 0.08, 0.04, 0.02, 0.01, 0.004]) {
  p.sky.visit.zoom = p.sky.visit.shown = z;
  for (let n = 0; n < 30; n += 1) { p.sky.gov.level = 0; frame(); }
  const s = new inspector.Session(); s.connect(); s.post('Profiler.enable'); s.post('Profiler.setSamplingInterval', { interval: 300 }); s.post('Profiler.start');
  const took = []; for (let n = 0; n < 60; n += 1) { p.sky.gov.level = 0; took.push(frame()); }
  took.sort((a, b) => a - b);
  s.post('Profiler.stop', (_, { profile }) => {
    const at = new Map(profile.nodes.map((n) => [n.id, n])); const self = new Map();
    profile.samples.forEach((id, n) => { const c = at.get(id).callFrame; self.set(c.functionName, (self.get(c.functionName) ?? 0) + profile.timeDeltas[n] / 60000); });
    console.log(`zoom ${z} (held ${p.sky.visit.zoom.toFixed(4)}) ${took[30].toFixed(1)}(${took[57].toFixed(1)})`, [...self].filter(([k]) => k !== 'post').sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
  }); s.disconnect();
}
