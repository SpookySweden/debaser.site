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
// (`--bysun`: with WORLDS BY THEIR SUN on too.)
if (process.argv.includes('--bysun')) s.lib('starfieldplus/terrain/by-sun-switch.ts').BY_SUN.on = true;
const by = process.argv.includes('--bysun') ? '-bysun' : '';
const say = (state, word) => s.E.action(state, word, s.values, s.env);
const minute = () => (((s.clock.now - s.moment(N, 0)) / 600_000) * 10).toFixed(2);
// (A flight takes time, and at this pace seconds are a billion years: the moment is set again before each picture, and hardly goes on while it is drawn.)
const save = (name, state, what, f = null) => { let px = null; if (f !== null) s.clock.now = s.moment(N, f); for (let k = 0; k < 50; k += 1) { s.step(state, 1, 0.001); px = s.draw(state); } if (typeof what === 'function') what = what(); png(path.join(out, `${name}.png`), px, w, h, 2, s.ground); console.log(`PICTURE ${name}: universe ${N}, minute ${minute()} of 10, ${what}`); return px; };
const at = (f = 0.4) => { const state = s.begin(f); s.ask(state, s.X.DEVICE_SAYS.find); s.step(state, 40); say(state, SW.LIFE_SAYS.marked); s.step(state, 2); return state; };
const laid = (state) => O.galaxyValues(state, s.values);

