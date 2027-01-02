// ?seas=1 IN THE REAL PAGE: a copy built by Temp/gas-way/built.cjs, opened in Chromium three times at one minute of the sky, over one and the same sand world with fallen seas: without the address, with ?seas=1, with ?seas=1&land=1. Its orbit, the wheel down to the ground and up again.
//   node -r ./Temp/worlds-let-go/chrome.cjs Temp/seas-that-shrink/page.cjs <copy> <folder>
// Asked of the sky's own thread: whether that world was made with its seas fallen; and every error. Red: an error, seas where none were asked for, none where they were.
'use strict';
const fs = require('node:fs'), path = require('node:path'), { open } = require('../gas-way/page-open.cjs');
const [folder, to] = process.argv.slice(2), nap = (ms) => new Promise((r) => setTimeout(r, ms)), [WIDE, TALL] = [1280, 720];
fs.mkdirSync(to, { recursive: true });
/** A minute of this hour, a galaxy, and the sand world in it whose seas have lost the most. */
async function choose() {
  const K = require('../worlds-let-go/kit.cjs');
  for (const m of [24, 30, 18]) for (const from of [0.4, 0.5, 0.3]) {
    const s = await K.open({ at: Date.now() + (m - (Date.now() / 60_000) % 60) * 60_000, from }).catch(() => null); if (s === null) continue;
    const SEAS = s.L('starfieldplus/terrain/grown/seas.ts'), P = s.L('starfieldplus/terrain/planet.ts'), bodies = s.L('starfieldplus/layers.ts').bodiesOf(s.g.systems); s.L('starfieldplus/terrain/biome.ts');
    s.L('starfieldplus/terrain/grown/seas-switch.ts').GROWN.seas = true;
    let best = null, seen = 0;
    for (const [k, p] of K.worldsOf(s, 400, true)) {
      const sys = bodies[k], body = sys.bodies.find((b) => b.planet === p && b.moon === -1); if (seen >= 6 || P.worldBasics(body, sys.suns[0]).kind !== 'desert') continue;
      seen += 1; const w = P.makeWorld(body, sys.suns[0]), e = w.seas?.each ?? [], { IS, EACH } = SEAS; let gone = 0; for (let n = 0; n < e.length; n += EACH) if (e[n + IS.FELL] > 0) gone += e[n + IS.AREA] - e[n + IS.LEFT];
      if (gone > (best?.gone ?? 0.3)) best = { gone, world: [k, p] };
    }
    if (best !== null) return { minute: m, dot: s.dot, ...best };
  }
  throw new Error('no sand world with fallen seas in the light');
}
async function visit(name, address, pick) {
  const it = await open(folder, { wide: WIDE, tall: TALL, minute: pick.minute, address }), { page, sky } = it, wrong = [], shot = (what) => page.screenshot({ path: path.join(to, `${name}-${what}.png`) });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await page.mouse.move(WIDE / 2, TALL * 0.42);
  for (let n = 0; n < 80; n += 1) { const rung = await sky(() => globalThis.__gas.state.rung); if (rung === 'galaxy') break; if (rung === 'cosmos' && n % 10 === 0) await sky((d) => globalThis.__gas.dive(d), pick.dot); await nap(500); }
  await nap(2000); await sky(([k, p]) => globalThis.__gas.go(k, p), pick.world);
  for (let n = 0; n < 120 && !(await sky(() => (globalThis.__gas.state.galaxy.visit?.arrive ?? 0) >= 1)); n += 1) await nap(250);
  const now = () => sky(([k, p]) => { const g = globalThis.__gas.state.galaxy, w = g.terrain.worlds.get(`${k}:${p}:-1`), t = g.visit?.terrain; return { made: !!w, kind: w?.kind ?? null, seas: w?.seas === undefined ? null : w.seas.each.length / 10, lh: t?.c?.lh ?? null, near: !!t }; }, pick.world);
  for (let n = 0; n < 60 && !(await now()).made; n += 1) await nap(500);
  for (let n = 0; n < 4; n += 1) { await nap(3500); await shot(`orbit-${n}`); }
  const first = await now(), corner = await page.evaluate(() => document.querySelector('[data-cyclical-readout]')?.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 300) ?? null);
  for (let i = 0, was = null, still = 0; i < 80 && still < 4; i += 1) { await page.mouse.wheel(0, -100); await nap(140); const s = await now(); still = was !== null && s.near && Math.abs(s.lh - was) < 1e-3 ? still + 1 : 0; was = s.lh; if (i % 12 === 11) await shot(`down-${Math.floor(i / 12)}`); }
  await nap(5000); await shot('ground'); const low = await now();
  for (let i = 0; i < 80 && (await now()).near; i += 1) { await page.mouse.wheel(0, 100); await nap(120); }
  await nap(2500); await shot('up'); const last = await now(), errors = await it.end();
  const wants = address.includes('seas=1');
  if (!first.made) wrong.push('its world was never made'); if (first.kind !== 'desert') wrong.push(`it is a ${first.kind} world there`);
  for (const [when, s] of [['in orbit', first], ['on the ground', low], ['up again', last]]) if (s.made && wants !== (s.seas !== null)) wrong.push(`${when}: seas ${s.seas === null ? 'not fallen' : 'fallen'}`);
  if (!low.near) wrong.push('never came down');
  console.log(`\n${name} (${address}): world ${pick.world.join(':')}, minute ${pick.minute} of the hour; seas in its book ${first.seas ?? 'none'}; lowest ${low.lh === null ? '-' : Math.exp(low.lh).toExponential(1)} radii; ${corner}`);
  for (const e of [...errors, ...wrong]) console.log(`  RED ${e}`);
  return errors.length + wrong.length;
}
(async () => {
  const pick = await choose(); console.log(`going to ${JSON.stringify(pick)}`); let red = 0;
  for (const [name, address] of [['today', '/forum'], ['seas', '/forum?seas=1'], ['seas-land', '/forum?seas=1&land=1']]) red += await visit(name, address, pick);
  console.log(red === 0 ? 'no error on any page, seas where they were asked for and nowhere else' : `RED ${red}`); process.exit(red === 0 ? 0 : 1);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
