/**
 * Frame times of CYCLICAL OMEGA's gravity on the graphics card (`app/lib/backdrops/cyclical/gpu-gravity.ts`), on the
 * machine's own card (ANGLE D3D11; `--soft` for Chrome's software card instead). The GRAVITY lane, push 3's owed numbers.
 *
 *   node Temp/gravity/bench-gpu.cjs [--soft]     (through heavy-step --alone, on the gaming PC: a timing step)
 *
 * For 512, 4,096 and 16,384 bodies (a sun and light planets on near-round orbits, merges on, one step a frame at x1):
 *   back to back: ms a frame when nothing waits between frames (the card's own pace, collecting each read);
 *   paced: frames at the browser's own frame rate, how long each `advance` takes and how many reads were not yet
 *   done one frame later (the readback delay).
 * Prints one line a size, labelled with the renderer. Its own limit: 240 s.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const LIMIT_MS = 240_000;
setTimeout(() => {
  console.error('bench-gpu: over its own time limit (240 s), stopped');
  process.exit(3);
}, LIMIT_MS).unref();

const ROOT = path.join(__dirname, '..', '..');
const SRC = path.join(ROOT, 'app', 'lib', 'backdrops');
const OUT = path.join(__dirname, 'gpu-out');
const soft = process.argv.includes('--soft');

const c = spawnSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), path.join(SRC, 'cyclical', 'gpu-gravity.ts'), '--outDir', OUT, '--rootDir', SRC, '--module', 'es2020', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--strictNullChecks'], { encoding: 'utf8' });
if (c.status !== 0) {
  console.error(c.stdout, c.stderr);
  process.exit(1);
}

const { chromium } = require('playwright-core');
const { findChrome } = require(path.join(ROOT, 'scripts', 'browser.cjs'));

const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>gravity bench</title>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/examples/jsm/":"/three/examples/jsm/"}}</script>
</head><body><script type="module" src="/page.js"></script></body></html>`;

function fileFor(url) {
  const p = decodeURIComponent(new URL(url).pathname);
  if (p === '/' || p === '/index.html') return { body: PAGE, type: 'text/html' };
  let file = null;
  if (p === '/page.js') file = path.join(__dirname, 'bench-gpu-page.js');
  else if (p.startsWith('/out/')) file = path.join(OUT, p.slice(5));
  else if (p.startsWith('/three/')) file = path.join(ROOT, 'node_modules', 'three', p.slice(7));
  if (!file) return null;
  if (!path.extname(file) && fs.existsSync(`${file}.js`)) file = `${file}.js`;
  if (!fs.existsSync(file)) return null;
  return { body: fs.readFileSync(file), type: 'text/javascript' };
}

(async () => {
  // The drives' real-card arguments (scripts/drive-starfield-default.cjs --gpu).
  const angle = soft ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu'];
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: [...angle, '--no-first-run', '--disable-extensions'] });
  let failed = true;
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.stack ? e.stack : e)));
    await page.route('http://gravity.test/**', (route) => {
      const f = fileFor(route.request().url());
      if (!f) return route.fulfill({ status: 404, body: 'not here' });
      return route.fulfill({ status: 200, contentType: f.type, body: f.body });
    });
    await page.goto('http://gravity.test/', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__bench && window.__bench.done, null, { timeout: LIMIT_MS - 20_000, polling: 500 });
    const result = await page.evaluate(() => window.__bench);
    for (const line of result.lines) console.log(line);
    if (errors.length) console.error(`page errors:\n${errors.join('\n')}`);
    failed = result.lines.length === 0 || errors.length > 0 || result.failed;
  } catch (error) {
    console.error(`bench-gpu: the page did not finish: ${error && error.message}`);
  } finally {
    await browser.close();
  }
  process.exit(failed ? 1 : 0);
})();
