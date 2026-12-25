/*
 * TWO CLICKS GO IN (`click-go.ts`; the corner's own words with HOME switched off: "CLICK A GALAXY TO FLY TO IT · CLICK IT AGAIN TO GO
 * IN"): from the whole web, one click on a galaxy flies to it, and one more where it then is, the middle of the sky, goes into that
 * very galaxy. Asked of ten galaxies, nearer and farther than the rest, at two moments of the hour.
 * Seen red on the code of 2026-12-22 (a8f0f2a), where none of these got in: the zoom was not read from the clicked galaxy's own height. `--root <a copy of the repo>` asks another copy.
 * Run: node Temp/check-omega-click-in.cjs
 */
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');
const at = process.argv.indexOf('--root');
const ROOT = at > 0 ? path.resolve(process.argv[at + 1]) : path.join(__dirname, '..');
const mod = (name) => loadTs(path.join(ROOT, 'app/lib/backdrops', `${name}.ts`));
const [D, S, C, GO] = ['dive', 'sim', 'cycle', 'click-go'].map((name) => mod(`cyclical/${name}`));
const VALUES = { ...mod('cyclical/def').CYCLICAL_DEF.defaults, detail: 'medium', crowd: 0 };
const PALETTE = Object.fromEntries(mod('engine').DYES.map((name) => [name, 0xff808080]));
const env = { w: 480, h: 270, pointer: null, solids: [], random: () => 0.5, ground: 0 };
const pixels = new Uint32Array(env.w * env.h);
let t = 0;
S.CYCLICAL_CLOCK.now = () => t;
S.CYCLICAL_CLOCK.perf = () => t;

const bad = [];
const RUNS = 10;
for (let run = 0; run < RUNS; run += 1) {
  t = C.CYCLE_EPOCH + 425 * 3_600_000 + (run % 2 === 0 ? 20 : 40) * 60_000;
  const state = D.omegaEngine.init(env, VALUES);
  const step = (count, pointer) => {
    for (let k = 0; k < count && state.rung !== 'galaxy'; k += 1) {
      t += 1000 / 60;
      D.omegaEngine.step(state, VALUES, { ...env, pointer });
    }
  };
  const click = (x, y) => {
    D.omegaEngine.press(state, x, y, VALUES, { ...env, pointer: { x, y, down: true } });
    step(3, { x, y, down: true });
    step(2, { x, y, down: false });
  };
  step(2, null);
  D.omegaEngine.render(state, VALUES, pixels, PALETTE, env);
  const { cosmos } = state;
  const { matter } = cosmos.cycle;
  // The galaxy a click means where some dot is, well on the screen: spread through the web by its number.
  let dot = -1;
  let p = null;
  for (let k = 0; k < matter.n && dot < 0; k += 1) {
    const i = (run * 877 + k) % matter.n;
    if (cosmos.rails.matterIn[i] === 1) continue;
    p = S.dotAt(cosmos, i, env);
    if (p.x > 100 && p.x < 380 && p.y > 60 && p.y < 210) dot = S.goDotAt(cosmos, p.x, p.y, env);
    // (One that is not taken while he flies there: on the map that gathers gently the tenth had four seconds left.)
    if (dot >= 0 && cosmos.cycle.swallow[dot] < cosmos.rails.f + 1 / 60) dot = -1;
  }
  click(p.x, p.y);
  const first = GO.clickedTo(cosmos.root);
  step(240, { x: p.x, y: p.y, down: false });
  click(env.w / 2, env.h / 2);
  step(600, { x: env.w / 2, y: env.h / 2, down: false });
  if (first !== dot || state.rung !== 'galaxy' || state.dot !== first) bad.push(`run ${run}: clicked ${dot}, flew to ${first}, ended ${state.rung === 'galaxy' ? `in ${state.dot}` : 'on the web'}`);
}
for (const line of bad) console.log(`RED ${line}`);
if (bad.length > 0) process.exit(1);
console.log('two clicks go in: 10 of 10 galaxies clicked were gone into, each the very one');
