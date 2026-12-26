/* IN, DOWN, AND ALL THE WAY OUT AGAIN: by the wheel alone in to the finest depth, a rest there, out to the shape in the dark; twice. Each time out there: how many seconds till the web about the map is there (the whole box, `wideThere`), and how much of the picture is lit then.
   node --max-old-space-size=5000 Temp/THE-SEAM/out-again.cjs [--n 480 --dot 9765 --minute 12] [--rest 60: seconds down there] [--leave x] */
'use strict';
const { page, opt } = require('../ONE-CLOTH/page.cjs'), { grey } = require('../ONE-CLOTH/strands.cjs'), { planting } = require('./seam.cjs');
async function outAgain({ n = 480, minute = 12, dot = 9765, rest = 60, deep = 46, leave = [], w = 384, h = 216, rounds = 2, say = () => undefined } = {}) {
  const p = await page({ w, h, n, minute, cycle: 60, planted: planting(leave.length ? leave : ['none'], false) }), J = p.lib('out-journey.ts'), D = p.lib('under-door.ts'), S = p.lib('survey.ts'), got = []; const go = (s) => { for (let i = 0; i < s; i += 1) p.tick(1, i % 6 === 0 ? 1 : 0); }, lit = () => { let l = 0; p.draw(); for (const v of p.px) if (grey(v) - 9 > 12) l += 1; return (100 * l) / p.px.length; };
  go(60); for (let k = 0; k < 8 && !S.charted(p.state); k += 1) { p.act('wheel-out'); go(40); } p.point(dot);
  for (let r = 0; r < rounds; r += 1) {
    for (let i = 0; i < 40 && p.cam().z < deep; i += 1) { if (p.cam().z < 1) p.point(dot); p.act('wheel-in'); go(30); } go(rest * 60); for (let i = 0; i < 40 && !S.charted(p.state); i += 1) { p.act('wheel-out'); go(21); }
    for (const [name, rolls] of [['one roll past the map', 1], ['the shape in the dark', 5]]) { for (let i = 0; i < rolls; i += 1) { p.act('wheel-out'); go(32); } const from = p.now; let there = null; for (let s = 0; s < 400 && there === null; s += 1) { go(6); if (D.wideDoor()?.wideThere()) there = p.now - from; if (s % 50 === 0) await new Promise((ok) => setTimeout(ok, 0)); } go(90); got.push({ name: `round ${r + 1}, ${name}`, after: there, lit: lit(), wide: (J.outOf(p.state)?.pose.k ?? 0), minute: p.minute() }); const g = got.at(-1); say(`${g.name}: ${there === null ? 'NEVER' : `${there.toFixed(1)} s`}, ${g.lit.toFixed(0)} in 100 lit, minute ${g.minute.toFixed(1)}`); }
    for (let i = 0; i < 12 && (J.outOf(p.state)?.pose.k ?? 0) > 0; i += 1) { p.act('wheel-in'); go(36); } go(20); p.point(dot); }
  return got; }
module.exports = { outAgain };
if (require.main === module) (async () => { const num = (n, d) => Number(opt(n, d)); await outAgain({ n: num('n', 480), dot: num('dot', 9765), minute: num('minute', 12), rest: num('rest', 60), leave: (opt('leave', '') || '').split(',').filter(Boolean), say: console.log }); process.exit(0); })();
