/* Does a strong card begin with fine dots, and (--weak) a weak one with large? Six first visits to the page, built, on this computer's own card, in his large window; then it is rolled in, and the dots looked at again. Never on SERVER.
 *   heavy-step WEBSTRONG --alone --worker-only --on <worker> --with OMEGA_CLOTH_DIR=<the cloths' folder> -- node Temp/run-mock-drive.cjs Temp/WEB-LIVE/strong.cjs --built */
'use strict';
const fs = require('node:fs'); const os = require('node:os'); const { chromium } = require('playwright-core'); const LIMIT = 10; const WEAK = process.argv.includes('--weak'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
(async () => {
  const exe = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((f) => fs.existsSync(f)); let red = 0;
  const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio'] });
  const dir = process.env.OMEGA_CLOTH_DIR; console.log(`the cloths' folder: ${dir}, holds ${dir && fs.existsSync(dir) ? fs.readdirSync(dir).slice(0, 4).join(', ') : 'nothing'}; cloth.json ${(await fetch('http://localhost:3362/api/omega/cloth/90-1/cloth.json')).status}`);
  try { for (let n = 1; n <= 6; n += 1) {
    const context = await browser.newContext({ viewport: { width: 1800, height: 969 } }); const page = await context.newPage(); await page.goto('http://localhost:3362/omega/approach'); await page.waitForFunction(() => ['open', 'floor', 'failed'].includes(document.querySelector('[data-said]')?.dataset.said), null, { timeout: 60000 });
    const look = () => page.evaluate(async () => { const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); return { ...document.querySelector('[data-said]').dataset, card: `${a?.info?.vendor} ${a?.info?.architecture}` }; });
    const a = await look(); await page.mouse.move(900, 480); if (n === 1) { for (let k = 0; k < 100; k += 1) { await page.mouse.wheel(0, k < 70 ? -100 : 100); await sleep(80); } } const b = await look(); const ok = a.by === 'compute' && (WEAK ? Number(a.first) > LIMIT && a.dots === '5' && b.dots === '5' : Number(a.first) <= LIMIT && a.dots === '3' && b.dots === '3'); red += !ok;
    console.log(`${ok ? 'ok  ' : 'RED '} ${os.hostname()} visit ${n}: ${a.said} by ${a.by} (${a.card}), why "${a.why ?? ''}", a picture ${a.first} ms (limit ${LIMIT}), ${a.dots} px; ${n === 1 ? 'after rolling in and out' : 'a moment later'} ${b.dots} px`); await context.close();
  } } finally { await browser.close(); } process.exit(red ? 1 : 0);
})().catch((e) => { console.log('RED', e.message.slice(0, 400)); process.exit(1); });
