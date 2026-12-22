#!/usr/bin/env node
/*
 * IS OMEGA FAST ENOUGH? (Luke, 2026-12-22, of the laptop: "its pretty much on the lower end of what id expect to run the sim
 * anyway, even if it needs to go up to 6px to run it well"). The laptop is the judge, never SERVER.
 *
 *   node scripts/omega-fast-enough.cjs [sha]          from SERVER: that commit's sky (HEAD if none), measured on the laptop
 *       --sizes 4,5,6    DOT SIZE (pixels a dot)      --places web,galaxy,star,world,ground
 *       --screen 1920x1080   the window it draws for  --frames 240
 *       --browser        in headless Edge there instead of pure Node: says how much the browser adds
 *       --control        the same code against itself, in turns: how steady the laptop is right now
 *
 * Five places (the web at its widest, a galaxy, a star close up, a world from orbit, the ground) at each DOT SIZE with DETAIL
 * AUTO, each in a fresh process: AUTO is first given time to settle, then the frames are timed (one step and one picture each,
 * in pure Node: no browser, no graphics card; a browser adds the drawing to the screen on top). Says the middle frame and the
 * slow frame (1 in 20 is slower) in ms, and the DETAIL AUTO ended on. It reads, it judges nothing red.
 *
 * On the laptop it takes the worker's slot ALONE (worker-slots.cjs: never beside a lane job, only while plugged in, not with
 * worker.off) and waits its turn. It sends a copy of app/lib and this file, and deletes them afterwards. An unpushed commit
 * works too. It deletes only the one folder its run made. Only for this question: an OLD AGAINST NEW comparison goes through heavy-step --old-new.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync, execFileSync } = require('node:child_process');

const HOST = 'laptop';
const LAPTOP = 'C:\\debaser-worker';
const PLACES = ['web', 'galaxy', 'star', 'world', 'ground'];
const MORE = ['heart', 'handover']; // asked for by name: the court round a giant hole, and the fall from the web into a galaxy
const NAMES = { web: 'the web at its widest', galaxy: 'a galaxy', star: 'a star close up', world: 'a world from orbit', ground: 'the ground', heart: 'the court round a giant hole', handover: 'the fall into a galaxy' };

const argv = process.argv.slice(2);
const opt = (name, or) => { const i = argv.indexOf(name); return i < 0 ? or : argv.splice(i, 2)[1]; };
const one = opt('--one', null);
const inBrowser = argv.includes('--browser');
const control = argv.includes('--control');
const here = opt('--here', null);
const sizes = opt('--sizes', '4,5,6').split(',').map(Number).filter((n) => n >= 2 && n <= 6);
const places = opt('--places', PLACES.join(',')).split(',').filter((p) => PLACES.includes(p) || MORE.includes(p));
const detail = opt('--detail', 'auto');
const screen = opt('--screen', '1920x1080');
const frames = Math.max(40, Math.min(2000, Number(opt('--frames', 240)) || 240));

/**
 * The engine's clock. While a place is set up it moves 16 ms a frame, so a fall or a flight finishes in as many frames as on
 * a screen, however fast they run; for the timing it is the real clock (carrying on from where the set-up one stood).
 */
function makeClock() {
  const real = globalThis.performance;
  let t = 1000;
  let from = null;
  return { now: () => (from === null ? (t += 0.001) : t + real.now() - from), tick: () => { t += 16; }, go: () => { from = real.now(); }, mark() {}, measure() {} };
}

/** A loader of that tree's TypeScript (Node). */
function nodeLoader(root) {
  const ts = require('typescript');
  const lib = path.join(root, 'app', 'lib');
  const cache = new Map();
  const clock = makeClock();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => {
      if (!spec.startsWith('.')) return require(spec);
      const base = path.resolve(path.dirname(file), spec);
      for (const f of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return load(f);
      throw new Error(`cannot resolve ${spec} from ${file}`);
    };
    new Function('module', 'exports', 'require', 'performance', `${js}\n//# sourceURL=${file.replace(/\\/g, '/')}`)(mod, mod.exports, req, clock);
    return mod.exports;
  };
  const L = (rel) => load(path.join(lib, 'backdrops', ...rel.split('/')));
  L.clock = clock;
  return L;
}

