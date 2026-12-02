/*
 * R1201-34 measure (SPEC-backgrounds.md; the coordinator, 2026-12-02: POP as STARFIELDPLUS's default is measured before
 * anything is built): what STARFIELDPLUS costs in a real browser as it comes, on the POP look, and on POP with GRID 3, at
 * 1366 x 768 and 1920 x 1080. Frames a second, 95% of frames within, and how much of each second the page's main thread is
 * busy, measured the way scripts/drive-starfieldplus.cjs measures. A measure, not a check: it prints and fails only on page
 * errors or no background.
 *
 *   node scripts/drive-starfieldplus-pop-speed.cjs --serve                       (starts its own mock dev server on 3418)
 *   node scripts/drive-starfieldplus-pop-speed.cjs --base http://localhost:3418  (a server already running)
 *
 * For a local dev server on mock data only (a dev server: frame rates below a built site's). It signs nobody in and nothing may reach the live database.
 */
const { chromium } = require('playwright-core');
const { spawn, execSync } = require('node:child_process');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const PORT = '3418';
const SERVE = args.includes('--serve');
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : `http://localhost:${PORT}`;
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('A local mock dev server only.');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// The POP look's numbers (app/lib/backdrops/starfieldplus/def.ts, looks 'pop'), with AFTERGLOW at its default of 10.
const POP = { drift: 76, spin: -40, time: 1, systems: 320, planets: 7, moons: true, orbits: 35, stars: 360, twinkle: 100, glow: 100, size: 5, cell: 2, colours: 'rainbow', dust: 0, nebulae: 0, afterglow: 10 };
const LOOKS = [
  // Since R1201-34 (2026-12-02) STARFIELDPLUS comes as POP on GRID 3, so this row and the last measure the same look.
  ['as it comes', null],
  ['POP', POP],
  ['POP on GRID 3', { ...POP, cell: 3 }],
];

async function measure(page, seconds) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const before = await metric();
  const frames = await page.evaluate(
    (ms) =>
      new Promise((resolve) => {
        const gaps = [];
        let last = performance.now();
        const end = last + ms;
        const tick = (now) => {
          gaps.push(now - last);
          last = now;
          if (now < end) requestAnimationFrame(tick);
          else resolve(gaps);
        };
        requestAnimationFrame(tick);
      }),
    seconds * 1000,
  );
  const after = await metric();
  const busy = ((after.TaskDuration - before.TaskDuration) / (after.Timestamp - before.Timestamp)) * 1000;
  frames.sort((a, b) => a - b);
  const mean = frames.reduce((s, g) => s + g, 0) / frames.length;
  await cdp.detach();
  return { fps: 1000 / mean, p95: frames[Math.floor(frames.length * 0.95)], busy };
}

function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '' };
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
      const response = await fetch(`${BASE}/forum`);
      if (response.ok) return true;
    } catch {
      // not up yet
    }
    await sleep(2000);
  }
  return false;
}

(async () => {
  const server = SERVE ? startServer() : null;
  if (server && !(await waitForServer())) {
    stopServer(server);
    throw new Error(`the mock dev server did not answer on ${BASE}`);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  let failed = false;
  try {
    for (const [width, height] of [[1366, 768], [1920, 1080]]) {
      for (const [name, values] of LOOKS) {
        const context = await browser.newContext({ viewport: { width, height } });
        const kept = { 'debaser.site.backdrop.v2': 'starfieldplus', ...(values ? { 'debaser.site.backdrop.starfieldplus.v1': JSON.stringify(values) } : {}) };
        await context.addInitScript((seed) => {
          try {
            if (!sessionStorage.getItem('seeded')) {
              for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, value);
              sessionStorage.setItem('seeded', '1');
            }
          } catch (error) {
            // No storage: the line below says there was no background.
          }
        }, kept);
        await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(String(error)));
        await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
        const canvas = await page.waitForSelector('.backdrop-canvas', { timeout: 60000 }).catch(() => null);
        if (canvas === null || errors.length > 0) {
          failed = true;
          console.log(`  FAIL ${width}x${height} ${name}: ${canvas === null ? 'no background drawn' : errors.join(' | ')}`);
        } else {
          await sleep(4000);
          const rounds = [];
          for (let n = 0; n < 3; n += 1) rounds.push(await measure(page, 5));
          rounds.sort((a, b) => a.fps - b.fps);
          const mid = rounds[1];
          console.log(`  ${width}x${height} ${name}: ${mid.fps.toFixed(1)} frames a second (95% within ${mid.p95.toFixed(1)} ms), main thread busy ${(mid.busy / 10).toFixed(0)}% (rounds ${rounds.map((r) => r.fps.toFixed(1)).join(' ')} fps)`);
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
    stopServer(server);
  }
  if (failed) process.exitCode = 1;
})();
