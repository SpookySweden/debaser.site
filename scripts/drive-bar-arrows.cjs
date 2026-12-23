/*
 * WHOSE ARROWS (2026-12-23). A player bar is one Tab stop and the arrows walk its keys (app/lib/ui/bar-roving.ts), ONLY when the
 * keyboard came to it by TAB. After a click on a bar key the arrows belong to whatever listens to them: the walk must not eat a
 * book's page turns.
 *
 * On a local mock server, in a real browser: a song on the bar, your own book (a PDF made here) open in the reader, the real mouse
 * and keyboard.
 *      node Temp/run-mock-drive.cjs scripts/drive-bar-arrows.cjs
 */
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};
const SOUND = 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3';
function wav(seconds) {
  const n = 8000 * seconds;
  const b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}
const ITEMS = [{ id: 'drive-sound-a', kind: 'audio', bucket: 'x', path: 'x', src: SOUND, sha256: 'xa', bytes: 1000, mime: 'audio/mpeg', length: '0:05', title: 'Driven Sound A', credit: '', tags: [], source: 'upload', uploadedBy: 'drive-user', uploadedByLabel: 'TEST DRIVE', createdAt: new Date().toISOString() }];
const ME = { id: '00000000-0000-4000-8000-0000000000b2', name: 'ARROW DRIVE' };

function seed({ me, items }) {
  if (window.localStorage.getItem('arrows-seeded') !== null) return;
  window.localStorage.setItem('arrows-seeded', '1');
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  // READ's own key on the top bar (it is off for a first visit).
  window.localStorage.setItem('debaser-modules-v2', JSON.stringify({ on: { read: true }, colours: {} }));
  const user = { id: me.id, email: 'drive-arrows@debaser.site', displayName: me.name, createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: me.id, bannedIds: [] }));
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [me.id]: { userId: me.id, displayName: me.name, bio: '', tags: [], comments: [], updatedAt: new Date().toISOString(), privacySeen: true } } }));
  window.localStorage.setItem('debaser.media.items.v1', JSON.stringify(items));
}

