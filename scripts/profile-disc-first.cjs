/*
 * What holds the processor while THE DISC first loads on a slow phone: the long freezes, what the browser was doing in
 * each, and which files and functions (docs/disc.md). Reading and measuring only.
 *
 *   node scripts/profile-disc-first.cjs            (on a worker, through heavy-step --alone: it builds the site)
 *
 * It builds the mock site with source maps (next.config.ts is changed for the length of that build and put back), then
 * opens `/` as a phone with the processor slowed four times, with the browser's own trace on.
 */
const { spawnSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');
const args = process.argv.slice(2);

if (!args.includes('--base')) {
  const config = join(ROOT, 'next.config.ts');
  const before = readFileSync(config, 'utf8');
  const marked = before.replace('const nextConfig: NextConfig = {', 'const nextConfig: NextConfig = {\n  productionBrowserSourceMaps: true,');
  if (marked === before) throw new Error('next.config.ts: no place for the source maps line');
  let status = 1;
  try {
    writeFileSync(config, marked);
    status = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/profile-disc-first.cjs', '--built'], { cwd: ROOT, stdio: 'inherit' }).status ?? 1;
  } finally {
    writeFileSync(config, before);
  }
  process.exit(status);
}

const { chromium } = require('playwright-core');
const { AnyMap, originalPositionFor, sourceContentFor } = require('@jridgewell/trace-mapping');
const { findChrome, olderPhone } = require('./browser.cjs');

const BASE = args[args.indexOf('--base') + 1].replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) process.exit(2);
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const LONG = 50000; // microseconds

