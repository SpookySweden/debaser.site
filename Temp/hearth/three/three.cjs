/*
 * HEARTH's COMING DISC IN REAL BROWSERS, from the BUILT site, on the page and in the sky's own thread, beside Node: from the same numbers its kernel must draw the same cells everywhere; within 7 of 255 of the plain way by
 * squares of 12 (claim 8 of check-omega-hearth); and with WebAssembly refused the plain way draws.   node three.cjs [--in chromium,firefox,webkit]   PLANT=1: a square of each tenth picture spoilt, which must be RED
 */
'use strict';
const PLAY = require(require.resolve('playwright-core', { paths: [process.cwd()] })), fs = require('node:fs'), path = require('node:path'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, ROOT = process.cwd(), { loader } = require(path.join(ROOT, 'Temp/no-hitch/kit.cjs'));
let bad = 0; const say = (good, text) => { if (!good) bad += 1; console.log(`THREE ${good ? 'ok ' : 'RED'} ${text}`); };
(async () => {
  const L = loader(ROOT), H = L('starfieldplus/hearth.ts'), E = L('engine.ts'); L('starfieldplus/hearth-live.ts'); const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(new RegExp(`--dye-${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1])])), inks = H.inksAt((n) => palette[n] ?? 0xff70a0f0, 0.3), heart = (k) => { const { a, reach, flat } = H.heartTable(inks, k); return { a: Array.from(a), reach, flat }; };
  const cells = []; for (let y = 0; y < 256; y += 1) for (let x = 0; x < 256; x += 1) { const r = Math.hypot(x - 128, y - 128) / 92, m = r < 1 ? (1 - r) * (0.5 + 0.5 * Math.sin(x / 9 + y / 14)) : 0; cells.push(((200 << 24) | ((m * 210) << 16) | ((m * 120) << 8) | (m * 170)) >>> 0); }
  const views = []; for (const [w, h] of [[384, 216], [600, 323], [601, 97]]) for (const by of [0.12, 0.33, 0.49, 0.8, 0.97]) for (const what of ['disc', 'bare', 'glow']) for (const [down, far, turn] of [[0.2, 1.35, 0.4], [0.45, 2.2, 2.6], [0.17, 0.6, 1.1]]) views.push({ w, h, by, what, cam: { x: far * Math.cos(down) * Math.sin(turn), y: far * Math.sin(down), z: -far * Math.cos(down) * Math.cos(turn), yaw: 0, pitch: -down, focal: w * 0.62, fx: -Math.cos(down) * Math.sin(turn), fy: -Math.sin(down), fz: Math.cos(down) * Math.cos(turn), rx: Math.cos(turn), ry: 0, rz: Math.sin(turn), ux: -Math.sin(down) * Math.sin(turn), uy: Math.cos(down), uz: Math.sin(down) * Math.cos(turn) } });
  const given = { cells, views, hearts: { disc: heart('disc'), glow: heart('giant') } }, node = globalThis.__coming(given), differ = (a, b) => a.filter((m, i) => m !== b[i]).length; given.plant = process.env.PLANT === '1';
  console.log(`THREE Node ${process.version}: ${views.length} views, ${JSON.stringify(node.ways)}, ${node.worst.toFixed(1)} of 255 from the plain way`);
  for (const name of opt('in', 'chromium,firefox,webkit').split(',')) for (const refused of [false, true]) {
    const browser = await PLAY[name].launch(), context = await browser.newContext(), page = await context.newPage(), who = `${name} ${browser.version()}${refused ? ', WebAssembly refused' : ''}`; page.setDefaultTimeout(240000); page.on('pageerror', (e) => console.log(`THREE ${who} page error: ${e.message.slice(0, 200)}`));
    try {
      if (refused) await context.route(/\.js(\?|$)/, async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: `try { self.WebAssembly = undefined; } catch {}\n${await got.text()}` }); });
      await page.goto('http://localhost:3477/coming-proof', { waitUntil: 'load', timeout: 90000 }); await page.waitForFunction(() => window.sky !== undefined && window.__coming !== undefined); const began = await page.evaluate((p) => window.sky(p), palette), threads = []; for (const q of page.workers()) if (await q.evaluate(() => typeof globalThis.__coming === 'function').catch(() => false)) threads.push(q);
      say(began === 'drawn' && threads.length >= 1, `${who}: the sky's own thread draws (${began}), and HEARTH is in it (${threads.length} of ${page.workers().length} threads)`);
      for (const [where, on] of [['the page', page], ...threads.map((q) => ["the sky's own thread", q])]) { const o = await on.evaluate((g) => globalThis.__coming(g), given), want = refused ? 'plain' : 'kernel', off = differ(o.marks, refused ? node.plain : node.marks), plain = differ(o.plain, node.plain); say(o.ways[`asked: ${want}`] === views.length && o.worst <= 7 && (refused || off === 0), `${who}, ${where}: ${JSON.stringify(o.ways)}; ${off} of ${views.length} pictures are not Node's ${refused ? 'plain ones' : "kernel's"}; ${o.worst.toFixed(1)} of 255 at most from the plain way (whose own differ from Node's in ${plain})`); }
    } catch (e) { say(false, `${who}: ${String(e.message).split('\n')[0].slice(0, 260)}`); }
    await browser.close();
  }
  console.log(bad ? `THREE RED: ${bad}` : 'THREE PASS'); process.exit(bad ? 1 : 0);
})();
