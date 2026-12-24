#!/usr/bin/env node
/*
 * NO HITCH in a real browser: the page as it is SERVED (`next build`, `next start`, mock data), a real mouse, 1920 x 1080 at DOT SIZE 5 (384 x 216), CYCLE 10, hour 414: the map at rest, the
 * click on a meeting and the flight, ESC, ESC again, home. Two things are counted: the page's own long tasks (`longtask`, over 50 ms), and how long the sky's thread takes from being
 * asked for a picture to its being drawn. The packer throws switched-off code away: run it on a tree whose `MEET.on` is true (a copy).
 *   node Temp/no-hitch/browser.cjs <tree> [--port 4131] [--built]     builds that tree if it isn't, serves it, flies, says the table
 */
const { spawn, spawnSync } = require('node:child_process');
const path = require('node:path');
const kit = require('./kit.cjs');
const argv = process.argv.slice(2);
const ROOT = path.resolve(argv[0]);
const PORT = argv.includes('--port') ? Number(argv[argv.indexOf('--port') + 1]) : 4131;
const env = { NEXT_FONT_GOOGLE_MOCKED_RESPONSES: path.join(ROOT, 'Temp/google-fonts.cjs'), ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const name of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
const NEXT = path.join(ROOT, 'node_modules/next/dist/bin/next');
const sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const EPOCH = Date.UTC(2026, 11, 5);
const F = 0.43;

async function main() {
  if (!argv.includes('--built')) {
    const r = spawnSync(process.execPath, [NEXT, 'build'], { cwd: ROOT, env, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`the build: ${r.stdout.slice(-1500)}${r.stderr.slice(-800)}`);
    console.log('built');
    if (argv.includes('--build-only')) return;
  }
  const mark = kit.markAt(ROOT, F);
  const server = spawn(process.execPath, [NEXT, 'start', '-p', String(PORT)], { cwd: ROOT, env, stdio: 'ignore' });
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  try {
    for (let n = 0; n < 60; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    // (The list of meetings is made a little at a time: 45 s before the click.)
    const by = EPOCH + (kit.HOUR + F) * kit.MINUTES * 60_000 - 50_000 - Date.now();
    const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    await context.addInitScript(shift, by);
    await context.addInitScript((minutes) => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes, detail: 'high', cell: 5, colours: 'true' }));
      window.__took = [];
      window.__long = [];
      new PerformanceObserver((list) => { for (const e of list.getEntries()) window.__long.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
      const Real = window.Worker;
      window.Worker = class extends Real {
        constructor(...args) {
          super(...args);
          const asked = [];
          this.addEventListener('message', (event) => {
            if (event.data?.type === 'failed') window.__failed = String(event.data.message);
            if (event.data?.type === 'drawn' && asked.length > 0) { const at = asked.shift(); window.__took.push([at, performance.now() - at]); }
          });
          const kept = [];
          const send = (all) => { if (all[0]?.type === 'step') asked.push(performance.now()); Real.prototype.postMessage.apply(this, all); };
          this.postMessage = (...all) => (window.__clockSet === true ? send(all) : void kept.push(all));
          const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const all of kept.splice(0)) send(all); }, 10);
          setTimeout(() => (window.__clockSet = true), 15_000);
        }
      };
    }, kit.MINUTES);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('worker', (worker) => worker.evaluate(shift, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
    await page.goto(`http://localhost:${PORT}/forum`, { waitUntil: 'load' });
    await page.waitForSelector('.backdrop-canvas');
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await page.addStyleTag({ content: '.bars-foot, .dock { visibility: hidden !important }' });
    const legs = [];
    const leg = async (name, ms, go = async () => {}) => { const from = await page.evaluate(() => performance.now()); await go(); await sleep(ms); legs.push([name, from, await page.evaluate(() => performance.now())]); };
    const until = EPOCH + (kit.HOUR + F) * kit.MINUTES * 60_000 - by;
    await sleep(Math.max(0, until - Date.now() - 6000));
    await leg('the map at rest', 5000);
    const at = { x: (mark.x + 0.3) * 5, y: (mark.y + 0.3) * 5 };
    await leg('the click on a meeting and the flight', 7000, async () => { await page.mouse.move(at.x - 60, at.y - 40); await page.mouse.move(at.x, at.y, { steps: 6 }); await sleep(400); await page.mouse.click(at.x, at.y); });
    if (argv.includes('--shot')) await page.screenshot({ path: argv[argv.indexOf('--shot') + 1] });
    await leg('ESC, the ride lets go', 2000, () => page.keyboard.press('Escape'));
    await leg('ESC again, home', 4500, () => page.keyboard.press('Escape'));
    const { took, long, failed } = await page.evaluate(() => ({ took: window.__took, long: window.__long, failed: window.__failed ?? null }));
    console.log(`${ROOT}: ms from asking the sky's thread for a picture to having it, middle / one in twenty / worst (over 33, over 50); the page's own long tasks`);
    for (const [name, from, to] of legs) {
      const mine = took.filter(([t]) => t >= from && t < to).map(([, ms]) => ms);
      const tasks = long.filter(([t]) => t >= from && t < to).map(([, ms]) => Math.round(ms));
      console.log(`  ${name.padEnd(40)} ${kit.said(mine).map((x) => x.toFixed(1).padStart(6)).join(' /')} (${mine.filter((x) => x > 33).length}, ${mine.filter((x) => x > 50).length}) of ${mine.length};  long tasks ${tasks.length}${tasks.length > 0 ? `: ${tasks.join(', ')}` : ''}`);
    }
    if (errors.length > 0 || failed !== null) throw new Error(`something failed: ${errors.join(' | ')} ${failed}`);
  } finally {
    await browser.close();
    server.kill();
  }
}
main().catch((error) => { console.error(error); process.exit(1); });
