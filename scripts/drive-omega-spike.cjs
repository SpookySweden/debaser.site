#!/usr/bin/env node
/**
 * V4c THE SPIKE (SCALE-STRETCH.md section 22), the strip, in a real browser on mock data, true to the dealt times: HOME's
 * fated list is worked out here by the engine's own code on the page's clock, a spike chosen (the galaxy's aimed one where it
 * can be filmed: the world with the most moons), and the page opened two minutes before its strike, then watched through its
 * whole span in that one page: its red mark found and clicked (the camera follows the comet in), the comet coming, the strike,
 * the world come to by the wheel, then at the swarm, a quarter, half way, three quarters and just after its end the world
 * hovered and its words' moon count checked against the list (ten or more on the aimed spike; 0 to 2 more than before at the
 * end, a ring exactly where the list leaves one). A picture at each, and a sheet of them for the strip.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-spike.cjs
 *
 * Needs the brief ones dealt in the build it drives (`fated.ts`'s BRIEF on): until they are switched on for the site, switch
 * them on in the working copy for the run only. Nothing reaches the live database.
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-spike-out');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'omega-spike');
const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-omega-spike: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-spike.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-spike: stopped at its 30-minute limit');
  process.exit(3);
}, 30 * 60_000).unref();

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
const F = mod('fated');
const H = mod('fated-hookup');
const { CYCLICAL_DEF } = mod('def');
const K = require(path.join(OUT, 'backdrops', 'knobs.js'));
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

if (!F.BRIEF.spike) {
  console.error("drive-omega-spike: the build has the brief ones off (fated.ts's BRIEF.spike is off)");
  process.exit(2);
}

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

/** HOME as the page makes it at cycle `n`, `share` in: its fated list, and each spiked world's moons as made. */
function homeAt(n, share) {
  clockBy = C.CYCLE_EPOCH + (n + share) * CYCLE_MS - Date.now();
  const env = { w: 228, h: 128, pointer: null, solids: [], random: Math.random, ground: 0 };
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
  const state = D.omegaEngine.init(env, v);
  D.omegaEngine.step(state, v, env);
  const { matter } = state.cosmos.cycle;
  let dot = -1;
  for (let i = 0; i < matter.n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(state.cosmos.u, state.cosmos.n, matter, i) === G.HOME_SEED) dot = i;
  if (dot < 0) return null;
  D.dive(state, dot, v, env);
  for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, v, env);
  D.omegaEngine.step(state, v, env);
  const live = H.FATED_OF.get(state.galaxy);
  if (live === undefined) return null;
  const before = (e) => (live.moons.get(state.galaxy.systems[e.system].planets[e.planet]) ?? state.galaxy.systems[e.system].planets[e.planet].moons).length;
  return { list: F.cappedOf(live.all, 60), systems: state.galaxy.systems, before };
}

/** Whether HOME's dot is free to roll into at `ms`. */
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

/** The moment `u` through spike `e` of cycle `n` (ms of the clock). */
const momentOf = (n, e, u) => C.CYCLE_EPOCH + (n + e.at + (u * (e.minutes ?? 0)) / 60) * CYCLE_MS;
/** Each film: the share of the span it is about, and how long before it the page opens (ms). */
const FILMS = [{ name: 'the whole spike', u: 0, lead: 110_000 }];