/**
 * The place itself, set up and timed. Used in Node and, turned into text, in the browser: so it names nothing outside itself.
 * L loads a module of app/lib/backdrops; shown(pixels, w, h) puts a picture on the screen (the browser), or nothing (Node).
 */
async function play(L, place, size, screen, frames, shown, detail = 'auto') {
  let seed = 7;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const E = L('engine.ts');
  const K = L('knobs.ts');
  const C = L('cyclical/cycle.ts');
  const S = L('cyclical/sim.ts');
  const O = L('cyclical/dive.ts');
  const P = L('starfieldplus/sim.ts');
  const def = L('cyclical/def.ts').CYCLICAL_DEF;
  const engine = O.omegaEngine;
  const [sw, sh] = screen.split('x').map(Number);
  const w = Math.ceil(sw / size);
  const h = Math.ceil(sh / size);
  let frame = 0;
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round(0.3 * 3_600_000) + frame * 16;
  S.AUTO.on = false;
  const v = K.parseValues(def, { cell: size, detail });
  const env = { w, h, pointer: { x: w >> 1, y: h >> 1, down: false }, solids: [], random: Math.random, ground: 0 };
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const pixels = new Uint32Array(w * h);
  const state = engine.init(env, v);
  const draw = () => { frame += 1; L.clock.tick(); engine.step(state, v, env); engine.render(state, v, pixels, palette, env); };
  const skip = (n) => { for (let k = 0; k < n; k += 1) { frame += 1; L.clock.tick(); engine.step(state, v, env); } };
  const sky = () => state.galaxy ?? state;
  const act = (a) => engine.action(state, a, v, env);
  draw();
  if (place === 'handover') {
    // Every frame of the fall, from the roll that starts it until thirty frames inside the galaxy.
    const m0 = state.cosmos.cycle.matter;
    let d0 = -1;
    for (let i = Math.floor(m0.n / 5); i < m0.n && d0 < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1) d0 = i;
    S.centreOnDot(state.cosmos, d0, S.ZOOM.most);
    for (let n = 0; n < 30; n += 1) draw();
    L.clock.go();
    act('wheel-in');
    const fell = [];
    let inside = 0;
    for (let n = 0; n < 600 && inside < 30; n += 1) {
      const a = performance.now();
      draw();
      if (shown) shown(pixels, w, h);
      fell.push(performance.now() - a);
      if (state.rung === 'galaxy') inside += 1;
      if (shown) await new Promise((done) => requestAnimationFrame(done));
    }
    if (inside < 30) throw new Error('never reached the galaxy');
    fell.sort((a, b) => a - b);
    let seen = 0;
    for (const c of pixels) if ((c & 0xffffff) !== 0) seen += 1;
    return { place, size, w, h, fps: 1000 / fell[fell.length >> 1], mid: fell[fell.length >> 1], slow: fell[Math.min(fell.length - 1, Math.floor(fell.length * 0.95))], n: fell.length, detail: detail.toUpperCase(), lit: seen };
  }
  if (place !== 'web') {
    // Into HOME's kind of galaxy: the first dot with matter past the first fifth, as the split's proof does.
    skip(1);
    const m = state.cosmos.cycle.matter;
    let dot = -1;
    for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1) dot = i;
    S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
    act('wheel-in');
    for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) skip(1);
    if (state.rung !== 'galaxy') throw new Error('never reached the galaxy');
    const gv = O.galaxyValues(state, v);
    skip(60);
    if (place === 'heart') {
      act(L('cyclical/structure.ts').TO_HEART);
      if (!sky().visit?.heart) P.goToHeart(sky(), 0, gv);
      skip(200);
    } else if (place !== 'galaxy') {
      const g = sky();
      const rocky = (s) => s.planets.findIndex((q) => q.radius <= 0.36 && q.moons.length > 0);
      const want = place === 'star' ? () => true : (s) => rocky(s) >= 0;
      let best = -1;
      g.systems.slice(0, 200).forEach((s, k) => { if (want(s) && (best < 0 || Math.hypot(s.x, s.y, s.z) < Math.hypot(g.systems[best].x, g.systems[best].y, g.systems[best].z))) best = k; });
      if (best < 0) throw new Error('no such system');
      if (place === 'star') P.goTo(g, best, gv); else P.goTo(g, best, gv, rocky(g.systems[best]));
      skip(330);
      const down = place === 'star' ? 60 : place === 'ground' ? 54 : 0;
      for (let k = 0; k < down; k += 1) { act('zoom-in'); if (k % 4 === 3) { for (let n = 0; n < 6; n += 1) draw(); } else skip(6); }
    }
  }
  for (let n = 0; n < 6; n += 1) draw();
  L.clock.go();
  // AUTO settles: at least three of its 5-second windows (HIGH to MEDIUM to LOW takes two) and 30 frames.
  S.AUTO.on = detail === 'auto';
  S.resetAuto?.();
  // In the browser each frame waits for the screen (requestAnimationFrame), as the page does.
  const next = () => (shown ? new Promise((done) => requestAnimationFrame(done)) : null);
  const frameNow = () => { draw(); if (shown) shown(pixels, w, h); };
  const t0 = performance.now();
  let warm = 0;
  while (warm < 30 || (performance.now() - t0 < (detail === 'auto' ? 17_000 : 3_000) && warm < 4000)) { frameNow(); warm += 1; if (shown) await next(); if (performance.now() - t0 > 90_000) break; }
  const took = [];
  const t1 = performance.now();
  while (took.length < frames && performance.now() - t1 < 45_000) { const a = performance.now(); frameNow(); took.push(performance.now() - a); if (shown) await next(); }
  const fps = (took.length * 1000) / (performance.now() - t1);
  took.sort((a, b) => a - b);
  let lit = 0;
  for (const c of pixels) if ((c & 0xffffff) !== 0) lit += 1;
  const ground = place === 'ground' || place === 'world' ? P.terrainAway?.(sky()) : undefined;
  return { place, size, w, h, fps, mid: took[took.length >> 1], slow: took[Math.min(took.length - 1, Math.floor(took.length * 0.95))], n: took.length, detail: detail === 'auto' ? (['HIGH', 'MEDIUM', 'LOW'][S.AUTO.level] ?? S.AUTO.level) : detail.toUpperCase(), lit, ground: ground ?? undefined };
}

