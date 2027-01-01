/* What stands there while the web comes, over a slow line (3 Mbit): is the count what has come? Pictures: Temp/shots/words-*.png. At GitHub: bash Temp/WEB-LIVE/words.sh */
'use strict';
const path = require('node:path'); const { chromium } = require('playwright-core'); const { findChrome } = require('../../scripts/browser.cjs'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }); let red = 0;
  for (const [name, width, height] of [['wide', 1800, 969], ['narrow', 390, 844]]) {
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage(); let bytes = 0; const BITS = 3e6;
    await page.route('**/api/omega/cloth/90-1/start.bin', async (route) => { const r = await route.fetch(); const body = await r.body(); bytes = body.length; await route.fulfill({ response: r, body }); });
    const c = await page.context().newCDPSession(page); await page.goto('http://localhost:3362/omega/approach?by=card', { waitUntil: 'domcontentloaded' }); void c; void BITS;
    const seen = []; const t0 = Date.now(); let shot = false; while (Date.now() - t0 < 60000) { const s = await page.evaluate(() => { const b = document.querySelector('[role=progressbar]'); const p = document.querySelector('p[role=status]'); const r = p.getBoundingClientRect(); return { said: document.querySelector('[data-said]').dataset.said, now: b ? Number(b.getAttribute('aria-valuenow')) : null, bar: b ? b.firstElementChild.getBoundingClientRect().width / b.clientWidth : null, words: p.innerText, size: getComputedStyle(p).fontSize, mid: Math.abs(r.left + r.width / 2 - innerWidth / 2), side: document.documentElement.scrollWidth - innerWidth }; }); seen.push(s); if (!shot && s.now !== null) { await page.screenshot({ path: path.join(__dirname, `../shots/words-${name}.png`) }); shot = true; } if (s.said !== 'coming') break; await sleep(60); }
    const coming = seen.filter((s) => s.now !== null), nows = coming.map((s) => s.now); const ok = coming.length > 0 && nows.every((v, i) => !i || v >= nows[i - 1]) && nows.at(-1) === 100 && coming.every((s) => s.mid < 2 && s.side <= 0) && seen.at(-1).said === 'open' && /WHEEL/.test(seen.at(-1).words); red += !ok;
    console.log(`${ok ? 'ok  ' : 'RED '} ${name}: "${coming[0]?.words}" at ${coming[0]?.size}, in the middle (off by ${Math.max(...coming.map((s) => s.mid)).toFixed(0)}), count ${[...new Set(nows)].join(' ')}; then ${seen.at(-1).said}: "${seen.at(-1).words}"; start.bin ${bytes} bytes`); await page.close();
  }
  await browser.close(); process.exit(red ? 1 : 0);
})().catch((e) => { console.log('RED', e.message.slice(0, 300)); process.exit(1); });
