/*
 * How long until a phone can USE its first screen: THE DISC beside the older /m, from the site's front door, the processor slowed
 * four times (docs/disc.md, "The default"). A built mock site, this computer doing nothing else:
 *   node Temp/run-mock-drive.cjs --built scripts/time-disc-default.cjs
 *
 * Each opening is a new browser with nothing kept, the two in turn. First screen: the first picture with words on it
 * (first-contentful-paint). Usable: React has taken the first screen's keys over (the thumb bar; the record's names, and the
 * record placed under them), so a press does what it says. Once with the line as it is, once as a phone's 4G (9 Mbit/s, 170 ms).
 */
const { chromium } = require('playwright-core');
const { findChrome, olderPhone } = require('./browser.cjs');

const BASE = process.argv[process.argv.indexOf('--base') + 1].replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) process.exit(2);
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
// Openings fall into two clumps about a second apart, whatever the code: a close question wants many of one line (TIME_ROUNDS=25 TIME_LINES=plain).
const ROUNDS = Number(process.env.TIME_ROUNDS) || 7;
const LINES = (process.env.TIME_LINES ?? 'plain,4g').split(',');
const LIMIT = setTimeout(() => { console.log('FAIL  stopped at 8 minutes'); process.exit(3); }, 8 * 60000);
LIMIT.unref();

async function once(browser, older, line) {
  const context = await browser.newContext({ ...(older ? { storageState: olderPhone(BASE) } : {}), viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: PHONE_UA, isMobile: true, hasTouch: true, extraHTTPHeaders: { 'sec-ch-ua-mobile': '?1' } });
  await context.route((url) => !/^(localhost|127\.0\.0\.1)$/.test(url.hostname), (route) => route.abort());
  await context.addInitScript(() => {
    window.__longest = 0;
    window.__blocked = 0;
    new PerformanceObserver((list) => { for (const each of list.getEntries()) { window.__blocked += Math.max(0, each.duration - 50); window.__longest = Math.max(window.__longest, each.duration); } }).observe({ type: 'longtask', buffered: true });
    const look = () => {
      const key = document.querySelector('[data-disc][data-ready] .disc-name[aria-current], .phone-thumb-bar a');
      if (key !== null && key.getClientRects().length > 0 && Object.keys(key).some((each) => each.startsWith('__reactProps'))) window.__usable = performance.now();
      else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  let bytes = 0;
  cdp.on('Network.loadingFinished', (each) => { bytes += each.encodedDataLength; });
  if (line === '4g') await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 170, downloadThroughput: (9 * 1e6) / 8, uploadThroughput: (1.5 * 1e6) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(`${BASE}/`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__usable !== undefined, null, { timeout: 60000 });
  const read = await page.evaluate(() => ({ first: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null, usable: window.__usable, blocked: window.__blocked, longest: window.__longest, path: location.pathname }));
  await context.close();
  return { ...read, kb: bytes / 1024 };
}
const middle = (all) => [...all].sort((a, b) => a - b)[Math.floor(all.length / 2)];

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const which = [['THE DISC', false, '/m/disc'], ['older /m', true, '/m']];
  for (const [, older] of which) await once(browser, older, 'plain'); // the server's own first answer is not measured
  let right = true;
  for (const line of LINES) {
    const read = which.map(() => []);
    for (let round = 0; round < ROUNDS; round += 1) for (const i of round % 2 === 0 ? [0, 1] : [1, 0]) read[i].push(await once(browser, which[i][1], line));
    which.forEach(([name, , path], i) => {
      right &&= read[i].every((each) => each.path === path);
      const of = (what) => Math.round(middle(read[i].map((each) => each[what] ?? 0)));
      const spread = read[i].map((each) => Math.round(each.usable)).sort((a, b) => a - b);
      console.log(`${line.padEnd(5)}  ${name.padEnd(9)}  first picture ${of('first')} ms   usable ${of('usable')} ms (${spread[0]} to ${spread[spread.length - 1]})   blocked ${of('blocked')} ms, longest ${of('longest')} ms   ${of('kb')} KB${process.env.TIME_ROUNDS === undefined ? '' : `   all: ${spread.join(' ')}`}`);
    });
  }
  await browser.close();
  console.log(right ? 'time-disc-default: done' : 'FAIL  a run opened another page');
  process.exit(right ? 0 : 1);
})();
