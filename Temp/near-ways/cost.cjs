/** What the dust costs: a picture with it and one without in turns, one process. node Temp/near-ways/cost.cjs <case> [w h] [pairs, 120]. On a rented computer only the two beside each other mean anything. */
const { stand } = require('./kit.cjs');
const [which, w = '600', h = '323', pairs = '120'] = process.argv.slice(2);
const T = stand(which, { told: false, w: Number(w), h: Number(h) }), { g, who, N } = T, mid = (l, q) => [...l].sort((a, b) => a - b)[Math.floor(l.length * q)];
const place = (name) => {
  const took = [[], []];
  for (let k = 0; k < Number(pairs) * 2 + 40; k += 1) { N.dust = k % 2 === 1; T.go(1, 9999, null); const t = process.hrtime.bigint(); T.pixels.fill(0); T.D.omegaEngine.render(T.state, T.values, T.pixels, T.K.palette, T.env); if (k >= 40) took[k % 2].push(Number(process.hrtime.bigint() - t) / 1e6); }
  N.dust = true;
  console.log(`${which} ${w}x${h} ${name}: without ${mid(took[0], 0.5).toFixed(1)} (${mid(took[0], 0.95).toFixed(1)}), with ${mid(took[1], 0.5).toFixed(1)} (${mid(took[1], 0.95).toFixed(1)}) ms: +${(mid(took[1], 0.5) - mid(took[0], 0.5)).toFixed(1)}`);
};
T.atSun(who.sun); place('system whole');
for (let n = 0; n < 60 && g.visit.planet < 0; n += 1) { const p = T.spot(who.sun, who.planet); if (p !== null && p.x > 3 && p.x < T.w - 3 && p.y > 3 && p.y < T.h - 3) { T.point(p); T.act('wheel-in'); } T.go(20, 10); }
const top = g.visit.zoom;
for (const s of [0.2, 0.5, 0.95]) { while (g.visit.zoom > top ** (1 - s) * 1.05) { T.act('wheel-in'); T.go(12, 6); } T.go(60, 6); place(s < 0.9 ? `${s} of the way` : 'at the world'); }
