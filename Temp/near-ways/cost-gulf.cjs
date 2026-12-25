/** What the gulf's new parts cost, and which: all of them, none, and each left out, one process. node Temp/near-ways/cost-gulf.cjs <case> [w h] [pictures a run, 40] */
const { stand } = require('./kit.cjs');
const [which, w = '600', h = '323', rounds = '40'] = process.argv.slice(2);
const T = stand(which, { told: false, w: Number(w), h: Number(h) }), { g, who, N, St, Wh } = T, mid = (l, q) => [...l].sort((a, b) => a - b)[Math.floor(l.length * q)];
T.atSun(who.sun); const s = g.systems[who.sun]; g.visit.yaw = Math.atan2(-s.x, -s.z); g.visit.pitch = -0.05; T.go(60, 1);
for (const zoom of [300, 20]) {
  Object.assign(g.visit, { zoom, shown: zoom }); T.go(120, 1);
  const ways = { today: [], all: [], 'no band': [], 'no passing suns': [], 'no light': [] };
  const set = (name) => { N.on = name !== 'today'; N.band = name !== 'no band'; N.pass = name !== 'no passing suns'; N.light = name !== 'no light'; };
  // (Each in runs of its own, not picture by picture: a picture leans on the one before it.)
  for (let round = 0; round < 3; round += 1) for (const name of Object.keys(ways)) { set(name); for (let k = 0; k < Number(rounds); k += 1) { T.pixels.fill(0); T.D.omegaEngine.step(T.state, T.values, T.env); const t = process.hrtime.bigint(); T.D.omegaEngine.render(T.state, T.values, T.pixels, T.K.palette, T.env); if (k > 9) ways[name].push(Number(process.hrtime.bigint() - t) / 1e6); } }
  set('all');
  console.log(`${which} ${w}x${h} zoom ${zoom} (along ${T.K.at('starfieldplus/faraway').farNow.along.toFixed(2)}): ${Object.entries(ways).map(([n, l]) => `${n} ${mid(l, 0.5).toFixed(1)} (${mid(l, 0.95).toFixed(1)})`).join(', ')}`);
}
