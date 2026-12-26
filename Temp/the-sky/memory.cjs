/**
 * How large the page grows (feedback of 25 December, 17:39Z): the plain built page, a running clock, one tab, by the wheel to the same galaxy, sun and world as THE SKY's ride, in and out twice. At each place, after a full clearing-up:
 * the page's own heap, every worker's, and the whole tab's memory from outside (`/proc`: kernels and pictures don't show in a heap).
 *   node Temp/the-sky/memory.cjs build <throwaway copy>
 *   node Temp/the-sky/memory.cjs serve <copy> <port>
 *   node Temp/the-sky/memory.cjs run <port> <out.json> [--on arms,near] [--turns 2] [--rest 130]        (--rest: so many seconds after one has left it is asked once more: what is let go)
 * One build: `ARMS`, `POSTS` and `NEAR_WAYS` are off in it by a mark the run turns on in what it hands its browser. `build` CHANGES the copy it is given.
 */
const { spawnSync, spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const [what, ...rest] = process.argv.slice(2);
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next'), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const text = fs.readFileSync(path.join(__dirname, 'ways-ride.cjs'), 'utf8');
/** Every switch has a mark, so that one build has every combination of them in it. */
const MARKS = Object.fromEntries(['near', 'arms', 'gas', 'worlds', 'torn', 'map', 'cloud'].map((k) => [k, `${k}markoff0`]));
const S = 'app/lib/backdrops/starfieldplus/', C = 'app/lib/backdrops/cyclical/';
const SWITCHES = { near: [[`${S}near-ways.ts`, '  on: ']], arms: [[`${S}arms.ts`, 'ARMS = { on: '], [`${S}posts.ts`, 'POSTS = { on: ']], gas: [[`${S}gas/way.ts`, 'GAS_WAY = { on: ']], worlds: [[`${S}true-worlds.ts`, '  on: ']], torn: [[`${C}torn.ts`, '  on: ']], map: [[`${S}posts.ts`, 'GALAXY_MAP = { on: ']], cloud: [[`${S}nebula/live.ts`, 'near: '], [`${S}nebula/live.ts`, 'inside: '], [`${S}nebula/live.ts`, 'dark: '], [`${C}road.ts`, 'CLOUD_ROAD = { on: ']] };
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';

/** What each hand has of the picture, for `stretch.cjs`. */
const ANY = '// eslint-disable-next-line @typescript-eslint/no-explicit-any\n    ';
const PROBES = [
  [`${S}draw-last.ts`, '  const banded = stepSkyBand(f);\n', `  const banded = stepSkyBand(f);\n  ${ANY}(globalThis as any).__seam = { band: banded, blooming, seam: bandNow.seam, hearth: f.hearth, r: state.portrait?.radius, y: f.gcam.y, down: f.gcam.fy, along: farNow.along };\n`],
];
function build(copy) {
  if (!fs.statSync(path.join(copy, '.git')).isFile()) throw new Error('give it a throwaway git worktree, not the repo itself');
  process.chdir(copy);
  for (const [k, list] of Object.entries(SWITCHES)) for (const [f, name] of list) {
    if (!fs.existsSync(f)) continue;
    const at = fs.readFileSync(f, 'utf8'), from = [`${name}false as boolean`, `${name}false`].find((s) => at.split(s).length === 2);
    // (A tree without this lane, or one that has the file but not yet the switch.)
    if (from === undefined) { console.log(`no switch ${k} in ${f}`); continue; }
    fs.writeFileSync(f, at.replace(from, () => `${name}String(performance).startsWith('${MARKS[k]}') as boolean`));
  }
  for (const [f, from, to] of PROBES) if (fs.existsSync(f) && fs.readFileSync(f, 'utf8').split(from).length === 2) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(from, () => to));
  // THE WAYS' own probe, word for word: where the galaxy, its suns and its worlds stand.
  const taken = /import \{[^}]*\} from '\.\/hearth-live';/.exec(fs.readFileSync(`${S}draw-behind.ts`, 'utf8'))[0];
  const probe = text.slice(text.indexOf("const LIB = 'app/lib/backdrops/';"), text.indexOf('const env = {')).replaceAll("import { hearthNow } from './hearth-live';", () => taken);
  new Function('fs', 'require', probe)(fs, require);
  fs.rmSync('.next', { recursive: true, force: true });
  const fonts = path.resolve('Temp/google-fonts.cjs');
  const r = spawnSync(process.execPath, [next, 'build'], { env: { ...env, ...(fs.existsSync(fonts) ? { NEXT_FONT_GOOGLE_MOCKED_RESPONSES: fonts } : {}) }, encoding: 'utf8', maxBuffer: 1e9 });
  if (r.status !== 0) { console.log((r.stdout + r.stderr).slice(-5000)); process.exit(1); }
  console.log('built', copy);
}

