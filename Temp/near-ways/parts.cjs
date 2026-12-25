/** What each part of the near ways adds to a picture at rest and in a roll: all on, one off, today, in turns in one process; the quick fifth of each (a rented computer's noise only adds). node Temp/near-ways/parts.cjs <case> [rounds, 60] (WORLDS=1) */
const { stand } = require('./kit.cjs');
const [which, rounds = '60'] = process.argv.slice(2), T = stand(which, { told: false, w: 600, h: 323 }), { g, who, N } = T, KINDS = ['all', 'today', 'dust', 'band', 'pass', 'light'];
const quick = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length * 0.2)].toFixed(1);
const place = (name, move) => {
  const took = Object.fromEntries(KINDS.map((k) => [k, []]));
  for (let r = 0; r < Number(rounds); r += 1) for (const kind of KINDS) {
    N.on = kind !== 'today'; if (kind in N) N[kind] = false;
    // (Two pictures each: the second is timed, what the first had to make anew is not.)
    for (let k = 0; k < 2; k += 1) { if (move) g.visit.yaw += 0.004; T.pixels.fill(0); T.D.omegaEngine.step(T.state, T.values, T.env); const t = process.hrtime.bigint(); T.D.omegaEngine.render(T.state, T.values, T.pixels, T.K.palette, T.env); if (k === 1 && r > 4) took[kind].push(Number(process.hrtime.bigint() - t) / 1e6); }
    if (kind in N) N[kind] = true;
  }
  N.on = true; const all = Number(quick(took.all));
  console.log(`${which} ${name.padEnd(28)} today ${quick(took.today)} new ${all} | ${KINDS.slice(2).map((k) => `${k} ${(all - Number(quick(took[k]))).toFixed(1)}`).join(', ')}`);
};
T.atSun(who.sun); const s = g.systems[who.sun]; Object.assign(g.visit, { yaw: Math.atan2(-s.x, -s.z), pitch: -0.05 });
for (const [zoom, name] of [[200, 'the gulf, far'], [20, 'the gulf, near'], [1, 'the system whole'], [0.4, 'in the dust, at its sun']]) { Object.assign(g.visit, { zoom, shown: zoom }); T.go(110, 2); place(`${name}, at rest`, false); place(`${name}, turning`, true); }
