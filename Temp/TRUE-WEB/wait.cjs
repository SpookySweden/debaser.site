/* HOW LONG A PAGE WOULD WAIT FOR ITS TABLE, on the built site over lines of several speeds (the browser's own throttle), a first visit each time. OMEGA_TABLES_DIR=<folder> node Temp/run-mock-drive.cjs Temp/TRUE-WEB/wait.cjs --built
   For each: when the page's own start asks for the table, how long the file then takes alone; and, had it been asked for as the page's first words came in (beside everything else), when it would be there. Times in ms from the address being opened. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { chromium } = require('playwright-core'), { findChrome } = require('../../scripts/browser.cjs');
const opt = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d), BASE = opt('--base', null), dir = path.join(process.env.OMEGA_TABLES_DIR, '1'), EPOCH = Date.UTC(2026, 11, 5);
setTimeout(() => process.exit(3), 9 * 60_000).unref();
fs.mkdirSync(dir, { recursive: true }); for (const n of [678, 679]) fs.copyFileSync(path.join(__dirname, '..', '..', 'public', 'truemap', `${n}.tmap`), path.join(dir, `${n}.tmap`));
const LINES = [['house, near', 50, 25], ['house, far off', 50, 110], ['good phone', 12, 70], ['slow phone', 1.6, 150], ['very slow phone', 0.7, 300]], mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [name, mbit, ms] of LINES) for (const early of [false, true]) {
    const got = [];
    for (let k = 0; k < 3; k += 1) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }), by = EPOCH + 678.4 * 3_600_000 - Date.now(), page = await context.newPage(), line = await context.newCDPSession(page);
      await context.addInitScript(`{const real=Date.now.bind(Date);Date.now=()=>real()+(${by});localStorage.setItem('debaser.site.backdrop.v3','cyclical');}`);
      if (early) await context.addInitScript(() => { void fetch('/api/omega/table/1/678', { priority: 'high' }); });
      await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
      await line.send('Network.enable'); await line.send('Network.emulateNetworkConditions', { offline: false, latency: ms, downloadThroughput: (mbit * 1e6) / 8, uploadThroughput: (mbit * 1e6) / 16 });
      await page.goto(`${BASE}/forum?truemap=now`, { waitUntil: 'commit', timeout: 90_000 });
      await page.waitForFunction((many) => performance.getEntriesByType('resource').filter((r) => r.name.includes('/api/omega/table/1/678') && r.responseEnd > 0).length >= 1 && document.querySelector('.backdrop-canvas') !== null, 1, { timeout: 90_000 }).catch(() => {});
      await page.waitForTimeout(1500);
      got.push(await page.evaluate(() => { const all = performance.getEntriesByType('resource').filter((r) => r.name.includes('/api/omega/table/1/678')).map((r) => [Math.round(r.startTime), Math.round(r.responseEnd)]), js = performance.getEntriesByType('resource').filter((r) => r.name.includes('/_next/static/')); return { all, js: js.reduce((s, r) => s + r.encodedBodySize, 0), line: [...document.querySelectorAll('p')].map((p) => p.textContent).find((t) => t.startsWith('TRUE MAP'))?.slice(0, 40) ?? 'no line' }; }));
      await context.close();
    }
    const first = got.map((g) => g.all[0] ?? [NaN, NaN]), last = got.map((g) => g.all[g.all.length - 1] ?? [NaN, NaN]);
    console.log(`${name} (${mbit} Mbit, ${ms} ms) ${early ? 'asked early' : 'as built   '} | asked ${mid(first.map((a) => a[0]))} there ${mid(first.map((a) => a[1]))}${early ? ` | the page itself asks at ${mid(last.map((a) => a[0]))}` : ` = ${mid(first.map((a) => a[1] - a[0]))} to wait`} | ${got.map((g) => g.line).join(' / ')}`);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
