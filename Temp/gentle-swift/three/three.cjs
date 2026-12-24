/*
 * THE WEB'S SLIDE IN REAL BROWSERS: the BUILT site, a throwaway page in it, opened in Playwright's Chromium, Firefox and WebKit; beside Node.
 *   1 the kernel runs in the sky's own thread    2 made-up sets: every browser's cells are Node's, with the kernel and one by one    3 the whole map: in each browser the same cells with and without; and whether they are Node's
 *   4 WebAssembly taken away from the page and its threads: the plain sums, the same cells       node three.cjs --port 3477 [--in chromium,firefox,webkit]
 */
'use strict';
const PLAY = require(require.resolve('playwright-core', { paths: [process.cwd()] })), fs = require('node:fs'), path = require('node:path'), { createHash } = require('node:crypto'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const ROOT = process.cwd(), { loader } = require(path.join(ROOT, 'Temp/no-hitch/kit.cjs')), css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), MANY = 280, core = new Function(`${fs.readFileSync(path.join(__dirname, 'core.txt'), 'utf8')}; return core;`)(), mark = async (b) => createHash('sha1').update(b).digest('hex').slice(0, 16);
let bad = 0; const say = (good, text) => { if (!good) bad += 1; console.log(`THREE ${good ? 'ok ' : 'RED'} ${text}`); }, same = (a, b) => a.filter((m, i) => m !== b[i]).length;
(async () => {
  const L = loader(ROOT), E = L('engine.ts'), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(new RegExp(`--dye-${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1])]));
  const M = Object.fromEntries(Object.entries({ slide: 'cyclical/slide.ts', sim: 'cyclical/sim.ts', survey: 'cyclical/survey.ts', cycle: 'cyclical/cycle.ts', def: 'cyclical/def.ts', knobs: 'knobs.ts', cosmology: 'cyclical/cosmology.ts', grand: 'starfieldplus/grand.ts', aim: 'cyclical/aim-path.ts' }).map(([k, f]) => [k, L(f)]));
  const node = { made: await core(M, {}, mark).made(true), map: await core(M, palette, mark).map(true, MANY) }; console.log(`THREE Node ${process.version}: made ${node.made.mark} (${node.made.drawn} specks, ${node.made.last}); the map drawn ${JSON.stringify(node.map.ways)}, ${node.map.lit} cells lit`);
  for (const name of opt('in', 'chromium,firefox,webkit').split(',')) for (const refused of [false, true]) {
    const browser = await PLAY[name].launch(), context = await browser.newContext(), page = await context.newPage(), who = `${name} ${browser.version()} on ${process.platform}${refused ? ', WebAssembly refused' : ''}`; page.setDefaultTimeout(240000); page.on('pageerror', (e) => console.log(`THREE ${who} page error: ${e.message.slice(0, 200)}`));
    try {
      if (refused) await context.route(/\.js(\?|$)/, async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: `try { self.WebAssembly = undefined; } catch {}\n${await got.text()}` }); });
      await page.goto(`http://localhost:${opt('port', '3477')}/slide-proof`, { waitUntil: 'load', timeout: 90000 }); await page.waitForFunction(() => window.slideProof !== undefined); const ask = (k, ...a) => page.evaluate(([k, a]) => window.slideProof[k](...a), [k, a]), want = refused ? 'plain' : 'kernel';
      const by = await ask('made', null, true), one = await ask('made', null, false); say(by.last === want && by.mark === node.made.mark && one.mark === node.made.mark, `${who}: made-up sets drawn by the ${by.last}, ${by.mark}; one by one ${one.mark}; Node ${node.made.mark}`);
      // (Once for nothing: what a page fetches for itself later on is there then. And each way twice: how far a run is from itself here.)
      await ask('map', palette, true, 60); await page.waitForTimeout(4000); const m = await ask('map', palette, true, MANY), p = await ask('map', palette, false, MANY), m2 = await ask('map', palette, true, MANY), p2 = await ask('map', palette, false, MANY), own = Math.max(same(m.marks, m2.marks), same(p.marks, p2.marks)); say((m.ways[want] ?? 0) > MANY / 2 && same(m.marks, p.marks) === 0, `${who}: the whole map drawn ${JSON.stringify(m.ways)}, one by one ${JSON.stringify(p.ways)}: ${same(m.marks, p.marks)} of ${MANY} pictures differ (the same way twice: ${own}), the last in ${same(m.last, p.last)} cells`); console.log(`THREE     ${who}: against Node ${same(m.marks, node.map.marks)} of ${MANY} pictures differ, the last in ${same(m.last, node.map.last)} of ${node.map.last.length} cells`);
      const t = await ask('thread', palette, 700), slid = await Promise.all(page.workers().map((q) => q.evaluate(() => globalThis.__slid ?? null).catch((e) => `can't ask: ${e.message.slice(0, 60)}`))); say(t.started && t.failed === null && slid.includes(want), `${who}: the sky's own thread drew ${t.drawn} pictures at ${(t.f * 60).toFixed(0)}:00 of the hour (${t.failed ?? 'no fault'}); its slide by: ${JSON.stringify(slid)}`);
    } catch (e) { say(false, `${who}: ${String(e.message).split('\n')[0].slice(0, 260)}`); }
    await browser.close();
  }
  console.log(bad ? `THREE RED: ${bad}` : 'THREE PASS'); process.exit(bad ? 1 : 0);
})();
