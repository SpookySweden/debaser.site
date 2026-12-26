/* THE LIMIT, ON THE MOVE: one-cloth's way in and back by the wheel alone (universe 480, minute 27, 384 x 216, twenty pictures a second), once with the web's limit on and once without any: the light of each picture, stretch by stretch.
   node --max-old-space-size=5000 Temp/THE-SEAM/limit.cjs [--leave hold | tight] [folder for its pictures]
   Said as one line of JSON for each stretch: how many pictures, mean light, least lit. */
'use strict';
const { page, opt } = require('../ONE-CLOTH/page.cjs'), { grey } = require('../ONE-CLOTH/strands.cjs'), { planting } = require('./seam.cjs');
async function wayIn({ leave = [], w = 384, h = 216, every = 30, deep = 46, dir = null, n = 480, minute = 27, dot = 9765 } = {}) {
  const list = leave.length ? leave : ['none'], p = await page({ w, h, n, minute, cycle: 60, planted: planting(list, false) }), D = p.lib('under-door.ts'), S = p.lib('survey.ts'), rows = []; let step = 0, f = 0;
  const go = (m, what) => { for (let i = 0; i < m; i += 1) { p.tick(1, 0); step += 1; if (step % 3) continue; p.draw(); let light = 0, lit = 0; for (const v of p.px) { const g = Math.max(0, grey(v) - 9); light += g; if (g > 12) lit += 1; } rows.push({ f, what, wide: p.wide(), light: light / p.px.length, lit: (100 * lit) / p.px.length }); if (dir !== null) p.png(`${dir}/${String(f).padStart(4, '0')}.png`); f += 1; } };
  p.tick(60, 30); for (let k = 0; k < 8 && !S.charted(p.state); k += 1) { p.act('wheel-out'); p.tick(40, 3); } p.point(dot); for (let k = 0; k < 3600 && (k < 60 || !(D.wideDoor()?.wideThere() && !p.pane().underMakes())); k += 1) p.tick(1, k % 6 === 0 ? 1 : 0); go(30, 'map');
  for (let i = 0; i < 34 && p.cam().z < deep; i += 1) { if (p.cam().z < 1) p.point(dot); p.act('wheel-in'); go(every, 'in'); } go(80, 'deep'); for (let i = 0; i < 34 && !S.charted(p.state); i += 1) { p.act('wheel-out'); go(Math.round(every * 0.7), 'back'); } go(40, 'map'); return rows; }
const STRETCHES = [['0.3 to 0.1', 0.1, 0.3], ['0.1 to 0.03', 0.03, 0.1], ['0.03 to 0.006', 0.006, 0.03], ['nearer', 0, 0.006]];
const told = (rows) => ['in', 'back'].flatMap((what) => STRETCHES.map(([name, a, b]) => { const l = rows.filter((r) => r.what === what && r.wide >= a && r.wide < b); return { k: `${what}, ${name}`, n: l.length, light: l.reduce((s, r) => s + r.light, 0) / Math.max(1, l.length), lit: l.reduce((s, r) => Math.min(s, r.lit), 100) }; }));
module.exports = { wayIn, told };
if (require.main === module) (async () => { const dir = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null; if (dir) require('node:fs').mkdirSync(dir, { recursive: true }); const rows = await wayIn({ leave: (opt('leave', '') || '').split(',').filter(Boolean), dir }); for (const r of told(rows)) console.log(JSON.stringify(r)); process.exit(0); })();
