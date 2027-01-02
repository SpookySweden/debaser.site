/*
 * Is a press lost when it comes before the page is alive? On the built mock site, a real mouse press on a real link (and on one button) the
 * moment it shows, and later; with the processor as it is, and slowed. One line a press: alive or not at the press, what the press hit,
 * whether anything stopped it, and where the page stood 12 s later.
 *   node Temp/run-mock-drive.cjs Temp/site-walk/first-press.cjs --built [--slow 1,4,8]
 */
const { chromium } = require('playwright-core');
const { findChrome } = require('../../scripts/browser.cjs');
const args = process.argv.slice(2);
const BASE = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362').replace(/\/$/, '');
const SLOW = (args.includes('--slow') ? args[args.indexOf('--slow') + 1] : '1,4,8').split(',').map(Number);

/** In the page before anything else: what became of each press, and every change of address by a script, with who made it. */
function watch() {
  const say = (...words) => console.log('PRESSLOG', Math.round(performance.now()), ...words);
  for (const kind of ['pointerdown', 'click']) {
    window.addEventListener(kind, (event) => {
      const link = event.target.closest?.('a');
      setTimeout(() => say(kind, link === null || link === undefined ? event.target.tagName : `link ${link.getAttribute('href')}`, event.defaultPrevented ? 'STOPPED BY A SCRIPT' : 'left to the browser'), 0);
    }, true);
  }
  for (const name of ['pushState', 'replaceState']) {
    const real = history[name].bind(history);
    history[name] = (state, title, url) => {
      say(name, String(url ?? '(same)').slice(0, 80), (new Error().stack ?? '').split('\n').slice(2, 5).map((line) => line.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\/_next\/static\//, '').slice(0, 60)).join(' < '));
      return real(state, title, url);
    };
  }
  window.addEventListener('beforeunload', () => say('the browser leaves'));
}

const PRESSES = [
  ['the board', '/forum', 'a:visible', 'MEDIA', '/media'],
  ['MEDIA', '/media', 'a:visible', 'DOCS', '/docs'],
  ['DOCS', '/docs', 'a:visible', 'MEDIA', '/media'],
  ['a wrong address', '/streams', 'a:visible', '[ THE BOARD ]', '/forum'],
  ['the board, a button', '/forum', '[data-search-key]', null, null],
];

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const table = [];
  for (const slow of SLOW) {
    for (const [what, from, where, word, to] of PRESSES) {
      for (const wait of [0, 400, 1500, 4000]) {
        const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        await context.addInitScript(() => localStorage.setItem('debaser.tour.v2', 'skipped'));
        await context.addInitScript(watch);
        const page = await context.newPage();
        const log = [];
        page.on('console', (message) => message.text().startsWith('PRESSLOG') && log.push(message.text().slice(9)));
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
        const line = { slow, what, wait, hit: '', alive: '', landed: '', ok: false };
        try {
          await page.goto(`${BASE}${from}`, { waitUntil: 'commit', timeout: 60_000 });
          const key = word === null ? page.locator(where).first() : page.locator(where).filter({ hasText: new RegExp(`^\\s*${word.replace(/[[\]]/g, '\\$&')}\\s*$`) }).first();
          await key.waitFor({ state: 'visible', timeout: 60_000 });
          await page.waitForTimeout(wait);
          const at = await key.evaluate((node) => {
            const box = node.getBoundingClientRect();
            const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
            const top = document.elementFromPoint(x, y);
            return { x, y, alive: Object.keys(node).some((name) => name.startsWith('__reactProps')), hit: node === top || node.contains(top) ? 'it' : `${top?.tagName}.${String(top?.className).slice(0, 40)}`, ready: document.readyState, time: Math.round(performance.now()) };
          });
          line.alive = at.alive ? 'alive' : 'NOT ALIVE';
          line.hit = at.hit;
          line.ready = `${at.ready} ${at.time} ms`;
          log.push(`--- pressed at ${at.time}`);
          await page.mouse.click(at.x, at.y);
          for (let n = 0; n < 24; n += 1) {
            await page.waitForTimeout(500);
            line.ok = to === null ? (await page.locator('#site-search-box').count().catch(() => 0)) > 0 : new URL(page.url()).pathname === to;
            if (line.ok) { line.after = `${(n + 1) / 2} s`; break; }
          }
          line.landed = new URL(page.url()).pathname;
        } catch (error) {
          line.landed = String(error).split('\n')[0].slice(0, 120);
        }
        table.push(line);
        console.log(line.ok ? 'PRESS ok  ' : 'PRESS LOST', `x${slow}`, what, `+${wait} ms`, '|', line.alive, '|', line.ready, '| hit', line.hit, '|', line.ok ? `there after ${line.after}` : `still ${line.landed}`);
        if (!line.ok) log.slice(Math.max(0, log.findIndex((one) => one.startsWith('---')) - 2)).slice(0, 14).forEach((one) => console.log('      ', one.slice(0, 300)));
        await context.close();
      }
    }
  }
  const lost = table.filter((line) => !line.ok);
  console.log(`TOTAL ${table.length} presses, ${lost.length} lost; before alive: ${table.filter((line) => line.alive === 'NOT ALIVE').length}, of them lost ${lost.filter((line) => line.alive === 'NOT ALIVE').length}`);
  await browser.close();
  process.exit(0);
})().catch((error) => { console.error(error); process.exit(1); });
