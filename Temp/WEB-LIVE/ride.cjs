/* THE APPROACH's own page (/omega/approach), built, on a computer's own card: a ride by real wheel and drag. Never on SERVER.
 *   node Temp/run-mock-drive.cjs Temp/WEB-LIVE/ride.cjs --built [--sizes 384x216,600x323] [--by compute,card,own] [--seconds 20] [--near] [--memory] [--slow]
 * --window: a window one can see (in the session of whoever is logged in; not begun where a key or the mouse was touched in the last ten minutes).
 * --room: his room's page behind it (OMEGA at HIGH and CYCLE 10, a video on in his own room), in a window of its own that the web's covers.
 * --hand: how long from the hand's move to the picture that shows it, and the beat on the screen itself (the browser's own trace: ride-hand.cjs).
 * (The page may take larger dots by itself, once: then the seconds count from there, and every line is told for before and after.)
 * --near: it stays by the rope (8 to 9.5 s of the film, where it is dearest). --memory: the whole browser's memory, before and after.
 * --swap a=b: in the built page's code, to try another number without building anew.
 * --slow: tiles over a line of 30 Mbit and 20 ms. The cloth lies in OMEGA_CLOTH_DIR, or on the laptop in speed\web-approach-cloths. */
'use strict';
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawnSync } = require('node:child_process'); const hand = require('./ride-hand.cjs'); const chromium = hand.playwright();
if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
const args = process.argv.slice(2); const opt = (n, or) => (args.includes(n) ? args[args.indexOf(n) + 1] : or);
const BASE = opt('--base', 'http://localhost:3362'), SIZES = opt('--sizes', '384x216,600x323').split(','), BYS = opt('--by', 'compute').split(','), LONG = Number(opt('--seconds', 20)), WINDOW = args.includes('--window'), NEAR = args.includes('--near'), ROOM = args.includes('--room'), HAND = args.includes('--hand'), OUT = path.join(__dirname, '../shots');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local servers only.');
const at = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : NaN; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Seconds since somebody last touched a key or the mouse in this session. */
function untouched() {
  const text = spawnSync('powershell', ['-NoProfile', '-Command', 'Add-Type -TypeDefinition \'using System; using System.Runtime.InteropServices; public class Idle { [StructLayout(LayoutKind.Sequential)] struct L { public uint s; public uint t; } [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref L l); public static uint Ms() { L l = new L(); l.s = 8; if (!GetLastInputInfo(ref l)) return 0; return unchecked((uint)Environment.TickCount - l.t); } }\'; [Idle]::Ms()'], { encoding: 'utf8', windowsHide: true }).stdout;
  return Number(text) / 1000;
}
/** Why no window may be opened here now, or ''. */
function unfit() {
  const text = spawnSync('powershell', ['-NoProfile', '-Command', "Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus; @(Get-Process LogonUI -ErrorAction SilentlyContinue).Count"], { encoding: 'utf8', windowsHide: true }).stdout.trim().split(/\s+/);
  return text[0] !== 'Online' ? `it is not plugged in (${text[0]})` : text[1] !== '0' ? 'its screen is locked' : '';
}
/** Memory of this browser and its children only, in MB (private bytes). */
function memory(pid) {
  const text = spawnSync('powershell', ['-NoProfile', '-Command', `$all = Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId, PrivatePageCount, CommandLine; $mine = @(${pid}); do { $n = $mine.Count; $mine = @($mine + ($all | Where-Object { $mine -contains $_.ParentProcessId } | ForEach-Object { $_.ProcessId }) | Select-Object -Unique) } while ($mine.Count -gt $n); $all | Where-Object { $mine -contains $_.ProcessId } | ForEach-Object { $k = if ($_.CommandLine -match '--type=([a-z-]+)') { $Matches[1] } else { 'browser' }; "$k $($_.PrivatePageCount)" }`], { encoding: 'utf8', windowsHide: true }).stdout;
  const by = {}; let sum = 0; for (const l of text.split('\n')) { const m = /^(\S+) (\d+)/.exec(l); if (m) { by[m[1]] = (by[m[1]] ?? 0) + Number(m[2]) / 1e6; sum += Number(m[2]) / 1e6; } }
  return `${sum.toFixed(0)} (${Object.entries(by).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')})`;
}
(async () => {
  if (WINDOW) { const why = unfit(); if (why) { console.log(`NOT BEGUN: ${why}`); process.exit(5); } const s = untouched(); console.log(`last touched ${s.toFixed(0)} s ago`); if (!(s > 600)) { console.log('NOT BEGUN: somebody is at the computer'); process.exit(5); } hand.watch(); }
  const exe = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/google-chrome'].find((f) => fs.existsSync(f)); fs.mkdirSync(OUT, { recursive: true }); let red = 0;
  for (const size of SIZES) for (const by of BYS) {
    const [cells, high] = size.split('x').map(Number);
    const server = await chromium.launchServer({ executablePath: exe, headless: !WINDOW, ignoreDefaultArgs: ['--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'], args: ['--autoplay-policy=no-user-gesture-required', '--no-first-run', '--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] }); const browser = await chromium.connect(server.wsEndpoint());
    try {
      hand.natural(WINDOW); const room = ROOM ? await hand.room(browser, BASE, WINDOW, OUT) : null;
      const page = await browser.newPage({ viewport: { width: cells * 3, height: high * 3 } }); page.on('console', (m) => { if (m.type() !== 'log' && !/Failed to load/.test(m.text())) console.log(`   page ${m.type()}: ${m.text().slice(0, 300)}`); }); page.on('response', (r) => { if (r.status() >= 400) bad[`${r.status()} ${r.url().replace(/^.*?\/\/[^/]*/, '').slice(0, 60)}`] = 1; }); page.on('pageerror', (e) => console.log('   page error:', String(e).slice(0, 300)));
      const bad = {}; const files = []; page.on('response', (r) => { if (/\/api\/omega\/cloth\//.test(r.url()) && !r.fromServiceWorker()) files.push([Date.now(), Number(r.headers()['content-length'] ?? 0)]); }); const held = []; const note = (name) => { if (args.includes('--memory')) held.push(`${name} ${memory(server.process().pid)}`); };
      if (args.includes('--swap')) { const [from, to] = opt('--swap').split('='); let swapped = 0; await page.context().route('**/_next/static/**/*.js', async (route) => { const r = await route.fetch(); const text = await r.text(); if (text.includes(from)) swapped += 1; await route.fulfill({ response: r, body: text.split(from).join(to) }); }); page.on('close', () => console.log(`     swapped ${from} for ${to} in ${swapped} files`)); }
      if (WINDOW) { await hand.front(page); if (room) { await hand.covered(room); await page.bringToFront(); } }
      if (args.includes('--memory')) { await page.goto(`${BASE}/forum`); await sleep(8000); note('the site as it is'); }
      if (args.includes('--slow')) { const c = await page.context().newCDPSession(page); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 20, downloadThroughput: 30e6 / 8, uploadThroughput: 10e6 / 8 }); }
      const t0 = Date.now(); await page.goto(`${BASE}/omega/approach${by === 'own' ? '' : `?by=${by}`}`); await page.waitForFunction(() => ['open', 'floor', 'failed'].includes(document.querySelector('[data-said]')?.getAttribute('data-said')), null, { timeout: 60000 });
      console.log(`${size} asked for ${by}: ${await page.locator('[data-said]').getAttribute('data-said')} ${await page.locator('[data-said]').getAttribute('data-why')}, by ${await page.locator('[data-said]').getAttribute('data-by')}, after ${Date.now() - t0} ms; a picture before it was seen ${await page.locator('[data-said]').getAttribute('data-first')} ms, dots ${await page.locator('[data-said]').getAttribute('data-dots')} px; canvas ${await page.evaluate(() => { const c = document.querySelector('[data-said] canvas'); return `${c.width} x ${c.height} shown ${c.clientWidth} x ${c.clientHeight}`; })}`);
      let draw = null; for (const w of page.workers()) if (await w.evaluate(() => String(self.onmessage).includes('wheel'))) draw = w; if (!draw) throw new Error('its drawing thread was not found');
      await draw.evaluate(() => { const post = self.postMessage.bind(self); self.postMessage = (m, ...r) => { if (m.kind === 'times') self.told = m; else post(m, ...r); }; self.onmessage({ data: { kind: 'times' } }); });
      const times = () => draw.evaluate(() => { self.onmessage({ data: { kind: 'times' } }); return self.told; });
      const mx = cells * 1.5, my = high * 1.5; await page.mouse.move(mx, my); const rows = []; await page.evaluate(() => { const b = document.querySelector('[data-said]'); window.__steps = [[b.dataset.dots, performance.now()]]; new MutationObserver(() => { if (b.dataset.dots !== window.__steps.at(-1)[0]) window.__steps.push([b.dataset.dots, performance.now()]); }).observe(b, { attributes: true }); });
      const steps = () => page.evaluate(() => window.__steps.map(([d, t]) => [d, t - performance.now()])); const row = async () => { const t = await times(); t.dots = (await steps()).at(-1)[0]; rows.push(t); }; const watched = HAND ? await hand.begin(browser, page, draw) : null;
      if (NEAR) { for (let n = 0; n < 110; n += 1) { await page.mouse.wheel(0, -100); await sleep(25); } await row(); const t1 = Date.now(); let left = -1; for (let quiet = 0; quiet < 3 && Date.now() - t1 < 40000;) { await sleep(700); const t = await times(); if (t.between.length) { quiet = 0; left = t.missing.at(-1); } else quiet += 1; } console.log(`     every tile by the rope: ${left} still missing after ${Date.now() - t1} ms, at ${(await times()).second.toFixed(2)} s`); }
      const states = async () => `the web ${await page.evaluate(() => document.visibilityState)}${room ? `, his room ${await room.evaluate(() => document.visibilityState)}` : ''}`; console.log(`     ${await states()}`);
      if (WINDOW && await page.evaluate(() => document.visibilityState) !== 'visible') throw new Error('NOT MEASURED: the web is not in front');
      // The same hand as fly.cjs's: notches in bursts, in and out and in again, drags between and during. (Near: to and fro over the last 1.5 s of the film.)
      await page.evaluate(() => { window.__all = performance.now(); }); const began = Date.now(); let n = 0, way = NEAR ? 1 : -1; const turns = NEAR ? 14 : 62;
      for (let from = began; Date.now() - from < LONG * 1000 && Date.now() - began < (LONG + 30) * 1000;) {
        await page.mouse.wheel(0, way * 100);
        if (n % 30 === 12) { await page.mouse.down(); for (let k = 0; k < 24; k += 1) { await sleep(16); await page.mouse.move(mx, my + high * 3 * 0.012 * k * (n % 60 === 12 ? 1 : -1)); } await page.mouse.up(); await page.mouse.move(mx, my); }
        n += 1; await sleep(90 + 60 * Math.sin(n)); if (n % turns === 0) way = -way; if (n % 6 === 0) { await row(); const s = await steps(); if (s.length > 1) from = Math.max(began, Date.now() + s.at(-1)[1]); }
      }
      await row(); const all = await steps(); console.log(`     DOTS: ${all.map(([d, t]) => `${d} px from ${((t - all[0][1]) / 1000).toFixed(1)} s on`).join(', then ')}; canvas ${await page.evaluate(() => { const c = document.querySelector('[data-said] canvas'); return `${c.width} x ${c.height}`; })}`); const felt = watched ? await watched.end() : null; console.log(`     at the end: ${await states()}`); await page.screenshot({ path: path.join(OUT, `ride-${by}-${cells}.png`) });
      const say = (name, pick) => {
        const some = rows.filter(pick); const b = some.flatMap((r) => r.between), k = some.flatMap((r) => r.card), t = some.flatMap((r) => r.took); if (!b.length) return;
        const off = b.filter((v, i) => i && Math.abs(v - b[i - 1]) > 10).length;
        console.log(`RIDE ${size} ${by} ${name}: ${b.length} pictures; the card ${at(k, 0.5).toFixed(1)} / one in twenty ${at(k, 0.95).toFixed(1)} / one in a hundred ${at(k, 0.99).toFixed(1)} / worst ${at(k, 1).toFixed(0)} ms (${k.length}); from one to the next ${at(b, 0.5).toFixed(1)} / ${at(b, 0.95).toFixed(1)} / ${at(b, 0.99).toFixed(1)} / worst ${at(b, 1).toFixed(0)}; over 20 ms ${(100 * b.filter((v) => v > 20).length / b.length).toFixed(0)} in 100; off the beat ${off}; this thread ${at(t, 0.5).toFixed(1)} / ${at(t, 0.95).toFixed(1)}; tiles waited for ${at(some.flatMap((r) => r.missing), 0.95)}; pieces at most ${(Math.max(...some.flatMap((r) => r.pieces)) / 1e6).toFixed(2)} M`);
      };
      { let most = 0; for (let a = 0, b = 0; b < files.length; b += 1) { while (files[b][0] - files[a][0] > 60000) a += 1; most = Math.max(most, b - a + 1); } console.log(`     files of the cloth: ${files.length}, ${(files.reduce((s, x) => s + x[1], 0) / 1e6).toFixed(1)} MB; the most within a minute ${most}`); } console.log(`     refused: ${Object.keys(bad).join(', ') || 'nothing'}`); for (const d of new Set(rows.map((r) => r.dots))) { say(`at ${d} px, whole`, (r) => r.dots === d); for (const [a, b] of [[0, 5.5], [5.5, 8], [8, 9.6]]) say(`at ${d} px, ${a} to ${b} s`, (r) => r.dots === d && r.second >= a && r.second < b); }
      if (felt) for (const line of felt) console.log(`HAND ${size} ${by}: ${line}`);
      if (all.length > 1) { await page.reload(); await page.waitForFunction(() => document.querySelector('[data-said]')?.dataset.dots); console.log(`     the next visit begins with ${await page.evaluate(() => document.querySelector('[data-said]').dataset.dots)} px`); }
      if (args.includes('--memory')) { note('after the ride'); await sleep(4000); note('four seconds later'); await page.goto(`${BASE}/forum`); await sleep(8000); note('back on the site'); console.log(`MEMORY ${size} ${by}, the whole browser in MB: ${held.join(', ')}`); }
    } catch (e) { red = 1; console.log(`RED ${size} ${by}: ${e.message.slice(0, 500)}`); } finally { await browser.close(); await server.close(); }
  }
  process.exit(red);
})();
