/*
 * GAS GIANTS in a real browser, at Luke's own setup (the installed app at about 80%: a page of 2400 x 1290 at device scale 0.8,
 * OMEGA at CYCLE 10, DETAIL HIGH, GRID 4), on mock data: into HOME by the wheel, BIG to a full system, FOLLOW round its planets to a
 * gas giant and a ringed one, and the wheel rolled down to the bottom of each. Pictures in Temp/browse/gas-giants/.
 *
 *   node Temp/run-mock-drive.cjs Temp/gasgiants/drive.cjs
 *
 * What is drawn, cell for cell, is Temp/check-omega-gas-giants.cjs's; this is that it is what the page really shows.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('../../scripts/browser.cjs');
const world = require('./world.cjs');

const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) process.exit(2);
setTimeout(() => {
  console.error('stopped at its 10-minute limit');
  process.exit(3);
}, 10 * 60_000).unref();

const { kit } = world;
const S = kit.of('cyclical', 'sim.ts');
const C = kit.of('cyclical', 'cycle.ts');
const D = kit.of('cyclical', 'dive.ts');
const G = kit.of('cyclical', 'galaxies.ts');
const SHOTS = path.join(__dirname, '..', 'browse', 'gas-giants');
fs.mkdirSync(SHOTS, { recursive: true });
const [WIDE, TALL, CELL, MINUTES] = [2400, 1290, 4, 10];
const CHOSEN = { detail: 'high', minutes: MINUTES, cell: CELL };
const VALUES = kit.K.parseValues(kit.D.CYCLICAL_DEF, CHOSEN);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
let clockBy = 0;
S.CYCLICAL_CLOCK.now = () => Date.now() + clockBy;

const homeDot = (cosmos) => {
  const { matter } = cosmos.cycle;
  for (let i = 0; i < matter.n; i += 1) if (cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(cosmos.u, cosmos.n, matter, i) === G.HOME_SEED) return i;
  return -1;
};
/** A moment HOME is there to roll into, from half a minute before to two after. */
function chooseMoment() {
  const cycle = MINUTES * 60_000;
  const env = { w: 228, h: 128, pointer: null, solids: [], random: Math.random, ground: 0 };
  const free = (ms) => {
    clockBy = ms - Date.now();
    const state = D.omegaEngine.init(env, VALUES);
    D.omegaEngine.step(state, VALUES, env);
    return homeDot(state.cosmos) >= 0;
  };
  const n0 = C.cycleAt(Date.now(), MINUTES).n + 1;
  for (let n = n0; n < n0 + 60; n += 1) for (const share of [0.3, 0.4, 0.5]) {
    const ms = C.CYCLE_EPOCH + (n + share) * cycle;
    if ([-30_000, 0, 30_000, 120_000].every((d) => free(ms + d))) return ms;
  }
  throw new Error('HOME is not free to roll into');
}

