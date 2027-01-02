#!/usr/bin/env node
/**
 * SUNS UP CLOSE BY THE ADDRESS (`?faces=1`, `?faces=young` and its like: `app/lib/backdrops/starfieldplus/sun-face-switch.ts`), in a real browser on mock data. Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-sun-faces.cjs --built [--shots Temp/shots] [--only young,ground]
 *
 * One page after another, each opened at a place of SUN_PLACES, and looked at twice, two seconds apart:
 *   1 a sun fills the middle (on the ground: the upper half), in one strong colour (an ember: a small one; a rainbow sun: any colour)   2 its face moves   3 the corner's hour is that sun's   4 `?faces=1` alone opens the page as ever, at today's hour
 *   5 the page throws nothing
 */
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'http://localhost:3000'), SHOTS = opt('--shots', 'Temp/shots'), ROOT = path.join(__dirname, '..');
const table = fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/starfieldplus/sun-face-switch.ts'), 'utf8');
const ALL = [...table.matchAll(/^ {2}([a-z]+): \{ cycle: (\d+), at: ([\d.]+)/gm)].map(([, name, cycle, at]) => ({ name, cycle: Number(cycle), at: Number(at) }));
const places = ALL.filter((p) => !process.argv.includes('--only') || opt('--only', '').split(',').includes(p.name));
if (places.length === 0) throw new Error('no places in sun-face-switch.ts');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
setTimeout(() => { console.error('drive-sun-faces: stopped at its 12-minute limit'); process.exit(3); }, 12 * 60_000).unref();
fs.mkdirSync(SHOTS, { recursive: true });
const GROUNDS = ['ground', 'sea'];
let red = 0;
const say = (right, text) => { if (!right) red += 1; console.log(`${right ? 'ok ' : 'RED'} ${text}`); };
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] }), errors = [];
  const visit = async (search, name) => {
    const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
    await context.addInitScript(() => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, detail: 'high', colours: 'true', minutes: 10 })); localStorage.setItem('debaser.site.theme.v3', 'signal'); });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(`${search}: ${error}`));
    await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => {});
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await sleep(3000);
    /** What stands in a square of 160 points round the middle (on the ground, above it): how much of it is lit, how strong its colour, and its cells. */
    const look = async () => {
      const shot = await page.screenshot();
      return { shot, ...(await page.evaluate(async ({ url, up }) => {
        const image = await createImageBitmap(await (await fetch(url)).blob()), pen = new OffscreenCanvas(image.width, image.height).getContext('2d');
        pen.drawImage(image, 0, 0);
        const { data } = pen.getImageData((image.width >> 1) - 80, (image.height >> 1) - 80 - up, 160, 160), cells = [];
        let [lit, colour] = [0, 0];
        for (let y = 2; y < 160; y += 4) for (let x = 2; x < 160; x += 4) { const k = (y * 160 + x) * 4, top = Math.max(data[k], data[k + 1], data[k + 2]); cells.push(data[k] * 65536 + data[k + 1] * 256 + data[k + 2]); if (top > 120) { lit += 1; colour += (top - Math.min(data[k], data[k + 1], data[k + 2])) / top; } }
        return { lit: lit / cells.length, colour: colour / Math.max(1, lit), cells };
      }, { url: `data:image/png;base64,${shot.toString('base64')}`, up: GROUNDS.includes(name) ? 250 : 0 })) };
    };
    const one = await look();
    await sleep(2000);
    const two = await look();
    const words = await page.evaluate(() => ['title', 'galaxy', 'where'].map((x) => document.querySelector(`[data-cyclical-${x}]`)?.textContent).filter(Boolean).join(' | '));
    fs.writeFileSync(path.join(SHOTS, `sun-faces-${name}.png`), one.shot);
    await context.close();
    return { ...one, moved: one.cells.reduce((n, c, i) => n + (c === two.cells[i] ? 0 : 1), 0) / one.cells.length, words, cycle: Number(/CYCLE ([\d,]+)/.exec(words)?.[1].replace(/,/g, '') ?? NaN) };
  };
  for (const { name, cycle } of places) {
    const v = await visit(`?faces=${name}`, name);
    const ember = name === 'ember', plain = GROUNDS.includes(name);
    say(v.lit > (ember ? 0.15 : 0.9) && (ember || v.colour > (plain ? 0.2 : 0.6)) && (ember || v.moved > 0.05) && v.cycle === cycle, `${name}: lit ${v.lit.toFixed(2)}, colour ${v.colour.toFixed(2)}, moved ${v.moved.toFixed(2)}, cycle ${v.cycle} (${v.words.slice(0, 150)})`);
  }
  const alone = await visit('?faces=1', 'alone');
  say(alone.cycle !== places[0].cycle && Number.isFinite(alone.cycle), `?faces=1 alone: today's own hour (cycle ${alone.cycle})`);
  say(errors.length === 0, `the page throws nothing ${errors[0] ?? ''}`);
  await browser.close();
  console.log(red ? 'RED' : 'GREEN');
  process.exit(red ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
