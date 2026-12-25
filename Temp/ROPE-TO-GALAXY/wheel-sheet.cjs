/* EVERY ROLL FROM ZOOM 24 TO THE GALAXY WHOLE, a picture each, today's beneath the way's word. node wheel-sheet.cjs <folder> [--kind 1 --pick 1 --minute 27] [--noweb] [--off (today)] [--from 24]; then wheel-sheet.py <folder> <out.png> */
'use strict';
const fs = require('node:fs'), { stage, opt } = require('./wheel-kit.cjs'), out = process.argv[2];
(async () => { fs.mkdirSync(out, { recursive: true }); for (const f of fs.readdirSync(out)) fs.rmSync(`${out}/${f}`); const p = await stage({ toward: !process.argv.includes('--off'), web: !process.argv.includes('--noweb'), minute: Number(opt('minute', 27)), w: Number(opt('w', 384)), h: Number(opt('h', 216)) });
  const dot = p.dots(Number(opt('kind', 1)))[Number(opt('pick', 1))], x = p.w / 2, y = p.h / 2; p.over(dot, Number(opt('from', 24)), x, y); p.tick(3, true);
  if (!process.argv.includes('--noweb')) for (let k = 0; k < 6000 && (p.pane().underWaits() || p.pane().underMakes()); k += 20) { p.tick(20); if (k > 5000) console.log('still making'); } p.tick(120);
  let was = null; const list = []; for (let r = 0; r < 30; r += 1) { p.draw(); const way = p.way(), at = p.where(dot); let light = 0; for (const v of p.px) light += (v & 255) + ((v >> 8) & 255) + ((v >> 16) & 255); light /= 3 * p.px.length;
    const wide = way?.wide ?? p.wide(dot), words = `${r}  ${wide >= 1e6 ? `${(wide / 1e6).toFixed(1)} million` : `${Math.round(wide / 1000)},000`}  ${p.state.rung === 'galaxy' ? 'own sky' : 'map'}  ${way ? `at ${way.at.toFixed(2)}, ${(2 * way.cells).toFixed(0)} cells` : ''}`; p.png(`${out}/${String(r).padStart(2, '0')}.png`); list.push(words);
    console.log(`${words}; light ${light.toFixed(1)}${was ? ` x${(light / was).toFixed(2)}` : ''}; at ${at.x.toFixed(1)}, ${at.y.toFixed(1)}`); was = light; if (way !== null && way.wide < way.whole * 1.249) break; p.roll(1, x, y, 60); }
  fs.writeFileSync(`${out}/words.json`, JSON.stringify(list)); })();
