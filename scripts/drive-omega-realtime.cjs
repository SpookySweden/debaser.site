#!/usr/bin/env node
/**
 * OMEGA'S SLOW STEPS (Luke, 2026-12-22: "it should slow down to near real time if so chosen"), in a real browser on mock data:
 * into HOME and down to a planet, SANDBOX, then 1 HOUR/S, 1 MINUTE/S and REAL TIME by the slider and the arrow keys (the
 * words, RUNNING, the corner's time scale), the planet and its ground watched at each, a scene saved at REAL TIME and loaded
 * back, a crash mark's words if one is in view, and [ NOW ]. One look at 390 wide: nothing scrolls sideways.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-realtime.cjs
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-realtime-out');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'omega-realtime');
const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-omega-realtime: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-realtime.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-realtime: stopped at its 12-minute limit');
  process.exit(3);
}, 12 * 60_000).unref();

fs.mkdirSync(SHOTS, { recursive: true });
execFileSync(
  process.execPath,
  [
    path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts',
    '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node',
  ],
  { cwd: ROOT, stdio: 'inherit' },
);
const mod = (file) => require(path.join(OUT, 'backdrops', 'cyclical', `${file}.js`));
const S = mod('sim');
const C = mod('cycle');
const D = mod('dive');
const G = mod('galaxies');
const { CYCLICAL_DEF } = mod('def');
const K = require(path.join(OUT, 'backdrops', 'knobs.js'));
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const VALUES = { ...CYCLICAL_DEF.defaults, detail: 'high' };
const CELL = 3;
const [WIDE, TALL] = [1920, 1080];
const CYCLE_MS = 60 * 60_000;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
let clockBy = 0;
S.CYCLICAL_CLOCK.now = () => Date.now() + clockBy;

let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};

/** Whether HOME's dot is there to roll into at `ms` (at some moments it is inside another). */
function homeFreeOnce(ms) {
  clockBy = ms - Date.now();
  const env = { w: 228, h: 128, pointer: null, solids: [], random: Math.random, ground: 0 };
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
  const state = D.omegaEngine.init(env, v);
  D.omegaEngine.step(state, v, env);
  const { matter } = state.cosmos.cycle;
  for (let i = 0; i < matter.n; i += 1) if (state.cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(state.cosmos.u, state.cosmos.n, matter, i) === G.HOME_SEED) return true;
  return false;
}

/** Whether HOME's dot at `ms` is in the middle of the screen: DESK and the dock stay over the sky and take the wheel. */
function homeInMiddle(ms) {
  clockBy = ms - Date.now();
  const cosmos = copyOfCosmos();
  cosmos.still();
  const { matter } = cosmos.state.cycle;
  for (let i = 0; i < matter.n; i += 1) {
    if (cosmos.state.rails.matterIn[i] === 1 || G.galaxySeed(cosmos.state.u, cosmos.state.n, matter, i) !== G.HOME_SEED) continue;
    const p = cosmos.where(i);
    return p.x * CELL >= 0.25 * WIDE && p.x * CELL <= 0.75 * WIDE && p.y * CELL >= 0.31 * TALL && p.y * CELL <= 0.72 * TALL;
  }
  return false;
}

/** A moment HOME is free from a minute before it to three after, its dot in the middle, from the next cycle on, 30 to 60% in. */
function chooseMoment() {
  const n0 = C.cycleAt(Date.now(), 60).n + 1;
  for (let n = n0; n < n0 + 400; n += 1) {
    for (const share of [0.3, 0.4, 0.5, 0.6]) {
      const ms = C.CYCLE_EPOCH + (n + share) * CYCLE_MS;
      if ([-60_000, 0, 60_000, 180_000].every((d) => homeFreeOnce(ms + d)) && [0, 30_000].every((d) => homeInMiddle(ms + d))) return ms;
    }
  }
  throw new Error('HOME is not free to roll into in the next 40 cycles');
}

/** The cosmos as the page has it at the clock now set: the engine's own code, the same rolls. */
function copyOfCosmos() {
  const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random };
  const state = S.cyclicalEngine.init(env, VALUES);
  return {
    state,
    still() {
      S.cyclicalEngine.step(state, VALUES, env);
      state.root.cam = { ...state.root.camTo };
    },
    where: (i) => S.dotAt(state, i, env),
    z: () => state.root.camTo.z,
    roll: (p, action) => S.cyclicalEngine.action(state, action, VALUES, { ...env, pointer: { ...p, down: false } }),
  };
}