/**
 * The same in a real browser (headless Edge on the laptop): every module of app/lib transpiled into one page, a canvas of
 * one pixel a dot stretched over the window, as the site's own backdrop draws. Each case in a page of its own.
 */
async function browserCases(dir, nodePath, say) {
  const ts = require('typescript');
  const { chromium } = require(require.resolve('playwright-core', { paths: [nodePath] }));
  const mods = {};
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const full = path.join(d, e.name); if (e.isDirectory()) walk(full); else if (/\.tsx?$/.test(e.name)) mods[path.relative(path.join(dir, 'app', 'lib'), full).split(path.sep).join('/')] = ts.transpileModule(fs.readFileSync(full, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React } }).outputText; } };
  walk(path.join(dir, 'app', 'lib'));
  const [sw, sh] = screen.split('x').map(Number);
  fs.writeFileSync(path.join(dir, 'page.html'), '<!doctype html><meta charset="utf-8"><body style="margin:0;background:#000"><canvas id="c" style="image-rendering:pixelated"></canvas></body>');
  fs.writeFileSync(path.join(dir, 'mods.js'), `
    const MODS = ${JSON.stringify(mods)};
    const CACHE = {};
    const clock = (${makeClock.toString()})();
    const posix = (parts) => { const out = []; for (const p of parts) { if (p === '..') out.pop(); else if (p !== '.' && p !== '') out.push(p); } return out.join('/'); };
    const load = (file) => {
      if (CACHE[file]) return CACHE[file].exports;
      const mod = (CACHE[file] = { exports: {} });
      const req = (spec) => { if (!spec.startsWith('.')) throw new Error('not in the page: ' + spec); const base = posix([...file.split('/').slice(0, -1), ...spec.split('/')]); for (const f of [base + '.ts', base + '.tsx', base + '/index.ts', base]) if (f in MODS) return load(f); throw new Error('cannot resolve ' + spec + ' from ' + file); };
      new Function('module', 'exports', 'require', 'performance', MODS[file])(mod, mod.exports, req, clock);
      return mod.exports;
    };
    window.L = (rel) => load('backdrops/' + rel);
    window.L.clock = clock;
    window.play = ${play.toString()};
  `);
  const browser = await chromium.launch({ executablePath: ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((f) => fs.existsSync(f)), headless: true, args: ['--no-first-run', '--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu'] });
  browserNow = browser;
  try {
    for (const place of places) for (const size of sizes) {
      const page = await browser.newPage({ viewport: { width: sw, height: sh } });
      try {
        await page.goto(`file:///${path.join(dir, 'page.html').replace(/\\/g, '/')}`);
        await page.addScriptTag({ path: path.join(dir, 'mods.js') });
        const got = await page.evaluate(async ([place, size, screen, frames]) => {
          const c = document.getElementById('c');
          const [sw, sh] = screen.split('x').map(Number);
          c.width = Math.ceil(sw / size); c.height = Math.ceil(sh / size);
          c.style.width = c.width * size + 'px'; c.style.height = c.height * size + 'px';
          const g = c.getContext('2d');
          let img = null;
          const shown = (pixels, w, h) => { img ??= new ImageData(new Uint8ClampedArray(pixels.buffer), w, h); g.putImageData(img, 0, 0); };
          return window.play(window.L, place, size, screen, frames, shown, 'auto');
        }, [place, size, screen, frames]);
        say(got);
      } catch (e) { console.log(`| ${NAMES[place]} | ${size} | NOT MEASURED in the browser: ${String(e.message).split('\n')[0].slice(0, 160)} | | | | |`); }
      await page.close();
    }
  } finally { await browser.close(); }
}

