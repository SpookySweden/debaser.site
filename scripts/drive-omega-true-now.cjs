#!/usr/bin/env node
/**
 * THE TRUE MAP of the universe of now (`?truemap=now`) on the real page, its tables from the server's own folder by their own address. Nothing live. The clock is moved to universes 678 and 679, whose tables lie in `public/truemap/`; this drive lays
 * them on the shelf (`OMEGA_TABLES_DIR`, a folder of the test's) and takes them away again.
 *   OMEGA_TABLES_DIR=<folder> node Temp/run-mock-drive.cjs scripts/drive-omega-true-now.cjs   [--only turn]   [--plant empty: nothing is laid there; has to be red]
 *     now      the picture is the kept 678's (`?truemap=678`), and not today's map's
 *     turn     opened just before the universe ends: the next goes by its own table
 *     ahead    this universe has none, the next one has: today's map to the turn, true after it
 *     late     a table that takes three seconds: today's map, and the world did not wait for it
 *     back     SANDBOX goes back to the universe before: its places are the ones it was seen with live, and then those of now again, at once
 *     back     a scene saved in one universe and loaded an hour later in SANDBOX: the places are those it was seen with live; then [ NOW ], and the universe of now has its own, at once
 *     other    a CYCLE without tables asks for none; nor does anybody without the address
 */
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const [BASE, OUT, ONLY, PLANT, SHELF] = [opt('--base', null), opt('--shots', 'Temp/TRUE-WEB/out'), opt('--only', null), opt('--plant', null), process.env.OMEGA_TABLES_DIR];
if (BASE === null || !SHELF) throw new Error('run it through Temp/run-mock-drive.cjs, with OMEGA_TABLES_DIR');
setTimeout(() => process.exit(3), 9 * 60_000).unref();
const EPOCH = Date.UTC(2026, 11, 5), dir = path.join(SHELF, '1');
const lay = (...list) => { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); if (PLANT !== 'empty') for (const n of list) fs.copyFileSync(path.join(__dirname, '..', 'public', 'truemap', `${n}.tmap`), path.join(dir, `${n}.tmap`)); };

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const wrong = [], must = (yes, words) => { if (!yes) wrong.push(words); };
  /** A page at share `f` of universe `n`; what it says, asks for and shows. */
  const open = async (name, search, n, f, minutes, slow = 0) => {
    const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 }), to = (n, f) => EPOCH + (n + f) * minutes * 60_000 - Date.now(), clock = (by) => `{const real=Date.now.bind(Date);if(!self.__moved){self.__moved=true;let by=${by};try{by=Number(localStorage.getItem('drive.by')??by)}catch{}Date.now=()=>real()+by}}`;
    let by = to(n, f);
    await context.addInitScript(clock(by));
    await context.addInitScript((minutes) => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes, detail: 'high', cell: 4, colours: 'true' }));
      localStorage.setItem('debaser.site.theme.v3', 'signal');
    }, minutes);
    await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: `if(typeof document==='undefined')${clock(by)}\n${await answer.text()}` }); });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const asked = [], errors = [];
    await context.route(/\/api\/omega\/table\//, async (route) => { asked.push(new URL(route.request().url()).pathname.split('/').pop()); if (slow) await new Promise((on) => setTimeout(on, slow)); await route.continue().catch(() => {}); });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 });
    const hide = () => page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await hide();
    /** The same browser, later: the page opened anew at share `f` of universe `n`. */
    const later = async (n, f) => { by = to(n, f); await page.evaluate((by) => localStorage.setItem('drive.by', String(by)), by); await page.reload({ waitUntil: 'load', timeout: 120_000 }); await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 }); };
    const look = () => page.evaluate(() => {
      const c = document.querySelector('.backdrop-canvas'), copy = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }).getContext('2d');
      copy.drawImage(c, 0, 0);
      const d = copy.getImageData(0, 0, c.width, c.height).data, gw = 50, gh = 28, sum = Array(gw * gh).fill(0);
      for (let y = 0; y < c.height; y += 1) for (let x = 0; x < c.width; x += 1) { const o = (y * c.width + x) * 4; sum[Math.floor((y * gh) / c.height) * gw + Math.floor((x * gw) / c.width)] += d[o] + d[o + 1] + d[o + 2]; }
      return { sum, line: [...document.querySelectorAll('p')].map((p) => p.textContent).find((t) => t.startsWith('TRUE MAP')) ?? null, number: Number(/· CYCLE ([\d,]+) ·/.exec(document.body.innerText)?.[1].replaceAll(',', '')) };
    });
    const until = async (words, seconds) => { for (let k = 0; k < seconds; k += 1) { const at = await look(); if ((at.line ?? '').startsWith(words)) return at; await page.waitForTimeout(1000); } return look(); };
    return { page, asked, look, until, later, done: async () => { await page.screenshot({ path: path.join(OUT, `now-${name}.png`) }); must(errors.length === 0, `${name}: the page threw ${errors.slice(0, 3).join(' | ')}`); await context.unrouteAll({ behavior: 'ignoreErrors' }); await context.close(); } };
  };
  /** How alike two pictures are, by where their light lies: 1, the same. */
  const like = (a, b) => { const mean = (l) => l.reduce((s, v) => s + v, 0) / l.length, [ma, mb] = [mean(a), mean(b)]; let [ab, aa, bb] = [0, 0, 0]; a.forEach((v, i) => { ab += (v - ma) * (b[i] - mb); aa += (v - ma) ** 2; bb += (b[i] - mb) ** 2; }); return ab / Math.sqrt(aa * bb); };
  const TRUE = (n) => `TRUE MAP · UNIVERSE ${n}, THE ONE OF NOW`, NONE = 'TRUE MAP · NO TABLE FOR THIS UNIVERSE';
  const ways = {
    now: async () => {
      lay(678, 679);
      const seen = {};
      for (const [name, search] of [['now', '?truemap=now'], ['kept', '?truemap=678'], ['today', '']]) { const p = await open(name, search, 678, 1 / 3, 60); await p.page.waitForTimeout(8000); seen[name] = await p.look(); seen[name].asked = [...p.asked].sort(); await p.done(); }
      const [kept, today] = [like(seen.now.sum, seen.kept.sum), like(seen.now.sum, seen.today.sum)];
      console.log('now     ', seen.now.line, '| asked', seen.now.asked.join(' '), `| like the kept one ${kept.toFixed(2)}, like today's ${today.toFixed(2)}`);
      must(seen.now.line?.startsWith(TRUE(678)) && seen.now.number === 678, `now: the corner says ${seen.now.line}`);
      must(seen.now.asked.join() === '678,679' && seen.kept.asked.length === 0 && seen.today.asked.length === 0 && seen.today.line === null, 'now: who asks for what');
      must(kept > 0.9 && today < kept - 0.3, `now: the picture is ${kept.toFixed(2)} like the kept one, ${today.toFixed(2)} like today's`);
    },
    turn: async () => {
      lay(678, 679);
      const p = await open('turn', '?truemap=now', 678, 0.985, 60), before = await p.until(TRUE(678), 15), after = await p.until(TRUE(679), 90);
      console.log('turn    ', before.line, '->', after.line);
      must(before.line?.startsWith(TRUE(678)) && after.line?.startsWith(TRUE(679)) && after.number === 679, `turn: from ${before.line} to ${after.line}`);
      await p.done();
    },
    ahead: async () => {
      lay(678);
      const p = await open('ahead', '?truemap=now', 677, 0.8, 10), before = await p.until(NONE, 15), after = await p.until(TRUE(678), 150);
      console.log('ahead   ', before.line, '->', after.line, '| asked', p.asked.join(' '));
      must(before.line?.startsWith(NONE) && after.line?.startsWith(TRUE(678)) && after.number === 678, `ahead: from ${before.line} to ${after.line}`);
      await p.done();
    },
    late: async () => {
      lay(678, 679);
      const p = await open('late', '?truemap=now', 678, 1 / 3, 60, 3000);
      await p.page.waitForTimeout(8000);
      const at = await p.look();
      console.log('late    ', at.line, '| asked', p.asked.join(' '));
      must(at.line?.startsWith(NONE), `late: the corner says ${at.line}`);
      await p.done();
    },
    back: async () => {
      lay(678, 679);
      const go = (p, n) => p.page.evaluate(([name, sim]) => window.dispatchEvent(new CustomEvent(name, { detail: { id: 'cyclical', action: `sandbox ${JSON.stringify({ on: sim !== null, tool: 'look', clock: { own: sim !== null, anchorReal: 0, anchorSim: sim ?? 0, speed: 1, paused: sim !== null, watch: null, glide: null, pace: 0, world: 0, length: 0 } })}` } })), [EVENT, n === null ? null : EPOCH + n * 3_600_000]);
      const live = await open('back-live', '?truemap=now', 678, 0.4, 60); await live.until(TRUE(678), 15); await go(live, 678.4); await live.page.waitForTimeout(6000); const then = await live.look(); await live.done();
      const p = await open('back', '?truemap=now', 679, 0.4, 60), first = await p.until(TRUE(679), 15);
      await go(p, 678.4); const gone = await p.until('TRUE MAP · UNIVERSE 678, NOT THE ONE OF NOW', 15); await p.page.waitForTimeout(6000); const back = await p.look();
      await go(p, null); const now = await p.until(TRUE(679), 15);
      const same = like(then.sum, back.sum), other = like(first.sum, back.sum);
      console.log('back    ', gone.line, '->', now.line, `| like it was live ${same.toFixed(2)}, like the one of now ${other.toFixed(2)} | asked`, p.asked.join(' '));
      must(gone.line?.startsWith('TRUE MAP · UNIVERSE 678, NOT') && now.line?.startsWith(TRUE(679)), `back: ${gone.line} -> ${now.line}`);
      must(same > 0.9 && other < same - 0.3, `back: ${same.toFixed(2)} like it was live, ${other.toFixed(2)} like the one of now`);
      must(p.asked.filter((n) => n === '678').length === 1, `back: asked ${p.asked}`);
      await p.done();
    },
    back: async () => {
      lay(678, 679);
      const p = await open('back', '?truemap=now', 678, 0.4, 60), key = (name) => p.page.locator(`[data-sandbox-key="${name}"]`).first().click();
      const scenes = async () => {
        await p.page.evaluate(() => { document.documentElement.removeAttribute('data-site-hidden'); document.querySelector('[data-backdrop-key]').click(); });
        await p.page.locator('[data-dock-window="aquarium"] [data-backdrop-knob="sandbox"]').click({ timeout: 30_000 });
        await p.page.waitForSelector('[data-sandbox-strip]', { timeout: 10_000 });
        await key('pause'); await key('scenes');
      };
      const lived = await p.until(TRUE(678), 15);
      await scenes(); await p.page.locator('[data-scene-name]').fill('live'); await key('scene-save'); await p.page.locator('[data-scene="LIVE"]').waitFor({ timeout: 10_000 }); await p.page.waitForTimeout(6000);
      const live = await p.look();
      await p.later(679, 0.4); await p.until(TRUE(679), 15); await p.page.waitForTimeout(6000); const now = await p.look();
      // (Out of memory: only its address can give the table again.)
      p.asked.length = 0; await scenes(); await key('scene-load');
      const gone = await p.until('TRUE MAP · UNIVERSE 678, NOT THE ONE OF NOW', 15); await p.page.waitForTimeout(6000); const back = await p.look();
      await p.page.screenshot({ path: path.join(OUT, 'now-back-there.png') });
      await key('now'); const home = await p.until(TRUE(679), 15);
      const same = like(live.sum, back.sum), other = like(now.sum, back.sum);
      console.log('back    ', lived.line, '->', gone.line, '->', home.line, `| like it was live ${same.toFixed(2)}, like the one of now ${other.toFixed(2)} | asked`, p.asked.join(' '));
      must(lived.line?.startsWith(TRUE(678)) && gone.line?.startsWith('TRUE MAP · UNIVERSE 678, NOT') && home.line?.startsWith(TRUE(679)), `back: ${lived.line} -> ${gone.line} -> ${home.line}`);
      must(same > 0.9 && other < same - 0.3, `back: ${same.toFixed(2)} like it was live, ${other.toFixed(2)} like the one of now`);
      must(p.asked.filter((n) => n === '678').length === 1, `back: asked ${p.asked}`);
      await p.done();
    },
    other: async () => {
      lay(678, 679);
      const p = await open('other', '?truemap=now', 678, 1 / 3, 90);
      await p.page.waitForTimeout(5000);
      const at = await p.look();
      console.log('other   ', at.line, '| asked', p.asked.join(' ') || 'nothing');
      must(at.line?.startsWith('TRUE MAP · ONLY AT A CYCLE OF 10 OR 60 MINUTES') && p.asked.length === 0, `other: the corner says ${at.line}, asked ${p.asked}`);
      await p.done();
    },
  };
  // (What the address itself gives.)
  lay(678);
  const ask = async (at) => { const a = await fetch(`${BASE}/api/omega/table/${at}`); return [a.status, a.headers.get('cache-control'), (await a.arrayBuffer()).byteLength]; };
  const [there, ...not] = await Promise.all(['1/678', '1/680', '2/678', '1/678.tmap', '1/..%2F678'].map(ask)), size = fs.statSync(path.join(__dirname, '..', 'public', 'truemap', '678.tmap')).size;
  must(there[0] === 200 && there[1].includes('immutable') && there[2] === size, `the address: ${there}`);
  must(not.every(([status, kept]) => status === 404 && !/max-age/.test(kept ?? '')), `the address for what is not there: ${not.join(' | ')}`);
  for (const [name, way] of Object.entries(ways)) if (ONLY === null || ONLY === name) await way();
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
  if (wrong.length > 0) { console.error(`RED:\n  ${wrong.join('\n  ')}`); process.exit(1); }
  console.log('GREEN');
}
main().catch((error) => { console.error(error); process.exit(1); });