(async () => {
  const giants = world.giants(world.open(150, 81)).filter((one) => one.kind === 'gas');
  const moment = chooseMoment();
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 0.8 });
    await context.addInitScript((chosen) => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify(chosen));
      window.__drawn = 0;
      const Real = window.Worker;
      window.Worker = class extends Real {
        constructor(...args) {
          super(...args);
          this.addEventListener('message', (event) => {
            if (event.data?.type === 'drawn') window.__drawn += 1;
          });
        }
      };
    }, CHOSEN);
    clockBy = moment - Date.now();
    await context.addInitScript(shiftClock, clockBy);
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));
    const words = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((n) => document.querySelector(`[data-cyclical-${n}]`)?.textContent).filter(Boolean).join(' | '));
    const scale = async () => (await words()).split(' | ')[0].split(' · ').pop();
    const key = async (name) => {
      const SETTINGS = '[data-dock-window="aquarium"]';
      if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator(`${SETTINGS} [data-backdrop-knob="${name}"]`).waitFor({ state: 'attached', timeout: 30000 });
      await page.evaluate((s) => document.querySelector(s).click(), `${SETTINGS} [data-backdrop-knob="${name}"]`);
      await page.keyboard.press('Escape');
    };
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
    if ((await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) !== 'on') await page.locator('[data-hide-window-key]').first().click({ timeout: 15000 });
    await page.mouse.move(WIDE / 2, TALL / 2);
    await sleep(3000);

    // Into HOME: the wheel over its dot, a copy of the cosmos here rolling with it.
    const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random };
    const cosmos = S.cyclicalEngine.init(env, VALUES);
    const settle = () => {
      S.cyclicalEngine.step(cosmos, VALUES, env);
      cosmos.root.cam = { ...cosmos.root.camTo };
    };
    settle();
    const dot = homeDot(cosmos);
    const rollIn = async () => {
      settle();
      const p = S.dotAt(cosmos, dot, env);
      await page.mouse.move(p.x * CELL, p.y * CELL);
      const was = await page.evaluate(() => window.__drawn);
      await page.waitForFunction((k) => window.__drawn >= k + 3, was, { polling: 30, timeout: 10000 });
      await page.mouse.wheel(0, -100);
      S.cyclicalEngine.action(cosmos, 'wheel-in', VALUES, { ...env, pointer: { ...p, down: false } });
      await sleep(60);
    };
    while (cosmos.root.camTo.z < S.ZOOM.most * 0.999) await rollIn();
    for (let k = 0; k < 5 && (await scale()) === 'COSMOS'; k += 1) {
      await rollIn();
      await sleep(2200);
    }
    await page.mouse.move(WIDE / 2, TALL / 2);
    say((await scale()) !== 'COSMOS', `into HOME: ${await words()}`);
    await sleep(1500);

    // BIG flies to a full system; FOLLOW goes round its planets in order. On until a gas giant and a ringed one are seen.
    const want = { gas: null, ring: null };
    await key('nearest');
    for (let flight = 0; flight < 8 && (want.gas === null || want.ring === null); flight += 1) {
      await key(flight === 0 ? 'big' : 'next');
      await sleep(5000);
      const said = await words();
      const here = giants.filter((one) => said.includes(one.name));
      console.log(`       at ${said}: ${here.length} gas giants (planets ${here.map((one) => `${one.p + 1}${one.ring ? ' ringed' : ''}`).join(', ')})`);
      let planet = -1;
      for (const one of here.sort((a, b) => a.p - b.p)) {
        const kind = one.ring ? 'ring' : 'gas';
        if (want[kind] !== null) continue;
        for (; planet < one.p; planet += 1) await key('follow');
        await page.waitForFunction(() => / · PLANET$/.test(document.querySelector('[data-cyclical-title]')?.textContent ?? ''), null, { polling: 200, timeout: 12000 }).catch(() => {});
        await sleep(3500);
        await page.screenshot({ path: path.join(SHOTS, `${kind}-1-arrived.png`) });
        // Rolled down as he does: the wheel over it, a roll at a time.
        await page.mouse.move(WIDE / 2, TALL / 2);
        for (let n = 0; n < 24; n += 1) {
          await page.mouse.wheel(0, -100);
          await sleep(130);
        }
        await sleep(3500);
        const file = path.join(SHOTS, `${kind}-2-bottom.png`);
        await page.screenshot({ path: file });
        const drawn = await page.evaluate(() => window.__drawn);
        await sleep(4000);
        const frames = ((await page.evaluate(() => window.__drawn)) - drawn) / 4;
        await page.screenshot({ path: path.join(SHOTS, `${kind}-3-four-seconds-on.png`) });
        want[kind] = one;
        say(frames > 5, `${one.name} planet ${one.p + 1}${one.ring ? ', ringed' : ''}: at the bottom, ${frames.toFixed(0)} pictures a second here; ${await words()}; ${path.basename(file)}`);
        // Back up and out: ESC to SKYLINE, then out to the system.
        await page.keyboard.press('Escape');
        await sleep(2500);
      }
    }
    say(want.gas !== null && want.ring !== null, `a gas giant and a ringed one seen (${want.gas?.name}, ${want.ring?.name})`);
    say(errors.length === 0, `no page errors (${errors.slice(0, 3).join(' / ')})`);
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? 'drive: ok' : `drive: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
