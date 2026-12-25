/*
 * THE KERNEL OF A GREAT HOLE'S DISC IN REAL BROWSERS, from the BUILT site, on the page and in the sky's own threads: in each the kernel must draw what the old way draws THERE, to the last cell; with WebAssembly refused the old
 * way draws. (The lines of sight are laid with the browser's own sines either way: how many pictures are not Node's is only told.)   node three.cjs [--in chromium,firefox,webkit]   PLANT=1: one cell of each tenth picture off, which must be RED
 */
'use strict';
const PLAY = require(require.resolve('playwright-core', { paths: [process.cwd()] })), fs = require('node:fs'), path = require('node:path'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, ROOT = process.cwd(), { loader } = require(path.join(ROOT, 'Temp/no-hitch/kit.cjs'));
let bad = 0; const say = (good, text) => { if (!good) bad += 1; console.log(`THREE ${good ? 'ok ' : 'RED'} ${text}`); };
let seed = 90125; const luck = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296, between = (a, b) => a + luck() * (b - a);
const camera = (yaw, pitch, focal) => { const [s, c, S, C] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]; return { x: 0, y: 0, z: 0, yaw, pitch, focal, fx: s * C, fy: S, fz: c * C, rx: c, ry: 0, rz: -s, ux: -s * S, uy: C, uz: -c * S }; };
(async () => {
  const L = loader(ROOT), E = L('engine.ts'); L('starfieldplus/grand.ts'); const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(new RegExp(`--dye-${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1])]));
  const looks = []; for (const [w, h] of [[384, 216], [600, 323], [217, 101]]) for (const far of [1.6, 2.8, 4.9, 8.4, 14, 30, 70]) for (const share of [1, 0.7, 0.3]) for (const page of [0xff251520, null]) { const [a, b] = [between(-3.1, 3.1), between(-1.2, 1.2)]; looks.push({ w, h, cam: camera(a + between(-0.3, 0.3), b + between(-0.2, 0.2), w * between(0.5, 0.9)), at: [far * Math.sin(a) * Math.cos(b), far * Math.sin(b), far * Math.cos(a) * Math.cos(b)], arms: [between(0, 6.28), between(0, 6.28)], look: { clock: between(0, 900), colour: 0xff30a0f0, white: 0xffffffff, black: 0xff000000, light: luck(), part: 1, share, page } }); }
  const given = { looks }, node = globalThis.__disc(given), all = looks.length, differ = (a, b) => a.filter((m, i) => m !== b[i]).length; given.plant = process.env.PLANT === '1'; say(node.apart === 0 && node.ways['asked: kernel'] === all, `Node ${process.version}: ${all} looks, ${node.lit} cells of disc, ${JSON.stringify(node.ways)}, ${node.apart} cells apart between the two ways`);
  for (const name of opt('in', 'chromium,firefox,webkit').split(',')) for (const refused of [false, true]) {
    const browser = await PLAY[name].launch(), context = await browser.newContext(), page = await context.newPage(), who = `${name} ${browser.version()}${refused ? ', WebAssembly refused' : ''}`; page.setDefaultTimeout(240000); page.on('pageerror', (e) => console.log(`THREE ${who} page error: ${e.message.slice(0, 200)}`));
    try {
      if (refused) await context.route(/\.js(\?|$)/, async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: `try { self.WebAssembly = undefined; } catch {}\n${await got.text()}` }); });
      await page.goto('http://localhost:3477/disc-proof', { waitUntil: 'load', timeout: 90000 }); await page.waitForFunction(() => window.sky !== undefined && window.__disc !== undefined); const began = await page.evaluate((p) => window.sky(p), palette), threads = []; for (const q of page.workers()) if (await q.evaluate(() => typeof globalThis.__disc === 'function').catch(() => false)) threads.push(q);
      say(began === 'drawn' && threads.length >= 1, `${who}: a real sky is drawn in its own thread (${began}), and the hole is in it (${threads.length} of ${page.workers().length} threads)`); const want = refused ? 'plain' : 'kernel';
      for (const [where, on] of [['the page', page], ...threads.map((q) => ["the sky's own thread", q])]) { const o = await on.evaluate((g) => globalThis.__disc(g), given); say(o.ways[`asked: ${want}`] === all && o.apart === 0, `${who}, ${where}: ${JSON.stringify(o.ways)}; ${o.spoilt} of ${all} looks apart between the two ways (${o.apart} cells); not Node's: ${differ(o.marks, node.marks)} by the kernel, ${differ(o.plain, node.plain)} the old way`); }
    } catch (e) { say(false, `${who}: ${String(e.message).split('\n')[0].slice(0, 260)}`); }
    await browser.close();
  }
  console.log(bad ? `THREE RED: ${bad}` : 'THREE PASS'); process.exit(bad ? 1 : 0);
})();
