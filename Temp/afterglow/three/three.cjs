/*
 * THE AFTERGLOW'S KERNEL IN REAL BROWSERS, from the BUILT site, on the page and in the sky's own thread, beside Node: from the same skies the same cells to the last one, and the same as the plain sums lay there; a sky that
 * keeps its own afterglow has it laid by the kernel; and with WebAssembly refused the plain sums do it, the same cells again.   node three.cjs [--in chromium,firefox,webkit]   PLANT=1: one cell of each tenth picture off by one, which must be RED
 */
'use strict';
const PLAY = require(require.resolve('playwright-core', { paths: [process.cwd()] })), fs = require('node:fs'), path = require('node:path'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, ROOT = process.cwd(), { loader } = require(path.join(ROOT, 'Temp/no-hitch/kit.cjs'));
let bad = 0; const say = (good, text) => { if (!good) bad += 1; console.log(`THREE ${good ? 'ok ' : 'RED'} ${text}`); };
(async () => {
  const L = loader(ROOT), E = L('engine.ts'); L('starfieldplus/draw-glow.ts'); const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(new RegExp(`--dye-${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1])]));
  const skies = []; for (const n of [4096, 4097, 4099, 5001, 20736, 193800]) for (const [fade, page] of [[0.7491535, 0], [0.9971, 0xff251520], [0.93303, 0xff050703], [0.999999, 0xffe8f0f4], [0.31, 0xff0a0506]]) skies.push({ n, fade, page });
  const given = { skies }, node = globalThis.__glow(given), differ = (a, b) => a.filter((m, i) => m !== b[i]).length, all = skies.length * 4; given.plant = process.env.PLANT === '1';
  say(node.apart === 0 && node.ways['asked: kernel'] === all, `Node ${process.version}: ${all} pictures, ${node.cells} cells, ${JSON.stringify(node.ways)}, ${node.apart} cells apart between the two ways`);
  for (const name of opt('in', 'chromium,firefox,webkit').split(',')) for (const refused of [false, true]) {
    const browser = await PLAY[name].launch(), context = await browser.newContext(), page = await context.newPage(), who = `${name} ${browser.version()}${refused ? ', WebAssembly refused' : ''}`; page.setDefaultTimeout(240000); page.on('pageerror', (e) => console.log(`THREE ${who} page error: ${e.message.slice(0, 200)}`));
    try {
      if (refused) await context.route(/\.js(\?|$)/, async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: `try { self.WebAssembly = undefined; } catch {}\n${await got.text()}` }); });
      await page.goto('http://localhost:3477/glow-proof', { waitUntil: 'load', timeout: 90000 }); await page.waitForFunction(() => window.sky !== undefined && window.__glow !== undefined); const began = await page.evaluate((p) => window.sky(p), palette), threads = []; for (const q of page.workers()) if (await q.evaluate(() => typeof globalThis.__glow === 'function').catch(() => false)) threads.push(q);
      say(began === 'drawn' && threads.length >= 1, `${who}: a real sky is drawn in its own thread (${began}), and the afterglow is in it (${threads.length} of ${page.workers().length} threads)`); const want = refused ? 'plain' : 'kernel', real = [];
      for (const [where, on] of [['the page', page], ...threads.map((q) => ["the sky's own thread", q])]) { const o = await on.evaluate((g) => globalThis.__glow(g), given), off = differ(o.marks, node.marks), plain = differ(o.plain, node.plain); real.push(o.real); say(o.ways[`asked: ${want}`] === all && off === 0 && plain === 0 && o.apart === 0, `${who}, ${where}: ${JSON.stringify(o.ways)}; ${off} of ${all} pictures are not Node's (the plain sums' own: ${plain}); ${o.apart} cells apart between the two ways`); }
      say(real.length > 0 && real.every((r) => r === `none ${want} ${want} ${want}`), `${who}: a sky that keeps its afterglow four pictures long, as inside a galaxy, has it laid by: ${real.join(', ')}`);
    } catch (e) { say(false, `${who}: ${String(e.message).split('\n')[0].slice(0, 260)}`); }
    await browser.close();
  }
  console.log(bad ? `THREE RED: ${bad}` : 'THREE PASS'); process.exit(bad ? 1 : 0);
})();
