#!/usr/bin/env node
/*
 * SPACE SOUND on CYCLICAL OMEGA, in a real browser (coordinator-1218, 2026-12-18: "Luke will turn SPACE SOUND on and expect it
 * to work"). The page player (`app/components/backdrops/SkySound.tsx`) is the one part the node checks cannot reach.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-spacesound.cjs [--fly 30]
 *
 * For a local dev server on mock data only (`Temp/run-mock-drive.cjs` starts one). It signs nobody in and nothing may reach
 * the live database. Held:
 *   1. The knob at 0 (as it comes), dived into a galaxy: no mark, no sound engine made, no source started.
 *   2. The knob turned up by script (not a press): the mark is there, waiting; still no engine, no source.
 *   3. One real key press (trusted): the engine is made (one), the voices start and something is heard in the gas.
 *   4. Flown through the galaxy: the meters (SPACE WASH / HISS / SHIMMER) differ between places, and so does the loudness
 *      the player reports: a cloud is louder in wash than a gap, a gap holds hiss.
 *   5. The knob back to 0: the mark is gone and every started source is stopped (the shared engine stays, by design).
 *   6. Up again, then OMEGA left for TILE: the mark is gone and every source is stopped.
 *   No page error and no console error all along.
 */
'use strict';
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3217';
const FLY = args.includes('--fly') ? Number(args[args.indexOf('--fly') + 1]) : 40;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const WINDOW = '[data-dock-window="aquarium"]';
const PREFS = '[data-dock-window="preferences"]';
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

