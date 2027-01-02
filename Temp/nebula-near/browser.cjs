// THE RIDE IN A REAL BROWSER, after `Temp/WAYS/ride.cjs` (claude/the-ways-survey): the built page rolled by the wheel into a cloud and out again, a still for every roll. It puts a probe into the files it stands in and throws its build away, so it runs in a THROWAWAY COPY only (a folder with no history of its own, `git archive HEAD | tar -x`), marked by a file `THROWAWAY`:
//   node Temp/nebula-near/browser.cjs --ride nebula-birth|nebula [--new: with `?nebulae=1` in the address, as a visitor asks for it] [--out Temp/shots] [--minutes 14] [--memory: no stills, but what the page holds: before the cloud, in it, and two minutes after]
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
// (`--make <tgz>`: the page with its probes, built and packed, and no ride. `--built --base <address>`: a page so made is ridden, nothing is changed here. `--beats`: no stills, but of the screen's beats how many had nothing new, on the way in, at rest in the cloud and on the way out; for a computer with a screen of its own.)
const BUILT = process.argv.includes('--built'), BEATS = process.argv.includes('--beats');
if (!BUILT && !fs.existsSync('THROWAWAY')) { console.log('only in a throwaway copy, with a file THROWAWAY in it: it changes the files it stands in'); process.exit(1); }
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
/** Each: the galaxy (kind and stage), the share of the cycle, the world wanted, and the way. */
const RIDES = {
  'spiral-young': { kind: 'spiral', stage: ['young', 'burning'], f: 0.3, worlds: ['ocean', 'temperate'], way: 'wheel' },
  'spiral-grown': { kind: 'spiral', stage: ['burning'], f: 0.4, worlds: ['temperate', 'ocean', 'eye'], way: 'wheel' },
  'spiral-old': { kind: 'spiral', stage: ['fading'], f: 0.485, worlds: ['desert'], way: 'wheel' },
  giant: { kind: 'giant', stage: ['burning', 'fading'], f: 0.42, worlds: ['gas'], way: 'wheel' },
  dwarf: { kind: 'dwarf', stage: ['burning', 'young'], f: 0.42, worlds: ['ice', 'airless'], way: 'wheel' },
  nebula: { kind: 'spiral', stage: ['burning'], f: 0.38, cloud: 'dark', way: 'nebula' },
  'nebula-birth': { kind: 'spiral', stage: ['burning'], f: 0.38, cloud: 'birth', way: 'nebula' },
  'dying-sun': { kind: 'spiral', stage: ['fading', 'burning'], f: 0.485, way: 'dying' },
  hole: { kind: 'spiral', stage: ['fading'], f: 0.485, way: 'hole' },
  click: { kind: 'spiral', stage: ['burning'], f: 0.4, worlds: ['ocean', 'temperate', 'desert', 'eye', 'ice'], way: 'click' },
  follow: { kind: 'spiral', stage: ['fading'], f: 0.485, worlds: ['desert'], way: 'follow' },
};
const name = arg('--ride', 'spiral-old'), R = RIDES[name];
if (R !== undefined && arg('--worlds', null) !== null) R.worlds = arg('--worlds').split(',');
if (R !== undefined && arg('--at', null) !== null) R.f = Number(arg('--at'));
const out = path.join(arg('--out', 'Temp/shots'), arg('--as', name)), PORT = 4583;
const CELL = Number(arg('--cell', 4)), [W, H] = arg('--cells', '600x323').split('x').map(Number), [MINUTES, CYCLE] = [180, 253];
if (R === undefined) throw new Error(`no ride ${name}`);
const LIB = 'app/lib/backdrops/';
/** A file of the site, where there is one (a page that is built already has none beside it, and nothing is changed there). */
const text_ = (f) => (BUILT ? "import { bodiesOf } from './x';\n" : fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'));
const change = (f, from, to) => { if (BUILT) return; const text = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'); if (text.split(from).length !== 2) throw new Error(`${f} has moved: ${from}`); fs.writeFileSync(f, text.replace(from, () => to)); };
// (The size of the dots stays as it is set: a slow computer would change it on the way, and the pointer's places with it: 2026, a ride that went past its cloud.)
change(`${LIB}cyclical/sim.ts`, 'export const AUTO = { on: true, level: 0', 'export const AUTO = { on: false as boolean, level: 0');
// On the map: every galaxy that is there, its kind, its stage and where it stands; and the one gone for, in every picture.
change(`${LIB}cyclical/dive.ts`, 'function renderWeb(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {\n', `function renderWeb(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const G = globalThis as any;
    const cos = state.cosmos;
    const { matter } = cos.cycle;
    if (G.__askDots === true) {
      G.__askDots = false;
      const dots: object[] = [];
      for (let i = 0; i < matter.n; i += 1) {
        if (cos.rails.matterIn[i] === 1) continue;
        const spec = specOfDot(cos.cycle, matter, i, galaxySeed(cos.u, cos.n, matter, i));
        const fate = fateAt(cos.cycle, i, newFate());
        const place = stageIntoBuf(newPlace(), fate, cos.rails.f);
        const at = dotAt(cos, i, env);
        dots.push({ i, kind: spec.kind, stage: place.stage, age: place.age, swallow: fate[SWALLOW_AT], f: cos.rails.f, x: at.x, y: at.y });
      }
      G.__dots = dots;
    }
    const at = G.__want === undefined ? null : dotAt(cos, G.__want, env);
    G.__map = { z: cos.root.cam.z, to: cos.root.camTo.z, x: at?.x, y: at?.y, tick: (G.__map?.tick ?? 0) + 1 };
  }
`);
{ // (And the map centred on the one gone for, as `ride.cjs` has it: what is ridden here is the way into a cloud, and that begins in its galaxy.)
  const dive = `${LIB}cyclical/dive.ts`, first = /^import [^\n]*\n/m.exec(text_(dive))[0];
  change(dive, first, `${first}import { centreOnDot as probeCentre, ZOOM as probeZoom } from './sim';\n`);
  change(dive, '    const at = G.__want === undefined ? null', '    if (G.__centre !== undefined) { probeCentre(cos, G.__centre, probeZoom.most); G.__centre = undefined; }\n    const at = G.__want === undefined ? null');
}
// In a galaxy: what is followed, the sun or the cloud gone for, and (asked) every sun with its worlds.
change(`${LIB}starfieldplus/draw-behind.ts`, "import { hearthNow } from './hearth-live';\n", `import { hearthNow } from './hearth-live';
import { bodiesOf as probeBodies } from '@@BODIES@@';
import { worldBasics as probeBasics } from './terrain/planet';
import { terrainAway as probeAway } from './step-ground';
`.replace('@@BODIES@@', (() => { const m = /import \{[^}]*\bbodiesOf\b[^}]*\} from '([^']+)'/.exec(text_(`${LIB}starfieldplus/terrain/globe.ts`)); if (m === null) throw new Error('bodiesOf has moved'); return m[1].startsWith('../') ? './' + m[1].slice(3) : './terrain/' + m[1].slice(2); })()));
change(`${LIB}starfieldplus/draw-behind.ts`, "  // GRAND (`./grand.ts`): OMEGA's giant hole bends the whole sky", `  {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const G = globalThis as any;
    const seen = (x: number, y: number, z: number) => {
      const [dx, dy, dz] = [x - gcam.x, y - gcam.y, z - gcam.z];
      const ahead = dx * gcam.fx + dy * gcam.fy + dz * gcam.fz;
      return { x: w / 2 + ((dx * gcam.rx + dy * gcam.ry + dz * gcam.rz) / ahead) * gcam.focal, y: h / 2 - ((dx * gcam.ux + dy * gcam.uy + dz * gcam.uz) / ahead) * gcam.focal, ahead, off: Math.hypot(dx, dy, dz) };
    };
    const { off } = state.sb;
    const sunAt = (k: number) => seen(state.systems[k].x + off[k * 3], state.systems[k].y + off[k * 3 + 1], state.systems[k].z + off[k * 3 + 2]);
    if (G.__askSuns === true) {
      G.__askSuns = false;
      const all = probeBodies(state.systems);
      const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
      G.__suns = state.systems.slice(0, count).map((s, k) => {
        const sun = sunHere(state, k);
        const worlds = (all[k]?.bodies ?? []).filter((b) => b.moon === -1 && b.planet >= 0).sort((a, b) => a.planet - b.planet).map((b) => (b.kind === 'gas' || b.kind === 'anomaly' ? b.kind : probeBasics(b, all[k].suns[0]).kind));
        return { k, name: s.name, at: [s.x + off[k * 3], s.y + off[k * 3 + 1], s.z + off[k * 3 + 2]], ...sunAt(k), gone: gone(state.sb, k), sun: sun === null ? null : { state: sun.state, last: sun.last, shell: sun.shell, size: sun.size }, worlds };
      });
    }
    const v = state.visit;
    const giant = state.holes.find((one) => one.giant === true);
    const cloud = G.__cloud === undefined ? undefined : (G.__clouds ?? []).find((c: { name: string }) => c.name === G.__cloud);
    G.__sky = {
      tick: (G.__sky?.tick ?? 0) + 1, w, h,
      visit: v === null ? null : { system: v.system, planet: v.planet, arrive: v.arrive, zoom: v.zoom, shown: v.shown, heart: v.heart !== undefined, x: v.planet >= 0 ? state.pickX[v.planet] : undefined },
      sun: G.__wantSun === undefined ? null : sunAt(G.__wantSun),
      world: G.__wantWorld === undefined ? null : { x: state.pickX[G.__wantWorld], y: state.pickY[G.__wantWorld], r: state.pickR[G.__wantWorld] },
      heart: giant === undefined ? null : seen(giant.x, giant.y, giant.z),
      cloud: cloud === undefined ? null : { ...seen(cloud.x, cloud.y, cloud.z), size: cloud.size },
      clouds: (G.__clouds ?? []).map((c: { name: string; x: number; y: number; z: number; size: number }) => ({ name: c.name, size: c.size, at: [c.x, c.y, c.z], ...seen(c.x, c.y, c.z) })),
      away: probeAway(state),
    };
  }
  // GRAND (\`./grand.ts\`): OMEGA's giant hole bends the whole sky`);
change(`${LIB}starfieldplus/nebula/live.ts`, '  if (standing === null) return true;\n', "  if (standing === null) return true;\n  (globalThis as { __clouds?: object[] }).__clouds = standing.clouds.map(({ name, x, y, z, size }) => ({ name, x, y, z, size }));\n");

if (process.argv.includes('--new')) {
  // (What it holds and whether it rests, for `--memory`.)
  change(`${LIB}starfieldplus/nebula/live.ts`, 'let held: Held | null = null;\n', "let held: Held | null = null;\n(globalThis as Record<string, unknown>).__heldNow = (): string => (held === null ? 'none' : `far since ${(held.at - held.farFrom).toFixed(0)} s, rolled ${(held.at - held.rolls).toFixed(0)} s ago, nearing ${held.nears}, looks out ${helper?.looks()} makes ${helper?.makes()} of all ${NEBULAE_SEEN.looks}; off ${[...held.clouds.values()].map((c) => c.off).sort((a, b) => a - b).slice(0, 4).map((q) => q.toFixed(1)).join(' ')}; stages ${[...held.clouds.values()].reduce((s, c) => s + c.stages.length, 0)}, airs ${[...held.clouds.values()].filter((c) => c.air !== null || c.soft !== null).length}`);\n");
}
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
if (!BUILT) fs.rmSync('.next', { recursive: true, force: true });
const built = BUILT ? { status: 0 } : spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-5000)); console.log('RED it does not build'); process.exit(1); }
console.log('built |', name, JSON.stringify(R));
if (arg('--make', null) !== null) { const to = arg('--make'); fs.mkdirSync(path.dirname(to), { recursive: true }); const r = spawnSync('tar', ['-czhf', to, '--exclude=.next/cache', '--exclude=.next/dev', '--exclude=.next/node_modules', '.next', 'package.json', 'next.config.ts', ...['public/truemap'].filter((p) => fs.existsSync(p))], { encoding: 'utf8' }); console.log(r.status === 0 ? `packed: ${(fs.statSync(to).size / 1e6).toFixed(0)} MB` : `RED ${r.stderr}`); process.exit(r.status); }
const BASE = arg('--base', `http://localhost:${PORT}`);
const site = BUILT ? { kill() {} } : spawn(process.execPath, [next, 'start', '-p', String(PORT)], { env, stdio: 'ignore' });
fs.mkdirSync(out, { recursive: true });
const LIST = [], WENT = {};
const done = (code, why) => { fs.writeFileSync(path.join(out, 'stills.json'), JSON.stringify({ name, ride: R, went: WENT, stills: LIST }, null, 1)); site.kill(); console.log(`${code === 0 ? 'ok' : 'RED'} ${name}: ${LIST.length} stills${why ? `; ${why}` : ''}`); process.exit(code); };
const started = Date.now(), LIMIT = Number(arg('--minutes', 34)) * 60_000;

