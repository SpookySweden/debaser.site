/** Which functions a picture is made of, by the engine's own profiler, new beside today, in one place. node Temp/near-ways/whole.cjs <case> <zoom: 200 the gulf, 1 the system whole> [pictures, 150] (WORLDS=1: true worlds too). Shares hold on a busy machine; the milliseconds don't. */
const { stand } = require('./kit.cjs'), inspector = require('node:inspector');
const [which, zoom = '1', many = '150'] = process.argv.slice(2), T = stand(which, { told: false, w: 600, h: 323 }), { g, who, N } = T;
const session = new inspector.Session(); session.connect(); const post = (m, p) => new Promise((go, no) => session.post(m, p, (e, r) => (e ? no(e) : go(r))));
(async () => {
  T.atSun(who.sun); const s = g.systems[who.sun]; Object.assign(g.visit, { yaw: Math.atan2(-s.x, -s.z), pitch: -0.05, zoom: Number(zoom), shown: Number(zoom) }); T.go(110, 1);
  await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 250 });
  const sums = {};
  for (const kind of ['today', 'new', 'today', 'new', 'today', 'new']) {
    N.on = kind === 'new'; for (let k = 0; k < 30; k += 1) T.go(1, 1);
    await post('Profiler.start'); for (let k = 0; k < Number(many); k += 1) { T.D.omegaEngine.step(T.state, T.values, T.env); T.pixels.fill(0); T.D.omegaEngine.render(T.state, T.values, T.pixels, T.K.palette, T.env); }
    const { profile: p } = await post('Profiler.stop'), at = new Map(p.nodes.map((n) => [n.id, n]));
    p.samples.forEach((id, k) => { const f = at.get(id).callFrame, name = `${f.functionName || '(top)'} ${f.url.split('/').pop()}:${f.lineNumber}`; ((sums[name] ??= { today: 0, new: 0 })[kind] += p.timeDeltas[k] / 3000 / Number(many)); });
  }
  const all = Object.entries(sums), sum = (k) => all.reduce((q, [, v]) => q + v[k], 0);
  console.log(`${which} zoom ${zoom}: today ${sum('today').toFixed(1)} new ${sum('new').toFixed(1)} ms a picture`);
  for (const [name, v] of all.sort((a, b) => Math.max(b[1].new, b[1].today) - Math.max(a[1].new, a[1].today)).slice(0, 60)) console.log(`${v.today.toFixed(2).padStart(6)} ${v.new.toFixed(2).padStart(6)}  ${name}`);
})();
