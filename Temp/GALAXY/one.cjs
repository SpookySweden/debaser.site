/* THE ONE GALAXY, everything a sheet of it wants: node Temp/GALAXY/one.cjs <out> [--map A] [--patch 5974] [--lenses] [--only whole,among,...] */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { png } = require('../THE-VIEW/load.cjs'), { read } = require('./gas.cjs'), { who, whenOld } = require('./who.cjs'), { seeAll, VIEWS, amongOf } = require('./light.cjs'), { paint } = require('./looks.cjs'), { lay } = require('./chart.cjs');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? or : process.argv[i + 1]; }, out = process.argv[2], file = path.join(__dirname, 'maps', `${opt('map', 'A')}.maps.gz`), g = who(456, Number(opt('patch', 5974))), m = read(file), built = g.built(), only = opt('only', '').split(',').filter(Boolean), want = (n) => only.length === 0 || only.includes(n), t0 = Date.now(); fs.mkdirSync(out, { recursive: true });
const save = (name, px) => { png(`${out}/${name}.png`, px, 384, 216, 1, 0); console.log(`${name}: ${Date.now() - t0} ms`); };
(async () => {
  const views = { whole: VIEWS.whole({}), among: amongOf(g, {}, m), edge: VIEWS.edge({}) }, seen = {};
  const see = async (v) => (seen[v] ??= await seeAll(g, m, { w: 384, h: 216, fine: 2, one: v !== 'edge', torn: v === 'edge', near: false, view: views[v] }, file)), eye = (v) => (v === 'among' ? 1 : 0), age = 0.45;
  for (const v of ['whole', 'among', 'edge']) if (want(v)) save(v, paint(g, m, await see(v), 'hearth', built, { eye: eye(v), near: v === 'among', age }));
  if (want('ages')) {
    const turn = (s, how) => { for (const [keys, by] of how) for (const k of keys) for (let i = 0; i < s[k].length; i += 1) s[k][i] *= by; return s; }, at = (n) => path.join(__dirname, 'maps', `${n}.maps.gz`);
    for (const [name, map, age2, how] of [['young', 'Y', 0.08, [[['bulge'], 0.3], [['old', 'oldRaw'], 0.4], [['spark', 'sparkRaw'], 1.2]]], ['turning', 'M', 0.28, [[['bulge'], 0.65], [['old', 'oldRaw'], 0.75]]]]) save(`age-${name}`, paint(g, read(at(map)), turn(await seeAll(g, m, { w: 384, h: 216, fine: 2, one: true, view: views.whole }, at(map)), how), 'hearth', built, { age: age2 }));
    const o = whenOld(g), mo = read(at('giant')); save('age-old', paint(o, mo, await seeAll(o, mo, { w: 384, h: 216, fine: 2, dust: 0, view: views.whole }, at('giant')), 'hearth', o.built(), { age: 0.9 }));
  }
  for (const v of ['whole', 'among']) for (const [name, how] of [['built', { built: 1 }], ['layer', { layer: 1 }], ['both', { built: 1, layer: 0.72 }]]) if (want(`map-${name}`)) { let says = null; save(`${v}-map-${name}`, paint(g, m, await see(v), 'hearth', built, { eye: eye(v), near: v === 'among', age, after: (o) => { says = lay(o, how, eye(v)); } })); fs.writeFileSync(`${out}/${v}-map-${name}.json`, JSON.stringify(says)); }
  if (process.argv.includes('--lenses')) { const { LENSES, prep } = require('./lenses.local.cjs'), s = prep(await see('whole'), g); for (const [name, look] of Object.entries(LENSES)) if (want('lenses') || want(name)) save(`lens-${name}`, paint(g, m, s, 'hearth', built, look ? { look, after: look.after, age } : { age })); }
})();