const maps = new Map();
const mapFor = (url) => maps.get(url) ?? null;
const codes = new Map();
/** The source maps of every script in a trace, asked of the server that is being timed. */
async function fetchMaps(trace) {
  const urls = new Set();
  for (const e of trace) if (e.name === 'ProfileChunk') for (const node of e.args.data.cpuProfile?.nodes ?? []) if (node.callFrame.url?.startsWith(BASE)) urls.add(node.callFrame.url);
  for (const url of urls) {
    if (maps.has(url)) continue;
    // (An inline script carries the page's own address: only built scripts have a map, and only a map is read.)
    const script = url.split('?')[0];
    const answer = /\/_next\/static\/.+\.js$/.test(script) ? await fetch(`${script}.map`).catch(() => null) : null;
    const words = answer !== null && answer.ok ? await answer.text() : '';
    maps.set(url, words.startsWith('{') ? new AnyMap(words) : null);
    // The built code itself, to quote where a map says nothing.
    const built = /\/_next\/static\/.+\.js$/.test(script) ? await fetch(script).then((each) => each.text()).catch(() => '') : '';
    codes.set(url, built.split('\n'));
    console.log(`script ${script.split('/').pop()}: ${built.length} characters; its map: ${answer === null ? 'not asked' : answer.status}${/sourceMappingURL=\S+/.exec(built)?.[0] ? ', names one' : ', names none'}`);
  }
}
const short = (source) => source.replace(/^.*?(?=(app|node_modules)\/)/, '').replace(/^node_modules\/next\/dist\/compiled\//, 'next:').replace(/^node_modules\//, 'pkg:');
const named = new Map();
/** A frame as `file:line  name  the source line`. */
function name(frame) {
  const key = `${frame.url}:${frame.lineNumber}:${frame.columnNumber}:${frame.functionName}`;
  if (named.has(key)) return named.get(key);
  let said = { file: frame.url ? frame.url.split('/').pop() : '(browser)', label: frame.functionName || '(anonymous)' };
  const map = frame.url ? mapFor(frame.url) : null;
  if (map !== null && frame.lineNumber >= 0) {
    const at = originalPositionFor(map, { line: frame.lineNumber + 1, column: frame.columnNumber });
    if (at.source !== null) {
      const text = (sourceContentFor(map, at.source)?.split('\n')[at.line - 1] ?? '').trim().slice(0, 90);
      said = { file: short(at.source), label: `${short(at.source)}:${at.line}  ${at.name ?? (frame.functionName || '')}  | ${text}` };
    }
  }
  if (said.file.endsWith('.js') && frame.lineNumber >= 0) {
    const line = codes.get(frame.url)?.[frame.lineNumber] ?? '';
    said = { file: said.file, label: `${said.file}:${frame.lineNumber + 1}:${frame.columnNumber}  ${frame.functionName}  | ${line.slice(Math.max(0, frame.columnNumber - 40), frame.columnNumber + 200)}` };
  }
  named.set(key, said);
  return said;
}

async function once(browser, older) {
  const context = await browser.newContext({ ...(older ? { storageState: olderPhone(BASE) } : {}), viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: PHONE_UA, isMobile: true, hasTouch: true, extraHTTPHeaders: { 'sec-ch-ua-mobile': '?1' } });
  await context.route((url) => !/^(localhost|127\.0\.0\.1)$/.test(url.hostname), (route) => route.abort());
  await context.addInitScript(() => {
    const look = () => {
      const key = document.querySelector('[data-disc][data-ready] .disc-name[aria-current], .phone-thumb-bar a');
      if (key !== null && key.getClientRects().length > 0 && Object.keys(key).some((each) => each.startsWith('__reactProps'))) { window.__usable = performance.now(); performance.mark('usable'); }
      else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await browser.startTracing(page, { categories: ['-*', 'toplevel', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8.execute', 'blink.user_timing', 'loading', 'disabled-by-default-v8.cpu_profiler'] });
  await page.goto(`${BASE}/`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__usable !== undefined, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  const usable = await page.evaluate(() => window.__usable);
  const seen = await page.evaluate(() => {
    const end = window.__usable;
    const got = performance.getEntriesByType('resource').filter((each) => each.responseEnd <= end);
    const doc = performance.getEntriesByType('navigation')[0];
    const last = (kind) => Math.round(Math.max(0, ...got.filter((each) => each.initiatorType === kind || each.name.split('?')[0].endsWith(kind)).map((each) => each.responseEnd)));
    return `the page itself arrived at ${Math.round(doc.responseEnd)} ms, the last script at ${last('.js')}, the last style at ${last('.css')}, the last font at ${last('.woff2')}; content loaded at ${Math.round(doc.domContentLoadedEventEnd)}; first picture ${Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0)}; ${got.length} files`;
  });
  const trace = JSON.parse((await browser.stopTracing()).toString('utf8')).traceEvents;
  await context.close();
  await fetchMaps(trace);
  return { trace, usable, seen };
}

function read({ trace, usable, seen }, title) {
  // The page's own main thread: the renderer main thread that ran the most.
  const mains = trace.filter((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain').map((e) => `${e.pid}:${e.tid}`);
  const busy = new Map(mains.map((key) => [key, 0]));
  for (const e of trace) if (e.ph === 'X' && busy.has(`${e.pid}:${e.tid}`)) busy.set(`${e.pid}:${e.tid}`, busy.get(`${e.pid}:${e.tid}`) + (e.dur ?? 0));
  const main = [...busy].sort((a, b) => b[1] - a[1])[0][0];
  const events = trace.filter((e) => e.ph === 'X' && `${e.pid}:${e.tid}` === main).sort((a, b) => a.ts - b.ts || (b.dur ?? 0) - (a.dur ?? 0));
  const start = trace.filter((e) => e.name === 'navigationStart' && `${e.pid}:${e.tid}` === main).sort((a, b) => a.ts - b.ts).pop()?.ts ?? events[0].ts;

  // The processor's samples of that thread.
  const profile = trace.find((e) => e.name === 'Profile' && `${e.pid}:${e.tid}` === main);
  const nodes = new Map();
  const samples = [];
  if (profile !== undefined) {
    let at = profile.args.data.startTime;
    for (const chunk of trace.filter((e) => e.name === 'ProfileChunk' && e.pid === profile.pid && e.id === profile.id)) {
      const data = chunk.args.data;
      for (const node of data.cpuProfile?.nodes ?? []) nodes.set(node.id, node);
      (data.cpuProfile?.samples ?? []).forEach((id, i) => {
        at += data.timeDeltas[i];
        samples.push({ id, at, took: data.timeDeltas[i] });
      });
    }
    samples.sort((a, b) => a.at - b.at);
  }

  const tasks = events.filter((e) => /RunTask$/.test(e.name) && e.dur >= LONG && e.ts >= start).filter((e, i, list) => !list.slice(0, i).some((outer) => outer.ts <= e.ts && outer.ts + outer.dur >= e.ts + e.dur));
  const all = tasks.reduce((sum, e) => sum + e.dur - LONG, 0);
  console.log(`\n=================== ${title}: usable at ${Math.round(usable)} ms; ${tasks.length} long task(s), ${Math.round(all / 1000)} ms blocked; ${samples.length} samples`);

  const spent = (from, to) => {
    // What the browser was doing: each event's own time, its children taken out.
    const inside = events.filter((e) => e.ts >= from && e.ts + (e.dur ?? 0) <= to && !/RunTask$/.test(e.name));
    const own = new Map();
    const stack = [];
    for (const e of inside) {
      while (stack.length > 0 && stack[stack.length - 1].end <= e.ts) stack.pop();
      if (stack.length > 0) own.set(stack[stack.length - 1].name, own.get(stack[stack.length - 1].name) - e.dur);
      own.set(e.name, (own.get(e.name) ?? 0) + e.dur);
      stack.push({ name: e.name, end: e.ts + e.dur });
    }
    return own;
  };
  const js = (from, to) => {
    const self = new Map();
    const whole = new Map();
    const files = new Map();
    const add = (map, key, us) => map.set(key, (map.get(key) ?? 0) + us);
    for (const sample of samples) {
      if (sample.at < from || sample.at > to) continue;
      let node = nodes.get(sample.id);
      if (node === undefined || /^\((idle|root)\)$/.test(node.callFrame.functionName)) continue;
      const top = name(node.callFrame);
      add(self, top.label, sample.took);
      add(files, top.file, sample.took);
      const seen = new Set();
      while (node !== undefined) {
        const said = name(node.callFrame);
        if (said.file.startsWith('app/') && !seen.has(said.label)) {
          seen.add(said.label);
          add(whole, said.label, sample.took);
        }
        node = nodes.get(node.parent);
      }
    }
    return { self, whole, files };
  };
  const list = (title2, map, count, least = 5000) => {
    const rows = [...map].filter(([, us]) => us >= least).sort((a, b) => b[1] - a[1]).slice(0, count);
    if (rows.length === 0) return;
    console.log(`  ${title2}`);
    for (const [key, us] of rows) console.log(`    ${String(Math.round(us / 1000)).padStart(5)} ms  ${key}`);
  };

  for (const task of [...tasks].sort((a, b) => b.dur - a.dur).slice(0, 4)) {
    console.log(`\n--- a freeze of ${Math.round(task.dur / 1000)} ms, ${Math.round((task.ts - start) / 1000)} ms after the start`);
    list("what the browser was doing (own time):", spent(task.ts, task.ts + task.dur), 10);
    const found = js(task.ts, task.ts + task.dur);
    list('by file (own time of its code):', found.files, 10);
    list('the functions that ran longest themselves:', found.self, 14);
    list("the site's own lines, with all they called:", found.whole, 18, 20000);
  }
  const until = start + usable * 1000;
  console.log('\n--- from the start to usable');
  console.log(`  ${seen}`);
  const busy2 = events.filter((e) => /RunTask$/.test(e.name) && e.ts >= start && e.ts < until).filter((e, i, list) => !list.slice(0, i).some((outer) => outer.ts <= e.ts && outer.ts + outer.dur >= e.ts + e.dur)).reduce((sum, e) => sum + Math.min(e.dur, until - e.ts), 0);
  console.log(`  the main thread worked ${Math.round(busy2 / 1000)} ms of the ${Math.round(usable)} ms`);
  list('what the browser was doing (own time):', spent(start, until), 14, 20000);
  const found = js(start, until);
  list('by file (own time of its code):', found.files, 16, 20000);
  list("the site's own lines, with all they called:", found.whole, 30, 40000);
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  await once(browser, false); // the server's own first answer is not measured
  await once(browser, true);
  read(await once(browser, false), 'THE DISC, first');
  read(await once(browser, false), 'THE DISC, again');
  read(await once(browser, true), 'older /m, beside it');
  await browser.close();
  console.log('\nprofile-disc-first: done');
})();
