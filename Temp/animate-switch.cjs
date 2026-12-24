/*
 * ANIMATE's server saving, built and started as the live site is: with the switch as `.env.production` has it, a visitor who isn't signed in is told
 * how to keep work on the server, and a made-up SHARE LINK is simply off. With the switch taken away neither is true (`--off`), so the line in
 * .env.production is what does it. The database's address is a made-up one: nothing live is asked for anything.
 *   node Temp/animate-switch.cjs [--off]      (only on GitHub's computers: it builds)
 */
const { spawn, spawnSync } = require('node:child_process');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('../scripts/browser.cjs');

if (process.env.FLEET !== '1') { console.error('only on the fleet: it builds the site'); process.exit(2); }
const OFF = process.argv.includes('--off');
const PORT = 4581;
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: 'https://stand-in.test', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'public-key', ...(OFF ? { NEXT_PUBLIC_ANIMATE_DATA_SOURCE: '' } : {}) };
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next');
if (spawnSync(process.execPath, [next, 'build'], { env, stdio: ['ignore', 'ignore', 'inherit'] }).status !== 0) { console.error('FAIL it does not build'); process.exit(1); }
const site = spawn(process.execPath, [next, 'start', '-p', String(PORT)], { env, stdio: 'ignore' });
let failures = 0;
const check = (name, ok, detail) => { if (!ok) failures += 1; console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name} (${detail})`); };
(async () => {
  for (let n = 0; n < 60; n += 1) { try { if ((await fetch(`http://localhost:${PORT}/animate`)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 1000)); }
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.route((url) => url.hostname !== 'localhost', (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.slice(0, 200)));
  await page.goto(`http://localhost:${PORT}/animate`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.locator('[data-animate-server-status]').waitFor({ state: 'attached', timeout: 60000 });
  const words = async () => (await page.locator('[data-animate-server-status]').textContent()).trim();
  for (let n = 0; n < 40 && (await words()) === ''; n += 1) await page.waitForTimeout(250);
  const said = await words();
  check(OFF ? 'switch off: nothing is promised about the server' : 'signed out, it says how to keep work on the server', said === (OFF ? '' : 'SIGN IN TO KEEP IT ON THE SERVER'), said || 'nothing said');
  await page.goto(`http://localhost:${PORT}/animate/share/${'x'.repeat(43)}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(4000);
  const link = (await page.evaluate(() => document.body.innerText)).toUpperCase();
  check(OFF ? 'switch off: share links are not on yet' : 'share links are on', /NOT ON YET/.test(link) === OFF, link.replace(/\s+/g, ' ').slice(0, 120));
  check('no errors in the page', errors.length === 0, errors[0] ?? 'none');
  await browser.close();
  site.kill();
  console.log(failures === 0 ? 'ALL PASSED' : `${failures} FAILED`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((error) => { console.error(error); site.kill(); process.exit(1); });
