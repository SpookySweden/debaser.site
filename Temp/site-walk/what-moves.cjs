/*
 * What moves while a page comes alive: where the bar's MEDIA link stands from its first picture on, and every layout shift with what moved.
 *   node Temp/run-mock-drive.cjs Temp/site-walk/what-moves.cjs --built
 */
const { chromium } = require('playwright-core');
const { findChrome } = require('../../scripts/browser.cjs');
const args = process.argv.slice(2);
const BASE = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362').replace(/\/$/, '');
require('node:fs').mkdirSync('Temp/shots', { recursive: true });

function watch() {
  const name = (node) => (node === null || node.nodeType !== 1 ? String(node?.nodeName) : `${node.tagName}${node.id ? `#${node.id}` : ''}${[...node.attributes].filter((one) => one.name.startsWith('data-')).slice(0, 2).map((one) => `[${one.name}]`).join('')}.${String(node.className?.baseVal ?? node.className).slice(0, 30)}`);
  new PerformanceObserver((list) => list.getEntries().forEach((shift) => console.log('MOVED', Math.round(shift.startTime), shift.value.toFixed(3), shift.sources.slice(0, 4).map((one) => `${name(one.node)} ${Math.round(one.previousRect.x)},${Math.round(one.previousRect.y)} ${Math.round(one.previousRect.width)}x${Math.round(one.previousRect.height)} > ${Math.round(one.currentRect.x)},${Math.round(one.currentRect.y)} ${Math.round(one.currentRect.width)}x${Math.round(one.currentRect.height)}`).join(' | ')))).observe({ type: 'layout-shift', buffered: true });
  let last = '';
  let node = null;
  const look = () => {
    const link = [...document.querySelectorAll('a')].find((one) => /^\s*MEDIA\s*$/.test(one.textContent ?? '') && one.getClientRects().length > 0) ?? null;
    if (link !== null) {
      const box = link.getBoundingClientRect();
      const now = `${Math.round(box.x)},${Math.round(box.y)}${node !== null && node !== link ? ' ANOTHER NODE' : ''}${Object.keys(link).some((key) => key.startsWith('__reactProps')) ? ' alive' : ''}`;
      if (now !== last) console.log('LINK AT', Math.round(performance.now()), now);
      last = now;
      node = link;
    }
    if (performance.now() < 9000) requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
function signIn() {
  const keep = (key, value) => localStorage.getItem(key) ?? localStorage.setItem(key, JSON.stringify(value));
  const id = 'mock-test-account';
  keep('debaser.auth.mock.v1', { users: [{ id, email: 'walker@debaser.site', displayName: 'WALKER', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: false }], sessionUserId: id, bannedIds: [] });
  keep('debaser.profile.mock.v1', { version: 1, profiles: { [id]: { userId: id, displayName: 'WALKER', bio: '', tags: [], comments: [], updatedAt: '2026-11-14T00:00:00.000Z', privacySeen: true } } });
}
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  for (const who of ['signed out', 'signed in']) for (const slow of [1, 4]) for (const visit of ['first visit', 'again']) for (const where of ['/forum', '/media']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(() => { localStorage.setItem('debaser.tour.v2', 'skipped'); localStorage.setItem('debaser.lost-account.never.v1', '1'); });
    if (who === 'signed in') await context.addInitScript(signIn);
    await context.addInitScript(watch);
    const page = await context.newPage();
    const log = [];
    page.on('console', (message) => /^(MOVED|LINK AT)/.test(message.text()) && log.push(message.text()));
    if (visit === 'again') { await page.goto(`${BASE}${where}`, { waitUntil: 'load' }); await page.waitForTimeout(6000); log.length = 0; }
    await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slow });
    await page.goto(`${BASE}${where}`, { waitUntil: 'commit' });
    await page.waitForTimeout(slow === 1 ? 6000 : 10_000);
    console.log(`WHAT ${who}, x${slow}, ${visit}, ${where}`);
    log.slice(0, 16).forEach((line) => console.log('   ', line.slice(0, 420)));
    await context.close();
  }
  await browser.close();
  process.exit(0);
})().catch((error) => { console.error(error); process.exit(1); });
