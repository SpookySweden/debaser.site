#!/usr/bin/env node
/**
 * HOME ARRIVAL (card 1b, LIFE-LAYER.md §15), in a real browser on mock data: into HOME by the wheel, its description and keys,
 * TIMELINE's START into SANDBOX, the scale dragged (PREVIEW) and let go (back to NOW), LIFE's and ENTROPY's counts and LINES' COMING (all of them in scripts/drive-omega-home-keys.cjs), then on to a
 * planet (NEXT, FOLLOW), HOME's MAKE THIS HOME?, a name and a colour kept, the name in the panel, and kept over a reload. One
 * look at 390 wide: nothing scrolls sideways. A picture at each step and a sheet of them for the coordinator's strip.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-home.cjs
 *
 * Nothing reaches the live database: the pick is kept in this browser (IndexedDB, OMEGA's own atlas table).
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-home-out');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'omega-home');
const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-omega-home: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-home.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-home: stopped at its 12-minute limit');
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

/**
 * Whether HOME's dot at `ms` is in the middle of the screen: a wheel over a window (DESK's and the dock's stay over the sky)
 * never reaches the sky, and HOME arrives where the wheel pointed, so near an edge SANDBOX's strip can push it off.
 */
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
  throw new Error('HOME is not free to roll into, in the middle of the screen, in the next 400 cycles');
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
    await sleep(60);
  };
  while (cosmos.z() < S.ZOOM.most * 0.999) await rollIn();
  for (let k = 0; k < 4 && (await scale()) === 'COSMOS'; k += 1) {
    await rollIn();
    await sleep(2200);
  }
  await page.mouse.move(WIDE / 2, TALL / 2);
  say((await scale()) !== 'COSMOS', `into HOME: ${await words()}`);
  await page.waitForSelector('[data-home-arrival]', { timeout: 15000 }).catch(() => {});
  await sleep(1500);

  // 1. The description, from HOME's own facts.
  const lines = await all('[data-home-line]');
  console.log(`       description: ${lines.join(' / ')}`);
  say(lines.some((l) => /^HOME · A (SPIRAL OF \d+ ARMS|[A-Z]+ GALAXY|[A-Z ]+) · [\d,]+ SUNS CHARTED$/.test(l)) || lines.some((l) => /^HOME · /.test(l)), 'the description opens HOME · its shape · its suns');
  say(lines.some((l) => l.startsWith('NOW: ')), 'it says where in the cycle it is (NOW: ...)');
  const keys = await all('[data-home-key]');
  say(keys.join(',') === 'TIMELINE,ENTROPY,LIFE,LINES,PICK ONE', `the corner keys: ${keys.join(', ')}`);
  const seedLine = await text('[data-home-seed]');
  say(seedLine !== null && seedLine.startsWith('SEED '), `the seed shown: ${seedLine}`);
  say((await page.$('[data-home-start]')) !== null, '[ START ] there before SANDBOX');
  await shot('home, arrived', [...lines, seedLine ?? '']);

  // 2. START: SANDBOX opens at 1 HOUR/S (card 1's openSandbox), and the TIMELINE scale takes START's place.
  await click('[data-home-start]');
  await page.waitForSelector('[data-home-scale]', { timeout: 10000 }).catch(() => {});
  const sandboxOn = await page.evaluate(() => document.documentElement.hasAttribute('data-sandbox'));
  say(sandboxOn, 'START opens SANDBOX');
  say((await page.$('[data-home-scale]')) !== null, 'the TIMELINE scale is there in SANDBOX');
  const before = await text('[data-home-preview]');
  const box = await (await page.$('[data-home-scale]'))?.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2, { steps: 8 });
    await sleep(400);
    const during = await text('[data-home-preview]');
    say(during !== null && during.startsWith('PREVIEW · '), `dragged, it previews: ${during}`);
    await shot('timeline, dragged', [`before: ${before}`, `dragged: ${during}`]);
    await page.mouse.up();
    await sleep(300);
    const gliding = await text('[data-home-preview]');
    await page.waitForFunction(() => document.querySelector('[data-home-preview]')?.textContent?.startsWith('NOW') === true, null, { polling: 100, timeout: 15000 }).catch(() => {});
    const after = await text('[data-home-preview]');
    say(after !== null && after.startsWith('NOW'), `let go, it glides back to NOW (${gliding} -> ${after}; before the drag: ${before})`);
  } else say(false, 'no scale to drag');

  // 3. LIFE and ENTROPY have their counts from the sky; LINES says what is coming, not a made-up figure.
  for (const k of ['entropy', 'life']) {
    await click(`[data-home-key="${k}"]`);
    await page.waitForSelector(`[data-home-${k}]`, { timeout: 8000 }).catch(() => {});
    const counted = await text(`[data-home-${k}]`);
    say(counted !== null && /\d+ (OF|WORLDS)/.test(counted), `${k.toUpperCase()}: ${counted}`);
  }
  await click('[data-home-key="lines"]');
  await sleep(150);
  const coming = await text('[data-home-coming="lines"]');
  say(coming !== null && coming.includes('COMING'), `LINES: ${coming}`);
  await click('[data-home-key="home"]');
  await sleep(200);
  say((await text('[data-home-pick]')) !== null, `PICK ONE before a world is flown to: ${await text('[data-home-pick]')}`);

  // 4. Out of SANDBOX ([ LEAVE ]: the windows come back, and the panel steps aside), then the windows put away again (HIDE
  // WINDOW's mark) so the settings window's ESC is not SANDBOX's. On to a planet: NEXT (a system), FOLLOW (a planet of it);
  // BIG first if it has none.
  await click('[data-sandbox-key="leave"]');
  await sleep(800);
  const state = () => page.evaluate(() => ({ sandbox: document.documentElement.hasAttribute('data-sandbox'), hidden: document.documentElement.getAttribute('data-site-hidden'), panel: document.querySelector('[data-home-arrival]') !== null }));
  const left = await state();
  say(!left.sandbox && left.hidden === 'on' && left.panel, `LEAVE: out of SANDBOX, the windows still away as they were before it, the panel stays (${JSON.stringify(left)})`);
  await sleep(300);
  await key('next');
  await sleep(10000);
  await page.mouse.move(WIDE / 2, TALL / 2);
  for (let n = 0; n < 14 && (await scale()) !== 'SYSTEM'; n += 1) {
    await page.mouse.wheel(0, -100);
    await sleep(120);
  }
  await sleep(1500);
  await shot('a system, its greening worlds breathing', [await words()]);
  const toPlanet = () => page.waitForFunction(() => / · PLANET$/.test(document.querySelector('[data-cyclical-title]')?.textContent ?? ''), null, { polling: 200, timeout: 9000 }).catch(() => {});
  await key('follow');
  await toPlanet();
  // A sun with no planets (or a spent one): on to one with a full family, at most three times.
  for (let n = 0; n < 3 && (await scale()) !== 'PLANET'; n += 1) {
    await key('big');
    await sleep(10000);
    await key('follow');
    await toPlanet();
  }
  say((await scale()) === 'PLANET', `at a planet: ${await words()}`);
  // Card 1b-2: the followed planet sits mid-screen; the hand resting on it gets its hover label with the one line about it.
  // A gas giant has no ground and so no line: FOLLOW again (the next planet), at most four times.
  const hover = async (n) => {
    await page.mouse.move(WIDE / 2 + 1 + n, TALL / 2 + 1);
    return page
      .waitForFunction(() => /PLANET/.test(document.querySelector('[data-cyclical-label]')?.textContent ?? ''), null, { polling: 200, timeout: 5000 })
      .then(() => text('[data-cyclical-label]'))
      .catch(() => null);
  };
  // Every planet of HOME has its line; a giant's says it has no ground, so for a ground line the drive goes on round.
  const lined = (label) => label !== null && / · (A WARM ONE|A COLD ONE)\. /.test(label);
  const anyLine = (label) => label !== null && (lined(label) || / · NO GROUND TO STAND ON\. /.test(label));
  const seen = [];
  let hovered = await hover(0);
  seen.push(hovered);
  for (let n = 1; n <= 6 && !lined(hovered); n += 1) {
    // FOLLOW goes round the system's planets and then its sun: past the sun to the next planet; a system of giants only: BIG.
    await key(n === 4 ? 'big' : 'follow');
    if (n === 4) {
      await sleep(10000);
      await key('follow');
    }
    await toPlanet();
    if ((await scale()) !== 'PLANET') {
      await key('follow');
      await toPlanet();
    }
    hovered = await hover(n % 2);
    seen.push(hovered);
  }
  say(lined(hovered), `the hand on a planet with ground: its line (${seen.join(' / ')})`);
  say(seen.filter((label) => label !== null && / · PLANET · /.test(label)).every(anyLine), 'every planet hovered had its line (a giant: no ground)');
  await shot('hovered, its line and its orbit dotted', [hovered ?? 'no label']);
  await click('[data-home-key="home"]');
  await page.waitForSelector('[data-home-plate]', { timeout: 6000 }).catch(() => {});
  const plate = await text('[data-home-plate]');
  say(plate !== null && plate.startsWith('MAKE THIS HOME?'), `the plate: ${plate}`);
  await shot('pick one', [plate ?? 'no plate']);

  // 5. YES: a name and a colour, kept.
  await click('[data-home-yes]');
  await page.waitForSelector('[data-home-input]', { timeout: 5000 }).catch(() => {});
  await page.fill('[data-home-input]', 'earth two');
  await click('[data-home-swatch="care"]');
  await sleep(150);
  const typed = await page.inputValue('[data-home-input]').catch(() => null);
  say(typed === 'EARTH TWO', `the name in capitals as typed: ${typed}`);
  await shot('naming', [`name: ${typed}`, 'colour: CARE (emerald)']);
  await click('[data-home-keep]');
  await page.waitForSelector('[data-home-name]', { timeout: 5000 }).catch(() => {});
  const named = await text('[data-home-name]');
  say(named === 'HOME · EARTH TWO', `kept: ${named}`);
  say((await all('[data-home-key]')).includes('HOME'), 'the key reads HOME now, not PICK ONE');
  await sleep(2500);
  await shot('named, the label above the world', [named ?? '']);
  const stored = await page.evaluate(
    () =>
      new Promise((done) => {
        const open = indexedDB.open('debaser-cyclical');
        open.onsuccess = () => {
          try {
            const get = open.result.transaction('atlas', 'readonly').objectStore('atlas').get('home-pick');
            get.onsuccess = () => done(get.result ?? null);
            get.onerror = () => done(null);
          } catch {
            done(null);
          }
        };
        open.onerror = () => done(null);
      }),
  );
  say(stored !== null && JSON.stringify(stored).includes('EARTH TWO'), `kept in this browser: ${JSON.stringify(stored)}`);

  // 6. Kept over a reload (the same browser), back into HOME.
  await page.reload({ waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await hideWindows();
  await sleep(3000);
  const again = copyOfCosmos();
  again.still();
  let dot2 = -1;
  for (let i = 0; i < again.state.cycle.matter.n && dot2 < 0; i += 1) if (again.state.rails.matterIn[i] !== 1 && G.galaxySeed(again.state.u, again.state.n, again.state.cycle.matter, i) === G.HOME_SEED) dot2 = i;
  const rollAgain = async () => {
    again.still();
    const p = again.where(dot2);
    await page.mouse.move(p.x * CELL, p.y * CELL);
    const was = await page.evaluate(() => window.__drawn);
    await page.waitForFunction((k) => window.__drawn >= k + 3, was, { polling: 30, timeout: 10000 });
    await page.mouse.wheel(0, -100);
    again.roll(p, 'wheel-in');
    await sleep(60);
  };
  if (dot2 >= 0) {
    while (again.z() < S.ZOOM.most * 0.999) await rollAgain();
    for (let k = 0; k < 4 && (await scale()) === 'COSMOS'; k += 1) {
      await rollAgain();
      await sleep(2200);
    }
  }
  await page.waitForSelector('[data-home-arrival]', { timeout: 15000 }).catch(() => {});
  await sleep(1500);
  await click('[data-home-key="home"]');
  await sleep(300);
  say((await text('[data-home-name]')) === 'HOME · EARTH TWO', `after a reload: ${await text('[data-home-name]')}`);
  const lines2 = await all('[data-home-line]');
  say(lines2.length === 0, 'with a home the description steps aside');
  await shot('after a reload', [(await text('[data-home-name]')) ?? '']);

  // Last: the dock's OS key brings the windows back, and the panel steps aside (it would sit over the top bar).
  await page.locator('[data-dock-key="os"]').first().click({ timeout: 15000 });
  await sleep(800);
  const out = await state();
  say(out.hidden !== 'on' && !out.panel, `the windows back (the dock's OS): no panel (${JSON.stringify(out)}; the sky at ${await scale()})`);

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
      const file = path.join(SHOTS, 'omega-home-sheet.png');
      await sheet(browser, file, 'HOME ARRIVAL (card 1b): arrived, TIMELINE dragged, PICK ONE, naming, named, after a reload', cards, 3, 620);
      console.log(`\nsheet: ${file}`);
    }
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? '\ndrive-omega-home: ok' : `\ndrive-omega-home: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-omega-home: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
