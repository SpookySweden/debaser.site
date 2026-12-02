// Drives the app's self-test page (android-app/app/src/debug/assets/selftest/index.html) in Chromium with a pretend
// bridge object, to prove the three burst items written 2026-12-02: a picked file's bytes are read, full screen goes
// on and comes back, and the page-made save link is a blob: address. The app itself is proved on the phone.
const path = require('path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

(async () => {
  const page_ = path.resolve(__dirname, '..', 'android-app/app/src/debug/assets/selftest/index.html');
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  const page = await browser.newPage();
  await page.addInitScript(() => {
    // Answers nothing: every ask times out, which the page survives. Enough for the tapped items.
    window.debaserShell = { postMessage() {}, onmessage: null };
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file:///' + page_.replace(/\\/g, '/'));
  await page.waitForFunction(() => /passed/.test(document.getElementById('sum').textContent), null, { timeout: 60000 });

  const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
  await page.setInputFiles('#pick-image', { name: 'tiny.png', mimeType: 'image/png', buffer: png });
  await page.setInputFiles('#pick-any', [
    { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') },
    { name: 'empty.bin', mimeType: '', buffer: Buffer.alloc(0) },
  ]);
  await page.click('#b-full');
  await page.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 5000 }).catch(() => {});
  const wasFull = await page.evaluate(() => !!document.fullscreenElement);
  await page.evaluate(() => document.exitFullscreen && document.fullscreenElement && document.exitFullscreen());
  await page.waitForTimeout(500);
  const href = await page.getAttribute('#b-made', 'href');
  const lines = await page.$$eval('#out li', (li) => li.map((l) => l.className.toUpperCase() + ' ' + l.textContent));
  const sum = await page.textContent('#sum');
  await browser.close();

  const want = (name) => lines.find((l) => l.includes(name));
  const checks = [
    ['picture picked and read', /^PASS pick-picture-readable .*tiny\.png, 16 B, image\/png, starts 89 50 4e 47/.test(want('pick-picture-readable') || '')],
    ['two files picked, the empty one too', /^PASS pick-any-readable  \(2 file\(s\).*a\.txt, 5 B.*empty\.bin, 0 B/.test(want('pick-any-readable') || '')],
    ['full screen went on', wasFull],
    ['full screen came back and said so', /^PASS full-screen-on-and-off/.test(want('full-screen-on-and-off') || '')],
    ['the page-made save link is a blob: address', /^blob:/.test(href || '')],
    ['the summary counts the tapped lines', /passed/.test(sum)],
    ['no page errors', errors.length === 0],
  ];
  for (const [name, ok] of checks) console.log((ok ? 'PASS  ' : 'FAIL  ') + name);
  if (errors.length) console.log('page errors: ' + errors.join(' | '));
  for (const l of lines.filter((l) => /pick|full/.test(l))) console.log('  ' + l);
  const failed = checks.filter((c) => !c[1]).length;
  console.log(failed ? `${failed} FAILED` : `ALL ${checks.length} PASS`);
  process.exit(failed ? 1 : 0);
})();
