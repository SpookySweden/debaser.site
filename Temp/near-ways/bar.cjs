/** The bar: every part on beside none, in the three windows, at five places of the way, each in runs of its own. node Temp/near-ways/bar.cjs <case> [windows: 384x216,480x258,600x323] [pictures a run, 40] */
const { stand } = require('./kit.cjs'), { execFileSync } = require('node:child_process');
const [which, windows = '384x216,480x258,600x323', many = '40', one] = process.argv.slice(2);
if (one === undefined) { for (const win of windows.split(',')) process.stdout.write(execFileSync(process.execPath, [__filename, which, win, many, 'one'], { encoding: 'utf8' })); process.exit(0); }
const [w, h] = windows.split('x').map(Number), T = stand(which, { told: false, w, h }), { g, who, N } = T, at = (l, q) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))];
const place = (name) => {
  const took = { today: [], new: [] };
  for (let round = 0; round < 3; round += 1) for (const kind of round % 2 ? ['new', 'today'] : ['today', 'new']) { N.on = kind === 'new'; for (let k = 0; k < Number(many); k += 1) { T.pixels.fill(0); T.D.omegaEngine.step(T.state, T.values, T.env); const t = process.hrtime.bigint(); T.D.omegaEngine.render(T.state, T.values, T.pixels, T.K.palette, T.env); const ms = Number(process.hrtime.bigint() - t) / 1e6; if (k > 7) took[kind].push(ms); } }
  N.on = true; T.go(4, 1);
  console.log(`${which} ${w}x${h} ${name.padEnd(18)} today ${at(took.today, 0.5).toFixed(1)} (${at(took.today, 0.95).toFixed(1)}, ${at(took.today, 1).toFixed(1)}) new ${at(took.new, 0.5).toFixed(1)} (${at(took.new, 0.95).toFixed(1)}, ${at(took.new, 1).toFixed(1)}) ms`);
};
T.atSun(who.sun); const s = g.systems[who.sun]; Object.assign(g.visit, { yaw: Math.atan2(-s.x, -s.z), pitch: -0.05 });
for (const [zoom, name] of [[200, 'the gulf, far'], [20, 'the gulf, near'], [1, 'the system whole']]) { Object.assign(g.visit, { zoom, shown: zoom }); T.go(110, 1); place(name); }
for (let n = 0; n < 60 && g.visit.planet < 0; n += 1) { const p = T.spot(who.sun, who.planet); if (p !== null && p.x > 3 && p.x < w - 3 && p.y > 3 && p.y < h - 3) { T.point(p); T.act('wheel-in'); } T.go(20, 10); }
const top = g.visit.zoom;
for (const [share, name] of [[0.4, 'in the dust'], [0.95, 'at the world']]) { while (g.visit.planet >= 0 && g.visit.zoom > top ** (1 - share) * 1.05) { T.act('wheel-in'); T.go(14, 7); } T.go(60, 2); place(name); }
