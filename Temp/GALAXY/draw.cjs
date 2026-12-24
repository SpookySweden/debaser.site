/* Pictures of one galaxy: node Temp/GALAXY/draw.cjs <maps.gz> <out folder> --patch 5974 [--views whole,among,edge] [--looks a,b] [--fine 2] [--set key=value,...] */
'use strict';
const fs = require('node:fs');
const { png } = require('../THE-VIEW/load.cjs'), { read } = require('./gas.cjs'), { who } = require('./who.cjs'), { seeAll, VIEWS, amongOf } = require('./light.cjs'), { LOOKS, paint } = require('./looks.cjs');
const opt = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? or : process.argv[i + 1]; };
const [, , from, out] = process.argv, g = who(Number(opt('n', 456)), Number(opt('patch', 5974))), m = read(from), built = g.built(), t0 = Date.now(); fs.mkdirSync(out, { recursive: true });
const set = Object.fromEntries(String(opt('set', '')).split(',').filter(Boolean).map((p) => { const [k, v] = p.split('='); return [k, Number(v)]; }));
(async () => {
for (const view of opt('views', 'whole,among').split(',')) {
  const s = await seeAll(g, m, { w: 384, h: 216, view: view === 'among' ? amongOf(g, set, m) : VIEWS[view](set), one: set.one === 1, near: view === 'among', torn: view === 'edge', fine: Number(opt('fine', 2)), dust: set.dust ?? (g.kind === 'giant' ? 0 : g.kind === 'dwarf' ? 0.5 : 1) }, from); for (const [key, how] of [['old', set.oldy], ['oldRaw', set.oldy], ['bulge', set.heart], ['mid', set.midy], ['blue', set.bluey], ['blueRaw', set.bluey], ['spark', set.births], ['sparkRaw', set.births], ['gas', set.gasy], ['tau', set.gasy]]) if (how !== undefined) for (let i = 0; i < s[key].length; i += 1) s[key][i] *= how;
  console.log(`${view}: seen in ${Date.now() - t0} ms`);
  fs.writeFileSync(`${out}/${view}-names.json`, JSON.stringify(built.structure.chart.anchors.slice(0, 9).map((k) => { const v = built.systems[k], R = built.portrait.radius, at = s.at(v.x / R, v.y / R, v.z / R); return at && { name: v.name, x: at.x, y: at.y }; }).filter(Boolean)));
  for (const look of opt('looks', Object.keys(LOOKS).join(',')).split(',')) png(`${out}/${opt('as', '')}${view}-${look}.png`, paint(g, m, s, look, built, { age: set.age, dots: set.dots ?? 1, light: set.light ?? 1, near: view === 'among' }), 384, 216, 4, 0);
}
console.log(`${Date.now() - t0} ms`);
})();
