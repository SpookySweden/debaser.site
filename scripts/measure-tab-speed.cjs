/*
 * Times a press on a top-bar key until the new page shows (Luke, 2026-12-23: "look into decreasing the loading delay switching
 * between top bar tabs like from forum to project to media etc"). A measurement, not a check: it prints numbers and judges
 * nothing. Compare runs made on the same kind of machine only.
 *
 *   node Temp/run-mock-drive.cjs scripts/measure-tab-speed.cjs --built          (the BUILT site: the dev server says nothing)
 *   ... --no-tile      leave out the still-background runs (half the time)
 *
 * Lands on /forum, waits for the page to go quiet, then presses FORUM > PROJECTS > MEDIA > DOCS > STREAM > FORUM twice: the
 * first round is COLD (never been there in this tab), then three WARM ones, of which the middle value is printed. For each press:
 *   lit      ms until the pressed key is painted lit
 *   shown    ms until the new page is painted (its own hidden heading is there)
 *   settled  ms until the page's words last changed (what was still arriving or being read)
 *   busy     ms of long tasks (the processor blocked) in that time
 *   and every request the press caused, by kind.
 *   work     ms of the page's own thread by what it was doing, in the press's first paint: script, style, layout, paint
 * Twice over: as the machine is, and with the processor slowed 4x and 60 ms added to every request (a laptop away from home);
 * each with the background a new browser gets (STARFIELDPLUS) and with the still TILE, to see what the background costs.
 * The fleet has no graphics card, so a moving background costs more there than on a machine with one.
 */
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3321';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const PAGES = [
  { key: 'PROJECTS', href: '/projects', heading: 'DEBASER.SITE // PROJECTS' },
  { key: 'MEDIA', href: '/media', heading: 'DEBASER.SITE // MEDIA' },
  { key: 'DOCS', href: '/docs', heading: 'DEBASER.SITE // DOCS' },
  { key: 'STREAM', href: '/stream', heading: 'DEBASER.SITE // STREAM' },
  { key: 'FORUM', href: '/forum', heading: 'DEBASER.SITE // MESSAGE BOARD' },
];
const PROFILES = [
  { name: 'AS IS', cpu: 1, latency: 0 },
  { name: 'SLOW PROCESSOR (4x) + 60 ms', cpu: 4, latency: 60 },
];

const seed = (backdrop) => `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
    localStorage.setItem('debaser-modules-v2', JSON.stringify({ on: { home: true, docs: true }, colours: {} }));
    localStorage.setItem('debaser-companion', JSON.stringify({ computer: false, phone: false }));
    localStorage.setItem('debaser.site.backdrop.v3', '${backdrop}');
  } catch {}
})()`;

const GROUPS = {
  script: ['FunctionCall', 'EvaluateScript', 'TimerFire', 'EventDispatch', 'FireAnimationFrame', 'RunMicrotasks', 'v8.callFunction', 'FireIdleCallback'],
  style: ['UpdateLayoutTree', 'RecalculateStyles', 'ParseAuthorStyleSheet'],
  layout: ['Layout', 'UpdateLayerTree'],
  paint: ['Paint', 'PrePaint', 'Layerize', 'Commit', 'PaintImage', 'Decode Image'],
  cleanup: ['MajorGC', 'MinorGC', 'BlinkGC.AtomicPause'],
};
const groupOf = (name) => Object.keys(GROUPS).find((group) => GROUPS[group].includes(name)) ?? 'other';

