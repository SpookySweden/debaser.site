/**
 * Measures (asserts nothing) CYCLICAL scale: whole OMEGA galaxy frames (step + drawing, 455 x 256) with 100/200/400/800/1600
 * live bodies for the plain loop, A (the grid), A with the octree and A with B (cardForces), then card-forces.ts's own
 * ms per call at 512, 1,000 and 4,000 bodies against allPairs. In Chrome on the machine's own card (ANGLE D3D11; `--soft`
 * for the software card), the machine labelled by the page's first line.
 *
 *   node Temp/cyclical/bench-scale.cjs [--soft] [--counts 100,200] [--bodies 512,1000]
 *   (through heavy-step --alone, on the gaming PC: a timing step; its own limit 12 minutes)
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

setTimeout(() => {
  console.error('bench-scale: over its own time limit (12 min), stopped');
  process.exit(3);
}, 12 * 60_000).unref();

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'dive-esm-out');
const soft = process.argv.includes('--soft');
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);

const c = spawnSync(
  process.execPath,
  [
    path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'),
    'app/lib/backdrops/cyclical/dive.ts',
    'app/lib/backdrops/cyclical/def.ts',
    'app/lib/backdrops/cyclical/card-forces.ts',
    'app/lib/backdrops/cyclical/live-step.ts',
    'app/lib/backdrops/cyclical/octree.ts',
    'app/lib/backdrops/starfieldplus/def.ts',
    'app/lib/backdrops/knobs.ts',
    'app/lib/backdrops/engine.ts',
    '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'es2020', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict',
  ],
  { cwd: ROOT, encoding: 'utf8' },
);
if (c.status !== 0) {
  console.error(c.stdout, c.stderr);
  process.exit(1);
}

const { chromium } = require('playwright-core');
const { findChrome } = require(path.join(ROOT, 'scripts', 'browser.cjs'));

const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>scale bench</title>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/examples/jsm/":"/three/examples/jsm/"}}</script>
</head><body><script type="module" src="/page.js"></script></body></html>`;

function fileFor(url) {
  const p = decodeURIComponent(new URL(url).pathname);
  if (p === '/' || p === '/index.html') return { body: PAGE, type: 'text/html' };
  let file = null;
  if (p === '/page.js') file = path.join(__dirname, 'bench-scale-page.js');
  else if (p.startsWith('/out/')) file = path.join(OUT, 'backdrops', p.slice(5));
  else if (p.startsWith('/three/')) file = path.join(ROOT, 'node_modules', 'three', p.slice(7));
  else file = path.join(OUT, p); // modules that import from outside backdrops/ (../shell/bridge, ../ui/themes)
  if (!file) return null;
  if (!path.extname(file) && fs.existsSync(`${file}.js`)) file = `${file}.js`;
  else if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    // A folder's index, served at the folder's own address: its relative imports are made absolute so they resolve inside it.
    const text = fs.readFileSync(path.join(file, 'index.js'), 'utf8').replace(/(from\s+['"])(\.{1,2}\/[^'"]*)(['"])/g, (_, a, spec, b) => `${a}${path.posix.normalize(`${p}/${spec}`)}${b}`);
    return { body: text, type: 'text/javascript' };
  }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    console.error(`bench-scale: not served: ${p}`);
    return null;
  }
  return { body: fs.readFileSync(file), type: 'text/javascript' };
}

(async () => {
  const angle = soft ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu'];
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: [...angle, '--no-first-run', '--disable-extensions'] });
  let failed = true;
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.stack ? e.stack : e)));
    await page.route('http://scale.test/**', (route) => {
      let f = null;
      try {
        f = fileFor(route.request().url());
      } catch (error) {
        return route.fulfill({ status: 500, body: String(error) });
      }
      if (!f) return route.fulfill({ status: 404, body: 'not here' });
      return route.fulfill({ status: 200, contentType: f.type, body: f.body });
    });
    const query = [arg('--counts') && `counts=${arg('--counts')}`, arg('--bodies') && `bodies=${arg('--bodies')}`].filter(Boolean).join('&');
    await page.goto(`http://scale.test/${query ? `?${query}` : ''}`, { waitUntil: 'commit' });
    page.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text());
    });
    page.on('requestfailed', (r) => {
      if (/\/(out|three)\//.test(r.url())) errors.push(`request failed: ${r.url()} ${r.failure() && r.failure().errorText}`);
    });
    page.on('response', (r) => {
      if (r.status() >= 400 && /\/(out|three)\//.test(r.url())) errors.push(`${r.status()} ${r.url()}`);
    });
    await Promise.race([
      page.waitForFunction(() => window.__bench && window.__bench.done, null, { timeout: 11 * 60_000, polling: 1000 }),
      new Promise((_, reject) => {
        // A stall: no new line for 3 minutes.
        let seen = -1;
        let since = Date.now();
        const t = setInterval(async () => {
          const n = await page.evaluate(() => (window.__bench ? window.__bench.lines.length : -2)).catch(() => -3);
          if (n !== seen) {
            seen = n;
            since = Date.now();
          } else if (Date.now() - since > 180_000) {
            clearInterval(t);
            page.evaluate(() => (window.__bench ? window.__bench.lines : [])).then((l) => reject(new Error(`stalled after: ${l.join(' / ')}`)), () => reject(new Error('stalled')));
          }
        }, 5000);
        t.unref();
      }),
      new Promise((_, reject) => {
        const t = setInterval(() => {
          if (errors.length) {
            clearInterval(t);
            reject(new Error(`the page failed: ${errors.join(' | ').slice(0, 600)}`));
          }
        }, 1000);
        t.unref();
      }),
    ]);
    const result = await page.evaluate(() => window.__bench);
    for (const line of result.lines) console.log(line);
    if (errors.length) console.error(`page errors:\n${errors.join('\n')}`);
    failed = result.lines.length === 0 || errors.length > 0;
  } catch (error) {
    console.error(`bench-scale: the page did not finish: ${error && error.message}`);
  } finally {
    await browser.close();
  }
  process.exit(failed ? 1 : 0);
})();
