// R1205-28 probe: a phone (user agent and ?1 set in the browser itself) with DESKTOP saved. Does `/` load, straight away
// and after the desktop MEDIA page with a search? Does the page still answer a script at each step? Local mock only:
//   node Temp/run-mock-drive.cjs Temp/android/probe-desktop-after-media.cjs
// Hard limit 5 minutes; every browser is closed on the way out.
const { open, close } = require('../../scripts/browser.cjs');

const at = process.argv.indexOf('--base');
const base = at === -1 ? '' : process.argv[at + 1];
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) {
  console.error('probe: local dev servers only (--base)');
  process.exit(2);
}
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const sessions = new Set();
setTimeout(async () => {
  console.log('probe: 5-minute limit');
  await Promise.race([Promise.all([...sessions].map((s) => close(s).catch(() => null))), new Promise((r) => setTimeout(r, 10000))]);
  process.exit(3);
}, 5 * 60 * 1000).unref();

const answers = (page) => Promise.race([page.evaluate(() => 'yes'), new Promise((r) => setTimeout(() => r('NO (busy 5 s)'), 5000))]).catch((e) => `error ${String(e).slice(0, 60)}`);
async function visit(page, url, label) {
  const started = Date.now();
  const result = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }).then((r) => `status ${r?.status()}`).catch((e) => `FAILED ${String(e).split('\n')[0].slice(0, 80)}`);
  console.log(`${label}: ${result} in ${Date.now() - started} ms, at ${new URL(page.url()).pathname}${new URL(page.url()).search}; page answers: ${await answers(page)}`);
}

async function phone() {
  const session = await open({ size: [390, 700], mobile: true, reducedMotion: true });
  sessions.add(session);
  await session.context.setExtraHTTPHeaders({ 'user-agent': UA, 'sec-ch-ua-mobile': '?1' });
  const cdp = await session.context.newCDPSession(session.page);
  await cdp.send('Network.setUserAgentOverride', { userAgent: UA, userAgentMetadata: { brands: [{ brand: 'Chromium', version: '131' }], fullVersion: '131.0.0.0', platform: 'Android', platformVersion: '14.0.0', architecture: '', model: 'Pixel 8', mobile: true } });
  await session.context.addCookies([{ name: 'debaser-layout', value: 'desktop', url: base }]);
  return session;
}

(async () => {
  const a = await phone();
  await visit(a.page, `${base}/`, 'A fresh, DESKTOP saved: /');
  await visit(a.page, `${base}/forum`, 'A then /forum');
  await close(a);
  sessions.delete(a);
  const b = await phone();
  await visit(b.page, `${base}/media?q=moon`, 'B DESKTOP saved: /media?q=moon');
  await new Promise((r) => setTimeout(r, 3000));
  console.log(`B after 3 s on MEDIA, page answers: ${await answers(b.page)}`);
  await visit(b.page, `${base}/`, 'B then /');
  await visit(b.page, `${base}/forum`, 'B then /forum');
  await close(b);
  process.exit(0);
})().catch(async (error) => {
  console.error(error);
  await Promise.all([...sessions].map((s) => close(s).catch(() => null)));
  process.exit(1);
});
