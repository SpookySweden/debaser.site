/* THE WHOLE IN THE DARK: universe 523, minute 24, 600 x 323, by the wheel out from the map: two rolls out, and at the shape, at rest: how many of 100 cells are lit, and the mean light. As it was before the lines (562adbe49): 52.2 and 23.55, 12.4 and 8.14.
   node --max-old-space-size=4500 Temp/THE-SEAM/shape.cjs [--leave x] [--out <folder>] */
'use strict';
const { page, opt } = require('../ONE-CLOTH/page.cjs'), { grey } = require('../ONE-CLOTH/strands.cjs'), { planting } = require('./seam.cjs');
const WAS = { two: [52.2, 23.55], shape: [12.4, 8.14] };
async function shape({ leave = [], out = null } = {}) {
  const p = await page({ w: 600, h: 323, n: 523, minute: 24, cycle: 60, planted: planting(leave.length ? leave : ['none'], false) }), S = p.lib('survey.ts'), D = p.lib('under-door.ts'), got = {}, go = (n) => { for (let i = 0; i < n; i += 1) p.tick(1, i % 6 === 0 ? 1 : 0); }; go(60); p.point(9765);
  for (let z = 0; z < 3600 && (z < 60 || !(D.wideDoor()?.wideThere() && !p.pane().underMakes())); z += 1) { p.tick(1, z % 6 === 0 ? 1 : 0); if (z % 30 === 0) await new Promise((ok) => setTimeout(ok, 2)); } while (!S.charted(p.state)) { p.act('wheel-out'); go(40); }
  for (const [rolls, name] of [[2, 'two'], [7, 'shape']]) { for (let i = 0; i < rolls; i += 1) { p.act('wheel-out'); go(32); } go(900); p.draw(); let [lit, light] = [0, 0]; for (const v of p.px) { const g = Math.max(0, grey(v) - 9); light += g; if (g > 12) lit += 1; } got[name] = { lit: (100 * lit) / p.px.length, light: light / p.px.length, was: WAS[name] }; if (out) p.png(`${out}/${name}.png`); }
  return got; }
module.exports = { shape };
if (require.main === module) shape({ leave: (opt('leave', '') || '').split(',').filter(Boolean), out: opt('out', null) }).then((r) => { console.log(JSON.stringify(r)); process.exit(0); });
