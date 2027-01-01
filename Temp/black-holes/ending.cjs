// Is the ending main's? The same universe drawn by main's own code and by this tree's as it stands, at rest on the whole map, from 40:00 to the end and into the next: how many cells differ, how many of those lie farther from any hole than its ring and its bend reach. node Temp/black-holes/ending.cjs <universe>
'use strict';
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const L = require('../THE-VIEW/load.cjs');
const N = Number(process.argv[2]);
const [w, h] = [600, 323];
const git = (...a) => execFileSync('git', a, { cwd: L.REPO, encoding: 'utf8', maxBuffer: 1 << 26 });
git('fetch', '-q', 'origin', 'main');
const MAIN = git('rev-parse', 'FETCH_HEAD').trim();
const changed = new Set(git('diff', '--name-only', MAIN, '--', 'app').split('\n').filter(Boolean));
const made = (old) => {
  const own = L.engine(old ? (file, source) => { const name = path.relative(L.REPO, file).replace(/\\/g, '/'); if (!changed.has(name)) return source; try { return git('show', `${MAIN}:${name}`); } catch { return source; } } : null);
  const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: own.lib('theme.ts').themeGround('signal', true) };
  const values = own.values({ minutes: 10 });
  const px = new Uint32Array(w * h);
  own.clock.now = own.moment(N, 39.9 / 60, 10);
  const state = own.V.surveyEngine.init(env, values);
  const says = { holes: own.lib('cyclical/one-hole.ts').ONE_HOLE.on, ending: own.lib('cyclical/drawing-in.ts').MASS.on };
  return { says, own, state, go: (n, m) => { for (let k = 3; k >= 0; k -= 1) { own.clock.now = own.moment(n, m / 60, 10) - k * 33; own.V.surveyEngine.step(state, values, env); px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); } return px; } };
};
const [was, now] = [made(true), made(false)];
console.log(`FLOWS ending ${N}: main ${MAIN.slice(0, 8)} holes ${was.says.holes} new ending ${was.says.ending}; here holes ${now.says.holes} new ending ${now.says.ending}`);
const say = [];
for (const [n, m] of [[N, 40], [N, 44], [N, 46], [N, 47], [N, 48], [N, 49], [N, 50], [N, 51], [N, 52], [N, 53], [N, 54], [N, 55], [N, 56], [N, 57], [N, 58], [N, 59], [N, 59.8], [N + 1, 0.2], [N + 1, 1], [N + 1, 4], [N + 1, 10], [N + 1, 16]]) {
  const [a, b] = [was.go(n, m), now.go(n, m)];
  let other = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) other += 1;
  const ra = was.state.cosmos.rails, rb = now.state.cosmos.rails;
  const same = ra.f === rb.f && ra.matterX.every((v, i) => v === rb.matterX[i]) && ra.matterIn.every((v, i) => v === rb.matterIn[i]) && ra.holeMass.every((v, i) => v === rb.holeMass[i]);
  say.push(`${n - N ? 'next ' : ''}${m}: ${other}${same ? '' : ' RAILS DIFFER'}`);
}
console.log(`FLOWS ending ${N}: cells that differ of ${w * h}: ${say.join(', ')}`);
const { cycle } = now.state.cosmos;
console.log(`FLOWS holes ${N + 1}: ${cycle.holes.length}, as they begin ${cycle.holes.map((o) => o.mass0.toFixed(2)).sort((x, y) => y - x).slice(0, 8).join(' ')} ...; born ${cycle.holes.map((o) => (o.born * 60).toFixed(1)).sort((x, y) => x - y).slice(0, 5).join(' ')}`);