/** The site as it was built, but with the marks of the switches wanted on set true in every script that goes by. */
function door(from, on) {
  return new Promise((ready) => {
    const seen = {};
    const s = http.createServer((q, a) => {
      const up = http.request({ host: '127.0.0.1', port: from, path: q.url, method: q.method, headers: { ...q.headers, 'accept-encoding': 'identity' } }, (r) => {
        if (!/\.js(\?|$)/.test(q.url)) { a.writeHead(r.statusCode, r.headers); r.pipe(a); return; }
        const parts = [];
        r.on('data', (d) => parts.push(d)).on('end', () => {
          let t = Buffer.concat(parts).toString('utf8');
          for (const k of on) if (t.includes(MARKS[k])) { seen[k] = (seen[k] ?? 0) + 1; t = t.replaceAll(MARKS[k], '[object P'); }
          const headers = { ...r.headers }; delete headers['content-length']; delete headers['transfer-encoding'];
          a.writeHead(r.statusCode, headers); a.end(t);
        });
      });
      up.on('error', () => a.destroy());
      q.pipe(up);
    });
    s.listen(0, '127.0.0.1', () => ready({ port: s.address().port, seen, close: () => s.close() }));
  });
}

/** Every thread of the tab, by the browser's own port. */
async function threads(port) {
  const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(pages.find((p) => p.type === 'page' && p.url.includes('/forum')).webSocketDebuggerUrl);
  await new Promise((go) => { ws.onopen = go; });
  const wait = new Map(), all = new Map([['', 'page']]);
  let n = 0;
  const say = (method, params = {}, sessionId = undefined) => new Promise((go, no) => { n += 1; wait.set(n, [go, no]); ws.send(JSON.stringify({ id: n, method, params, ...(sessionId ? { sessionId } : {}) })); });
  const more = (id) => say('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }, id).catch(() => {});
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id !== undefined) { const w = wait.get(m.id); wait.delete(m.id); if (m.error) w?.[1](new Error(m.error.message)); else w?.[0](m.result); return; }
    if (m.method === 'Target.attachedToTarget') { all.set(m.params.sessionId, m.params.targetInfo.type); void more(m.params.sessionId); }
    if (m.method === 'Target.detachedFromTarget') all.delete(m.params.sessionId);
  };
  await more('');
  await sleep(1500);
  const soon = (p) => Promise.race([p, sleep(40_000).then(() => { throw new Error('no answer'); })]);
  return async () => {
    const list = [];
    for (const [id, type] of all) {
      try {
        for (let k = 0; k < 2; k += 1) await soon(say('HeapProfiler.collectGarbage', {}, id));
        const h = await soon(say('Runtime.getHeapUsage', {}, id));
        list.push({ type, heap: h.usedSize / 2 ** 20, lists: (h.backingStorageSize ?? 0) / 2 ** 20 });
      } catch (e) { list.push({ type, error: e.message }); }
    }
    return list;
  };
}

/** The browser's processes from outside, in MB: what each holds alone (`own`) and all it has in memory (`rss`). */
function outside(root) {
  const kids = {};
  for (const line of execFileSync('ps', ['-eo', 'pid,ppid'], { encoding: 'utf8' }).split('\n').slice(1)) { const [p, q] = line.trim().split(/\s+/).map(Number); if (p) (kids[q] ??= []).push(p); }
  const list = [];
  const go = (p) => { list.push(p); for (const k of kids[p] ?? []) go(k); };
  go(root);
  const got = { tab: 0, tabRss: 0, gpu: 0 };
  for (const p of list) {
    try {
      const cmd = fs.readFileSync(`/proc/${p}/cmdline`, 'utf8'), type = /--type=([\w-]+)/.exec(cmd)?.[1] ?? 'browser';
      if (type !== 'renderer' && type !== 'gpu-process') continue;
      const m = fs.readFileSync(`/proc/${p}/smaps_rollup`, 'utf8'), kb = (k) => Number(new RegExp(`^${k}:\\s+(\\d+)`, 'm').exec(m)?.[1] ?? 0) / 1024;
      const own = kb('Private_Clean') + kb('Private_Dirty');
      if (type === 'gpu-process') got.gpu += own; else if (own > got.tab) { got.tab = own; got.tabRss = kb('Rss'); }
    } catch { /* gone in this moment */ }
  }
  return got;
}

