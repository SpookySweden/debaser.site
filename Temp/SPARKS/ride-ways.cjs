// SHIPPER's ride on the built page, on GitHub only (it changes the files it stands in): a galaxy from outside, in every way of seeing.   node Temp/SPARKS/ride-ways.cjs <folder> --ride outside [--at x,y] [--cycle 463]
// A probe (in this copy only) says where the heart stands on the screen, how far off it is and what is visited; the mouse goes there as a hand would. LOOK at the pictures.
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
if (process.env.FLEET !== '1') { console.log('only on GitHub: it changes the files it stands in'); process.exit(1); }
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const out = process.argv[2], ride = arg('--ride', 'wheel'), way = Number(arg('--way', 1)), off = process.argv.includes('--off'), cycle = Number(arg('--cycle', ride === 'black' || ride === 'giant' ? 472 : 463)), PORT = 4581;
const change = (f, from, to) => { const text = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'); if (text.split(from).length !== 2) throw new Error(`${f} has moved: ${from}`); fs.writeFileSync(f, text.replace(from, () => to)); };
const LIB = 'app/lib/backdrops/starfieldplus/';
if (off) change(`${LIB}hole-far.ts`, '  on: true,', '  on: false,');
if (way !== 1) change(`${LIB}hole-far.ts`, '  way: 1,', `  way: ${way},`);
const PROBE = `  {
    const G = globalThis as unknown as { __hole?: object; __near?: boolean };
    const q = state.holes.find((one) => one.giant === true);
    if (q !== undefined) {
      const [x, y, z] = [q.x - gcam.x, q.y - gcam.y, q.z - gcam.z];
      const ahead = x * gcam.fx + y * gcam.fy + z * gcam.fz;
      const v = state.visit;
      G.__hole = { x: w / 2 + ((x * gcam.rx + y * gcam.ry + z * gcam.rz) / ahead) * gcam.focal, y: h / 2 - ((x * gcam.ux + y * gcam.uy + z * gcam.uz) / ahead) * gcam.focal, side: x * gcam.rx + y * gcam.ry + z * gcam.rz, ahead, off: Math.hypot(x, y, z), w, h, r: q.r, truly: q.truly ?? null, system: v?.system ?? -1, planet: v?.planet ?? -1, atHeart: v?.heart !== undefined, zoom: v?.zoom ?? 0, shown: v?.shown ?? 0, arrive: v?.arrive ?? 0 };
      if (G.__near === true) {
        G.__near = false;
        let [best, least] = [-1, Infinity];
        state.systems.forEach((s, k) => { const d = Math.hypot(s.x, s.y, s.z); if (s.planets.length > 0 && d < least) [best, least] = [k, d]; });
        state.visited = state.systems.map((_, k) => k).filter((k) => k !== best);
      }
    } else G.__hole = { none: true };
  }
`;
change(`${LIB}draw-behind.ts`, "  // GRAND (`./grand.ts`): OMEGA's giant hole bends the whole sky", `${PROBE}  // GRAND (\`./grand.ts\`): OMEGA's giant hole bends the whole sky`);
const GIANTS = `
  {
    const G = globalThis as unknown as { __giants?: { x: number; y: number }[] };
    const { cosmos } = state;
    const { matter } = cosmos.cycle;
    G.__giants = [];
    for (let i = 0; i < matter.n; i += 1) {
      if (cosmos.rails.matterIn[i] === 1 || specOfDot(cosmos.cycle, matter, i, galaxySeed(cosmos.u, cosmos.n, matter, i)).kind !== 'giant') continue;
      const at = dotAt(cosmos, i, env);
      if (at.x > 20 && at.y > 12 && at.x < env.w - 60 && at.y < env.h - 70) G.__giants.push(at);
    }
  }`;
const WEB = 'function renderWeb(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {';
change('app/lib/backdrops/cyclical/dive.ts', WEB, WEB + GIANTS);
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
fs.rmSync('.next', { recursive: true, force: true });
const built = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-4000)); console.log('RED it does not build'); process.exit(1); }
console.log('built', off ? 'off' : `on, way ${way}`, '| ride', ride, '| cycle', cycle);
const site = spawn(process.execPath, [next, 'start', '-p', String(PORT)], { env, stdio: 'ignore' });
const stop = (why) => { site.kill(); console.log(`RED ${why}`); process.exit(1); };
(async () => {
  for (let n = 0; n < 60; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const by = Date.UTC(2026, 11, 5) + (cycle + 0.4) * 3_600_000 - Date.now();
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
  await context.addInitScript(shift, by);
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' }));
    const Real = window.Worker;
    window.Worker = class extends Real {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', (e) => { if (e.data?.type === 'failed') window.__failed = String(e.data.message); });
        window.__sky ??= this;
        const kept = [];
        this.postMessage = (...all) => (window.__clockSet === true ? Real.prototype.postMessage.apply(this, all) : void kept.push(all));
        const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const all of kept.splice(0)) Real.prototype.postMessage.apply(this, all); }, 10);
        setTimeout(() => (window.__clockSet = true), 15_000);
      }
    };
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('worker', (w) => w.evaluate(shift, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
  await page.goto(`http://localhost:${PORT}/forum`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.addStyleTag({ content: '.bars-foot, .dock { visibility: hidden !important }' });
  await sleep(8000);
  const words = () => page.evaluate(() => document.querySelector('[data-cyclical-galaxy]')?.textContent ?? null);
  const corner = () => page.evaluate(() => document.body.innerText.match(/[\d.,]+ (?:LY|AU) (?:TO|FROM) THE HEART|AT THE HEART/)?.[0] ?? '(no word of the heart)');
  const probe = async () => { for (const w of page.workers()) { const said = await w.evaluate(() => self.__hole ?? null).catch(() => null); if (said !== null) return said; } return null; };
  const giants = async () => { for (const w of page.workers()) { const said = await w.evaluate(() => self.__giants ?? null).catch(() => null); if (said !== null) return said; } return []; };
  const act = (action) => page.evaluate((n) => window.__sky.postMessage({ type: 'action', name: n }), action);
  const wheel = async (n, by1, gap = 130) => { for (let k = 0; k < n; k += 1) { await page.mouse.wheel(0, by1); await sleep(gap); } };
  fs.mkdirSync(out, { recursive: true });
  let shots = 0, blackest = 0;
  /** A picture; how much of it is true black, and the longest such run along a row (cells): a hole's own disc, or a sky gone black. */
  const shot = async (what) => {
    shots += 1;
    const png = await page.screenshot({ path: path.join(out, `${ride}-${String(shots).padStart(2, '0')}-${what}.png`) });
    const { data, info } = await require('sharp')(png).extract({ left: 500, top: 0, width: 1300, height: 1000 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let [black, all, longest] = [0, 0, 0];
    for (let y = 2; y < info.height; y += 4) { let run = 0; for (let x = 2; x < info.width; x += 4) { const i = (y * info.width + x) * info.channels; all += 1; if (data[i] + data[i + 1] + data[i + 2] < 6) { black += 1; run += 1; if (run > longest) longest = run; } else run = 0; } }
    const share = (100 * black) / all, p = await probe();
    if (!/^(heart|there|closer)/.test(what) && share > blackest) blackest = share;
    console.log(`${String(shots).padStart(2, '0')} ${what}: black ${share.toFixed(1)}%, longest run ${longest} | ${await corner()} | ${p === null || p.none ? 'no heart' : `heart at ${Math.round(p.x)},${Math.round(p.y)} ${p.ahead > 0 ? 'ahead' : 'behind'}, off ${p.off.toPrecision(4)}, visit ${p.system}/${p.planet}${p.atHeart ? ' THE HEART' : ''}, zoom ${p.shown.toPrecision(3)}`} | ${(await words())?.slice(0, 70)}`);
    return { share, longest, p };
  };
  const goIn = async (x, y, most = 90) => { await page.mouse.move(x, y); for (let n = 0; n < most && (await words()) === null; n += 1) { await page.mouse.wheel(0, -100); await sleep(120); } return (await words()) !== null; };
  const goOut = async () => { for (let n = 0; n < 120 && (await words()) !== null; n += 1) { await page.mouse.wheel(0, 100); await sleep(40); } await sleep(2500); };
  /** Beside the galaxy's nearest sun with planets, by the key NEXT. */
  const nearest = async () => { for (const w of page.workers()) await w.evaluate(() => { self.__near = true; }).catch(() => {}); await sleep(700); await act('next'); await sleep(9000); };
  /** The view turned by a drag until the heart stands on the screen, off the sun's own system; and the pointer laid on it. */
  const find = async () => {
    let sign = 1, was = null, up = 1, high = null;
    for (let n = 0; n < 40; n += 1) {
      const p = await probe();
      if (p === null || p.none) return null;
      if (n % 8 === 7) console.log(`  looking for the heart: at ${Math.round(p.x)},${Math.round(p.y)} ${p.ahead > 0 ? 'ahead' : 'behind'}`);
      if (p.ahead > 0 && p.x > 60 && p.x < p.w - 40 && p.y > 20 && p.y < p.h - 60 && Math.abs(p.x - p.w / 2) > 25) { await page.mouse.move(p.x * 4, p.y * 4); return p; }
      // (Above or below the picture, but ahead: the view turned up or down, the way that brings it nearer.)
      if (p.ahead > 0 && p.x > 60 && p.x < p.w - 40 && (p.y <= 20 || p.y >= p.h - 60)) {
        const miss = Math.abs(p.y - 60);
        if (high !== null && miss > high + 2) up = -up;
        high = miss;
        await page.mouse.move(960, 330); await page.mouse.down(); await page.mouse.move(960, 330 + 90 * up, { steps: 6 }); await page.mouse.up();
        await sleep(700);
        continue;
      }
      const angle = Math.atan2(p.side, p.ahead);
      if (was !== null && Math.abs(angle) > Math.abs(was) + 0.01) sign = -sign;
      was = angle;
      const far = Math.max(40, Math.min(420, Math.abs(angle) * 260)) * sign * (angle > 0 ? -1 : 1);
      if (n > 14) await page.keyboard.down('Shift');
      await page.mouse.move(960, 330); await page.mouse.down(); await page.mouse.move(960 + far, 330, { steps: 6 }); await page.mouse.up();
      if (n > 14) await page.keyboard.up('Shift');
      await sleep(700);
    }
    return null;
  };
  /** In by the wheel, the pointer on the heart as it is found; a picture every few rolls; until it comes no nearer. */
  const inByWheel = async (most = 110) => {
    let rolls = 0, last = Infinity, still = 0, jumps = 0;
    for (; rolls < most && still < 4; rolls += 1) {
      const p = await probe();
      if (p !== null && !p.none && p.ahead > 0 && rolls < 2) await page.mouse.move(p.x * 4, p.y * 4);
      await page.mouse.wheel(0, -100); await sleep(420);
      const now = await probe();
      if (rolls === 1 && !now.atHeart) console.log('  the second roll has not taken the heart up: visit', now.system, now.planet);
      if (rolls > 1 && now.atHeart && now.ahead > 0 && p !== null && Math.hypot(now.x - p.x, now.y - p.y) > 6) jumps += 1;
      still = now.off > last * 0.98 ? still + 1 : 0; last = now.off;
      if (rolls % 6 === 5) await shot(`in-${rolls + 1}`);
    }
    console.log(`  ${rolls - still} rolls in, the heart left its cell by more than 6 on ${jumps} of them`);
    await sleep(3000);
    return rolls;
  };
  const outByWheel = async (most = 110) => {
    let rolls = 0;
    for (; rolls < most; rolls += 1) { await page.mouse.wheel(0, 100); await sleep(420); if (rolls % 10 === 9) await shot(`out-${rolls + 1}`); if ((await words()) === null) break; const p = await probe(); if (p !== null && !p.atHeart) break; }
    console.log(`  ${rolls + 1} rolls out`);
    await sleep(2500);
  };

  if (ride === 'outside') {
    // HEARTH: a galaxy from outside, met for the first time (a picture every half second while its gas arrives), rolled into and out of again. --at x,y: which one on the map.
    const [x, y] = arg('--at', '1050,570').split(',').map(Number);
    await shot('map'); await page.mouse.move(x, y);
    for (let n = 0; n < 200 && (await words()) === null; n += 1) { await page.mouse.wheel(0, -100); await sleep(120); }
    if ((await words()) === null) stop('no galaxy was gone into: this proves nothing');
    for (let n = 1; n <= 8; n += 1) { await shot(`met-${n}`); await sleep(500); }
    console.log('kind', await page.evaluate(() => document.body.innerText.match(/\b(SPIRAL|GIANT|DWARF)\b/)?.[1] ?? null));
    // THE NINE WAYS OF SEEING: every key, the corner's own button, among the arms, and home again. Each time the way the corner says, and the large name.
    const says = () => page.evaluate(() => ({ way: document.querySelector('[data-seen-in]')?.getAttribute('data-seen-in') ?? null, corner: document.querySelector('[data-seen-in]')?.textContent ?? null, name: document.querySelector('.way-name-large')?.textContent ?? null, line: document.querySelector('.way-name-line')?.textContent ?? null }));
    let wrong = 0;
    const press = async (key, want, what) => {
      if (key === 'corner') await page.click('[data-seen-in]'); else await page.keyboard.press(key);
      await sleep(250); await shot(what + '-going'); await sleep(850);
      const now = await says(); await shot(what); await sleep(1900);
      const after = await says(), ok = now.way === want && now.name !== null && after.name === null;
      if (!ok) wrong += 1;
      console.log((ok ? 'WAY ok  ' : 'WAY RED ') + key + ': ' + JSON.stringify(now) + (after.name === null ? '' : ' | its name still stands'));
    };
    await page.mouse.move(1500, 200); await page.evaluate(() => document.activeElement?.blur?.());
    for (const id of ['left', 'happening', 'goo', 'sealed', 'hot', 'left']) await press('i', id, 'I-' + id);
    await press('v', 'natural', 'V-home');
    for (const id of ['gases', 'heat', 'weight', 'natural']) await press('v', id, 'V-' + id);
    await press('corner', 'gases', 'corner-gases');
    await page.evaluate(() => document.activeElement?.blur?.());
    await press('i', 'left', 'I-from-gases');
    await page.mouse.move(x, y);
    for (let n = 1; n <= 4; n += 1) { await wheel(3, -100, 150); await sleep(1500); await shot('left-in-' + n * 3); }
    await page.mouse.move(1500, 200);
    for (const id of ['happening', 'goo', 'sealed', 'hot']) await press('i', id, 'near-' + id);
    await page.mouse.move(x, y);
    for (let n = 1; n <= 4; n += 1) { await wheel(3, 100, 150); await sleep(1500); await shot('hot-out-' + n * 3); }
    await press('v', 'natural', 'V-home-again');
    if (wrong > 0) stop(wrong + ' presses did not do what they say');
    for (let n = 1; n <= 12; n += 1) { await wheel(3, -100, 150); await sleep(1500); await shot(`in-${n * 3}`); }
    for (let n = 1; n <= 16; n += 1) { await wheel(3, 100, 150); await sleep(1500); await shot(`out-${n * 3}`); if ((await words()) === null) break; }
  } else if (ride === 'black') {
    // (24 December: on main a click at 750, 450 in cycle 472 went into a galaxy, and at the second stop the whole sky was black.)
    if (!(await goIn(750, 450, 200))) { await shot('not-in'); await sleep(10_000); await shot('not-in-10-s-later'); stop('no galaxy was gone into at 750, 450: this proves nothing'); }
    await sleep(8000); await shot('by-wheel');
    for (let n = 1; n <= 7; n += 1) { await wheel(5, -100, 150); await sleep(5000); await shot(`by-wheel-${n * 5}`); }
    await goOut(); await shot('out');
    for (let n = 1; n <= 3; n += 1) { await page.mouse.click(750, 450); await sleep(8000); await shot(`click-${n}`); }
    await page.keyboard.press('Escape'); await sleep(6000); await shot('escape');
  } else {
    let found = false;
    // (In cycle 472 the galaxy at 750, 450 is a giant, its hole 172 million suns.)
    const there = ride === 'giant' ? [[750, 450]] : null;
    for (const [x, y] of there ?? [[1050, 570], [750, 450], [1290, 630], [630, 690], [1140, 360], [900, 300], [1400, 300], [700, 250], [1500, 700], [1000, 800], [600, 500], [1250, 480], [860, 640], [1600, 450]]) {
      if (!(await goIn(x, y))) { await goOut(); continue; }
      await sleep(3500);
      // (The corner says its kind only once it is far enough in: asked for some seconds.)
      const says = () => page.evaluate(() => document.body.innerText.match(/\b(SPIRAL|GIANT|DWARF)\b/)?.[1] ?? null);
      let kind = await says(); for (let n = 0; n < 10 && kind === null; n += 1) { await sleep(1000); kind = await says(); }
      const p = await probe();
      console.log('gone into at', x, y, '|', kind, '|', p?.none ? 'no heart' : `r ${p?.r}`);
      if (p !== null && !p.none && (ride === 'giant' ? kind === 'GIANT' : kind !== 'DWARF')) { found = true; break; }
      await goOut();
    }
    if (!found) stop('no galaxy of the kind was found: this proves nothing');
    await shot('in-the-galaxy');
    await nearest(); await shot('nearest-sun');
    if (ride === 'world') {
      await act('follow'); await sleep(8000); await shot('a-world');
      await act('toheart'); await sleep(13_000); await shot('there-from-the-world');
      await page.keyboard.press('Escape'); await sleep(6000); await shot('escape');
      await nearest(); await act('follow'); await sleep(8000); await shot('a-world-again');
      for (let n = 0; n < 40 && (await probe()).planet >= 0; n += 1) { await page.mouse.wheel(0, 100); await sleep(300); }
      for (let n = 0; n < 40 && (await probe()).shown < 0.8; n += 1) { await page.mouse.wheel(0, 100); await sleep(300); }
      await sleep(3000); await shot('out-to-its-sun');
    }
    if ((await find()) === null) stop('the heart was never brought onto the screen: this proves nothing');
    await shot('sun-heart-in-view');
    if (ride === 'click') {
      for (let n = 1; n <= 3; n += 1) { const p = await find(); if (p !== null) await page.mouse.click(p.x * 4, p.y * 4); await sleep(12_000); await shot(`after-click-${n}`); }
      await act('toheart'); await sleep(13_000); await shot('there-by-key');
      { const p = await probe(); await page.mouse.click(Math.min(1880, Math.max(40, p.x * 4)), Math.min(1000, Math.max(40, p.y * 4))); } await sleep(8000); await shot('there-clicked');
      await page.keyboard.press('Escape'); await sleep(7000); await shot('escape-1');
      await page.keyboard.press('Escape'); await sleep(7000); await shot('escape-2');
    } else if (ride === 'key') {
      await act('toheart');
      for (let n = 1; n <= 7; n += 1) { await sleep(1200); await shot(`flight-${n}`); }
      await sleep(5000); await shot('there');
      await page.mouse.move(960, 540); await wheel(8, -100); await sleep(3000); await shot('closer');
      await outByWheel(); await shot('out-by-wheel');
      await act('toheart'); await sleep(13_000); await shot('there-again');
      await page.keyboard.press('Escape'); await sleep(7000); await shot('escape-1');
      await page.keyboard.press('Escape'); await sleep(7000); await shot('escape-2');
    } else {
      await inByWheel(); const end = await shot('heart-come-to');
      await outByWheel(); await shot('back-out');
      if (!end.p?.atHeart) errors.push('the wheel never came to the heart');
      if ((await find()) !== null) { await inByWheel(30); await shot('half-way-again'); await page.keyboard.press('Escape'); await sleep(7000); await shot('escape-from-half-way'); }
    }
  }
  const failed = await page.evaluate(() => window.__failed ?? null);
  await browser.close();
  if (failed !== null) errors.push(`the sky failed: ${failed}`);
  for (const e of errors.slice(0, 6)) console.log('  the page said: ' + e.slice(0, 300));
  console.log(`blackest on the way: ${blackest.toFixed(1)}%`);
  if (errors.length > 0) stop(`${errors.length} errors`);
  site.kill();
  console.log(`ok ride ${ride}, ${off ? 'off' : 'on'}: ${shots} pictures, no error`);
  process.exit(0);
})().catch((e) => stop(e.stack));
