#!/usr/bin/env node
/**
 * SUNS UP CLOSE BY THE ADDRESS (`?faces=1`, `app/lib/backdrops/starfieldplus/sun-face-switch.ts`), in a real browser on mock data. Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-sun-faces.cjs --built [--shots Temp/shots]
 *
 * As a visitor goes: a galaxy clicked, clicked again to go in, and the wheel rolled in to the sun in its middle till that fills a good part of the window. Once with the address and once without, at the same hour.
 *   1 both come to a sun   2 with the address it is one strong colour, without it today's pale one   3 with the address its face moves in two seconds   4 the page throws nothing
 */
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'http://localhost:3000'), SHOTS = opt('--shots', 'Temp/shots'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'Temp', 'sun-faces-drive-out');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
setTimeout(() => { console.error('drive-sun-faces: stopped at its 9-minute limit'); process.exit(3); }, 9 * 60_000).unref();
fs.mkdirSync(SHOTS, { recursive: true });
execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts', '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node'], { cwd: ROOT, stdio: 'inherit' });
const mod = (file) => require(path.join(OUT, 'backdrops', 'cyclical', `${file}.js`));
const [S, C, D] = ['sim', 'cycle', 'dive'].map(mod), { CYCLICAL_DEF } = mod('def'), { sunHere } = require(path.join(OUT, 'backdrops', 'starfieldplus', 'sun-now.js'));
const [WIDE, TALL, MINUTES] = [1600, 900, 60], VALUES = { ...CYCLICAL_DEF.defaults, detail: 'high', minutes: MINUTES }, CELL = D.omegaEngine.cell(VALUES);
const ENV = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: () => 0.5, ground: 0 };
// (Minute 24 of a cycle an hour long: its galaxies alight, and it hardly moves on while one looks.)
const moment = C.CYCLE_EPOCH + (C.cycleAt(Date.now(), MINUTES).n + 1 + 24 / 60) * MINUTES * 60_000;
S.CYCLICAL_CLOCK.now = () => moment;
const web = D.omegaEngine.init(ENV, VALUES);
D.omegaEngine.step(web, VALUES, ENV);
const places = Array.from({ length: web.cosmos.cycle.matter.n }, (_, dot) => (web.cosmos.rails.matterIn[dot] === 1 ? null : S.dotAt(web.cosmos, dot, ENV)));
/** Whether the sun its galaxy is followed by shines at that hour, worked out by the engine itself. */
const shines = (dot) => {
  const env = { ...ENV, w: 60, h: 40 }, state = D.omegaEngine.init(env, VALUES);
  D.omegaEngine.step(state, VALUES, env);
  D.dive(state, dot, VALUES, env);
  for (let k = 0; k < 1200 && (state.rung !== 'galaxy' || sunHere(state.galaxy, 0) === null); k += 1) D.omegaEngine.step(state, VALUES, env);
  const sun = state.rung === 'galaxy' && state.galaxy.visit !== null ? sunHere(state.galaxy, state.galaxy.visit.system) : null;
  return sun !== null && sun.state === 'shining' && sun.light === 1 && sun.clears === 0 && sun.weight < 1.2;
};
const clear = places.map((p, dot) => dot).filter((dot) => { const p = places[dot]; return  p !== null && p.x > ENV.w * 0.25 && p.x < ENV.w * 0.75 && p.y > ENV.h * 0.28 && p.y < ENV.h * 0.68 && places.every((q, k) => k === dot || q === null || Math.hypot(p.x - q.x, p.y - q.y) > 6); });
const shown = [];
for (const dot of clear) { if (shown.length >= 2) break; if (shines(dot)) shown.push(places[dot]); }
console.log(`${shown.length} galaxies chosen of ${clear.length}`);
let red = 0;
const say = (right, text) => { if (!right) red += 1; console.log(`${right ? 'ok ' : 'RED'} ${text}`); };
const shift = (by) => { if (self.__late) return; self.__late = true; const real = Date.now.bind(Date); Date.now = () => real() + by; };
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] }), errors = [];
  const visit = async (search, name) => {
    const by = moment - Date.now(), context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
    await context.addInitScript(shift, by);
    await context.addInitScript((m) => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, detail: 'high', colours: 'true', minutes: m })); localStorage.setItem('debaser.site.theme.v3', 'signal'); }, MINUTES);
    await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => { let answer = null; for (let n = 0; answer === null; n += 1) { try { answer = await route.fetch(); } catch (error) { if (n > 4) throw error; await sleep(300); } } await route.fulfill({ response: answer, body: `;if (typeof document === 'undefined') { (${shift})(${by}); }\n${await answer.text()}` }); });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(`${search}: ${error}`));
    await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => {});
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    const cell = Number(await page.evaluate(() => document.querySelector('.backdrop-canvas')?.dataset.cell)) || CELL;
    await sleep(5000);
    const words = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((x) => document.querySelector(`[data-cyclical-${x}]`)?.textContent).filter(Boolean).join(' | '));
    const scale = async () => (await words()).split(' | ')[0].split(' · ').pop();
    /** What stands in the middle of the picture: how much of it is lit, how strong its colour, and its cells. */
    const middle = async () => {
      const shot = await page.screenshot();
      return { shot, ...(await page.evaluate(async (url) => {
        const image = await createImageBitmap(await (await fetch(url)).blob()), pen = new OffscreenCanvas(image.width, image.height).getContext('2d');
        pen.drawImage(image, 0, 0);
        const [cx, cy] = [image.width >> 1, image.height >> 1], { data } = pen.getImageData(cx - 48, cy - 48, 96, 96), cells = [];
        let [lit, colour] = [0, 0];
        for (let y = 2; y < 96; y += 4) for (let x = 2; x < 96; x += 4) { const k = (y * 96 + x) * 4, top = Math.max(data[k], data[k + 1], data[k + 2]); cells.push(data[k] * 65536 + data[k + 1] * 256 + data[k + 2]); if (top > 150) { lit += 1; colour += (top - Math.min(data[k], data[k + 1], data[k + 2])) / top; } }
        return { lit: lit / cells.length, colour: colour / Math.max(1, lit), cells };
      }, `data:image/png;base64,${shot.toString('base64')}`)) };
    };
    for (const p of shown) {
      if (!/^(GALAXY|SYSTEM)$/.test(await scale())) {
        await page.mouse.click(p.x * cell, p.y * cell);
        await sleep(3500);
        await page.mouse.click(WIDE / 2, TALL / 2);
        for (let k = 0; k < 50 && !/^(GALAXY|SYSTEM)$/.test(await scale()); k += 1) await sleep(200);
      }
      if (/^(GALAXY|SYSTEM)$/.test(await scale())) break;
    }
    // (Gone into, a galaxy is followed by a sun of its own, in the middle: the wheel goes to that one. A click beside a sun would let it go.)
    await page.mouse.move(WIDE / 2, TALL / 2);
    let now = await middle();
    for (let k = 0; k < 90 && now.lit < 0.995; k += 1) { await page.mouse.wheel(0, -120); await sleep(180); if (k % 3 === 2) now = await middle(); }
    await sleep(2500);
    const [one, said] = [await middle(), await words()];
    await sleep(2000);
    const two = await middle();
    fs.writeFileSync(path.join(SHOTS, `sun-faces-${name}.png`), one.shot);
    await context.close();
    const moved = one.cells.reduce((n, c, i) => n + (c === two.cells[i] ? 0 : 1), 0) / one.cells.length;
    console.log(`    ${name}: ${said}; lit ${one.lit.toFixed(2)}, colour ${one.colour.toFixed(2)}, moved ${moved.toFixed(2)}`);
    return { ...one, moved, said };
  };
  const faces = await visit('?faces=1', 'with'), none = await visit('', 'without');
  say(faces.lit > 0.9 && none.lit > 0.9, `1 both come to a sun that fills the middle (${faces.lit.toFixed(2)}, ${none.lit.toFixed(2)})`);
  say(faces.colour > 0.68 && faces.colour > none.colour + 0.12, `2 with the address one strong colour (${faces.colour.toFixed(2)}), without it today's pale one (${none.colour.toFixed(2)})`);
  say(faces.moved > 0.1, `3 its face moves (${faces.moved.toFixed(2)} of it another after two seconds)`);
  say(errors.length === 0, `4 the page throws nothing ${errors[0] ?? ''}`);
  await browser.close();
  console.log(red ? 'RED' : 'GREEN');
  process.exit(red ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
