/**
 * CYCLICAL OMEGA's gravity on the graphics card (`app/lib/backdrops/cyclical/gpu-gravity.ts`), proved in a real browser
 * (the GRAVITY lane, push 3). The card is off for our jobs (its fan), so this runs on Chrome's software card
 * (`--use-angle=swiftshader`): it proves the card path is CORRECT; its frame times wait for the real card.
 *
 *   node Temp/gravity/check-gpu-gravity.cjs        (through heavy-step: a browser step; its own limit, 240 s)
 *
 * Held here (Temp/gravity/gpu-page.js runs them in the page):
 *   1. the card path runs here (probe true, path 'card');
 *   2. card and CPU agree: the same positions within float tolerance for 1,000 steps at 512 bodies;
 *   3. readback is exactly one frame late: after frame k the card's bodies are the CPU's after k-1, not k, not k-2;
 *   4. probe false gives the CPU path, number for number;
 *   5. a merge on the card keeps mass and momentum (two bodies; three at once); a hole swallowing a heavier sun keeps the
 *      sun's id and becomes a hole;
 *   6. rewind on the card: a restore undoes a merge and the replay repeats bit for bit;
 *   7. edits on the card: add, set, remove land before the next step.
 * The modules are compiled to browser modules first (tsc, no bundler), served from disk to the page; three from
 * node_modules. GRAVITY_GPU_OUT points at another compile (only Temp/gravity/prove.cjs gpu sets it, for planted bugs).
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const LIMIT_MS = 240_000;
setTimeout(() => {
  console.error('check-gpu-gravity: over its own time limit (240 s), stopped');
  process.exit(3);
}, LIMIT_MS).unref();

const ROOT = path.join(__dirname, '..', '..');
const SRC = path.join(ROOT, 'app', 'lib', 'backdrops');
const OUT = process.env.GRAVITY_GPU_OUT || path.join(__dirname, 'gpu-out');

if (!process.env.GRAVITY_GPU_OUT) {
  const c = spawnSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), path.join(SRC, 'cyclical', 'gpu-gravity.ts'), '--outDir', OUT, '--rootDir', SRC, '--module', 'es2020', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--strictNullChecks'], { encoding: 'utf8' });
  if (c.status !== 0) {
    console.error(c.stdout, c.stderr);
    process.exit(1);
  }
}
if (!fs.existsSync(path.join(OUT, 'cyclical', 'gpu-gravity.js'))) {
  console.error(`Cannot find module ${path.join(OUT, 'cyclical', 'gpu-gravity.js')}`);
  process.exit(1);
}

const { chromium } = require('playwright-core');
const { findChrome, GL_ARGS } = require(path.join(ROOT, 'scripts', 'browser.cjs'));

const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>gravity</title>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/examples/jsm/":"/three/examples/jsm/"}}</script>
</head><body><script type="module" src="/page.js"></script></body></html>`;

function fileFor(url) {
  const p = decodeURIComponent(new URL(url).pathname);
  if (p === '/' || p === '/index.html') return { body: PAGE, type: 'text/html' };
  let file = null;
  if (p === '/page.js') file = path.join(__dirname, 'gpu-page.js');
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
    await page.goto('http://gravity.test/', { waitUntil: 'commit' }); // the test runs in the page's module: don't wait for its load
    await page.waitForFunction(() => window.__gravity && window.__gravity.done, null, { timeout: LIMIT_MS - 20_000, polling: 250 });
    const result = await page.evaluate(() => window.__gravity);
    for (const line of result.lines) console.log(line);
    if (errors.length) console.error(`page errors:\n${errors.join('\n')}`);
    if (result.fails.length) {
      for (const f of result.fails) console.error(`AssertionError: ${f}`);
    } else {
      failed = false;
    }
  } catch (error) {
    console.error(`AssertionError: the page did not finish: ${error && error.message}`);
  } finally {
    await browser.close();
  }
  process.exit(failed ? 1 : 0);
})();
