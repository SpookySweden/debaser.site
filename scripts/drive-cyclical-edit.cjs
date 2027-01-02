#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's EDIT card and saved scenes in a real browser (SPEC-starfield-3 pushes 5 and 7), at 1366 x 768.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-cyclical-edit.cjs [--shots <folder>] [--only undo: UNDO, COPY and PASTE on the sun's card, the path ahead and the keys that end a body on a world's; scenes: a sun and a world set on their rails, then that world let loose, each saved, the page loaded afresh and the scene put back; host: from world to world till one can go round a heavier one, and does]
 *
 * On a local dev server on mock data only (it signs nobody in; nothing may reach the live database):
 *   1. dives into a galaxy, flies to the nearest sun, goes into SANDBOX and presses the sun: its card opens, every row whole
 *      inside the window, every key of it reachable; [ + ] on MASS changes the number; [ RESET ], [ CLOSE ];
 *   2. follows a planet and presses it: its card, the same; and (BODY EDITOR F1) the planet still lit where it was pressed
 *      five seconds after its mass edit (BODY EDITOR B2: the edit keeps it on a re-fitted rail, the visit following it);
 *   BODY EDITOR B5, on the sun's card: `*1.2` typed on MASS makes it a fifth heavier; ESC shuts the number box and leaves the card; an empty
 *      box changes nothing; a silly number is held with a word why; the unit key changes the number only; SIZE held, a mass
 *      edit leaves the size; [ AS MADE ] puts it back and the mark goes; the card dragged past two corners stays in the window and two presses dock it; in a narrow window it
 *      fits; a sun made a HOLE and RESET. On the planet's card: every tab, one line a row, DISTANCE typed, ESC closes it;
 *   BODY EDITOR B6: MASS dragged by the hand on the sun: it swells and is bluer, on the card and in the sky, and [ AS MADE ]
 *      brings all of it back; the held row's keys are off; a world made of gas is a star at 26,700 EARTHS and not at 26,600.
 *      Ten presses of [ + ] on the sun, then on the planet: the corner still says SYSTEM or PLANET and the body is still there.
 *   3. [ SCENES ]: a name and [ SAVE ], the scene listed; ESC shuts the row before it leaves SANDBOX; after the page is loaded
 *      afresh the scene is still there and [ LOAD ] puts the galaxy back (the label's title is inside a galaxy again);
 *      [ DELETE ] asks once more, then it is gone.
 * What is put back, bit for bit, is Temp/check-cyclical-dive.cjs's section 15; here: the page and the sky's thread do it.
 * The clock is put 40% into cycle 426 (`--at 0.52`: 52%; `--cycle 427`: the next), so it is the same universe whatever the hour. It stops itself after 8 minutes.
 * `--why`: the page is opened at `?why=1`, the sun pressed must be told why, and it stops there. Without it the card must say no why.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] !== undefined ? process.argv[at + 1] : fallback;
};
setTimeout(() => {
  console.error('drive-cyclical-edit: stopped at its 8-minute limit');
  process.exit(3);
}, 8 * 60_000).unref();

