// TWO REAL WINDOWS of one browser on one world: a hand in the first, seen in the second, where nobody has touched a key; the last stroke taken back, then all; poured again, the
// window closed, and the world come back to: the land is there. The browser's own store and channel, the site's own threads.
//   LOOK_BASE=http://localhost:4600 node Temp/hand/two-windows.cjs <out folder>      (a server that is up, of a copy with HAND.on true)
const fs = require('node:fs'), path = require('node:path');
const O = require('../look-at-it/omega.cjs'); const { arrive } = require('../look-at-it/film.cjs'); const { chromium } = require('playwright');
const out = path.resolve(process.argv[2] ?? 'Temp/hand/out'); fs.mkdirSync(out, { recursive: true });
let bad = 0; const is = (ok, words) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}`); if (!ok) bad += 1; };
/** Another page of the same browser: the harness's own `open`, handed the context that is there (its scripts and routes are on it already). */
async function another(sky, options) {
  const launch = chromium.launch; const { context } = sky;
  const same = new Proxy(context, { get: (c, k) => (k === 'addInitScript' || k === 'route' ? async () => {} : typeof c[k] === 'function' ? c[k].bind(c) : c[k]) });
  chromium.launch = async () => ({ newContext: async () => same, close: async () => {} });
  try { return await O.open(options); } finally { chromium.launch = launch; }
}
const OPTIONS = { at: 0.36, cell: 4, theme: '', minutes: 60 };
/** What of the world's ground is not as it was baked, as it is shown (the sea's floor reads nought): tiles, the highest thing on it (unit sheets), and how much there is (at the ninth level). */
const changed = (sky) => sky.ask(() => { let n = 0, high = 0, much = 0; const walk = (t) => { if (t.bare !== null) { let any = false; t.height.forEach((h, i) => { const d = Math.abs(Math.max(0, h) - Math.max(0, t.bare.height[i])); if (d > 1e-6) any = true; if (t.level === 9) much += d; high = Math.max(high, d); }); t.biome.forEach((b, i) => { if (b !== t.bare.biome[i]) any = true; }); if (any) n += 1; } for (const c of t.children) if (c !== null) walk(c); }; for (const s of globalThis.__look.state.galaxy.terrain.seen.values()) s.tiles.roots.forEach(walk); return { n, high: high * 10, much: much * 10 }; });
const till = async (ask, good, ms) => { const from = Date.now(); let v = await ask(); while (!good(v) && Date.now() - from < ms) { await O.sleep(250); v = await ask(); } return { v, ms: Date.now() - from }; };
async function down(sky, to) {
  await arrive(sky, 'galaxy'); for (let n = 0; n < 60 && to !== null && !(await sky.ask(([k, p]) => globalThis.__look.state.galaxy?.systems[k]?.planets[p] !== undefined, to)); n += 1) await O.sleep(500);
  const list = to !== null ? [{ k: to[0], ps: [to[1]] }] : (await sky.ask(() => { const g = globalThis.__look.state.galaxy; return g.systems.map((s, k) => ({ k, planets: s.planets.length, sun: globalThis.__lookSun?.(g, k) })).filter((s) => s.planets > 0 && s.sun !== null && (s.sun === undefined || (s.sun.size ?? 1) < 1.5)); })).map(({ k, planets }) => ({ k, ps: Array.from({ length: planets }, (_, p) => p) }));
  for (const { k, ps } of list) for (const p of ps) {
    if (to === null && (await sky.kind(k, p)) !== 'temperate') continue;
    await sky.fly(k, p, 1000); for (let n = 0; n < 30 && (await sky.see()).arrive < 1; n += 1) await O.sleep(500); await O.sleep(2000);
    if (!(await sky.ask(() => globalThis.__look.state.galaxy.terrain.seen.size > 0))) continue;
    if (to === null) for (let n = 0; n < 40 && ((await sky.day()) ?? 1) < 0.55; n += 1) await O.sleep(300);
    await sky.down(1.006); await O.sleep(1500);
    // (Every window over the same place as the first, whatever the sun does.)
    if (to?.[2]) { await sky.ask(([g, t]) => { const { c } = globalThis.__look.state.galaxy.visit.terrain; g.forEach((v, i) => { c.g[i] = c.gAim[i] = v; }); t.forEach((v, i) => { c.t[i] = c.tAim[i] = v; }); }, to.slice(2)); await O.sleep(2500); }
    return [k, p, ...(await sky.ask(() => { const { c } = globalThis.__look.state.galaxy.visit.terrain; return [[...c.g], [...c.t]]; }))];
  }
  throw new Error('no green world with a living sun');
}
(async () => {
  const one = await O.open(OPTIONS); let two = null;
  try {
    const to = await down(one, null);
    // (Land in the middle of the view, not sea: else on along the way he looks.)
    for (let n = 0; n < 24; n += 1) {
      const dry = await one.ask(() => { const g = globalThis.__look.state.galaxy; const { c } = g.visit.terrain; const p = c.g.map((v, i) => v + c.t[i] * 0.006), l = Math.hypot(...p), F = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]]; const a = p.map((v) => Math.abs(v)), ax = a.indexOf(Math.max(...a)), f = ax * 2 + (p[ax] < 0 ? 1 : 0), w = F[f], u = (p[0] * w[3] + p[1] * w[4] + p[2] * w[5]) / a[ax], v = (p[0] * w[6] + p[1] * w[7] + p[2] * w[8]) / a[ax]; void l; let t = [...g.terrain.seen.values()][0].tiles.roots[f]; for (;;) { const h = t.side / 2, q = t.children[(u >= t.a0 + h ? 1 : 0) + (v >= t.b0 + h ? 2 : 0)]; if (q === null || q.asked) break; t = q; } return t.level > 5 && t.height.every((h) => h > 0.02) && t.biome.every((b) => b > 3); });
      if (dry) break;
      await one.ask(() => { const { c } = globalThis.__look.state.galaxy.visit.terrain; const g = [...c.g], t = [...c.t], [x, y] = [Math.cos(0.12), Math.sin(0.12)]; g.forEach((v, i) => { c.g[i] = c.gAim[i] = v * x + t[i] * y; c.t[i] = c.tAim[i] = t[i] * x - v * y; }); }); await O.sleep(2500);
    }
    const at = await one.ask(() => { const { c } = globalThis.__look.state.galaxy.visit.terrain; return [[...c.g], [...c.t]]; }); to[2] = at[0]; to[3] = at[1];
    two = await another(one, OPTIONS); await down(two, to); await one.page.bringToFront();
    const worlds = await Promise.all([one, two].map((s) => s.ask(() => [...globalThis.__look.state.galaxy.terrain.seen.keys()].join()))); is(worlds[0] === worlds[1] && (await changed(two)).n === 0, `both windows are over the same world (${worlds.join(' and ')}), and nothing is changed on it`);
    const { page } = one; await page.locator('[data-hand]').click(); await O.sleep(1500); await page.keyboard.press('3');
    const pour = async (x, y, ms) => { await page.mouse.move(x, y); await page.mouse.down(); await O.sleep(ms); await page.mouse.up(); };
    await pour(1000, 700, 2500);
    const came = await till(() => changed(two), (v) => v.n > 0, 15000); is(came.v.n > 0, `his rock stands in the other window ${came.ms} ms after he let go: ${came.v.n} of its tiles, ${came.v.high.toFixed(1)} sheets high; no key was touched there`);
    await O.sleep(2500); const first = await changed(one); await pour(700, 760, 2500); await O.sleep(4000); const full = await changed(one); await page.screenshot({ path: path.join(out, 'one.png') });
    const mine = await page.locator('[data-hand-back="last"]').isEnabled(); await page.locator('[data-hand-back="last"]').click();
    const fewer = await till(() => changed(one), (v) => Math.abs(v.much - first.much) < full.much * 0.1, 60000); is(mine && full.much > first.much * 1.3 && Math.abs(fewer.v.much - first.much) < full.much * 0.1, `the last taken back: ${first.much.toFixed(0)} sheets of land stood there after his first stroke, ${full.much.toFixed(0)} after the second, and ${fewer.v.much.toFixed(0)} again ${(fewer.ms / 1000).toFixed(1)} s after the key`);
    await page.locator('[data-hand-back="all"]').click();
    const none = await till(async () => [await changed(one), await changed(two)], ([a, b]) => a.high < 0.1 && b.high < 0.1, 60000); is(none.v.every((v) => v.high < 0.1), `all taken back: ${none.v.map((v) => `${v.n} tiles, ${v.high.toFixed(2)} sheets`).join(' and ')} are left in the two windows after ${(none.ms / 1000).toFixed(1)} s`);
    await page.mouse.move(1000, 700); await pour(1000, 700, 4500); await O.sleep(1200); const well = Number(await page.locator('[data-hand-well]').getAttribute('data-hand-well')); is(well > 0.9 && well < 1, `the well shows what is left (${well})`); await O.sleep(13000); const left = await changed(one);
    await one.page.close(); await two.page.close();
    const again = await another(one, OPTIONS); two = again; await down(again, to); const back = await till(() => changed(again), (v) => v.n > 0 && v.high > left.high * 0.8, 20000);
    is(back.v.n > 0 && Math.abs(back.v.high - left.high) < 0.3, `both windows closed, and come back to: ${back.v.high.toFixed(2)} sheets of rock stand there (${left.high.toFixed(2)} when he left), ${back.ms} ms after he is down`); await again.page.screenshot({ path: path.join(out, 'again.png') });
    is(one.errors.length === 0 && again.errors.length === 0, `no error (${[...one.errors, ...again.errors].join('; ').slice(0, 300)})`);
  } catch (e) { is(false, e.stack); }
  await one.browser.close(); process.exit(bad ? 1 : 0);
})();