/** The page, opened as the ride opens it, with those switches on: hands to look, roll and point with. */
async function openPage(site, on, F = 0.4) {
  const by = await door(site, on);
  const { chromium } = require('playwright-core');
  const [CELL, W, H, MINUTES, CYCLE] = [4, 600, 323, 180, 253];
  const dbg = 9300 + (process.pid % 600);
  const server = await chromium.launchServer({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', `--remote-debugging-port=${dbg}`] });
  const browser = await chromium.connect(server.wsEndpoint());
  const root = server.process().pid;
  const context = await browser.newContext({ viewport: { width: W * CELL, height: H * CELL } });
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
  const ms = Date.UTC(2026, 11, 5) + (CYCLE + F) * MINUTES * 60_000 - Date.now();
  await context.addInitScript(shift, ms);
  // THE WAYS' own opening of the page, word for word, with the theme's ground on.
  const from = text.indexOf('  await context.addInitScript((minutes) => {'), to = text.indexOf('  await context.route(/supabase');
  const opening = text.slice(from, to).replace("'signal');", "'signal'); localStorage.setItem('debaser.backdrop.apply-theme.v1', 'on');");
  await new Function('context', 'MINUTES', `return (async () => {${opening}})()`)(context, MINUTES);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('crash', () => errors.push('THE TAB WAS ENDED'));
  page.on('worker', (w) => { w.evaluate(shift, ms).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})); });
  await page.goto(`http://localhost:${by.port}/forum`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await sleep(7000);
  let thread = null;
  for (let n = 0; n < 60 && thread === null; n += 1) { for (const w of page.workers()) if (await w.evaluate(() => self.__map !== undefined).catch(() => false)) thread = w; if (thread === null) await sleep(500); }
  if (thread === null) throw new Error('the sky was not found');
  const heaps = await threads(dbg);
  const inside = (fn, given) => thread.evaluate(fn, given);
  const look = () => inside(() => ({ map: self.__map ?? null, sky: self.__sky ?? null }));
  const inGalaxy = () => page.evaluate(() => document.querySelector('[data-cyclical-galaxy]') !== null);
  const act = (name) => page.evaluate((n) => window.__thread.postMessage({ type: 'action', name: n }), name);
  const settle = async (most = 2600) => {
    const t = Date.now();
    await sleep(220);
    while (Date.now() - t < most) {
      const { map, sky } = await look(), v = sky?.visit;
      if ((await inGalaxy()) ? v === null || v === undefined || (Math.abs(Math.log(v.shown / v.zoom)) < 0.02 && v.arrive >= 1) : map === null || Math.abs(Math.log(map.z / map.to)) < 0.02) break;
      await sleep(90);
    }
  };
  const roll = async (way) => { await page.mouse.wheel(0, way === 'in' ? -100 : 100); await settle(); };
  const point = async (at) => { if (at && Number.isFinite(at.x) && Number.isFinite(at.y) && (at.ahead === undefined || at.ahead > 0) && at.x > 3 && at.x < W - 3 && at.y > 3 && at.y < H - 3) { await page.mouse.move(at.x * CELL + 2, at.y * CELL + 2); return true; } return false; };
  const shut = async () => { await browser.close(); await server.close(); by.close(); };
  return { page, by, errors, root, heaps, inside, look, inGalaxy, act, settle, roll, point, shut, CELL, W, H };
}
async function run(site, out) {
  const on = arg('--on', '').split(',').filter(Boolean);
  const { page, by, errors, root, heaps, inside, look, inGalaxy, act, settle, roll, point, shut, W, H } = await openPage(site, on);
  const rows = [];
  let most = 0;
  const watch = setInterval(() => { most = Math.max(most, outside(root).tab); }, 1000);
  const place = async (name, turn) => {
    await sleep(12_000);
    const list = await heaps();
    await sleep(3000);
    const o = outside(root), { sky } = await look(), sum = (k, page) => list.filter((t) => (t.type === 'page') === page).reduce((a, t) => a + (t[k] ?? 0), 0);
    const row = { place: name, turn, page: sum('heap', true) + sum('lists', true), workers: sum('heap', false) + sum('lists', false), ...o, most, visit: (await inGalaxy()) ? sky?.visit : undefined, threads: list };
    most = 0;
    rows.push(row);
    console.log(`${on.join('+') || 'off'} | ${turn} ${name} | page ${row.page.toFixed(0)} | ${list.length - 1} workers ${row.workers.toFixed(0)} | tab ${o.tab.toFixed(0)} (most since the last ${row.most.toFixed(0)}) | graphics ${o.gpu.toFixed(0)} | ${JSON.stringify(row.visit ?? null)}`);
    fs.writeFileSync(out, JSON.stringify({ on, seen: by.seen, errors, rows }, null, 1));
  };
  await page.mouse.move(W * 2, H * 2);
  await inside(() => { self.__askDots = true; });
  for (let n = 0; n < 40 && (await inside(() => self.__dots === undefined)); n += 1) await sleep(500);
  const dots = await inside(() => self.__dots ?? []);
  const want = dots.find((d) => d.i === 10357);
  console.log('gone for', JSON.stringify(want), 'marks met', JSON.stringify(by.seen));
  if (want === undefined) throw new Error('galaxy 10357 is not on the map');
  await inside((i) => { self.__want = i; }, want.i);
  await sleep(300);
  await place('the map', 0);
  for (let turn = 1; turn <= Number(arg('--turns', 2)); turn += 1) {
    let doorAt = 0;
    for (let n = 0; n < 90 && !(await inGalaxy()); n += 1) { await point((await look()).map); await roll('in'); doorAt += 1; }
    if (!(await inGalaxy())) throw new Error('the wheel never went in');
    console.log('in at roll', doorAt);
    await place('the galaxy whole', turn);
    await inside(() => { self.__wantSun = 161; self.__wantWorld = 0; });
    const toSun = async (rolls) => {
      for (let n = 0; n < rolls; n += 1) {
        const v = (await look()).sky?.visit;
        if (v && v.system === 161 && v.shown < 1.05) return true;
        if (!v || v.system !== 161 || v.shown > 3) await point((await look()).sky?.sun);
        await roll('in');
      }
      return false;
    };
    await toSun(10);
    await place('among its arms', turn);
    if (!(await toSun(90))) console.log('not at the sun');
    await place('at its sun', turn);
    for (let n = 0; n < 16 && (await look()).sky?.visit?.planet !== 0; n += 1) { if (!(await point((await look()).sky?.world))) break; await roll('in'); }
    for (let n = 0; n < 9 && !((await look()).sky?.visit?.planet >= 0); n += 1) { await act('follow'); await sleep(3500); await settle(9000); }
    await place('at a world', turn);
    let outAt = 0;
    for (let n = 0; n < 200 && (await inGalaxy()); n += 1) { await roll('out'); outAt += 1; }
    console.log('out after', outAt);
    for (let n = 0; n < 40; n += 1) { const { map } = await look(); if ((await inGalaxy()) || map.to < 0.39) break; await roll('out'); }
    await place('the map', turn);
    if (Number(arg('--rest', 0)) > 0) { await sleep(Number(arg('--rest', 0)) * 1000); await place(`the map, ${arg('--rest', 0)} s after`, turn); }
  }
  clearInterval(watch);
  for (const e of errors) console.log('the page said:', e.slice(0, 300));
  await shut();
  console.log('ok');
  process.exit(0);
}

module.exports = { openPage, sleep };
if (require.main !== module) { /* asked for its hands alone */ }
else if (what === 'build') build(path.resolve(rest[0]));
else if (what === 'serve') { process.chdir(path.resolve(rest[0])); spawn(process.execPath, [next, 'start', '-p', rest[1]], { env, stdio: 'ignore' }); }
else if (what === 'run') run(Number(rest[0]), path.resolve(rest[1])).catch((e) => { console.log('RED', e.stack); process.exit(1); });
else throw new Error('build, serve or run');
