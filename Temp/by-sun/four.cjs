// FOUR SUNS READ BACK in the real page (?bysun=1): a copy built by Temp/gas-way/built.cjs, and in it one world with leaves under a red, an orange, a yellow and a blue-white sun of this very hour, from orbit and from the ground.
//   node -r ./Temp/worlds-let-go/chrome.cjs Temp/by-sun/four.cjs <copy> <folder>
// Told of each: by the light of which heat its inks were made, and what the list of worlds calls its sun. Red: an error, a world whose inks go by another heat than its sun's.
'use strict';
const fs = require('node:fs'), path = require('node:path'), { open } = require('../gas-way/page-open.cjs'), [folder, to] = process.argv.slice(2), nap = (ms) => new Promise((r) => setTimeout(r, ms)), [WIDE, TALL] = [1280, 720];
fs.mkdirSync(to, { recursive: true });
const WANTED = [['red', 0, 0.09], ['orange', 0.17, 0.24], ['yellow', 0.34, 0.47], ['white', 0.72, 1.01]];
/** One galaxy of this hour that has them all, as they are seen then; or the one with most of them. */
async function choose() {
  const K = require('../worlds-let-go/kit.cjs'); let best = null;
  for (let n = 0; n < 60 && (best === null || best.found.length < WANTED.length); n += 1) {
    const minute = [12, 16, 20][n % 3], from = (0.1 + n * 0.0211) % 0.95, at = (m) => Date.now() + (m - (Date.now() / 60_000) % 60) * 60_000, s = await K.open({ at: at(minute), from }).catch(() => null); if (s === null) continue;
    const { worldBasics } = s.L('starfieldplus/terrain/planet.ts'), { heatSeen, AGE_COOL } = s.L('starfieldplus/sun-now.ts'), bodies = s.L('starfieldplus/layers.ts').bodiesOf(s.g.systems), cool = 1 - AGE_COOL * (s.g.age ?? 0), all = [];
    for (const [k, p] of K.worldsOf(s, 400, true)) { const sys = bodies[k], body = sys.bodies.find((b) => b.planet === p && b.moon === -1), w = worldBasics(body, sys.suns[0]); if (w.kind === 'temperate' && w.water > 0.15 && w.water < 0.7) all.push({ world: [k, p], heat: heatSeen(s.g, k, s.g.systems[k].heat) * cool }); }
    // (Only suns that are the same five minutes on, 8 thousand million years: a yellow one may have swollen up red by then, and its world goes with it.)
    if (WANTED.filter(([, lo, hi]) => all.some((w) => w.heat >= lo && w.heat < hi)).length <= (best?.found.length ?? 0)) continue;
    const later = await K.open({ at: at(minute + 5), from }).catch(() => null); if (later === null || later.dot !== s.dot) continue;
    const L = later.L('starfieldplus/sun-now.ts'), cool2 = 1 - L.AGE_COOL * (later.g.age ?? 0), stays = (w) => Math.abs(L.heatSeen(later.g, w.world[0], later.g.systems[w.world[0]].heat) * cool2 - w.heat) < 0.04;
    const found = WANTED.flatMap(([name, lo, hi]) => { const one = all.find((w) => w.heat >= lo && w.heat < hi && stays(w)); return one === undefined ? [] : [{ name, ...one }]; });
    if (best === null || found.length > best.found.length) best = { minute, dot: s.dot, found };
  }
  return best;
}
(async () => {
  const pick = await choose(); console.log(`going to ${JSON.stringify(pick)}`); let red = pick.found.length === WANTED.length ? 0 : 1; if (red) console.log('RED no galaxy of this hour had all four');
  const it = await open(folder, { wide: WIDE, tall: TALL, minute: pick.minute, address: '/forum?bysun=1' }), { page, sky } = it, shot = (what) => page.screenshot({ path: path.join(to, `${what}.png`) });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await page.mouse.move(WIDE / 2, TALL * 0.42);
  for (let n = 0; n < 200; n += 1) { const rung = await sky(() => globalThis.__gas.state.rung); if (rung === 'galaxy') break; if (rung === 'cosmos' && n % 10 === 0) await sky((d) => globalThis.__gas.dive(d), pick.dot); await nap(500); }
  // (The hottest first: it is the first to go.)
  for (const { name, world, heat } of [...pick.found].reverse()) {
    await sky(([k, p]) => globalThis.__gas.go(k, p), world); await nap(1500);
    for (let n = 0; n < 160 && !(await sky(([k]) => { const v = globalThis.__gas.state.galaxy.visit; return v !== null && v !== undefined && v.system === k && v.arrive >= 1; }, world)); n += 1) await nap(250);
    const now = () => sky(([k, p]) => { const g = globalThis.__gas.state.galaxy, w = g.terrain.worlds.get(`${k}:${p}:-1`), t = g.visit?.terrain, made = w === undefined || w === null ? undefined : g.terrain.seen.get(w.key)?.made; return { made: !!w, inks: made === undefined || made.slice(made.lastIndexOf(':') + 1) === '' ? null : Number(made.slice(made.lastIndexOf(':') + 1)), near: !!t, lh: t?.c.lh ?? null }; }, world);
    for (let n = 0; n < 60 && !(await now()).made; n += 1) await nap(500);
    await nap(6000); await shot(`${name}-orbit`); const list = await page.evaluate(() => (document.body.innerText.match(/(?:SWOLLEN )?(?:RED|ORANGE|PALE YELLOW|YELLOW|WHITE|BLUE) STAR/) ?? ['-'])[0]), first = await now();
    for (let i = 0, was = null, still = 0; i < 90 && still < 4; i += 1) { await page.mouse.wheel(0, -100); await nap(140); const s = await now(); still = was !== null && s.near && Math.abs(s.lh - was) < 1e-3 ? still + 1 : 0; was = s.lh; }
    await nap(5000); await shot(`${name}-ground`); const low = await now(), right = typeof first.inks === 'number' && Math.abs(first.inks - heat) < 0.08; /* (Red suns are read a little further down the table than their heat: by-sun.ts asSeen.) */ if (!right || !low.near) red += 1;
    console.log(`${right && low.near ? 'ok  ' : 'RED '} ${name}: world ${world.join(':')}, its sun's heat ${heat.toFixed(3)}, its inks by ${first.inks}; the list calls it ${list}; ${low.near ? 'down to the ground' : 'never came down'}`);
    for (let i = 0; i < 90 && (await now()).near; i += 1) { await page.mouse.wheel(0, 100); await nap(120); } await nap(1500);
  }
  const errors = await it.end(); for (const e of errors) console.log(`RED ${e}`); red += errors.length; console.log(red === 0 ? 'FOUR SUNS, each in its own light, no error' : `${red} wrong`); process.exit(red === 0 ? 0 : 1);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
