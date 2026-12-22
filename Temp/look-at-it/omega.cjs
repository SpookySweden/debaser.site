/*
 * LOOK AT IT, the shared half of `film.cjs` and `measure.cjs`: a mock dev server, one real browser on it, and OMEGA's own thread
 * read from outside. Nothing in the site's code is changed: the script the BROWSER is given is patched on its way (`context.route`),
 * so that the sky's thread leaves its state, its last picture and the far galaxies it drew where this can read them.
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const [WIDE, TALL] = [1920, 1080];
const EPOCH = Date.UTC(2026, 11, 5);

/* ---------------------------------------------------------------- the server */

const answers = async (base) => {
  try {
    return (await fetch(`${base}/forum`)).ok;
  } catch {
    return false;
  }
};

/** A mock server: `base` if given and up, else one of its own on a free port. */
async function serve(base) {
  if (base) {
    for (let n = 0; n < 60; n += 1) {
      if (await answers(base)) return { base, stop() {} };
      await sleep(2000);
    }
    throw new Error(`nothing answers on ${base}`);
  }
  const port = await new Promise((done) => {
    const probe = net.createServer().listen(0, () => {
      const { port: p } = probe.address();
      probe.close(() => done(p));
    });
  });
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  for (const name of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
  const child = spawn(process.execPath, [path.join(ROOT, 'node_modules/next/dist/bin/next'), 'dev', '-p', String(port)], { cwd: ROOT, env, stdio: 'ignore' });
  const own = `http://localhost:${port}`;
  for (let n = 0; n < 120; n += 1) {
    if (await answers(own)) return { base: own, stop: () => child.kill() };
    await sleep(2000);
  }
  child.kill();
  throw new Error('the mock server never answered');
}

/** A browser: Playwright's own where it is installed, else the machine's Chrome (GitHub's computers, the gaming PC, SERVER). */
function browserHere() {
  try {
    const { chromium } = require('playwright');
    if (fs.existsSync(chromium.executablePath())) return { chromium, chrome: {} };
  } catch {
    // (Not installed: the site's own playwright-core, which brings no browser.)
  }
  const { findChrome } = require('../../scripts/browser.cjs');
  return { chromium: require('playwright-core').chromium, chrome: { executablePath: process.env.LOOK_CHROME ?? findChrome() } };
}

/* ---------------------------------------------------------------- the patch */

/** The sky's thread, told to leave what it knows on `globalThis.__look`. Throws when the code has moved so far that it can't. */
function patch(source) {
  let out = source;
  let done = 0;
  const swap = (find, put) => {
    const next = out.replace(find, put);
    if (next !== out) done += 1;
    out = next;
  };
  const named = (name) => out.match(new RegExp(`\\(0, ([\\w$]+\\["${name}"\\])\\)`))?.[1] ?? 'undefined';
  swap(/function stepOmega\(state, values, env\) \{/, (m) => `${m}\n const __k = globalThis.__look ??= {}; __k.state = state; __k.values = values; __k.env = env; __k.fn ??= { dotPlace, dive, shareNow, depthOf, scaleOf, galaxyValues, dotAt: ${named('dotAt')}, galaxySeed: ${named('galaxySeed')}, specOfDot: ${named('specOfDot')}, goTo: ${named('goTo')} };`);
  swap(/(const long = Math\.max\(1\.5, [^;\n]*g\.long \* focal \* look\.grow\)+;)/, (m) => `${m} (globalThis.__lookFar ??= []).push([cx, cy, long, 0]);`);
  swap(/(if \(long < 1\.5 \|\| cx < -long \|\| cx > w \+ long[^\n]*continue;)/, (m) => `${m} (globalThis.__lookFar ??= []).push([cx, cy, long, 1]);`);
  swap(/(context\.putImageData\(image, 0, 0\);)/, (m) => `${m} if (globalThis.__look) { const k = globalThis.__look; k.far = globalThis.__lookFar ?? []; globalThis.__lookFar = []; k.w = image.width; k.h = image.height; k.pixels = pixels; k.ground = ground; k.frames = (k.frames ?? 0) + 1; k.onFrame?.(pixels, image.width, image.height); }`);
  // The kinds of world, as the ground itself knows them.
  swap(/function driveSeen\(state\) \{/, (m) => `${m}\n globalThis.__lookWorld = (s, k, p) => ${named('terrainWorld')}(s.terrain, s.systems, k, p);`);
  swap(/function dotAt\(([^)]*)\) \{/, (m) => `${m}\n globalThis.__lookMeetings = (cycle) => ${named('meetingsSoon')}(cycle, 200, () => performance.now());`);
  // `--white`: what the missing white (claude/missing-white) would change, shown without it: `#fff` read as `#ffffff`.
  if (process.argv.includes('--white')) swap(/function pixelFromHex\(value\) \{/, (m) => `${m} value = value.trim().replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i, '#$1$1$2$2$3$3');`);
  return { out, done };
}

/* ---------------------------------------------------------------- the page */

/**
 * OMEGA open at share `at` of a cycle, as Luke has it. `values`: knobs over his. Returns `sky`: the page, and the hands and eyes.
 */
async function open(options = {}) {
  const { at = 0.4, cell = 4, theme = 'signal', minutes = 10, detail = 'high', colours = 'true', values = {}, reduced = false, base = process.env.LOOK_BASE, cycle, more } = options;
  const server = await serve(base);
  const { chromium, chrome } = browserHere();
  const browser = await chromium.launch({ ...chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL }, deviceScaleFactor: 1, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const length = minutes * 60_000;
  // The moment: the next cycle, `at` of the way through, on the page's clock and the sky's thread's alike. (`+ boot`: it takes a while to open.)
  const share = (Date.now() - EPOCH) / length;
  // (`--cycle`: a cycle by its number, so that the same places come back on another day or another commit.)
  // (`more`: another script's own patch of what the browser is given, done before this one's: Temp/check-omega-laws.cjs.)
  const asked = cycle ?? (process.argv.includes('--cycle') ? Number(process.argv[process.argv.indexOf('--cycle') + 1]) : null);
  const by = ((asked ?? Math.floor(share) + 1) + at) * length - (Date.now() - EPOCH);
  const shift = (ms) => {
    const real = Date.now.bind(Date);
    globalThis.__by = ms;
    Date.now = () => (globalThis.__held !== undefined ? globalThis.__held : real() + globalThis.__by);
    globalThis.__real = real;
  };
  await context.addInitScript(shift, by);
  await context.addInitScript(
    ({ knobs, theme: worn }) => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify(knobs));
      if (worn !== '') localStorage.setItem('debaser.site.theme.v3', worn);
      const Real = window.Worker;
      window.Worker = class extends Real {
        constructor(...args) {
          super(...args);
          this.addEventListener('message', (event) => {
            if (event.data?.type === 'drawn') window.__drawn = (window.__drawn ?? 0) + 1;
            if (event.data?.type === 'failed') console.error(`THE SKY FAILED: ${event.data.message}`);
          });
          // Nothing is told to the thread before its clock has been moved (else it opens on the real cycle, and jumps).
          const kept = [];
          this.postMessage = (message, ...rest) => {
            if (message?.type === 'init') window.__sky = this;
            if (window.__clockSet !== true) return void kept.push([message, ...rest]);
            return Real.prototype.postMessage.call(this, message, ...rest);
          };
          const go = setInterval(() => {
            if (window.__clockSet !== true) return;
            clearInterval(go);
            for (const each of kept.splice(0)) Real.prototype.postMessage.call(this, ...each);
          }, 10);
          setTimeout(() => (window.__clockSet = true), 15_000);
        }
      };
    },
    // (`_d`: a copy written today: an older one in MIX is read as TRUE, `store.ts`.)
    { knobs: { _d: 4, minutes, detail, cell, colours, ...values }, theme },
  );
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  let patched = 0;
  await context.route(/_next\/static\/.*\.js/, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    const { out, done } = patch(more === undefined ? body : more(body));
    patched += done;
    await route.fulfill({ response, body: out });
  });
  await context.addInitScript(() => addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '.bars-foot, .dock, nextjs-portal { visibility: hidden !important }' }))));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => message.type() === 'error' && /SKY FAILED/.test(message.text()) && errors.push(message.text()));
  page.on('worker', (worker) => worker.evaluate(shift, by).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
  await page.goto(`${server.base}/forum`, { waitUntil: 'load', timeout: 180_000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60_000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.mouse.move(WIDE / 2, TALL / 2);

  let thread = null;
  for (let n = 0; n < 120 && thread === null; n += 1) {
    for (const worker of page.workers()) if (await worker.evaluate(() => globalThis.__look?.pixels !== undefined).catch(() => false)) thread = worker;
    await sleep(500);
  }
  if (thread === null) throw new Error(`the sky never showed itself (${patched} of 6 places patched): the code in omega.cjs patch() has moved`);

  const sky = { page, context, browser, server, errors, cell, minutes, length, thread };
  sky.sleep = sleep;
  sky.close = async () => {
    await browser.close();
    server.stop();
  };
  /** Asked in the sky's thread. */
  sky.ask = (fn, arg) => thread.evaluate(fn, arg);
  /** The clock put to share `f` of the cycle it is in (`turn`: so many cycles on). */
  sky.setHour = async (f, turn = 0) => {
    const step = ({ f: to, turn: on, length: ms, epoch }) => {
      const now = (globalThis.__held ?? globalThis.__real() + globalThis.__by) - epoch;
      const want = (Math.floor(now / ms) + on + to) * ms + epoch;
      if (globalThis.__held !== undefined) globalThis.__held = want;
      globalThis.__by = want - globalThis.__real();
    };
    const arg = { f, turn, length, epoch: EPOCH };
    await Promise.all([page.evaluate(step, arg), thread.evaluate(step, arg)]);
    await sleep(1500);
  };
  sky.hour = () => sky.ask(({ ms, epoch }) => (((Date.now() - epoch) / ms) % 1), { ms: length, epoch: EPOCH });
  /** The universe's clock stopped (the galaxy's own bodies go on). */
  sky.hold = async (on) => {
    const step = (held) => {
      if (held) globalThis.__held = Date.now();
      else if (globalThis.__held !== undefined) {
        globalThis.__by = globalThis.__held - globalThis.__real();
        globalThis.__held = undefined;
      }
    };
    await Promise.all([page.evaluate(step, on), thread.evaluate(step, on)]);
  };
  /** An action of the settings window's keys, or the wheel's, said straight to the sky. */
  sky.act = (name) => page.evaluate((n) => window.__sky.postMessage({ type: 'action', name: n }), name);
  /** The words on the screen. */
  sky.words = () =>
    page.evaluate(() => {
      const of = (n) => document.querySelector(`[data-cyclical-${n}]`)?.textContent ?? null;
      const lines = [...document.querySelectorAll('[data-cyclical-line]')].map((e) => e.textContent);
      return { title: of('title'), lines, clock: of('clock'), galaxy: of('galaxy'), where: of('where'), width: of('width'), live: of('live'), card: document.querySelector('[data-omega-inspect]')?.innerText?.slice(0, 160) ?? null };
    });
  sky.point = async (x, y) => {
    await page.mouse.move(x * cell, y * cell);
    const was = await page.evaluate(() => window.__drawn);
    await page.waitForFunction((n) => window.__drawn >= n + 2, was, { polling: 30, timeout: 10_000 }).catch(() => {});
  };
  sky.wheel = (inward) => page.mouse.wheel(0, inward ? -100 : 100);
  /** `n` rolls of the wheel, `gap` ms apart. */
  sky.roll = async (n, gap = 110) => {
    for (let k = 0; k < Math.abs(n); k += 1) {
      await sky.wheel(n > 0);
      await sleep(gap);
    }
  };
  /** Where you are, in numbers. */
  sky.see = () =>
    sky.ask(() => {
      const k = globalThis.__look;
      const s = k.state;
      const v = s.galaxy?.visit ?? null;
      const f = k.fn.shareNow(s.cosmos, k.values);
      const planet = v !== null && v.planet >= 0 ? s.galaxy.systems[v.system].planets[v.planet] : null;
      const c = v?.terrain?.c ?? null;
      const far = k.far.map((g) => +g[2].toFixed(1)).sort((a, b) => b - a);
      return {
        rung: s.rung, scale: ['COSMOS', 'GALAXY', 'SYSTEM', 'PLANET'][k.fn.scaleOf(s)], z: +s.cosmos.root.cam.z.toFixed(2), hour: +f.toFixed(4), dot: s.dot, seed: s.seed,
        stage: s.phase?.place.stage ?? null, age: s.phase?.age ?? null, lifeF: s.phase?.life?.f ?? null,
        system: v?.system ?? -1, planet: v?.planet ?? -1, zoom: v?.zoom ?? null, arrive: v?.arrive ?? null,
        ground: c === null ? null : { t: [...c.t], held: c.held !== null }, seed2: planet?.seed ?? null,
        far: { drawn: far.length, biggest: far.slice(0, 5), over4: far.filter((n) => n > 4).length }, w: k.w, h: k.h,
      };
    });
  /**
   * Galaxies on the web now, the biggest lit ones first. `wants`: { stage, kind, late } any of them; HOME never.
   */
  sky.galaxies = (wants = {}) =>
    sky.ask((w) => {
      const { state, values, env, fn } = globalThis.__look;
      const { cosmos } = state;
      const { matter } = cosmos.cycle;
      const out = [];
      for (let i = 0; i < matter.n; i += 1) {
        if (cosmos.rails.matterIn[i] === 1) continue;
        const p = fn.dotAt(cosmos, i, env);
        if (p.x < env.w * 0.12 || p.x > env.w * 0.88 || p.y < env.h * 0.12 || p.y > env.h * 0.8) continue;
        const place = fn.dotPlace(cosmos, i, values);
        if (w.stage !== undefined && place.stage !== w.stage) continue;
        const seed = fn.galaxySeed(cosmos.u, cosmos.n, matter, i);
        if (seed === 1998) continue;
        out.push({ i, x: p.x, y: p.y, stage: place.stage, age: place.age, seed, ignite: cosmos.cycle.ignite[i], swallow: cosmos.cycle.swallow[i] });
      }
      const keep = out.filter((g) => (w.outlives === undefined || g.swallow > w.outlives) && (w.takenBy === undefined || g.swallow < w.takenBy));
      const step = Math.max(1, Math.floor(keep.length / 400));
      const few = keep.filter((_, n) => n % step === 0);
      for (const g of few) {
        const spec = fn.specOfDot(cosmos.cycle, matter, g.i, g.seed);
        g.kind = spec.kind;
        g.heart = spec.heart?.r ?? 0;
      }
      return few.filter((g) => w.kind === undefined || g.kind === w.kind).slice(0, 60);
    }, wants);
  /** The great meetings under way at this hour: { i, j, start, end, len }. */
  sky.meetings = async () => {
    for (let n = 0; n < 40; n += 1) {
      const list = await sky.ask(() => globalThis.__lookMeetings?.(globalThis.__look.state.cosmos.cycle) ?? null);
      if (list !== null) return list;
      await sleep(200);
    }
    return [];
  };
  /** Rolled in on dot `i` with the wheel, the pointer kept on it, until inside. */
  sky.into = async (i, gap = 60) => {
    for (let n = 0; n < 140; n += 1) {
      const s = await sky.ask((d) => {
        const { state, env, fn } = globalThis.__look;
        const p = state.rung === 'cosmos' ? fn.dotAt(state.cosmos, d, env) : { x: env.w / 2, y: env.h / 2 };
        return { rung: state.rung, x: p.x, y: p.y };
      }, i);
      if (s.rung === 'galaxy') break;
      await page.mouse.move(s.x * cell, s.y * cell);
      if (n % 3 === 0) await sleep(40);
      // (Slid off the screen, on a busy machine: back out a little, and on again.)
      const lost = s.x < 4 || s.y < 4 || s.x > WIDE / cell - 4 || s.y > TALL / cell - 4;
      if (n % 45 === 44 && s.rung === 'cosmos') {
        // (Not in after so many: all the way out, and begin again.)
        for (let k = 0; k < 20; k += 1) await sky.act('wheel-out');
        await sleep(1500);
        continue;
      }
      if (s.rung === 'cosmos') await sky.act(lost ? 'wheel-out' : 'wheel-in');
      await sleep(gap);
    }
    await sleep(800);
    await page.mouse.move(WIDE / 2, TALL / 2);
    const s = await sky.see();
    if (s.rung !== 'galaxy') throw new Error(`never got into galaxy ${i}: ${JSON.stringify(s)}`);
    return s;
  };
  /** The kind of world a planet is (null: no ground; its rivers and seas may still be being made: asked again for a while). */
  sky.kind = async (system, planet) => {
    for (let n = 0; n < 12; n += 1) {
      const kind = await sky.ask(({ k, p }) => globalThis.__lookWorld?.(globalThis.__look.state.galaxy, k, p)?.kind ?? null, { k: system, p: planet }).catch(() => null);
      if (kind !== null) return kind;
      await sleep(120);
    }
    return null;
  };
  /** Down from orbit with the wheel until the ground is `to` radii off (1: the surface), or no nearer. */
  sky.down = async (to = 1.02, gap = 140) => {
    let last = null;
    for (let n = 0; n < 90; n += 1) {
      const away = await sky.away();
      if (away !== null && away <= to) break;
      if (n > 60 && away !== null && away === last) break;
      last = away;
      await sky.wheel(true);
      await sleep(gap);
    }
    await sleep(1500);
    return sky.away();
  };
  sky.away = () => sky.ask(() => (globalThis.__debaserDriveSeen ??= {}).away ?? null);
  sky.day = () => sky.ask(() => (globalThis.__debaserDriveSeen ??= {}).day ?? null);
  /** SANDBOX opened by its own key; its speed (world seconds a second) and PAUSE. */
  sky.sandbox = async () => {
    const SETTINGS = '[data-dock-window="aquarium"]';
    if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(`${SETTINGS} [data-backdrop-knob="sandbox"]`).click();
    await page.waitForSelector('[data-sandbox-strip]', { timeout: 15_000 });
    await page.mouse.move(WIDE / 2, TALL / 2);
  };
  sky.pace = (seconds) => page.locator('[data-sandbox-pace]').fill(String(Number(Math.log10(seconds).toFixed(4))));
  sky.press = (key) => page.evaluate((k) => document.querySelector(`[data-sandbox-key="${k}"]`).click(), key);
  /** Worlds of this galaxy with ground: { system, planet, kind, near }. */
  sky.worlds = () =>
    sky.ask(() => {
      const { state } = globalThis.__look;
      const g = state.galaxy;
      return g.systems.map((s, k) => ({ system: k, planets: s.planets.length, how: g.sb.how[k] })).filter((s) => s.planets > 0 && s.how === 0);
    });
  /** Flown to a system's planet (-1: its sun), as a click on it does (`goTo`). */
  sky.fly = async (system, planet = -1, wait = 7000) => {
    await sky.ask(
      ({ system: k, planet: p }) => {
        const { state, values, fn } = globalThis.__look;
        fn.goTo(state.galaxy, k, fn.galaxyValues(state, values), p);
      },
      { system, planet },
    );
    await sleep(wait);
    return sky.see();
  };
  return sky;
}

/* ---------------------------------------------------------------- pictures, films and sheets */

const ffmpeg = (args) =>
  new Promise((done, fail) => {
    const child = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'pipe'] });
    let said = '';
    child.stderr.on('data', (d) => (said += d));
    child.on('exit', (code) => (code === 0 ? done() : fail(new Error(said))));
  });

