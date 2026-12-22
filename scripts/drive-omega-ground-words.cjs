#!/usr/bin/env node
/**
 * WHERE AM I, LOW OVER A WORLD (app/lib/backdrops/cyclical/ground-words.ts), as somebody coming down to one meets it, in a real browser on mock data:
 * into a galaxy with two clicks, on to a sun with planets, to a world with a sea, down with the wheel, and over its ground with the arrow keys, going where the line says, until the
 * corner has said an open sea, a plain and a coast, each photographed. Held on the way: no line from high up; low down one line, in place of how far the
 * sun is (never an eighth); it stands three seconds at least; the corner no taller than it was from orbit, and no wider than the room `light-way.ts` keeps for it; nothing thrown.
 * `--wide 1280` (then 720 high; else 1920 by 1080); `--shots <folder>`; `--sea`, `--plain`, `--coast`: only these. `--sharp 2`: for pictures somebody will look at.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-ground-words.cjs --wide 1920
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const { loadTs } = require('../Temp/cyclical/ts-load.cjs');

const arg = (name, none) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : none);
const BASE = arg('--base', null);
if (BASE === null) {
  console.error('run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-ground-words.cjs`');
  process.exit(2);
}
const WIDE = Number(arg('--wide', '1920'));
const TALL = WIDE === 1280 ? 720 : 1080;
const SHOTS = path.resolve(arg('--shots', path.join(__dirname, '..', 'Temp', 'browse', 'ground-words')));
fs.mkdirSync(SHOTS, { recursive: true });
const ENDS = setTimeout(() => { console.log('  BAD out of time'); process.exit(3); }, 14 * 60_000);
ENDS.unref();
const mod = (name) => loadTs(path.join(__dirname, '..', 'app', 'lib', 'backdrops', ...`${name}.ts`.split('/')));
const [D, S, C, P, G] = ['dive', 'sim', 'cycle', 'places', 'galaxies'].map((n) => mod(`cyclical/${n}`));
const { CYCLICAL_DEF } = mod('cyclical/def');
const { CLEAR } = mod('cyclical/light-way');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};
const by = C.CYCLE_EPOCH + (Math.floor((Date.now() - C.CYCLE_EPOCH) / 3_600_000) + 1) * 3_600_000 + 28 * 60_000 - Date.now();
const shiftClock = (ms) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + ms;
};
S.CYCLICAL_CLOCK.now = () => Date.now() + by;
const VALUES = { ...CYCLICAL_DEF.defaults, detail: 'low' };
const CELL = D.omegaEngine.cell(VALUES);
const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: () => 0.5, ground: 0 };

/** A lit spiral on the page's own web, as near the middle as there is one, in screen pixels. */
function spiral() {
  const state = D.omegaEngine.init(env, VALUES);
  D.omegaEngine.step(state, VALUES, env);
  const { cosmos } = state;
  const { matter, ignite } = cosmos.cycle;
  const { kind } = P.placesOf(cosmos.cycle);
  let best = null;
  for (let i = 0; i < matter.n; i += 1) {
    if (cosmos.rails.matterIn[i] === 1 || ignite[i] > cosmos.rails.f - 0.1 || P.KIND_IDS[kind[P.patchIndexOf(matter.qx[i], matter.qy[i])]] !== 'spiral' || G.galaxySeed(cosmos.u, cosmos.n, matter, i) === G.HOME_SEED) continue;
    const p = S.dotAt(cosmos, i, env);
    const off = Math.hypot(p.x - env.w / 2, p.y - env.h / 2);
    if (best === null || off < best.off) best = { off, x: p.x * CELL, y: p.y * CELL };
  }
  return best;
}
const WAYS = ['NORTH', 'NORTH-EAST', 'EAST', 'SOUTH-EAST', 'SOUTH', 'SOUTH-WEST', 'WEST', 'NORTH-WEST'];
const WANTED = {
  sea: (line) => /^OVER OPEN SEA · LAND/.test(line),
  plain: (line) => /^A PLAIN · /.test(line),
  coast: (line) => /^OVER THE SEA · LAND/.test(line) || /^A BEACH/.test(line) || (/ · THE SEA (\d+) KM/.test(line) && Number(/THE SEA (\d+)/.exec(line)[1]) <= 70),
};
const wanted = Object.keys(WANTED).filter((name) => process.argv.includes(`--${name}`));
const left = new Set(wanted.length > 0 ? wanted : Object.keys(WANTED));