function overhear() {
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
}

const cards = [];

async function drive(browser, moment) {
  clockBy = moment - Date.now();
  const cosmos = copyOfCosmos();
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high' }));
  });
  await context.addInitScript(shiftClock, clockBy);
  await context.addInitScript(overhear);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));

  const text = (selector) => page.evaluate((s) => document.querySelector(s)?.textContent ?? null, selector);
  const all = (selector) => page.evaluate((s) => [...document.querySelectorAll(s)].map((el) => el.textContent), selector);
  const words = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((n) => document.querySelector(`[data-cyclical-${n}]`)?.textContent).filter(Boolean).join(' | '));
  const scale = async () => (await words()).split(' | ')[0].split(' · ').pop();
  const shot = async (name, lines) => {
    const file = path.join(SHOTS, `${String(cards.length + 1).padStart(2, '0')}-${name}.png`);
    await page.screenshot({ path: file });
    cards.push({ file, lines: [name.toUpperCase(), ...lines] });
    console.log(`       picture: ${path.basename(file)}`);
  };
  /** HIDE WINDOW, pressed as he would (it is kept in this browser, so after a reload they stay away). */
  const hideWindows = async () => {
    if ((await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) === 'on') return;
    await page.locator('[data-hide-window-key]').first().click({ timeout: 15000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-site-hidden') === 'on', null, { timeout: 5000 });
  };
  const click = (selector) => page.evaluate((s) => document.querySelector(s)?.click(), selector);
  const key = async (name) => {
    // A key in the settings window, pressed as he would: open it, press, shut it (drive-omega-journey's way).
    const SETTINGS = '[data-dock-window="aquarium"]';
    if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(`${SETTINGS} [data-backdrop-knob="${name}"]`).waitFor({ state: 'attached', timeout: 30000 });
    await page.evaluate((s) => document.querySelector(s).click(), `${SETTINGS} [data-backdrop-knob="${name}"]`);
    await page.keyboard.press('Escape');
  };

  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await hideWindows();
  await page.mouse.move(WIDE / 2, TALL / 2);
  await sleep(3000);
  say((await page.$('[data-home-arrival]')) === null, 'out in the cosmos: no HOME panel');

  // Into HOME, the wheel over its dot (the copy here rolls with it).
  cosmos.still();
  const { matter } = cosmos.state.cycle;
  let dot = -1;
  for (let i = 0; i < matter.n && dot < 0; i += 1) if (cosmos.state.rails.matterIn[i] !== 1 && G.galaxySeed(cosmos.state.u, cosmos.state.n, matter, i) === G.HOME_SEED) dot = i;
  if (dot < 0) throw new Error('HOME is not in the cosmos at the moment chosen');
  const rollIn = async () => {
    cosmos.still();
    const p = cosmos.where(dot);
    await page.mouse.move(p.x * CELL, p.y * CELL);
    const was = await page.evaluate(() => window.__drawn);
    await page.waitForFunction((k) => window.__drawn >= k + 3, was, { polling: 30, timeout: 10000 });
    await page.mouse.wheel(0, -100);
    cosmos.roll(p, 'wheel-in');
    await sleep(400);
  };
  while (cosmos.z() < S.ZOOM.most * 0.999) await rollIn();
  for (let k = 0; k < 12 && (await scale()) === 'COSMOS'; k += 1) {
    await rollIn();
    await sleep(2200);
  }
  await page.mouse.move(WIDE / 2, TALL / 2);
  say((await scale()) !== 'COSMOS', `into HOME: ${await words()}`);
  await page.waitForSelector('[data-home-arrival]', { timeout: 15000 }).catch(() => {});
  await sleep(1500);


  // Down to a planet of HOME before SANDBOX (its ESC is the settings window's too).
  await key('next');
  await sleep(10000);
  await page.mouse.move(WIDE / 2, TALL / 2);
  for (let n = 0; n < 14 && (await scale()) !== 'SYSTEM'; n += 1) {
    await page.mouse.wheel(0, -100);
    await sleep(120);
  }
  await sleep(1500);
  const toPlanet = () => page.waitForFunction(() => / · PLANET$/.test(document.querySelector('[data-cyclical-title]')?.textContent ?? ''), null, { polling: 200, timeout: 9000 }).catch(() => {});
  await key('follow');
  await toPlanet();
  for (let n = 0; n < 3 && (await scale()) !== 'PLANET'; n += 1) {
    await key('big');
    await sleep(10000);
    await key('follow');
    await toPlanet();
  }
  say((await scale()) === 'PLANET', `at a planet: ${await words()}`);

  const SETTINGS = '[data-dock-window="aquarium"]';
  if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
  await page.locator(`${SETTINGS} [data-backdrop-knob="sandbox"]`).click();
  await page.waitForSelector('[data-sandbox-strip]', { timeout: 15000 });
  const slider = page.locator('[data-sandbox-pace]');
  const rung = (pace) => String(Number(Math.log10(pace).toFixed(4)));
  const strip = async () => ({
    asked: await text('[data-sandbox-speed]'),
    running: await text('[data-sandbox-running]'),
    corner: await text('[data-time-scale]'),
    behind: await text('[data-sandbox-behind]'),
  });
  /** How much of the middle of the sky changes in `ms`: the share of its pixels that differ. */
  const changes = async (ms) => {
    const sharp = require('sharp');
    const clip = { x: WIDE / 2 - 200, y: TALL / 2 - 200, width: 400, height: 400 };
    const grab = async () => sharp(await page.screenshot({ clip })).raw().toBuffer();
    const a = await grab();
    await sleep(ms);
    const b = await grab();
    let differ = 0;
    for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) differ += 1;
    return differ / (a.length / 3);
  };
  const STEPS = [
    { pace: 3600, word: '1 HOUR/S', corner: /1 S = 1 HOUR/, name: 'an-hour' },
    { pace: 60, word: '1 MINUTE/S', corner: /1 S = 1 MIN/, name: 'a-minute' },
    { pace: 1, word: 'REAL TIME', corner: /REAL TIME/, name: 'real-time' },
  ];
  const watched = {};
  for (const step of STEPS) {
    await slider.fill(rung(step.pace));
    await sleep(5000);
    const now = await strip();
    say(now.asked === step.word, `ASKED ${now.asked}`);
    say(/^RUNNING (REAL TIME|[\d.,]+ (SECONDS?|MINUTES?|HOURS?)\/S)$/.test(now.running ?? ''), `${now.running}`);
    say(step.corner.test(now.corner ?? ''), `the corner: ${now.corner}`);
    watched[step.name] = [await changes(4000), await changes(4000)];
    await shot(`planet ${step.name}`, [`${now.asked} · ${now.running} · ${now.corner}`, now.behind ?? '']);
  }
  console.log(`       share of the middle of the sky changing in 4 s: ${JSON.stringify(watched)}`);

  // The arrow keys go rung to rung, down to the bottom and no further.
  await slider.fill(rung(3600));
  await slider.focus();
  await page.keyboard.press('ArrowLeft');
  await sleep(300);
  const one = (await strip()).asked;
  await page.keyboard.press('ArrowLeft');
  await sleep(300);
  const two = (await strip()).asked;
  await page.keyboard.press('ArrowLeft');
  await sleep(300);
  const three = (await strip()).asked;
  say(one === '1 MINUTE/S' && two === 'REAL TIME' && three === 'REAL TIME', `arrow keys: ${one}, ${two}, ${three}`);

  // A crash mark's words at REAL TIME, when one is in view.
  const mark = page.locator('[data-crash-mark]').first();
  if ((await mark.count()) > 0) {
    await mark.hover({ force: true }).catch(() => {});
    await sleep(500);
    console.log(`       a crash mark at REAL TIME: ${await text('[data-crash-words]')}`);
  } else console.log('       no crash mark in view');

  // The ground: on down with the wheel, at REAL TIME.
  await page.mouse.move(WIDE / 2, TALL / 2);
  for (let n = 0; n < 40; n += 1) {
    await page.mouse.wheel(0, -100);
    await sleep(150);
  }
  await sleep(6000);
  const ground = [await changes(4000), await changes(4000)];
  const stood = await strip();
  console.log(`       on the ground at REAL TIME, changing in 4 s: ${JSON.stringify(ground)}`);
  say(/^RUNNING REAL TIME$/.test(stood.running ?? '') && /REAL TIME/.test(stood.corner ?? ''), `on the ground: ${stood.running}, the corner ${stood.corner}`);
  await shot('ground real-time', [(await strip()).asked ?? '', await words()]);
  await slider.fill(rung(3600));
  await sleep(5000);
  console.log(`       on the ground at 1 HOUR/S, changing in 4 s: ${JSON.stringify([await changes(4000), await changes(4000)])}`);
  await shot('ground an-hour', [(await strip()).asked ?? '', await words()]);
  // Back off the ground.
  await page.mouse.move(WIDE / 2, TALL / 2);
  for (let n = 0; n < 12; n += 1) {
    await page.mouse.wheel(0, 100);
    await sleep(150);
  }
  await sleep(3000);

  // A scene saved at REAL TIME comes back at REAL TIME.
  await slider.fill(rung(1));
  await click('[data-sandbox-key="scenes"]');
  await page.fill('[data-scene-name]', 'slow');
  await click('[data-sandbox-key="scene-save"]');
  await page.waitForFunction(() => /^SAVED /.test(document.querySelector('[data-scene-word]')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => {});
  await slider.fill(rung(86400));
  await sleep(500);
  const between = (await strip()).asked;
  console.log(`       the scene: ${await text('[data-scene-word]')}; kept: ${JSON.stringify(await page.evaluate(() => new Promise((done) => {
    const open = indexedDB.open('debaser-cyclical-scenes');
    open.onerror = () => done('no database');
    open.onsuccess = () => {
      try {
        const all = open.result.transaction('scenes', 'readonly').objectStore('scenes').getAll();
        all.onsuccess = () => done(all.result.map((raw) => (typeof raw === 'string' ? raw : JSON.stringify(raw)).match(/"clock":\{[^}]*\}/)?.[0]));
        all.onerror = () => done('unreadable');
      } catch (error) {
        done(String(error));
      }
    };
  })))}`);
  await click('[data-sandbox-key="scene-load"]');
  await sleep(2500);
  const back = (await strip()).asked;
  console.log(`       after loading: ${await text('[data-scene-word]')}`);
  say(between === '1 DAY/S' && back === 'REAL TIME', `a scene saved at REAL TIME, from ${between} loaded: ${back}`);
  await click('[data-sandbox-key="scenes"]');

  await click('[data-sandbox-key="now"]');
  await sleep(3500);
  const home = await strip();
  say(home.asked === 'THE SHARED MOMENT' && home.behind === 'LIVE', `[ NOW ]: ${home.asked}, ${home.behind}`);
  await shot('back to now', [`${home.asked} · ${home.behind}`]);
  say(errors.length === 0, `no errors on the page${errors.length > 0 ? `: ${errors.join(' | ')}` : ''}`);
  await context.close();
}

/** One look at 390 wide: nothing scrolls sideways (the panel is not shown under 640). */
async function narrow(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'));
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await sleep(3000);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  say(wide <= 390, `390 wide: the page is ${wide} wide, nothing scrolls sideways`);
  await context.close();
}

async function sheet(browser, file, title, list, cols, each) {
  const context = await browser.newContext({ viewport: { width: cols * (each + 16) + 32, height: 400 } });
  const page = await context.newPage();
  const safe = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const html = list
    .map((c) => `<div style="width:${each}px"><img style="width:${each}px;display:block" src="data:image/png;base64,${fs.readFileSync(c.file).toString('base64')}"><div>${c.lines.map(safe).join('<br>')}</div></div>`)
    .join('');
  await page.setContent(`<body style="margin:16px;background:#222;color:#eee;font:13px/1.35 monospace"><h2 style="margin:0 0 12px">${safe(title)}</h2><div style="display:flex;flex-wrap:wrap;gap:16px">${html}</div></body>`, { waitUntil: 'load' });
  await page.screenshot({ path: file, fullPage: true });
  await context.close();
}

(async () => {
  const moment = chooseMoment();
  console.log(`the moment: ${new Date(moment).toISOString()} (cycle ${C.cycleAt(moment, 60).n}, ${(C.cycleAt(moment, 60).f * 100).toFixed(0)}% in)`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  try {
    try {
      await drive(browser, moment);
    } catch (error) {
      say(false, `stopped: ${error && error.message ? error.message : error}`);
    }
    await narrow(browser);
    if (cards.length > 0) {
      const file = path.join(SHOTS, 'omega-realtime-sheet.png');
      await sheet(browser, file, 'REAL TIME: an hour, a minute and a second a second, the ground, and NOW', cards, 3, 620);
      console.log(`\nsheet: ${file}`);
    }
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? '\ndrive-omega-realtime: ok' : `\ndrive-omega-realtime: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-omega-realtime: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
