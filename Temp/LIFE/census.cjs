/*
 * LIFE: the worlds of a galaxy by the sky's own list (app/lib/backdrops/cyclical/life-live.ts): which can bear life, from when to when, and why the others can't. Nothing drawn.
 *   node Temp/LIFE/census.cjs [--universes 60,61]
 */
const { story } = require('../THE-DEVICE/bench.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const mid = (list) => { const s = [...list].sort((a, b) => a - b); return s.length === 0 ? NaN : s[s.length >> 1]; };
const by = (y) => (Number.isFinite(y) ? (y / 1e9).toFixed(2) : '-');
for (const N of opt('--universes', '60').split(',').map(Number)) {
  const s = story({ w: 320, h: 180, N });
  const [LL, W, C] = [s.lib('cyclical/life-live.ts'), s.lib('../life/worlds.ts'), s.lib('cyclical/cosmology.ts')];
  const { state } = s.sealed(0.4);
  if (state.galaxy === null) { console.log(`universe ${N}: no galaxy found`); continue; }
  // (Every galaxy of the whole map: when it lights.)
  const O = s.lib('cyclical/dive.ts'), lights = [];
  for (let i = 0; i < state.cosmos.cycle.matter.n; i += 1) { const f = O.lifeOf(state.cosmos, i)?.fate?.[0]; if (f >= 0 && f < 0.85) lights.push(C.yearsAt(f)); }
  lights.sort((a, b) => a - b);
  console.log(`\nuniverse ${N}: ${lights.length} galaxies light on the map, the first at ${by(lights[0])} billion years (${(lights[0] / 1e6).toFixed(0)} million), one in a hundred by ${by(lights[(lights.length / 100) | 0])}, one in ten by ${by(lights[(lights.length / 10) | 0])}, half by ${by(lights[lights.length >> 1])}`);
  const { worlds } = LL.livingWorlds(state.galaxy), tally = (list) => JSON.stringify(list.reduce((all, one) => ({ ...all, [one]: (all[one] ?? 0) + 1 }), {}));
  const can = worlds.filter((w) => w.never === null), green = can.filter((w) => w.greenAt !== null), ends = green.filter((w) => w.endsAt !== null), from = green.map((w) => w.greenAt), spans = ends.map((w) => w.endsAt - w.greenAt);
  console.log(`\nuniverse ${N}, galaxy ${state.seed}: ${new Set(worlds.map((w) => w.system)).size} suns, ${worlds.length} worlds; ${can.length} bear life, round ${new Set(can.map((w) => w.system)).size} suns`);
  console.log('  never:', tally(worlds.filter((w) => w.never !== null).map((w) => w.never)), '| kinds of the living:', tally(can.map((w) => w.kind)));
  console.log(`  first green ${by(Math.min(...from))}, middle ${by(mid(from))}, last ${by(Math.max(...from))} billion years; ${ends.length} end with their sun, standing ${by(mid(spans))} in the middle`);
  for (const minute of [3, 3.25, 3.5, 4, 5, 6, 7, 8]) { const y = C.yearsAt(minute / 10), at = tally(worlds.map((w) => W.stageOf(w, y))); console.log(`  minute ${minute}: ${by(y)} billion years ${at}`); }
}
