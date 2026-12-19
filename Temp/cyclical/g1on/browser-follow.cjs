/*
 * CYCLICAL OMEGA in a real browser, on a local mock server only (node Temp/run-mock-drive.cjs Temp/cyclical/g1on/browser-follow.cjs):
 *  A. THE FOLLOW: a galaxy rolled in on is still the one under a still pointer 20 s later; let go for 20 s, it is not (the
 *     control). Judged by the page's own hover against the engine run in node at the sky's own clock (the worker's, some seconds
 *     off the page's), only on galaxies the engine says will leave. Not by matching pictures: the neighbours move their own ways.
 *     A 10-minute cycle, so the web moves six times faster than as it comes.
 *  B. The = key dives into a galaxy, and there are no page errors. (A sun clicked inside one is STARFIELD's own drives' to prove.)
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..', '..');
const { chromium } = require('playwright-core');
const ts = require('typescript');
const { findChrome } = require(path.join(ROOT, 'scripts', 'browser.cjs'));
const { readPng } = require(path.join(ROOT, 'scripts', 'png-read.cjs'));
setTimeout(() => { console.error('browser-follow: stopped at its 9-minute limit'); process.exit(3); }, 9 * 60_000).unref();
const base = process.argv[process.argv.indexOf('--base') + 1];
if (!/^http:\/\/localhost:/.test(base)) throw new Error('a local server only');
const loaded = new Map();
const load = (file) => {
  if (loaded.has(file)) return loaded.get(file).exports;
  const mod = { exports: {} };
  loaded.set(file, mod);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (s) => { if (!s.startsWith('.')) return require(s); const b = path.resolve(path.dirname(file), s); return load(fs.existsSync(b + '.ts') ? b + '.ts' : path.join(b, 'index.ts')); });
  return mod.exports;
};
const C = load(path.join(ROOT, 'app/lib/backdrops/cyclical/cycle.ts'));
const MIN = 10;
const S = load(path.join(ROOT, 'app/lib/backdrops/cyclical/sim.ts'));
const K = load(path.join(ROOT, 'app/lib/backdrops/knobs.ts'));
const { CYCLICAL_DEF } = load(path.join(ROOT, 'app/lib/backdrops/cyclical/def.ts'));
/** Where the web's galaxies are on the page's screen at the page's own moment, the engine run here at the page's grid: the most alone first. */
const galaxiesOn = (now, cell) => {
  S.CYCLICAL_CLOCK.now = () => now;
  const v = K.parseValues(CYCLICAL_DEF, { minutes: MIN, detail: 'high' });
  const env = { w: Math.ceil(1366 / cell), h: Math.ceil(768 / cell), pointer: null, solids: [], random: Math.random, ground: 0 };
  const st = S.cyclicalEngine.init(env, v);
  S.cyclicalEngine.step(st, v, env);
  const at = [];
  for (let i = 0; i < st.cycle.matter.n; i += 1) {
    if (st.rails.matterIn[i] === 1) continue;
    const d = S.dotAt(st, i, env);
    if (d.x > 40 && d.y > 40 && d.x < env.w - 40 && d.y < env.h - 40) at.push({ i, x: d.x, y: d.y, lit: st.rails.friction[i] });
  }
  for (const a of at) a.alone = Math.min(...at.filter((b) => b !== a).map((b) => Math.hypot(a.x - b.x, a.y - b.y)));
  S.CYCLICAL_CLOCK.now = () => now + 24_000;
  const mid = S.cyclicalEngine.init(env, v);
  S.cyclicalEngine.step(mid, v, env);
  S.CYCLICAL_CLOCK.now = () => now + 44_000;
  const later = S.cyclicalEngine.init(env, v);
  S.cyclicalEngine.step(later, v, env);
  for (const a of at) { const d = S.dotAt(later, a.i, env); a.goes = Math.hypot(d.x - a.x, d.y - a.y); const cam = { ...mid.root.cam, x: mid.rails.matterX[a.i], y: mid.rails.matterY[a.i], z: 1.25 ** 8 }; const p = S.dotAt(mid, a.i, env, cam); const q = S.dotAt(later, a.i, env, cam); a.leaves = Math.hypot(q.x - p.x, q.y - p.y); }
  const lit = at.filter((a) => a.lit > 0.02 && a.alone > 3 && a.goes < 30 && a.leaves > 10 && / SUNS/.test(S.galaxyLine(st, a.i)));
  console.log(`   ${at.length} galaxies on the screen, ${lit.length} lit and on their own`);
  return lit.sort((a, b) => b.goes - a.goes).slice(0, 30).map((a) => ({ i: a.i, line: S.galaxyLine(st, a.i), lineLater: S.galaxyLine(later, a.i), x: Math.round((a.x + 0.5) * cell), y: Math.round((a.y + 0.5) * cell), alone: a.alone, goes: a.goes, leaves: a.leaves }));
};
const at = C.CYCLE_EPOCH + (C.cycleAt(Date.now(), MIN).n + 1.3) * MIN * 60_000;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const SHOT = path.join(ROOT, 'Temp', 'cyclical', 'g1on', `follow-shot-${process.pid}.png`);
const shift = (to) => { const real = Date.now.bind(Date); const by = to - real(); Date.now = () => real() + by; };

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  const bad = [];
  const say = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'RED '} ${what}`); if (!ok) bad.push(what); };
  const errors = [];
  const open = async () => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await context.addInitScript(([knobs]) => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify(knobs));
      localStorage.setItem('debaser.shell.hidden.v1', 'on');
    }, [{ minutes: MIN, detail: 'high' }]);
    await context.addInitScript(shift, at);
    await context.route(/supabase\.co|debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('worker', (w) => w.evaluate(shift, at).catch(() => {}));
    await page.goto(`${base}/forum`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    // The windows put away by the site's own rule, and everything but the sky see-through in the pictures.
    await page.evaluate(() => {
      for (let el = document.querySelector('.backdrop-canvas'); el !== null; el = el.parentElement) el.setAttribute('data-peek-keep', '');
      const style = document.createElement('style');
      style.textContent = 'body *:not([data-peek-keep]) { opacity: 0 !important; transition: none !important; animation: none !important; }';
      document.head.appendChild(style);
    });
    await sleep(5000);
    return { context, page };
  };
  const picture = async (page) => {
    await page.screenshot({ path: SHOT });
    const shot = readPng(SHOT);
    if (shot.error) throw new Error(shot.error);
    const light = new Float32Array(shot.width * shot.height);
    for (let i = 0; i < light.length; i += 1) light[i] = shot.pixels[i * shot.channels] + shot.pixels[i * shot.channels + 1] + shot.pixels[i * shot.channels + 2];
    return { w: shot.width, h: shot.height, light };
  };
  const words = (page) => page.evaluate(() => ({
    hover: document.querySelector('[data-cyclical-label]')?.textContent ?? null,
    title: document.querySelector('[data-cyclical-title]')?.textContent ?? null,
  }));
  const bare = (page, x, y) => page.evaluate(([px, py]) => {
    const el = document.elementFromPoint(px, py);
    return el instanceof Element && el.closest('[data-site-window="frame"]') === null && (el.closest('[data-site-window="desk"]') !== null || el === document.body || el === document.documentElement);
  }, [x, y]);
  /** Bright spots, brightest first, 70 pixels apart. */
  const spots = (pic, r = 6) => {
    const all = [];
    for (let y = 110; y < pic.h - 110; y += 6) for (let x = 110; x < pic.w - 110; x += 6) {
      let sum = 0;
      for (let oy = -r; oy <= r; oy += 3) for (let ox = -r; ox <= r; ox += 3) sum += pic.light[(y + oy) * pic.w + x + ox];
      all.push({ x, y, sum });
    }
    all.sort((a, b) => b.sum - a.sum);
    const kept = [];
    for (const s of all) { if (kept.every((k) => Math.hypot(k.x - s.x, k.y - s.y) >= 70)) kept.push(s); if (kept.length >= 60) break; }
    return kept;
  };
  /** Where the patch round (x, y) of `a` sits in `b`: the shift, in pixels, of the least mean difference within `reach`. */
  const R = 20;
  const moved = (a, ax, ay, b, bx, by, reach = 21) => {
    let best = { dx: 0, dy: 0, d: Infinity };
    for (let dy = -reach; dy <= reach; dy += 1) for (let dx = -reach; dx <= reach; dx += 1) {
      let d = 0, n = 0;
      for (let oy = -R; oy <= R; oy += 1) for (let ox = -R; ox <= R; ox += 1) {
        const X = bx + dx + ox, Y = by + dy + oy;
        if (X < 0 || Y < 0 || X >= b.w || Y >= b.h) continue;
        d += Math.abs(a.light[(ay + oy) * a.w + ax + ox] - b.light[Y * b.w + X]);
        n += 1;
      }
      if (n > 200 && d / n + Math.hypot(dx, dy) * 0.0005 < best.d) best = { dx, dy, d: d / n + Math.hypot(dx, dy) * 0.0005 };
    }
    return best;
  };
  /** Follows the patch at (x, y) for `seconds`, a picture a second; how far it went from where it began. */
  /** The brightest pixel within 60 of (x, y): how bright, and how far. */
  const core = (pic, x, y) => {
    let best = { v: 0, d: 0 };
    for (let oy = -60; oy <= 60; oy += 1) for (let ox = -60; ox <= 60; ox += 1) {
      const X = x + ox, Y = y + oy;
      if (X < 0 || Y < 0 || X >= pic.w || Y >= pic.h) continue;
      const v = pic.light[Y * pic.w + X], d = Math.hypot(ox, oy);
      if (v > best.v + 1 || (Math.abs(v - best.v) <= 1 && d < best.d)) best = { v, d };
    }
    return `${best.v.toFixed(0)}@${best.d.toFixed(0)}px`;
  };
  const track = async (page, x, y, seconds, name = null) => {
    const cores = [];
    const keep = (k) => { if (name !== null) fs.copyFileSync(SHOT, path.join(__dirname, `look-${name}-${k}.png`)); };
    let last = await picture(page);
    keep('a');
    cores.push(core(last, x, y));
    let top = 0;
    for (let oy = -8; oy <= 8; oy += 1) for (let ox = -8; ox <= 8; ox += 1) top = Math.max(top, last.light[(y + oy) * last.w + x + ox]);
    let px = x, py = y, far = 0, worst = 0;
    const path_ = [];
    for (let s = 0; s < seconds; s += 1) {
      await sleep(800);
      const next = await picture(page);
      if (s % 4 === 3) cores.push(core(next, x, y));
      if (s === seconds - 1) keep('z');
      const m = moved(last, px, py, next, px, py);
      px += m.dx; py += m.dy;
      worst = Math.max(worst, m.d);
      far = Math.max(far, Math.hypot(px - x, py - y));
      path_.push(`${px - x},${py - y}`);
      last = next;
      if (px < 60 || py < 60 || px > last.w - 60 || py > last.h - 60) break;
    }
    return { x: px, y: py, far, end: Math.hypot(px - x, py - y), worst, path: path_, top, cores };
  };

  try {
    // A. The follow, judged by the page's own hover: the galaxy rolled in on, asked its name; 20 s with the pointer still; the
    // pointer nudged one pixel (a fresh question; under AIM.moved, so it does not let go) and asked again: the same galaxy. Then
    // let go (the pointer well away) for 20 s and back at the same place: another galaxy, or none. (Not by matching pictures:
    // the neighbours move their own ways and a galaxy's colour changes with its age, so a patch never matches for long.)
    const idOf = (said) => {
      if (said === null || !/GALAXY · /.test(said) || /^(KNOT|BLACK HOLE|THE WELL|NEAREST)/.test(said.trim())) return null;
      const kind = (/GALAXY · (DWARF|SPIRAL|GIANT)/.exec(said) ?? [])[1];
      const anchors = (/(NO|\d+) ANCHOR/.exec(said) ?? [])[1] ?? '?';
      const heart = (/HEART ([\d.,]+ [A-Z]+) SUNS/.exec(said) ?? [])[1] ?? 'NO HEART';
      return { kind, anchors, heart, text: `${kind}, ${anchors} anchors, heart ${heart}` };
    };
    const num = (heart) => { const m = /([\d.,]+) ([A-Z]+)/.exec(heart); return m === null ? 0 : Number(m[1].replace(/,/g, '')) * ({ MILLION: 1e6, BILLION: 1e9, THOUSAND: 1e3 }[m[2]] ?? 1); };
    const same = (p, q) => p !== null && q !== null && p.kind === q.kind && p.anchors === q.anchors && Math.abs(num(p.heart) - num(q.heart)) <= 0.1 * Math.max(num(p.heart), num(q.heart));
    const asked = async (page) => {
      const till = Date.now() + 3000;
      for (;;) {
        const said = (await words(page)).hover;
        if (said !== null || Date.now() > till) return said;
        await sleep(60);
      }
    };
    const { context: ctxA, page: pageA } = await open();
    const clocks = [];
    for (const w of pageA.workers()) clocks.push({ w, off: (await w.evaluate(() => Date.now())) - Date.now() });
    const pageOff = (await pageA.evaluate(() => Date.now())) - Date.now();
    console.log(`   clocks ahead of real time: page ${(pageOff / 1000).toFixed(1)} s, workers ${clocks.map((c) => `${((c.off - pageOff) / 1000).toFixed(2)} s from the page (${c.w.url().split('/').pop().slice(0, 40)})`).join(', ') || 'none'}`);
    const skyOff = clocks.length === 0 ? pageOff : clocks[clocks.length - 1].off;
    const skyNow = () => Date.now() + skyOff;
    const cell = await pageA.evaluate(() => Number(document.querySelector('.backdrop-canvas').dataset.cell));
    let judged = 0, kept = 0, left = 0, missed = 0;
    for (let g = 0; g < 14 && judged < 5; g += 1) {
      await pageA.mouse.move(683, 40);
      await pageA.keyboard.press('Escape');
      await sleep(2500);
      const when = skyNow() + 9000;
      const list = galaxiesOn(when, cell);
      const s = list[(g * 3) % Math.max(1, list.length)];
      if (s === undefined || !(await bare(pageA, s.x, s.y))) { console.log(`   try ${g + 1}: ${s === undefined ? 'no galaxy fits' : `covered at ${s.x},${s.y}`}`); continue; }
      const truth = idOf(s.line);
      const truthAfter = idOf(s.lineLater);
      if (truth === null || truth.heart === 'NO HEART') { console.log(`   try ${g + 1}: no heart to tell it by`); continue; }
      await pageA.mouse.move(s.x, s.y);
      if (skyNow() > when) console.log(`   (late by ${skyNow() - when} ms)`);
      await sleep(Math.max(0, when - skyNow()));
      for (let n = 0; n < 8; n += 1) { await pageA.mouse.wheel(0, -100); await sleep(120); }
      const first = idOf(await asked(pageA));
      if (!same(first, truth)) { console.log(`   try ${g + 1}: rolled on ${truth.text}, the page names ${first?.text ?? 'none'}`); missed += 1; continue; }
      await sleep(20_000);
      await pageA.mouse.move(s.x + 1, s.y);
      await sleep(80);
      const after = idOf(await asked(pageA));
      await pageA.mouse.move(s.x > 683 ? s.x - 240 : s.x + 240, s.y);
      await sleep(20_000);
      await pageA.mouse.move(s.x, s.y);
      await sleep(80);
      const back = idOf(await asked(pageA));
      judged += 1;
      if (same(truthAfter, after)) kept += 1;
      if (!same(truthAfter, back)) left += 1;
      console.log(`galaxy ${judged} at ${s.x},${s.y} (let go, the engine moves it ${s.leaves.toFixed(0)} cells in 20 s): ${first.text}\n   20 s still: ${after?.text ?? 'none'}\n   20 s let go: ${back?.text ?? 'none'}`);
    }
    console.log(`   rolled on and named as another: ${missed}`);
    say(judged >= 3, `galaxies judged (${judged}, at least 3)`);
    say(judged > 0 && kept === judged, `under a still pointer the same galaxy is still there after 20 s (${kept} of ${judged})`);
    say(judged > 0 && left === judged, `let go, it has gone after 20 s (${left} of ${judged}): the first answer was the follow's doing`);
    await ctxA.close();

    // B. The dive into a galaxy (a body clicked there is STARFIELD's, proved by its own drives).
    const { context, page } = await open();
    let title = '';
    for (let n = 0; n < 45 && !/ · GALAXY$/.test(title); n += 1) {
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await page.keyboard.press('=');
      await sleep(n < 14 ? 120 : 1200);
      title = (await words(page)).title ?? '';
    }
    await sleep(4000);
    title = (await words(page)).title ?? '';
    say(/ · GALAXY$/.test(title), `the = key dives into a galaxy (${title})`);
    await context.close();
    say(errors.length === 0, `no page errors (${errors.slice(0, 2).join(' | ')})`);
  } finally {
    await browser.close();
    fs.rmSync(SHOT, { force: true });
  }
  console.log(bad.length === 0 ? 'browser-follow: ALL GREEN' : `browser-follow: ${bad.length} RED`);
  process.exit(bad.length === 0 ? 0 : 1);
})().catch((e) => { console.error(`browser-follow: FAILED: ${e.stack}`); process.exit(1); });
