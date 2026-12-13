#!/usr/bin/env node
/**
 * COSMOLOGY.md C9, the film (2026-12-12): CYCLICAL OMEGA's ten acts as the page shows them, through SANDBOX's strip, on a
 * local dev server on mock data only (it signs nobody in, and nothing may reach the live database).
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-cosmology.cjs [--shots]
 *
 *   1. THE NAMING LINE (C2): SANDBOX, paused, scrubbed (twice, a scrub names the act in the title and fires nothing) to 55:00,
 *      then x10 from there round to 18:00 of the next cycle (about two and a half minutes). The corner readout is read every
 *      tenth of a second: each act's line comes once, in order (THAT IS THIS AND THIS IS THAT, THE PINCH, THE BIG BOUNCE,
 *      INFANT UNIVERSE, DISPERSAL, THE DARK AGES, PHASE-LOCK, COSMIC DAWN), with the title naming the same act; the cycle
 *      counts on by one at THE BIG BOUNCE; a line with room after it is gone after its 12 seconds. A frame at each line.
 *   2. THE BOUNCE, KIT AND LIVE (C3's "duller live bounce"): ten moments from 58:41 to 0:13 of the cycle shown, the page played
 *      into each at x1 (two seconds from a hold; just past the turn, from the cycle before's end), and the kit
 *      (Temp/dark-matter/kit.cjs: the engine in Node, the site's dyes on NIGROSINE) at the moment and cycle the frame on the
 *      screen was drawn at (the sky thread's drive window, sim.ts's `driveSeen`), at the page's grid. C3's lag (2026-12-13):
 *      at the collapse (59:35 to 59:57) the frame stands within 0.25 s of the moment the corner readout shows
 *      (`data-cyclical-moment`); Temp/cyclical/mutate-cosmology-drive.cjs puts it two seconds behind and this fails. From
 *      59:52 no more than 9 lit cells on both (the held point); 0:01 is in the next cycle; the lit cells and their mean
 *      brightness side by side (the question, not a pass or fail). SANDBOX's keys are pressed in the page (the dev server's
 *      badge sits over the strip's corner) and its speeds set on Card 1's slider.
 *   3. No page errors.
 *
 * With `--shots` the frames and two strips go to Temp/browse/cosmology (`cosmology-lines.png`, `cosmology-bounce.png`).
 * The pure proofs (lineAt, the acts, the age) are Temp/check-omega-cosmology.cjs's. It stops itself after 10 minutes.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-cosmology-drive');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'cosmology');
const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] !== undefined ? process.argv[at + 1] : fallback;
};
const keepShots = process.argv.includes('--shots');
setTimeout(() => {
  console.error('drive-omega-cosmology: stopped at its 10-minute limit');
  process.exit(3);
}, 10 * 60_000).unref();

const BASE = arg('--base', null);
if (BASE === null) {
  console.error('drive-omega-cosmology: needs --base (run it through Temp/run-mock-drive.cjs)');
  process.exit(2);
}
const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
execFileSync(process.execPath, [TSC, '--strictNullChecks', 'app/lib/backdrops/cyclical/cosmology.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, stdio: 'inherit' });
const K = require(path.join(OUT, 'cyclical', 'cosmology.js'));
fs.mkdirSync(SHOTS, { recursive: true });

const HOUR = 3600_000;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const act = (id) => K.ACT_SPANS.find((a) => a.id === id);
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

(async () => {
  const { chromium } = require('playwright-core');
  const { findChrome } = require('./browser.cjs');
  const { backdropCells } = require('./backdrop-pixels.cjs');
  const { readPng } = require('./png-read.cjs');
  const sharp = require('sharp');
  console.log(`BROWSER DRIVE on ${BASE}`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await context.addInitScript(() => {
      try {
        localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      } catch {
        // No storage: the run fails on what it expects next.
      }
    });
    // Nothing may reach the live database from here.
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => {
      errors.push(String(error));
      // Said as it comes: a failed step's message alone would hide it (the dev overlay over the strip took a click).
      console.error(`      page error: ${error && error.stack ? error.stack.split('\n').slice(0, 4).join(' | ') : error}`);
    });
    page.on('console', (message) => {
      if (message.type() === 'error') console.error(`      console error: ${message.text().slice(0, 400)}`);
    });
    // The sky's thread says the moment each frame is drawn at (sim.ts's driveSeen).
    page.on('worker', (worker) => {
      worker.on('console', (message) => {
        if (message.type() === 'error') console.error(`      sky thread error: ${message.text().slice(0, 400)}`);
      });
      worker.evaluate(() => void (globalThis.__debaserDriveSeen = {})).catch(() => {});
    });
    /** One of SANDBOX's keys, pressed in the page (the dev server's badge, hidden below, once took a mouse click there). */
    const press = async (key) => {
      await page.locator(`[data-sandbox-key="${key}"]`).evaluate((el) => el.click());
    };
    /** The sky thread's last frame: its moment, the clock it was given, the camera. */
    const frameSeen = async () => {
      for (const worker of page.workers()) {
        const value = await worker.evaluate(() => globalThis.__debaserDriveSeen?.cyclical ?? null).catch(() => null);
        if (value !== null) return value;
      }
      return null;
    };
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    // The dev server's badge sits over the bottom-left of the strip (THE BIG BOUNCE's cell): a scrub's click there hit it and
    // the clock ran on from where it was. Hidden for the drive; the served site has none.
    await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
    await page.waitForSelector('[data-cyclical-readout]', { timeout: 60000 });
    await sleep(3000);

    /** The corner readout now: the title (act and cycle), the naming line if one is said, the status line. */
    const read = () =>
      page.evaluate(() => {
        const box = document.querySelector('[data-cyclical-readout]');
        if (box === null) return null;
        const rows = box.innerText.split('\n');
        const said = box.querySelector('[data-cyclical-line]');
        // `CYCLICAL OMEGA · CYCLE 24 · POINT B`, with the scale after it on the cosmos (`· COSMOS`): the act is the third part.
        const found = /^CYCLICAL OMEGA · CYCLE (\d+) · ([^·]+?)(?: · .*)?$/.exec(rows[0]);
        const r = box.getBoundingClientRect();
        return { n: found ? Number(found[1]) : null, name: found ? found[2] : rows[0], line: said === null ? null : said.textContent, status: rows.find((row) => row.startsWith('TIME ')) ?? '', box: { x: r.left, y: r.top, width: r.width, height: r.height } };
      });

    // SANDBOX from the settings window (as drive-cyclical's step 9).
    const SETTINGS = '[data-dock-window="aquarium"]';
    if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(`${SETTINGS} [data-backdrop-knob="sandbox"]`).click();
    await page.waitForSelector('[data-sandbox-strip]', { timeout: 10000 });
    await sleep(400);
    const strip = await page.evaluate(() => {
      const r = document.querySelector('[data-sandbox-cycle]').getBoundingClientRect();
      return { x: r.left, y: r.top, width: r.width, height: r.height, cells: [...document.querySelectorAll('[data-sandbox-phase]')].map((cell) => cell.getAttribute('data-sandbox-phase')) };
    });
    assert.deepEqual(strip.cells, K.ACT_SPANS.map((a) => a.id), `SANDBOX's strip is cut by the ten acts (${strip.cells.join(', ')})`);
    pass('SANDBOX\'s strip is cut by the ten acts');
    // A click on the strip at whole pixel x stands for this point of the cycle (SandboxStrip's `scrub`: ten even cells, each
    // its act's span drawn evenly across it). The point clicked is worked out back from the pixel, so the kit draws the same.
    const scrub = async (f) => {
      const k = K.ACT_SPANS.findIndex((a) => f >= a.from && f < a.to);
      const a = K.ACT_SPANS[k];
      const x = Math.round(strip.x + (strip.width * (k + (f - a.from) / (a.to - a.from))) / K.ACT_SPANS.length);
      await page.mouse.click(x, Math.round(strip.y + strip.height / 2));
      const across = Math.max(0, Math.min(K.ACT_SPANS.length - 1e-6, ((x - strip.x) / strip.width) * K.ACT_SPANS.length));
      const b = K.ACT_SPANS[Math.floor(across)];
      return b.from + (b.to - b.from) * (across - Math.floor(across));
    };
    /** Card 1's speed bar (the x keys are gone): ASKED at `times` LIVE, the slider at LIVE's tick and a power of ten past it. */
    const speedTo = async (times) => {
      const liveAt = Number(await page.locator('[data-sandbox-pace]').getAttribute('data-live-at'));
      await page.locator('[data-sandbox-pace]').fill((liveAt + Math.log10(times)).toFixed(4));
    };
    await press('pause');
    // A line from the real clock's own turn of act, if one happens to be up: let it go first.
    for (let wait = 0; wait < 140 && (await read()).line !== null; wait += 1) await sleep(100);
    await scrub(0.95);
    await sleep(600);
    const at55 = await scrub(55 / 60);
    await sleep(1200);
    let now = await read();
    assert.equal(now.name, act('point-b').name, `scrubbed to 55:00, the title names POINT B (${now.name})`);
    assert.equal(now.line, null, `a scrub along the strip fires no line (${now.line})`);
    pass(`scrubbed to ${(at55 * 60).toFixed(2)} minutes: the title names ${now.name}; no line fired by the scrub`);

    // 1. x10 from 55:00 round to 18:00 of the next cycle.
    await speedTo(10);
    await press('pause');
    const lines = [];
    const startN = now.n;
    let last = null;
    let dawnAt = null;
    for (const end = Date.now() + 200_000; Date.now() < end; await sleep(100)) {
      now = await read();
      if (now === null) continue;
      if (now.line !== last) {
        if (last !== null) lines[lines.length - 1].gone = Date.now();
        if (now.line !== null) {
          const k = lines.length;
          lines.push({ line: now.line, name: now.name, n: now.n, at: Date.now(), gone: null });
          if (keepShots) {
            const file = path.join(SHOTS, `line-${k}.png`);
            await page.screenshot({ path: file });
            lines[k].file = file;
            lines[k].box = now.box;
          }
          if (now.line === act('dawn').line) dawnAt = Date.now();
        }
        last = now.line;
      }
      if (dawnAt !== null && Date.now() - dawnAt > 18_000) break;
    }
    const want = ['shrink', 'pinch', 'bounce', 'infant', 'dispersal', 'dark-ages', 'phase-lock', 'dawn'].map(act);
    console.log(`      the lines, in turn: ${lines.map((l) => `${l.line} [CYCLE ${l.n} · ${l.name}]`).join(' | ')}`);
    assert.deepEqual(lines.map((l) => l.line), want.map((a) => a.line), 'each act\'s line once, in order, from 55:00 round to 18:00');
    for (const l of lines) assert.equal(l.name, want[lines.indexOf(l)].name, `the title names the act its line names (${l.name}: ${l.line})`);
    assert.ok(lines.slice(0, 2).every((l) => l.n === startN) && lines.slice(2).every((l) => l.n === startN + 1), `the cycle counts on by one at THE BIG BOUNCE (${lines.map((l) => l.n).join(', ')})`);
    // THAT IS THIS AND THIS IS THAT's line has 21 seconds before THE PINCH's at x10: it goes by itself after its 12.
    const shown = (lines[0].gone ?? Date.now()) - lines[0].at;
    assert.ok(lines[0].gone !== null && Math.abs(lines[0].gone - lines[1].at) > 2000 && shown > 11_000 && shown < 13_500, `a line goes after its 12 seconds (${(shown / 1000).toFixed(1)} s)`);
    pass(`x10 from 55:00 round to 18:00: the eight lines once each, in order, each with its act in the title; CYCLE ${startN} to ${startN + 1} at THE BIG BOUNCE; a line shown ${(shown / 1000).toFixed(1)} s`);

    // 2. The bounce, kit and live, in the cycle the page is in now.
    await press('pause');
    await speedTo(1);
    const n = (await read()).n;
    const grid = await page.evaluate(() => {
      const canvas = document.querySelector('.backdrop-canvas');
      const cell = Number(canvas.dataset.cell);
      return { cell, w: Math.ceil(window.innerWidth / cell), h: Math.ceil(window.innerHeight / cell), ground: Number(canvas.dataset.ground || 0) };
    });
    const kit = require(path.join(ROOT, 'Temp', 'dark-matter', 'kit.cjs'));
    const MOMENTS = ['58:41', '59:00', '59:20', '59:35', '59:45', '59:52', '59:57', '0:01', '0:05', '0:13'];
    // The held point from 59:52 (ENDING.point is 0.9972 of the cycle, 59:49.9) on both, live and kit.
    const HELD = ['59:52', '59:57'];
    // The collapse: where the readout and the frame are set side by side (C3's lag, 2026-12-13: the live collapse looked some
    // seconds behind the kit on 12-12's main; measured on 12-13's, the frame's moment is the clock's to the millisecond).
    const COLLAPSE = ['59:35', '59:45', '59:52', '59:57'];
    /** The most the frame on the screen may stand from the moment the readout shows, held (seconds). */
    const OFFSET_S = 0.25;
    const lit = (pixels, w, h, empty) => {
      let count = 0;
      let light = 0;
      for (let i = 0; i < w * h; i += 1) {
        const p = pixels(i);
        if (empty(p)) continue;
        count += 1;
        light += (p[0] + p[1] + p[2]) / 3;
      }
      return { count, mean: count === 0 ? 0 : light / count };
    };
    const near = (p, q) => q !== null && Math.abs(p[0] - q[0]) <= 8 && Math.abs(p[1] - q[1]) <= 8 && Math.abs(p[2] - q[2]) <= 8;
    const unpack = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255];
    const pageGround = grid.ground > 0 ? unpack(grid.ground) : null;
    const kitGround = unpack(kit.ground);
    const shareOf = (moment) => ((((moment - kit.C.CYCLE_EPOCH) / HOUR) % 1) + 1) % 1;
    const sec = (share) => `${(share * 3600).toFixed(2)} s`;
    const frames = [];
    for (const label of MOMENTS) {
      const [m, s] = label.split(':').map(Number);
      const asked = (m * 60 + s) / 3600;
      // Played into, not scrubbed onto: held two seconds short, then run at x1 for two seconds and held again, so the page has
      // drawn the frames before it as it would (a paused scrub draws the moment cold: the pinch's falling tails not yet gone).
      // Just past the turn, two seconds short is the cycle before's end (a scrub to the strip's very edge misses it).
      const short = asked - 2 / 3600;
      const from = short < 0 ? (await scrub(1 + short)) - 1 : await scrub(short);
      await sleep(800);
      const went = Date.now();
      await press('pause');
      await sleep(2000);
      await press('pause');
      const f = from + (Date.now() - went) / HOUR;
      await sleep(700);
      const file = path.join(SHOTS, `bounce-live-${label.replace(':', '')}.png`);
      await backdropCells(page, { x: 0, y: 0, width: 1366, height: 768 }, file);
      const shot = readPng(file);
      const at = (i) => {
        const x = Math.min(shot.width - 1, Math.floor((i % grid.w) * grid.cell + grid.cell / 2));
        const y = Math.min(shot.height - 1, Math.floor(Math.floor(i / grid.w) * grid.cell + grid.cell / 2));
        const o = (y * shot.width + x) * shot.channels;
        return [shot.pixels[o], shot.pixels[o + 1], shot.pixels[o + 2]];
      };
      const live = lit(at, grid.w, grid.h, (p) => p[0] + p[1] + p[2] < 24 || near(p, pageGround));
      // The two clocks: the moment the readout shows (CyclicalReadout's `data-cyclical-moment`, the page's own) and the one the
      // last frame was drawn at (the sky's thread).
      const readout = Number(await page.locator('[data-cyclical-readout]').getAttribute('data-cyclical-moment'));
      const seen = await frameSeen();
      assert.ok(seen !== null && Number.isFinite(readout), `${label}: the readout's moment and the frame's are both read`);
      const offset = (readout - seen.moment) / 1000;
      console.log(`      ${label}: the readout at ${sec(shareOf(readout))}, the frame at ${sec(seen.f)} of CYCLE ${seen.n} (${offset >= 0 ? '+' : ''}${offset.toFixed(3)} s apart); the drive's own count ${sec(((f % 1) + 1) % 1)}; cam z ${seen.cam.z.toFixed(3)}`);
      // The kit at the frame's own moment and cycle.
      const sky = kit.sky({ f: seen.f, n: seen.n, w: grid.w, h: grid.h });
      sky.draw();
      sky.move(33);
      const pixels = sky.draw();
      const drawn = lit((i) => unpack(pixels[i]), grid.w, grid.h, (p) => p[0] + p[1] + p[2] < 24 || near(p, kitGround));
      frames.push({ label, f: seen.f, n: seen.n, offset, missed: (((((f - shareOf(readout)) % 1) + 1.5) % 1) - 0.5) * 3600, file, pixels: Uint32Array.from(pixels), live, kit: drawn });
      console.log(`      ${label} (f ${seen.f.toFixed(5)}): live ${live.count} lit, mean ${live.mean.toFixed(0)}; kit ${drawn.count} lit, mean ${drawn.mean.toFixed(0)}`);
    }
    for (const fr of frames) assert.ok(Math.abs(fr.missed) <= 0.5, `at ${fr.label} the readout is where the drive asked (${fr.missed.toFixed(2)} s off: a scrub that missed runs on from the last)`);
    pass('each moment where the drive asked, by the readout (within half a second)');
    for (const fr of frames.filter((x) => COLLAPSE.includes(x.label))) {
      assert.ok(Math.abs(fr.offset) <= OFFSET_S, `at ${fr.label} the frame on the screen is the readout's moment (${fr.offset.toFixed(3)} s apart; at most ${OFFSET_S})`);
    }
    pass(`the collapse, ${COLLAPSE.join(', ')}: the frame within ${OFFSET_S} s of the readout's moment (worst ${Math.max(...frames.filter((x) => COLLAPSE.includes(x.label)).map((x) => Math.abs(x.offset))).toFixed(3)} s)`);
    for (const fr of frames.filter((x) => HELD.includes(x.label))) {
      assert.ok(fr.live.count <= 9 && fr.kit.count <= 9, `at ${fr.label} the held point only (live ${fr.live.count}, kit ${fr.kit.count} lit cells)`);
    }
    const after = frames.find((x) => x.label === '0:01');
    assert.ok(after.n === n + 1 && after.f < 0.001, `0:01 is played into across the turn (CYCLE ${after.n} at ${sec(after.f)})`);
    pass(`the bounce, ten moments across the turn of CYCLE ${n}, kit and live at the frame's moment: the held point at 9 cells or fewer on both from 59:52`);
    assert.deepEqual(errors, [], 'no page errors');
    pass('no page errors');

    if (keepShots) {
      // The strips: the eight lines (the corner, read big, over the whole screen small), then the bounce (live over kit).
      const TW = 455;
      const TH = 256;
      const tiles = [];
      for (const [k, l] of lines.entries()) {
        const crop = { left: Math.max(0, Math.floor(l.box.x) - 6), top: Math.max(0, Math.floor(l.box.y) - 6), width: Math.min(TW, Math.ceil(l.box.width) + 12), height: Math.min(120, Math.ceil(l.box.height) + 12) };
        const corner = await sharp(l.file).extract(crop).png().toBuffer();
        const whole = await sharp(l.file).resize(TW, TH).png().toBuffer();
        tiles.push({ input: whole, left: k * (TW + 8), top: 128 }, { input: corner, left: k * (TW + 8), top: 0 });
      }
      await sharp({ create: { width: lines.length * (TW + 8), height: 128 + TH, channels: 3, background: '#000000' } }).composite(tiles).png().toFile(path.join(SHOTS, 'cosmology-lines.png'));
      const bounce = [];
      for (const [k, fr] of frames.entries()) {
        const live = await sharp(fr.file).resize(TW, TH, { kernel: 'nearest' }).png().toBuffer();
        const raw = Buffer.alloc(grid.w * grid.h * 3);
        for (let i = 0; i < grid.w * grid.h; i += 1) [raw[i * 3], raw[i * 3 + 1], raw[i * 3 + 2]] = unpack(fr.pixels[i]);
        const drawn = await sharp(raw, { raw: { width: grid.w, height: grid.h, channels: 3 } }).resize(TW, TH, { kernel: 'nearest' }).png().toBuffer();
        bounce.push({ input: live, left: k * (TW + 8), top: 0 }, { input: drawn, left: k * (TW + 8), top: TH + 8 });
      }
      await sharp({ create: { width: frames.length * (TW + 8), height: TH * 2 + 8, channels: 3, background: '#000000' } }).composite(bounce).png().toFile(path.join(SHOTS, 'cosmology-bounce.png'));
      console.log(`      the strips: ${path.join(SHOTS, 'cosmology-lines.png')}, ${path.join(SHOTS, 'cosmology-bounce.png')} (top live, bottom kit; ${MOMENTS.join(', ')})`);
    }
    await context.close();
    console.log(`drive-omega-cosmology: ${passed} passed`);
  } catch (error) {
    console.error(`drive-omega-cosmology: FAILED: ${error && error.message ? error.message : error}`);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
