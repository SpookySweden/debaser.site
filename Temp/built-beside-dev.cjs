// THE BUILT SITE'S PICTURE BESIDE THE DEV SERVER'S, dot by dot, a switch ON (1222f, 2026-12-23). GitHub's computers only: it changes the files it stands in.
//   node Temp/built-beside-dev.cjs <SWITCH> <file under app/lib/backdrops, or -> <share of a cycle>[,<another>...]
// With motion off (prefers-reduced-motion) OMEGA draws one whole picture of a moment, and the clock is held: so the two must be the same. Proof that it can see: another moment must differ.
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const [name, file, list = '0.057'] = process.argv.slice(2);
const stop = (why) => { console.log(`RED ${name}: ${why}`); process.exit(1); };
if (process.env.FLEET !== '1') stop('only on GitHub');
if (file !== '-') { const f = path.join('app/lib/backdrops', file), was = fs.readFileSync(f, 'utf8'), now = was.replace(new RegExp(`(${name}(?:: [^=]*)? = \\{[^}]*?on: )false`), '$1true'); if (now === was && !new RegExp(`${name}(?:: [^=]*)? = \\{[^}]*?on: true`).test(was)) stop('no such switch'); fs.writeFileSync(f, now); }
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next');
const moments = list.split(',').map(Number);
async function shots(how, port) {
  const site = spawn(process.execPath, [next, how, '-p', String(port)], { env, stdio: 'ignore' });
  for (let n = 0; n < 120; n += 1) { try { if ((await fetch(`http://localhost:${port}/forum`)).ok) break; } catch { /* not up */ } await new Promise((r) => setTimeout(r, 1500)); }
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const out = [];
  for (const at of moments) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
    // (Cycle 455 of an hour's length: always the same one.)
    const held = Date.UTC(2026, 11, 5) + (455 + at) * 3_600_000;
    const hold = (ms) => { Date.now = () => ms; };
    await context.addInitScript(hold, held);
    await context.addInitScript(() => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' }));
      const Real = window.Worker;
      window.Worker = class extends Real {
        constructor(...args) {
          super(...args);
          this.addEventListener('message', (e) => { if (e.data?.type === 'drawn') window.__drawn = (window.__drawn ?? 0) + 1; if (e.data?.type === 'failed') window.__failed = e.data.message; });
          const kept = [];
          this.postMessage = (message, ...rest) => (window.__clockSet === true ? Real.prototype.postMessage.call(this, message, ...rest) : void kept.push([message, ...rest]));
          const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const each of kept.splice(0)) Real.prototype.postMessage.call(this, ...each); }, 10);
          setTimeout(() => (window.__clockSet = true), 15_000);
        }
      };
      addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: 'body > *:not(:has(.backdrop-canvas)):not(.backdrop-canvas), .bars-foot, .dock, nextjs-portal { visibility: hidden !important } .backdrop-canvas { visibility: visible !important; z-index: 99999 !important }' })));
    });
    await context.route(/supabase\.co|api\.debaser\.site/, (r) => r.abort());
    const page = await context.newPage();
    page.on('worker', (w) => w.evaluate(hold, held).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
    await page.goto(`http://localhost:${port}/forum`, { waitUntil: 'load', timeout: 180_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
    await page.waitForTimeout(20_000);
    const state = await page.evaluate(() => { document.documentElement.setAttribute('data-site-hidden', 'on'); const c = document.querySelector('.backdrop-canvas'); return { w: c.width, h: c.height, drawn: window.__drawn ?? 0, failed: window.__failed ?? null }; });
    await page.waitForTimeout(500);
    fs.mkdirSync('Temp/shots', { recursive: true });
    const png = await page.locator('.backdrop-canvas').first().screenshot({ path: `Temp/shots/${name}-${at}-${how}.png` });
    const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    out.push({ data, w: info.width, h: info.height });
    console.log(`${how} at ${at}: ${JSON.stringify(state)}, picture ${info.width}x${info.height}`);
    await context.close();
  }
  await browser.close();
  site.kill();
  return out;
}
const apart = (a, b) => { let n = 0; for (let i = 0; i < a.data.length; i += 3) if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2]) n += 1; return n; };
(async () => {
  const dev = await shots('dev', 4588);
  fs.rmSync('.next', { recursive: true, force: true });
  const made = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
  if (made.status !== 0) { console.log((made.stdout + made.stderr).slice(-3000)); stop('it does not build'); }
  const built = await shots('start', 4589);
  let bad = 0;
  for (let k = 0; k < moments.length; k += 1) { const n = apart(dev[k], built[k]); if (n > 0) bad += 1; console.log(`SAME? ${name} at ${moments[k]}: ${n} of ${dev[k].w * dev[k].h} pixels another`); }
  for (let k = 1; k < moments.length; k += 1) { const n = apart(dev[k - 1], dev[k]); console.log(`and ${moments[k - 1]} beside ${moments[k]}: ${n} pixels another (must be many)`); if (n < 5000) bad += 1; }
  if (bad) stop(`${bad} not as it must be`);
  console.log(`ok ${name}: the built site draws what the dev server draws, dot by dot, at ${moments.length} moments`);
  process.exit(0);
})().catch((e) => stop(e.stack));