if (part === 'all' || part === 'galaxy') {
  for (const f of [0.34, 0.4, 0.6]) {
    const state = at(f);
    s.go(state, N, f, 300);
    if (state.galaxy === null) { console.log('gone at', f); continue; }
    const { visit } = state.galaxy;
    const counts = () => SW.lifeWords(LL.lifeReadings(state.galaxy, laid(state).systems));
    for (const [far, share] of f === 0.4 ? [['whole', 0.25], ['part', 0.06]] : [['whole', 0.25]]) {
      if (visit !== null) Object.assign(visit, { pitch: 1.0, zoom: ST.zoomMost(state.galaxy, visit, laid(state)) * share, shown: ST.zoomMost(state.galaxy, visit, laid(state)) * share });
      s.step(state, 60, 0.001);
      save(`galaxy-${f}-${far}`, state, () => `over the ${far} galaxy, marks up. ${counts()}`, f);
      if (f === 0.4) { say(state, SW.LIFE_SAYS.plain); save(`galaxy-${f}-${far}-plain`, state, 'the same, marks away', f); say(state, SW.LIFE_SAYS.marked); }
    }
  }
}
// The sun with the most living worlds, and one of its worlds that turns green.
const pick = () => { const state = at(); const { worlds } = LL.livingWorlds(state.galaxy), count = new Map(); for (const one of worlds) if (one.greenAt !== null) count.set(one.system, (count.get(one.system) ?? 0) + 1); const [k] = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]; return { state, k, world: worlds.filter((one) => one.system === k && one.greenAt !== null)[0] }; };
const worldsOf = (state, look) => { const TC = s.lib('starfieldplus/true-colour.ts'), HU = s.lib('starfieldplus/terrain/hue.ts'); return LL.livingWorlds(state.galaxy).worlds.filter((one) => one.kind === 'temperate' && one.greenAt !== null && one.greenAt < 30e9 && one.facts.water < 0.62 && HU.hueOf(TC.hueWorldAt(state.galaxy.terrain, state.galaxy.systems, one.system, one.planet)).look === look); };
/** A world by name of its kind and look: a temperate one whose land is in natural inks, or in its own. */
const worldOf = (state, look) => { const TC = s.lib('starfieldplus/true-colour.ts'), HU = s.lib('starfieldplus/terrain/hue.ts'); return LL.livingWorlds(state.galaxy).worlds.find((one) => one.kind === 'temperate' && one.greenAt !== null && one.greenAt < 30e9 && one.facts.water < 0.62 && HU.hueOf(TC.hueWorldAt(state.galaxy.terrain, state.galaxy.systems, one.system, one.planet)).look === look); };
const bright = (px) => { let sum = 0; for (let y = (h * 0.3) | 0; y < h * 0.7; y += 2) for (let x = (w * 0.4) | 0; x < w * 0.6; x += 2) { const c = px[y * w + x]; sum += (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255); } return sum; };
/** Turned to its day side, by looking. */
const toDay = (state) => { const { visit } = state.galaxy; let [best, most] = [visit.yaw, -1]; for (let n = 0; n < 12; n += 1) { visit.yaw = (n * Math.PI) / 6; s.step(state, 3, 0.001); const much = bright(s.draw(state)); if (much > most) [best, most] = [visit.yaw, much]; } visit.yaw = best; s.step(state, 3, 0.001); };
if (part === 'all' || part === 'system') {
  const { state, k, world } = pick();
  for (const [name, years] of [['stirs', world.stirsAt + 60e6], ['green', world.greenAt + 3e9]]) {
    s.go(state, N, C.fOfYears(years), 300);
    ST.goTo(state.galaxy, k, laid(state), -1); s.step(state, 400, 0.001);
    Object.assign(state.galaxy.visit, { pitch: 0.6 });
    save(`system-${name}`, state, () => `at ${state.galaxy.systems[k].name}: ${LL.livingWorlds(state.galaxy).worlds.filter((one) => one.system === k).map((one) => W.whyOf(one, years)).join(' | ')}`, C.fOfYears(years));
  }
}
if (part === 'all' || part.startsWith('orbit')) for (const look of part === 'all' ? ['not', 'fully'] : [part.slice(6)]) {
  const state = at(), world = worldOf(state, look);
  if (world === undefined) { console.log('no such world', look); continue; }
  for (const [name, years] of [['0-before', world.stirsAt + 1e6], ['1-shallows', world.greenAt], ['2-woods', world.greenAt + 180e6], ['3-green', world.greenAt + 460e6]]) {
    const f = C.fOfYears(years);
    s.go(state, N, f, 200);
    say(state, SW.LIFE_SAYS.plain);
    ST.goTo(state.galaxy, world.system, laid(state), world.planet); s.step(state, 500, 0.001);
    s.clock.now = s.moment(N, f);
    toDay(state);
    save(`orbit-${look}-${name}`, state, () => `${state.galaxy.systems[world.system].name} ${world.id} (${world.kind}, land ${look === 'not' ? 'in natural inks' : 'in its own colour'}), its ground ${(state.galaxy.terrain.alive(world.system, world.planet).share * 100).toFixed(0)} in 100 grown: ${W.whyOf(world, years)}`, f);
  }
}
// One face of a world at four moments of its greening: the world held still, and only its life goes on. (It turns meanwhile, truly; so that one can compare.)
if (part === 'face') for (const look of ['not', 'fully']) {
  // (Of the first few such worlds the one that stands best in the light.)
  let [state, world, f, most] = [null, null, 0, -1];
  for (const each of worldsOf(at(), look).slice(0, 7)) {
    const one = at(), when = C.fOfYears(each.greenAt + 460e6);
    s.go(one, N, when, 200);
    if (one.galaxy === null) continue;
    say(one, SW.LIFE_SAYS.plain);
    ST.goTo(one.galaxy, each.system, laid(one), each.planet); s.step(one, 500, 0.001);
    s.clock.now = s.moment(N, when);
    toDay(one);
    const much = bright(s.draw(one));
    if (much > most) [state, world, f, most] = [one, each, when, much];
  }
  s.clock.now = s.moment(N, f);
  const strip = new Uint32Array(w * 1.5 * h * 2).fill(0);
  const moments = [world.stirsAt, world.greenAt, world.greenAt + 90e6, world.greenAt + 180e6, world.greenAt + 290e6, world.greenAt + 450e6];
  moments.forEach((years, n) => {
    const [share, sea] = [W.greenOf(world, years), W.seaOf(world, years)];
    state.galaxy.terrain.alive = () => ({ share, sea, bears: true });
    let px = null;
    for (let k = 0; k < 40; k += 1) px = s.draw(state);
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w / 2; x += 1) strip[(y + Math.floor(n / 3) * h) * w * 1.5 + x + (n % 3) * (w / 2)] = px[y * w + x + w / 4];
  });
  png(path.join(out, `face-${look}${by}.png`), strip, w * 1.5, h * 2, 2, s.ground);
  console.log(`PICTURE face-${look}${by}: universe ${N}, ${state.galaxy.systems[world.system].name} ${world.id}, the same face six times: its sun just lit; its shallows alive; the land 90, 180, 290 and 450 million years on`);
}
// The same world from low down, bare and alive: what one finds who goes there.
if (part === 'low') {
  for (const [name, more] of [['bare', null], ['alive', 460e6]]) {
    const state = at(), world = worldsOf(state, 'not')[2], years = more === null ? world.stirsAt + 1e6 : world.greenAt + more, f = C.fOfYears(years);
    s.go(state, N, f, 200);
    say(state, SW.LIFE_SAYS.plain);
    ST.goTo(state.galaxy, world.system, laid(state), world.planet); s.step(state, 500, 0.001);
    s.clock.now = s.moment(N, f);
    toDay(state);
    const far = state.galaxy.visit.zoom;
    for (const [near, of] of [['near', 0.45], ['low', 0.3]]) {
      Object.assign(state.galaxy.visit, { zoom: far * of, shown: far * of });
      s.step(state, 260, 0.001);
      save(`low-${near}-${name}`, state, () => `${world.id} from ${of} of the way it is seen from orbit: ${W.whyOf(world, years)}`, f);
    }
  }
}