/** The page thread's own time between the two marks, by kind (a task's time inside another is counted once). */
function work(trace) {
  const events = JSON.parse(trace.toString()).traceEvents;
  const click = events.find((e) => e.name === 'tab-click');
  const shown = events.find((e) => e.name === 'tab-shown');
  if (click === undefined || shown === undefined) return null;
  const mine = events.filter((e) => e.ph === 'X' && e.pid === click.pid && e.tid === click.tid && e.ts + (e.dur ?? 0) > click.ts && e.ts < shown.ts).sort((a, b) => a.ts - b.ts || (b.dur ?? 0) - (a.dur ?? 0));
  const totals = { script: 0, style: 0, layout: 0, paint: 0, cleanup: 0, other: 0 };
  const stack = [];
  const clipped = (e) => Math.max(0, Math.min(e.ts + (e.dur ?? 0), shown.ts) - Math.max(e.ts, click.ts));
  for (const e of mine) {
    while (stack.length > 0 && stack[stack.length - 1].end <= e.ts) stack.pop();
    const time = clipped(e);
    const own = groupOf(e.name);
    // A nameless task inside script (a callback, a native part) is script.
    const above = stack[stack.length - 1];
    const group = own === 'other' && above !== undefined ? above.group : own;
    if (above !== undefined) totals[above.group] -= time;
    totals[group] += time;
    stack.push({ end: e.ts + (e.dur ?? 0), group });
  }
  for (const key of Object.keys(totals)) totals[key] = Math.round(totals[key] / 1000);
  return totals;
}
const middle = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

const kindOf = (request) => {
  if (request.headers()['rsc'] !== undefined || /[?&]_rsc=/.test(request.url())) return 'page data';
  const type = request.resourceType();
  if (type === 'script') return 'script';
  if (type === 'stylesheet') return 'style';
  if (type === 'fetch' || type === 'xhr') return 'ask';
  if (type === 'image' || type === 'media') return 'picture';
  return type;
};
const short = (url) => {
  const u = new URL(url);
  return `${u.host.startsWith('localhost') ? '' : u.host}${u.pathname}`.slice(0, 90);
};

/** Waits until nothing is being fetched and the page's words have stopped changing. */
async function quiet(page, open, limit = 20000) {
  const from = Date.now();
  let last = -1;
  let since = Date.now();
  while (Date.now() - from < limit) {
    const length = await page.evaluate(() => document.body.textContent.length);
    if (Math.abs(length - last) > 3 || open.size > 0) since = Date.now();
    last = length;
    if (Date.now() - since > 1500) return;
    await sleep(200);
  }
}

async function press(browser, page, target, open, seen) {
  seen.length = 0;
  await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing'] });
  await page.evaluate(({ href, heading }) => {
    const link = document.querySelector(`nav[aria-label="Modules"] a[href="${href}"]`);
    if (link === null) throw new Error(`no key for ${href} on the bar`);
    const nav = document.querySelector('nav[aria-label="Modules"]');
    nav.dataset.kept = 'yes';
    const t0 = performance.now();
    const m = { lit: null, shown: null, changed: 0, length: document.body.textContent.length, busy: 0 };
    window.__tab = m;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (entry.startTime + entry.duration > t0) m.busy += entry.duration;
    }).observe({ type: 'longtask' });
    let painting = false;
    let lighting = false;
    const tick = () => {
      const now = performance.now() - t0;
      const words = document.body.textContent;
      if (!lighting && document.querySelector(`nav[aria-label="Modules"] a[href="${href}"]`)?.classList.contains('module-on')) {
        lighting = true;
        requestAnimationFrame(() => requestAnimationFrame(() => (m.lit = performance.now() - t0)));
      }
      if (!painting && location.pathname === href && [...document.getElementsByTagName('h1')].some((h) => h.textContent === heading)) {
        painting = true;
        // Two frames on, the new page is on the glass.
        requestAnimationFrame(() => requestAnimationFrame(() => {
          performance.mark('tab-shown');
          m.shown = performance.now() - t0;
        }));
      }
      if (Math.abs(words.length - m.length) > 3) {
        m.changed = now;
        m.length = words.length;
      }
      if (now < 15000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    performance.mark('tab-click');
    link.click();
  }, target);
  await page.waitForFunction(() => window.__tab.shown !== null, null, { timeout: 30000 });
  const trace = await browser.stopTracing();
  await quiet(page, open);
  const result = await page.evaluate(() => ({ lit: window.__tab.lit === null ? -1 : Math.round(window.__tab.lit), shown: Math.round(window.__tab.shown), settled: Math.round(window.__tab.changed), busy: Math.round(window.__tab.busy), frameKept: document.querySelector('nav[aria-label="Modules"]')?.dataset.kept === 'yes', nodes: document.getElementsByTagName('*').length }));
  return { ...result, work: work(trace), requests: [...seen] };
}

