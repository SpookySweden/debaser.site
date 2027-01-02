/** What it costs beside the near ways alone, at the same places of the way and the same hours: one engine, the switch thrown between runs, twenty pictures to settle after each (its camera goes nine times nearer, and what
 * is kept between pictures is made anew). node Temp/true-worlds/bar.cjs <case> [window 600x323] [rounds, 10]. One place alone swings by a tenth from run to run on a rented computer: the four together are judged. BAR=1: fails over a twentieth. */
const { stand } = require('../near-ways/kit.cjs'); const [which, win = '600x323', rounds = '10'] = process.argv.slice(2), [w, h] = win.split('x').map(Number);
const at = (l, q) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))];
const plant = process.env.PLANT === undefined ? null : JSON.parse(process.env.PLANT);
const T = stand(which, { told: false, w, h, worlds: true, plant }), { g, who, W } = T; const all = [0, 0];
const picture = () => { T.pixels.fill(0); T.D.omegaEngine.step(T.state, T.values, T.env); const t = process.hrtime.bigint(); T.D.omegaEngine.render(T.state, T.values, T.pixels, T.K.palette, T.env); return Number(process.hrtime.bigint() - t) / 1e6; };
const place = (name) => {
  const took = [[], []];
  for (let round = 0; round < Number(rounds); round += 1) for (const n of round % 2 ? [1, 0] : [0, 1]) { W.on = n === 1; for (let k = 0; k < 20; k += 1) picture(); for (let k = 0; k < 16; k += 1) took[n].push(picture()); }
  W.on = true; T.go(4, 1);
  // (Judged by the quick fifth of them: whatever else the machine does only ever adds. The middle one stands beside it.)
  const [a, b] = took.map((l) => at(l, 0.2)), [c, d] = took.map((l) => at(l, 0.5)); all[0] += a; all[1] += b;
  console.log(`${which} ${win} ${name.padEnd(17)} near ways ${a.toFixed(2)} (${c.toFixed(1)}) with true worlds ${b.toFixed(2)} (${d.toFixed(1)}) ms: ${((b / a - 1) * 100).toFixed(1)} of 100`);
};
T.atSun(who.sun); T.go(110, 2); place('the system whole');
for (let n = 0; n < 60 && g.visit.planet < 0; n += 1) { const p = T.spot(who.sun, who.planet); if (p !== null && p.x > 3 && p.x < w - 3 && p.y > 3 && p.y < h - 3) { T.point(p); T.act('wheel-in'); } else { T.point(null); T.act('wheel-out'); } T.go(20, 10); }
const top = g.visit.zoom, first = g.visit.first ?? 1;
for (const [share, name] of [[0.35, 'in the dust'], [0.7, 'its disc opens'], [1, 'at the world']]) { const goal = top ** (1 - share) * first ** share * 1.02; while (g.visit.zoom > goal) { T.act('wheel-in'); T.go(14, 7); } T.go(60, 2); place(name); }
console.log(`${which} ${win} the four together: ${((all[1] / all[0] - 1) * 100).toFixed(1)} of 100`);
if (process.env.BAR !== undefined && all[1] / all[0] > 1.05) process.exitCode = 1;