/** A spike of HOME's to film: the next cycles' first whose three films can each roll into HOME; the aimed one (the most moons) first. */
function choose() {
  const first = C.cycleAt(Date.now(), 60).n + 1;
  for (let n = first; n < first + 30; n += 1) {
    const home = homeAt(n, 0.1);
    if (home === null) continue;
    const spikes = home.list.filter((e) => e.kind === 'spike' && e.at > 0.12 && e.at + (e.minutes ?? 0) / 60 < 0.97);
    spikes.sort((a, b) => F.spikeMoons(b, home.before(b), 0) - F.spikeMoons(a, home.before(a), 0));
    for (const e of spikes) {
      const free = FILMS.every((f) => [-f.lead, -f.lead / 2, 0].every((d) => homeFreeOnce(momentOf(n, e, f.u) + d)));
      if (free) return { n, e, before: home.before(e), target: F.targetWords(e, home.systems) };
    }
  }
  return null;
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

async function film(browser, pick, f) {
  const moment = momentOf(pick.n, pick.e, f.u);
  console.log(`\n${f.name.toUpperCase()}: ${new Date(moment).toISOString()}`);
  clockBy = moment - f.lead - Date.now();
  const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random };
  const cosmos = S.cyclicalEngine.init(env, VALUES);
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
  page.on('worker', (worker) =>
    worker
      .evaluate(shiftClock, clockBy)
      .then(() => worker.evaluate(() => void (globalThis.__debaserFatedSeen = {})))
      .catch(() => {}),
  );
  const seen = async () => {
    for (const worker of page.workers()) {
      const value = await worker.evaluate(() => globalThis.__debaserFatedSeen ?? null).catch(() => null);
      if (value !== null && value.spikes !== undefined) return value;
    }
    return null;
  };
  const left = () => (moment - (Date.now() + clockBy)) / 1000;
  const until = async (s) => {
    while (left() > s) await sleep(100);
  };
  const text = (selector) => page.evaluate((s) => document.querySelector(s)?.textContent ?? null, selector);
  const words = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((n) => document.querySelector(`[data-cyclical-${n}]`)?.textContent).filter(Boolean).join(' | '));
  const scale = async () => (await words()).split(' | ')[0].split(' · ').pop();
  const shot = async (name, lines) => {
    const file = path.join(SHOTS, `${String(cards.length + 1).padStart(2, '0')}-${name.replace(/[^a-z0-9]+/gi, '-')}.png`);
    await page.screenshot({ path: file });
    cards.push({ file, lines: [name.toUpperCase(), ...lines] });
    console.log(`       picture: ${path.basename(file)} (${(-left()).toFixed(1)} s after the moment)`);
  };
  const spikeSeen = async () => (await seen())?.spikes?.find((x) => x.id === pick.e.id) ?? null;
  const hover = async () => {
    const sp = await spikeSeen();
    const p = sp !== null && sp.at !== null ? { x: sp.at.x * cell, y: sp.at.y * cell } : { x: WIDE / 2, y: TALL / 2 };
    await page.mouse.move(p.x + 1, p.y + 1);
    await sleep(300);
    await page.mouse.move(p.x, p.y);
    return page
      .waitForFunction((t) => (document.querySelector('[data-cyclical-label]')?.textContent ?? '').includes(t), pick.target, { polling: 200, timeout: 5000 })
      .then(() => text('[data-cyclical-label]'))
      .catch(() => text('[data-cyclical-label]'));
  };
  let cell = CELL;
  const moonsSaid = (label) => Number((/ · (\d+) MOONS?/.exec(label ?? '') ?? [])[1] ?? Number.NaN);

  try {
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    // The page's cell (its canvas says it): the drive window's places are in the page's cells (4 at this size, not the copy's 3).
    cell = Number(await page.evaluate(() => document.querySelector('.backdrop-canvas')?.dataset.cell)) || CELL;
    console.log(`       the page's cell: ${cell}`);
    await page.mouse.move(WIDE / 2, TALL / 2);
    await sleep(3000);
    // Into HOME, the wheel over its dot (the copy here rolls with it).
    const still = () => {
      S.cyclicalEngine.step(cosmos, VALUES, env);
      cosmos.root.cam = { ...cosmos.root.camTo };
    };
    still();
    const { matter } = cosmos.cycle;
    let dot = -1;
    for (let i = 0; i < matter.n && dot < 0; i += 1) if (cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(cosmos.u, cosmos.n, matter, i) === G.HOME_SEED) dot = i;
    if (dot < 0) throw new Error('HOME is not in the cosmos at the moment chosen');
    const rollIn = async () => {
      still();
      const p = S.dotAt(cosmos, dot, env);
      await page.mouse.move(p.x * CELL, p.y * CELL);
      const was = await page.evaluate(() => window.__drawn);
      await page.waitForFunction((k) => window.__drawn >= k + 3, was, { polling: 30, timeout: 10000 });
      await page.mouse.wheel(0, -100);
      S.cyclicalEngine.action(cosmos, 'wheel-in', VALUES, { ...env, pointer: { ...p, down: false } });
      await sleep(60);
    };
    while (cosmos.root.camTo.z < S.ZOOM.most * 0.999) await rollIn();
    for (let k = 0; k < 4 && (await scale()) === 'COSMOS'; k += 1) {
      await rollIn();
      await sleep(2200);
    }
    say((await scale()) !== 'COSMOS', `into HOME: ${await words()} (${left().toFixed(0)} s before the moment)`);
    const page0 = await seen();
    say(page0 !== null && page0.spikes.some((x) => x.id === pick.e.id), `the page's own list has this spike (${pick.e.id}, ${pick.target})`);
    const e = pick.e;
    // Its red mark (CRASH MARKS X3): each mark hovered until its words name the world, then clicked: the camera flies to it
    // and follows the comet in (drive-omega-fated's way).
    await until(45);
    let red = null;
    for (const handle of await page.$$('[data-crash-mark]')) {
      const box = await handle.boundingBox();
      if (box === null) continue;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await sleep(250);
      const said = await page.evaluate(() => document.querySelector('[data-crash-words]')?.textContent ?? '');
      if (said.startsWith('FATED') && said.includes(pick.target)) {
        red = { box, said: said.replace(/\n/g, ' / ') };
        break;
      }
    }
    say(red !== null, `its red mark at the far view: ${red === null ? 'none found' : red.said}`);
    if (red !== null) await page.mouse.click(red.box.x + red.box.width / 2, red.box.y + red.box.height / 2);
    await page.mouse.move(60, TALL / 2);
    await until(20);
    await shot('the comet coming', [red?.said ?? pick.target, `${left().toFixed(0)} s before`]);
    await until(-1.2);
    await shot('struck', [pick.target]);

    // The world come to: the wheel rolled in over it (where the drive window projects it) until the visit lands on it. Landed
    // elsewhere: rolled back out and on. The marks are hidden from the pointer meanwhile (they take the wheel over them).
    const marksOff = await page.addStyleTag({ content: '.crash-mark { visibility: hidden !important; }' });
    const onScreen = (p) => p !== null && p.x > 14 && p.y > 8 && p.x < WIDE / cell - 14 && p.y < (TALL - 170) / cell;
    let rolls = 0;
    let past = 0;
    for (; rolls < 80; rolls += 1) {
      const now = await seen();
      const visit = now?.visit ?? null;
      const sp = now?.spikes?.find((x) => x.id === e.id) ?? null;
      if (visit !== null && visit.system === e.system && visit.planet === e.planet) {
        past += 1;
        if (past > 2) break;
      } else if (visit !== null && (visit.system !== e.system || visit.planet >= 0)) {
        for (let k = 0; k < 3; k += 1) {
          await page.mouse.wheel(0, 100);
          await sleep(320);
        }
        continue;
      }
      if (sp === null || !onScreen(sp.at)) {
        await page.mouse.wheel(0, 100);
        await sleep(320);
        continue;
      }
      await page.mouse.move(sp.at.x * cell, sp.at.y * cell);
      await sleep(80);
      await page.mouse.wheel(0, -100);
      await sleep(320);
    }
    await marksOff.evaluate((el) => el.remove());
    await sleep(1500);
    const there = (await seen())?.visit ?? null;
    console.log(`       rolled in ${rolls} times: ${await words()} (the visit ${JSON.stringify(there)})`);
    say(there !== null && there.system === e.system && there.planet === e.planet, `come to the struck world: ${await words()}`);
    // Back out a little, the world still followed, so its swarm of moons is in the picture round it (landed, it fills the screen).
    for (let k = 0; k < 3; k += 1) {
      const sp = await spikeSeen();
      if (sp !== null && sp.at !== null) await page.mouse.move(sp.at.x * cell, sp.at.y * cell);
      await page.mouse.wheel(0, 100);
      await sleep(400);
    }
    await sleep(1500);
    const backed = (await seen())?.visit ?? null;
    console.log(`       backed out: ${await words()} (the visit ${JSON.stringify(backed)})`);

    // At each moment of its span: the world's moons on the hover against the list's.
    const look = async (name, u) => {
      await until(-((u * (e.minutes ?? 0) * 60) + (u === 1 ? 8 : u === 0 ? 40 : 0)));
      const sp = await spikeSeen();
      const label = await hover();
      const want = sp === null ? Number.NaN : F.spikeMoons(e, pick.before, sp.u);
      const said = moonsSaid(label);
      say(sp !== null && sp.moons === want && said === want, `${name}: the world's moons are the list's (${said} said, ${sp?.moons} in the sky, ${want} from the list at ${sp === null ? '?' : (sp.u * 100).toFixed(1)}% of the span; ${pick.before} before)`);
      await shot(name, [label ?? 'no label']);
      return { said, label };
    };
    const swarm = await look('the swarm', 0);
    if (pick.aimed) say(swarm.said >= F.SPIKE_TEN, `the aimed spike: ten or more moons (${swarm.said})`);
    say(/ · \d+ OF THEM WRECKAGE · \d+ MIN LEFT/.test(swarm.label ?? ''), `its words say how many are wreckage and how long they have: ${swarm.label}`);
    await look('a quarter through', 0.25);
    await look('half way', 0.5);
    await look('three quarters', 0.75);
    const end = await look('after its end', 1);
    say(end.said - pick.before === (e.kept ?? 1) - 1 && end.said - pick.before <= 2, `after its end: ${end.said - pick.before} more moons than before (kept ${e.kept})`);
    say((end.label ?? '').includes('RINGED') === (e.ringLeft === true || pick.ringedBefore), `a ring exactly where the list leaves one (${e.ringLeft}; ${end.label})`);
  } catch (error) {
    say(false, `${f.name}: stopped: ${error && error.message ? error.message : error}`);
  }
  say(errors.length === 0, `${f.name}: no errors on the page${errors.length > 0 ? `: ${errors.join(' | ')}` : ''}`);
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
  const pick = choose();
  if (pick === null) {
    console.error('drive-omega-spike: no spike of HOME\'s can be filmed in the next 30 cycles');
    process.exit(1);
  }
  const home = homeAt(pick.n, 0.1);
  pick.aimed = F.spikeMoons(pick.e, pick.before, 0) >= F.SPIKE_TEN;
  pick.ringedBefore = home.systems[pick.e.system].planets[pick.e.planet].ring === true;
  console.log(`the spike: cycle ${pick.n}, ${(pick.e.at * 60).toFixed(2)} minutes in, ${pick.target}, ${pick.before} moons, ${pick.e.lumps} lumps, ${pick.e.kept} kept, ring ${pick.e.ringLeft}, ${(pick.e.minutes ?? 0).toFixed(1)} minutes long${pick.aimed ? ' (the aimed one)' : ''}`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars', '--use-angle=swiftshader'] });
  try {
    for (const f of FILMS) await film(browser, pick, f);
    if (cards.length > 0) {
      const file = path.join(SHOTS, 'omega-spike-sheet.png');
      await sheet(browser, file, `V4c THE SPIKE: ${pick.target}, cycle ${pick.n} (the comet, the strike, the swarm, half way, after its end)`, cards, 3, 620);
      console.log(`\nsheet: ${file}`);
    }
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? '\ndrive-omega-spike: ok' : `\ndrive-omega-spike: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-omega-spike: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