/*
 * A TIDY-UP DELETES ONLY THE FOLDER ITS OWN RUN MADE, BY ITS FULL NAME, NEVER THE PARENT (the coordinator, 2026-12-22: a
 * recursive delete of the shared speed folder ran while another lane was measuring in it).
 */
const OWN_RUN = /^omega-fast-[a-z0-9]+$/;
function removeOwnRun(dir) {
  if (!OWN_RUN.test(path.win32.basename(dir))) return;
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* left for the next look: only ever this run's own */ }
}

/*
 * NOTHING LEFT BEHIND ON THE LAPTOP (Luke's own machine): stopping the call on SERVER does not stop a program Windows'
 * ssh started there, so this side watches the line itself. When SERVER goes, the case running is ended, the folder deleted.
 */
let running = null;
let browserNow = null;
function goWhenServerGoes(dir) {
  const quit = () => { try { running?.kill(); } catch { /* gone */ } removeOwnRun(dir); process.exit(4); };
  process.stdin.on('end', quit);
  process.stdin.on('error', quit);
  process.stdin.resume();
}
/**
 * ONE CLOCK FOR THE WHOLE TURN: at 40 minutes whatever is running is ended (a case, or the browser), the slot goes back and
 * this run's folder goes. A check between cases was not enough (review, 2026-12-22): a browser pass had no limit at all.
 */
