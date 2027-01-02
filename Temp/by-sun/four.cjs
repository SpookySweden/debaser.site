// FOUR SUNS READ BACK in the real page (?bysun=1): a copy built by Temp/gas-way/built.cjs, and in it a world with leaves under a red, an orange, a yellow and a white sun of this very hour, each in a galaxy of its own, from orbit and from the ground.
//   node -r ./Temp/worlds-let-go/chrome.cjs Temp/by-sun/four.cjs <copy> <folder> [red,orange,yellow,white]
// A sun changes while one flies there (a yellow one was 151 times as wide and red two minutes on, its worlds with it): so each world's inks are held against what the engine itself says of that sun at the minute its picture was taken.
'use strict';
const fs = require('node:fs'), path = require('node:path'), K = require('../worlds-let-go/kit.cjs'), { open } = require('../gas-way/page-open.cjs'), [folder, to, names = 'red,orange,yellow,white'] = process.argv.slice(2), nap = (ms) => new Promise((r) => setTimeout(r, ms)), [WIDE, TALL] = [1280, 720];
fs.mkdirSync(to, { recursive: true });
const WANTED = [['red', 0, 0.09], ['orange', 0.17, 0.26], ['yellow', 0.3, 0.5], ['white', 0.72, 1.01]].filter(([n]) => names.split(',').includes(n)), hour = Math.floor(Date.now() / 3_600_000) * 3_600_000, at = (m) => hour + m * 60_000;
/** The heat a sun is seen by, and what has become of it. */
const seen = (s, k) => { const S = s.L('starfieldplus/sun-now.ts'), cool = 1 - S.AGE_COOL * (s.g.age ?? 0), sun = S.sunHere(s.g, k); return { heat: S.heatSeen(s.g, k, s.g.systems[k].heat) * cool, state: sun?.state ?? 'as made' }; };
/** For each of them a galaxy, a minute and a world. */
async function choose() {
  const found = {}, began = Date.now(); let hottest = 0;
  for (let n = 0; n < 240 && Object.keys(found).length < WANTED.length && Date.now() - began < 420_000; n += 1) {
    const minute = [10, 12, 14, 16, 18, 22][n % 6], from = (0.07 + n * 0.0211) % 0.95, s = await K.open({ at: at(minute), from }).catch(() => null); if (s === null) continue;
    const { worldBasics } = s.L('starfieldplus/terrain/planet.ts'), bodies = s.L('starfieldplus/layers.ts').bodiesOf(s.g.systems);
    // (The same galaxy two minutes on, asked only where there is a candidate: a sun that has swollen by then is none.)
    let later; const stays = async (k, [, lo, hi]) => { later ??= await K.open({ at: at(minute + 2), from }).catch(() => null); if (later === null || later.dot !== s.dot) return false; const on = seen(later, k); return on.state === 'shining' && on.heat >= lo && on.heat < hi; };
    for (const [k, p] of K.worldsOf(s, 400, true)) { const { heat } = seen(s, k); hottest = Math.max(hottest, heat); const want = WANTED.find(([name, lo, hi]) => heat >= lo && heat < hi && found[name] === undefined); if (want === undefined) continue; const sys = bodies[k], w = worldBasics(sys.bodies.find((b) => b.planet === p && b.moon === -1), sys.suns[0]); if (w.kind === 'temperate' && w.water > 0.05 && w.water < 0.8 && (await stays(k, want))) found[want[0]] = { name: want[0], minute, dot: s.dot, dots: s.state.cosmos.cycle.matter.n, world: [k, p], heat }; }
  }
  console.log(`the hottest shining sun met has a heat of ${hottest.toFixed(2)}`); return WANTED.map(([n]) => found[n] ?? { name: n, none: true });
}
(async () => {
  const picks = await choose(); let red = 0;
  for (const pick of picks) {
    if (pick.none) { console.log(`NONE ${pick.name}: no green world under such a shining sun in the galaxies asked`); continue; }
    const { name, world, minute } = pick, it = await open(folder, { wide: WIDE, tall: TALL, minute, address: '/forum?bysun=1' }), { page, sky } = it, shot = (what) => page.screenshot({ path: path.join(to, `${name}-${what}.png`) });
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await page.mouse.move(WIDE / 2, TALL * 0.42);
    for (let n = 0; n < 200; n += 1) { const rung = await sky(() => globalThis.__gas.state.rung); if (rung === 'galaxy') break; if (rung === 'cosmos' && n % 10 === 0) await sky((d) => globalThis.__gas.dive(d), pick.dot); await nap(500); }
    await nap(1500); await sky(([k, p]) => globalThis.__gas.go(k, p), world); for (let n = 0; n < 160 && !(await sky(() => (globalThis.__gas.state.galaxy.visit?.arrive ?? 0) >= 1)); n += 1) await nap(250);
    const now = () => sky(([k, p]) => { const g = globalThis.__gas.state.galaxy, w = g.terrain.worlds.get(`${k}:${p}:-1`), t = g.visit?.terrain, made = w === undefined || w === null ? undefined : g.terrain.seen.get(w.key)?.made, last = made === undefined ? '' : made.slice(made.lastIndexOf(':') + 1); return { inks: last === '' ? null : Number(last), near: !!t, lh: t?.c?.lh ?? null, when: Date.now() }; }, world);
    for (let n = 0; n < 60 && (await now()).inks === null; n += 1) await nap(500);
    await nap(4000); const first = await now(); await shot('orbit');
    for (let i = 0, was = null, still = 0; i < 90 && still < 4; i += 1) { await page.mouse.wheel(0, -100); await nap(140); const s = await now(); still = was !== null && s.near && Math.abs(s.lh - was) < 1e-3 ? still + 1 : 0; was = s.lh; }
    await nap(4000); const low = await now(); await shot('ground'); const errors = await it.end();
    // (The engine asked at that minute: the same galaxy, the same sun.)
    const then = await K.open({ at: first.when, from: (pick.dot + 0.5) / pick.dots }), sun = seen(then, world[0]), A = then.L('starfieldplus/terrain/by-sun.ts'), SW = then.L('starfieldplus/terrain/by-sun-switch.ts').BY_SUN; SW.on = true; const wants = A.heatBySun(A.heatShown(sun.heat)), right = then.dot === pick.dot && typeof wants === 'number' && first.inks !== null && Math.abs(first.inks - wants) < 0.035;
    if (!right || !low.near || errors.length > 0) red += 1;
    console.log(`${right && low.near ? 'ok  ' : 'RED '} ${name}: world ${world.join(':')}, minute ${((first.when - hour) / 60_000).toFixed(1)}; its sun ${sun.state}, heat ${sun.heat.toFixed(3)}, so its inks by ${wants?.toFixed?.(3)}; in the page by ${first.inks?.toFixed?.(3)}; ${low.near ? 'down to the ground' : 'never came down'}`); for (const e of errors) console.log(`RED ${e}`);
  }
  console.log(red === 0 ? 'EVERY SUN VISITED has its worlds in its own light, no error' : `${red} wrong`); process.exit(red === 0 ? 0 : 1);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