/** A made-up PDF of twelve pages (scripts/drive-reader-leave.cjs makes the same). */
function testPdf(pages = 12) {
  const objects = [];
  const add = (body) => objects.push(body) && objects.length;
  const catalog = add('');
  const tree = add('');
  const font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const kids = [];
  for (let n = 1; n <= pages; n += 1) {
    const text = `BT /F1 24 Tf 30 200 Td (DEBASER TEST PAGE ${n}) Tj ET`;
    const content = add(`<< /Length ${text.length} >>\nstream\n${text}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 360 480] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${tree} 0 R >>`;
  objects[tree - 1] = `<< /Type /Pages /Kids [${kids.map((kid) => `${kid} 0 R`).join(' ')}] /Count ${pages} >>`;
  const info = add('<< /Title (Zzqx Arrow Drive Test File) >>');
  let out = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((body, index) => {
    offsets.push(out.length);
    out += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}
const FILE = { name: 'zzqx-arrow-drive-test-file.pdf', mimeType: 'application/pdf', buffer: testPdf() };

async function dismissAsks(page) {
  for (const text of ['[ KEEP IT PRIVATE ]', 'NOT NOW', '[ KEEP THESE SETTINGS ]', '[ I NEVER HAD ONE ]', '[ SKIP ]']) {
    const key = page.getByText(text, { exact: false });
    if ((await key.count()) > 0) await key.first().click({ timeout: 2000 }).catch(() => undefined);
  }
}
async function playSong(page) {
  const row = 'li.rule-pixel:has-text("Driven Sound A") [data-bar-send]';
  const key = page.locator(row).first();
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await page.goto(`${BASE}/files?kind=audio`, { waitUntil: 'domcontentloaded', timeout: 240000 });
    await page.waitForSelector('[data-bar-queue], [data-stream-bar], [data-bars-foot]', { timeout: 240000 });
    await dismissAsks(page);
    await sleep(1500);
    for (let n = 0; n < 120 && (await page.locator(row).count()) === 0; n += 1) {
      const shelf = page.locator('main button', { hasText: '[+]' }).first();
      if ((await shelf.count()) > 0) await shelf.click().catch(() => undefined);
      await sleep(600);
    }
    if (await key.waitFor({ state: 'attached', timeout: 30000 }).then(() => true, () => false)) break;
    if (attempt === 3) throw new Error('the song row never appeared');
  }
  await sleep(1500);
  await dismissAsks(page);
  await key.evaluate((n) => n.click());
  await page.waitForSelector('[data-bar-prompt]', { timeout: 15000 });
  await page.click('[data-bar-prompt] [data-bar-prompt-key="play-now"]');
  await page.waitForSelector('[data-bar-drop="music"][data-bar-playing="true"]', { timeout: 30000 });
  await sleep(1000);
  await dismissAsks(page);
}
/** To READ by the top bar's own key, without a page load, so the song stays on the bar; then your own file is opened. */
async function openBook(page) {
  await page.locator('nav[aria-label="Modules"] a[href="/read"]').first().evaluate((element) => element.click());
  await page.waitForURL((url) => url.pathname === '/read', { timeout: 240000 });
  await page.locator('[data-own-drop]').waitFor({ timeout: 240000 });
  await page.locator('[data-shelf="reading"]').or(page.getByText('NOTHING STARTED YET')).first().waitFor({ timeout: 120000 });
  await sleep(2000);
  const read = page.locator('[data-own-card] [data-own-read]:not([disabled])');
  for (let attempt = 1; ; attempt += 1) {
    await page.locator('[data-own-input]').first().setInputFiles([]);
    await page.locator('[data-own-input]').first().setInputFiles(FILE);
    if (await read.waitFor({ timeout: 20000 }).then(() => true, () => false)) break;
    if (attempt === 4) throw new Error('the file card never appeared');
  }
  await read.click();
  const asked = page.getByRole('dialog', { name: 'Where to open the book' });
  const ready = page.locator('footer input[type="range"]:not([disabled])');
  await Promise.race([asked.waitFor({ timeout: 120000 }), ready.waitFor({ timeout: 120000 })]);
  if ((await asked.count()) > 0) await asked.getByRole('button').first().click();
  await ready.waitFor({ timeout: 120000 });
  await sleep(1500);
}
const foot = async (page) => (await page.locator('[data-reader-left]').innerText()).trim();
/** Presses `key`; what the reader's foot says before and after. */
async function press(page, key) {
  const before = await foot(page);
  await page.keyboard.press(key);
  await page.waitForFunction((old) => document.querySelector('[data-reader-left]')?.textContent?.trim() !== old, before, { timeout: 5000, polling: 50 }).catch(() => undefined);
  await sleep(500);
  return { before, after: await foot(page) };
}
const where = (page) => page.evaluate(() => { const a = document.activeElement; return { inBar: a?.closest('[data-bar-drop="music"]') !== null && a !== document.body, name: (a?.getAttribute('aria-label') ?? a?.textContent ?? '').trim().slice(0, 30) }; });

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(seed, { me: ME, items: ITEMS });
  await context.route(SOUND + '*', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: wav(240) }));
  await context.route(/openlibrary\.org\//, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ numFound: 0, docs: [] }) }));
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));

  await playSong(page);
  await openBook(page);
  check((await page.locator('[data-bar-drop="music"]').count()) === 1, 'the song\'s bar stands under the open book');
  let turn = await press(page, 'ArrowRight');
  check(turn.after !== turn.before, 'with nothing clicked, RIGHT turns the page', `${turn.before} -> ${turn.after}`);

  console.log('1. a click on a bar key, then the arrows');
  const next = page.locator('[data-bar-drop="music"] [aria-label="Next track"]').first();
  const float = page.locator('[data-bar-drop="music"] [data-bar-float-key], [data-bar-drop="music"] [aria-label="Float the bar like a window"]').first();
  await next.click();
  await sleep(500);
  const on = await where(page);
  check(on.inBar, 'the clicked key has the focus', on.name);
  turn = await press(page, 'ArrowRight');
  check(turn.after !== turn.before && (await where(page)).name === on.name, 'RIGHT turns the page and the focus stays put', `${turn.before} -> ${turn.after}, on ${(await where(page)).name}`);
  turn = await press(page, 'ArrowLeft');
  check(turn.after !== turn.before && (await where(page)).name === on.name, 'LEFT turns it back', `${turn.before} -> ${turn.after}`);
  // Any other listener on the page hears them untouched too (on the document, and on the window).
  await page.evaluate(() => {
    window.__heard = [];
    document.addEventListener('keydown', (event) => window.__heard.push(`document ${event.key} ${event.defaultPrevented ? 'eaten' : 'free'}`));
    window.addEventListener('keydown', (event) => window.__heard.push(`window ${event.key}`));
  });
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  const heard = await page.evaluate(() => window.__heard);
  check(['document ArrowDown free', 'window ArrowDown', 'document ArrowUp free', 'window ArrowUp'].every((line) => heard.includes(line)), 'UP and DOWN reach the page\'s listeners, untaken', heard.join(' | '));

  console.log('2. a click that draws the bar again');
  if ((await float.count()) > 0) {
    await float.click();
    await sleep(1200);
    turn = await press(page, 'ArrowRight');
    check(turn.after !== turn.before, 'after FLOAT by the mouse, RIGHT still turns the page', `${turn.before} -> ${turn.after}, on ${(await where(page)).name}`);
  } else console.log('  -- this bar has no FLOAT key at full width');

  console.log('3. by TAB, the arrows walk the bar; a click hands them back');
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  await page.locator('[data-bar-drop="music"] button').first().focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const stood = await where(page);
  turn = await press(page, 'ArrowRight');
  const walked = await where(page);
  check(stood.inBar && walked.inBar && walked.name !== stood.name && turn.after === turn.before, 'come by TAB, RIGHT walks to the next key and the page stays', `${stood.name} -> ${walked.name}, ${turn.before} -> ${turn.after}`);
  await next.click();
  await sleep(500);
  turn = await press(page, 'ArrowRight');
  check(turn.after !== turn.before, 'after a click the arrows are the page\'s again', `${turn.before} -> ${turn.after}`);

  check(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 3).join(' | '));
  console.log(`\n${passed} passed, ${failed} failed`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
