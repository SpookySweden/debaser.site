// A STORM RIDDEN ON THE BUILT PAGE, by its name, as a visitor does (GitHub's computers only: it builds). node Temp/ride-storm.cjs <gas|water>    Pictures: Temp/shots/ride-*.png: look at them.
const { spawn, spawnSync } = require('node:child_process'); const fs = require('node:fs'); const { chromium } = require('playwright-core');
if (process.env.FLEET !== '1') { console.log('only on GitHub'); process.exit(1); }
const which = process.argv[2] ?? 'gas';
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = 'node_modules/next/dist/bin/next';
const made = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 }); if (made.status !== 0) { console.log('RED no build ' + made.stderr.slice(-1500)); process.exit(1); }
const site = spawn(process.execPath, [next, 'start', '-p', '4555'], { env, stdio: 'ignore' }); process.on('exit', () => site.kill());
const { loadOf, sceneAt } = require('./weather/place.cjs');
const places = which === 'gas' ? [[3, 0, 1], [3, 0, 2], [3, 0, 3], [1, 0, 1], [1, 0, 2], [2, 0, 1], [2, 0, 2], [4, 0, 1], [4, 0, 2], [5, 0, 2]] : [[23, 1, 4], [23, 1, 3], [23, 0, 2], [7, 0, 1], [7, 0, 2]];
(async () => {
  for (let n = 0; n < 60; n += 1) { try { if ((await fetch('http://localhost:4555/forum')).ok) break; } catch { /* not up */ } await new Promise((r) => setTimeout(r, 1000)); }
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } }); // (342 cells wide: no multiple of 8.)
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' }));
    const Real = window.Worker; window.Worker = class extends Real { constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (e.data?.type === 'drawn') window.__drawn = (window.__drawn ?? 0) + 1; if (e.data?.type === 'failed') console.error('THE SKY FAILED: ' + e.data.message); }); } postMessage(m, ...r) { if (m?.type === 'init') window.__sky = this; return super.postMessage(m, ...r); } };
  });
  const page = await context.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => m.type() === 'error' && /SKY FAILED|SyntaxError|ChunkLoad/.test(m.text()) && errors.push(m.text()));
  await page.goto('http://localhost:4555/forum', { waitUntil: 'load', timeout: 120_000 }); await page.keyboard.press('Enter'); await page.waitForTimeout(6000);
  await page.waitForFunction(() => window.__sky !== undefined && (window.__drawn ?? 0) > 20, null, { timeout: 90_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  fs.mkdirSync('Temp/shots', { recursive: true });
  let name = null;
  for (const place of places) {
    await page.evaluate((load) => window.__sky.postMessage({ type: 'action', name: load }), loadOf(sceneAt(...place)));
    const tag = await page.waitForSelector('[data-storm-tag]', { timeout: 40_000 }).catch(() => null);
    console.log('PLACE ' + place.join('/') + ': ' + (tag === null ? 'no storm named' : await tag.getAttribute('data-storm-tag')));
    if (tag === null) continue;
    name = await tag.getAttribute('data-storm-tag');
    await page.screenshot({ path: `Temp/shots/ride-${which}-00.png` });
    await page.click(`[data-storm-tag="${name}"]`, { force: true, timeout: 5000 }).catch((e) => console.log('CLICK ' + e.message.slice(0, 120)));
    await page.waitForTimeout(1500);
    if ((await page.$('[data-storm-riding]')) === null) { console.log('not ridden'); name = null; continue; }
    break;
  }
  if (name === null) { console.log('RED no storm could be ridden'); process.exit(1); }
  // (A storm may be over before you are down in it: then the next one is ridden, from as near as you have come.)
  let rides = 1;
  for (let k = 1; k <= 28; k += 1) {
    if ((await page.$('[data-storm-riding]')) === null) for (const tag of await page.$$('[data-storm-tag]')) {
      if (/IS OVER/.test(await tag.textContent().catch(() => 'IS OVER'))) continue;
      name = await tag.getAttribute('data-storm-tag');
      await tag.click({ force: true, timeout: 2000 }).catch(() => {});
      rides += 1;
      break;
    }
    await page.waitForTimeout(1500); await page.screenshot({ path: `Temp/shots/ride-${which}-${String(k).padStart(2, '0')}.png` }); }
  // SHOW VIEW while you ride: S sets it out, its ESC leaves SHOW alone, and the next ESC leaves the storm.
  const said = async (what, want) => { const is = await page.evaluate(() => ({ show: document.documentElement.hasAttribute('data-omega-show'), riding: document.querySelector('[data-storm-riding]') !== null })); const yes = is.show === want.show && is.riding === want.riding; console.log(`${yes ? 'ok' : 'RED'} ${what}: SHOW ${is.show}, riding ${is.riding}`); if (!yes) errors.push(what); };
  if ((await page.$('[data-storm-riding]')) !== null) {
    // (WHAT IS REAL's card over a ride: its ESC shuts the card alone.)
    await page.evaluate(() => document.querySelector('[data-omega-real-key]').click()); await page.waitForTimeout(500); const card = async () => (await page.$('[data-what-real]')) !== null; if (!(await card())) errors.push('no card'); await page.keyboard.press('Escape'); await page.waitForTimeout(500); if (await card()) errors.push('the card stays'); await said('ESC under the card', { show: false, riding: true });
    await page.evaluate(() => document.activeElement?.blur?.());
    await page.keyboard.press('s'); await page.waitForTimeout(1200); await page.screenshot({ path: `Temp/shots/ride-${which}-show.png` }); await said('S on a ride', { show: true, riding: true });
    await page.keyboard.press('Escape'); await page.waitForTimeout(700); await said('ESC under SHOW', { show: false, riding: true });
    await page.keyboard.press('Escape'); await page.waitForTimeout(700); await said('ESC again', { show: false, riding: false });
  } else console.log('RED not riding, so SHOW was not tried');
  console.log(`RODE ${rides} storms, the last ${name}: ${await page.evaluate(() => window.__drawn)} pictures drawn, still riding ${(await page.$('[data-storm-riding]')) !== null}, ${errors.length} errors ${errors.slice(0, 3).join(' | ').slice(0, 300)}`);
  await browser.close(); process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.log('RED ' + e.stack); process.exit(1); });
