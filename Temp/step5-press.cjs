// STARFIELDPLUS-3 step 5, the coordinator's condition 3: at 1366 x 768 with the head filled (meters after ~35 s), the feet of
// [ RECORD POINTER ], [ PHOTO ] and BLACK HOLES against the window's, and [ BLACK HOLES ] and [ PHOTO ] still answer a press
// (the point pressed is the control itself, not something over it; the slider moves; PHOTO hands over a picture).
//   node Temp/step5-press.cjs --base http://localhost:3219
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { findChrome } = require('../scripts/browser.cjs');
const BASE = process.argv.includes('--base') ? process.argv[process.argv.indexOf('--base') + 1] : 'http://localhost:3219';
const WINDOW = '[data-dock-window="aquarium"]';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true });
  await context.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem('debaser.site.backdrop.v2', 'starfieldplus');
        sessionStorage.setItem('seeded', '1');
      }
    } catch (error) {}
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await sleep(2500);
  for (let n = 0; n < 3 && (await page.locator(WINDOW).count()) === 0; n += 1) {
    await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(WINDOW).waitFor({ timeout: 20000 }).catch(() => {});
  }
  await page.locator(WINDOW).waitFor({ timeout: 20000 });
  await sleep(35000);
  const m = await page.evaluate((sel) => {
    const win = document.querySelector(sel);
    const body = win.querySelector('[data-dock-body]') ?? win;
    const inner = body.getBoundingClientRect().bottom;
    const head = win.querySelector('[data-backdrop-meters]').getBoundingClientRect();
    const foot = (el) => (el === null ? null : Math.round(el.getBoundingClientRect().bottom * 10) / 10);
    const holes = win.querySelector('input[data-backdrop-knob="holes"]');
    const holesRow = holes?.closest('label') ?? holes?.parentElement ?? null;
    const record = [...win.querySelectorAll('button')].find((b) => /RECORD POINTER/.test(b.textContent ?? '')) ?? null;
    return {
      inner: Math.round(inner * 10) / 10,
      headLines: Math.round(head.height),
      holes: foot(holesRow),
      holesInput: foot(holes),
      photo: foot(win.querySelector('[data-backdrop-knob="photo"]')),
      record: foot(record),
    };
  }, WINDOW);
  console.log(`at 1366 x 768, head ${m.headLines}px tall: the window's inner foot ${m.inner}; BLACK HOLES row ${m.holes} (its slider ${m.holesInput}), [ PHOTO ] ${m.photo}, [ RECORD POINTER ] ${m.record}`);
  for (const [name, f] of [['BLACK HOLES', m.holes], ['PHOTO', m.photo], ['RECORD POINTER', m.record]]) console.log(`  ${name}: ${f > m.inner ? `cut ${(f - m.inner).toFixed(1)} px` : 'inside'}`);

  // BLACK HOLES answers a press: the middle of its slider is the slider itself, and a press at its far left sets it low.
  const holes = page.locator(`${WINDOW} input[data-backdrop-knob="holes"]`);
  const box = await holes.boundingBox();
  const before = await holes.inputValue();
  const atMiddle = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.getAttribute('data-backdrop-knob') ?? document.elementFromPoint(x, y)?.tagName, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  assert.equal(atMiddle, 'holes', `the middle of the BLACK HOLES slider is the slider (${atMiddle})`);
  await page.mouse.click(box.x + 3, box.y + box.height / 2);
  await sleep(400);
  const after = await holes.inputValue();
  assert.notEqual(after, before, `a press on BLACK HOLES moves it (${before} -> ${after})`);
  console.log(`  BLACK HOLES answers a press: ${before} -> ${after}`);
  await page.mouse.click(box.x + box.width * (Number(before) / 100), box.y + box.height / 2);
  await sleep(400);
  console.log(`  (pressed back: ${await holes.inputValue()})`);

  // PHOTO answers a press: a real mouse press at its middle hands over a picture.
  const photo = page.locator(`${WINDOW} [data-backdrop-knob="photo"]`);
  const pb = await photo.boundingBox();
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.mouse.click(pb.x + pb.width / 2, pb.y + pb.height / 2)]);
  console.log(`  [ PHOTO ] answers a press: ${download.suggestedFilename()}`);
  await browser.close();
  console.log('step5-press: ok');
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
