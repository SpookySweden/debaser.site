/*
 * WHAT IS ROUND A GREAT HOLE BY ITS KERNEL IN REAL BROWSERS, from the BUILT site, on the page and in the sky's own threads: it must draw there, within the limits of check-omega-around of what the old way draws there; with WebAssembly
 * refused the old way draws. How many pictures are not Node's is told.   node three.cjs [--in chromium,firefox,webkit]   PLANT=1: a square of each tenth picture spoilt, which must be RED
 */
'use strict';
const PLAY = require(require.resolve('playwright-core', { paths: [process.cwd()] })), fs = require('node:fs'), path = require('node:path'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, ROOT = process.cwd(), { loader } = require(path.join(ROOT, 'Temp/no-hitch/kit.cjs'));
let bad = 0; const say = (good, text) => { if (!good) bad += 1; console.log(`THREE ${good ? 'ok ' : 'RED'} ${text}`); };
let seed = 90125; const luck = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296, between = (a, b) => a + luck() * (b - a);
const camera = (yaw, pitch, focal) => { const [s, c, S, C] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]; return { x: 0, y: 0, z: 0, yaw, pitch, focal, fx: s * C, fy: S, fz: c * C, rx: c, ry: 0, rz: -s, ux: -s * S, uy: C, uz: -c * S }; };
(async () => {
  const L = loader(ROOT), E = L('engine.ts'); L('starfieldplus/around.ts'); const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(new RegExp(`--dye-${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1])]));
  const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], holes = []; for (const [w, h] of [[384, 216], [600, 323]]) for (const far of [2.6, 4.9, 8.4, 14, 30]) for (const share of [1, 0.3]) for (let n = 0; n < 2; n += 1) { const a = between(0, 6.28), up = between(-0.8, 0.8), from = [Math.cos(a) * far, up * far, Math.sin(a) * far], f = norm([-from[0] + 0.1 * far, -from[1], -from[2] + 0.05 * far]), r = norm(cross([0, 1, 0], f)), u = cross(f, r); holes.push({ w, h, share, clock: between(20, 4000), camera: { x: from[0], y: from[1], z: from[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal: w * 0.55 }, suns: Array.from({ length: 60 }, () => ({ x: between(-60, 60), y: between(-20, 20), z: between(-60, 60) })) }); }
  const given = { holes }, node = globalThis.__round(given), all = holes.length, differ = (a, b) => a.filter((m, i) => m !== b[i]).length; given.plant = process.env.PLANT === '1'; const within = (o) => o.cells <= 0.4 && o.light <= 0.25 && o.square <= 9, tell = (o) => `at most ${o.cells.toFixed(2)} cells in 100, ${o.light.toFixed(2)} in 100 of the light, a square by ${o.square.toFixed(1)} of 255 from the old way`; say(within(node) && node.ways['asked: kernel'] === all, `Node ${process.version}: ${all} holes, ${JSON.stringify(node.ways)}, ${tell(node)}`);
  for (const name of opt('in', 'chromium,firefox,webkit').split(',')) for (const refused of [false, true]) {
    const browser = await PLAY[name].launch(), context = await browser.newContext(), page = await context.newPage(), who = `${name} ${browser.version()}${refused ? ', WebAssembly refused' : ''}`; page.setDefaultTimeout(240000); page.on('pageerror', (e) => console.log(`THREE ${who} page error: ${e.message.slice(0, 200)}`));
    try {
      if (refused) await context.route(/\.js(\?|$)/, async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: `try { self.WebAssembly = undefined; } catch {}\n${await got.text()}` }); });
      await page.goto('http://localhost:3477/around-proof', { waitUntil: 'load', timeout: 90000 }); await page.waitForFunction(() => window.sky !== undefined && window.__round !== undefined); const began = await page.evaluate((p) => window.sky(p), palette), threads = []; for (const q of page.workers()) if (await q.evaluate(() => typeof globalThis.__round === 'function').catch(() => false)) threads.push(q);
      say(began === 'drawn' && threads.length >= 1, `${who}: a real sky is drawn in its own thread (${began}), and the hole is in it (${threads.length} of ${page.workers().length} threads)`); const want = refused ? 'plain' : 'kernel';
      for (const [where, on] of [['the page', page], ...threads.map((q) => ["the sky's own thread", q])]) { const o = await on.evaluate((g) => globalThis.__round(g), given); say(o.ways[`asked: ${want}`] === all && within(o), `${who}, ${where}: ${JSON.stringify(o.ways)}; ${tell(o)}; of ${all} not Node's: ${differ(o.marks, node.marks)} by the kernel, ${differ(o.plain, node.plain)} the old way`); }
    } catch (e) { say(false, `${who}: ${String(e.message).split('\n')[0].slice(0, 260)}`); }
    await browser.close();
  }
  console.log(bad ? `THREE RED: ${bad}` : 'THREE PASS'); process.exit(bad ? 1 : 0);
})();
