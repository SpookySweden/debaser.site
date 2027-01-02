// ?weather=1 IN THE REAL PAGE: a copy built by Temp/gas-way/built.cjs, opened in Chromium twice at one minute of the sky over one and the same mild world with a sea: without the address and with it. Its orbit, the wheel down to the ground, up again; pictures of each.
//   node -r ./Temp/worlds-let-go/chrome.cjs Temp/climate-first/page.cjs <copy> <folder>
// Asked of the sky's own thread: by which law that world's cloud lies, and whether its weather has come; and every error. Red: an error, the new law where it was not asked for, the old one where it was, no weather.
'use strict';
const fs = require('node:fs'), path = require('node:path'), { open } = require('../gas-way/page-open.cjs');
const [folder, to] = process.argv.slice(2), nap = (ms) => new Promise((r) => setTimeout(r, ms)), [WIDE, TALL] = [1280, 720];
fs.mkdirSync(to, { recursive: true });
/** A minute of this hour, a galaxy, and a mild world in it, half sea. */
async function choose() {
  const K = require('../worlds-let-go/kit.cjs');
  for (const m of [24, 30, 18]) for (const from of [0.4, 0.5, 0.3]) {
    const s = await K.open({ at: Date.now() + (m - (Date.now() / 60_000) % 60) * 60_000, from }).catch(() => null); if (s === null) continue;
    const P = s.L('starfieldplus/terrain/planet.ts'), T = s.L('starfieldplus/terrain/kept.ts'), bodies = s.L('starfieldplus/layers.ts').bodiesOf(s.g.systems); s.L('starfieldplus/terrain/biome.ts');
    for (const [k, p] of K.worldsOf(s, 400, true)) {
      const sys = bodies[k], body = sys.bodies.find((b) => b.planet === p && b.moon === -1), facts = P.worldBasics(body, sys.suns[0]);
      if (facts.kind !== 'temperate' || body.locked === true || !(facts.thick > 0.3)) continue;
      const w = P.makeWorld(body, sys.suns[0]); if (T.isKept(w.key) || !w.hasSea) continue; let sea = 0; const pts = P.fibonacci(200); for (let n = 0; n < 200; n += 1) if (P.sample(w, pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2], 0.05, false) < 0) sea += 1;
      if (sea > 70 && sea < 160) return { minute: m, dot: s.dot, world: [k, p], sea: sea / 200 };
    }
  }
  throw new Error('no mild world with a sea in the light');
}
async function visit(name, address, pick) {
  const it = await open(folder, { wide: WIDE, tall: TALL, minute: pick.minute, address }), { page, sky } = it, wrong = [], shot = (what) => page.screenshot({ path: path.join(to, `${name}-${what}.png`) });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await page.mouse.move(WIDE / 2, TALL * 0.42);
  for (let n = 0; n < 80; n += 1) { const rung = await sky(() => globalThis.__gas.state.rung); if (rung === 'galaxy') break; if (rung === 'cosmos' && n % 10 === 0) await sky((d) => globalThis.__gas.dive(d), pick.dot); await nap(500); }
  await nap(2000); await sky(([k, p]) => globalThis.__gas.go(k, p), pick.world);
  for (let n = 0; n < 120 && !(await sky(() => (globalThis.__gas.state.galaxy.visit?.arrive ?? 0) >= 1)); n += 1) await nap(250);
  const now = () => sky(([k, p]) => { const g = globalThis.__gas.state.galaxy, key = `${k}:${p}:-1`, w = g.terrain.worlds.get(key), s = w === undefined ? undefined : g.terrain.seen.get(w.key), t = g.visit?.terrain; return { made: w !== undefined, map: s === undefined ? null : s.detail[s.detail.length - 1], weather: g.weather.grids.has(k * 16 + p), lh: t?.c?.lh ?? null, near: !!t }; }, pick.world);
  for (let n = 0; n < 80; n += 1) { const s = await now(); if (s.made && s.map !== null && s.weather) break; await nap(500); }
  for (let n = 0; n < 3; n += 1) { await nap(3500); await shot(`orbit-${n}`); }
  const first = await now();
  for (let i = 0, was = null, still = 0; i < 80 && still < 4; i += 1) { await page.mouse.wheel(0, -100); await nap(140); const s = await now(); still = was !== null && s.near && Math.abs(s.lh - was) < 1e-3 ? still + 1 : 0; was = s.lh; }
  await nap(4000); await shot('ground'); const low = await now();
  for (let i = 0; i < 80 && (await now()).near; i += 1) { await page.mouse.wheel(0, 100); await nap(120); }
  await nap(2500); await shot('up'); const errors = await it.end(), wants = address.includes('weather=1');
  if (!first.made) wrong.push('its world was never made'); if (!first.weather) wrong.push('its weather never came'); if (!low.near) wrong.push('never came down');
  if (first.map !== null && (first.map !== 0) !== wants) wrong.push(`its cloud lies by the ${first.map !== 0 ? 'new' : 'old'} law`); if (first.map === null) wrong.push("its clouds' map was never made");
  console.log(`\n${name} (${address}): world ${pick.world.join(':')}, minute ${pick.minute} of the hour, ${Math.round(pick.sea * 100)} in 100 sea; the law in its clouds' map ${first.map}; weather ${first.weather}; lowest ${low.lh === null ? '-' : Math.exp(low.lh).toExponential(1)} radii`);
  for (const e of [...errors, ...wrong]) console.log(`  RED ${e}`);
  return errors.length + wrong.length;
}
(async () => {
  const pick = await choose(); console.log(`going to ${JSON.stringify(pick)}`); let red = 0;
  for (const [name, address] of [['today', '/forum'], ['weather', '/forum?weather=1'], ['all-three', '/forum?weather=1&seas=1&gas=1']]) red += await visit(name, address, pick);
  console.log(red === 0 ? 'no error on any page, the new weather where it was asked for and nowhere else' : `RED ${red}`); process.exit(red === 0 ? 0 : 1);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