/** Films the page while `act` runs: every picture Chrome shows, at its own time. */
async function film(sky, out, act, { width = 1920, crf = 26 } = {}) {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'look-'));
  const cdp = await sky.context.newCDPSession(sky.page);
  const reel = [];
  cdp.on('Page.screencastFrame', (shot) => {
    const file = path.join(dir, `${reel.length}.jpg`);
    fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
    reel.push({ file, t: shot.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: shot.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: WIDE, maxHeight: TALL });
  try {
    await act();
  } finally {
    await cdp.send('Page.stopScreencast').catch(() => {});
    await cdp.detach().catch(() => {});
  }
  const list = reel.map((r, n) => `file '${r.file}'\nduration ${Math.max(0.001, (reel[n + 1]?.t ?? r.t + 0.1) - r.t).toFixed(4)}`).join('\n');
  fs.writeFileSync(path.join(dir, 'list.txt'), `${list}\nfile '${reel[reel.length - 1].file}'\n`);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  await ffmpeg(['-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-vf', `fps=20,scale=${width}:-2:flags=neighbor`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
  fs.rmSync(dir, { recursive: true, force: true });
  return { pictures: reel.length, seconds: reel.length ? reel[reel.length - 1].t - reel[0].t : 0 };
}

/** A contact sheet as JPG: `cards` [{ png: Buffer, lines: [...] }], large words under each. */
async function sheet(sky, out, title, cards, columns = 3, each = 960) {
  const context = await sky.browser.newContext({ viewport: { width: columns * (each + 20) + 20, height: 900 } });
  const page = await context.newPage();
  const safe = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = cards.map((c) => `<div style="width:${each}px"><img style="width:${each}px;display:block" src="data:image/png;base64,${c.png.toString('base64')}"><div style="font-size:30px;font-weight:bold;color:#fff">${safe(c.lines[0])}</div>${c.lines.slice(1).filter(Boolean).map((l) => `<div>${safe(l)}</div>`).join('')}</div>`).join('');
  await page.setContent(`<body style="margin:20px;background:#333;color:#ddd;font:20px/1.3 monospace;overflow-wrap:anywhere"><h1 style="margin:0 0 16px;font-size:44px;color:#ffd070">${safe(title)}</h1><div style="display:flex;flex-wrap:wrap;gap:20px">${html}</div></body>`, { waitUntil: 'load' });
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  await page.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 86 });
  await context.close();
}

module.exports = { open, film, sheet, serve, sleep, browserHere, WIDE, TALL, ROOT };
