/*
 * THE LAST GULF in the page as it is served, switched ON: its helper thread started by the bundled code, the key's flight to the heart, a picture every second.
 *   node Temp/last-gulf/built.cjs <folder>          (some four minutes: a build and a ride)
 * It works in a COPY of this tree (<folder>/copy, let go at its end), where the switch is on and a probe says what was drawn: nothing here is touched. No database, no live site: every source is the mock.
 */
const { spawn, spawnSync, execSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..', '..'), out = path.resolve(process.argv[2] ?? '.'), copy = path.join(out, 'copy'), PORT = 4583, LIB = 'app/lib/backdrops/starfieldplus/';
if (!process.argv[2]) throw new Error('a folder to work in');
fs.rmSync(copy, { recursive: true, force: true }); fs.mkdirSync(copy, { recursive: true });
execSync(`git ls-files -z --cached --others --exclude-standard -- . ":!docs" ":!Temp" | tar --null -T - -cf - | tar -xf - -C "${copy}"`, { cwd: ROOT, shell: '/bin/bash' });
fs.rmSync(path.join(copy, 'node_modules'), { recursive: true, force: true }); execSync(`cp -al "${ROOT}/node_modules" "${copy}/node_modules"`);
for (const f of fs.readdirSync(copy)) if (/^\.env/.test(f) && f !== '.env.production') fs.rmSync(path.join(copy, f));
const change = (f, from, to) => { const file = path.join(copy, f), text = fs.readFileSync(file, 'utf8'); if (text.split(from).length !== 2) throw new Error(`${f} has moved: ${from}`); fs.writeFileSync(file, text.replace(from, () => to)); };
change(`${LIB}last-gulf.ts`, 'on: false as boolean', 'on: true as boolean');
change(`${LIB}sim.ts`, '  drawGulf(gassed);\n', "  const t0 = performance.now();\n  drawGulf(gassed);\n  { const G = globalThis as unknown as { __gulf?: object; __ms?: number[]; __at?: number; __gaps?: number[] }; const now = performance.now(); (G.__ms ??= []).push(now - t0); if (G.__at !== undefined) (G.__gaps ??= []).push(now - G.__at); G.__at = now; const q = state.holes.find((o) => o.giant === true); G.__gulf = { ...GULF_SEEN, much: { ...GULF_SEEN.much }, ly: q === undefined ? null : Math.hypot(q.x - state.camera.x, q.y - state.camera.y, q.z - state.camera.z) * 23, starless: gassed.starless, visit: state.visit?.heart !== undefined ? 'heart' : state.visit === null ? 'none' : 'sun' }; }\n");
change(`${LIB}sim.ts`, "import { drawGulf } from", "import { drawGulf, GULF_SEEN } from");
// (The universe's own hour, at two fifths of it: at the end of one there is nothing to fly through.)
change('app/lib/backdrops/cyclical/cycle.ts', 'export const CYCLE_EPOCH = Date.UTC(2026, 11, 5, 0, 0, 0);', `export const CYCLE_EPOCH = ${Date.now() + 90_000 - Math.round(463.36 * 3_600_000)};`);
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const built = spawnSync(process.execPath, [next, 'build'], { cwd: copy, env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-3000)); console.log('RED it does not build'); process.exit(1); }
console.log('built');
const site = spawn(process.execPath, [next, 'start', '-p', String(PORT)], { cwd: copy, env, stdio: 'ignore' });
const end = (code) => { site.kill(); fs.rmSync(copy, { recursive: true, force: true }); process.exit(code); };
(async () => {
  for (let n = 0; n < 60; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(500); }
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: 1536, height: 864 } }), errors = [], files = [];
  await context.addInitScript(() => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4 })); const Real = window.Worker; window.Worker = class extends Real { constructor(...a) { super(...a); window.__sky ??= this; } }; });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage(); page.on('pageerror', (e) => errors.push(String(e))); page.on('worker', (w) => files.push(w.url().split('/').pop()));
  await page.goto(`http://localhost:${PORT}/forum`, { waitUntil: 'load', timeout: 60_000 }); await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await page.addStyleTag({ content: '.bars-foot, .dock { visibility: hidden !important }' }); await sleep(5000);
  const ask = async (f) => { for (const w of page.workers()) { const said = await w.evaluate(f).catch(() => null); if (said !== null && said !== undefined) return said; } return null; };
  const act = (n) => page.evaluate((name) => window.__sky.postMessage({ type: 'action', name }), n), inside = () => page.evaluate(() => document.querySelector('[data-cyclical-galaxy]')?.textContent ?? null);
  await page.mouse.move(700, 430); for (let n = 0; n < 90 && (await inside()) === null; n += 1) { await page.mouse.wheel(0, -100); await sleep(120); }
  console.log('in a galaxy:', (await inside())?.slice(0, 80)); await sleep(6000);
  console.log('before the flight:', JSON.stringify(await ask(() => self.__gulf ?? null)));
  await ask(() => { self.__ms = []; self.__gaps = []; return 1; }); await act('toheart');
  const all = [], set = Date.now(); for (let n = 0; n < 34; n += 1) { if (n >= 16) for (let k = 0; k < 4; k += 1) { await act('wheel-out'); await sleep(90); } await page.screenshot({ path: path.join(out, `ride-${String(n).padStart(2, '0')}.png`) }); const g = await ask(() => self.__gulf ?? null); all.push(g); console.log(n, g === null ? 'no word' : `${g.visit}, ${g.ly?.toPrecision(3)} ly, ${g.on ? `on: crowd ${g.crowd}, last ${g.last}, cold ${g.much.cold.toFixed(2)}, small ${g.much.small.toFixed(2)}` : 'nothing'}, gas made ${g.made} of 2, ${((Date.now() - set) / 1000).toFixed(1)} s`); await sleep(n < 16 ? 400 : 150); }
  const t = await ask(() => ({ ms: self.__ms, gaps: self.__gaps })), of = (l, q) => [...l].sort((a, b) => a - b)[Math.floor(l.length * q)]?.toFixed(1);
  console.log(`the gulf's own share: middle ${of(t.ms, 0.5)} ms, one in twenty ${of(t.ms, 0.95)}, of ${t.ms.length} pictures (this machine draws the page without a graphics card)`);
  console.log('threads:', files.join(' '), '| errors:', errors.length === 0 ? 'none' : errors.join(' | '));
  const gas = all.some((g) => g?.on && (g.much.cold > 0.05 || g.much.small > 0.05)); fs.writeFileSync(path.join(out, 'said.json'), JSON.stringify(all)); console.log(gas && errors.length === 0 ? 'ok: the helper made the gas and the page laid it' : 'RED: no gas in the page'); await browser.close(); end(gas && errors.length === 0 ? 0 : 1);
})().catch((e) => { console.log('RED', e.message); end(1); });
