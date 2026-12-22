// TODAY'S GROUND IN A REAL BROWSER, filmed: OMEGA's sky at 1920 x 1080 and DOT SIZE 4, one world of each kind asked for: (a) down from orbit,
// (b) a slow drag low over the land, (c) standing still while the clouds pass. The browser's own frames (CDP screencast), put together by ffmpeg.
//   node Temp/run-mock-drive.cjs Temp/terrain-readable/drive-real.cjs --kinds ice,temperate,desert,airless --out Temp/terrain-readable/real
// It borrows scripts/drive-starfieldplus.cjs's own hands (open, sleep, its keys and knobs), read from that file.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const OUT = opt('out', 'Temp/terrain-readable/real');
const kinds = new Set(opt('kinds', 'ice,temperate,desert,airless').split(','));
const CELL = Number(opt('cell', 4));
let t = fs.readFileSync('scripts/drive-starfieldplus.cjs', 'utf8').replace(/\r\n/g, '\n');
t = t.slice(0, t.indexOf('async function main() {')) + '\nmodule.exports = { open, sleep, terrainOnOmega };\n';
const at = path.join('scripts', '.drive-real-borrowed.cjs');
fs.writeFileSync(at, t);
const { open, sleep } = require(path.resolve(at));
fs.rmSync(at);
const { chromium } = require('playwright-core');
const { findChrome } = require(path.resolve('scripts/browser.cjs'));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { execFileSync } = require('node:child_process');
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', 'app/lib/backdrops/cyclical/cycle.ts', '--outDir', 'Temp/starfieldplus-drive-out', '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck'], { stdio: 'inherit' });
  const C = require(path.resolve('Temp/starfieldplus-drive-out/cycle.js'));
  const webbed = C.CYCLE_EPOCH + (C.cycleAt(Date.now(), 60).n + 1.3) * 60 * 60_000;
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--no-sandbox'] });
  const { page, errors } = await open(browser, { width: 1920, height: 1080, backdrop: 'cyclical', at: webbed });
  const WINDOW = '[data-dock-window="aquarium"]';
  const sky = async (key) => { await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur()); await page.keyboard.press(key); };
  const sheet = async () => { if ((await page.locator(WINDOW).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click()); await page.locator(WINDOW).waitFor({ timeout: 30000 }); };
  const shut = async () => { await page.keyboard.press('Escape'); await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 10000 }); await sleep(300); };
  const meter = async () => { await sheet(); const s = (await page.locator(`${WINDOW} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' '); await shut(); return s; };
  const knob = async (id, wait) => { await sheet(); await page.locator(`${WINDOW} [data-backdrop-knob="${id}"]`).click(); await shut(); await sleep(wait); };
  const seen = async () => { for (const w of page.workers()) { const v = await w.evaluate(() => globalThis.__debaserDriveSeen ?? null).catch(() => null); if (v !== null && v.steps > 0) return v; } return null; };
  for (const w of page.workers()) await w.evaluate(() => { globalThis.__debaserDriveSeen = {}; }).catch(() => {});
  for (let n = 0; n < 14; n += 1) { await sky('='); await sleep(80); }
  await sleep(1500);
  for (let n = 0; n < 30 && !/SYSTEMS IN VIEW/.test(await meter()); n += 1) { await sky('ArrowLeft'); await sleep(300); await sky('='); await sleep(1800); }
  // The site's windows out of the way (SANDBOX's own rule): the sky alone, with the page's own lines over it as he sees it.
  const cdp = await page.context().newCDPSession(page);
  const film = async (name, act) => {
    const dir = path.join(OUT, name);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const times = [];
    const take = ({ data, metadata, sessionId }) => { fs.writeFileSync(path.join(dir, `${times.length}.jpg`), Buffer.from(data, 'base64')); times.push(metadata.timestamp); cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); };
    cdp.on('Page.screencastFrame', take);
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1 });
    await act();
    await cdp.send('Page.stopScreencast');
    cdp.off('Page.screencastFrame', take);
    let list = '';
    for (let n = 0; n < times.length; n += 1) list += `file '${n}.jpg'\nduration ${Math.max(0.001, (times[n + 1] ?? times[n] + 0.03) - times[n]).toFixed(4)}\n`;
    fs.writeFileSync(path.join(dir, 'list.txt'), list);
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-i', path.join(dir, 'list.txt'), '-r', '30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, `${name}.mp4`)], { stdio: 'inherit' });
    console.log(name, times.length, 'pictures in', (times[times.length - 1] - times[0]).toFixed(1), 's');
    fs.rmSync(dir, { recursive: true, force: true });
  };
  const began = Date.now();
  for (let n = 0; n < 400 && kinds.size > 0 && Date.now() - began < Number(opt('minutes', 14)) * 60000; n += 1) {
    const want = [...kinds][n % kinds.size];
    for (const w of page.workers()) await w.evaluate((k) => { globalThis.__want = k; }, want).catch(() => {});
    await knob('next', 9000);
    let now = await seen();
    console.log('want', want, 'got', JSON.stringify({ kind: now?.kind, can: now?.can, planet: now?.planet, away: now?.away }));
    if (n < 2) await page.screenshot({ path: path.join(OUT, `at-${n}.png`) });
    if (now === null || !now.can || !kinds.has(now.kind)) continue;
    const kind = now.kind;
    for (let k = 0; k < 40 && !((now.day ?? 1) > 0.6); k += 1) { await sky('ArrowLeft'); await sleep(250); now = await seen(); }
    await sleep(1000);
    if ((await seen())?.kind !== kind) continue;
    await page.addStyleTag({ content: 'html.film [data-site-window="frame"], html.film [data-dock-window], html.film header, html.film nav { visibility: hidden !important; }' });
    await page.evaluate(() => document.documentElement.classList.add('film'));
    let ok = true;
    await film(`${kind}-a-down`, async () => { for (let k = 0; k < 44; k += 1) { now = await seen(); if (now?.away != null && now.away < 1.014) break; await sky('='); await sleep(260); } });
    now = await seen();
    ok = now?.away != null && now.away < 1.05;
    console.log(kind, JSON.stringify({ away: now?.away, day: now?.day }));
    if (ok) {
      await sleep(2500);
      await film(`${kind}-b-drag`, async () => {
        await page.mouse.move(960, 640);
        await page.mouse.down();
        for (let k = 1; k <= 110; k += 1) { await page.mouse.move(960 + k * 1.2, 640 + k * 2.4); await sleep(40); }
        await page.mouse.up();
      });
      await film(`${kind}-c-still`, () => sleep(6000));
      await page.screenshot({ path: path.join(OUT, `${kind}.png`) });
      kinds.delete(kind);
    }
    await page.evaluate(() => document.documentElement.classList.remove('film'));
    for (let k = 0; k < 30; k += 1) { await sky('-'); await sleep(90); }
    await sleep(1500);
  }
  console.log('not met:', [...kinds].join(',') || 'none', 'errors:', errors.length);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
