// SHATTERED WORLDS in a real browser: NEXT flies to one, then from orbit down to the ground and up again, by day and by night, a
// picture at every step. ONLY IN A THROWAWAY COPY (it rewrites keys.ts there): SHATTER_COPY=1 node Temp/shattered-look.cjs
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
if (process.env.SHATTER_COPY !== '1' || process.cwd().endsWith('debaser.site')) throw new Error('only in a throwaway copy');
const swap = (t, a, b) => { if (t.split(a).length !== 2) throw new Error(`x${t.split(a).length - 1}: ${a.slice(0, 80)}`); return t.replace(a, () => b); };
const K = 'app/lib/backdrops/starfieldplus/keys.ts';
let k = fs.readFileSync(K, 'utf8').replace(/\r\n/g, '\n');
const one = '(b) => b.moon === -1 && worldBasics(b, bodiesOf(state.systems)[N].suns[0]).kind === \'shattered\'';
k = swap(k, "import { novaInGas } from './draw-gas';", "import { novaInGas } from './draw-gas';\nimport { bodiesOf } from './layers';\nimport { worldBasics } from './terrain/planet';");
k = swap(k, 'const full = (n: number): boolean => state.sb.how[n] === WHOLE && state.systems[n].planets.length > 0;', `const full = (n: number): boolean => state.sb.how[n] === WHOLE && bodiesOf(state.systems)[n].bodies.some(${one.replace('N', 'n')});`);
k = swap(k, "      if (k >= 0) goTo(state, k, values);\n      return;\n    }\n    case 'big'", `      if (k >= 0) goTo(state, k, values, bodiesOf(state.systems)[k].bodies.find(${one.replace('N', 'k')})?.planet);\n      return;\n    }\n    case 'big'`);
k = swap(k, "    case 'next': {\n", "    case 'next': {\n      (globalThis as Record<string, unknown>).__cands = bodiesOf(state.systems).map((e, n) => [n, state.sb.how[n], e.bodies.some((b) => b.moon === -1 && worldBasics(b, e.suns[0]).kind === 'shattered')]).filter((c) => c[2]);\n");
fs.writeFileSync(K, k);
// The way into a galaxy is drive-crash-marks.cjs's (it knows where HOME is); from there on, this flight.
let t = fs.readFileSync('scripts/drive-crash-marks.cjs', 'utf8').replace(/\r\n/g, '\n');
// (HOME is not on the screen in every cycle: a spiral does as well.)
t = t.replaceAll(".find('home');", ".find(copyOfCosmos().find('home') === null ? 'spiral' : 'home');").replace("function copyOfCosmos() {", 'function copyOfCosmos() {');
const from = t.indexOf("    // In further, over the galaxy's middle, until a system fills the view.");
const to = t.indexOf('  } finally {', from);
if (from < 0 || to < 0) throw new Error('the scene');
t = `${t.slice(0, from)}
  const assert = require('node:assert/strict');
  const pass = (text) => console.log('  ok  ' + text);
  const FRAMES = path.join('Temp', 'browse', 'shattered');
  fs.mkdirSync(FRAMES, { recursive: true });
  const WINDOW = '#WIN#';
  await page.evaluate(() => document.documentElement.removeAttribute('data-site-hidden'));
  for (const worker of page.workers()) await worker.evaluate(() => { globalThis.__debaserDriveSeen = {}; }).catch(() => {});
  const sky = async (key) => { await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur()); await page.keyboard.press(key); };
  const knob = async (id, wait) => {
    if ((await page.locator(WINDOW).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(WINDOW).waitFor({ timeout: 30000 });
    await page.locator(WINDOW + ' [data-backdrop-knob="' + id + '"]').click();
    await sleep(wait);
    await page.keyboard.press('Escape');
    await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 10000 });
    await sleep(300);
  };
  const seen = async (needed = true) => {
    for (let tries = 0; tries < 10; tries += 1) {
      for (const worker of page.workers()) { const value = await worker.evaluate(() => globalThis.__debaserDriveSeen ?? null).catch(() => null); if (value !== null && value.steps > 0) return value; }
      await sleep(200);
    }
    assert.ok(!needed, "the sky's thread answers the drive");
    return null;
  };
  const frame = async (name) => {
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await sleep(150);
    await page.screenshot({ path: path.join(FRAMES, name + '.jpg'), type: 'jpeg', quality: 80 });
    await page.evaluate(() => document.documentElement.removeAttribute('data-site-hidden'));
  };
  let now = null;
  for (let n = 0; n < 5 && now?.kind !== 'shattered'; n += 1) {
    await knob('nearest', 6000); await frame('nearest-' + n); await knob('next', 9000);
    for (let k = 0; k < 4 && now?.kind !== 'shattered'; k += 1) { await sleep(2000); now = await seen(false); }
    for (const worker of page.workers()) console.log('      shattered here:', JSON.stringify(await worker.evaluate(() => globalThis.__cands ?? null).catch(() => null)));
    await frame('next-' + n);
    console.log('      at', JSON.stringify({ system: now?.system, planet: now?.planet, kind: now?.kind, day: now?.day }));
  }
  assert.equal(now?.kind, 'shattered', 'a SHATTERED world is followed');
  for (const side of ['day', 'night']) {
    let turns = 0;
    for (; turns < 90 && !(side === 'day' ? (now.day ?? 1) > 0.6 : (now.day ?? 1) < -0.45); turns += 1) { await sky('ArrowLeft'); await sleep(220); now = await seen(); }
    await sleep(1500);
    now = await seen();
    console.log('      ' + side, turns, 'turns, day', now.day);
    let step = 0;
    const keep = async (way) => frame(side + '-' + String((step += 1)).padStart(2, '0') + '-' + way + '-' + (now.away === null ? 'orbit' : now.away.toFixed(4)));
    await keep('down');
    for (let n = 0; n < 70 && !(now.away !== null && now.away < 1.006); n += 1) { await sky('='); await sleep(900); now = await seen(); if (n % 2 === 0 || now.away === null || now.away > 1.6) await keep('down'); }
    await sleep(4000);
    now = await seen();
    await keep('down');
    assert.ok(now.away !== null && now.away < 1.006, side + ': down on the ground (' + now.away + ')');
    for (let n = 0; n < 70 && now.away !== null; n += 1) { await sky('-'); await sleep(900); now = await seen(); if (n % 3 === 0 || now.away === null || now.away > 1.6) await keep('up'); }
    await sleep(2000);
    await keep('up');
    assert.equal(now.away, null, side + ': back up in orbit');
    pass(side + ': from orbit to the ground and up again, ' + step + ' pictures');
  }
  assert.deepEqual(errors, [], 'no page errors');
  pass('no page error');
${t.slice(to)}`;
t = t.replace('let SHARE = 0.3;', 'let SHARE = Number(process.env.SHARE ?? 0.2);').replace('8 * 60_000).unref()', '20 * 60_000).unref()').replace('#WIN#', () => /^const WINDOW = '(.*)';$/m.exec(fs.readFileSync('scripts/drive-starfieldplus.cjs', 'utf8').replace(/\r/g, ''))[1]);
if (process.env.CHROME) t = t.replace('executablePath: findChrome()', `executablePath: '${process.env.CHROME}'`).replace("'--no-first-run',", "'--no-first-run', '--no-sandbox',");
fs.writeFileSync('scripts/drive-shattered-look.cjs', t);
const r = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/drive-shattered-look.cjs'], { stdio: 'inherit' });
process.exit(r.status ?? 1);
