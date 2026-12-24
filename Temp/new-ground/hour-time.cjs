// THE NEW GROUND, piece E: what the hour costs: whole pictures at 384 x 216, `net` as it is beside D3 (D_TREE: a checkout of ced207ad with its node_modules), in turns, in ONE run, at the same place and hour, both under the evening's sky. Nothing else may run beside it. About a minute.
//   D_TREE=... node Temp/new-ground/hour-time.cjs [--hours noon,low,...] [--rounds 1]
const { performance } = require('node:perf_hooks'); void performance;
const { lights } = require('./hour.cjs'), { open, flight } = require('./laptop.cjs');
const opt = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const HOURS = { noon: ['38/30'], low: ['10/30'], set: ['2/30'], night: ['-14/30'], moon: ['-20/30;40/-40/1'], two: ['25/30,20/-80/0.7/0.05'], 'two low': ['6/30,20/-80/0.7/0.05'], red: ['30/30@0.03'], 'down at noon': ['38/30', true], 'down at dusk': ['2/30', true], 'down by moon': ['-20/30;40/-40/1', true] };
const at = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; }, two = (t) => `${at(t, 0.5).toFixed(1)} / ${at(t, 0.95).toFixed(1)} (most ${at(t, 1).toFixed(0)})`;
(async () => {
  const names = opt('hours', 'noon,low,set,night').split(','), ways = opt('ways', 'net,D').split(','), lib = Object.fromEntries(ways.map((w) => [w, open(w)])), got = {};
  for (let r = 0; r < Number(opt('rounds', 1)); r += 1) for (const name of names) for (const way of r % 2 ? ways.slice().reverse() : ways) {
    const L = lib[way], [text, down] = HOURS[name], own = lights({ HUE_SUN: lib.net.HUE_SUN }, text);
    const more = (p) => { const b = own.suns(0, p), [lx, ly, lz] = b.first; return { lx, ly, lz, sun: own.sunInk, ...(b.second ? { second: b.second } : {}), nightLights: b.nights }; };
    const f = await flight(L, ['', 'temperate', 0, down ? 1.006 : 1.012, down === true], null, null, { more, heat: own.heat, frames: down ? 170 : 100, high: (n) => (down ? [1.35, 0.006, Math.min(1, n / 169)] : [0.012, 0.012, 0]), slide: () => (down ? 0 : 0.0022) });
    ((got[name] ??= {})[way] ??= []).push(...f.times);
  }
  console.log('ms a whole picture, the middle one / one in twenty');
  console.table(names.map((n) => ({ hour: n, ...Object.fromEntries(ways.map((w) => [w, two(got[n][w])])), ...(got[n].D ? { 'more than D3': `${(at(got[n].net, 0.5) - at(got[n].D, 0.5)).toFixed(1)} / ${(at(got[n].net, 0.95) - at(got[n].D, 0.95)).toFixed(1)}` } : {}) })));
  process.exit(0);
})();
