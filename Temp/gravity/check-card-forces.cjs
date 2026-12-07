/**
 * CYCLICAL OMEGA's card forces (`app/lib/backdrops/cyclical/card-forces.ts`, CYCLICAL scale piece B), proved in a real
 * browser on Chrome's software card (`--use-angle=swiftshader`, as check-gpu-gravity.cjs does): it proves the card path
 * is CORRECT; its speed is bench-card-forces.cjs's.
 *
 *   node Temp/gravity/check-card-forces.cjs        (through heavy-step: a browser step; its own limit, 240 s)
 *
 * Held here (Temp/gravity/card-page.js runs them in the page):
 *   1. the card's accelerations within 1e-4 (of the body's own pull, floored at 5% of the median pull) of allPairs at 64,
 *      512 and 1,000 bodies, one cardForces over all three sizes and back, and again after the bodies move (a stale read fails);
 *   2. a forced probe false gives pairsOrOctree's numbers exactly (512, and 1,500 which is past the octree line);
 *   3. a lost context falls back on the next call, and stays there;
 *   4. dispose loses the context; calls after it run on the CPU.
 * CARDFORCES_SRC points at a planted copy of card-forces.ts (Temp/cyclical/mutate-scale.cjs sets it).
 */
const fs = require('node:fs');
const path = require('node:path');
const { compile, ROOT } = require('./card-compile.cjs');

const LIMIT_MS = 240_000;
setTimeout(() => {
  console.error('check-card-forces: over its own time limit (240 s), stopped');
  process.exit(3);
}, LIMIT_MS).unref();

const OUT = compile();
const { chromium } = require('playwright-core');
const { findChrome, GL_ARGS } = require(path.join(ROOT, 'scripts', 'browser.cjs'));

const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>card forces</title>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/examples/jsm/":"/three/examples/jsm/"}}</script>
</head><body><script type="module" src="/page.js"></script></body></html>`;

function fileFor(url) {
  const p = decodeURIComponent(new URL(url).pathname);
  if (p === '/' || p === '/index.html') return { body: PAGE, type: 'text/html' };
  let file = null;
  if (p === '/page.js') file = path.join(__dirname, 'card-page.js');
  else if (p.startsWith('/out/')) file = path.join(OUT, p.slice(5));
  else if (p.startsWith('/three/')) file = path.join(ROOT, 'node_modules', 'three', p.slice(7));
  if (!file) return null;
  if (!path.extname(file) && fs.existsSync(`${file}.js`)) file = `${file}.js`;
  if (!fs.existsSync(file)) return null;
  return { body: fs.readFileSync(file), type: 'text/javascript' };
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: [...GL_ARGS, '--no-first-run', '--disable-extensions'] });
  let failed = true;
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.stack ? e.stack : e)));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.route('http://gravity.test/**', (route) => {
      const f = fileFor(route.request().url());
      if (!f) return route.fulfill({ status: 404, body: 'not here' });
      return route.fulfill({ status: 200, contentType: f.type, body: f.body });
    });
    await page.goto('http://gravity.test/', { waitUntil: 'commit' });
    // A page that fails to load (a syntax error, a missing module) never finishes: stop at the first page error instead of waiting.
    const broke = new Promise((_, reject) => {
      const t = setInterval(() => {
        if (errors.length) {
          clearInterval(t);
          reject(new Error(`the page failed: ${errors.join(' | ').slice(0, 500)}`));
        }
      }, 500);
      t.unref();
    });
    await Promise.race([page.waitForFunction(() => window.__gravity && window.__gravity.done, null, { timeout: LIMIT_MS - 20_000, polling: 250 }), broke]);
    const result = await page.evaluate(() => window.__gravity);
    for (const line of result.lines) console.log(line);
    for (const line of result.rows) console.log(`     ${line}`);
    if (errors.length) console.error(`page errors:\n${errors.join('\n')}`);
    if (result.fails.length) {
      for (const f of result.fails) console.error(`AssertionError: ${f}`);
    } else {
      failed = false;
      console.log('check-card-forces: OK');
    }
  } catch (error) {
    console.error(`AssertionError: the page did not finish: ${error && error.message}`);
  } finally {
    await browser.close();
  }
  process.exit(failed ? 1 : 0);
})();