const W = 1366;
const H = 768;
const SETTINGS = '[data-dock-window="aquarium"]';
const WHY = process.argv.includes('--why');
const CHART = process.argv.includes('--chart');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function main() {
  const base = arg('--base', null);
  if (base === null) throw new Error('needs --base (run it through Temp/run-mock-drive.cjs)');
  const shots = arg('--shots', null);
  if (shots !== null) fs.mkdirSync(shots, { recursive: true });
  const { chromium } = require('playwright-core');
  const { findChrome } = require('./browser.cjs');
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    const context = await browser.newContext({ viewport: { width: W, height: H } });
    await context.addInitScript(() => {
      try {
        localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      } catch {
        // No storage: the run fails on what it expects next.
      }
    });
    // The page and the sky's thread see the clock at 30% into the next cycle (drive-cyclical's `webbed`): the dive needs the web
    // formed, and the real clock in THE GOO (minutes 1 to 5 of every hour) has no galaxy to dive into.
    const EPOCH = Date.UTC(2026, 11, 5, 0, 0, 0);
    const HOUR = 60 * 60_000;
    // (One universe, by its number, so that it flies to the same place whatever the hour it is run at: the next hour's own could
    // put it in a galaxy not yet lit, with no sun to press.)
    const webbed = EPOCH + (Number(arg('--cycle', '426')) + Number(arg('--at', '0.4'))) * HOUR;
    const shift = (at) => {
      const real = Date.now.bind(Date);
      const by = at - real();
      Date.now = () => real() + by;
    };
    await context.addInitScript(shift, webbed);
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('worker', (worker) => worker.evaluate(shift, webbed).catch(() => {}));
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    // (Said only if the way in fails: what the page and the sky's thread complained of.)
    const said = [];
    page.on('console', (message) => message.type() === 'error' && said.push(message.text()));
    const shot = async (name) => {
      if (shots !== null) await page.screenshot({ path: path.join(shots, `${name}.png`) });
    };
    const goto = async () => {
      await page.goto(`${base}/forum${WHY ? '?why=1' : CHART ? '?chart=1' : ''}`, { waitUntil: 'load', timeout: 180000 });
      await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
      await sleep(3000);
    };
    const sheet = async () => {
      if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator(SETTINGS).waitFor({ timeout: 30000 });
    };
    const knob = async (key) => {
      await sheet();
      await page.locator(`${SETTINGS} [data-backdrop-knob="${key}"]`).click();
    };
    const sky = async (key) => {
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await page.keyboard.press(key);
    };
    const shut = async () => {
      // (Coming back from SANDBOX its window is not always the one in front: ESC again, and at the last its own key.)
      for (let n = 0; n < 3 && (await page.locator(SETTINGS).count()) > 0; n += 1) {
        await page.keyboard.press('Escape');
        await page.locator(SETTINGS).waitFor({ state: 'detached', timeout: 2500 }).catch(() => {});
      }
      if ((await page.locator(SETTINGS).count()) > 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator(SETTINGS).waitFor({ state: 'detached', timeout: 10000 });
      await sleep(300);
    };
    const meter = async () => {
      await sheet();
      const text = (await page.locator(`${SETTINGS} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' ');
      await shut();
      return text;
    };
    const title = () => page.evaluate(() => document.querySelector('[data-cyclical-title]')?.textContent ?? '');
    const sandbox = async () => {
      await knob('sandbox');
      await page.waitForSelector('[data-sandbox-strip]', { timeout: 10000 });
      await sleep(2500);
    };
    // (CYCLICAL's 0ee71953: = dives one rung at a time, about 20 presses from the web into a galaxy, nothing between them.)
    const dive = async () => {
      for (let n = 0; n < 20; n += 1) {
        await sky('=');
        await sleep(250);
      }
      await sleep(1500);
      for (let n = 0; n < 12 && !/SYSTEMS IN VIEW/.test(await meter()); n += 1) {
        await sky('=');
        await sleep(1200);
      }
      return meter();
    };

    // The card open now: its id, its rows, and whether all of it can be seen and pressed.
    const card = () =>
      page.evaluate(() => {
        const el = document.querySelector('[data-inspect-card]');
        if (el === null) return null;
        const holder = document.querySelector('[data-omega-inspect]').getBoundingClientRect();
        const strip = document.querySelector('[data-sandbox-strip]')?.getBoundingClientRect() ?? null;
        const rows = [...el.querySelectorAll('[data-inspect-row]')].map((row) => row.getAttribute('data-inspect-row'));
        const wide = [...el.querySelectorAll('[data-inspect-row]')].filter((row) => row.scrollWidth > row.clientWidth + 1).map((row) => row.getAttribute('data-inspect-row'));
        return { id: el.getAttribute('data-inspect-card'), line: el.querySelector('[data-inspect-line]').textContent, text: el.innerText, rows, wide, box: { top: holder.top, right: holder.right, bottom: holder.bottom }, strip: strip === null ? null : strip.top };
      });
    const number = (key) => page.locator(`[data-inspect-row="${key}"] [data-inspect-number]`);
    const rowText = async (key) => (await number(key).innerText()).trim();
    const num = (text) => Number(text.replace(/,/g, ''));
    const near = (a, b) => Math.abs(a - b) <= Math.max(0.006, Math.abs(b) * 0.012);
    /** Waits (10 s) for `ok()`: the card's numbers come back from the sky's thread. */
    const until = async (ok, what) => {
      for (let n = 0; n < 50; n += 1) {
        if (await ok()) return;
        await sleep(200);
      }
      assert.fail(what);
    };
    const open = async (key, text) => {
      await number(key).click({ timeout: 5000 });
      const box = page.locator('[data-inspect-box]');
      await box.waitFor({ timeout: 5000 });
      await box.fill(text);
      return box;
    };
    const typeIn = async (key, text, end = 'Enter') => {
      await open(key, text);
      await page.keyboard.press(end);
      await page.locator('[data-inspect-box]').waitFor({ state: 'detached', timeout: 5000 });
      await sleep(600);
    };
    const marks = () => page.locator('[data-inspect-card] [data-inspect-row] [data-inspect-mark]').count();
    const asMade = (key) => page.locator(`[data-inspect-row="${key}"] [data-inspect-as-made]`).click({ timeout: 5000 });
    const hold = (key) => page.locator(`[data-inspect-row="${key}"] [data-inspect-hold]`);
    const cardBox = () => page.locator('[data-omega-inspect]').boundingBox();
    /** Every row of the tab open is one line, and none is wider than the card. */
    const oneLine = async (what) => {
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll('[data-inspect-card] [data-inspect-row]')]
          .filter((row) => row.getBoundingClientRect().height > 36 || row.scrollWidth > row.clientWidth + 1)
          .map((row) => `${row.getAttribute('data-inspect-row')} ${row.getBoundingClientRect().height.toFixed(0)}px ${row.scrollWidth}/${row.clientWidth}`),
      );
      assert.deepEqual(bad, [], `${what}: every row one line`);
    };
    const picture = async (name) => {
      if (shots !== null) await page.locator('[data-omega-inspect]').screenshot({ path: path.join(shots, `${name}.png`) });
    };

    const slide = (key) => page.locator(`[data-inspect-row="${key}"] input[type="range"]`);
    const kind = async () => (await card())?.line.split(' · ')[0] ?? 'NO CARD';
    /** The lit cells in a box round `at` and how blue against red they are together (a hot sun is bluer). */
    const glow = async (at, half) => {
      const sharp = require('sharp');
      const box = { x: Math.max(0, at.x - half), y: Math.max(0, at.y - half), width: half * 2, height: half * 2 };
      const { data, info } = await sharp(await page.screenshot({ clip: box })).raw().toBuffer({ resolveWithObject: true });
      let [n, red, blue] = [0, 0, 0];
      for (let i = 0; i < data.length; i += info.channels) {
        if (data[i] + data[i + 1] + data[i + 2] <= 150) continue;
        n += 1;
        red += data[i];
        blue += data[i + 2];
      }
      return { n, blue: blue / Math.max(1, red) };
    };

    /**
     * Where the sun is DRAWN: in the middle of the bare desk, over the strip, not of the window (some 50 pixels higher at 1800 x 900). The pointer beside it, a
     * roll now and then met one of its near worlds and followed that, as the wheel is meant to, and the drive measured a world (1 run in 25, 2026-12-22). The
     * brightest 28 pixels square within 90 of `near`.
     */
    const sunAt = async (near) => {
      const sharp = require('sharp');
      const [half, box] = [90, 28];
      const { data, info } = await sharp(await page.screenshot({ clip: { x: near.x - half, y: near.y - half, width: half * 2, height: half * 2 } })).raw().toBuffer({ resolveWithObject: true });
      let best = { light: -1, x: near.x, y: near.y };
      for (let y = 0; y + box <= info.height; y += 4) {
        for (let x = 0; x + box <= info.width; x += 4) {
          let light = 0;
          for (let j = y; j < y + box; j += 4) for (let i = x; i < x + box; i += 4) light += data[(j * info.width + i) * info.channels] + data[(j * info.width + i) * info.channels + 1] + data[(j * info.width + i) * info.channels + 2];
          if (light > best.light) best = { light, x: near.x - half + x + box / 2, y: near.y - half + y + box / 2 };
        }
      }
      return { x: best.x, y: best.y };
    };

    /** BODY EDITOR B6 on the sun's card: MASS dragged by the hand, SIZE and SURFACE following it, and home again. */
    const theDrag = async () => {
      // A wide window, so the docked card stands clear of the sun, and close in: from a visit's own stand a sun is a dot.
      await page.setViewportSize({ width: 1800, height: 900 });
      await sleep(2500);
      const at = await sunAt({ x: 900, y: 420 });
      await page.mouse.move(at.x, at.y);
      console.log(`      the sun is drawn at ${at.x}, ${at.y}`);
      // (One roll at a time, till the sun is a disc: how far a roll goes depends on where the flight had got to.)
      // (Its disc, not only light near it: its orbits, seen whole, are as many lit cells as the disc is, and the sun still a dot.)
      let near = await glow(at, 200);
      // (Over 90 pixels: its glare alone fills a smaller patch while it is still a dot, which looks the same at any mass.)
      let disc = (await glow(at, 45)).n / 90 ** 2;
      for (let n = 0; n < 40 && (disc < 0.6 || near.n > 16000); n += 1) {
        // (Too much lit: a world has come between, or the camera is on its ground. Back out.)
        await page.mouse.wheel(0, near.n > 16000 ? 240 : -120);
        await sleep(900);
        near = await glow(at, 200);
        disc = (await glow(at, 45)).n / 90 ** 2;
      }
      console.log(`      rolled in: ${near.n} lit cells, ${Math.round(disc * 100)}% of the middle; ${await title()}`);
      assert.match(await title(), / · SYSTEM$/, 'rolled in on the sun, still at it');
      assert.ok(disc >= 0.6, 'and it fills the middle: it stays in view');
      await sleep(2000);
      assert.equal((await page.locator('[data-inspect-link]').innerText()).trim(), 'SIZE, DENSITY AND SURFACE FOLLOW MASS TILL YOU HOLD OR SET ONE', "an untouched sun's line");
      const was = { mass: num(await rowText('mass')), radius: num(await rowText('radius')), kelvin: num(await rowText('kelvin')) };
      const sky0 = await glow(at, 200);
      await shot('b6-sun-as-made');
      const box = await slide('mass').boundingBox();
      const place = Number(await slide('mass').inputValue()) / 1000;
      // (A thumb's middle runs from half its width in to half its width short of the end: about 8 pixels.)
      const px = (share) => box.x + 8 + share * (box.width - 16);
      const y = box.y + box.height / 2;
      await page.mouse.move(px(place), y);
      await page.mouse.down();
      const seen = [];
      for (let n = 1; n <= 10; n += 1) {
        await page.mouse.move(px(place + (0.111 * n) / 10), y);
        await sleep(200);
        seen.push(num(await rowText('mass')));
      }
      await page.mouse.up();
      await sleep(600);
      assert.ok(seen.every((m, i) => i === 0 || m >= seen[i - 1]) && new Set(seen).size >= 5, `MASS goes up all the way along the drag, live (${seen.join(', ')})`);
      const now = { mass: num(await rowText('mass')), radius: num(await rowText('radius')), kelvin: num(await rowText('kelvin')) };
      assert.ok(now.mass > was.mass * 2.2 && now.mass < was.mass * 4, `dragged to about three times (${was.mass} -> ${now.mass})`);
      assert.ok(now.radius > was.radius * 1.28 && now.kelvin > was.kelvin, `the sun swells and is hotter (${was.radius} -> ${now.radius}, ${was.kelvin} K -> ${now.kelvin} K)`);
      await typeIn('mass', String(was.mass * 3));
      await sleep(1200);
      const sky1 = await glow(at, 200);
      await shot('b6-sun-mass-x3');
      console.log(`      the sun's place in the sky: ${sky0.n} lit cells, ${sky1.n} at three times the mass; blue against red ${sky0.blue.toFixed(2)} -> ${sky1.blue.toFixed(2)}`);
      assert.ok(sky1.n > sky0.n * 1.15, 'and it can be seen to: bigger in the sky');
      // (Measured, not asserted: the sky has a few colours for all the heats, and an old galaxy's suns are drawn cooler. The rule itself: check-cyclical-edit 13b, 13g.)
      await typeIn('mass', '6');
      await sleep(1200);
      const sky2 = await glow(at, 200);
      await shot('b6-sun-mass-6');
      console.log(`      at 6 SUNS: ${sky2.n} lit cells, blue against red ${sky2.blue.toFixed(2)}`);
      await asMade('mass');
      // (To a hundredth: let loose it goes on swallowing what falls in, so it may weigh a grain more by the time it is read.)
      const home = async () => (await Promise.all(['mass', 'radius', 'kelvin'].map(async (key) => Math.abs(num(await rowText(key)) - was[key]) <= 0.01 * was[key]))).every(Boolean);
      await until(home, `[ AS MADE ] on MASS puts SIZE and SURFACE back with it (${JSON.stringify(was)})`);
      console.log(`  ok  MASS dragged on a sun: ${was.mass} -> ${now.mass} SUNS, SIZE ${was.radius} -> ${now.radius}, ${was.kelvin} -> ${now.kelvin} K; [ AS MADE ] puts all three back`);
    };

    /** BODY EDITOR B8 on the sun's card: a change taken back by the key and by CTRL + Z, also one that set the system loose; the sun copied, changed and made itself again. */
    const theUndo = async () => {
      const key = (text) => page.locator('[data-inspect-card] button', { hasText: text });
      const undo = key('[ UNDO ]');
      const read = async () => ({ mass: num(await rowText('mass')), radius: num(await rowText('radius')), kelvin: num(await rowText('kelvin')) });
      const like = (was) => async () => { const now = await read(); return Object.keys(was).every((k) => Math.abs(now[k] - was[k]) <= 0.004 * was[k]); };
      assert.equal(await undo.isDisabled(), true, 'nothing changed: [ UNDO ] is off');
      assert.equal(await page.locator('[data-inspect-paste]').count(), 0, 'nothing copied: no [ PASTE ]');
      const made = await read();
      await typeIn('mass', '*1.2');
      const heavy = await read();
      assert.ok(Math.abs(heavy.mass / made.mass - 1.2) < 0.02, `a fifth heavier (${made.mass} -> ${heavy.mass})`);
      await typeIn('kelvin', '9000');
      await until(async () => num(await rowText('kelvin')) === 9000, 'SURFACE set');
      await shot('b8-changed');
      await picture('b8-card-changed');
      assert.equal(await undo.isDisabled(), false, '[ UNDO ] is on');
      assert.match((await undo.getAttribute('data-explain-why')) ?? '', /SURFACE OF /, 'and says what it takes back');
      await undo.click();
      await until(like(heavy), `[ UNDO ]: SURFACE back, still heavier (${JSON.stringify(heavy)})`);
      assert.match((await page.locator('[data-inspect-said]').innerText()).trim(), /^SURFACE OF .+ PUT BACK$/, 'and it says so');
      await picture('b8-card-undone');
      await page.keyboard.press('Control+z');
      await until(like(made), `CTRL + Z: as made (${JSON.stringify(made)})`);
      await until(async () => undo.isDisabled(), 'nothing left to undo');
      assert.equal(await marks(), 0, 'no mark left');
      console.log('  ok  [ UNDO ] and CTRL + Z take back two changes, one each');
      await page.locator('[data-inspect-row="type"] button', { hasText: 'HOLE' }).click();
      await until(async () => /LOOSE/.test((await card()).line), 'a black hole: its system is loose');
      await sleep(2000);
      await undo.click();
      await until(async () => !/LOOSE/.test((await card())?.line ?? 'LOOSE') && /STAR/.test((await card()).text), '[ UNDO ]: a star again, its system on its rails');
      await until(like(made), 'as heavy, as big and as hot as made');
      await sleep(6500);
      assert.match(await title(), / · (SYSTEM|PLANET)$/, `and still looked at (${await title()})`);
      await shot('b8-hole-undone');
      console.log('  ok  a sun made a BLACK HOLE, and [ UNDO ] brings all of it back');
      await key('[ COPY ]').click();
      await page.locator('[data-inspect-paste]').waitFor({ timeout: 5000 });
      await typeIn('mass', '*1.3');
      const big = await read();
      assert.ok(big.mass > made.mass * 1.28, 'a third heavier');
      await picture('b8-card-paste');
      await page.locator('[data-inspect-paste]').click();
      await until(like(made), '[ PASTE ]: as it was when it was copied');
      await undo.click();
      await until(like(big), 'one [ UNDO ] takes the whole paste back');
      const wide = await page.evaluate(() => { const el = document.querySelector('[data-inspect-card]'); return el.scrollWidth - el.clientWidth; });
      assert.ok(wide <= 1, 'the card is no wider for its keys');
      await key('[ RESET ]').click();
      await until(like(made), '[ RESET ]: as made');
      await until(async () => undo.isDisabled(), 'and nothing to undo');
      console.log('  ok  [ COPY ], [ PASTE ], and one [ UNDO ] for all of it');
      await page.locator('[data-inspect-does="nova"]').click();
      for (const n of [1, 2, 3]) { await shot(`b9-sun-${n}`); await sleep(250); }
      await until(async () => /DWARF/.test((await card()).line), '[ BLOW UP ] on a sun: a white dwarf');
      await undo.click();
      await until(like(made), 'taken back: as made');
      await sleep(6500);
      console.log('  ok  a sun blown up, and taken back');
    };

    /** How many pixels of the sky, clear of the card, are in the dye of a coming crash, and where their middle is. */
    const reds = async () => {
      const sharp = require('sharp');
      const edge = Math.floor((await cardBox())?.x ?? W);
      const { data, info } = await sharp(await page.screenshot({ clip: { x: 0, y: 60, width: Math.max(200, edge - 4), height: H - 160 } })).raw().toBuffer({ resolveWithObject: true });
      const want = [230, 0, 76];
      const out = { n: 0, x: 0, y: 0 };
      for (let i = 0; i < info.width * info.height; i += 1) {
        if (want.some((ink, c) => Math.abs(data[i * info.channels + c] - ink) > 12)) continue;
        out.n += 1;
        out.x += i % info.width;
        out.y += 60 + Math.floor(i / info.width);
      }
      return { n: out.n, x: out.x / Math.max(1, out.n), y: out.y / Math.max(1, out.n) };
    };
    /** BODY EDITOR B7 and B9 on a world's card: a speed and a distance tried with the slider held, where that would take it drawn and said; let go, taken back; then the keys that end it. */
    const theAhead = async (at) => {
      await page.locator('[data-inspect-tab="motion"]').click();
      const undo = page.locator('[data-inspect-undo]');
      const ahead = async () => ((await page.locator('[data-inspect-ahead]').count()) === 0 ? '' : (await page.locator('[data-inspect-ahead]').innerText()).trim());
      const does = (what) => page.locator(`[data-inspect-does="${what}"]`);
      const made = { speed: num(await rowText('speed')), distance: num(await rowText('distance')) };
      const same = (key) => async () => near(num(await rowText(key)), made[key]);
      const hold = async (key, to) => {
        const box = await slide(key).boundingBox();
        const [low, high, now] = await slide(key).evaluate((el) => [Number(el.min), Number(el.max), Number(el.value)]);
        const px = (value) => box.x + 8 + ((value - low) / (high - low)) * (box.width - 16);
        const y = box.y + box.height / 2;
        await page.mouse.move(px(now), y);
        await page.mouse.down();
        for (let n = 1; n <= 6; n += 1) { await page.mouse.move(px(now) + ((px(to(low, high, now)) - px(now)) * n) / 6, y); await sleep(120); }
        await sleep(900);
      };
      assert.equal(await ahead(), '', 'on its orbit and nothing tried: nothing said');
      const calm = await lit(at);
      // (Stood back from the world, so that its way is in the picture and not only its face.)
      await page.mouse.move(at.x, at.y);
      for (let n = 0; n < 10; n += 1) { await page.mouse.wheel(0, 120); await sleep(350); }
      await sleep(1500);
      assert.ok((await card()) !== null, 'its card stays open');
      await hold('distance', (low, high, now) => now + (high - low) * 0.06);
      const round = await ahead();
      assert.match(round, /^LET GO AND IT ONCE ROUND|^LET GO AND IT GOES ONCE ROUND/, `DISTANCE held: ${round}`);
      await shot('b7-round');
      await page.mouse.up();
      await until(async () => num(await rowText('distance')) > made.distance * 1.15, 'let go: kept, farther out');
      await undo.click();
      await until(same('distance'), '[ UNDO ]: as far out as it was');
      await hold('speed', (low) => low);
      const falls = await ahead();
      assert.match(falls, /^LET GO AND IT FALLS INTO .+ IN .+/, `SPEED held at nought: ${falls}`);
      await shot('b7-falls');
      // (Its sun is not in the picture from here: arrowheads at the edge say which way.)
      const edge = await reds();
      assert.ok(edge.n >= 60, `the crash is out of the picture: red arrowheads point to it, clear of the card (${edge.n} red pixels)`);
      await picture('b7-card-falls');
      await page.mouse.up();
      await until(async () => /^IT FALLS INTO /.test(await ahead()), 'let go: it falls, and the card goes on saying so');
      await undo.click();
      await until(same('speed'), '[ UNDO ]: as fast as it was');
      console.log(`  ok  the path ahead: "${round}"; "${falls}"; each kept and taken back (${calm} lit cells before)`);
      await does('stop').click();
      await until(async () => /^IT FALLS INTO /.test(await ahead()), '[ STOP ]: it falls');
      await undo.click();
      await until(same('speed'), '[ UNDO ]');
      // BODY EDITOR B9: GOES ROUND, where a heavier world can hold it.
      const rounds = page.locator('[data-inspect-row="circles"] button');
      if ((await rounds.count()) > 1) {
        await oneLine('the motion tab with GOES ROUND');
        const name = (await rounds.nth(1).innerText()).trim();
        await picture('b9-card-goes-round');
        await rounds.nth(1).click();
        await until(async () => / · ROUND /.test((await card())?.line ?? ''), `GOES ROUND ${name}: its card says so`);
        await sleep(4000);
        assert.match((await card()).line, / · ON RAILS · ROUND /, 'four seconds on, still round it');
        await shot('b9-goes-round');
        const said = (await card()).line;
        await undo.click();
        await until(async () => !/ · ROUND /.test((await card())?.line ?? ' · ROUND ') && /ON RAILS/.test((await card()).line), 'taken back: round its sun');
        await until(same('distance'), 'as far out as it was');
        console.log(`  ok  GOES ROUND ${name}: "${said}", and taken back`);
      } else console.log('      no heavier world here can hold this one: no GOES ROUND row');
      await page.locator('[data-inspect-tab="body"]').click();
      for (const what of ['remove', 'nova']) {
        await does(what).click();
        if (what === 'nova') for (const n of [1, 2, 3]) { await shot(`b9-nova-${n}`); await sleep(200); }
        await until(async () => /GONE · YOU (TOOK IT AWAY|BLEW IT UP)/.test((await card())?.text ?? ''), `${what}: its card says GONE`);
        await sleep(5000);
        await shot(`b9-${what}`);
        // (Its sun and the worlds that are left: none of them may go with it. `[ LIVE ]` counts them.)
        const left = async () => Number(/\[ LIVE \] (\d+) BOD/.exec((await page.locator('[data-cyclical-title]').locator('xpath=ancestor-or-self::*[contains(., "LIVE")][1]').innerText().catch(() => page.evaluate(() => document.body.innerText))).replace(/\s+/g, ' '))?.[1] ?? NaN);
        const bodies = await left();
        console.log(`      ${what}: ${bodies} bodies live five seconds on`);
        assert.ok(bodies >= 5, `${what}: its sun and its four other worlds are still there (${bodies})`);
        assert.match(await title(), / · SYSTEM$/, `${what}: back at its sun (${await title()})`);
        await undo.click();
        await until(async () => /ON RAILS/.test((await card())?.line ?? ''), `${what} taken back: on its rails`);
        await sleep(1500);
      }
      await shot('b9-back');
      // Stood back till its sun is in the picture too: the red cross where it would fall in.
      await page.locator('[data-inspect-tab="motion"]').click();
      await page.mouse.move(at.x, at.y);
      for (let n = 0; n < 24 && !/ · SYSTEM$/.test(await title()); n += 1) { await page.mouse.wheel(0, 120); await sleep(350); }
      for (let n = 0; n < 4; n += 1) { await page.mouse.wheel(0, 120); await sleep(350); }
      await sleep(4000);
      if ((await card()) !== null) {
        const before = await reds();
        await hold('speed', (low) => low);
        const cross = await reds();
        await shot('b7-cross');
        await page.keyboard.press('Escape');
        await page.mouse.up();
        console.log(`      from its system: ${cross.n} red pixels with the speed at nought, ${before.n} before, their middle at ${cross.x.toFixed(0)}, ${cross.y.toFixed(0)}`);
        assert.ok(cross.n > before.n + 20, 'the crash is marked in red');
      }
      console.log('  ok  [ STOP ], [ REMOVE ] and [ BLOW UP ], each taken back');
    };

    /** BODY EDITOR B6 on a world's card: of gas, over 0.08 suns and back. */
    const theStar = async () => {
      const id = (await card()).id;
      await page.locator('[data-inspect-row="type"] button', { hasText: '[ GAS ]' }).click();
      await until(async () => /^GAS/.test(await kind()), 'made of gas');
      const unit = async () => (await page.locator('[data-inspect-row="mass"] [data-inspect-unit]').innerText()).trim();
      assert.equal(await unit(), 'EARTHS', 'in EARTHS');
      await typeIn('mass', '26600');
      await until(async () => (await rowText('mass')) === '26,600', `26,600 EARTHS (${await rowText('mass')})`);
      assert.match(await kind(), /^GAS/, 'just under the line: gas');
      await sleep(1000);
      await shot('b6-gas-just-before');
      await typeIn('mass', '26700');
      await until(async () => /^STAR/.test(await kind()), `just over it: a star (${await kind()})`);
      await shot('b6-star-just-after');
      assert.deepEqual([(await card()).id, await rowText('mass'), await unit()], [id, '26,700', 'EARTHS'], 'the same card, the MASS reading on in the same unit');
      await oneLine("the star's card");
      await typeIn('mass', '26000');
      await until(async () => /^GAS/.test(await kind()), 'back under it: dark again');
      console.log(`  ok  ${id} of gas burns at 26,700 EARTHS and is dark at 26,600 and 26,000, its card open throughout`);
      await page.locator('[data-inspect-card] button', { hasText: '[ RESET ]' }).click();
      await until(async () => (await marks()) === 0 && !/LOOSE/.test((await card()).line), 'RESET: as made, on its rails');
      await sleep(1500);
    };

    /** BODY EDITOR B5 on the sun's card. */
    const theCard = async () => {
      // (Read alike to a hundredth: the grains an edit shook loose fall into the sun afterwards, and it truly weighs a little more:
      // 0.601 became 0.602. That, and a world swallowed, is what made *2 on 0.601 read 1.26: the number typed was right.)
      const same = (a, b) => Math.abs(num(a) - num(b)) <= 0.01 * num(b);
      await oneLine("the sun's card");
      await picture('sun-card');
      await until(async () => (await marks()) === 0, 'as made, nothing is marked');
      let m0 = await rowText('mass');
      const r0 = await rowText('radius');
      // (A fifth heavier: the system stays on its rails. Twice as heavy, most suns swallow a world within seconds and weigh more again.)
      await typeIn('mass', '*1.2');
      await until(async () => near(num(await rowText('mass')), 1.2 * num(m0)), `*1.2 on MASS (${m0} -> ${await rowText('mass')})`);
      assert.ok(num(await rowText('radius')) > num(r0) * 1.03, `and the sun swells by the rule (${r0} -> ${await rowText('radius')})`);
      assert.ok((await marks()) >= 2, 'MASS and SIZE are marked');
      await picture('sun-card-heavier');
      await asMade('mass');
      await until(async () => same(await rowText('mass'), m0) && same(await rowText('radius'), r0), `[ AS MADE ] puts MASS and SIZE back (${m0}, ${r0} before)`).catch(async (error) => {
        await shot('b6-as-made-failed');
        throw new Error(`${error.message}; now ${await rowText('mass')}, ${await rowText('radius')}: ${(await card())?.line}`);
      });
      await until(async () => (await marks()) === 0, 'and the marks go');
      console.log(`  ok  *1.2 on MASS (${m0}), [ AS MADE ] puts it back`);

      await hold('radius').click();
      await until(async () => (await hold('radius').getAttribute('aria-pressed')) === 'true', '[ HOLD ] on SIZE is pressed');
      await typeIn('mass', '*1.2');
      await until(async () => near(num(await rowText('mass')), 1.2 * num(m0)), 'MASS x1.2 with SIZE held');
      assert.ok(same(await rowText('radius'), r0), 'SIZE held: the sun stays its size');
      const held = page.locator('[data-inspect-row="radius"]');
      assert.equal(await held.locator('button[data-inspect-number]').count(), 0, "the held row's number can't be typed");
      assert.ok((await held.locator('button', { hasText: '[ + ]' }).isDisabled()) && (await slide('radius').isDisabled()), 'nor slid, nor stepped');
      assert.equal((await hold('radius').innerText()).trim(), '[ HELD ]', 'it says HELD');
      await picture('sun-card-size-held');
      await asMade('mass');
      await until(async () => same(await rowText('mass'), m0), 'back again');
      await hold('density').click();
      await until(async () => (await hold('density').getAttribute('aria-pressed')) === 'true', 'DENSITY held again');
      console.log('  ok  SIZE held: a mass edit leaves the size');

      await open('mass', '999');
      await page.keyboard.press('Escape');
      await page.locator('[data-inspect-box]').waitFor({ state: 'detached', timeout: 5000 });
      await sleep(600);
      assert.ok((await card()) !== null, 'ESC shuts the box, not the card');
      assert.ok(same(await rowText('mass'), m0), 'and changes nothing');
      await typeIn('mass', '');
      assert.ok(same(await rowText('mass'), m0), 'an empty box changes nothing');
      await typeIn('mass', '1e12');
      await until(async () => (await rowText('mass')) === '1,000', `a silly number is held at the most (${await rowText('mass')})`);
      assert.match(await page.locator('[data-inspect-word]').innerText(), /MOST IS 1,000 SUNS/, 'with a word why');
      // (A thousand suns swallows its planets, so RESET, not AS MADE, is what brings the system back, its sun as it was.)
      await page.locator('[data-inspect-card] button', { hasText: '[ RESET ]' }).click();
      await until(async () => (await marks()) === 0 && !/LOOSE/.test((await card()).line), 'RESET puts the system back on its rails, nothing marked');
      assert.equal((await page.locator('[data-inspect-word]').innerText()).trim(), '', 'and the warning goes');
      await sleep(1500);
      assert.ok(same(await rowText('mass'), m0) && same(await rowText('radius'), r0), 'after RESET, MASS and SIZE read as they did at the start');
      console.log('  ok  ESC, an empty box and a silly number; RESET gives MASS and SIZE back');

      const unit = page.locator('[data-inspect-row="mass"] [data-inspect-unit]');
      await unit.click();
      assert.equal((await unit.innerText()).trim(), 'JUPITERS', 'the unit key steps to JUPITERS');
      assert.ok(num(await rowText('mass')) > num(m0) * 900, `the number changes (${m0} SUNS reads ${await rowText('mass')})`);
      assert.equal(await marks(), 0, `the body does not (marked: ${await page.locator('[data-inspect-card] [data-inspect-row]:has([data-inspect-mark])').evaluateAll((all) => all.map((one) => one.getAttribute('data-inspect-row')).join(' '))})`);
      for (let n = 0; n < 3; n += 1) await unit.click();
      assert.ok(same(await rowText('mass'), m0), 'round to SUNS again, the same number');
      console.log('  ok  the unit key changes the number and not the body');

      const title = page.locator('[data-inspect-title]');
      const drag = async (x, y) => {
        const at = await title.boundingBox();
        await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
        await page.mouse.down();
        await page.mouse.move(x, y, { steps: 6 });
        await page.mouse.up();
        await sleep(400);
        return cardBox();
      };
      const low = await drag(W + 300, H + 300);
      const floor = await page.evaluate(() => document.querySelector('[data-sandbox-strip]')?.getBoundingClientRect().top ?? window.innerHeight);
      assert.ok(low.x >= 0 && low.x + low.width <= W + 1 && low.y >= 0 && low.y + low.height <= floor + 1, `dragged past the bottom right, it stays in the window (${JSON.stringify(low)}, the strip from ${floor})`);
      const high = await drag(-300, -300);
      assert.ok(high.x >= 0 && high.y >= 0, `and past the top left (${JSON.stringify(high)})`);
      await shot('card-dragged');
      await title.dblclick();
      await until(async () => (await page.locator('[data-omega-inspect]').getAttribute('data-inspect-placed')) === 'docked', 'two presses dock it again');
      console.log('  ok  dragged past two corners it stays in the window; two presses dock it');

      await page.setViewportSize({ width: 700, height: H });
      await sleep(1200);
      const narrow = await cardBox();
      assert.ok(narrow.x >= 0 && narrow.x + narrow.width <= 701, `in a narrow window the card fits (${JSON.stringify(narrow)})`);
      assert.deepEqual((await card()).wide, [], 'and no row is wider than it');
      await shot('card-narrow');
      await page.setViewportSize({ width: W, height: H });
      await sleep(1200);
      console.log('  ok  a narrow window');

      await page.locator('[data-inspect-row="type"] button', { hasText: '[ HOLE ]' }).click();
      await until(async () => ((await card())?.rows ?? []).includes('reach'), 'made a black hole, the card shows its REACH');
      assert.equal(await page.locator('[data-inspect-hold]').count(), 0, 'a black hole holds nothing');
      await picture('hole-card');
    };

    /** BODY EDITOR B5 on a planet's card: its tabs, a number typed on MOTION. */
    const theTabs = async () => {
      const tabs = await page.locator('[data-inspect-tab]').evaluateAll((all) => all.map((one) => one.getAttribute('data-inspect-tab')));
      assert.deepEqual(tabs, ['body', 'motion', 'surface'], "a world's three tabs");
      for (const tab of tabs) {
        await page.locator(`[data-inspect-tab="${tab}"]`).click();
        await oneLine(`the ${tab} tab`);
        await picture(`world-card-${tab}`);
      }
      await page.locator('[data-inspect-tab="motion"]').click();
      const d0 = await rowText('distance');
      await typeIn('distance', '*1.1');
      await until(async () => near(num(await rowText('distance')), 1.1 * num(d0)), `*1.1 on DISTANCE (${d0} -> ${await rowText('distance')})`);
      await asMade('distance');
      await until(async () => near(num(await rowText('distance')), num(d0)), 'and back');
      await page.locator('[data-inspect-tab="body"]').click();
      console.log(`  ok  a world's tabs, one line a row; DISTANCE typed and put back`);
      // (Measured, not asserted: whether SANDBOX's pause stops the bodies in a galaxy. It decides whether the card may ever
      // have a PAUSE key.)
      const sharp = require('sharp');
      const sky = async () => (await sharp(await page.screenshot({ clip: { x: 0, y: 140, width: 660, height: 440 } })).raw().toBuffer({ resolveWithObject: true }));
      await page.locator('[data-sandbox-key="pause"]').click();
      await sleep(1500);
      const before = await sky();
      await sleep(4000);
      const after = await sky();
      let moved = 0;
      for (let i = 0; i < before.data.length; i += before.info.channels) if (Math.abs(before.data[i] - after.data[i]) + Math.abs(before.data[i + 1] - after.data[i + 1]) > 60) moved += 1;
      console.log(`      PAUSED, four seconds apart: ${moved} pixels of the sky changed`);
      await page.locator('[data-sandbox-key="pause"]').click();
    };
    /** Presses round the middle of the screen, nearest first, until a card that `wanted` takes is open. */
    const press = async (wanted, reach) => {
      const spots = [];
      for (let y = -reach; y <= reach; y += 9) for (let x = -reach; x <= reach; x += 9) spots.push([x, y]);
      spots.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2);
      for (const [x, y] of spots.slice(0, 120)) {
        await page.mouse.click(W / 2 + x, H / 2 + y);
        await sleep(250);
        const open = await card();
        if (open !== null && wanted(open.id)) return { ...open, at: { x: W / 2 + x, y: H / 2 + y } };
      }
      return null;
    };
    const whole = async (open, what) => {
      assert.ok(open.rows.includes('mass') && open.rows.length >= 4, `${what}: its rows (${open.rows.join(', ')})`);
      assert.deepEqual(open.wide, [], `${what}: no row wider than the card`);
      assert.ok(open.box.right <= W && open.box.bottom <= H, `${what}: inside the window (its bottom ${open.box.bottom.toFixed(0)} of ${H})`);
      assert.ok(open.strip === null || open.box.bottom <= open.strip + 1, `${what}: clear of the strip (its bottom ${open.box.bottom.toFixed(0)}, the strip from ${open.strip})`);
      // Playwright's own test of a key: in sight (scrolled to if need be) and nothing over it.
      for (const key of ['[ RESET ]', '[ CLOSE ]']) await page.locator('[data-inspect-card] button', { hasText: key }).click({ trial: true, timeout: 5000 });
      for (const key of open.rows) await page.locator(`[data-inspect-row="${key}"]`).scrollIntoViewIfNeeded();
    };
    /** How many cells are lit (not the dark sky) in an 80-cell box round `at`, from a screenshot of it. */
    const lit = async (at) => {
      const sharp = require('sharp');
      const box = { x: Math.max(0, at.x - 40), y: Math.max(0, at.y - 40), width: 80, height: 80 };
      const { data, info } = await sharp(await page.screenshot({ clip: box })).raw().toBuffer({ resolveWithObject: true });
      let n = 0;
      for (let i = 0; i < data.length; i += info.channels) if (data[i] + data[i + 1] + data[i + 2] > 150) n += 1;
      return n;
    };
    /**
     * BODY EDITOR B9, GOES ROUND: from world to world till a card has the row; then round the world it names, and taken back. A saved scene takes one to each, by the visit written in it: SANDBOX is never left (outside it the
     * settings' window came back and took the keys, and no second world was ever reached).
     */
    const theHost = async () => {
      const rounds = page.locator('[data-inspect-row="circles"] button');
      await page.locator('[data-sandbox-key="scenes"]').click();
      await page.locator('[data-scene-name]').fill('A WORLD');
      await page.locator('[data-sandbox-key="scene-save"]').click();
      await page.locator('[data-scene="A WORLD"]').waitFor({ timeout: 10000 });
      /** The scene's visit made one to world `planet` of system `system`, in this browser's own store. */
      const visit = (system, planet) => page.evaluate(([k, p]) => new Promise((done, no) => {
        const open = indexedDB.open('debaser-cyclical-scenes');
        open.onerror = () => no(open.error);
        open.onsuccess = () => {
          const table = open.result.transaction('scenes', 'readwrite').objectStore('scenes');
          const got = table.get('A WORLD');
          got.onsuccess = () => {
            const scene = JSON.parse(got.result);
            Object.assign(scene.sky.galaxy, { visit: { system: k, planet: p, yaw: 0.6, pitch: -0.3, zoom: 1 }, hold: null });
            const put = table.put(JSON.stringify(scene), 'A WORLD');
            put.onsuccess = () => { open.result.close(); done(); };
          };
        };
      }), [system, planet]);
      const met = [];
      let world = null;
      for (let k = 0; k < 40 && world === null; k += 1) {
        await page.locator('[data-inspect-card] button', { hasText: '[ CLOSE ]' }).click({ timeout: 800 }).catch(() => {});
        await visit(k, 0);
        if ((await page.locator('[data-sandbox-scenes]').count()) === 0) await page.locator('[data-sandbox-key="scenes"]').click();
        await page.locator('[data-scene="A WORLD"] [data-sandbox-key="scene-load"]').click({ timeout: 10000 });
        await sleep(2500);
        const open = await press((id) => id === `s${k}p0`, 18);
        met.push(`${k}${open === null ? ' (not met)' : ''}`);
        if (open === null) continue;
        await page.locator('[data-inspect-tab="motion"]').click();
        await sleep(300);
        if ((await rounds.count()) > 1) world = open;
      }
      assert.ok(world !== null, `a world that can go round another, among the first of systems ${met.join(', ')}`);
      if ((await page.locator('[data-sandbox-scenes]').count()) > 0) await page.locator('[data-sandbox-key="scenes"]').click();
      await oneLine('the motion tab with GOES ROUND');
      await picture('b9-card-goes-round');
      const was = { line: (await card()).line, distance: num(await rowText('distance')), year: num(await rowText('year')) };
      const name = (await rounds.nth(1).innerText()).trim();
      await shot('b9-goes-round-before');
      await rounds.nth(1).click();
      await until(async () => / · ON RAILS · ROUND /.test((await card())?.line ?? ''), `GOES ROUND ${name}: its card says so`);
      const near1 = num(await rowText('distance'));
      await sleep(5000);
      await shot('b9-goes-round');
      const line = (await card()).line;
      assert.match(line, / · ON RAILS · ROUND /, 'five seconds on, still round it');
      assert.ok(near(num(await rowText('distance')), near1) && near1 < was.distance, `as far from it as it was set (${near1} AU, ${was.distance} from its sun before)`);
      for (let n = 0; n < 10; n += 1) { await page.mouse.move(W / 4, H / 2); await page.mouse.wheel(0, 120); await sleep(300); }
      await sleep(1500);
      await shot('b9-goes-round-wide');
      await page.locator('[data-inspect-undo]').click();
      await until(async () => (await card())?.line === was.line && near(num(await rowText('distance')), was.distance) && near(num(await rowText('year')), was.year), '[ UNDO ]: round its sun, as far out as it was');
      console.log(`  ok  ${world.id} (${met.length} worlds looked at) set going round ${name}: "${line}", ${near1} AU from it; taken back: "${was.line}", ${was.distance} AU`);
    };
    /** BODY EDITOR B10: what a scene keeps. The world of the card (its sun set already) is tilted and moved, then let loose; each time saved, the page loaded afresh, the scene loaded, and the cards read again. */
    const theScenes = async (planet, sunWas) => {
      const tab = async (key) => {
        for (const name of ['motion', 'surface', 'body']) {
          if ((await page.locator(`[data-inspect-row="${key}"]`).count()) > 0) return;
          await page.locator(`[data-inspect-tab="${name}"]`).click();
          await sleep(200);
        }
        assert.ok((await page.locator(`[data-inspect-row="${key}"]`).count()) > 0, `a row ${key} on some tab`);
      };
      const read = async (keys) => {
        const out = {};
        for (const key of keys) {
          await tab(key);
          out[key] = await rowText(key);
          out[`${key} marked`] = await page.locator(`[data-inspect-row="${key}"] [data-inspect-mark]`).count();
        }
        return out;
      };
      const live = async () => Number(/\[ LIVE \] (\d+) BOD/.exec((await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' '))?.[1] ?? NaN);
      const save = async (name) => {
        await page.locator('[data-sandbox-key="scenes"]').click();
        await page.locator('[data-scene-name]').fill(name);
        await page.locator('[data-sandbox-key="scene-save"]').click();
        await page.locator(`[data-scene="${name}"]`).waitFor({ timeout: 10000 });
      };
      const loadAfresh = async (name) => {
        await goto();
        await sandbox();
        await page.locator('[data-sandbox-key="scenes"]').click();
        await page.locator(`[data-scene="${name}"] [data-sandbox-key="scene-load"]`).click({ timeout: 10000 });
        await sleep(3000);
        assert.equal(await page.locator('[data-scene-word]').innerText(), `LOADED ${name}`);
        await page.keyboard.press('Escape');
        await sleep(500);
      };
      await tab('axis');
      await typeIn('axis', '41');
      await tab('distance');
      await typeIn('distance', '*1.06');
      assert.doesNotMatch((await card()).line, /LOOSE/, 'still on its rails');
      // (Not its SPEED: on a stretched orbit that is another at every moment.)
      const keys = ['axis', 'distance', 'stretch', 'year', 'mass'];
      const was = await read(keys);
      assert.ok(was['axis marked'] === 1 && was['distance marked'] === 1, `both marked as set (${JSON.stringify(was)})`);
      await shot('b10-rails-saved');
      await save('ON RAILS');
      await loadAfresh('ON RAILS');
      const again = await press((id) => id === planet.id, 60);
      await shot('b10-rails-loaded');
      assert.ok(again !== null, 'the same world in the middle of the picture, and a press opens its card');
      assert.doesNotMatch(again.line, /LOOSE/, 'on its rails');
      assert.deepEqual(await read(keys), was, 'every number as it was saved, and marked as set');
      console.log(`  ok  ${planet.id} tilted and moved on its rails, saved, the page loaded afresh: ${JSON.stringify(was)}`);
      // One let loose: the others stay on their orbits, in the scene as before it.
      // (Its path stood nearly on end first: let loose among the others it ran into the next world two seconds later, as its card said it would, and one body fewer was the truth.)
      await tab('climb');
      await typeIn('climb', '80');
      await page.locator('[data-inspect-does="loose"]').click();
      await until(async () => /LOOSE/.test((await card()).line), '[ LET LOOSE ]');
      await sleep(2000);
      const many = await live();
      assert.ok(many >= 3, `its system is live (${many} bodies)`);
      assert.doesNotMatch((await card()).text, /FALLS INTO/, 'and it is going to hit nothing');
      await shot('b10-loose-saved');
      await save('ONE LOOSE');
      await loadAfresh('ONE LOOSE');
      const first = await live();
      await sleep(12000);
      const later = await live();
      await shot('b10-loose-loaded');
      assert.deepEqual([first, later], [many, many], 'as many bodies as were saved, and still so twelve seconds on');
      const there = await press((id) => id === planet.id, 60);
      assert.ok(there !== null && /LOOSE/.test(there.line), `its card says it is loose (${there?.line})`);
      await page.locator('[data-inspect-card] button', { hasText: '[ RESET ]' }).click();
      await until(async () => !/LOOSE/.test((await card())?.line ?? 'LOOSE') && (await marks()) === 0, '[ RESET ]: as the universe made it, nothing marked');
      const made = await read(['axis', 'distance']);
      assert.ok(made.axis !== was.axis && !near(num(made.distance), num(was.distance)), `and not as it was edited (${JSON.stringify(made)})`);
      console.log(`  ok  let loose, saved and loaded afresh: ${many} bodies, as many twelve seconds on; RESET there goes back to the universe's own (${JSON.stringify(made)})`);
      // The sun of the first scene.
      await loadAfresh('ON RAILS');
      // (Rolled out with the wheel, in SANDBOX: outside it the settings' window comes back and takes the keys.)
      await page.mouse.move(W / 2, H / 2 - 40);
      for (let n = 0; n < 60 && !/ · SYSTEM$/.test(await title()); n += 1) { await page.mouse.wheel(0, 120); await sleep(350); }
      assert.match(await title(), / · SYSTEM$/, 'rolled out to its system');
      await sleep(5000);
      const star = await press((id) => id === sunWas.id, 60);
      await shot('b10-sun-loaded');
      assert.ok(star !== null, 'its sun pressed');
      assert.deepEqual([await rowText('mass'), await rowText('radius'), await marks()], [sunWas.mass, sunWas.radius, sunWas.marks], 'its sun as heavy and as big as it was set');
      console.log(`  ok  and its sun: ${sunWas.mass} SUNS, as set`);
    };
    const heavier = async (what) => {
      const before = await rowText('mass');
      const key = page.locator('[data-inspect-row="mass"] button', { hasText: '[ + ]' });
      for (let n = 0; n < 3; n += 1) {
        await key.click({ timeout: 5000 });
        await sleep(400);
      }
      await sleep(800);
      const after = await rowText('mass');
      assert.notEqual(after, before, `${what}: [ + ] on MASS changes it (${before})`);
      return `MASS ${before} to ${after}`;
    };

    await goto();
    // `--chart`: the page was opened at `?chart=1`. Into a galaxy only as far as it stands whole, then on in a roll at a time, resting: over it the map comes by itself, the chart on it.
    if (CHART) {
      const names = page.locator('[data-post-names] [data-post-name]');
      for (let n = 0; n < 40 && !/ · GALAXY$/.test(await title()); n += 1) {
        await sky('=');
        await sleep(300);
      }
      assert.match(await title(), / · GALAXY$/, 'the = key reaches a galaxy');
      // (The sky bare from here, as SANDBOX's own rule puts every window away: the map is made on the sky its picture is of.)
      await page.evaluate(() => document.documentElement.setAttribute('data-sandbox', ''));
      await page.mouse.move(W - 160, H - 220);
      let came = 0;
      for (let n = 0; n < 10 && came < 3; n += 1) {
        await sleep(5000);
        came = await names.count();
        console.log(`      rest ${n}: ${came} names; ${await title()}`);
        if (came < 3) await sky('=');
      }
      await sleep(3000);
      await shot('chart-map');
      came = await names.count();
      assert.ok(await page.evaluate(() => [...document.querySelectorAll('[data-post-names] [data-post-name]')].every((one) => one.getBoundingClientRect().right <= innerWidth)), 'no name hangs over the window');
      assert.ok(await page.evaluate(() => document.querySelector('[data-cyclical-readout]').getBoundingClientRect().right <= innerWidth), 'the corner words stay in the window');
      assert.ok(came >= 3, `at rest over a galaxy its map comes (${came} names; ${await title()})`);
      const corner = (await page.locator('[data-cyclical-readout]').innerText()).replace(/\s+/g, ' ');
      assert.match(corner, /CHARTED SUNS/, `and the corner says the chart (${corner.slice(0, 200)})`);
      assert.deepEqual(errors, [], 'no page errors (chart)');
      console.log(`  ok  the chart: ${came} names on the map; ${corner.slice(0, 160)}`);
      console.log('drive-cyclical-edit --chart: OK');
      return;
    }
    const dived = await dive();
    if (!/SYSTEMS IN VIEW/.test(dived)) {
      // The sky bare (SANDBOX's own rule puts every window away): what the = key had to dive into.
      await page.evaluate(() => document.documentElement.setAttribute('data-sandbox', ''));
      await sleep(1500);
      await shot('dive-missed');
    }
    assert.ok(/SYSTEMS IN VIEW/.test(dived), `the = key dives into a galaxy (${dived.slice(0, 100)}; ${await title()}; page errors: ${errors.join(' | ').slice(0, 400) || 'none'}; console: ${said.join(' | ').slice(0, 600) || 'none'})`);
    await knob('nearest');
    await sleep(5000);
    await shut();
    await sandbox();
    // The flight ends going round a sun, at the middle of the screen: its card first.
    // A press on a planet rides with it, and the sun leaves the middle: from another stand then (the next sun, or FOLLOW's
    // round back to the sun), up to four.
    let sun = await press((id) => /^s[0-9]+b?$/.test(id), 60);
    for (let n = 0; n < 4 && sun === null; n += 1) {
      for (let e = 0; e < 5 && (await page.evaluate(() => document.documentElement.hasAttribute('data-sandbox'))); e += 1) {
        await page.keyboard.press('Escape');
        await sleep(600);
      }
      await knob(n % 2 === 0 ? 'nearest' : 'follow');
      await sleep(6000);
      await shut();
      await sandbox();
      sun = await press((id) => /^s[0-9]+b?$/.test(id), 60);
    }
    if (sun === null) {
      await shot('sun-missed');
      const there = await page.evaluate(() => ({ sandbox: document.documentElement.hasAttribute('data-sandbox'), strip: document.querySelector('[data-sandbox-strip]') !== null, holder: document.querySelector('[data-omega-inspect]')?.outerHTML.slice(0, 300) ?? null, top: document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.outerHTML.slice(0, 200) }));
      console.log(`      no card: ${JSON.stringify(there)}; title ${await title()}; page errors: ${errors.join(' | ').slice(0, 600) || 'none'}; console: ${said.join(' | ').slice(0, 900) || 'none'}`);
    }
    assert.ok(sun !== null, 'pressing the sun at the middle opens its card');
    console.log(`      ${sun.id}: ${sun.line} (${sun.rows.join(', ')})`);
    await shot('card-sun');
    await whole(sun, "the sun's card");
    const why = page.locator('[data-inspect-why]');
    if (!WHY) assert.equal(await why.count(), 0, 'with no ?why=1 the card says no why');
    else {
      assert.equal(await why.count(), 1, "at ?why=1 the sun's card says why");
      const told = (await why.innerText()).trim();
      assert.match(told, /^WHY: (BORN|SET BY)/, 'and it begins at its birth');
      await picture('sun-card-why');
      await shot('sun-why');
      assert.deepEqual(errors, [], 'no page errors (why)');
      console.log(`  ok  ${sun.id} (${sun.line}) ${told}`);
      console.log('drive-cyclical-edit --why: OK');
      return;
    }
    const quick = arg('--only', '') === 'undo';
    const kept = arg('--only', '') === 'scenes';
    const host = arg('--only', '') === 'host';
    // (A scene's sun is set and stays so: BODY EDITOR B10.)
    const sunKept = {};
    if (kept) {
      const was = await rowText('mass');
      await typeIn('mass', '*1.05');
      await until(async () => near(num(await rowText('mass')), 1.05 * num(was)) && (await marks()) > 0, `the sun a twentieth heavier (${was})`);
      assert.doesNotMatch((await card()).line, /LOOSE/, 'on its rails');
      Object.assign(sunKept, { id: sun.id, mass: await rowText('mass'), radius: await rowText('radius'), marks: await marks() });
    } else if (host) console.log('      (its sun left as it is)');
    else if (quick) await theUndo();
    else {
    const suns = await heavier("the sun's card");
    await shot('card-sun-heavier');
    console.log(`  ok  the sun's card: ${sun.rows.length} rows, ${suns}`);
    // BODY EDITOR B6, feedback B: ten presses in all: its system may go loose, and the sun stays in sight, its system visited.
    {
      const key = page.locator('[data-inspect-row="mass"] button', { hasText: '[ + ]' });
      for (let n = 0; n < 7; n += 1) {
        await key.click({ timeout: 5000 });
        await sleep(250);
      }
      await sleep(3000);
      assert.match(await title(), / · (SYSTEM|PLANET)$/, `a sun ten presses heavier: still at its system (${await title()}; ${(await card()).line})`);
      assert.ok((await lit(sun.at)) >= 12, 'and there is light where it was pressed');
      await shot('card-sun-ten');
      console.log(`  ok  a sun ten presses heavier stays in sight (${(await card()).line})`);
    }
    await page.locator('[data-inspect-card] button', { hasText: '[ RESET ]' }).click();
    await theCard();
    await page.locator('[data-inspect-card] button', { hasText: '[ RESET ]' }).click();
    await sleep(1500);
    // (RESET flies back to the system: the sky is still again after about five seconds.)
    await sleep(6500);
    await theDrag();
    }
    await page.setViewportSize({ width: W, height: H });
    if (!kept) await page.locator('[data-inspect-card] button', { hasText: '[ RESET ]' }).click();
    await sleep(6500);
    await page.locator('[data-inspect-card] button', { hasText: '[ CLOSE ]' }).click();
    await sleep(500);
    assert.equal(await card(), null, '[ CLOSE ] puts the card away');
    for (let n = 0; n < 4 && (await page.evaluate(() => document.documentElement.hasAttribute('data-sandbox'))); n += 1) {
      await page.keyboard.press('Escape');
      await sleep(600);
    }
    await knob('follow');
    await sleep(4000);
    await shut();
    await sandbox();
    let planet = await press((id) => !/^s[0-9]+b?$/.test(id), 60);
    // (Another stand when a world hides behind another or a sister sun is nearer: the nearest sun with the most worlds, and its first.)
    for (let n = 0; n < 4 && planet === null; n += 1) {
      await shot(`planet-missed-${n}`);
      for (let e = 0; e < 5 && (await page.evaluate(() => document.documentElement.hasAttribute('data-sandbox'))); e += 1) {
        await page.keyboard.press('Escape');
        await sleep(600);
      }
      await knob('big');
      await sleep(7000);
      await knob('follow');
      await sleep(5000);
      await shut();
      await sandbox();
      planet = await press((id) => !/^s[0-9]+b?$/.test(id), 60);
    }
    assert.ok(planet !== null, 'pressing the planet followed opens its card');
    console.log(`      ${planet.id}: ${planet.line} (${planet.rows.join(', ')})`);
    await shot('card-1');
    await whole(planet, 'the first card');
    if (host) {
      await theHost(planet);
      assert.deepEqual(errors, [], 'no error on the page');
      console.log('drive-cyclical-edit: a world goes round another, and back');
      return;
    }
    if (kept) {
      await theScenes(planet, sunKept);
      assert.deepEqual(errors, [], 'no error on the page');
      console.log('drive-cyclical-edit: a saved scene comes back as it was left');
      return;
    }
    if (quick) {
      await theAhead(planet.at);
      assert.deepEqual(errors, [], 'no error on the page');
      console.log('drive-cyclical-edit: UNDO, COPY, PASTE, the path ahead and the keys that end a body do what they say');
      return;
    }
    // BODY EDITOR F1: the planet stays where it was pressed through its mass edit and after (the camera held on it, not its sun).
    const litBefore = await lit(planet.at);
    const one = await heavier('the first card');
    await shot('card-1-heavier');
    await sleep(5000);
    const litLater = await lit(planet.at);
    await shot('card-1-later');
    // (It may have turned its night side by now: then a press where it was still opens its card.)
    let there = litLater >= litBefore * 0.4;
    if (!there) {
      await page.locator('[data-inspect-card] button', { hasText: '[ CLOSE ]' }).click();
      await sleep(500);
      await page.mouse.click(planet.at.x, planet.at.y);
      await until(async () => (await card()) !== null, 'a press where the planet was opens a card');
      there = (await card()).id === planet.id;
    }
    assert.ok(litBefore >= 12 && there, `the planet stays where it was pressed through its mass edit (lit cells round it: ${litBefore} before, ${litLater} five seconds after)`);
    console.log(`  ok  the planet stays in view through its mass edit (lit cells round where it was pressed: ${litBefore} before, ${litLater} five seconds after)`);
    // BODY EDITOR B6, feedback A: ten presses in all, far enough to let its moons go: still the world you are at.
    assert.match(await title(), / · PLANET$/, 'at a world the corner says PLANET');
    {
      const key = page.locator('[data-inspect-row="mass"] button', { hasText: '[ + ]' });
      for (let n = 0; n < 7; n += 1) {
        await key.click({ timeout: 5000 });
        await sleep(250);
      }
      await sleep(3000);
      assert.match(await title(), / · PLANET$/, `ten presses heavier, still PLANET (${await title()}; ${(await card()).line})`);
      await shot('card-1-ten');
      console.log(`  ok  ten presses heavier the corner still says PLANET (${(await card()).line})`);
    }
    assert.deepEqual(errors, [], 'no page errors (the card)');
    console.log(`  ok  a body's card in a real browser: ${planet.id}, ${planet.rows.length} rows, ${one}`);
    await page.locator('[data-inspect-card] button', { hasText: '[ RESET ]' }).click();
    await sleep(1000);
    await theTabs();
    await theStar();
    await shot('card-world');
    // ESC with the keyboard in the card closes the card, and only the card.
    await page.locator('[data-inspect-tab="body"]').focus();
    await page.keyboard.press('Escape');
    await until(async () => (await card()) === null, 'ESC closes the card');
    assert.ok(await page.evaluate(() => document.documentElement.hasAttribute('data-sandbox')), 'and stays in SANDBOX');
    assert.deepEqual(errors, [], 'no page errors (the editor)');
    console.log('  ok  ESC closes the card and stays in SANDBOX');

    // The scenes.
    const where = await title();
    await page.locator('[data-sandbox-key="scenes"]').click();
    await page.locator('[data-sandbox-scenes]').waitFor({ timeout: 5000 });
    await page.locator('[data-scene-name]').fill('test one');
    await page.locator('[data-sandbox-key="scene-save"]').click();
    await page.locator('[data-scene="TEST ONE"]').waitFor({ timeout: 10000 });
    assert.equal(await page.locator('[data-scene-word]').innerText(), 'SAVED TEST ONE', 'it says it is saved');
    const strip = await page.evaluate(() => {
      const el = document.querySelector('[data-sandbox-strip]');
      const box = el.getBoundingClientRect();
      return { left: box.left, right: box.right, bottom: box.bottom, over: el.scrollWidth - el.clientWidth };
    });
    assert.ok(strip.left >= 0 && strip.right <= W && strip.bottom <= H && strip.over <= 1, `the strip with its scenes fits the window (${JSON.stringify(strip)})`);
    await shot('scenes');
    await page.keyboard.press('Escape');
    await page.locator('[data-sandbox-scenes]').waitFor({ state: 'detached', timeout: 5000 });
    assert.ok(await page.evaluate(() => document.documentElement.hasAttribute('data-sandbox')), 'ESC shuts the scenes and stays in SANDBOX');
    console.log(`  ok  [ SCENES ]: saved (in "${where}"), listed, ESC shuts the row only`);

    await goto();
    assert.ok(/ · COSMOS$/.test(await title()), `the page loaded afresh is on the web (${await title()})`);
    await sandbox();
    await page.locator('[data-sandbox-key="scenes"]').click();
    await page.locator('[data-scene="TEST ONE"] [data-sandbox-key="scene-load"]').click({ timeout: 10000 });
    await sleep(3000);
    const back = await title();
    assert.equal(await page.locator('[data-scene-word]').innerText(), 'LOADED TEST ONE', 'it says it is loaded');
    assert.ok(/ · (GALAXY|SYSTEM|PLANET)$/.test(back), `the galaxy is back (${back}; saved in ${where})`);
    await shot('scenes-loaded');
    const gone = page.locator('[data-scene="TEST ONE"] [data-sandbox-key="scene-delete"]');
    await gone.click();
    assert.equal(await gone.innerText(), '[ SURE? ]', '[ DELETE ] asks once more');
    await gone.click();
    await page.locator('[data-scene="TEST ONE"]').waitFor({ state: 'detached', timeout: 5000 });
    assert.deepEqual(errors, [], 'no page errors (the scenes)');
    console.log(`  ok  after the page is loaded afresh the scene is still there; [ LOAD ] puts it back (${back}); [ DELETE ] asks, then it is gone`);
    await context.close();
  } catch (error) {
    // (Red: what was on the screen is kept, or nobody can say afterwards what it saw.)
    const page = browser.contexts()[0]?.pages()[0];
    const kept = path.join(shots ?? path.join(__dirname, '..', 'Temp', 'shots'), 'cyclical-edit-red.png');
    fs.mkdirSync(path.dirname(kept), { recursive: true });
    if (page !== undefined) await page.screenshot({ path: kept }).then(() => console.error(`  what it saw: ${kept}`), () => {});
    throw error;
  } finally {
    await browser.close();
  }
  console.log('drive-cyclical-edit: OK');
}

main().catch((error) => {
  console.error(`drive-cyclical-edit: FAILED: ${error && error.message ? error.message : error}`);
  process.exit(1);
});
