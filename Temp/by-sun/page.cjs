// ?bysun=1 IN THE REAL PAGE: a copy built by Temp/gas-way/built.cjs, opened in Chromium twice at one minute of the sky, over one and the same green world whose sun is red by then: without the address, and with it. Its orbit, the wheel down to the ground and up again.
//   node -r ./Temp/worlds-let-go/chrome.cjs Temp/by-sun/page.cjs <copy> <folder>
// Asked of the sky's own thread: by the light of which heat that world's inks were made (the last word of what they were `made` of); and every error. Red: an error, a heat where none was asked for, none where one was.
'use strict';
const fs = require('node:fs'), path = require('node:path'), { open } = require('../gas-way/page-open.cjs');
const [folder, to] = process.argv.slice(2), nap = (ms) => new Promise((r) => setTimeout(r, ms)), [WIDE, TALL] = [1280, 720];
fs.mkdirSync(to, { recursive: true });
/** A minute of this hour, a galaxy, and the green world in it whose sun is the reddest as it is seen then. */
async function choose() {
  const K = require('../worlds-let-go/kit.cjs');
  for (const m of [24, 30, 18]) for (const from of [0.4, 0.5, 0.3]) {
    const s = await K.open({ at: Date.now() + (m - (Date.now() / 60_000) % 60) * 60_000, from }).catch(() => null); if (s === null) continue;
    const { worldBasics } = s.L('starfieldplus/terrain/planet.ts'), { heatSeen, AGE_COOL } = s.L('starfieldplus/sun-now.ts'), bodies = s.L('starfieldplus/layers.ts').bodiesOf(s.g.systems), cool = 1 - AGE_COOL * (s.g.age ?? 0);
    let best = null;
    for (const [k, p] of K.worldsOf(s, 400, true)) {
      const sys = bodies[k], body = sys.bodies.find((b) => b.planet === p && b.moon === -1), w = worldBasics(body, sys.suns[0]), heat = heatSeen(s.g, k, s.g.systems[k].heat) * cool;
      if (w.kind === 'temperate' && w.water < 0.7 && heat < (best?.heat ?? 0.12)) best = { heat, world: [k, p] };
    }
    if (best !== null) return { minute: m, dot: s.dot, ...best };
  }
  throw new Error('no green world under a red sun in the light');
}
async function visit(name, address, pick) {
  const it = await open(folder, { wide: WIDE, tall: TALL, minute: pick.minute, address }), { page, sky } = it, wrong = [], shot = (what) => page.screenshot({ path: path.join(to, `${name}-${what}.png`) });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await page.mouse.move(WIDE / 2, TALL * 0.42);
  for (let n = 0; n < 80; n += 1) { const rung = await sky(() => globalThis.__gas.state.rung); if (rung === 'galaxy') break; if (rung === 'cosmos' && n % 10 === 0) await sky((d) => globalThis.__gas.dive(d), pick.dot); await nap(500); }
  await nap(2000); await sky(([k, p]) => globalThis.__gas.go(k, p), pick.world);
  for (let n = 0; n < 120 && !(await sky(() => (globalThis.__gas.state.galaxy.visit?.arrive ?? 0) >= 1)); n += 1) await nap(250);
  const now = () => sky(([k, p]) => { const g = globalThis.__gas.state.galaxy, w = g.terrain.worlds.get(`${k}:${p}:-1`), t = g.visit?.terrain; return { made: !!w, kind: w?.kind ?? null, heat: (() => { const made = w === undefined || w === null ? undefined : g.terrain.seen.get(w.key)?.made, last = made === undefined ? '' : made.slice(made.lastIndexOf(':') + 1); return last === '' ? null : Number(last); })(), lh: t?.c?.lh ?? null, near: !!t }; }, pick.world);
  for (let n = 0; n < 60 && !(await now()).made; n += 1) await nap(500);
  for (let n = 0; n < 4; n += 1) { await nap(3500); await shot(`orbit-${n}`); }
  const first = await now(), corner = await page.evaluate(() => document.querySelector('[data-cyclical-readout]')?.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 300) ?? null);
  for (let i = 0, was = null, still = 0; i < 80 && still < 4; i += 1) { await page.mouse.wheel(0, -100); await nap(140); const s = await now(); still = was !== null && s.near && Math.abs(s.lh - was) < 1e-3 ? still + 1 : 0; was = s.lh; if (i % 12 === 11) await shot(`down-${Math.floor(i / 12)}`); }
  await nap(5000); await shot('ground'); const low = await now();
  for (let i = 0; i < 80 && (await now()).near; i += 1) { await page.mouse.wheel(0, 100); await nap(120); }
  await nap(2500); await shot('up'); const last = await now(), errors = await it.end();
  const wants = address.includes('bysun=1');
  if (!first.made) wrong.push('its world was never made'); if (first.kind !== 'temperate') wrong.push(`it is a ${first.kind} world there`);
  for (const [when, s] of [['in orbit', first], ['on the ground', low], ['up again', last]]) if (s.made && wants !== (s.heat !== null)) wrong.push(`${when}: inks made by ${s.heat === null ? 'no sun' : `a heat of ${s.heat}`}`);
  if (!low.near) wrong.push('never came down');
  console.log(`\n${name} (${address}): world ${pick.world.join(':')}, minute ${pick.minute} of the hour; its inks by a heat of ${first.heat ?? 'none'}; lowest ${low.lh === null ? '-' : Math.exp(low.lh).toExponential(1)} radii; ${corner}`);
  for (const e of [...errors, ...wrong]) console.log(`  RED ${e}`);
  return errors.length + wrong.length;
}
(async () => {
  const pick = await choose(); console.log(`going to ${JSON.stringify(pick)}`); let red = 0;
  for (const [name, address] of [['today', '/forum'], ['bysun', '/forum?bysun=1']]) red += await visit(name, address, pick);
  console.log(red === 0 ? 'no error on either page, its sun in the inks where it was asked for and nowhere else' : `RED ${red}`); process.exit(red === 0 ? 0 : 1);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
