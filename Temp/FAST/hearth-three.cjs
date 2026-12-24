/*
 * HEARTH IN REAL BROWSERS: the BUILT site (next start), a throwaway page in it (hearth-three/page.txt), opened in Playwright's own Chromium, Firefox and WebKit. Everything a visitor's browser makes of a galaxy
 * is marked; the marks must be one.   node hearth-three.cjs --port 3477 [--in chromium,firefox,webkit]
 */
'use strict';
const PLAY = require(require.resolve('playwright-core', { paths: [process.cwd()] })), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, port = opt('port', '3477'), WANT = 'fc9f538afe7d63e4', FIRST = 1870288055, SEEDS = [2676856014, 3531056404, 835780008, 12, 4711, 99, 31337, 2024];
(async () => {
  const got = {};
  for (const name of opt('in', 'chromium,firefox,webkit').split(',')) {
    const browser = await PLAY[name].launch(), page = await browser.newPage(), o = {}; page.on('pageerror', (e) => console.log(`THREE ${name} page error: ${e.message.slice(0, 160)}`)); const label = `${name} ${browser.version()} on ${process.platform}`;
    try {
      await page.goto(`http://localhost:${port}/hearth-proof`, { waitUntil: 'load', timeout: 90000 }); await page.waitForFunction(() => window.hearthThree !== undefined, null, { timeout: 60000 }); const ask = (k, ...a) => page.evaluate(([k, a]) => window.hearthThree[k](...a), [k, a]);
      const three = await ask('three'), times = []; for (const s of [FIRST, ...SEEDS, three]) { const g = await ask('gas', s); times.push(g.ms); o[`gas ${s}`] = g.mark; for (const [k, v] of Object.entries(g.parts)) o[`gas ${s} ${k}`] = v[0]; o.births ??= {}; o.births[s] = g.parts.births[1]; o.arms ??= {}; o.arms[s] = g.arms; }
      for (const s of [FIRST, 4711, three]) o[`smooth ${s}`] = await ask('smooth', s); for (const n of [0, 7]) { const d = await ask('dwarf', n); o[`dwarf ${n} seed`] = String(d.seed); o[`dwarf ${n} grains`] = d.grains; o[`dwarf ${n} maps`] = d.mark; o[`dwarf ${n} with its suns`] = d.lit; } { const s = await ask('spiralLit', 3); o['spiral met seed'] = String(s.seed); o['spiral met smooth'] = s.mark; o['spiral met with its suns'] = s.lit; }
      const r = await ask('round'); o['round one, glow as steps'] = r.giant[1]; o['disc heart, as steps'] = r.disc[1]; o['~round one, glow raw'] = r.giant[0]; o['~disc heart, raw'] = r.disc[0]; for (const [k, v] of Object.entries(await ask('raw'))) o[`~~${k}`] = v;
      const most = Object.entries(o.births).sort((a, b) => b[1] - a[1])[0]; console.log(`THREE ${label}: first ${o[`gas ${FIRST}`]} ${o[`gas ${FIRST}`] === WANT ? 'AS WANTED' : `WANTED ${WANT}`}; gas in ${times.join(', ')} ms; three arms: ${three} (${o.arms[three]}); greatest births: ${most[0]} (${most[1]})`); got[label] = o;
    } catch (e) { console.log(`THREE ${label} FAILED: ${String(e.message).split('\n')[0].slice(0, 300)}`); got[label] = null; }
    await browser.close();
  }
  const names = Object.keys(got).filter((n) => got[n]), keys = Object.keys(got[names[0]] ?? {}).filter((k) => typeof got[names[0]][k] === 'string'); let bad = names.length < Object.keys(got).length || names.length === 0 ? 1 : 0;
  for (const k of keys) { const v = names.map((n) => got[n][k]), one = new Set(v).size === 1; if (k.startsWith('~~')) continue; if (!one && !k.startsWith('~')) bad += 1; if (!one || !/ (old|while|young|births|gas)$/.test(k)) console.log(`THREE ${one ? 'one mark ' : k.startsWith('~') ? 'raw differs' : 'DIFFERS  '} ${k.replace(/^~/, '')}: ${one ? v[0] : names.map((n, i) => `${n.split(' ')[0]} ${v[i]}`).join(' · ')}`); }
  const own = keys.filter((k) => k.startsWith('~~')); console.log(`THREE control, the browsers' own sums that differ here: ${own.filter((k) => new Set(names.map((n) => got[n][k])).size > 1).map((k) => k.slice(2)).join(', ') || 'none'}; that agree: ${own.filter((k) => new Set(names.map((n) => got[n][k])).size === 1).map((k) => k.slice(2)).join(', ') || 'none'}`);
  console.log(bad ? `THREE RED: ${bad}` : 'THREE PASS'); process.exit(bad ? 1 : 0);
})();
