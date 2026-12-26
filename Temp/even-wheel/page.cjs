/*
 * EVEN WHEEL on the real page, in a browser, mock data: what the page tells its sky's thread as it is shipped (the glide on since 2026-12-26), and to who asks for less motion (nothing: as it was); the wheel rolled by a real mouse.
 *   node Temp/even-wheel/page.cjs [--port 4177] [--shot out.png]     serves the tree by `next dev`; a minute, most of it the first page. --built: by `next start`, once `--build` has built it (some minutes, by itself). --trail: every reading said
 */
const { spawn } = require('node:child_process'), path = require('node:path'), assert = require('node:assert/strict');
const ROOT = path.join(__dirname, '..', '..'), opt = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; }, PORT = Number(opt('--port', '4177')), sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const env = { NEXT_FONT_GOOGLE_MOCKED_RESPONSES: path.join(ROOT, 'Temp/google-fonts.cjs'), ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const name of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
async function visit(browser, less) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: less ? 'reduce' : 'no-preference' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 5, colours: 'true' }));
    window.__told = [];
    const Real = window.Worker;
    window.Worker = class extends Real {
      constructor(...a) { super(...a); this.addEventListener('message', (e) => { if (e.data?.type === 'failed') window.__failed = String(e.data.message); if (e.data?.type === 'drawn' && e.data.meters) { const m = e.data.meters.find((q) => q.id === 'view-ly'); if (m) window.__view = m.value; (window.__trail ??= []).push([Math.round(performance.now()), m?.value ?? null, e.data.meters.find((q) => q.id === 'scale')?.value ?? null]); } }); }
      postMessage(m, ...rest) { if (m?.type === 'init') window.__told.push({ type: 'init', wheel: m.wheel }); else if (m?.type === 'step') window.__told.push({ type: 'step', time: m.time }); else if (m?.type === 'action' && /^wheel/.test(m.name)) window.__told.push({ type: m.name, at: m.at }); super.postMessage(m, ...rest); }
    };
  });
  await page.goto(`http://localhost:${PORT}/forum`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForFunction(() => window.__view !== undefined, null, { timeout: 60_000 }).catch((e) => { if (!less) throw e; });
  await sleep(1500);
  // (A place where nothing of the page lies over the sky.)
  const bare = await page.evaluate(() => { for (let y = 700; y > 60; y -= 20) for (let x = 20; x < 1260; x += 20) { const e = document.elementFromPoint(x, y); if (e && e.closest('[data-site-window="frame"]') === null && e.closest('[data-site-window="desk"]') !== null) return { x, y }; } return null; });
  assert.ok(bare !== null, 'a place where the sky is bare');
  await page.mouse.move(bare.x, bare.y);
  /** Where the view stands once it has come to rest: a slow computer makes up what its late pictures were short of, a little a picture, and the reading comes twice a second. */
  const atRest = async () => { let was = NaN, since = Date.now(); for (const from = since; Date.now() - since < 1600 && Date.now() - from < 30_000; await sleep(100)) { const now = await page.evaluate(() => window.__view); if (now !== was) [was, since] = [now, Date.now()]; } return was; };
  const before = await page.evaluate(() => window.__view);
  // A touchpad's two strokes in, from the whole map: many small pushes, a notch each time they add up to one. (Fourteen: the web is as near as it goes after some seventeen from there, and rolls made there while the galaxy isn't made yet are
  // lost, with the glide and without. The mouse's six in before them, till 2026-12-26, brought it there on a slow computer: "11.409 of 14". And a hand that rolls in again after a second's rest aims anew: the zoom is read from another height then.)
  const hand = await context.newCDPSession(page), sent = [];
  for (let s = 0; s < 2; s += 1) { for (let k = 0; k < 24; k += 1) { sent.push(hand.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: bare.x, y: bare.y, deltaX: 0, deltaY: -30 * Math.sin((Math.PI * (k + 1)) / 25) })); await sleep(14); } await sleep(350); }
  await Promise.all(sent);
  const pad = await atRest();
  // And six of a mouse's out again.
  for (let k = 0; k < 6; k += 1) { await page.mouse.wheel(0, 100); await sleep(400); }
  const view = await atRest();
  const said = await page.evaluate(() => ({ told: window.__told, failed: window.__failed ?? null, trail: window.__trail ?? [] }));
  if (!less && opt('--shot', null)) await page.screenshot({ path: opt('--shot') });
  await context.close();
  return { ...said, view, before, pad, errors, bare };
}
(async () => {
  if (process.argv.includes('--build')) { const r = require('node:child_process').spawnSync(process.execPath, [path.join(ROOT, 'node_modules/next/dist/bin/next'), 'build'], { cwd: ROOT, env, encoding: 'utf8' }); console.log(r.status === 0 ? 'built' : `the build failed: ${r.stdout.slice(-1500)}${r.stderr.slice(-1500)}`); process.exitCode = r.status; return; }
  const server = spawn(process.execPath, [path.join(ROOT, 'node_modules/next/dist/bin/next'), process.argv.includes('--built') ? 'start' : 'dev', '-p', String(PORT)], { cwd: ROOT, env, stdio: 'ignore', detached: true });
  const { chromium } = require('playwright-core'), { findChrome } = require('../../scripts/browser.cjs'), browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (let n = 0; n < 90; n += 1) { if (await fetch(`http://localhost:${PORT}/forum`).then((r) => r.ok, () => false)) break; await sleep(1000); }
    const [off, on] = [await visit(browser, true), await visit(browser, false)];
    for (const [name, v] of [['less motion', off], ['as it is shipped', on]]) {
      const steps = v.told.filter((m) => m.type === 'step'), rolls = v.told.filter((m) => /^wheel-/.test(m.type)), ins = rolls.filter((m) => m.type === 'wheel-in').length, went = (a, b) => Math.log(a / b) / Math.log(1.25);
      if (v === off) { console.log(`${name}: ${v.told.length} messages, ${rolls.length} rolls, the view ${v.before} then ${v.view}`); assert.equal(v.failed, null); assert.equal(v.errors.length, 0); continue; } // (It has no thread of its own: still pictures are drawn on the page.)
      console.log(`${name}: ${v.told.filter((m) => m.type === 'init').map((m) => `init wheel=${m.wheel}`).join(', ')}; ${steps.length} pictures, ${steps.filter((m) => typeof m.time === 'number').length} with their time; ${rolls.length} rolls, ${rolls.filter((m) => typeof m.at === 'number').length} with theirs; the view ${v.before.toExponential(3)} then ${v.view.toExponential(3)} light years (${went(v.before, v.pad).toFixed(3)} rolls in by the touchpad's ${ins}, ${went(v.view, v.pad).toFixed(3)} out by the mouse's ${rolls.length - ins}); thread failed: ${v.failed}; page errors: ${v.errors.length}`);
      if (process.argv.includes('--trail')) console.log(`trail (ms, rolls in from where it began, scale): ${v.trail.map(([t, ly, scale]) => `${t} ${ly === null ? 'no web' : (Math.log(v.before / ly) / Math.log(1.25)).toFixed(3)} ${scale}`).join('; ')}`);
      assert.equal(v.failed, null); assert.ok(ins > 8, 'the touchpad is heard'); assert.ok(Math.abs(went(v.before, v.pad) - ins) < 0.01, 'none of the touchpad\'s rolls is lost'); assert.equal(rolls.length - ins, 6); assert.ok(Math.abs(went(v.view, v.pad) - 6) < 0.01, 'and six of a mouse\'s are six rolls'); assert.equal(v.errors.length, 0);
    }
    assert.ok(off.told.every((m) => m.wheel === undefined && m.time === undefined && m.at === undefined), 'who asks for less motion: nothing is told, as it was');
    assert.ok(on.told.every((m) => (m.type === 'init' ? m.wheel === true : typeof (m.time ?? m.at) === 'number')), 'as it is shipped, everything');
    console.log('ok');
  } finally { await browser.close(); try { process.kill(-server.pid); } catch { /* gone */ } }
})().catch((e) => { console.error(e.message ?? e); process.exitCode = 1; });
