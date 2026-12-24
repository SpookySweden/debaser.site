// THE BLOCK on the page as it is served, in the look of a visitor who has chosen nothing (the brown page). First WITHOUT ?block=1: the sky, W and back; which scripts the page and its threads fetch, how big
// they are, which of them hold the block's code, and which threads run (its helper must not). Then WITH it: turned both ways, let in and out, every click there is on a turned cut and on the first, W, ESC, home.
//   node Temp/BLOCK/built.cjs <folder> [--plain]          only on GitHub; --plain: without the block alone (also in a tree of main's, to lay beside it)
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
if (process.env.FLEET !== '1') { console.log('only on GitHub'); process.exit(1); }
const out = process.argv[2], plain = process.argv.includes('--plain'), PORT = 4581, sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next');
fs.rmSync('.next', { recursive: true, force: true });
const built = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-4000)); console.log('RED it does not build'); process.exit(1); }
console.log('built');
const site = spawn(process.execPath, [next, 'start', '-p', String(PORT)], { env, stdio: 'ignore' });
const stop = (why) => { site.kill(); console.log(`RED ${why}`); process.exit(1); };
const errors = [];
async function open(browser, address) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const by = Date.UTC(2026, 11, 5) + (464 + 0.42) * 3_600_000 - Date.now();
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
  /** In the sky's own thread: the clock, and which threads it starts itself. */
  const inside = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; self.__started = []; const Real = self.Worker; if (Real !== undefined) self.Worker = class extends Real { constructor(...args) { super(...args); self.__started.push(String(args[0])); } }; };
  await context.addInitScript(shift, by);
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' }));
    const Real = window.Worker;
    window.Worker = class extends Real {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', (e) => { if (e.data?.type === 'failed') window.__failed = String(e.data.message); if (e.data?.type === 'drawn') window.__drawnAt ??= performance.timeOrigin + performance.now(); });
        const kept = [];
        this.postMessage = (...all) => (window.__clockSet === true ? Real.prototype.postMessage.apply(this, all) : void kept.push(all));
        const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const all of kept.splice(0)) Real.prototype.postMessage.apply(this, all); }, 10);
        setTimeout(() => (window.__clockSet = true), 15_000);
      }
    };
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const got = new Map();
  context.on('response', (r) => { if (/\.js(\?|$)/.test(r.url())) got.set(r.url().replace(/^.*\/_next\//, '').replace(/\?.*$/, ''), 0); });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('worker', (w) => w.evaluate(inside, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
  await page.goto(`http://localhost:${PORT}${address}`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await sleep(8000);
  return { page, got, close: async () => { const failed = await page.evaluate(() => window.__failed ?? null); if (failed !== null) errors.push(`the sky failed: ${failed}`); await context.close(); } };
}
(async () => {
  for (let n = 0; n < 60; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  fs.mkdirSync(out, { recursive: true });
  {
    const { page, got, close } = await open(browser, '/forum');
    await page.mouse.move(960, 500);
    await page.keyboard.press('w'); await sleep(6000);
    await page.screenshot({ path: path.join(out, `${plain ? 'main' : 'now'}-plain-w.png`) });
    await page.keyboard.press('w'); await sleep(4000);
    const threads = page.workers().map((w) => w.url().replace(/^.*\/_next\//, '').slice(0, 90));
    const own = (await Promise.all(page.workers().map((w) => w.evaluate(() => self.__started ?? []).catch(() => [])))).flat();
    // Every script the server has, by what is in it: `45324` (0xb10c) is block-cut.ts's own; what a script asks for by itself is read out of it.
    const dir = path.join('.next', 'static');
    const all = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.js')).map((f) => f.split(path.sep).join('/'));
    const text = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
    const sizeOf = (f) => fs.statSync(path.join(dir, f)).size;
    const fetched = [...got.keys()].map((f) => f.replace(/^static\//, '')).filter((f) => all.includes(f));
    const zip = (f) => require('node:zlib').gzipSync(text(f)).length;
    const sum = (list, by) => list.reduce((n, f) => n + by(f), 0);
    console.log(`WITHOUT THE BLOCK: ${fetched.length} scripts fetched, ${(sum(fetched, sizeOf) / 1000).toFixed(1)} kB, packed ${(sum(fetched, zip) / 1000).toFixed(1)} kB; the server has ${all.length}, ${(sum(all, sizeOf) / 1000).toFixed(1)} kB`);
    for (const [what, word] of [['block-words (the strip\'s words)', 'MAKING THE UNIVERSE'], ['block-cut', '45324'], ['the sky (survey)', 'block-turn-back']]) console.log(`  ${what}: in ${all.filter((f) => text(f).includes(word)).map((f) => `${f} ${(sizeOf(f) / 1000).toFixed(0)} kB${fetched.includes(f) ? ' FETCHED' : ''}`).join('; ') || 'no script'}`);
    // What the sky's own thread loads, all its files together (one file can grow while another it loaded goes): up to its first picture, and later.
    const drawnAt = await page.evaluate(() => window.__drawnAt ?? null);
    const its = await Promise.all(page.workers().map((w) => w.evaluate(() => ({ href: self.location.href, got: performance.getEntriesByType('resource').map((r) => ({ url: r.name, at: performance.timeOrigin + r.startTime })) })).catch(() => ({ href: '', got: [] }))));
    const nameOf = (u) => u.replace(/^.*\/_next\/static\//, '').replace(/[?#].*$/, '');
    for (const { href, got: list } of its) {
      // (Its first files stand in its own address as well; those are loaded before it runs a line.)
      const at = new Map();
      for (const [name] of decodeURIComponent(href).matchAll(/chunks\/[\w.~-]+\.js/g)) at.set(name, 0);
      for (const one of list) if (!at.has(nameOf(one.url))) at.set(nameOf(one.url), one.at);
      const files = [...at.keys()].filter((f) => all.includes(f));
      const told = (what, some) => console.log(`  THE THREAD, ${what}: ${some.length} files, ${(sum(some, sizeOf) / 1000).toFixed(1)} kB, packed ${(sum(some, zip) / 1000).toFixed(1)} kB: ${some.map((f) => `${f.replace('chunks/', '')} ${(sizeOf(f) / 1000).toFixed(0)}/${(zip(f) / 1000).toFixed(0)}${at.get(f) === 0 ? '' : ` (${Math.round(at.get(f) - drawnAt)} ms)`}`).join(', ')}`);
      if (drawnAt === null) console.log('  RED no first picture was heard of');
      told('until its first picture', files.filter((f) => at.get(f) <= drawnAt));
      told('asked for later', files.filter((f) => at.get(f) > drawnAt));
      console.log(`  (${files.filter((f) => at.get(f) === 0).length} of them stand in its address)`);
    }
    // (How many the page has fetched by now differs from run to run: some it only fetches ahead. Those its own document names are always the same.)
    const named = [...new Set([...(await (await fetch(`http://localhost:${PORT}/forum`)).text()).matchAll(/static\/(chunks\/[\w.~-]+\.js)/g)].map(([, f]) => f))].filter((f) => all.includes(f));
    console.log(`  NAMED BY THE PAGE'S DOCUMENT: ${named.length} scripts, ${(sum(named, sizeOf) / 1000).toFixed(1)} kB, packed ${(sum(named, zip) / 1000).toFixed(1)} kB`);
    console.log(`  FETCHED: ${[...fetched].sort().map((f) => `${f.replace('chunks/', '')} ${(zip(f) / 1000).toFixed(1)}${named.includes(f) ? '' : ' ahead'}`).join(', ')}`);
    console.log(`  the page's largest: ${[...fetched].sort((a, b) => sizeOf(b) - sizeOf(a)).slice(0, 8).map((f) => `${f.replace('chunks/', '')} ${(sizeOf(f) / 1000).toFixed(0)}`).join(', ')}`);
    console.log(`  threads of the page: ${threads.length}; started by those: ${own.length === 0 ? 'none' : own.map((u) => u.slice(-70)).join(' ; ')}`);
    console.log(`  the strip is ${(await page.evaluate(() => document.querySelector('[data-omega-block]') !== null)) ? 'THERE' : 'not there'}`);
    await close();
  }
  if (!plain) {
    const { page, close } = await open(browser, '/forum?block=1');
    const words = () => page.evaluate(() => document.querySelector('[data-block-words]')?.innerText.replace(/\n/g, ' / ') ?? document.querySelector('[data-omega-block]')?.innerText ?? 'NO STRIP');
    const inside = () => page.evaluate(() => document.querySelector('[data-cyclical-galaxy]')?.textContent ?? null);
    let n = 0;
    const shot = async (what) => { await page.screenshot({ path: path.join(out, `block-${String((n += 1)).padStart(2, '0')}-${what}.png`) }); console.log(`${String(n).padStart(2, '0')} ${what}: ${await words()} | ${(await inside()) ?? 'on the map'}`); };
    const hold = async (keys, ms) => { for (const k of keys) await page.keyboard.down(k); await sleep(ms); for (const k of [...keys].reverse()) await page.keyboard.up(k); };
    await page.waitForFunction(() => /YOUR MAP/.test(document.querySelector('[data-block-words]')?.innerText ?? ''), null, { timeout: 90_000 }).catch(() => console.log('the block was never ready'));
    await shot('map');
    await page.mouse.move(960, 500);
    await hold(['t'], 3500); await shot('turned'); await sleep(7000); await shot('at-rest');
    // Every click there is on a turned cut, and the way back.
    await page.mouse.click(820, 430); await sleep(6000); await shot('cut-click-1');
    await page.mouse.click(960, 500); await sleep(7000); await shot('cut-click-2');
    await page.mouse.click(960, 500); await sleep(7000); await shot('cut-click-3');
    for (let k = 0; k < 6 && (await inside()) !== null; k += 1) { await page.keyboard.press('Escape'); await sleep(3000); }
    await shot('out-by-esc');
    await page.keyboard.press('w'); await sleep(6000); await shot('w');
    await hold(['Shift', 'T'], 5000); await sleep(6000); await shot('turned-back');
    await hold(['m'], 3000); await sleep(1500); await shot('more');
    await hold(['Shift', 'M'], 4000); await sleep(3000); await shot('less');
    await page.mouse.move(960, 500); await page.mouse.down(); await page.mouse.move(1150, 560, { steps: 14 }); await page.mouse.up(); await sleep(4000); await shot('dragged');
    await page.keyboard.press('b'); await sleep(9000); await shot('home');
    // And on the first cut, which is the map.
    await page.mouse.click(820, 430); await sleep(6000); await shot('map-click-1');
    await page.mouse.click(960, 540); await sleep(8000); await shot('map-click-2');
    for (let k = 0; k < 6 && (await inside()) !== null; k += 1) { await page.keyboard.press('Escape'); await sleep(3000); }
    await shot('map-out');
    await close();
  }
  await browser.close();
  for (const e of errors.slice(0, 6)) console.log('  the page said: ' + e.slice(0, 300));
  if (errors.length > 0) stop(`${errors.length} errors`);
  site.kill();
  console.log('ok');
  process.exit(0);
})().catch((e) => stop(e.stack));