const HOLD_MS = Math.min(Number(process.env.OMEGA_HOLD_MS) || 40 * 60_000, 40 * 60_000);
function endAt40(slots, slot, dir) {
  setTimeout(async () => {
    console.log(`(stopped at ${Math.round(HOLD_MS / 60_000)} minutes: the laptop is shared; ask for fewer places or one size)`);
    try { running?.kill(); } catch { /* gone */ }
    try { await Promise.race([browserNow?.close(), new Promise((r) => setTimeout(r, 5000))]); } catch { /* gone */ }
    try { slots.releaseSlot(slot); } catch { /* it goes stale with this process */ }
    removeOwnRun(dir);
    process.exit(1);
  }, HOLD_MS).unref();
}
/** One case in a process of its own, without blocking the watch above. */
const caseRun = (args) => new Promise((done) => {
  const child = spawn(process.execPath, args, { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
  running = child;
  let stdout = '';
  let stderr = '';
  const limit = setTimeout(() => child.kill(), 6 * 60_000);
  child.stdout.on('data', (d) => (stdout += d));
  child.stderr.on('data', (d) => (stderr += d));
  child.on('close', () => { clearTimeout(limit); running = null; done({ stdout, stderr }); });
});

/** On the laptop: take the worker's slot alone, then every case in a process of its own. */
async function onTheLaptop(dir) {
  if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
  goWhenServerGoes(dir);
  // Loaded afresh at each try: the worker's scripts keep their first battery reading for as long as they are loaded.
  const rules = path.join(LAPTOP, 'worker-slots.cjs');
  const fresh = () => { delete require.cache[require.resolve(rules)]; return require(rules); };
  let slots = fresh();
  const want = { kind: 'speed', group: 'OMEGA-FAST', alone: true, resources: ['here:omega-fast'], needGB: 1 };
  let taken = slots.takeSlot(want, { id: path.basename(dir) });
  const began = Date.now();
  while (!taken.slot) {
    console.log(`waiting for the laptop (${taken.why})`);
    if (Date.now() - began > 40 * 60_000) { console.log('NOT MEASURED: the laptop was not free for 40 minutes'); return 3; }
    await new Promise((r) => setTimeout(r, 60_000));
    slots = fresh();
    taken = slots.takeSlot(want, { id: path.basename(dir) });
  }
  endAt40(slots, taken.slot, dir);
  try {
    execFileSync('tar', ['-xf', 'lib.tar'], { cwd: dir });
    console.log(`${os.cpus()[0].model.trim()}, ${os.cpus().length} threads; window ${screen}; DETAIL AUTO; ms per frame, ${inBrowser ? 'in headless Edge (one step, one picture, put on a canvas)' : 'one step and one picture, pure Node, no browser'}\n`);
    console.log(`| place | DOT SIZE | dots across x down | middle ms | slow ms (1 in 20) | frames a second at the middle | DETAIL it chose |`);
    console.log('|---|---|---|---|---|---|---|');
    let bad = 0;
    const whole = Date.now();
    const row = (got) => console.log(`| ${NAMES[got.place]} | ${got.size} | ${got.w} x ${got.h} | ${got.mid.toFixed(1)} | ${got.slow.toFixed(1)} | ${inBrowser ? got.fps.toFixed(0) : Math.round(1000 / got.mid)} | ${got.detail}${got.lit ? '' : ' (nothing lit: check the place)'} |`);
    if (inBrowser) { await browserCases(dir, process.env.NODE_PATH, row); return 0; }
    if (control) {
      // The same code against itself, in turns: how far apart two runs stand on this machine.
      console.log('\n(CONTROL: each place run 4 times as A and 4 as B, in turns; the columns below are replaced)');
      // The laptop is shared: never held more than 40 minutes. Name the places and the size for a whole answer.
      const began = Date.now();
      for (const place of places) for (const size of sizes) {
        if (Date.now() - began > 40 * 60_000) { console.log('(stopped at 40 minutes: ask for fewer places or one size)'); return 1; }
        const got = { a: [], b: [] };
        for (let n = 0; n < 4; n += 1) for (const which of n % 2 ? ['b', 'a'] : ['a', 'b']) {
          const r = await caseRun(['--max-old-space-size=2500', __filename, '--one', `${place}:${size}`, '--screen', screen, '--frames', String(frames), '--detail', 'high', dir]);
          got[which].push(JSON.parse(r.stdout.trim().split('\n').pop()).mid);
        }
        const med = (v) => [...v].sort((x, y) => x - y)[v.length >> 1];
        console.log(`control ${place} size ${size}: A ${med(got.a).toFixed(2)} ms, B ${med(got.b).toFixed(2)} ms (${((med(got.b) / med(got.a) - 1) * 100).toFixed(1)}%); each round ${got.a.map((x) => x.toFixed(2)).join(' ')} | ${got.b.map((x) => x.toFixed(2)).join(' ')}`);
      }
      return 0;
    }
    for (const place of places) for (const size of sizes) {
      if (Date.now() - whole > 40 * 60_000) { console.log('(stopped at 40 minutes: the laptop is shared)'); return 1; }
      const r = await caseRun(['--max-old-space-size=2500', __filename, '--one', `${place}:${size}`, '--screen', screen, '--frames', String(frames), dir]);
      let got = null;
      try { got = JSON.parse(r.stdout.trim().split('\n').pop()); } catch { /* said below */ }
      if (!got) { bad += 1; console.log(`| ${NAMES[place]} | ${size} | NOT MEASURED: ${String(r.stderr || 'no answer').split('\n').filter((l) => /Error|rror:/.test(l))[0]?.slice(0, 160) || 'it stopped'} | | | | |`); continue; }
      row(got);
    }
    return bad ? 1 : 0;
  } finally {
    slots.releaseSlot(taken.slot);
  }
}

/** From SERVER: send that commit's app/lib and this file, run it there, take them away again. */
async function fromServer(sha) {
  const root = path.join(__dirname, '..');
  const full = execFileSync('git', ['-C', root, 'rev-parse', '--verify', `${sha}^{commit}`], { encoding: 'utf8' }).trim();
  const id = `omega-fast-${Date.now().toString(36)}`;
  const tar = path.join(os.tmpdir(), `${id}.tar`);
  execFileSync('git', ['-C', root, 'archive', '-o', tar, full, 'app/lib']);
  const dir = `${LAPTOP}\\speed\\${id}`;
  const ssh = (cmd, opts) => spawnSync('ssh', ['-o', 'BatchMode=yes', HOST, cmd], { encoding: 'utf8', windowsHide: true, ...opts });
  try {
    if (ssh(`mkdir "${dir}"`, { timeout: 30000 }).status !== 0) { console.log('NOT MEASURED: the laptop does not answer (off, asleep or away). Ask for it to be switched on; SERVER never measures speed.'); return 3; }
    const to = `${HOST}:/${dir.replace(/\\/g, '/')}`;
    for (const [from, name] of [[tar, 'lib.tar'], [__filename, 'omega-fast-enough.cjs']]) if (spawnSync('scp', ['-q', from, `${to}/${name}`], { timeout: 180000, windowsHide: true }).status !== 0) throw new Error(`could not send ${name}`);
    console.log(`commit ${full.slice(0, 8)}, sent to the laptop`);
    const hold = /^\d{4,8}$/.test(process.env.OMEGA_HOLD_MS || '') ? `set "OMEGA_HOLD_MS=${process.env.OMEGA_HOLD_MS}" & ` : ''; // only ever shorter than 40 minutes matters: a test
    // typescript comes from a lane copy already installed there.
    const cmd = `${hold}(for /d %d in (${LAPTOP}\\lane\\*) do @if exist %d\\node_modules\\typescript\\package.json set "NODE_PATH=%d\\node_modules") & cmd /v:on /c node "${dir}\\omega-fast-enough.cjs" --here "${dir}" --sizes ${sizes.join(',')} --places ${places.join(',')} --screen ${screen} --frames ${frames}${inBrowser ? ' --browser' : ''}${control ? ' --control' : ''}`;
    // Its input stays open while this runs: its end is how the laptop knows SERVER has gone.
    return await new Promise((done) => {
      const child = spawn('ssh', ['-o', 'BatchMode=yes', HOST, cmd], { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true });
      const limit = setTimeout(() => child.kill(), 100 * 60_000);
      child.on('close', (code) => { clearTimeout(limit); done(code ?? 1); });
    });
  } finally {
    fs.rmSync(tar, { force: true });
    if (OWN_RUN.test(id)) ssh(`if exist "${dir}" rmdir /s /q "${dir}"`, { timeout: 60000 });
  }
}

module.exports = { NAMES, PLACES, MORE };
if (require.main !== module) { /* omega-old-new.cjs reads the names */ } else if (one) {
  const [place, size] = one.split(':');
  play(nodeLoader(argv[argv.length - 1]), place, Number(size), screen, frames, null, detail).then((got) => console.log(JSON.stringify(got)), (e) => { console.error(`Error: ${e.message}`); process.exit(1); });
} else if (here) {
  const leave = (code) => { removeOwnRun(here); process.exit(code); };
  onTheLaptop(here).then(leave, (e) => { console.log(`NOT MEASURED: ${e.message}`); leave(2); });
} else {
  fromServer(argv.find((a) => !a.startsWith('--')) || 'HEAD').then((c) => { process.exitCode = c; }, (e) => { console.log(`NOT MEASURED: ${e.message}`); process.exitCode = 2; });
}
