// A HAND ON A WORLD in a real browser, by its own keys and the mouse: down to a green world, [ HAND ], rain, rock, lava, the wheel, the middle button, ESC; up to orbit; stills and what was measured.
//   node Temp/hand/browser.cjs <out folder> [--kind temperate]      LOOK_BASE=http://localhost:4600: a server that is up, of a copy with HAND.on true (else this copy's own is started)
const fs = require('node:fs'), path = require('node:path');
const O = require('../look-at-it/omega.cjs'); const { arrive } = require('../look-at-it/film.cjs');
const out = path.resolve(process.argv[2] ?? 'Temp/hand/out'); fs.mkdirSync(out, { recursive: true });
let bad = 0; const is = (ok, words) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}`); if (!ok) bad += 1; };
(async () => {
  const sky = await O.open({ at: 0.36, cell: 4, theme: '', minutes: 60 }); const { page } = sky; const said = []; page.on('console', (m) => { if (/HAND FAILED/.test(m.text())) said.push(m.text()); });
  const shot = async (n) => { await page.screenshot({ path: path.join(out, `${n}.png`) }); };
  const cells = () => sky.ask(() => Array.from(globalThis.__look.pixels)); const differ = (a, b) => a.reduce((n, c, i) => n + (c !== b[i] ? 1 : 0), 0);
  try {
    await arrive(sky, 'galaxy');
    // (A world of the kind whose sun is alive: a dead one's worlds are not drawn at all.)
    const alive = await sky.ask(() => { const g = globalThis.__look.state.galaxy; return g.systems.map((s, k) => ({ k, planets: s.planets.length, sun: globalThis.__lookSun?.(g, k) })).filter((s) => s.planets > 0 && s.sun !== null && (s.sun === undefined || (s.sun.size ?? 1) < 1.5)).map(({ k, planets }) => ({ k, planets })); });
    // (The first of them whose ground does come into the picture.)
    let to = null;
    for (const { k, planets } of alive) {
      for (let p = 0; p < planets && to === null; p += 1) {
        if ((await sky.kind(k, p)) !== 'temperate') continue;
        await sky.fly(k, p, 1000); for (let n = 0; n < 30 && (await sky.see()).arrive < 1; n += 1) await O.sleep(500); await O.sleep(2000);
        if (await sky.ask(() => globalThis.__look.state.galaxy.terrain.seen.size > 0)) to = [k, p];
      }
      if (to !== null) break;
    }
    if (to === null) throw new Error(`no green world with a living sun among ${alive.length} systems`);
    is((await page.locator('[data-hand-strip]').count()) === 0, 'no [ HAND ] out in orbit');
    for (let n = 0; n < 40 && ((await sky.day()) ?? 1) < 0.55; n += 1) await O.sleep(300);
    const away = await sky.down(1.006); await O.sleep(2500);
    // (The ground in the picture, or everything below would be said of stars going by.)
    const seen = await sky.ask(() => { const g = globalThis.__look.state.galaxy; return [...g.terrain.seen.values()].map((s) => s.tiles.count); }); if (!(seen[0] > 20)) throw new Error(`no ground in the picture: ${JSON.stringify(seen)}`);
    is((await page.locator('[data-hand]').count()) === 1, `[ HAND ] stands near the ground (${away} radii)`); await shot('1-down');
    await page.locator('[data-hand]').click(); await O.sleep(1500);
    is((await page.locator('[data-hand-gives]').count()) === 8, 'eight hands, as words');
    await page.mouse.move(1000, 620); await O.sleep(800); await shot('2-ring'); const before = await cells();
    const ground = await sky.ask(() => [...globalThis.__look.state.galaxy.visit.terrain.c.g]);
    // The first drop: the picture after the press.
    const drawn = await page.evaluate(() => window.__drawn); await page.mouse.down(); await page.waitForFunction((n) => window.__drawn > n + 1, drawn, { polling: 5 }); await O.sleep(3500); await shot('3-rain'); await page.mouse.up(); await O.sleep(2500); await shot('4-rained');
    const changed = () => sky.ask(() => { let n = 0; const walk = (t) => { if (t.bare !== null) n += 1; for (const c of t.children) if (c !== null) walk(c); }; for (const s of globalThis.__look.state.galaxy.terrain.seen.values()) s.tiles.roots.forEach(walk); return n; });
    const after = await cells(); const many = await changed(); is(many > 4 && differ(before, after) > 60, `rain changed the land: ${many} of the picture's tiles, ${differ(before, after)} cells`);
    const still = await sky.ask(() => [...globalThis.__look.state.galaxy.visit.terrain.c.g]); is(Math.hypot(...still.map((v, i) => v - ground[i])) < 1e-7, 'and pouring does not drag the view');
    await page.keyboard.press('3'); await page.mouse.move(1150, 760); await page.mouse.down(); for (let k = 0; k < 40; k += 1) { await page.mouse.move(1150 - k * 8, 760 - k); await O.sleep(100); } await page.mouse.up(); await O.sleep(1200); await shot('5-rock');
    await page.keyboard.press('5'); await page.mouse.move(700, 700); await page.mouse.down(); await O.sleep(2500); await shot('6-lava'); await page.mouse.up();
    await page.mouse.wheel(0, -100); await O.sleep(900); is((await page.locator('[data-hand-width]').getAttribute('data-hand-width')) === '14', 'the wheel makes the hand wider');
    await page.mouse.move(1000, 600); await page.mouse.down({ button: 'middle' }); for (let k = 0; k < 20; k += 1) { await page.mouse.move(1000 - k * 12, 600); await O.sleep(40); } await page.mouse.up({ button: 'middle' }); await O.sleep(700);
    const moved = await sky.ask(() => [...globalThis.__look.state.galaxy.visit.terrain.c.g]); is(Math.hypot(...moved.map((v, i) => v - still[i])) > 1e-4, 'the middle button moves the view');
    await page.mouse.down({ button: 'right' }); await O.sleep(1500); await page.mouse.up({ button: 'right' }); await shot('7-taken');
    await page.keyboard.press('Escape'); await O.sleep(700); is((await page.locator('[data-hand-gives]').count()) === 0, 'ESC ends it'); is(((await sky.away()) ?? 9) < 1.05, 'and does nothing else');
    for (let k = 0; k < 14; k += 1) { await sky.wheel(false); await O.sleep(150); } await O.sleep(2500); await shot('8-up'); console.log(`     up at ${await sky.away()} radii`);
    is(said.length === 0 && sky.errors.length === 0, `no error (${[...said, ...sky.errors].join('; ').slice(0, 300)})`);
  } catch (e) { is(false, e.stack); await shot('error').catch(() => {}); }
  await sky.close(); process.exit(bad ? 1 : 0);
})();
