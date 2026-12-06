/*
 * MEDIA made ready before the press (R1130-64 step 3), in a real browser on its own local mock server. The coordinator's
 * condition (2026-12-02): it must start only after FORUM's read (R1130-53), and a check must prove that ordering.
 *
 *   W1. A visitor opens /forum in a fresh browser, every mock read slowed to 4 s: the warm-up's first look at what MEDIA
 *       keeps (an IndexedDB read of a `:media.` key) comes after FORUM's board has landed (SYNCING... gone), never before.
 *   W2. It leaves the whole stream kept in this browser (`guest:media.pool`), so MEDIA opens from it.
 *   W3. (R1130-64 C) MEDIA, once open, keeps its first screen's pictures (`guest:media.first`); a fresh /forum load in that
 *       browser then asks for every one of them before MEDIA is pressed. Outside pictures are answered by the drive
 *       itself (a 1-pixel GIF), so nothing leaves the machine.
 * Red first: `--mutant noready` makes the warm-up skip the wait for FORUM (app/components/MediaWarm.tsx changed in this
 * copy for the run, put back after); W1 must then fail. `--mutant nopictures` makes it read the kept pictures without
 * fetching them (app/lib/web/media-warm.ts); W3 must then fail. The run passes only if the mutant's check does.
 *
 *   node scripts/drive-media-warm.cjs [--mutant noready|nopictures]     (its own mock server on 3353, stopped after)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const PORT = '3353';
const BASE = `http://localhost:${PORT}`;
// Every mock read takes this long: FORUM's board lands seconds after the page, so the order shows. Under MEDIA's 3-second
// limit for one read (use-feed-signals.ts LIMIT_MS), or every page would count as missed and nothing would be kept.
const DELAY_MS = args.includes('--delay') ? String(Number(args[args.indexOf('--delay') + 1])) : '2500';
const MUTANT = args.includes('--mutant') ? args[args.indexOf('--mutant') + 1] : null;
const MUTANTS = {
  noready: { file: path.join(__dirname, '..', 'app', 'components', 'MediaWarm.tsx'), from: 'if (!ready || fromKept || onMedia) return;', to: 'if (onMedia) return;' },
  nopictures: { file: path.join(__dirname, '..', 'app', 'lib', 'web', 'media-warm.ts'), from: 'fetchPictures(await keptFirstPictures(account));', to: 'await keptFirstPictures(account);' },
};
/** A 1-pixel GIF: every outside picture is answered with it. */
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

/** Notes when FORUM's board lands, and when anything first reads a `:media.` key from IndexedDB, on this page's clock. */
function watch() {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.__forumAt = null;
  window.__warmAt = null;
  let syncing = false;
  const look = () => {
    const text = document.body ? document.body.innerText : '';
    if (/SYNCING\.\.\.|UPDATING\.\.\./.test(text)) syncing = true;
    else if (syncing && window.__forumAt === null) window.__forumAt = performance.now();
  };
  new MutationObserver(look).observe(document, { childList: true, subtree: true, characterData: true });
  const get = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (key) {
    if (window.__warmAt === null && typeof key === 'string' && key.includes(':media.')) window.__warmAt = performance.now();
    return get.call(this, key);
  };
}

/** The kept value under that key, read with a cursor so the page's own wrapped `get` never sees it. */
const keptValue = (page, key) =>
  page.evaluate(async (key) => {
    const all = await indexedDB.databases();
    if (!all.some((db) => db.name === 'debaser-kept')) return null;
    return new Promise((resolve) => {
      const request = indexedDB.open('debaser-kept');
      request.onsuccess = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('kept')) {
          db.close();
          resolve(null);
          return;
        }
        const cursor = db.transaction('kept', 'readonly').objectStore('kept').openCursor(IDBKeyRange.only(key));
        cursor.onsuccess = () => {
          const at = cursor.result;
          db.close();
          resolve(at ? at.value : null);
        };
        cursor.onerror = () => {
          db.close();
          resolve(null);
        };
      };
      request.onerror = () => resolve(null);
    });
  }, key);