// The page and the sky's thread see the clock moved to a moment when the cosmic web stands (galaxies to dive into), as
// scripts/drive-starfieldplus.cjs does for SKY SOUND ON OMEGA.
const shiftClock = (at) => {
  const real = Date.now.bind(Date);
  const by = at - real();
  Date.now = () => real() + by;
};
function webbedMoment() {
  const { execFileSync } = require('node:child_process');
  const OUT = join('Temp', 'omega-spacesound-drive-out');
  execFileSync(process.execPath, [join('node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/cycle.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck'], { stdio: 'inherit' });
  const C = require(join(process.cwd(), OUT, 'cycle.js'));
  return C.CYCLE_EPOCH + (C.cycleAt(Date.now(), 60).n + 1.3) * 60 * 60_000;
}

function seed({ preferences }) {
  // The page opens on OMEGA with every knob as it comes (the stamp says these are today's defaults).
  localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
  localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 2 }));
  if (preferences) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ratio = w / h;
    const bucket = ratio < 1.45 ? 'tall' : ratio < 1.95 ? 'standard' : 'wide';
    const layouts = { [bucket]: { screen: { w, h }, windows: { preferences: { rect: { x: w - 392, y: 60, w: 384, h: 620 }, group: null, open: true, restore: null } }, order: ['preferences'] } };
    localStorage.setItem('debaser.windows.guest.v1', JSON.stringify(layouts));
  }
}

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    // Counts: every sound engine made, every source started and stopped.
    await context.addInitScript(() => {
      window.__audio = { contexts: 0, started: 0, stopped: 0 };
      const Made = window.AudioContext;
      if (typeof Made === 'function') {
        window.AudioContext = class extends Made {
          constructor(...a) {
            super(...a);
            window.__audio.contexts += 1;
          }
        };
      }
      const start = AudioBufferSourceNode.prototype.start;
      const stop = AudioBufferSourceNode.prototype.stop;
      AudioBufferSourceNode.prototype.start = function (...a) {
        window.__audio.started += 1;
        return start.apply(this, a);
      };
      AudioBufferSourceNode.prototype.stop = function (...a) {
        window.__audio.stopped += 1;
        return stop.apply(this, a);
      };
      // The page counts as pressed only once a real (trusted) key or click has reached it, as a visitor's browser says.
      let real = false;
      const mark = (event) => {
        if (event.isTrusted) real = true;
      };
      window.addEventListener('pointerdown', mark, true);
      window.addEventListener('keydown', mark, true);
      Object.defineProperty(Navigator.prototype, 'userActivation', { configurable: true, get: () => ({ hasBeenActive: real, isActive: real }) });
    });
    const webbed = webbedMoment();
    await context.addInitScript(shiftClock, webbed);
    context.on('page', (opened) => opened.on('worker', (worker) => worker.evaluate(shiftClock, webbed).catch(() => {})));
    await context.addInitScript(seed, { preferences: true });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(`pageerror: ${String(error).slice(0, 200)}`));
    page.on('console', (message) => {
      if (message.type() !== 'error') return;
      const text = message.text();
      // The live database is walled off on purpose: its refused requests are not the page's errors.
      if (/Failed to load resource|ERR_FAILED|net::|supabase|api\.debaser/i.test(text)) return;
      errors.push(`console: ${text.slice(0, 200)}`);
    });
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    await sleep(2500);

    const audio = () => page.evaluate(() => ({ ...window.__audio }));
    const mark = () =>
      page.evaluate(() => {
        const el = document.querySelector('[data-sky-sound]');
        return el === null ? null : { state: el.dataset.skySound, level: Number(el.dataset.skySoundLevel), nodes: el.dataset.skySoundNodes };
      });
    const scriptKey = (key) => page.evaluate((k) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })), key);
    const scriptClick = (selector) => page.evaluate((sel) => document.querySelector(sel).click(), selector);
    const openWindow = async () => {
      if ((await page.locator(WINDOW).count()) === 0) await scriptClick('[data-backdrop-key]');
      await page.locator(WINDOW).waitFor({ timeout: 30000 });
      await sleep(600);
    };
    const closeWindow = async () => {
      await scriptKey('Escape');
      await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 10000 });
      await sleep(300);
    };
    /** The meters as the window shows them, and what the player says at the same moment. */
    const reading = async () => {
      await openWindow();
      await sleep(1000);
      const text = (await page.locator(`${WINDOW} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' ');
      const heard = await mark();
      await closeWindow();
      const of = (label) => Number((text.match(new RegExp(`${label}\\s+(\\d+)`)) ?? [0, NaN])[1]);
      return { text, wash: of('SPACE WASH'), hiss: of('SPACE HISS'), shimmer: of('SPACE SHIMMER'), systems: /SYSTEMS IN VIEW/.test(text), heard };
    };
    const setKnob = async (id, value) => {
      await openWindow();
      const knob = page.locator(`${WINDOW} [data-backdrop-knob="${id}"]`);
      await knob.waitFor({ timeout: 10000 });
      await knob.fill(String(value));
      await sleep(600);
      await closeWindow();
    };

    // 1. The knob as it comes: 0. Dived into a galaxy by script keys.
    console.log('SPACE SOUND IN THE BROWSER (OMEGA, mock data)');
    for (let n = 0; n < 14; n += 1) {
      await scriptKey('=');
      await sleep(80);
    }
    await sleep(1500);
    // Nothing yet for the player to say: the knob is 0.
    let now = await reading();
    for (let tries = 0; tries < 14 && !now.systems; tries += 1) {
      await scriptKey('ArrowLeft');
      await sleep(300);
      await scriptKey('=');
      await sleep(1800);
      now = await reading();
      console.log(`  ..  dive try ${tries}: ${now.text.slice(0, 400)}`);
    }
    if (!now.systems) await page.screenshot({ path: join('Temp', 'omega-spacesound-no-galaxy.png') });
    assert.ok(now.systems, `dived into a galaxy by script (${now.text})`);
    assert.equal(await mark(), null, 'SPACE SOUND at 0: no mark on the page at all');
    assert.deepEqual(await audio(), { contexts: 0, started: 0, stopped: 0 }, 'SPACE SOUND at 0: no sound engine made, no source started');
    pass('knob 0 (as it comes), inside a galaxy: no mark, no engine, no source');

    // 2. Turned up by script: the mark is there and waits for a real press.
    await setKnob('spacesound', 80);
    await sleep(1500);
    const waiting = await mark();
    assert.ok(waiting !== null, 'SPACE SOUND up: the mark is on the page');
    assert.ok(['waiting', 'quiet'].includes(waiting.state), `before any real press the player waits (${JSON.stringify(waiting)})`);
    assert.deepEqual(await audio(), { contexts: 0, started: 0, stopped: 0 }, 'no engine made and no source started before a real press');
    pass(`knob up by script, no press yet: mark is "${waiting.state}", no engine, no source`);

    // 3. One real key: the engine comes, once.
    await page.keyboard.press('Shift');
    let heard = null;
    for (let tries = 0; tries < 20; tries += 1) {
      await sleep(500);
      heard = await mark();
      if (heard !== null && heard.state === 'playing') break;
    }
    const afterPress = await audio();
    assert.equal(afterPress.contexts, 1, `one sound engine after the real press (${JSON.stringify(afterPress)})`);
    pass(`one real press: one engine, the player says "${heard?.state}" (${JSON.stringify(afterPress)})`);

    // 4. Flown through the galaxy: the meters and the loudness change from place to place.
    const samples = [];
    for (let n = 0; n < FLY; n += 1) {
      const r = await reading();
      samples.push(r);
      console.log(`  ..  ${String(n).padStart(2)} wash ${r.wash} hiss ${r.hiss} shimmer ${r.shimmer} | ${r.heard?.state} level ${r.heard?.level} nodes ${r.heard?.nodes}`);
      // On to the next sun: each system lies in its own gas (a rim, a gap, an arm, the heart's court).
      await openWindow();
      await scriptClick(`${WINDOW} [data-backdrop-knob="next"]`);
      await sleep(5000);
      await closeWindow();
    }
    const live = samples.filter((s) => s.heard !== null && Number.isFinite(s.wash));
    assert.ok(live.length > 0, 'flown with readings');
    const washes = live.map((s) => s.wash);
    const hisses = live.map((s) => s.hiss);
    const cloud = live.reduce((a, b) => (b.wash > a.wash ? b : a));
    const gap = live.reduce((a, b) => (b.wash < a.wash ? b : a));
    assert.ok(Math.max(...washes) - Math.min(...washes) >= 3, `the wash differs from place to place (${Math.min(...washes)} to ${Math.max(...washes)})`);
    assert.ok(Math.max(...hisses) > 0, `some place holds hiss (most ${Math.max(...hisses)})`);
    assert.ok(cloud.heard.level > 0.0003, `the cloud is heard (level ${cloud.heard.level})`);
    assert.ok(cloud.heard.level > gap.heard.level * 1.2 || gap.heard.level > cloud.heard.level * 1.2, `loudness differs between the cloud (wash ${cloud.wash}, level ${cloud.heard.level}) and the gap (wash ${gap.wash}, level ${gap.heard.level})`);
    assert.equal((await audio()).contexts, 1, 'still the one engine after the flight');
    pass(`flown ${live.length} places: wash ${Math.min(...washes)}..${Math.max(...washes)}, hiss up to ${Math.max(...hisses)}; level cloud ${cloud.heard.level} vs gap ${gap.heard.level}`);

    // 5. Knob back to 0: the mark goes, every started source is stopped.
    const before = await audio();
    assert.ok(before.started > before.stopped, `sources are running while it plays (${JSON.stringify(before)})`);
    await setKnob('spacesound', 0);
    await sleep(1200);
    assert.equal(await mark(), null, 'knob back to 0: the mark is gone');
    const closed = await audio();
    assert.equal(closed.started, closed.stopped, `knob back to 0: every started source is stopped (${JSON.stringify(closed)})`);
    assert.equal(closed.contexts, 1, 'the shared engine stays (made once, never closed), by design');
    pass(`knob back to 0: mark gone, ${closed.started} sources started and ${closed.stopped} stopped`);

    // 6. Up again (the page is pressed already), then OMEGA left.
    await setKnob('spacesound', 80);
    let again = null;
    for (let tries = 0; tries < 16; tries += 1) {
      await sleep(500);
      again = await mark();
      if (again !== null && again.state === 'playing') break;
    }
    assert.ok(again !== null && again.nodes === 'running', `up again: it plays again (${JSON.stringify(again)})`);
    await openWindow();
    await scriptClick(`${PREFS} [data-backdrop-option="tile"]`).catch(() => {});
    await closeWindow().catch(() => {});
    await sleep(2500);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.backdrop), 'tile', 'left OMEGA for TILE');
    assert.equal(await mark(), null, 'left OMEGA: the mark is gone');
    const left = await audio();
    assert.equal(left.started, left.stopped, `left OMEGA: every started source is stopped (${JSON.stringify(left)})`);
    pass(`left OMEGA: mark gone, ${left.started} sources started and ${left.stopped} stopped`);

    assert.deepEqual(errors, [], `no page error and no console error (${errors.join(' | ')})`);
    pass('no page error and no console error');
    await context.close();
  } finally {
    await browser.close();
  }
  console.log(`\n${passed} checks held`);
}

main().catch((error) => {
  console.error(`\nFAILED: ${error.message}`);
  process.exit(1);
});
