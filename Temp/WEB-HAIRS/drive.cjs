/* IN THE PAGE ITSELF, on mock data: the web with ?journey=1, the wheel in at one place, a turn, a picture at each stop. node Temp/run-mock-drive.cjs Temp/WEB-HAIRS/drive.cjs   Pictures go to Temp/browse/web-hairs (never committed). */
'use strict';
const path = require('node:path'), fs = require('node:fs'), { chromium } = require('playwright'), out = path.join(__dirname, '../browse/web-hairs'), i = process.argv.indexOf('--base'), base = process.argv[i + 1], sleep = (ms) => new Promise((go) => setTimeout(go, ms)); if (i < 0) { console.error('run it through Temp/run-mock-drive.cjs'); process.exit(2); } fs.mkdirSync(out, { recursive: true });
setTimeout(() => process.exit(3), 9 * 60000).unref();
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader'] }), c = await b.newContext({ viewport: { width: 1440, height: 810 } }), wrong = [];
  await c.addInitScript(() => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high' })); });
  // (The sky and its helpers are workers with a clock of their own: all of them are told the same moment.)
  const by = Date.UTC(2026, 11, 5) + (456 + Number(process.env.MINUTE ?? 15) / 60) * 3600000 - Date.now(), shift = `{ const real = Date.now.bind(Date); Date.now = () => real() + ${by}; }\n`; await c.addInitScript(shift); await c.route(/worker/, async (r) => { const a = await r.fetch(); const body = await a.text(); await r.fulfill({ response: a, body: /javascript/.test(a.headers()['content-type'] ?? '') ? shift + body : body }); });
  await c.route(/supabase\.co|api\.debaser\.site/, (r) => r.abort());
  const p = await c.newPage(); p.on('pageerror', (e) => wrong.push(e.message)); p.on('worker', (k) => console.log(`  a helper began: ${k.url().slice(0, 90)}`)); p.on('console', (m) => { if (m.type() === 'error') console.log(`  said: ${m.text().slice(0, 200)}`); }); await p.goto(`${base}/forum?journey=1`, { waitUntil: 'load', timeout: 240000 });
  const shot = async (name) => { await p.screenshot({ path: path.join(out, `${name}.png`) }); const at = await p.evaluate(() => document.body.innerText.match(/A MODEL[^\n]*|[^\n]*ACROSS[^\n]*|GATHER[^\n]*/gi)?.join() + ' ' + location.search + ' depth ' + document.documentElement.getAttribute('data-web-depth') + ' ' + document.querySelector('[data-omega-journey]')?.getAttribute('data-omega-journey')); console.log(`${name}: ${JSON.stringify(at)}`); };
  for (let t = 0; t < Number(process.env.WAITS ?? 40) && !(await p.evaluate(() => /A MODEL/.test(document.body.innerText))); t += 1) await sleep(3000); await sleep(15000); await shot('1-shape'); await p.mouse.move(720, 330);
  for (let k = 0; k < 9; k += 1) { for (let j = 0; j < 5; j += 1) { await p.mouse.wheel(0, -120); await sleep(180); } await sleep(k < 2 ? 3000 : 12000); await shot(`${k + 2}-in`); }
  await p.mouse.down({ button: 'right' }); for (let j = 0; j < 30; j += 1) { await p.mouse.move(720 + j * 8, 330); await sleep(60); } await p.mouse.up({ button: 'right' }); await sleep(2000); await shot('turned');
  console.log(wrong.length ? `  RED  ${wrong.length} errors in the page: ${[...new Set(wrong)].slice(0, 3).join(' | ').slice(0, 400)}` : '  ok   no error in the page'); await b.close(); process.exit(wrong.length ? 1 : 0);
})();
