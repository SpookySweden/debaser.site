// One moment drawn again and again, nothing stepped: how many cells differ from one drawing to the next, and where. node Temp/black-holes/again.cjs <universe> <minute> <zoom> [goo] [low]
'use strict';
const { page, w, h } = require('./kit.cjs');
const [N, M, Z, ...more] = process.argv.slice(2);
const ways = { asis: () => {}, 'no tiny steps': (o) => { o.lib('cyclical/one-hole-map.ts').TINY.on = false; }, 'plain bend': (o) => { o.lib('cyclical/one-hole-bend.ts').FAST_BEND.on = false; }, 'today': null };
for (const [name, set] of Object.entries(ways)) {
  const one = page(set !== null, Number(N), Number(M) - 0.02);
  if (set !== null) set(one.own);
  if (more.includes('goo')) one.own.D.DARK.look = 'goo';
  if (more.includes('low')) one.values.detail = 'low';
  const { state, env, values, own, px, map } = one;
  const home = own.S.homeDotOf(state.cosmos.cycle);
  const { rails } = state.cosmos;
  const big = [...rails.holeMass].reduce((b, m, k) => (m > rails.holeMass[b] ? k : b), 0);
  const cam = Number(Z) <= 1 ? null : more.includes('home') ? { x: rails.matterX[home], y: rails.matterY[home], z: Number(Z) } : { x: rails.holeX[big], y: rails.holeY[big], z: Number(Z) };
  for (let k = 3; k >= 0; k -= 1) one.go(Number(M) - k / 600, cam);
  let was = px.slice();
  const said = [];
  for (let n = 0; n < 6; n += 1) {
    px.fill(0);
    own.V.surveyEngine.render(state, values, px, own.palette, env);
    let d = 0, byRing = 0;
    const discs = set === null ? [] : map.LAST.shown.flatMap((o) => o.discs);
    for (let i = 0; i < px.length; i += 1) if (px[i] !== was[i]) { d += 1; if (discs.some((q) => Math.hypot((i % w) - q.x, Math.floor(i / w) - q.y) < q.r * 6 + 4)) byRing += 1; }
    said.push(`${d} (${byRing} by a hole)`);
    was = px.slice();
  }
  console.log(`AGAIN ${N} ${M} z${Z} ${more.join(' ')} ${name}: ${said.join(', ')}`);
}
