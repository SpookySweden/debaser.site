/* eslint-disable */
// THE RIDE IN THE REAL PAGE: a copy built by Temp/gas-way/built.cjs, in Chromium, the mouse's own wheel: down to a world's ground and back up, a picture of the page every so often, and what the eye's place was in it.
//   node -r ./Temp/worlds-let-go/chrome.cjs Temp/orbit-to-ground/page.cjs <copy> <folder for pictures> [worlds, 2]      (chrome.cjs and kit.cjs are WORLDS LET GO's.)
const fs = require('node:fs'), { open } = require('../gas-way/page-open.cjs'), [folder, to, many = '2'] = process.argv.slice(2), nap = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(to, { recursive: true });
(async () => {
  const K = require('../worlds-let-go/kit.cjs'); let list = [], dot = -1, minute = 0;
  // (A minute of this hour and a galaxy in which enough worlds have the sun, now and five minutes on: in some hours few have.)
  for (const m of [18, 24, 14]) for (const from of [0.4, 0.5, 0.3, 0.7, 0.2]) { if (list.length >= 6) break; const s = await K.open({ at: Date.now() + (m - (Date.now() / 60_000) % 60) * 60_000, from }).catch(() => null); if (s === null) continue; const lit = K.worldsOf(s, 20); s.later(300_000); const both = lit.filter(([k]) => s.lit(k)); if (both.length > list.length) [list, dot, minute] = [both, s.dot, m]; }
  console.log(`${list.length} worlds in the light, minute ${minute}`); if (list.length < +many) throw new Error('too few worlds to ride');
  const it = await open(folder, { wide: 1200, tall: 646, minute }), { page, sky } = it;
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await page.mouse.move(600, 260);
  for (let n = 0; n < 60; n += 1) { const rung = await sky(() => globalThis.__gas.state.rung); if (rung === 'galaxy') break; if (rung === 'cosmos' && n % 10 === 0) await sky((d) => globalThis.__gas.dive(d), dot); await nap(500); }
  await nap(3000); let red = 0;
  const where = () => sky(() => { const v = globalThis.__gas.state.galaxy.visit; return { on: v?.planet ?? null, ground: !!v?.terrain, lh: v?.terrain?.c?.lh ?? null, shown: v?.shown ?? null }; });
  for (const [n, [k, p]] of list.slice(0, +many).entries()) {
    await sky(([a, b]) => globalThis.__gas.go(a, b), [k, p]); for (let i = 0; i < 80 && !(await sky(() => (globalThis.__gas.state.galaxy.visit?.arrive ?? 0) >= 1)); i += 1) await nap(250); await nap(2500);
    const words = [];
    for (const [leg, by] of [['in', -100], ['out', 100]]) { let there = 0; for (let i = 0; i < 45; i += 1) { await page.mouse.wheel(0, by); const s = await where(); await page.screenshot({ path: `${to}/world${n + 1}-${leg}-${String(i).padStart(2, '0')}.png`, timeout: 60_000 }); words.push(`${leg} ${i}: ${s.ground ? `ground, ${s.lh.toFixed(2)}` : `orbit, zoom ${s.shown?.toFixed(2)}`}`); if (s.on !== p) break; if (leg === 'in' ? s.ground && s.lh < -3 : !s.ground && words.some((q) => q.startsWith('out') && q.includes('ground'))) there += 1; if (there > 6) break; await nap(120); } if (there === 0) red += 1; }
    console.log(`world ${n + 1} (${k}:${p}): ${words.join('; ')}`);
  }
  const errors = await it.end(); console.log(errors.length || red ? `RED ${red} ways not ridden to the end ${errors.slice(0, 3).join(' | ')}` : 'no error on the page, every way ridden'); process.exit(errors.length || red ? 1 : 0);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
