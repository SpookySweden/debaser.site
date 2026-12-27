/*
 * LOOK BACK: what the sky behind the map is made of at a minute, near to far: how far off, how old its light, how red, its ink as it left and as it comes, how much of it is lit.
 *   node Temp/look-back/inks.cjs [minute ...]
 */
const fs = require('node:fs'), path = require('node:path'), { loader } = require('../SPLIT-OMEGA/same-sky.cjs');
const ROOT = path.join(__dirname, '..', '..'), L = loader(ROOT), [E, S, N, K, R, V, C] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/nightmap.ts', 'cyclical/looking-back.ts', 'cyclical/rails.ts', 'seeing/looking.ts', 'cyclical/cycle.ts'].map(L.of);
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(new RegExp(`--dye-${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1])]));
const rgb = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255].map((v) => String(v).padStart(3)).join(' ');
for (const n of ['light-blue', 'white', 'sepia-paper', 'tangerine', 'light-red', 'deep-red']) console.log(n.padEnd(12), rgb(palette[n]));
for (const m of (process.argv.slice(2).length ? process.argv.slice(2) : ['17', '19', '23.2']).map(Number)) {
  const f = m / 60;
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + (414 + f) * 3_600_000;
  const v = L.of('knobs.ts').parseValues(L.of('cyclical/def.ts').CYCLICAL_DEF, { minutes: 60, detail: 'high' }), env = { w: 64, h: 36, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(3, 7, 5), still: true };
  const state = S.cyclicalEngine.init(env, v);
  V.seeThrough(v); S.cyclicalEngine.render(state, v, new Uint32Array(64 * 36), palette, env); S.webColours(state, palette, env.ground);
  const lives = R.patchRailsOf(state.cycle), sky = new Map(N.withBehind([], state.cycle, 1234, f, () => (a, b, c) => S.lifeInk(state, a, b, c), palette, env.ground).map((g) => [g.x, g]));
  const list = [...K.behindOf(state.cycle, 1234)].filter((b) => sky.has(b.x)).sort((a, b) => a.off - b.off), every = Math.ceil(list.length / 16);
  console.log(`\n${m}: ${list.length} lit; layer ${V.SEEING.layer}`);
  list.forEach((b, k) => { if (k % every !== 0) return; const then = K.thenOf(f, b.off), was = S.lifeInk(state, lives.ignite[b.patch], lives.tau[b.patch], then), g = sky.get(b.x); console.log(`${(b.off / 1e9).toFixed(1).padStart(5)} bn ly, seen at ${(then * 60).toFixed(1)}, red ${K.redOf(f, then).toFixed(2)}, left ${was.left.toFixed(2)}: ${rgb(was.ink)} -> ${rgb(g.ink)}  lit ${g.lit.toFixed(2)}`); });
}