/** What can be counted in a picture (cells, 0 to 255). */
function count(px, was, soon) {
  const n = W * H;
  let [black, sum, lit, chroma] = [0, 0, 0, 0];
  const hues = new Float64Array(12), lum = new Float32Array(n), all = [];
  for (let i = 0; i < n; i += 1) {
    const [r, g, b] = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]];
    const l = 0.3 * r + 0.59 * g + 0.11 * b, most = Math.max(r, g, b), least = Math.min(r, g, b);
    lum[i] = l;
    sum += l;
    if (l < 8) { black += 1; continue; }
    lit += 1;
    all.push(l);
    const c = most - least;
    chroma += c;
    if (c > 12) { const hue = most === r ? ((g - b) / c + 6) % 6 : most === g ? (b - r) / c + 2 : (r - g) / c + 4; hues[Math.floor(hue * 2) % 12] += c; }
  }
  all.sort((a, b) => a - b);
  const mean = sum / n;
  let spread = 0;
  for (let i = 0; i < n; i += 1) spread += (lum[i] - mean) ** 2;
  // BODY: light that lies in areas and not in single dots (the picture in blocks of 8 by 8, how much the blocks differ against how much the cells do).
  const blocks = [];
  for (let y = 0; y + 8 <= H; y += 8) for (let x = 0; x + 8 <= W; x += 8) { let s = 0; for (let v = 0; v < 8; v += 1) for (let u = 0; u < 8; u += 1) s += lum[(y + v) * W + x + u]; blocks.push(s / 64); }
  const bm = blocks.reduce((a, b) => a + b, 0) / blocks.length;
  const body = Math.sqrt(blocks.reduce((a, b) => a + (b - bm) ** 2, 0) / blocks.length);
  // ROWS: how much more alike a cell is to the one two rows (or two columns) on than to its neighbour: a pattern that shows the machine.
  let [near, second] = [0, 0];
  for (let y = 0; y < H - 2; y += 1) for (let x = 0; x < W - 2; x += 1) { const i = y * W + x; near += Math.abs(lum[i] - lum[i + W]) + Math.abs(lum[i] - lum[i + 1]); second += Math.abs(lum[i] - lum[i + 2 * W]) + Math.abs(lum[i] - lum[i + 2]); }
  const change = was === null ? null : (() => { let s = 0; for (let i = 0; i < n; i += 1) s += Math.abs(0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2] - (0.3 * was[i * 4] + 0.59 * was[i * 4 + 1] + 0.11 * was[i * 4 + 2])); return s / n; })();
  // DEPTH: how differently its parts go by, left alone for a moment (blocks of 24 followed from this picture into the next).
  const moves = [];
  if (soon !== null) {
    const next = new Float32Array(n);
    for (let i = 0; i < n; i += 1) next[i] = 0.3 * soon[i * 4] + 0.59 * soon[i * 4 + 1] + 0.11 * soon[i * 4 + 2];
    for (let y = 10; y + 34 < H; y += 24) for (let x = 14; x + 38 < W; x += 24) {
      let has = 0;
      for (let v = 0; v < 24; v += 1) for (let u = 0; u < 24; u += 1) if (lum[(y + v) * W + x + u] > 24) has += 1;
      if (has < 4) continue;
      let [best, dx, dy, stay] = [Infinity, 0, 0, 0];
      for (let my = -8; my <= 8; my += 1) for (let mx = -12; mx <= 12; mx += 1) { let s = 0; for (let v = 0; v < 24; v += 2) for (let u = 0; u < 24; u += 1) s += Math.abs(lum[(y + v) * W + x + u] - next[(y + v + my) * W + x + u + mx]); if (mx === 0 && my === 0) stay = s; if (s < best) [best, dx, dy] = [s, mx, my]; }
      if (best < stay * 0.8 || (dx === 0 && dy === 0)) moves.push([dx, dy]);
    }
  }
  const [mx, my] = [0, 1].map((k) => moves.reduce((a, m) => a + m[k], 0) / Math.max(1, moves.length));
  const depth = moves.length < 6 ? null : Math.sqrt(moves.reduce((a, m) => a + (m[0] - mx) ** 2 + (m[1] - my) ** 2, 0) / moves.length);
  const whole = hues.reduce((a, b) => a + b, 0);
  const r1 = (v) => (v === null ? null : Math.round(v * 10) / 10);
  return { black: r1((100 * black) / n), mean: r1(mean), contrast: r1(Math.sqrt(spread / n)), body: r1(body), top: r1(all[Math.floor(all.length * 0.99)] ?? 0), chroma: r1(chroma / Math.max(1, lit)), hues: [...hues].filter((v) => v > whole * 0.05).length, warm: r1((100 * (hues[0] + hues[1] + hues[2] + hues[11])) / Math.max(1, whole)), rows: Math.round((near / Math.max(1, second)) * 100) / 100, change: r1(change), depth: r1(depth), moving: r1(Math.hypot(mx, my)) };
}

