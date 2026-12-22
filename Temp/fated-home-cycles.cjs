/**
 * FATED CRASHES F5's print (the design's "Least sure of": "the F1 builder prints HOME's list for three cycles and says"): the
 * HOME galaxy entered as OMEGA enters it, at three cycles running, and its fated list as it plays at CYCLE 60 and at CYCLE 10
 * (the two-minute cap), with HOME's dot's fading stretch (the only place its worlds fall).
 * Run after `node Temp/cyclical/compile-dive.cjs`: node Temp/fated-home-cycles.cjs
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const path = require('node:path');

const OUT = path.join(process.env.CYCLICAL_DIVE_OUT || path.join(__dirname, 'cyclical', 'dive-plant-out'), 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const G = require(path.join(OUT, 'cyclical/galaxies.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const K = require(path.join(OUT, 'knobs.js'));
const F = require(path.join(OUT, 'cyclical/fated.js'));
const H = require(path.join(OUT, 'cyclical/fated-hookup.js'));
const FT = require(path.join(OUT, 'cyclical/fate.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));

S.AUTO.on = false;
const LENGTH = 60 * 60_000;
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
const env = { w: 228, h: 128, pointer: null, solids: [], random: Math.random, ground: 0 };
const homeDot = (cosmos) => {
  for (let i = 0; i < cosmos.cycle.matter.n; i += 1) if (cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, i) === G.HOME_SEED) return i;
  return -1;
};
const clock = (share) => {
  const m = Math.floor(share * 60);
  return `${m}:${String(Math.round((share * 60 - m) * 60) % 60).padStart(2, '0')}`;
};

const first = C.cycleAt(Date.now(), 60).n;
let falls = 0;
for (let n = first; n < first + 3; n += 1) {
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + n * LENGTH + Math.round(0.3 * LENGTH);
  const state = O.omegaEngine.init(env, v);
  O.omegaEngine.step(state, v, env);
  const dot = homeDot(state.cosmos);
  if (dot < 0) {
    console.log(`cycle ${n}: HOME's dot not on the web at 30% (swallowed or not formed): no list`);
    continue;
  }
  O.dive(state, dot, v, env);
  for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) O.omegaEngine.step(state, v, env);
  O.omegaEngine.step(state, v, env);
  const live = H.FATED_OF.get(state.galaxy);
  const fate = FT.fateOf(FT.fateAt(state.cosmos.cycle, dot, FT.newFate()));
  const fading = F.fadingOf(fate);
  if (live === undefined) {
    console.log(`cycle ${n}: HOME entered (seed ${state.seed}), but no fated list was made`);
    continue;
  }
  const at10 = F.cappedOf(live.all, 10);
  const at60 = F.cappedOf(live.all, 60);
  const count = (list, kind) => list.filter((e) => e.kind === kind).length;
  falls += count(live.all, 'fall');
  console.log(`\ncycle ${n}: HOME (seed ${state.seed}, dot ${dot}); fading ${fading === null ? 'never this cycle' : `${clock(fading[0])} to ${clock(fading[1])}`}`);
  console.log(`  dealt ${live.all.length}: ${count(live.all, 'comet')} comets, ${count(live.all, 'ring')} rings, ${count(live.all, 'fall')} falls; at CYCLE 60, ${at60.length} play; at CYCLE 10, ${at10.length} (never nearer than two minutes apart)`);
  for (const e of live.all) {
    const sys = state.galaxy.systems[e.system];
    const what = e.kind === 'comet' ? `comet${e.fast ? ' (fast)' : ''} into ${e.planet < 0 ? 'the sun' : `planet ${e.planet}`}` : e.kind === 'ring' ? `moon ${e.moon} of planet ${e.planet} to a ring` : `world ${e.planet} falls into its sun`;
    console.log(`  ${clock(e.at).padStart(5)}  system ${String(e.system).padStart(3)} ${sys === undefined ? '' : `(${sys.name})`.padEnd(14)} ${what}${at60.includes(e) ? '' : '   [not at CYCLE 60]'}${at10.includes(e) ? '' : '   [not at CYCLE 10]'}`);
  }
}
console.log(`\nHOME over three cycles: ${falls} falls${falls === 0 ? " (falls are dealt only in its dot's fading stretch, a minute or two a cycle: a lost world in HOME is rare)" : ''}`);
