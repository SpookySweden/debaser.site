#!/usr/bin/env node
/**
 * THE WHOLE on the real page (`?whole=1`): rolled out past the whole map, held, turned by the hand; rolled in on a place, a picture at every doubling, and never back to the flat map; out again, and home by W; a roll out and at once back is home too; and without the address, where the same rolls must do nothing and no file of it may be fetched. Nothing live.
 * --ending: with `&ending=1` as well, at a CYCLE of 20 minutes, from just before the turn: out to the whole, and a picture every 40 seconds while the dark grows inside it; the corner must go on saying where one is.
 * --road: ONE WHOLE ROAD, looked along once, for eyes: from the map out to the whole, in on a place at every doubling, through the map of the place into one galaxy, and out again; a picture at each, and under it what the corner says. Wants a real graphics card (--card).
 * --road --places: in at four places that the picture of the whole itself offers, one after the other: its brightest knot, a middling thread, a hollow, and the rim, where the universe closes on itself; the crossing into the map of the place notch by notch. Each has to lead in, and out to the whole again.
 * Its files come from a shelf: OMEGA_WHOLE_DIR (`Temp/WHOLE-UNIVERSE/all.cjs --public 1` makes one).
 * Through Temp/run-mock-drive.cjs. Pictures into --shots (Temp/WHOLE-UNIVERSE/page). --size 2400x1292 (the window; his own cells are 4 pixels).
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const { litOf, LEAST } = require('./omega-lit.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const [BASE, OUT, SIZE] = [opt('--base', null), opt('--shots', 'Temp/WHOLE-UNIVERSE/page'), opt('--size', '2400x1292').split('x').map(Number)];
if (BASE === null) throw new Error('run it through Temp/run-mock-drive.cjs');
setTimeout(() => process.exit(3), 12 * 60_000).unref();

/** Four places in a picture of the whole: where a patch of it is brightest, middling and darkest, well inside; and a lit one at its rim. */
async function placesIn(picture) {
  const { data, info } = await require('sharp')(picture).greyscale().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => data[(Math.round(y) * info.width + Math.round(x)) * info.channels];
  const patch = (x, y, r) => { let sum = 0; for (let j = -r; j <= r; j += 2) for (let i = -r; i <= r; i += 2) sum += at(x + i, y + j); return sum / (r + 1) ** 2; };
  let [n, mx, my] = [0, 0, 0];
  for (let y = 110; y < info.height * 0.8; y += 6) for (let x = 300; x < info.width * 0.9; x += 6) if (at(x, y) > 40) { n += 1; mx += x; my += y; }
  [mx, my] = [mx / n, my / n];
  const big = info.height * 0.36;
  const all = [];
  for (let y = 120; y < info.height * 0.78; y += 8) for (let x = 320; x < info.width * 0.88; x += 8) all.push({ x, y, off: Math.hypot(x - mx, y - my) / big, lit: patch(x, y, 12), wide: patch(x, y, 28) });
  const inner = all.filter((p) => p.off < 0.6).sort((a, b) => a.lit - b.lit);
  const rim = all.filter((p) => p.off > 0.9 && p.off < 1.05).sort((a, b) => b.lit - a.lit);
  const spot = (p) => [p.x, p.y];
  // (Each well apart from the ones before it.)
  const apart = (list, ...from) => list.filter((p) => from.every((q) => Math.hypot(p.x - q.x, p.y - q.y) > info.height * 0.16));
  const knot = inner.at(-1);
  const hollow = apart([...inner].sort((a, b) => a.wide - b.wide), knot)[0];
  const rest = apart(inner, knot, hollow);
  return { knot: spot(knot), thread: spot(rest[Math.floor(rest.length * 0.85)]), hollow: spot(hollow), rim: spot(rim[0]) };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), args: process.argv.includes('--card') ? ['--ignore-gpu-blocklist', '--enable-gpu', '--no-sandbox', '--mute-audio', '--hide-scrollbars'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const wrong = [];
  const say = (...a) => console.log((performance.now() / 1000).toFixed(1), ...a);
  const ends = process.argv.includes('--ending');
  const road = process.argv.includes('--road');
  for (const [name, search] of ends ? [['end', '?truemap=674&whole=1&ending=1']] : road ? [['road', '?truemap=674&whole=1']] : [['off', '?truemap=674'], ['on', '?truemap=674&whole=1']]) {
    const context = await browser.newContext({ viewport: { width: SIZE[0], height: SIZE[1] }, deviceScaleFactor: 1 });
    await context.addInitScript(() => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: location.search.includes('ending') ? 20 : 60, detail: 'high', cell: 4, colours: 'true' }));
      localStorage.setItem('debaser.site.theme.v3', 'signal');
    });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const asked = [], errors = [];
    context.on('request', (request) => void (/omega\/whole\/|whole-journey/.test(request.url()) && asked.push(request.url())));
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('console', (message) => { if (/THE WHOLE|WebGPU|card/i.test(message.text())) say('   page:', message.text().slice(0, 400)); });
    await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 });
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await page.waitForTimeout(6000);
    const line = () => page.evaluate(() => document.querySelector('[data-cyclical-whole]')?.textContent ?? '');
    const shot = async (what) => void (await page.screenshot({ path: path.join(OUT, `${name}-${what}.png`) }));
    const middle = [SIZE[0] * 0.62, SIZE[1] / 2];
    await page.mouse.move(...middle);
    const roll = async (way, times, gap = 260) => { for (let i = 0; i < times; i += 1) { await page.mouse.wheel(0, way * 100); await page.waitForTimeout(gap); } };
    await page.keyboard.press('w');
    await page.waitForTimeout(3000);
    await shot('0-map');
    await roll(1, 1);
    const rolled = performance.now();
    await page.waitForTimeout(1200);
    if (road) {
      const corner = () => page.evaluate(() => document.querySelector('[data-cyclical-clock]')?.closest('div')?.parentElement?.innerText?.replace(/\s+/g, ' ').slice(0, 260) ?? '');
      const told = [];
      const who = () => page.evaluate(() => document.querySelector('[data-cyclical-whole]')?.getAttribute('data-cyclical-whole') ?? 'the web');
      const look = async (what) => {
        const words = `[${await who()}] ${await line()} | ${await corner()}`;
        await shot(what);
        const lit = await litOf(path.join(OUT, `${name}-${what}.png`));
        if (lit < LEAST) wrong.push(`${what} is black`);
        told.push(`${what}: ${lit.toFixed(2)} in 100 lit, ${words}`);
        say(what, `${lit.toFixed(2)} in 100 lit`, words);
      };
      while (/GATHERING/.test(await line()) && performance.now() - rolled < 90_000) await page.waitForTimeout(100);
      say('the universe was there', ((performance.now() - rolled) / 1000).toFixed(1), 's after the first roll');
      await page.waitForTimeout(1500);
      for (let n = 1; n <= 7; n += 1) { await look(`out-${n}`); if (/ENTIRE UNIVERSE/.test(await line())) break; await roll(1, 2); await page.waitForTimeout(2500); }
      if (!/ENTIRE UNIVERSE/.test(await line())) wrong.push('all the way out it is not the whole');
      // (Without a card the old way draws, and all would look well.)
      if (process.argv.includes('--card') && (await who()) !== 'card') wrong.push(`the card does not draw: ${await page.evaluate(async () => { const a = await navigator.gpu?.requestAdapter(); return a ? `${a.info?.vendor} ${a.info?.architecture}` : 'no WebGPU here'; })}`);
      if (process.argv.includes('--places')) {
        for (const [which, [x, y]] of Object.entries(await placesIn(await page.screenshot()))) {
          await page.mouse.move(x, y);
          say(which, 'at', x, y);
          let n = 0;
          // (Three notches are a halving, nearly; where the road ends and the map of the place begins, one at a time.)
          while ((await line()) !== '' && n < 40) {
            const near = /WINDOW IS ([\d.]+) (BILLION|MILLION)/.exec(await line());
            const few = near !== null && Number(near[1]) * (near[2] === 'BILLION' ? 1 : 0.001) < 9 ? 1 : 3;
            await roll(-1, few);
            n += few;
            await page.waitForTimeout(few === 1 ? 1500 : 2600);
            await look(`${which}-${String(n).padStart(2, '0')}`);
          }
          if ((await line()) !== '') wrong.push(`${which}: forty notches in, and no map of the place: "${await line()}"`);
          for (let i = 0; i < 24 && !/ENTIRE UNIVERSE/.test(await line()); i += 1) { await roll(1, 3); await page.waitForTimeout(1200); }
          if (!/ENTIRE UNIVERSE/.test(await line())) wrong.push(`${which}: out again one does not come back to the whole`);
          await page.waitForTimeout(1500);
          await look(`${which}-out`);
        }
        if (errors.length > 0) wrong.push(`errors on the page: ${errors.join(' | ')}`);
        fs.writeFileSync(path.join(OUT, 'places.txt'), told.join('\n'));
        await context.close();
        continue;
      }
      await page.mouse.move(SIZE[0] * 0.44, SIZE[1] * 0.42);
      let inside = false;
      // (In the map of a place the wheel goes into the galaxy it is on, as on the map: so the hand seeks the brightest spot near the window's middle.)
      const galaxy = async () => {
        const { data, info } = await require('sharp')(await page.screenshot()).greyscale().raw().toBuffer({ resolveWithObject: true });
        let best = [0, SIZE[0] / 2, SIZE[1] / 2];
        for (let y = Math.round(SIZE[1] * 0.12); y < SIZE[1] * 0.78; y += 8) for (let x = Math.round(SIZE[0] * 0.1); x < SIZE[0] * 0.9; x += 8) {
          let sum = 0;
          for (let j = -16; j < 16; j += 4) for (let i = -16; i < 16; i += 4) sum += data[((y + j) * info.width + x + i) * info.channels];
          const score = sum * (1 - 0.6 * Math.hypot(x / SIZE[0] - 0.5, y / SIZE[1] - 0.45));
          if (score > best[0]) best = [score, x, y];
        }
        return best.slice(1);
      };
      let clicked = false;
      for (let n = 1; n <= 22; n += 1) {
        if ((await who()) === 'the web') {
          const [x, y] = await galaxy();
          await page.mouse.move(x, y);
          say('   on a galaxy at', x, y);
          // (Clicked once one flies to it, and again one goes in.)
          if (n > 10 || clicked) { await page.mouse.click(x, y); clicked = true; await page.waitForTimeout(2500); }
        }
        await roll(-1, 3);
        await page.waitForTimeout(2600);
        await look(`in-${String(n).padStart(2, '0')}`);
        // (Once the web of the place has taken over, the galaxy nearest the pointer is what the wheel goes into, as ever.)
        if (/SYSTEM|SUNS? IN|BETWEEN SUNS/.test((await corner()).toUpperCase()) && (await line()) === '') { inside = true; break; }
      }
      if (!inside) wrong.push('the road does not lead into a galaxy');
      for (let n = 1; n <= 24; n += 1) { await roll(1, 3); await page.waitForTimeout(1800); if (/ENTIRE UNIVERSE/.test(await line())) break; if (n % 4 === 0) await look(`back-${n}`); }
      await look('whole-again');
      if (!/ENTIRE UNIVERSE/.test(await line())) wrong.push('out again one does not come back to the whole');
      await page.keyboard.press('w');
      await page.waitForTimeout(3500);
      await look('map-again');
      if ((await line()) !== '') wrong.push('W did not bring one home');
      if (errors.length > 0) wrong.push(`errors on the page: ${errors.join(' | ')}`);
      fs.writeFileSync(path.join(OUT, 'road.txt'), told.join('\n'));
      await context.close();
      continue;
    }
    if (ends) {
      await roll(1, 9);
      while (/GATHERING/.test(await line())) await page.waitForTimeout(250);
      await roll(1, 9);
      for (let n = 0; n < 9; n += 1) {
        await page.waitForTimeout(n === 0 ? 5000 : 36_000);
        const time = await page.evaluate(() => /TIME [\d:]+/.exec(document.body.innerText)?.[0] ?? '');
        // (From 51:00 of an hour on, which is 17:00 in a CYCLE of 20, there is nothing left to stand outside of, and one is home.)
        if (Number(/(\d+):/.exec(time)?.[1]) >= 17) break;
        say(time, '·', await line());
        if (!/ENTIRE UNIVERSE/.test(await line())) wrong.push(`at ${time} one is no longer outside: "${await line()}"`);
        await shot(`${n}-${time.replace(/\D+/g, '-')}`);
      }
      if (errors.length > 0) wrong.push(`errors on the page: ${errors.join(' | ')}`);
      await context.close();
      continue;
    }
    if (name === 'off') {
      await roll(1, 6);
      await page.waitForTimeout(1500);
      if ((await line()) !== '') wrong.push('without the address a roll past the map went out');
      if (asked.length > 0) wrong.push(`without the address files of the whole were fetched: ${asked.join(' ')}`);
      await shot('1-rolled');
      await context.close();
      continue;
    }
    const began = performance.now();
    while (/GATHERING/.test(await line()) && performance.now() - began < 90_000) await page.waitForTimeout(250);
    say('the body was there after', ((performance.now() - began) / 1000).toFixed(1), 's more; the corner:', await line());
    await page.waitForTimeout(1500);
    await shot('1-first');
    await roll(1, 2);
    await page.waitForTimeout(3000);
    await shot('2-between');
    await roll(1, 7);
    await page.waitForTimeout(4000);
    await shot('3-whole');
    if (!/ENTIRE UNIVERSE/.test(await line())) wrong.push(`rolled out, the corner says "${await line()}"`);
    await page.mouse.down();
    for (let i = 1; i <= 30; i += 1) { await page.mouse.move(middle[0] - i * 26, middle[1] + i * 4); await page.waitForTimeout(30); }
    await page.mouse.up();
    await page.waitForTimeout(4000);
    await shot('4-turned');
    // In on a place beside the middle: a picture at every doubling, down to as near as there is matter for.
    await page.mouse.move(SIZE[0] * 0.44, SIZE[1] * 0.42);
    const across = async () => /WINDOW IS ([\d.]+) (BILLION|MILLION)/.exec(await line());
    let was = Infinity;
    for (let n = 1; n <= 6; n += 1) {
      await roll(-1, 3);
      await page.waitForTimeout(3500);
      const said = await across();
      if (said === null) { wrong.push(`rolled in ${n * 3} times the corner says "${await line()}"`); break; }
      const wide = Number(said[1]) * (said[2] === 'BILLION' ? 1000 : 1);
      say('in', n, await line());
      await shot(`5-in-${n}`);
      if (wide > was) wrong.push(`rolled in it grew from ${was} to ${wide} million light-years`);
      if (wide === was) break;
      was = wide;
    }
    if (!(was <= 1100)) wrong.push(`as near as one may come the window is ${was} million light-years across`);
    await roll(1, 20);
    await page.waitForTimeout(4000);
    await shot('6-out-again');
    if (!/ENTIRE UNIVERSE/.test(await line())) wrong.push(`out again, the corner says "${await line()}"`);
    await page.keyboard.press('w');
    await page.waitForTimeout(3500);
    if ((await line()) !== '') wrong.push(`W did not bring one home: "${await line()}"`);
    await shot('6-home');
    await roll(1, 1);
    await page.waitForTimeout(1500);
    if ((await line()) === '') wrong.push('a second time it does not go out');
    await roll(-1, 2);
    await page.waitForTimeout(3000);
    if ((await line()) !== '') wrong.push(`rolled back at once, one is not at the map: "${await line()}"`);
    await shot('7-home-by-w');
    if (asked.length === 0) wrong.push('with the address nothing of the whole was fetched');
    if (errors.length > 0) wrong.push(`errors on the page: ${errors.join(' | ')}`);
    await context.close();
  }
  await browser.close();
  if (wrong.length > 0) {
    console.log(`FAIL\n${wrong.join('\n')}`);
    process.exit(1);
  }
  console.log('OK: out past the whole map, turned, in on a place, out again and home by W; without the address nothing of it');
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
