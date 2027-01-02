// ?eclipse=1 IN THE REAL PAGE: a copy built by Temp/gas-way/built.cjs, opened in Chromium over one and the same world of this very hour, a minute before something stands before its sun: with the address, and without.
//   node -r ./Temp/worlds-let-go/chrome.cjs Temp/eclipse/page.cjs <copy> <folder>
// Asked of the sky's own thread: what its last picture found before that world's sun (built.cjs, `__eclipse`). Red: an error, no shadow where one is foreseen, anything at all without the address.
'use strict';
const fs = require('node:fs'), path = require('node:path'), { open } = require('../gas-way/page-open.cjs'), { darkest } = require('./dark.cjs');
const [folder, to] = process.argv.slice(2), nap = (ms) => new Promise((r) => setTimeout(r, ms)), [WIDE, TALL] = [1280, 720], FACE = { rx: 1, ry: 0, rz: 0, ux: 0, uy: -1, uz: 0, fx: 0, fy: 0, fz: 1 };
fs.mkdirSync(to, { recursive: true });
/** A minute of this hour, a galaxy, and a world in it that loses half its sun somewhere by day, soon after. */
async function choose() {
  const K = require('../worlds-let-go/kit.cjs'), began = Date.now(); let best = null;
  for (let n = 0; n < 90 && Date.now() - began < 240_000; n += 1) {
    const minute = 14 + (n % 3) * 6, at0 = Date.now() + (minute - (Date.now() / 60_000) % 60) * 60_000, s = await K.open({ at: at0, from: (0.07 + n * 0.0137) % 0.95 }).catch(() => null); if (s === null) continue;
    s.L('starfieldplus/world-pace.ts').ONE_TIME.on = true; const E = s.L('starfieldplus/eclipses.ts'), EC = s.L('starfieldplus/terrain/eclipse.ts'), g = s.g, t = g.t, t2 = g.simT, C = s.L('cyclical/cycle.ts'), { goneAt } = s.L('cyclical/way-out.ts'), life = s.O.lifeOf(s.state.cosmos, s.dot);
    // (Only while its galaxy is still there, and for three minutes after: many are swallowed before the hour is out.)
    const lives = (dt) => !goneAt(life, C.cycleAt(at0 + dt * 1000 + 180_000, 60));
    for (const [k, p] of K.worldsOf(s, 400, true)) for (let dt = 120; dt < 1300 && lives(dt); dt += 15) { g.t = t + dt; g.simT = t2 + dt; const e = E.eclipseOf(g, k, p, g.drawnSize, FACE, 1); if (e === undefined) continue; const { left, day } = darkest(EC, e); if (day > 0.7 && left < 0.5 && left < (best?.left ?? 1)) best = { left, minute: minute + dt / 60, dot: s.dot, world: [k, p] }; }
    if (best !== null) return best;
  }
  throw new Error('no eclipse foreseen in any galaxy asked');
}
async function visit(name, address, pick) {
  const it = await open(folder, { wide: WIDE, tall: TALL, minute: pick.minute - 3, address }), { page, sky } = it, wrong = [], t0 = Date.now(), shot = (what) => page.screenshot({ path: path.join(to, `${name}-${what}.png`) });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await page.mouse.move(WIDE / 2, TALL * 0.42);
  for (let n = 0; n < 200; n += 1) { const rung = await sky(() => globalThis.__gas.state.rung); if (rung === 'galaxy') break; if (rung === 'cosmos' && n % 10 === 0) await sky((d) => globalThis.__gas.dive(d), pick.dot); await nap(500); }
  await nap(1500); if (await sky(() => globalThis.__gas.state.rung) !== 'galaxy') { await shot('lost'); await it.end(); console.log(`\n${name}: RED never reached its galaxy`); return 1; } await sky(([k, p]) => globalThis.__gas.go(k, p), pick.world);
  for (let n = 0; n < 120 && !(await sky(() => (globalThis.__gas.state.galaxy.visit?.arrive ?? 0) >= 1)); n += 1) await nap(250);
  const now = () => sky(([k, p]) => { const e = globalThis.__eclipse; return e === undefined ? { asked: false, before: 0 } : { asked: true, here: e.k === k && e.p === p, before: e.e === undefined ? 0 : e.e.reduce((n, s) => n + s.before.length, 0) }; }, pick.world);
  let seen = 0, asked = false; for (let n = 0; n < 30 && seen < 3; n += 1) { const s = await now(); asked ||= s.asked; if (s.before > 0 && s.here) seen += 1; if (n % 4 === 0 || s.before > 0) await shot(n); await nap(7000); if (!address.includes('eclipse=1') && n > 6) break; }
  const corner = await page.evaluate(() => document.querySelector('[data-cyclical-readout]')?.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 260) ?? null), line = await page.evaluate(() => (document.body.innerText.match(/[^\n|]*(?:A MOON (?:HIDES|COVERS)|ECLIPSE)[^\n|]*/) ?? [null])[0]), errors = await it.end(), wants = address.includes('eclipse=1');
  if (wants !== (line !== null)) wrong.push(`the corner says ${line ?? 'nothing of it'}`);
  if (wants && seen === 0) wrong.push('no shadow found over that world'); if (!wants && asked) wrong.push('asked though nobody asked for it');
  console.log(`\n${name} (${address}): world ${pick.world.join(':')}, from minute ${(pick.minute - 3).toFixed(1)}; a shadow in ${seen} looks over ${((Date.now() - t0) / 1000).toFixed(0)} s; the corner: ${line ?? '-'}; ${corner}`);
  for (const e of [...errors, ...wrong]) console.log(`  RED ${e}`);
  return errors.length + wrong.length;
}
(async () => {
  const pick = await choose(); console.log(`going to ${JSON.stringify(pick)}`); let red = 0;
  for (const [name, address] of [['eclipse', '/forum?eclipse=1'], ['today', '/forum']]) red += await visit(name, address, pick);
  console.log(red === 0 ? 'no error on either page; its shadow there with the address, and nothing asked without' : `RED ${red}`); process.exit(red === 0 ? 0 : 1);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
