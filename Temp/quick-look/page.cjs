/* eslint-disable */
// A LOOK: the built page as it is served, mock data, a real mouse, CYCLE 10, one roll out a second; stills all the way.      node Temp/quick-look/page.cjs <main | mine>      only on GitHub (it changes the file it stands in)
const { spawn, spawnSync, execFileSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), ROOT = path.join(__dirname, '..', '..'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
if (process.env.FLEET !== '1') { console.log('only on GitHub'); process.exit(1); }
const which = process.argv[2], OUT = path.join(__dirname, 'out', which), FILE = 'app/lib/backdrops/cyclical/survey.ts', BASE = '4f077a5e33d5775995b39404781ca3ef2ba558f0', PORT = 4571, CYCLE = 600000;
fs.mkdirSync(OUT, { recursive: true });
if (which === 'main') { try { execFileSync('git', ['cat-file', '-e', `${BASE}^{commit}`], { cwd: ROOT, stdio: 'ignore' }); } catch { execFileSync('git', ['fetch', '-q', '--unshallow', 'origin'], { cwd: ROOT }); } fs.writeFileSync(path.join(ROOT, FILE), execFileSync('git', ['show', `${BASE}:${FILE}`], { cwd: ROOT, encoding: 'utf8' })); }
const EPOCH = Function(`return ${fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/cyclical/cycle.ts'), 'utf8').match(/CYCLE_EPOCH = ([^;]+);/)[1]}`)();
const env = { NEXT_FONT_GOOGLE_MOCKED_RESPONSES: path.join(ROOT, 'Temp/google-fonts.cjs'), ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const phase = () => (((Date.now() - EPOCH) % CYCLE) + CYCLE) % CYCLE / CYCLE;
(async () => {
  const next = path.join(ROOT, 'node_modules/next/dist/bin/next'), b = spawnSync(process.execPath, [next, 'build'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1e9 });
  if (b.status !== 0) throw new Error(`the build failed: ${b.stdout.slice(-1200)}${b.stderr.slice(-1200)}`);
  const server = spawn(process.execPath, [next, 'start', '-p', String(PORT)], { cwd: ROOT, env, stdio: 'ignore', detached: true }), { chromium } = require('playwright'), browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (let n = 0; n < 90; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
    const rides = [{ at: 0.1, name: 'minute-1' }, { at: 0.3, name: 'minute-3' }].sort((p, q) => ((p.at - phase() + 1) % 1) - ((q.at - phase() + 1) % 1));
    for (const { at, name } of rides) {
      const context = await browser.newContext({ viewport: { width: 1200, height: 646 } }), page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
      await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
      await context.addInitScript(() => {
        localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 3, colours: 'true' }));
        const Real = window.Worker; window.Worker = class extends Real { constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (e.data?.type === 'failed') window.__failed = String(e.data.message); if (e.data?.type === 'drawn' && e.data.meters) { const m = e.data.meters.find((q) => q.id === 'view-ly'); if (m) window.__view = m.value; } }); } };
      });
      // (Opened a good twenty seconds before, looked at, then rolled.)
      const wait = ((at - phase() + 1) % 1) * CYCLE - 25000; if (wait > 0) await sleep(wait);
      await page.goto(`http://localhost:${PORT}/forum`, { waitUntil: 'domcontentloaded', timeout: 90000 }); await page.waitForFunction(() => window.__view !== undefined, null, { timeout: 60000 }); await sleep(1500);
      const bare = await page.evaluate(() => { for (let y = 620; y > 60; y -= 20) for (let x = 20; x < 1180; x += 20) { const e = document.elementFromPoint(x, y); if (e && e.closest('[data-site-window="frame"]') === null && e.closest('[data-site-window="desk"]') !== null) return { x, y }; } return null; });
      if (!bare) throw new Error('no bare place'); await page.mouse.move(bare.x, bare.y);
      const left = ((at - phase() + 1) % 1) * CYCLE; if (left < CYCLE / 2) await sleep(left);
      const t0 = Date.now(), log = []; let shots = 0, rolls = 0;
      const shot = async (what) => { shots += 1; const t = (Date.now() - t0) / 1000, view = await page.evaluate(() => window.__view), p = phase() * 60; await page.screenshot({ path: path.join(OUT, `${name}-${String(shots).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 80 }); log.push({ shot: shots, t: +t.toFixed(2), minute: +p.toFixed(2), rolls, what, view }); };
      const legs = [['rolled out', 12, 100], ['at rest', 0, 0], ['rolled in', 4, -100], ['rolled out again', 5, 100], ['at rest again', 0, 0]];
      await shot('before');
      for (const [what, many, dy] of legs) { if (!many) { for (let k = 0; k < 4; k += 1) { await shot(what); await sleep(300); } continue; }
        for (let k = 0; k < many; k += 1) { const from = Date.now(); await page.mouse.wheel(0, dy); rolls += 1; while (Date.now() - from < 780) await shot(what); await sleep(Math.max(0, 1000 - (Date.now() - from))); } }
      const failed = await page.evaluate(() => window.__failed ?? null); fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify({ which, name, bare, failed, errors, log }));
      const by = []; for (const q of log) if (!by.length || by.at(-1)[0] !== q.rolls) by.push([q.rolls, q.view]); else by.at(-1)[1] = q.view;
      console.log(`LOOK ${which} ${name}: ${shots} stills, failed ${failed}, errors ${errors.length}; light-years in view after each roll: ${by.map(([r, v]) => `${r}: ${Number(v).toExponential(3)}`).join('  ')}`);
      await context.close();
    }
  } finally { await browser.close(); try { process.kill(-server.pid); } catch { /* gone */ } }
})().catch((e) => { console.error(`LOOK ${which} FAILED: ${e.stack ?? e}`); process.exitCode = 1; });
