/*
 * Pictures of the asleep page (R1205-27) at 390x780 for Luke to judge, in the visitor default theme and one light and
 * one dark theme he may wear. A phone page first, so the worker notes "last answered" and the line shows.
 *   node Temp/run-mock-drive.cjs Temp/android/shot-asleep.cjs
 * Writes Temp/phone-settings/asleep-<theme>.png; removes the worker from the drive profile after.
 */
const path = require('node:path');
const { open, goto, close } = require('../../scripts/browser.cjs');

const at = process.argv.indexOf('--base');
const base = at === -1 ? '' : process.argv[at + 1];
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) {
  console.error('shot-asleep: local dev servers only');
  process.exit(2);
}
setTimeout(() => process.exit(3), 6 * 60 * 1000).unref();
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

(async () => {
  const session = await open({ size: [390, 780], mobile: true });
  const { page, context } = session;
  try {
    await context.setExtraHTTPHeaders({ 'user-agent': UA, 'sec-ch-ua-mobile': '?1' });
    await context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: base }]);
    await goto(page, `${base}/m/settings`, { settle: 2500, timeout: 60000 });
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      for (let i = 0; i < 40; i += 1) {
        if (await (await caches.open('debaser-asleep-v1')).match('/asleep')) break;
        await new Promise((r) => setTimeout(r, 500));
      }
    });
    await goto(page, `${base}/m/settings`, { settle: 2000, timeout: 60000 });
    for (const theme of [null, 'tigerbread-charred', 'sherbet-pink']) {
      await page.evaluate((t) => (t ? localStorage.setItem('debaser.site.theme.v3', t) : localStorage.removeItem('debaser.site.theme.v3')), theme);
      await goto(page, `${base}/asleep`, { settle: 1500, timeout: 60000 });
      const seen = await page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'), last: document.getElementById('last')?.textContent }));
      const file = path.join(__dirname, '..', 'phone-settings', `asleep-${seen.theme}.png`);
      await page.screenshot({ path: file });
      console.log(`shot ${file} (${seen.theme}; ${seen.last})`);
    }
  } finally {
    await goto(page, `${base}/m/settings`, { settle: 500, timeout: 60000 }).catch(() => null);
    await page.evaluate(async () => {
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
      for (const name of await caches.keys()) if (name.startsWith('debaser-asleep-')) await caches.delete(name);
    }).catch(() => null);
    await close(session);
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
