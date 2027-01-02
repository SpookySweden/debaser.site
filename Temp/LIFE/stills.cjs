/*
 * LIFE SEEN FROM AFAR, as pictures of OMEGA's own engine (?life=1), each named by where one stands and when.
 *   node Temp/LIFE/stills.cjs --out <folder> [--size 600x323] [--n 60] [--part galaxy|system|orbit]
 */
const path = require('node:path');
const { story, png } = require('../THE-DEVICE/bench.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [w, h] = opt('size', '600x323').split('x').map(Number), N = Number(opt('n', '60')), out = opt('out', 'Temp/shots'), part = opt('part', 'all');
const s = story({ w, h, N });
const [W, LL, SW, C, ST, O] = ['../life/worlds', 'cyclical/life-live', 'cyclical/life-switch', 'cyclical/cosmology', 'starfieldplus/sim', 'cyclical/dive'].map((name) => s.lib(`${name}.ts`));
const say = (state, word) => s.E.action(state, word, s.values, s.env);
const minute = () => (((s.clock.now - s.moment(N, 0)) / 600_000) * 10).toFixed(2);
const save = (name, state, what) => { let px = null; for (let k = 0; k < 50; k += 1) { s.step(state, 1, 1000 / 60); px = s.draw(state); } png(path.join(out, `${name}.png`), px, w, h, 2, s.ground); console.log(`PICTURE ${name}: universe ${N}, minute ${minute()} of 10, ${what}`); return px; };
const at = (f = 0.4) => { const state = s.begin(f); s.ask(state, s.X.DEVICE_SAYS.find); s.step(state, 40); say(state, SW.LIFE_SAYS.marked); s.step(state, 2); return state; };
const laid = (state) => O.galaxyValues(state, s.values);

if (part === 'all' || part === 'galaxy') {
  for (const f of [0.34, 0.36, 0.4, 0.5, 0.6]) {
    const state = at();
    s.go(state, N, f, 300);
    if (state.galaxy === null) { console.log('gone at', f); continue; }
    const { visit } = state.galaxy;
    if (visit !== null) visit.zoom = visit.shown = ST.zoomMost(state.galaxy, visit, laid(state)) * 0.98;
    s.step(state, 60);
    const counts = LL.lifeReadings(state.galaxy, laid(state).systems);
    save(`galaxy-${f}`, state, `the whole galaxy, marks up. ${SW.lifeWords(counts)}`);
    if (f === 0.4) { say(state, SW.LIFE_SAYS.plain); save(`galaxy-${f}-plain`, state, 'the same, marks away'); }
  }
}
// The sun with the most living worlds, and one of its worlds that turns green.
const pick = () => { const state = at(); const { worlds } = LL.livingWorlds(state.galaxy), count = new Map(); for (const one of worlds) if (one.greenAt !== null) count.set(one.system, (count.get(one.system) ?? 0) + 1); const [k] = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]; return { state, k, world: worlds.filter((one) => one.system === k && one.greenAt !== null).sort((a, b) => b.facts.living - a.facts.living || a.planet - b.planet)[0] }; };
if (part === 'all' || part === 'system') {
  const { state, k, world } = pick();
  for (const [name, years] of [['stirs', world.stirsAt + 60e6], ['green', world.greenAt + 3e9]]) {
    s.go(state, N, C.fOfYears(years), 300);
    ST.goTo(state.galaxy, k, laid(state), -1); s.step(state, 400);
    save(`system-${name}`, state, `at ${state.galaxy.systems[k].name}: ${LL.livingWorlds(state.galaxy).worlds.filter((one) => one.system === k).map((one) => W.whyOf(one, years)).join(' | ')}`);
  }
}
if (part === 'all' || part === 'orbit') {
  const { state, k, world } = pick();
  for (const [name, years] of [['0-before', world.greenAt - 20e6], ['1-a-third', world.greenAt + 55e6], ['2-two-thirds', world.greenAt + 95e6], ['3-green', world.greenAt + 400e6]]) {
    s.go(state, N, C.fOfYears(years), 200);
    say(state, SW.LIFE_SAYS.plain);
    ST.goTo(state.galaxy, k, laid(state), world.planet); s.step(state, 500);
    save(`orbit-${name}`, state, `${state.galaxy.systems[k].name} ${world.id} (${world.kind}) filling the window, its ground ${(W.greenOf(world, years) * 100).toFixed(0)} in 100 grown: ${W.whyOf(world, years)}`);
  }
}