function said(requests) {
  const kinds = new Map();
  for (const r of requests) {
    const held = kinds.get(r.kind) ?? { n: 0, kb: 0, slowest: 0 };
    kinds.set(r.kind, { n: held.n + 1, kb: held.kb + r.kb, slowest: Math.max(held.slowest, r.ms) });
  }
  return [...kinds].map(([kind, v]) => `${kind} ${v.n} (${Math.round(v.kb)} KB, slowest ${v.slowest} ms)`).join('; ') || 'nothing';
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio', '--disable-audio-output'] });
  try {
    for (const [profile, backdrop] of PROFILES.flatMap((p) => (args.includes('--no-tile') ? ['starfieldplus'] : ['starfieldplus', 'tile']).map((b) => [p, b]))) {
      console.log(`\n===== ${profile.name}, background ${backdrop.toUpperCase()} =====`);
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await context.addInitScript(seed(backdrop));
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
      if (profile.latency > 0) {
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: profile.latency, downloadThroughput: -1, uploadThroughput: -1 });
      }
      const open = new Set();
      const seen = [];
      const started = new Map();
      page.on('request', (request) => {
        open.add(request);
        started.set(request, Date.now());
      });
      const done = async (request, failed) => {
        open.delete(request);
        const ms = Date.now() - (started.get(request) ?? Date.now());
        let kb = 0;
        if (!failed) kb = await request.sizes().then((s) => s.responseBodySize / 1024).catch(() => 0);
        seen.push({ kind: kindOf(request), url: short(request.url()), ms, kb: Math.max(0, kb) });
      };
      page.on('requestfinished', (request) => void done(request, false));
      page.on('requestfailed', (request) => void done(request, true));

      await page.goto(`${BASE}/forum`, { waitUntil: 'load' });
      await page.waitForSelector('nav[aria-label="Modules"] a[href="/projects"]', { timeout: 60000 });
      for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]', '[ SKIP ]']) {
        const key = page.getByText(words, { exact: false });
        if (await key.count()) await key.first().click({ timeout: 2000 }).catch(() => undefined);
      }
      await quiet(page, open);
      console.log(`landing on /forum: ${said(seen)}`);
      console.log(`  fetched ahead for: ${[...new Set(seen.filter((r) => r.kind === 'page data').map((r) => r.url))].join(' ') || 'no page'}`);

      const all = new Map();
      for (let round = 0; round < 4; round += 1) {
        for (const target of PAGES) {
          const got = await press(browser, page, target, open, seen);
          const held = all.get(target.key) ?? [];
          all.set(target.key, [...held, got]);
          await sleep(500);
        }
      }
      for (const [label, pick] of [['COLD', (list) => list.slice(0, 1)], ['WARM', (list) => list.slice(1)]]) {
        console.log(`--- ${label}`);
        for (const [key, list] of all) {
          const rows = pick(list);
          const n = (value) => String(middle(rows.map(value))).padStart(5);
          const part = (group) => middle(rows.map((r) => r.work?.[group] ?? -1));
          console.log(`${key.padEnd(9)} lit ${n((r) => r.lit)} ms  shown ${n((r) => r.shown)} ms  settled ${n((r) => r.settled)} ms  busy ${n((r) => r.busy)} ms  | work: script ${part('script')}, style ${part('style')}, layout ${part('layout')}, paint ${part('paint')}, cleanup ${part('cleanup')}, other ${part('other')}  | frame kept: ${rows[0].frameKept ? 'yes' : 'no'}, ${rows[0].nodes} elements`);
          if (label === 'COLD' || key === 'MEDIA') console.log(`            ${said(rows[0].requests)}`);
          for (const r of rows[0].requests.filter((r) => r.kind === 'ask').sort((a, b) => b.ms - a.ms).slice(0, 4)) console.log(`            ask: ${r.url} ${r.ms} ms ${Math.round(r.kb)} KB`);
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
