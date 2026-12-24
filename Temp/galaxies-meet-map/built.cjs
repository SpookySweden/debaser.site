#!/usr/bin/env node
/*
 * GALAXIES MEET ON THE MAP, in the page as it is SERVED: `next build` packed small and `next start`, a real browser, a real mouse. (The packer throws switched-off
 * code away, so a build proves this only in a tree whose `MEET.on` is true: run it in a copy.) Mock data: no database is asked.
 *   node Temp/galaxies-meet-map/built.cjs [folder for the pictures]    builds, starts, opens the map in hour 412, hovers the mark, clicks it, rides, ESC
 *                                                                     then EVERY WAY THERE IS: ESC and the wheel in; three clicks; a drag and the wheel in
 *       --built   the build is there already
 */
const { spawn, spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const out = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : ROOT;
const source = fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/cyclical/pair-map.ts'), 'utf8');
assert.ok(/one switch\. \*\/\s+on: true/.test(source), 'MEET.on is false in this tree: the packer would leave the code out');
const env = { NEXT_FONT_GOOGLE_MOCKED_RESPONSES: path.join(ROOT, 'Temp/google-fonts.cjs'), ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const name of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
const NEXT = path.join(ROOT, 'node_modules/next/dist/bin/next');
const sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const PORT = 4127;
const HOUR = 3_600_000;
const EPOCH = Date.UTC(2026, 11, 5);

/** Where the marks are, from the same engine in node: the same moment, the same screen. */
function marksAt(now0) {
  const K = require('../../scripts/omega-pair-kit.cjs');
  const L = K.loader();
  const [S, O, M] = ['cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/pair-map.ts'].map(L);
  let now = now0;
  S.CYCLICAL_CLOCK.now = () => now;
  const v = L('knobs.ts').parseValues(L('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', cell: 4, readout: 'off' });
  const env2 = { w: 480, h: 270, pointer: null, solids: [], random: () => 0.5, ground: 0xff251a15 };
  const state = O.omegaEngine.init(env2, v);
  const px = new Uint32Array(480 * 270);
  for (let k = 0; k < 60; k += 1) { now += 16; O.omegaEngine.step(state, v, env2); O.omegaEngine.render(state, v, px, K.paletteOf(L('engine.ts')), env2); }
  return M.marksShown(state.cosmos).map(({ x, y, r }) => ({ x, y, r }));
}

async function main() {
  if (!process.argv.includes('--built')) {
    const r = spawnSync(process.execPath, [NEXT, 'build'], { cwd: ROOT, env, encoding: 'utf8' });
    assert.equal(r.status, 0, `the build: ${r.stdout.slice(-1500)}${r.stderr.slice(-500)}`);
    console.log('built, the switch on');
  }
  const server = spawn(process.execPath, [NEXT, 'start', '-p', String(PORT)], { cwd: ROOT, env, stdio: 'ignore' });
  // (GitHub's computers have a Chrome of their own.)
  const { chromium } = require(process.env.FLEET === '1' ? 'playwright-core' : 'playwright');
  const browser = await chromium.launch({ executablePath: process.env.FLEET === '1' ? '/usr/bin/google-chrome' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  try {
    for (let n = 0; n < 60; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
    const open = async () => {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const want = EPOCH + (412 + 29 / 60) * HOUR;
    const by = want - Date.now();
    const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    await context.addInitScript(shift, by);
    await context.addInitScript(() => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' }));
      const Real = window.Worker;
      window.Worker = class extends Real {
        constructor(...args) {
          super(...args);
          this.addEventListener('message', (event) => { if (event.data?.type === 'failed') window.__failed = String(event.data.message); });
          const kept = [];
          this.postMessage = (...all) => (window.__clockSet === true ? Real.prototype.postMessage.apply(this, all) : void kept.push(all));
          const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const all of kept.splice(0)) Real.prototype.postMessage.apply(this, all); }, 10);
          setTimeout(() => (window.__clockSet = true), 15_000);
        }
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('worker', (worker) => worker.evaluate(shift, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
    await page.goto(`http://localhost:${PORT}/forum`, { waitUntil: 'load' });
    await page.waitForSelector('.backdrop-canvas');
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await page.addStyleTag({ content: '.bars-foot, .dock { visibility: hidden !important }' });
    // (The list of meetings is made a little at a time.)
    await sleep(35_000);
    const said = () => page.evaluate(() => document.body.innerText);
    let hit = null;
    for (const mark of marksAt(Date.now() + by)) {
      const p = { x: (mark.x + mark.r * 0.5) * 4, y: (mark.y + mark.r * 0.4) * 4 };
      await page.mouse.move(p.x - 40, p.y - 40);
      await page.mouse.move(p.x, p.y, { steps: 4 });
      for (let n = 0; n < 12 && hit === null; n += 1) { await sleep(500); if (/A GREAT COLLISION/i.test(await said())) hit = p; }
      if (hit) break;
    }
    return { page, errors, hit, said, close: () => context.close() };
    };
    const { page, errors, hit, said, close } = await open();
    await page.screenshot({ path: path.join(out, 'built-1-map.png') });
    assert.ok(hit !== null, 'the mark on the served page says A GREAT COLLISION');
    console.log(`the mark is there at ${hit.x.toFixed(0)}, ${hit.y.toFixed(0)}, and says: ${(await said()).split('\n').find((line) => /A GREAT COLLISION/i.test(line))}`);
    await page.mouse.click(hit.x, hit.y);
    await sleep(14_000);
    await page.screenshot({ path: path.join(out, 'built-2-ride.png') });
    await page.keyboard.press('Escape');
    await sleep(4000);
    await page.screenshot({ path: path.join(out, 'built-3-left.png') });
    assert.deepEqual([errors, await page.evaluate(() => window.__failed ?? null)], [[], null], 'nothing failed on the page or in the sky');
    console.log('ridden and left by ESC; no error on the page or in its thread');
    // Every way there is: whether one is inside is told by the page's own words for a galaxy.
    const inside = (p) => p.evaluate(() => document.querySelector('[data-cyclical-galaxy]')?.textContent ?? null);
    const till = async (p, most) => { for (let n = 0; n < most && (await inside(p)) === null; n += 1) await sleep(500); return inside(p); };
    const wheelIn = async (p, x, y) => { await p.mouse.move(x, y); for (let n = 0; n < 90 && (await inside(p)) === null; n += 1) { await p.mouse.wheel(0, -100); await sleep(150); } return till(p, 20); };
    const told = [];
    const tell = (what, got) => { told.push([what, got !== null]); console.log(`${got === null ? 'NOT IN' : 'IN    '} ${what}: ${got ?? '-'}`); };
    tell('ride, ESC, then the wheel', await wheelIn(page, 960, 540));
    await page.screenshot({ path: path.join(out, 'built-4-esc-wheel.png') });
    // And the way back.
    for (let n = 0; n < 6 && (await inside(page)) !== null; n += 1) { await page.keyboard.press('Escape'); await sleep(3000); }
    console.log('out again by ESC:', (await inside(page)) === null);
    await page.screenshot({ path: path.join(out, 'built-5-out.png') });
    errors.push(...[await page.evaluate(() => window.__failed ?? null)].filter((e) => e !== null));
    const all = [...errors];
    await close();
    {
      const b = await open();
      await b.page.mouse.click(b.hit.x, b.hit.y); await sleep(12_000);
      await b.page.screenshot({ path: path.join(out, 'clicks-1-ride.png') });
      console.log('after the first click, inside:', await inside(b.page));
      await b.page.mouse.click(960, 540); await sleep(8000);
      await b.page.screenshot({ path: path.join(out, 'clicks-2-galaxy.png') });
      console.log('after the second click, inside:', await inside(b.page));
      await b.page.mouse.click(960, 540);
      tell('three clicks', await till(b.page, 40));
      await sleep(3000);
      await b.page.screenshot({ path: path.join(out, 'clicks-3-in.png') });
      all.push(...b.errors, ...[await b.page.evaluate(() => window.__failed ?? null)].filter((e) => e !== null));
      await b.close();
    }
    {
      const c = await open();
      await c.page.mouse.click(c.hit.x, c.hit.y); await sleep(12_000);
      await c.page.mouse.move(700, 400); await c.page.mouse.down(); await c.page.mouse.move(900, 460, { steps: 14 }); await sleep(300); await c.page.mouse.up();
      await sleep(4000);
      await c.page.screenshot({ path: path.join(out, 'drag-1-let-go.png') });
      tell('ride, a drag, then the wheel', await wheelIn(c.page, 960 + 200, 540 + 60));
      await c.page.screenshot({ path: path.join(out, 'drag-2-wheel.png') });
      all.push(...c.errors, ...[await c.page.evaluate(() => window.__failed ?? null)].filter((e) => e !== null));
      await c.close();
    }
    assert.deepEqual(all, [], 'no error in any of them');
    assert.ok(told.find(([what]) => what === 'three clicks')[1], 'three clicks lead in');
  } finally {
    await browser.close();
    server.kill();
  }
}
main().catch((error) => { console.error(error); process.exit(1); });
