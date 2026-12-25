// ONE BUILD AND ONE START WITH A SWITCH ON (1222f, 2026-12-23). Switched off, the packer throws a feature's code away: a green build then says nothing about it.
//   node Temp/switch-on.cjs <SWITCH> <file under app/lib/backdrops> [share of a cycle to open at, 0 to 1] [pictures to wait for]     (`-` for a file: nothing is switched, the tree as it is)
// Switches it on in this copy (a throwaway one: GitHub's), builds, reads every built file as JavaScript, starts it and opens CYCLICAL OMEGA in a browser.
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), acorn = require('acorn');
// (What is made a little a picture, such as the soup, is not there yet after a jump into the middle of it: wait for 300 or so, and LOOK at Temp/shots.)
const [name, file, at = '0.4', pictures = '30'] = process.argv.slice(2);
const stop = (why) => { console.log(`RED ${name} on: ${why}`); process.exit(1); };
if (process.env.FLEET !== '1') stop('only on GitHub: it changes the files it stands in');
if (file !== '-') {
  const f = path.join('app/lib/backdrops', file), was = fs.readFileSync(f, 'utf8'), now = was.replace(new RegExp(`(${name}(?:: [^=]*)? = \\{[^}]*?on: )false`), '$1true');
  if (now === was) stop(`no "${name} = { on: false" in ${file}`);
  fs.writeFileSync(f, now);
}
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next');
fs.rmSync('.next', { recursive: true, force: true });
const built = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-4000)); stop('it does not build'); }
const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : [])) : []);
const files = [...walk('.next/server/chunks'), ...walk('.next/static')];
let bad = 0;
for (const f of files) {
  const code = fs.readFileSync(f, 'utf8');
  try { acorn.parse(code, { ecmaVersion: 'latest', allowReturnOutsideFunction: true }); } catch (e) {
    try { acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }); } catch { bad += 1; console.log(`BAD ${f}: ${e.message}\n  HERE ${code.slice(Math.max(0, (e.pos ?? 0) - 160), (e.pos ?? 0) + 80).replace(/\n/g, ' ')}`); }
  }
}
console.log(`built; ${files.length} files read, ${bad} of them no JavaScript`);
const site = spawn(process.execPath, [next, 'start', '-p', '4577'], { env, stdio: 'ignore' });
(async () => {
  for (let n = 0; n < 60; n += 1) { try { if ((await fetch('http://localhost:4577/forum')).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 1000)); }
  const { chromium } = require('playwright-core'); // (It brings no browser: GitHub's computers have Chrome.)
  const browser = await chromium.launch({ executablePath: ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  const length = 600_000, epoch = Date.UTC(2026, 11, 5), share = (Date.now() - epoch) / length, by = (Number(at) - share) * length;
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
  await context.addInitScript(shift, by);
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' }));
    const Real = window.Worker;
    window.Worker = class extends Real {
      constructor(...args) {
        super(...args);
        this.addEventListener('error', (e) => console.error(`THE SKY FAILED: ${e.message}`));
        this.addEventListener('message', (e) => { if (e.data?.type === 'drawn') window.__drawn = (window.__drawn ?? 0) + 1; if (e.data?.type === 'failed') console.error(`THE SKY FAILED: ${e.data.message}`); });
        const kept = [];
        this.postMessage = (message, ...rest) => (window.__clockSet === true ? Real.prototype.postMessage.call(this, message, ...rest) : void kept.push([message, ...rest]));
        const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const each of kept.splice(0)) Real.prototype.postMessage.call(this, ...each); }, 10);
        setTimeout(() => (window.__clockSet = true), 15_000);
      }
    };
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && /SKY FAILED|SyntaxError|ChunkLoad/.test(m.text()) && errors.push(m.text()));
  page.on('worker', (w) => w.evaluate(shift, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
  await page.goto('http://localhost:4577/forum', { waitUntil: 'load', timeout: 120_000 }).catch((e) => errors.push(e.message));
  await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 }).catch(() => errors.push('no sky on the page'));
  await page.waitForFunction((most) => (window.__drawn ?? 0) >= most, Number(pictures), { timeout: 90_000 }).catch(() => {});
  const drawn = await page.evaluate(() => window.__drawn ?? 0).catch(() => 0);
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')).catch(() => {});
  fs.mkdirSync('Temp/shots', { recursive: true });
  // Rolled into a galaxy: at a few places, until the corner says one.
  const corner = () => page.evaluate(() => (document.querySelector('.cyclical-readout-label')?.innerText ?? '').replace(/\n/g, ' | ')).catch(() => '');
  let inside = false;
  for (const [x, y] of [[760, 300], [900, 420], [640, 380], [1000, 250], [820, 520], [560, 250]]) {
    await page.mouse.move(x, y);
    for (let k = 0; k < 40 && !inside; k += 1) { await page.mouse.wheel(0, -120); await page.waitForTimeout(120); inside = /THIS GALAXY|A STAR|SYSTEM IN/.test(await corner()); }
    if (inside) break;
    for (let k = 0; k < 40; k += 1) { await page.mouse.wheel(0, 120); await page.waitForTimeout(40); }
  }
  console.log((inside ? 'ok inside: ' : 'RED never inside: ') + (await corner()).slice(0, 220));
  if (!inside) errors.push('never inside');
  await page.mouse.move(5, 5);
  const from = Date.now();
  for (let k = 0; k < 100; k += 1) {
    await page.waitForTimeout(Math.max(0, from + k * 2000 - Date.now()));
    await page.screenshot({ path: `Temp/shots/stay-${String(k).padStart(3, '0')}.png` }).catch(() => {});
    const said = await page.evaluate(() => (document.querySelector('.cyclical-readout-label')?.innerText ?? '').replace(/\n/g, ' | ').slice(0, 230)).catch(() => '');
    const line = await page.evaluate(() => [...document.querySelectorAll('[data-cyclical-line], .cyclical-line')].map((e) => e.textContent).join(' ')).catch(() => '');
    console.log('SHOT ' + k + ': ' + said + ' || ' + line + ' || ' + (await page.evaluate(() => window.__drawn)));
  }
  await browser.close();
  site.kill();
  for (const e of errors.slice(0, 5)) console.log('  the page said: ' + e.slice(0, 300));
  if (bad || errors.length || drawn < Number(pictures)) stop(`${bad} broken files, ${errors.length} errors, ${drawn} pictures drawn`);
  console.log(`ok ${name} ${file === '-' ? 'as it is' : 'on'}: builds, starts, ${drawn} pictures drawn, no error`);
  process.exit(0);
})().catch((e) => { site.kill(); stop(e.stack); });
