/* eslint-disable */
/* THE WHOLE ROAD ridden on a real machine: how long till the universe is there, and at each stage, in motion (the hand turning it) and at rest, how many pictures a second the sky gets; a picture of both.
   --base <address> [--out dir] [--size 2400x1292] [--seconds 5] [--stages whole,one,half,quarter] [--soft: with the processor, only to see that the page lives]. Through laptop.cjs, or Temp/run-mock-drive.cjs. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { chromium } = require('playwright-core');
const { findChrome } = require(fs.existsSync(path.join(__dirname, 'browser.cjs')) ? './browser.cjs' : '../../scripts/browser.cjs');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, soft = process.argv.includes('--soft');
const BASE = opt('base'), OUT = opt('out', fs.existsSync(path.join(process.cwd(), 'out')) ? 'out' : 'Temp/WHOLE-RIDE/out'), SIZE = opt('size', '2400x1292').split('x').map(Number), SECONDS = +opt('seconds', 5), STAGES = opt('stages', 'whole,one,half').split(','), NOTCHES = { whole: 0, one: 6, half: 3, quarter: 3 };
if (!soft && os.hostname().toUpperCase() === 'SERVER') throw Error('speed is never measured on SERVER');
setTimeout(() => { console.log('(stopped at 20 minutes)'); process.exit(3); }, 20 * 60_000).unref();
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), args: soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] : ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--hide-scrollbars'] });
  try { for (const CELL of opt('cells', '4').split(',').map(Number)) {
    const context = await browser.newContext({ viewport: { width: SIZE[0], height: SIZE[1] }, deviceScaleFactor: 1 });
    await context.addInitScript((cell) => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell, colours: 'true' })); localStorage.setItem('debaser.site.theme.v3', 'signal'); }, CELL);
    const P = CELL === 4 ? '' : 'dots-' + CELL + '-'; console.log('RIDE  DOTS OF ' + CELL + ' PIXELS: ' + Math.floor(SIZE[0] / CELL) + ' x ' + Math.floor(SIZE[1] / CELL));
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage(), wait = (ms) => page.waitForTimeout(ms), errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (/THE WHOLE|WebGPU/i.test(m.text())) console.log('   page:', m.text().slice(0, 300)); });
    const opened = performance.now();
    await page.goto(`${BASE}/forum?truemap=674&whole=1`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 });
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    const read = () => page.evaluate(() => { const at = document.querySelector('[data-cyclical-whole]'); return { line: at?.textContent ?? '', who: at?.getAttribute('data-cyclical-whole') ?? 'the web', told: Object.fromEntries((at?.getAttribute('data-cyclical-told') ?? '').split(' ').reduce((all, word, i, list) => (i % 2 ? [...all, [list[i - 1], Number(word)]] : all), [])), time: /TIME ([\d:]+)/.exec(document.body.innerText)?.[1] ?? '', now: performance.now() }; });
    const roll = async (way, times) => { for (let i = 0; i < times; i += 1) { await page.mouse.wheel(0, way * 100); await wait(260); } };
    await wait(1500); await page.mouse.move(SIZE[0] * 0.5, SIZE[1] * 0.47); await page.keyboard.press('w'); await wait(1500);
    await roll(1, 2); while (/GATHERING|^$/.test((await read()).line) && performance.now() - opened < 150_000) await wait(200);
    console.log(`RIDE  ${os.hostname()}: the universe was there ${((performance.now() - opened) / 1000).toFixed(1)} s after the page was asked for; drawn by: ${(await read()).who}`);
    // (And once more, as on any later visit: what was made ready is laid by in the browser.)
    if (!process.argv.includes('--once')) { await wait(4000); const again = performance.now(); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 }); await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await wait(1500); await page.mouse.move(SIZE[0] * 0.5, SIZE[1] * 0.47); await page.keyboard.press('w'); await wait(1500); await roll(1, 2); while (/GATHERING|^$/.test((await read()).line) && performance.now() - again < 150_000) await wait(50); console.log(`RIDE  the second time: ${((performance.now() - again) / 1000).toFixed(1)} s (of them about 3.5 the ride's own waiting)`); }
    for (let i = 0; i < 12 && !/ENTIRE/.test((await read()).line); i += 1) { await roll(1, 2); await wait(1500); }
    for (const stage of STAGES) {
      await roll(-1, NOTCHES[stage]); await wait(stage === 'whole' ? 1000 : 3500);
      const words = await read(), wide = /WINDOW IS ([\d.]+ \w+)/.exec(words.line)?.[1] ?? 'ALL OF IT';
      const many = async (work) => { const a = await read(); await work(); await wait(1100); const b = await read(); return (((b.told.laid ?? 0) - (a.told.laid ?? 0)) * 1000) / (b.now - a.now); };
      // (The corner tells its numbers once a second or so: over some seconds that is near enough.)
      const rest = await many(() => wait(SECONDS * 1000));
      const [x, y] = [SIZE[0] * 0.5, SIZE[1] * 0.47];
      await page.mouse.move(x, y); await page.mouse.down();
      const fines = []; let last = {};
      // (The drawer needs some seconds of turning before it has settled: those are not counted.)
      await page.mouse.move(SIZE[0] * 0.5, SIZE[1] * 0.47); await page.mouse.down(); for (const t0 = performance.now(), n = { at: 0 }; performance.now() - t0 < 6000; n.at += 1) { await page.mouse.move(SIZE[0] * 0.5 + 260 * Math.sin(n.at / 40), SIZE[1] * 0.47 + 40 * Math.sin(n.at / 55)); await wait(8); } await page.mouse.up();
      let taken = false; const moving = await many(async () => { const t0 = performance.now(); for (let n = 1; performance.now() - t0 < SECONDS * 1000 + 3100; n += 1) { await page.mouse.move(x + 260 * Math.sin(n / 40), y + 40 * Math.sin(n / 55)); await wait(8); if ((performance.now() - t0) / 500 > fines.length) { const { told } = await read(); fines.push(`${(told.fine ?? 0).toFixed(2)}/${((told.points ?? 0) / 1e6).toFixed(2)}M/${(told.ms ?? 0).toFixed(1)}/${told.beats ?? '?'}`); last = told; } if (!taken && performance.now() - t0 > SECONDS * 500) { taken = true; await page.screenshot({ path: path.join(OUT, `${P}${stage}-moving.png`) }); } } });
      // (From the moment the eye stands: what one sees after half a second, one and two.)
      await page.mouse.up(); const stood = performance.now(), after = [];
      for (const s of [0.5, 1, 2]) { while (performance.now() - stood < s * 1000) await wait(20); await page.screenshot({ path: path.join(OUT, `${P}${stage}-rest-${s}.png`) }); const { told } = await read(); after.push(`${((performance.now() - stood) / 1000).toFixed(1)} s: ${told.rests ?? '?'} pictures together, ${((told.points ?? 0) / 1e6).toFixed(2)}M points, ${(told.ms ?? 0).toFixed(1)} ms`); }
      console.log(`RIDE  ${stage}: cycle 674, minute ${words.time}, ${wide} across, the place under the window's middle; pictures a second: moving ${moving.toFixed(1)}, at rest ${rest.toFixed(1)}; ${words.who}`);
      { const beats = last.beats ?? 1, goal = 60 / beats; console.log(`RIDE  ${stage}, turning: a picture at every ${beats === 1 ? '' : `${beats}nd `}beat (${goal} a second wanted), ${Math.max(0, 100 * (1 - moving / goal)).toFixed(0)} in 100 of them missed; from one picture to the next ${(last.gap ?? 0).toFixed(1)} ms in the middle, one in twenty over ${(last.late ?? 0).toFixed(1)}`); }
      const { told } = await read();
      console.log(`RIDE  ${stage}, turning, every half second, points' share / points / the card's ms / beats: ${fines.join(' ')}`);
      console.log(`RIDE  ${stage}, standing: ${after.join(' · ')}`);
      console.log(`RIDE  ${stage}, the card's passes, ms: ${Object.entries(told).filter(([k]) => !['laid', 'fine', 'points', 'rests', 'beats', 'ms', 'gap', 'late'].includes(k)).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(' · ') || 'its clock is silent'}`);
    }
    if (errors.length) { console.log('FAIL errors on the page:', errors.join(' | ')); process.exitCode = 1; }
    await context.close();
  } } finally { await browser.close(); }
})().catch((e) => { console.log('FAIL', e.stack?.slice(0, 700)); process.exit(1); });