function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock', NEXT_PUBLIC_MOCK_DELAY_MS: DELAY_MS };
  for (const s of switches) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
  const child = spawn('npx', ['next', 'dev', '-p', PORT], { env, stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  child.stdout.on('data', () => {});
  child.stderr.on('data', () => {});
  return child;
}

function stopServer(child) {
  if (!child) return;
  try {
    if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill('SIGTERM');
  } catch {
    // already gone
  }
}

async function waitForServer() {
  for (let i = 0; i < 180; i += 1) {
    try {
      if ((await fetch(`${BASE}/forum`)).ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

let server = null;
let warmSource = null;
let warmFile = null;
(async () => {
  if (MUTANT !== null) {
    const mutant = MUTANTS[MUTANT];
    if (mutant === undefined) throw new Error(`no mutant called ${MUTANT}`);
    warmFile = mutant.file;
    warmSource = fs.readFileSync(warmFile, 'utf8');
    const cut = warmSource.replace(mutant.from, mutant.to);
    if (cut === warmSource) throw new Error('mutant anchor not found');
    fs.writeFileSync(warmFile, cut);
  }
  server = startServer();
  if (!(await waitForServer())) throw new Error(`the mock server on ${PORT} never answered`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const problems = [];
  let supabaseTried = 0;
  const contextFor = async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.route(/supabase\.(co|in)\//, (route) => {
      supabaseTried += 1;
      return route.abort();
    });
    await context.route(/^https:\/\//, (route) => (route.request().resourceType() === 'image' ? route.fulfill({ status: 200, contentType: 'image/gif', body: GIF }) : route.fallback()));
    await context.route(/\/api\/web\/live(\?|$)/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"items":[]}' }));
    await context.addInitScript(watch);
    return context;
  };
  try {
    // A first load compiles the routes, outside the timings.
    {
      const warmup = await contextFor();
      const page = await warmup.newPage();
      await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 240_000 });
      await page.goto(`${BASE}/media`, { waitUntil: 'load', timeout: 240_000 });
      await warmup.close();
    }

    // W1 and W2.
    const context = await contextFor();
    const page = await context.newPage();
    page.on('pageerror', (error) => problems.push(String(error)));
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') console.log(`  page ${message.type()}: ${message.text().slice(0, 200)}`);
    });
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    await page.waitForFunction(() => window.__forumAt !== null && window.__warmAt !== null, null, { timeout: 90_000 });
    const { forumAt, warmAt } = await page.evaluate(() => ({ forumAt: window.__forumAt, warmAt: window.__warmAt }));
    const inOrder = warmAt > forumAt;
    if (MUTANT === 'noready') {
      assert.ok(!inOrder, `RED expected under --mutant ${MUTANT}, but the warm-up still started after FORUM's read (${Math.round(warmAt)} > ${Math.round(forumAt)} ms)`);
      console.log(`  ok  (red as expected) under --mutant ${MUTANT} the warm-up started at ${Math.round(warmAt)} ms, before FORUM's board landed at ${Math.round(forumAt)} ms`);
    } else {
      assert.ok(inOrder, `the warm-up started at ${Math.round(warmAt)} ms, before FORUM's board landed at ${Math.round(forumAt)} ms`);
      pass(`W1 FORUM's board landed at ${Math.round(forumAt)} ms; the warm-up first looked at MEDIA's copies at ${Math.round(warmAt)} ms, after it`);
      let pool = null;
      for (let i = 0; i < 60 && pool === null; i += 1) {
        await page.waitForTimeout(1000);
        pool = await keptValue(page, 'guest:media.pool');
      }
      assert.ok(pool !== null && pool.data && Array.isArray(pool.data.rows) && pool.data.rows.length > 0 && pool.data.whole === true, `the whole stream was kept (guest:media.pool, whole); kept: ${pool === null ? 'nothing' : JSON.stringify({ rows: pool.data?.rows?.length, whole: pool.data?.whole, version: pool.version })}`);
      pass(`W2 the whole stream is kept in this browser before MEDIA is pressed (${pool.data.rows.length} rows)`);

      // W3: MEDIA draws its first screen and keeps its pictures; the next /forum asks for them before MEDIA is pressed.
      await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
      let first = null;
      for (let i = 0; i < 90 && first === null; i += 1) {
        await page.waitForTimeout(1000);
        first = await keptValue(page, 'guest:media.first');
      }
      assert.ok(first !== null && Array.isArray(first.data) && first.data.length > 0, "MEDIA kept its first screen's pictures (guest:media.first)");
      const wanted = new Set(first.data.map((each) => new URL(each).href));
      const asked = new Set();
      const again = await context.newPage();
      again.on('pageerror', (error) => problems.push(String(error)));
      again.on('request', (request) => {
        if (wanted.has(request.url())) asked.add(request.url());
      });
      await again.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
      for (let i = 0; i < 60 && asked.size < wanted.size; i += 1) await again.waitForTimeout(1000);
      const onForum = new URL(again.url()).pathname === '/forum';
      if (MUTANT === 'nopictures') {
        assert.ok(asked.size === 0, `RED expected under --mutant nopictures, but /forum still asked for ${asked.size} of the ${wanted.size} pictures`);
        console.log(`  ok  (red as expected) under --mutant nopictures /forum asked for none of MEDIA's ${wanted.size} kept pictures`);
      } else {
        assert.ok(onForum && asked.size === wanted.size, `/forum asked for ${asked.size} of MEDIA's ${wanted.size} kept pictures before MEDIA was pressed`);
        pass(`W3 MEDIA kept its first screen's ${wanted.size} pictures, and the next /forum asked for every one before MEDIA was pressed`);
      }

    }
    await context.close();
  } finally {
    await browser.close();
  }
  assert.equal(supabaseTried, 0, 'nothing tried to reach Supabase');
  assert.deepEqual(problems, [], 'no page errors');
  console.log(`\ndrive-media-warm: ${MUTANT !== null ? `red as expected under --mutant ${MUTANT}` : `${passed} passed`}`);
})()
  .catch((error) => {
    console.error(`DRIVE MEDIA WARM FAILED: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => {
    stopServer(server);
    if (warmSource !== null) fs.writeFileSync(warmFile, warmSource);
  });
