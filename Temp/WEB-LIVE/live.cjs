/* The live page as a visitor gets it, over the real line, once: what stands there in the first seconds, when the web is there, how its tiles come. No window. From SERVER:
 *   node Temp/WEB-LIVE/live.cjs <pictures' folder>      (runs on the laptop, in the worker's turn; takes its own folder away) */
'use strict';
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawn, spawnSync } = require('node:child_process'); const ROOT = 'C:\\debaser-worker', URL_ = 'https://debaser.site/omega/approach'; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const at = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : NaN; };
async function there(dir) {
  const rules = require(path.join(ROOT, 'worker-slots.cjs')); let taken; const t00 = Date.now(); for (;;) { taken = rules.takeSlot({ kind: 'speed', group: 'WEB-APPROACH', alone: true, resources: ['here:omega-fast'], needGB: 2 }, { id: path.basename(dir) }); if (taken.slot) break; if (Date.now() - t00 > 30 * 60000) { console.log('NOT MEASURED: not free'); return; } await sleep(20000); }
  setTimeout(() => process.exit(4), 5 * 60000).unref(); let browser = null;
  try {
    const lanes = path.join(ROOT, 'lane'); const pk = fs.readdirSync(lanes).filter((l) => !l.startsWith('.')).map((l) => path.join(lanes, l, 'node_modules/playwright-core')).find((p) => fs.existsSync(path.join(p, 'package.json'))); const { chromium } = require(pk);
    browser = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--mute-audio'] });
    for (const visit of ['first', 'second']) {
      const context = browser.contexts()[0] ?? await browser.newContext({ viewport: { width: 1800, height: 969 } }); const page = await context.newPage(); const files = []; const bad = [];
      page.on('requestfinished', (r) => { if (/\/api\/omega\/cloth\//.test(r.url())) files.push([Date.now(), r.timing().responseEnd - r.timing().requestStart, r.timing().responseStart - r.timing().requestStart]); }); page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url().slice(20, 80)}`); });
      const t0 = Date.now(); const since = () => ((Date.now() - t0) / 1000).toFixed(1); const go = page.goto(URL_, { waitUntil: 'commit' }); await go; console.log(`${visit} visit: the page answers after ${since()} s`);
      await page.waitForFunction(() => document.querySelector('p[role=status]')?.getBoundingClientRect().width > 0, null, { polling: 30 }); console.log(`  its words stand there after ${since()} s: "${await page.locator('p[role=status]').innerText()}"`); await page.screenshot({ path: path.join(dir, `${visit}-words.png`) });
      await page.waitForFunction(() => ['open', 'floor', 'failed'].includes(document.querySelector('[data-said]')?.dataset.said), null, { timeout: 60000, polling: 30 }); const d = await page.evaluate(() => ({ ...document.querySelector('[data-said]').dataset })); console.log(`  THE WEB STANDS after ${since()} s: ${d.said} by ${d.by}, ${d.dots} px, a picture ${d.first} ms; files until then ${files.length}`); await page.screenshot({ path: path.join(dir, `${visit}-open.png`) });
      let was = -1; while (was !== files.length && Date.now() - t0 < 40000) { was = files.length; await sleep(1200); } console.log(`  nothing more on the way after ${((files.at(-1)?.[0] ?? t0) - t0) / 1000} s, ${files.length} files`);
      const before = files.length, t1 = Date.now(); await page.mouse.move(900, 480); for (let n = 0; n < 90; n += 1) { await page.mouse.wheel(0, -100); await sleep(60); } const rolled = Date.now(); was = -1; while (was !== files.length && Date.now() - rolled < 40000) { was = files.length; await sleep(1200); }
      const mine = files.slice(before); console.log(`  rolled all the way in, in ${((rolled - t1) / 1000).toFixed(1)} s: ${mine.length} files; the last came ${(((mine.at(-1)?.[0] ?? rolled) - rolled) / 1000).toFixed(1)} s after the hand stopped; a file takes ${at(mine.map((f) => f[1]), 0.5).toFixed(0)} ms / one in twenty ${at(mine.map((f) => f[1]), 0.95).toFixed(0)}; refused: ${[...new Set(bad)].join(', ') || 'nothing'}`);
      await page.screenshot({ path: path.join(dir, `${visit}-in.png`) }); console.log(`  says at the end: "${await page.locator('p[role=status]').innerText()}"`); await page.close();
    }
  } finally { await browser?.close(); rules.releaseSlot(taken.slot); }
}
if (process.argv[2] === '--there') there(process.argv[3]).then(() => process.exit(0), (e) => { console.log('RED', e.message.slice(0, 400)); process.exit(1); });
else if (fs.existsSync('I:/DEBASER/sessions/MATCH-ON')) console.log('MATCH-ON: not now');
else {
  const out = process.argv[2]; const dir = `${ROOT}\\speed\\web-approach-live-${Date.now().toString(36)}`; const SCP = 'C:\\Windows\\System32\\OpenSSH\\scp.exe'; const to = `laptop:/${dir.replace(/\\/g, '/')}`; const ssh = (c) => spawnSync('ssh', ['-o', 'BatchMode=yes', 'laptop', c], { encoding: 'utf8', windowsHide: true, timeout: 60000 });
  if (os.hostname().toUpperCase() !== 'SERVER' || ssh(`mkdir "${dir}"`).status !== 0) { console.log('the laptop does not answer'); process.exit(2); } spawnSync(SCP, ['-q', __filename, `${to}/live.cjs`], { windowsHide: true });
  spawn('ssh', ['-o', 'BatchMode=yes', 'laptop', `node "${dir}\\live.cjs" --there "${dir}"`], { stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true }).on('close', (code) => { fs.mkdirSync(out, { recursive: true }); spawnSync(SCP, ['-q', `${to}/*.png`, out], { windowsHide: true }); ssh(`rmdir /s /q "${dir}"`); process.exitCode = code ?? 1; });
}
