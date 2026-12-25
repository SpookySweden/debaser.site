// THE JOURNEY's ride: from the whole web of galaxies down to a bank and out again, on the built page with the one key, by the wheel alone, a still for every roll at rest.
//   node Temp/JOURNEY/ride.cjs --build                                   the tree one stands in, copied beside it with probes in it, and built (kept: a second ride of the same tree needs none)
//   node Temp/JOURNEY/ride.cjs --part in|out|under|last --to <folder> [--minutes 90] [--copy <folder>, for --build too] [--port-plus 10] [--most 999] [--choose]      one part; parts may run side by side
// Which universe, hour, galaxy, sun and world: `way.json`, never here. `--choose` (once) finds them and writes them there.
const { spawn, spawnSync, execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..', '..'), COPY = path.resolve(process.argv.includes('--copy') ? process.argv[process.argv.indexOf('--copy') + 1] : path.join(ROOT, '..', 'journey-built')), LIB = 'app/lib/backdrops/', WAY = path.join(__dirname, 'way.json');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const [CELL, W, H] = [4, 600, 323];

/* ---- The copy: hard links, and the files with probes written anew (so the tree itself is never touched). */
const PROBES = [
  // The sky's thread by counted steps (`lockstep.ts`), and every helper's word on whether it is at rest (`quiet.ts`).
  ['backdrop.worker.ts', 'self.onmessage = (event: MessageEvent<ToBackdropThread>) => {\n', 'rideDoor((event: { data: ToBackdropThread }) => {\n'],
  ['fly-the-land-on.ts', '    visit.arrive = 1;\n', '    visit.arrive = 1;\n    (globalThis as { __opened?: boolean }).__opened = true;\n    (globalThis as { __SEEN?: object }).__SEEN = SEEN;\n    SEEN.dt = 0.1;\n'],
  ['fly-the-land-on.ts', '  load().catch(', '  (globalThis as unknown as { __coming: (p: Promise<void>) => Promise<void> }).__coming(load()).catch('],
  ['fly-the-land-on.ts', 'if (dead) return; dead = true;', 'if (dead) return; dead = true; (globalThis as { __landFailed?: boolean }).__landFailed = true;'],
  ['fly-the-land.ts', '  coming = true;\n', '  coming = true;\n  (globalThis as { __landSent?: boolean }).__landSent = true;\n'],
  ['cyclical/web-journey.ts', 'function render(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {\n  const web = WEBS.get(state);\n', `function render(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const web = WEBS.get(state);
  const G = globalThis as { __web?: object; __aim?: readonly number[] };
  // (Where on the picture the ride's one place of the web is: the pointer goes there.)
  const aimed = (s: Stand, p: readonly number[]): object | null => { const e = eyeOf(s, env.w, env.h), d = [0, 1, 2].map((q) => p[q] - s.at[q]), on = (v: readonly number[]): number => v[0] * d[0] + v[1] * d[1] + v[2] * d[2], ahead = on(e.ahead); return { ahead, x: env.w / 2 + ((on(e.right) / ahead / e.lens) * env.w) / 2, y: env.h / 2 + ((on(e.down) / ahead / e.lens) * env.w) / 2 }; };
  if (web !== undefined) G.__web = { ...saysOf(state, web), size: web.stand?.size, going: web.going, least: web.stand === null ? 0 : leastOf(web.hairs.near, web.stand), comes: web.hairs.near.patches.some((it) => !it.goes && (it.age < 1 || it.shine < 1)), aim: web.stand === null || G.__aim === undefined ? null : aimed(web.stand, G.__aim), to: web.to, none: web.hairs.none, depths: web.hairs.near.patches.map(({ patch }) => patch.depth) };
`],
  // THE WHEEL GOES TO ONE PLACE OF THE WEB (`aim` in way.json): to what the pointer picks while that lies right beside it, else to the place itself. (What is picked along the line of sight jumps from strand to strand, and the way with it.) `--choose`: it goes on along the strand it picks, and where it ends is the place.
  ['cyclical/web-journey.ts', 'web.to = at(web, stand, p?.x ?? env.w / 2, p?.y ?? env.h / 2, env.w, env.h);', `{
        const G = globalThis as { __aim?: V3; __choose?: boolean }, picked = at(web, stand, p?.x ?? env.w / 2, p?.y ?? env.h / 2, env.w, env.h), { __aim: aim } = G;
        const beside = aim === undefined || Math.hypot(...picked.map((v, q) => v - aim[q])) < (G.__choose === true ? 0.08 : 0.04) * stand.size;
        web.to = beside ? picked : aim;
        if (G.__choose === true && beside) G.__aim = picked;
      }`],
  ['cyclical/out-journey.ts', '  if (out === undefined || out.pose.k <= 0) return omegaDoor.render(', '  if (out !== undefined) (globalThis as { __out?: object }).__out = { k: out.pose.k, to: out.to, goes: out.goes, waits: out.waits, far: farOf(out.chart.per, env.w, env.h), view: saysOf(state, out, env)?.view };\n  if (out === undefined || out.pose.k <= 0) return omegaDoor.render('],
  ['cyclical/dive.ts', 'function renderWeb(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {\n', `function renderWeb(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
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
        dots.push({ i, kind: spec.kind, stage: place.stage, swallow: fate[SWALLOW_AT], f: cos.rails.f, x: at.x, y: at.y });
      }
      G.__dots = dots;
    }
    const at = G.__want === undefined ? null : dotAt(cos, G.__want, env);
    G.__map = { u: cos.u, n: cos.n, minute: cos.rails.f * 60, z: cos.root.cam.z, to: cos.root.camTo.z, x: at?.x, y: at?.y, tick: (G.__map?.tick ?? 0) + 1 };
  }
`],
  ['starfieldplus/draw-behind.ts', "import { hearthNow } from './hearth-live';\n", "import { hearthNow } from './hearth-live';\nimport { bodiesOf as probeBodies } from './layers';\nimport { worldBasics as probeBasics } from './terrain/planet';\nimport { terrainAway as probeAway } from './step-ground';\n"],
  ['starfieldplus/draw-behind.ts', "  // GRAND (`./grand.ts`): OMEGA's giant hole bends the whole sky", `  {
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
        return { k, name: s.name, ...sunAt(k), gone: gone(state.sb, k), alone: all[k]?.suns.length === 1, state: sun?.state ?? null, worlds };
      });
    }
    const v = state.visit, t = v?.terrain;
    G.__sky = {
      tick: (G.__sky?.tick ?? 0) + 1,
      visit: v === null ? null : { system: v.system, planet: v.planet, arrive: v.arrive, zoom: v.zoom, shown: v.shown, heart: v.heart !== undefined, off: v.system >= 0 ? sunAt(v.system).off : undefined },
      sun: G.__wantSun === undefined || state.systems[G.__wantSun] === undefined ? null : sunAt(G.__wantSun),
      world: G.__wantWorld === undefined ? null : { x: state.pickX[G.__wantWorld], y: state.pickY[G.__wantWorld], r: state.pickR[G.__wantWorld] },
      size: v === null || v.planet < 0 ? undefined : state.pickR[v.planet], focal: gcam.focal,
      away: probeAway(state), ground: t === undefined || t === null ? null : { lh: t.c.lh, aim: t.c.lhAim },
    };
  }
  // GRAND (\`./grand.ts\`): OMEGA's giant hole bends the whole sky`],
];
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock', NEXT_TELEMETRY_DISABLED: '1' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const NEXT = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const treeOf = () => require('node:crypto').createHash('sha1').update(fs.readFileSync(path.join(__dirname, 'lockstep.ts'), 'utf8') + fs.readFileSync(path.join(__dirname, 'quiet.ts'), 'utf8') + build.toString()).digest('hex') + ' ' + execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim() + '\n' + require('node:crypto').createHash('sha1').update(execFileSync('git', ['diff', 'HEAD', '--', 'app', 'public', 'package.json'], { cwd: ROOT, maxBuffer: 1e9 }) + JSON.stringify(PROBES)).digest('hex');
function build() {
  const mark = path.join(COPY, '.journey'), tree = treeOf();
  if (fs.existsSync(mark) && fs.readFileSync(mark, 'utf8') === tree) return console.log('this tree is built already');
  // (What the builder kept from the last time stays: the next build is a short one.)
  fs.mkdirSync(COPY, { recursive: true });
  for (const one of fs.readdirSync(COPY)) if (one !== '.next') fs.rmSync(path.join(COPY, one), { recursive: true, force: true });
  for (const one of fs.readdirSync(ROOT)) if (!['.git', '.next', 'docs', 'Temp', '.claude'].includes(one)) execFileSync('cp', ['-al', path.join(ROOT, one), COPY]);
  // (Written anew, never through the link: the tree keeps its own.)
  const write = (f, text) => { fs.rmSync(f, { force: true }); fs.writeFileSync(f, text); }, read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const moved = [];
  for (const [file, from, to] of PROBES) {
    const f = path.join(COPY, LIB, file), times = fs.existsSync(f) ? read(f).split(from).length - 1 : -1;
    if (times !== 1) moved.push(`  ${file}: ${times < 0 ? 'the file is gone' : times === 0 ? 'these words are gone' : `these words stand there ${times} times`}: ${from.trim().slice(0, 160)}`);
    else write(f, read(f).replace(from, () => to));
  }
  if (moved.length > 0) throw new Error(`THE RIDE'S PROBES HANG ON WORDS THAT HAVE MOVED (PROBES in ride.cjs):\n${moved.join('\n')}`);
  // THE SKY BY COUNTED STEPS: its own thread, its helpers, and every file it sends for.
  for (const one of ['lockstep', 'quiet']) fs.copyFileSync(path.join(__dirname, `${one}.ts`), path.join(COPY, LIB, `__${one}.ts`));
  const door = path.join(COPY, LIB, 'backdrop.worker.ts'), text = read(door);
  if (!text.trimEnd().endsWith('\n};')) throw new Error("backdrop.worker.ts doesn't end with its onmessage any more");
  write(door, `import { rideDoor } from './__lockstep';\n${text.trimEnd().slice(0, -2)}}, () => state);\n`);
  let helpers = 0, files = 0;
  for (const f of execFileSync('find', [path.join(COPY, LIB), '-name', '*.ts'], { encoding: 'utf8' }).trim().split('\n')) {
    if (path.basename(f).startsWith('__')) continue;
    const was = read(f);
    if (f.endsWith('.worker.ts') && f !== door) { write(f, `import '${path.relative(path.dirname(f), path.join(COPY, LIB, '__quiet')).replace(/^(?!\.)/, './')}';\n(globalThis as { __its?: string }).__its = '${path.basename(f, '.worker.ts')}';\n${was}`); helpers += 1; continue; }
    const now = was.replace(/(?<=(?:void |= |\?\?= |\[|\n {2}|: ))import\('(\.[^']+)'\)(?=\.then|\.catch|,|\])/g, (all) => `((globalThis as unknown as { __coming?: <T>(p: Promise<T>) => Promise<T> }).__coming ?? ((p) => p))(${all})`);
    if (now !== was) { write(f, now); files += 1; }
  }
  console.log(`${PROBES.length} probes, ${helpers} helpers, ${files} files that send for others`);
  // (The tree's own types are checked by the tree: the copy's probes aren't.)
  const config = path.join(COPY, 'next.config.ts'), said = fs.readFileSync(config, 'utf8'), head = /const nextConfig: NextConfig = \{\n/;
  if (!head.test(said)) throw new Error('next.config.ts has moved');
  fs.unlinkSync(config);
  fs.writeFileSync(config, said.replace(head, (m) => `${m}  typescript: { ignoreBuildErrors: true },\n`));
  console.log('copied, building');
  const r = spawnSync(process.execPath, [NEXT, 'build'], { cwd: COPY, env, encoding: 'utf8', maxBuffer: 1e9 });
  if (r.status !== 0) { console.log((r.stdout + r.stderr).slice(-5000)); throw new Error('it does not build'); }
  fs.writeFileSync(mark, tree);
  console.log('built');
}

/* ---- One part. */
const PLUS = Number(arg('--port-plus', 0));
const PARTS = { in: ['?journey=1&land=soft', 4591 + PLUS], out: ['?journey=1&land=soft&web=out', 4592 + PLUS], under: ['?journey=1&land=soft&web=under', 4593 + PLUS], last: ['?journey=1&land=soft&web=out', 4594 + PLUS] };
async function ride(part) {
  const [search, PORT] = PARTS[part], way = JSON.parse(fs.readFileSync(WAY, 'utf8')), choose = process.argv.includes('--choose'), most = Number(arg('--most', 999)), LIMIT = Number(arg('--minutes', 90)) * 60_000;
  const out = path.join(path.resolve(arg('--to', path.join(ROOT, 'Temp/shots/journey'))), part), started = Date.now();
  if (way.went === null && part === 'under' && !choose) throw new Error('way.json has nowhere to go yet: --choose');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const site = spawn(process.execPath, [NEXT, 'start', '-p', String(PORT)], { cwd: COPY, env, stdio: 'ignore' }), stills = [], errors = [];
  let browser = null, why = '', closing = false, over = () => {};
  const log = (...words) => console.log(`${part} ${((Date.now() - started) / 1000).toFixed(0)}s`, ...words);
  const save = () => fs.writeFileSync(path.join(out, 'part.json'), JSON.stringify({ part, search, why, errors, stills }, null, 1));
  class Over extends Error {}
  try {
    for (let n = 0; n < 60 && !(await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)); n += 1) await sleep(500);
    const { chromium } = require('playwright-core'), sharp = require('sharp');
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', '--js-flags=--expose-gc'] });
    const context = await browser.newContext({ viewport: { width: W * CELL, height: H * CELL } });
    await context.addInitScript(({ at, pace, minutes }) => {
      const real = Date.now.bind(Date), from = real();
      Date.now = () => at + (real() - from) * pace;
      localStorage.setItem('debaser.site.theme.v3', 'signal');
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes, detail: 'high', cell: 4, colours: 'true' }));
      const Real = window.Worker;
      window.Worker = class extends Real {
        constructor(...args) { super(...args); this.addEventListener('message', (e) => { if (e.data?.type === 'failed') window.__failed ??= String(e.data.message); }); }
        postMessage(message, ...rest) { if (message?.type === 'init' && message.engine === 'cyclical') super.postMessage({ type: '__clock', at, pace }); super.postMessage(message, ...rest); }
      };
    }, { at: Date.UTC(2026, 11, 5) + (way.cycle * way.minutes + (way.minute * way.minutes) / 60) * 60_000, pace: way.pace, minutes: way.minutes });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    let thread = null;
    over = () => { closing = true; };
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 400)));
    page.on('crash', () => errors.push('THE PAGE CRASHED'));
    page.on('worker', (w) => w.on('close', () => { if (w === thread && !closing) errors.push("the sky's thread was ended"); }));
    browser.on('disconnected', () => log('the browser is gone'));
    page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text().slice(0, 300)}`); });
    await page.goto(`http://localhost:${PORT}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 });
    await page.addStyleTag({ content: '.bars-foot, .dock { visibility: hidden !important }' });
    for (let n = 0; n < 200 && thread === null; n += 1) { for (const w of page.workers()) if (await w.evaluate(() => self.__isSky === true && self.__now?.().rung !== undefined).catch(() => false)) thread = w; if (thread === null) await sleep(200); }
    if (thread === null) throw new Error("the sky's thread was not found");
    const hide = () => page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await hide();
    const inside = (fn, given) => thread.evaluate(fn, given);
    const look = () => inside(() => ({ map: self.__map ?? null, sky: self.__sky ?? null, web: self.__web ?? null, out: self.__out ?? null, sent: self.__landSent === true, opened: self.__opened === true, shown: self.__SEEN?.pictures ?? 0, rung: self.__now().rung }));
    const inGalaxy = async () => (await look()).rung === 'galaxy';
    /** The sky let go till it is at rest and has nothing left to make (`lockstep.ts`); what it was late with, if it was. */
    let late = [], on = [], took = null;
    const go = async (how = {}) => {
      await inside((h) => { self.__rest = null; self.__grant(h); }, { part: part === 'last' ? 'out' : part, ...how });
      for (;;) { await sleep(25); const rest = await inside(() => self.__rest); if (rest !== null) { ({ late, on } = rest); took = [rest.steps, rest.ms]; if (late.length > 0) log('  LATE:', late.join('; ').slice(0, 300)); return; } }
    };
    /** The pointer put on a cell, and the sky told of it. */
    let at = null;
    const move = async (x, y) => { at = [Math.round(x * CELL), Math.round(y * CELL)]; await page.mouse.move(...at); for (let n = 0; n < 60; n += 1) { const p = await inside(() => self.__now().pointer); if (p !== null && Math.abs(p.x - at[0] / CELL) < 1.01 && Math.abs(p.y - at[1] / CELL) < 1.01) return; await sleep(15); } log('  (the pointer did not come over)'); };
    const grab = async () => Buffer.from(await page.evaluate(([w, h]) => { const c = document.createElement('canvas'); [c.width, c.height] = [w, h]; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.drawImage(document.querySelector('.backdrop-canvas'), 0, 0); const d = g.getImageData(0, 0, w, h).data; let s = ''; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192)); return btoa(s); }, [W, H]), 'base64');
    let roll = 0, cut = '';
    const LY = (n) => (n >= 1e9 ? `${Number((n / 1e9).toPrecision(2))} billion ly` : n >= 1e6 ? `${Number((n / 1e6).toPrecision(2))} million ly` : `${Math.round(n)} ly`);
    /** Which stretch one is in, and how far off (or how wide the picture is). */
    const where = async (now) => {
      const { map, sky, web, out: o } = now;
      if (part === 'in') return [web?.view === 'shape' ? 'the whole web' : web?.view === 'web' ? 'web behind web' : web?.view === 'room' ? 'in the web' : `web: ${web?.view}`, web?.across > 0 ? `${LY(web.across)} wide` : `${(web?.size ?? 0).toFixed(2)} of the box`];
      if ((part === 'out' || part === 'last') && o !== null && o.k > 0) return [o.view === 'shape' ? 'the whole web' : 'past the map', `${Math.exp(o.k).toFixed(2)} maps wide`];
      if (!(await inGalaxy())) return [map.z < 1.5 ? 'the map' : map.z < 16 ? 'into a rope' : 'to a galaxy', map.z < 1 ? 'the whole map' : `${LY(93e9 / map.z)} wide`];
      const v = sky?.visit;
      if (v === null || v === undefined) return ['in a galaxy', ''];
      if (sky.away !== null) { const up = (sky.away - 1) * 6371; return [up > 400 ? 'the ball' : up > 12 ? 'the clouds' : up > 0.1 ? 'the country' : 'the bank', up > 10 ? `${Math.round(up)} km up` : up > 0.1 ? `${up.toFixed(1)} km up` : `${(up * 1000).toFixed(1)} m up`]; }
      if (v.planet >= 0 && sky.size > 0.5) return [sky.size > 20 ? 'the ball' : 'its worlds', `${(sky.focal / sky.size).toFixed(1)} radii off`];
      if (v.planet >= 0) return ['its worlds', 'its world not yet a cell'];
      return [v.shown > 40 ? 'among the arms' : v.shown > 4 ? 'its suns' : v.shown > 1.05 ? 'one sun' : 'its worlds', `${v.shown.toFixed(2)} x the system off`];
    };
    const still = async (leg) => {
      if ((await page.evaluate(() => document.documentElement.getAttribute('data-site-hidden'))) !== 'on') { await hide(); }
      const now = await look(), [stretch, far] = await where(now), px = await grab(), twice = stills.filter((s) => s.roll === roll).length, file = `${part}-${String(roll).padStart(3, '0')}${twice > 0 ? 'abc'[twice - 1] : ''}.webp`;
      await sharp(px, { raw: { width: W, height: H, channels: 4 } }).webp({ lossless: true }).toFile(path.join(out, file));
      stills.push({ file, part, leg, roll, stretch, far, cut, late, on, steps: took?.[0], ms: took?.[1], now: { ...now, sky: now.sky && { ...now.sky, tick: undefined } } });
      cut = '';
      log(`${file} ${stretch} | ${far} | ${took?.[0]} steps, ${took?.[1]} ms`);
      save();
      if (Date.now() - started > LIMIT) throw new Over(`stopped at its time, ${LIMIT / 60000} minutes, at "${stretch}", ${far}`);
    };
    /** One roll, and the sky let go till it has gone all its step and rests. */
    const wheel = async (sense) => {
      await page.mouse.wheel(0, sense === 'in' ? -100 : 100);
      roll += 1;
      for (let n = 0; n < 200 && (await inside(() => self.__now().rolls)) === 0; n += 1) await sleep(15);
      await go();
    };
    const point = async (to) => { if (to && Number.isFinite(to.x) && Number.isFinite(to.y) && (to.ahead === undefined || to.ahead > 0) && to.x > 3 && to.x < W - 3 && to.y > 3 && to.y < H - 3) { await move(to.x + 0.5, to.y + 0.5); return true; } return false; };
    const save_way = () => { fs.writeFileSync(WAY, JSON.stringify(way, null, 2) + '\n'); log('way.json written'); };
    await move(W / 2, H / 2);
    // (All that comes to the page once, its bars gone, its windows told: before the first step.)
    await sleep(3000);
    const word = { in: 'journey-on', under: 'under-on' }[part] ?? 'journey-out-on';
    for (let n = 0; n < 200 && !(await inside((w) => self.__now().said.includes(w), word)); n += 1) await sleep(100);
    if (!(await inside((w) => self.__now().said.includes(w), word))) throw new Error(`the page never said "${word}" to its sky`);
    for (let n = 0, calm = 0; n < 200 && calm < 5; n += 1) { calm = (await inside(() => self.__now().busy.length + self.__now().coming)) === 0 ? calm + 1 : 0; await sleep(100); }
    await go({ least: 90 });

    if (part === 'in') {
      if ((await look()).web === null) { for (let n = 0; n < 60 && (await look()).web === null; n += 1) { await sleep(500); await go({ least: 60 }); } }
      if ((await look()).web === null) throw new Error('the web never came');
      if (way.aim) await inside(([p, c]) => { self.__aim = p; self.__choose = c; }, [way.aim, choose]);
      await go({ least: 5 });
      await still('in');
      const rolls = way.rolls?.in;
      for (let n = 0, same = 0; n < most && (rolls === undefined || choose ? same < 3 : n < rolls); n += 1) {
        const { web: was } = await look();
        await (async () => (was.aim && (await point(was.aim))) || move(W / 2, H / 2))();
        await wheel('in');
        await still('in');
        same = (await look()).web.size > was.size * 0.97 ? same + 1 : 0;
      }
      if (choose) { way.aim = (await look()).web.to.map((v) => Math.round(v * 1e7) / 1e7); if (most === 999) way.rolls = { ...way.rolls, in: roll }; save_way(); }
      why = 'as deep as the web goes';
    } else if (part === 'out' || part === 'last') {
      for (let n = 0; n < 6 && !((await look()).out?.to > 0); n += 1) await wheel('out');
      if (!((await look()).out?.to > 0)) throw new Error('never went past the map');
      if (part === 'last') {
        // OUT AGAIN, its end: from the map (the still before the first of these) to the whole web, every third roll and the last.
        roll = 1;
        for (let n = 1; n < 40; n += 1) { const { out: o } = await look(), there = o.k >= o.far * 0.995; if (there || roll % 3 === 1) await still('out'); if (there) break; await wheel('out'); }
        why = 'the whole web stands there';
      } else {
        for (let n = 0; n < 30; n += 1) { const { out: o } = await look(); if (o.k >= o.far * 0.995) break; await wheel('out'); }
        roll = 0;
        await still('in');
        for (let n = 0; n < Math.min(most, 40); n += 1) { await wheel('in'); await still('in'); const { out: o } = await look(); if (o.k <= 0 && o.to <= 0) break; }
        why = 'back at the map';
      }
    } else {
      await go({ least: 60 });
      if (way.went === null) {
        await inside(() => { self.__askDots = true; });
        await go({ least: 5 });
        const { wants } = way, dots = await inside(() => self.__dots), f = way.minute / 60;
        const could = dots.filter((d) => d.kind === wants.kind && wants.stage.includes(d.stage) && d.swallow > f + 0.12 && d.x > 60 && d.x < W - 60 && d.y > 40 && d.y < H - 40).sort((a, b) => Math.hypot(a.x - W / 2, a.y - H / 2) - Math.hypot(b.x - W / 2, b.y - H / 2));
        log(`galaxies: ${dots.length}, ${could.length} would do`, JSON.stringify(could[0]));
        if (could.length === 0) throw new Error('no such galaxy');
        way.went = { u: (await look()).map.u, n: (await look()).map.n, galaxy: could[Number(arg('--galaxy', 0))].i };
      } else { const { map } = await look(); if (map.u !== way.went.u || map.n !== way.went.n) throw new Error(`another universe: ${map.u} ${map.n}`); }
      await inside((i) => { self.__want = i; }, way.went.galaxy);
      await go({ least: 2 });
      await still('down');
      let rolled = 0;
      for (; rolled < Math.min(most, 80) && !(await inGalaxy()); rolled += 1) { await point((await look()).map); await wheel('in'); await still('down'); }
      if (!(await inGalaxy())) throw new Error(rolled >= most ? 'as many rolls as asked' : 'the wheel never went in');
      if (way.went.sun === undefined) {
        await inside(() => { self.__askSuns = true; });
        await go({ least: 5 });
        const suns = await inside(() => self.__suns), { wants } = way;
        const list = suns.filter((s) => !s.gone && s.alone && s.state === 'shining' && s.ahead > 0 && s.x > 30 && s.x < W - 30 && s.y > 15 && s.y < H - 15 && s.worlds.some((w) => wants.worlds.includes(w))).sort((a, b) => Math.hypot(a.x - W / 2, a.y - H / 2) - Math.hypot(b.x - W / 2, b.y - H / 2));
        log(`suns ${suns.length}, shining ${suns.filter((s) => s.state === 'shining').length}, would do ${list.length}`, JSON.stringify(list[0]));
        if (list.length === 0) throw new Error('no such sun: another --galaxy');
        const s = list[0];
        Object.assign(way.went, { sun: s.k, sunName: s.name, world: s.worlds.findIndex((w) => wants.worlds.includes(w)), landing: "the land's own prepared one (public/land/)" });
        fs.writeFileSync(WAY, JSON.stringify(way, null, 2) + '\n');
      }
      const { sun, world } = way.went;
      await inside(([k, p]) => { self.__wantSun = k; self.__wantWorld = p; }, [sun, world]);
      await go({ least: 2 });
      let same = 0, was = null, opened = false;

      for (let n = 0; n < most && same < 4; n += 1) {
        const { sky } = await look(), v = sky?.visit;
        // Where the pointer is: on the sun till one is in its system, then on its world; followed, it is let be.
        if (!opened) { if (v === null || v === undefined || v.system !== sun || v.shown > 3) await point(sky?.sun); else if (v.planet !== world) await point(sky?.world); else await move(W / 2, H / 2); }
        await wheel('in');
        let now = await look();
        if (now.opened && !opened) { opened = true; cut = 'CUT'; }
        await still('down');
        now = await look();
        const a = now.sky?.away ?? now.sky?.visit?.shown;
        same = was !== null && a > was * 0.9999999 ? same + 1 : 0;
        was = a;
      }
      log('at the end of the way down');
      let shownWas = true;
      for (let n = 1; n < 260; n += 1) {
        await wheel('out');
        const now = await look(), galaxy = await inGalaxy();
        const land = now.sky?.away !== null && galaxy;
        if (shownWas && !land && opened) cut = 'CUT';
        if (n % 3 === 0 || cut !== '') await still('out');
        shownWas = land;
        if (!galaxy && now.map.to < 1.01) break;
      }
      await still('out');
      why = 'out at the whole map again';
    }
  } catch (e) { why = e.message.split('\n')[0]; if (!(e instanceof Over)) errors.push(`the ride: ${e.stack.slice(0, 500)}`); }
  const failed = await Promise.race([browser?.contexts()[0]?.pages()[0]?.evaluate(() => window.__failed ?? null).catch(() => null), sleep(4000)]);
  if (failed) errors.push(`the sky's thread failed: ${failed}`);
  over();
  await Promise.race([browser?.close(), sleep(5000)]);
  site.kill();
  save();
  log(`${stills.length} stills; ${why}; ${errors.length} errors`);
  for (const e of [...new Set(errors)].slice(0, 6)) log('  ', e.slice(0, 300));
  process.exit(0);
}
if (process.argv.includes('--build')) build(); else ride(arg('--part', 'in'));