(async () => {
  for (let n = 0; n < 60; n += 1) { if (await fetch(`${BASE}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
  const { chromium } = require('playwright-core');
  const sharp = BEATS ? null : require('sharp');
  const browser = await chromium.launch(process.platform === 'win32' ? { executablePath: require(path.resolve('scripts/browser.cjs')).findChrome(), args: ['--hide-scrollbars', '--mute-audio'] } : { executablePath: ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio'] });
  const context = await browser.newContext({ viewport: { width: W * CELL, height: H * CELL } });
  const by = Date.UTC(2026, 11, 5) + (CYCLE + R.f) * MINUTES * 60_000 - Date.now();
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
  await context.addInitScript(shift, by);
  await context.addInitScript(({ minutes, cell }) => {
    localStorage.setItem('debaser.site.theme.v3', 'signal');
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes, detail: 'high', cell, colours: 'true' }));
    window.__beats = []; window.__news = [];
    const beat = () => { window.__beats.push(performance.now()); requestAnimationFrame(beat); };
    requestAnimationFrame(beat);
    const Real = window.Worker;
    window.Worker = class extends Real {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', (e) => { if (e.data?.type === 'failed') window.__failed = String(e.data.message); if (e.data?.type === 'drawn') window.__news.push(performance.now()); });
        window.__thread ??= this;
        const kept = [];
        this.postMessage = (...all) => (window.__clockSet === true ? Real.prototype.postMessage.apply(this, all) : void kept.push(all));
        const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const all of kept.splice(0)) Real.prototype.postMessage.apply(this, all); }, 10);
        setTimeout(() => (window.__clockSet = true), 15_000);
      }
    };
  }, { minutes: MINUTES, cell: CELL });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  let thread = null;
  page.on('worker', (w) => { w.evaluate(shift, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})); });
  await page.goto(`${BASE}/forum${process.argv.includes('--new') ? '?nebulae=1' : ''}`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.addStyleTag({ content: '.bars-foot, .dock { visibility: hidden !important }' });
  await sleep(7000);
  console.log('ground', await page.evaluate(() => document.querySelector('.backdrop-canvas').dataset.ground), 'cell', await page.evaluate(() => document.querySelector('.backdrop-canvas').dataset.cell));

  // (Several threads stand beside the page: the sky's own is the one that draws the map.)
  for (let n = 0; n < 60 && thread === null; n += 1) { for (const w of page.workers()) if (await w.evaluate(() => self.__map !== undefined).catch(() => false)) thread = w; if (thread === null) await sleep(500); }
  console.log('threads', page.workers().length, thread === null ? 'and none draws the map' : 'the sky found');
  if (thread === null) done(1, 'the thread that draws the sky was not found');
  const inside = (fn, given) => thread.evaluate(fn, given);
  const look = () => inside(() => ({ map: self.__map ?? null, sky: self.__sky ?? null }));
  const inGalaxy = () => page.evaluate(() => document.querySelector('[data-cyclical-galaxy]') !== null);
  const act = (action) => page.evaluate((n) => window.__thread.postMessage({ type: 'action', name: n }), action);
  const words = () => page.evaluate(() => ({ lines: (document.querySelector('[data-cyclical-readout]')?.innerText ?? '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 6), ruler: Number(document.querySelector('[data-ruler-at]')?.getAttribute('data-ruler-at') ?? NaN), band: document.querySelector('[data-ruler-band]')?.getAttribute('data-ruler-band') ?? null }));
  const grab = async () => { const text = await page.evaluate(([w, h]) => { const c = document.createElement('canvas'); [c.width, c.height] = [w, h]; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.drawImage(document.querySelector('.backdrop-canvas'), 0, 0); const d = g.getImageData(0, 0, w, h).data; let s = ''; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192)); return btoa(s); }, [W, H]); return Buffer.from(text, 'base64'); };
  let last = null, rolls = 0;
  /** WHAT THE PAGE HOLDS, after a clean-up in each of its threads: their own heaps and the arrays beside them, and (all of it, the kernels' memories and the browser's own too) what its process has to itself, in millions of bytes. */
  const MEMORY = process.argv.includes('--memory'), cdp = await context.newCDPSession(page), threads = new Map(), waits = new Map();
  cdp.on('Target.attachedToTarget', (e) => threads.set(e.sessionId, e.targetInfo));
  cdp.on('Target.detachedFromTarget', (e) => threads.delete(e.sessionId));
  cdp.on('Target.receivedMessageFromTarget', (e) => { const m = JSON.parse(e.message); waits.get(m.id)?.(m.result ?? {}); waits.delete(m.id); });
  if (MEMORY) await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  let asked_ = 0;
  const tell = (id, method) => Promise.race([new Promise((r) => { const n = (asked_ += 1); waits.set(n, r); cdp.send('Target.sendMessageToTarget', { sessionId: id, message: JSON.stringify({ id: n, method, params: {} }) }).catch(() => r({})); }), sleep(8000).then(() => ({}))]);
  const memory = async (when) => {
    if (!MEMORY) return;
    let [heap, arrays] = [0, 0];
    const each = [];
    for (let turn = 0; turn < 2; turn += 1) { await cdp.send('HeapProfiler.collectGarbage'); for (const id of threads.keys()) await tell(id, 'HeapProfiler.collectGarbage'); await sleep(1000); }
    for (const [name, use] of [['page', await cdp.send('Runtime.getHeapUsage')], ...(await Promise.all([...threads].map(async ([id, t]) => [t.url.split('/').pop().slice(0, 18), await tell(id, 'Runtime.getHeapUsage')])))]) { if (use.usedSize === undefined) { each.push(`${name} silent`); continue; } heap += use.usedSize; arrays += use.backingStorageSize ?? 0; each.push(`${name} ${(use.usedSize / 1e6).toFixed(0)}+${((use.backingStorageSize ?? 0) / 1e6).toFixed(0)}`); }
    let own = 0;
    for (const d of fs.readdirSync('/proc')) if (/^\d+$/.test(d)) try { if (fs.readFileSync(`/proc/${d}/cmdline`, 'utf8').includes('--type=renderer')) own = Math.max(own, Number(/Private_Dirty: +(\d+)/.exec(fs.readFileSync(`/proc/${d}/smaps_rollup`, 'utf8'))[1]) / 1e3); } catch { /* gone meanwhile */ }
    console.log(`MEMORY ${process.argv.includes('--new') ? 'new ' : 'main'} ${when.padEnd(34)} heaps ${(heap / 1e6).toFixed(0)}, arrays ${(arrays / 1e6).toFixed(0)}, the whole process ${own.toFixed(0)} MB   (${each.join(', ')})${process.argv.includes('--new') ? `\n  ${await inside(() => self.__heldNow?.() ?? 'no word').catch((e) => String(e).slice(0, 200))}` : ''}`);
  };
  /** One still, and what is counted in it. */
  const still = async (what, leg, quick = false) => {
    if (MEMORY || BEATS) return;
    const px = await grab();
    let soon = null;
    if (!quick) { await sleep(700); soon = await grab(); }
    const file = `${String(LIST.length).padStart(3, '0')}-${leg}.webp`;
    await sharp(px, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 95 }).toFile(path.join(out, file));
    const [said, now] = [await words(), await look()];
    const inG = await inGalaxy();
    LIST.push({ n: LIST.length, file, leg, what, rolls, ...count(px, last, soon), band: said.band, ruler: said.ruler, corner: said.lines, z: inG ? undefined : now.map?.z, visit: inG ? now.sky?.visit : undefined, away: inG ? now.sky?.away : undefined, cloud: now.sky?.cloud ?? undefined, heart: leg.startsWith('hole') ? now.sky?.heart : undefined });
    last = px;
    if (Date.now() - started > LIMIT) { await browser.close(); done(0, 'stopped at its time'); }
  };
  /** After a roll: until the camera has come to where the wheel sent it. */
  const settle = async (most = 2600) => {
    const from = Date.now();
    await sleep(220);
    while (Date.now() - from < most) {
      const { map, sky } = await look();
      const v = sky?.visit;
      const ok = (await inGalaxy()) ? v === null || v === undefined || (Math.abs(Math.log(v.shown / v.zoom)) < 0.02 && v.arrive >= 1) : map === null || Math.abs(Math.log(map.z / map.to)) < 0.02;
      if (ok) break;
      await sleep(90);
    }
  };
  const roll = async (way) => { await page.mouse.wheel(0, way === 'in' ? -100 : 100); rolls += way === 'in' ? 1 : -1; await settle(); };
  const point = async (at) => { if (at && Number.isFinite(at.x) && Number.isFinite(at.y) && (at.ahead === undefined || at.ahead > 0) && at.x > 3 && at.x < W - 3 && at.y > 3 && at.y < H - 3) { await page.mouse.move((at.x + 0.5) * CELL, (at.y + 0.5) * CELL); return true; } return false; };

  // THE MAP, whole; and the galaxy gone for.
  await page.mouse.move((W * CELL) / 2, (H * CELL) / 2);
  // (The page opens on it, whole. One roll out from there is another picture, WHOLE's, with a web of its own.)
  await inside(() => { self.__askDots = true; });
  for (let n = 0; n < 40 && (await inside(() => self.__dots === undefined)); n += 1) await sleep(500);
  const dots = await inside(() => self.__dots ?? []);
  const tally = {}; for (const d of dots) tally[`${d.kind} ${d.stage}`] = (tally[`${d.kind} ${d.stage}`] ?? 0) + 1;
  console.log('on the map:', JSON.stringify(tally));
  const middle = (d) => Math.hypot(d.x - W / 2, (d.y - H / 2) * 1.6);
  const could = dots.filter((d) => d.kind === R.kind && R.stage.includes(d.stage) && d.swallow > R.f + 0.12 && d.x > 60 && d.x < W - 60 && d.y > 40 && d.y < H - 40).sort((a, b) => R.stage.indexOf(a.stage) - R.stage.indexOf(b.stage) || middle(a) - middle(b));
  if (could.length === 0) done(1, 'no such galaxy on the map');
  const nth = Number(arg('--galaxy', 0));
  const want = could[nth % could.length];
  WENT.galaxy = want;
  console.log('gone for:', JSON.stringify(want), `of ${could.length}`);
  await inside((i) => { self.__want = i; }, want.i);
  await sleep(300);
  await still('the whole map', 'map-in');

  if (R.way === 'click') {
    const flight = async (what, leg, most = 14) => { for (let n = 0; n < most; n += 1) { await still(`${what}, ${(n * 0.6).toFixed(1)} s`, leg, true); await sleep(350); } };
    await point((await look()).map); await page.mouse.down(); await page.mouse.up(); await flight('clicked: flying to the galaxy', 'click-map');
    for (let k = 0; k < 4 && !(await inGalaxy()); k += 1) { await point((await look()).map); await page.mouse.down(); await page.mouse.up(); await flight('clicked again: going in', 'click-in', 10); }
    if (!(await inGalaxy())) done(1, 'the clicks never went in');
    await sleep(2500);
    const suns = async () => { await inside(() => { self.__askSuns = true; }); await sleep(900); return inside(() => self.__suns ?? []); };
    const near = (await suns()).filter((s) => !s.gone && s.worlds.some((w) => R.worlds.includes(w)) && s.sun?.state === 'shining' && s.ahead > 0 && s.x > 40 && s.x < W - 80 && s.y > 20 && s.y < H - 60).sort((a, b) => a.off - b.off);
    if (near.length > 0) { console.log('sun:', JSON.stringify(near[0])); await inside((k) => { self.__wantSun = k; }, near[0].k); await sleep(200); await point((await look()).sky.sun); await page.mouse.down(); await page.mouse.up(); await flight('clicked: flying to a sun', 'click-sun', 18); }
    await act('follow'); await flight('flying to its first world', 'click-world', 14);
    for (let n = 0; n < 3; n += 1) { await page.keyboard.press('Escape'); await flight('ESC: climbing out', 'click-esc', 9); }
    await browser.close(); done(errors.length > 0 ? 1 : 0, errors[0]);
  }

  // DOWN THE MAP by the wheel, the pointer on that galaxy.
  if (R.way === 'nebula') {
    await inside((i) => { self.__centre = i; }, want.i);
    await sleep(1500);
    for (let n = 0; n < 6 && !(await inGalaxy()); n += 1) { await act('wheel-in'); await sleep(2500); }
  } else for (let n = 0; n < 70 && !(await inGalaxy()); n += 1) { await point((await look()).map); await roll('in'); await still('down the map', 'map-in', true); }
  if (!(await inGalaxy())) done(1, 'the wheel never went in');
  await sleep(1200);
  await still('just in', 'galaxy-in');
  await inside(() => { self.__askSuns = true; });
  await sleep(1200);
  const suns = await inside(() => self.__suns ?? []);
  const states = {}; for (const s of suns) { const w = s.sun?.state ?? 'no book'; states[w] = (states[w] ?? 0) + 1; }
  const kinds = {}; for (const s of suns) for (const w of s.worlds) kinds[w] = (kinds[w] ?? 0) + 1;
  console.log('its suns:', JSON.stringify(states), 'worlds:', JSON.stringify(kinds));
  const seen = (s) => s.ahead > 0 && s.x > 30 && s.x < W - 30 && s.y > 15 && s.y < H - 15;
  const central = (s) => Math.hypot(s.x - W / 2, s.y - H / 2);

  if (R.way === 'hole') {
    await act('toheart');
    for (let n = 0; n < 16; n += 1) { await still(`the key to the heart, ${(n * 0.6).toFixed(1)} s`, 'hole-key', true); await sleep(350); }
    await sleep(3000);
    await still('at the great hole', 'hole-there');
    for (let n = 0; n < 8; n += 1) { await roll('in'); await still('nearer still', 'hole-in'); }
    let low = 0;
    for (let n = 0; n < 130 && (await inGalaxy()) && (await look()).sky?.visit?.heart; n += 1) { await roll('out'); await still('out from the hole', 'hole-out', n % 3 !== 0); low += 1; }
    console.log('rolls out from the hole', low);
  } else if (R.way === 'nebula') {
    for (let n = 0; n < 40 && ((await look()).sky?.clouds ?? []).length === 0; n += 1) await sleep(500);
    const clouds = (await look()).sky.clouds;
    const best = clouds.filter((c) => c.name.startsWith(R.cloud) && c.ahead > 0 && c.x > 40 && c.x < W - 40 && c.y > 25 && c.y < H - 25).sort((a, b) => b.size / b.off - a.size / a.off)[Number(arg('--cloud', 0))];
    console.log('clouds', clouds.length, 'gone for', JSON.stringify(best));
    if (best === undefined) done(1, 'no cloud in the picture');
    WENT.cloud = best;
    // (A star-birth cloud has suns in it: ridden to the one nearest its middle, so the way goes through it. A dark one: straight at it.)
    const heart = R.cloud !== 'birth' ? null : suns.filter((s) => !s.gone).map((s) => ({ ...s, in: Math.hypot(...s.at.map((v, i) => v - best.at[i])) / best.size })).sort((a, b) => a.in - b.in)[0];
    if (heart) { WENT.sun = heart; console.log('to the sun in it', JSON.stringify(heart)); await inside((k) => { self.__wantSun = k; }, heart.k); }
    await inside((c) => { self.__cloud = c; }, best.name);
    await sleep(300);
    if (MEMORY) { await sleep(20_000); await memory('in the galaxy, before the cloud'); }
    if (BEATS) {
      // (Counted in the page: a beat has something new where a picture came since the one before.)
      const mark = () => page.evaluate(() => { window.__beats.length = 0; window.__news.length = 0; });
      const count_ = async (leg) => { const q = await page.evaluate(() => { let [n, none, most, run, k] = [0, 0, 0, 0, 0]; const { __beats: b, __news: s } = window; for (let i = 1; i < b.length; i += 1) { let has = false; while (k < s.length && s[k] < b[i]) { if (s[k] >= b[i - 1]) has = true; k += 1; } n += 1; if (has) run = 0; else { none += 1; run += 1; most = Math.max(most, run); } } const gaps = b.slice(1).map((v, i) => v - b[i]).sort((p, r) => p - r); return { n, none, most, gap: gaps[gaps.length >> 1], long: gaps[Math.floor(gaps.length * 0.95)] }; }); console.log(`BEATS ${process.argv.includes('--new') ? 'new  ' : 'today'} ${leg.padEnd(18)} ${q.none} of ${q.n} beats with nothing new (${((100 * q.none) / q.n).toFixed(1)}%), at most ${q.most} on end; a beat ${q.gap.toFixed(1)} ms, one in twenty ${q.long.toFixed(1)}`); };
      const offNow = async () => { const c = (await look()).sky?.cloud; return c ? c.off / c.size : Infinity; };
      for (let n = 0; n < 40 && (await offNow()) > 4; n += 1) { const { sun: s, cloud: c } = (await look()).sky; await point(heart ? s : c); await roll('in'); }
      await sleep(2500); await mark();
      for (let n = 0; n < 24 && (await offNow()) > 0.3; n += 1) { const { sun: s, cloud: c, visit: v } = (await look()).sky; if (!heart || v?.system !== heart.k || v.shown > 3) await point(heart ? s : c); await page.mouse.wheel(0, -100); await sleep(850); }
      const deep = await offNow(); await count_(`in, to ${deep.toFixed(2)}`);
      await sleep(2500); await mark(); await sleep(12_000); await count_('at rest in it'); await mark();
      for (let n = 0; n < 24 && (await offNow()) < 3; n += 1) { await page.mouse.wheel(0, 100); await sleep(850); }
      await count_(`out, to ${(await offNow()).toFixed(2)}`);
      const failed = await page.evaluate(() => window.__failed ?? null); await browser.close(); done(errors.length > 0 || failed !== null || deep > 0.8 ? 1 : 0, errors[0] ?? failed ?? (deep > 0.8 ? 'never in the cloud' : undefined));
    }
    let least = Infinity, past = 0;
    for (let n = 0; n < (heart ? 60 : 46) && past < (heart ? 60 : 12); n += 1) {
      const { cloud: c, sun: s, visit: v } = (await look()).sky;
      if (heart && v?.system === heart.k && v.shown < 1.2) break;
      if (c !== null && c.off < least) least = c.off; else past += 1;
      if (heart) { if (v?.system !== heart.k || v.shown > 3) await point(s); } else if (c !== null && c.off > c.size * 0.35) await point(c);
      await roll('in');
      if (n > 6) await sleep(1200);
      await still(`to a nebula: ${c === null ? '?' : (c.off / c.size).toFixed(2)} of its size off`, 'nebula-in');
    }
    await sleep(MEMORY ? 15_000 : 0);
    await memory('in the cloud, at rest');
    // (Till 2026-12-26 this ride stood at 0.6 of the cloud's size and called it far out: whether one is in a galaxy is asked of a mark the page no longer has. By the cloud itself: forty of its sizes.)
    let far = 0;
    if (MEMORY) for (let n = 0; n < 40 && far < 40; n += 1) { const c = (await look()).sky?.cloud; if (c) far = c.off / c.size; await roll('out'); await sleep(400); }
    if (MEMORY) console.log(`rolled out to ${far.toFixed(0)} of its sizes`);
    else for (let n = 0; n < 50 && (await inGalaxy()); n += 1) {
      const c = (await look()).sky?.cloud;
      if (MEMORY && c && c.off > c.size * 3) { await memory('out again, just now'); await sleep(120_000); await memory('out again, two minutes on'); await browser.close(); done(errors.length > 0 ? 1 : 0, errors[0]); }
      await roll('out'); await sleep(400); await still('out from the nebula', 'nebula-out', n % 2 === 1); }
    if (MEMORY) { await memory('far out, the galaxy still drawn'); await sleep(120_000); await memory('...there, two minutes on'); for (let n = 0; n < 14; n += 1) await roll('out'); await memory('out on the map, just now'); await sleep(120_000); await memory('out on the map, two minutes on'); await browser.close(); done(errors.length > 0 ? 1 : 0, errors[0]); }
  } else {
    const dying = R.way === 'dying';
    let list = suns.filter((s) => !s.gone && seen(s) && (dying ? s.sun?.state === 'swelling' || (s.sun?.state === 'ember' && s.sun.shell >= 0) : s.sun?.state === 'shining' && s.worlds.some((w) => R.worlds.includes(w))));
    if (list.length === 0 && !dying) list = suns.filter((s) => !s.gone && seen(s) && s.sun?.state === 'shining' && s.worlds.length > 0);
    if (dying) list.sort((a, b) => (b.sun.state === 'swelling') - (a.sun.state === 'swelling') || b.sun.size - a.sun.size || central(a) - central(b)); else list.sort((a, b) => central(a) - central(b));
    const sun = list[Number(arg('--sun', 0)) % Math.max(1, list.length)];
    if (sun === undefined) done(1, 'no such sun in the picture');
    const p = dying ? -1 : Math.max(0, sun.worlds.findIndex((w) => R.worlds.includes(w)));
    Object.assign(WENT, { sun, world: p < 0 ? null : { planet: p, kind: sun.worlds[p] } });
    console.log('sun:', JSON.stringify(sun), 'world', p, sun.worlds[p]);
    await inside(([k, q]) => { self.__wantSun = k; if (q >= 0) self.__wantWorld = q; }, [sun.k, p]);
    await sleep(200);
    let there = 0;
    for (let n = 0; n < 90; n += 1) {
      const { sky } = await look();
      const v = sky?.visit;
      if (v !== null && v !== undefined && v.system === sun.k && v.shown < 1.05) { there += 1; if (there > (dying ? 14 : 1)) break; }
      if (v === null || v === undefined || v.system !== sun.k || v.shown > 3) await point(sky?.sun);
      await roll('in');
      await still(dying ? 'to a dying sun' : 'to a sun', 'sun-in', n % 2 === 1);
    }
    const at = (await look()).sky?.visit;
    console.log('come to', JSON.stringify(at), 'wanted', sun.k);
    if (!dying) {
      // ITS WORLD: the pointer on it and the wheel; and where the wheel does not take it up, the key.
      for (let n = 0; n < 16 && (await look()).sky?.visit?.planet !== p; n += 1) { const { sky } = await look(); if (!(await point(sky?.world))) break; await roll('in'); await still('to its world, by the wheel', 'world-in'); }
      for (let n = 0; n < 9 && (await look()).sky?.visit?.planet !== p; n += 1) { await act('follow'); await sleep(700); for (let m = 0; m < 5; m += 1) { await still('following, flying to a world', 'world-key', true); await sleep(500); } await settle(9000); }
      await still('come to its world', 'world-there');
      if (R.way === 'follow') await sleep(2500);
      else {
        await page.mouse.move((W * CELL) / 2 + 2, (H * CELL) / 2 + 2);
        let same = 0, was = null;
        for (let n = 0; n < 60 && same < 5; n += 1) { await roll('in'); await sleep(500); await still('down to the ground', 'ground-in', n % 2 === 1); const a = (await look()).sky?.away ?? (await look()).sky?.visit?.shown; same = was !== null && a > was * 0.999 ? same + 1 : 0; was = a; }
        await sleep(4000);
        await still('standing on it', 'ground-there');
      }
    }
    // AND OUT AGAIN, roll by roll, to the map.
    for (let n = 0; n < 170 && (await inGalaxy()); n += 1) { await roll('out'); await still('out', R.way === 'follow' ? 'follow-out' : 'out', n % 3 !== 0); }
  }
  for (let n = 0; n < 40 && (await inGalaxy()) === false; n += 1) { const { map } = await look(); if (map.to < 0.39) break; await roll('out'); await still('out on the map', 'map-out', true); }
  const failed = await page.evaluate(() => window.__failed ?? null);
  await browser.close();
  if (failed !== null) errors.push(`the sky failed: ${failed}`);
  for (const e of errors.slice(0, 6)) console.log('  the page said: ' + e.slice(0, 300));
  done(errors.length > 0 ? 1 : 0, errors[0]);
})().catch((e) => { console.log(e.stack); done(1, 'it broke'); });