(async () => {
  const browser = await chromium.launch({ executablePath: process.platform === 'linux' && fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : findChrome(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: Number(arg('--sharp', '1')) });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'low' }));
    // The sky on the page, by the page's own clock (as `drive-omega-light-way`), and the drive's window on where the terrain camera is.
    delete HTMLCanvasElement.prototype.transferControlToOffscreen;
    window.__debaserDriveSeen = {};
    // How long each line stood, as the page showed it.
    window.__lines = [];
    setInterval(() => {
      const line = document.querySelector('[data-cyclical-where]')?.textContent ?? null;
      const last = window.__lines[window.__lines.length - 1];
      if (last === undefined || last.line !== line) window.__lines.push({ line, at: performance.now() });
    }, 50);
  });
  await context.addInitScript(shiftClock, by);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => /COSMOS/.test(document.querySelector('[data-cyclical-title]')?.innerText ?? ''), null, { timeout: 60000 });
  if ((await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) !== 'on') await page.locator('[data-hide-window-key]').first().click({ timeout: 15000 });
  await sleep(1500);
  const corner = () => page.evaluate(() => {
    const box = document.querySelector('[data-cyclical-readout]');
    const text = (n) => document.querySelector(`[data-cyclical-${n}]`)?.textContent ?? '';
    const r = box.getBoundingClientRect();
    return { title: text('title'), where: text('where'), wide: Math.round(r.right), tall: Math.round(innerHeight - r.top), lines: [...box.querySelectorAll('div > div'), ...box.querySelectorAll('button')].length, ...window.__debaserDriveSeen };
  });
  const scale = async () => (await corner()).title.split(' · ').pop();
  const key = async (name) => {
    const SETTINGS = '[data-dock-window="aquarium"]';
    if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(`${SETTINGS} [data-backdrop-knob="${name}"]`).waitFor({ state: 'attached', timeout: 30000 });
    await page.evaluate((s) => document.querySelector(s).click(), `${SETTINGS} [data-backdrop-knob="${name}"]`);
    // (The first ESC may be taken by a tip that stands open.)
    await until(async () => { await page.keyboard.press('Escape'); await sleep(400); return (await page.locator(SETTINGS).count()) === 0; }, 10000);
    await page.mouse.move(WIDE / 2, TALL / 2);
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  };
  const until = async (test, ms, every = 250) => {
    for (const from = Date.now(); Date.now() - from < ms; ) {
      if (await test()) return true;
      await sleep(every);
    }
    return false;
  };
  const roll = async (n, inward = true) => {
    for (let k = 0; k < n; k += 1) {
      await page.mouse.wheel(0, inward ? -100 : 100);
      await sleep(90);
    }
  };

  const at = spiral();
  await page.mouse.click(at.x, at.y);
  await sleep(3500);
  await page.mouse.click(at.x, at.y);
  if (!(await until(async () => (await scale()) !== 'COSMOS', 8000))) {
    await page.mouse.move(at.x, at.y);
    await until(async () => { await roll(2); return (await scale()) !== 'COSMOS'; }, 40000);
  }
  say((await scale()) !== 'COSMOS', `in a galaxy (${(await corner()).title})`);
  await page.mouse.move(WIDE / 2, TALL / 2);
  await sleep(1500);

  let met = 0;
  for (let system = 0; system < 40 && left.size > 0; system += 1) {
    await key(system === 0 ? 'big' : 'next');
    await sleep(6000);
    for (let planet = 0; planet < 5 && left.size > 0; planet += 1) {
      await key('follow');
      await until(async () => (await scale()) === 'PLANET', 9000);
      await sleep(1200);
      const on = await corner();
      if ((await scale()) !== 'PLANET') break;
      if (!['temperate', 'ocean', 'desert', 'eye'].includes(on.kind)) continue;
      met += 1;
      const high = on.where;
      say(/FROM ITS SUN/.test(high) && !/ KM /.test(high), `a ${on.kind} world from orbit: "${high}"`);
      await until(async () => { await roll(3); return ((await corner()).away ?? 9) < 1.02; }, 45000);
      await until(async () => / KM /.test((await corner()).where), 15000);
      const low = await corner();
      say(/ KM /.test(low.where) && !/FROM ITS SUN/.test(low.where), `down at ${low.away?.toFixed(4)} radii: "${low.where}"`);
      say(low.wide <= Math.max(CLEAR.wide, on.wide) && low.tall <= on.tall, `the corner is ${low.wide} by ${low.tall} with ${low.lines} lines; from orbit it was ${on.wide} by ${on.tall} with ${on.lines}`);
      // Over the ground, a press at a time, till each has been under it by day.
      const from = Date.now();
      const going = { thing: '', km: 0, worse: 0, turned: 0 };
      while (left.size > 0 && Date.now() - from < 90_000) {
        const now = await corner();
        // (Gone into the night: the next world.)
        if ((now.day ?? 1) < 0.1) break;
        if (process.argv.includes('--trace')) console.log(`      ${((Date.now() - from) / 1000).toFixed(0)}s ${now.away?.toFixed(4)} day ${now.day?.toFixed(2)} steps ${now.steps}: ${now.where}`);
        const hit = [...left].find((name) => WANTED[name](now.where));
        if (hit !== undefined && (now.day ?? 1) > 0.25) {
          // (At rest: the line is of this very place.)
          await page.mouse.move(WIDE / 2, 40);
          await sleep(4300);
          const still = await corner();
          if (WANTED[hit](still.where)) {
            await page.screenshot({ path: path.join(SHOTS, `${hit}-${WIDE}.jpg`), type: 'jpeg', quality: 88 });
            const after = (await corner()).where;
            await page.mouse.move(WIDE / 2, TALL / 2);
            if (after === still.where) {
              left.delete(hit);
              say(true, `${hit}: "${after}", ${still.lines} lines, ${still.wide} by ${still.tall}`);
              if (still.wide > CLEAR.wide) say(false, 'the corner is wider than its room');
              continue;
            }
          }
        }
        // On by the words themselves: where the line sends you (to the land from the sea, and on from there), by the arrow nearest that way. (Round the other way when
        // it only gets farther off: a world that turns backwards has its north at the other pole. The camera is told in the ground's own axes.)
        const to = / · (.+) ([\d,]+) KM ([A-Z-]+)$/.exec(now.where);
        let press = 'ArrowUp';
        if (to !== null && now.camera) {
          const km = Number(to[2].replace(/,/g, ''));
          if (to[1] === going.thing && km > going.km) going.worse += 1;
          if (going.worse >= 3) Object.assign(going, { turned: going.turned + 180, worse: 0 });
          Object.assign(going, { thing: to[1], km });
          const [g, t] = [now.camera.g, now.camera.t];
          // How far round from north by east the camera is heading: north is y along the ground, east is y x g.
          const heading = (Math.atan2(t[0] * g[2] - t[2] * g[0], t[1]) * 180) / Math.PI;
          const way = WAYS.indexOf(to[3]) * 45 + going.turned;
          press = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'][((Math.round((way - heading) / 90) % 4) + 4) % 4];
        }
        for (let k = 0; k < 3; k += 1) {
          await page.keyboard.press(press);
          await sleep(90);
        }
        await page.mouse.move(WIDE / 2, TALL / 2);
        await sleep(500);
      }
      await until(async () => { await roll(6, false); return ((await corner()).away ?? 9) > 1.2; }, 30000);
      say(!/ KM /.test((await corner()).where), `back up: "${(await corner()).where}"`);
    }
  }
  const stood = await page.evaluate(() => window.__lines);
  let least = Infinity;
  for (let k = 1; k < stood.length; k += 1) if (/ KM /.test(stood[k - 1].line ?? '') && / KM /.test(stood[k].line ?? '')) least = Math.min(least, stood[k].at - stood[k - 1].at);
  say(least >= 2900, `the shortest a line stood on the page: ${(least / 1000).toFixed(1)} s, of ${stood.length}`);
  say(met > 0 && left.size === 0, `met ${met} worlds; not met: ${[...left].join(', ') || 'none'}`);
  say(errors.length === 0, `nothing thrown (${errors.slice(0, 2).join(' | ')})`);
  await browser.close();
  console.log(bad === 0 ? 'ok' : `${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
