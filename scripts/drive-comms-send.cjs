/*
 * A COMMS send shows at once (R1130-52, 2026-12-01), in a real browser on a local dev server with mock data only.
 * VISITOR TEST item 17: a message sat on "SENDING..." about 3.5 s. The coordinator's conditions 5 and 6 (2026-12-01).
 *
 *   C1. Enter: the line is in the conversation within 200 ms (dashed, SENDING...), the box empty in the same moment,
 *       while the store still takes 1.5 s; when the copy comes back there is exactly one line, no longer dashed.
 *       RED on today's code: the line comes with the store's answer (`--expect-red` runs this step alone and passes
 *       only if it fails).
 *   C2. Two Enters in the same instant: exactly one line.
 *   C3. The store refuses: the line stays with its words as NOT SENT, with [ TRY AGAIN ] and [ REMOVE ]; TRY AGAIN
 *       (the store answering again) sends it, exactly one line; REMOVE takes a NOT SENT line away.
 *   C4. Stored but never heard back (no event, no poll, as a lost realtime message with the poll off): after the
 *       15 s wait and one more read it becomes NOT SENT, never SENDING... for ever.
 *
 *   C5. Stored, but the answer was lost on the way back: NOT SENT; TRY AGAIN is refused as a duplicate id, the inbox
 *       is read once and the line shows as sent: one line, one message filed (the coordinator's default, 2026-12-01).
 *   C6. A duplicate id refused with nothing filed: that one read finds nothing, NOT SENT at once.
 *
 *   node scripts/drive-comms-send.cjs --base http://localhost:3331 [--expect-red]
 *
 * The server: `NEXT_PUBLIC_MOCK_DELAY_MS=1500 node scripts/dev-mock-live.cjs 3331` (every data source on mock, the
 * Supabase address and key EMPTY: nothing reaches the live database). C3 to C6 use the mock COMMS store's test-only
 * switch in this browser's localStorage (`debaser.comms.mock.send-test`: `fail` or `lose`).
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3331');
const EXPECT_RED = args.includes('--expect-red');
const ME = 'drive-comms-a';
const THEM = 'drive-comms-b';
const THREAD = `dm:${ME}|${THEM}`;
const KNOB = 'debaser.comms.mock.send-test';
const BOX = '#comms-page-body';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

/** Two mock accounts, signed in as the first, and one empty conversation between them, in this browser's storage. */
const seed = (page) =>
  page.evaluate(
    ({ me, them, thread }) => {
      const at = new Date().toISOString();
      const account = (id, name) => ({ id, email: `${id}@debaser.site`, displayName: name, createdAt: at, salt: '', secretHash: '', hidden: false });
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [account(me, 'DRIVE SENDER'), account(them, 'DRIVE OTHER')], bannedIds: [], sessionUserId: me }));
      localStorage.setItem(
        'debaser.comms.mock.v2',
        JSON.stringify({ version: 2, threads: [{ id: thread, participants: [me, them], kind: 'dm', name: '', ownerId: null, createdAt: at, updatedAt: at, messages: [], readAt: {} }] }),
      );
    },
    { me: ME, them: THEM, thread: THREAD },
  );

const linesWith = (page, word) => page.evaluate((text) => [...(document.querySelector('#comms-page-body')?.closest('.flex-col')?.querySelectorAll(':scope > ul > li') ?? [])].filter((li) => li.innerText.includes(text)).length, word);
/** How many messages with these words the mock store has filed (this browser's storage). */
const storedWith = (page, word) =>
  page.evaluate((text) => {
    const raw = JSON.parse(localStorage.getItem('debaser.comms.mock.v2') ?? '{"threads":[]}');
    return raw.threads.flatMap((thread) => thread.messages).filter((message) => message.body.includes(text)).length;
  }, word);
const lineState = (page, word) =>
  page.evaluate((text) => {
    const line = [...(document.querySelector('#comms-page-body')?.closest('.flex-col')?.querySelectorAll(':scope > ul > li') ?? [])].find((li) => li.innerText.includes(text));
    return line === undefined ? null : (line.getAttribute('data-pending-line') ?? 'sent');
  }, word);

async function dismiss(page) {
  for (const label of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(label, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
}

/** Types into the box and presses Enter (`times` keydowns in one instant); returns ms until the line shows, and the box after. */
async function sendWord(page, word, times = 1) {
  await page.fill(BOX, word);
  return page.evaluate(
    ({ box, text, times }) =>
      new Promise((resolve) => {
        const field = document.querySelector(box);
        const started = performance.now();
        for (let index = 0; index < times; index += 1) {
          field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        }
        const look = () => {
          if ([...(document.querySelector('#comms-page-body')?.closest('.flex-col')?.querySelectorAll(':scope > ul > li') ?? [])].some((li) => li.innerText.includes(text))) {
            resolve({ at: Math.round(performance.now() - started), box: field.value });
            return;
          }
          if (performance.now() - started > 20000) {
            resolve({ at: null, box: field.value });
            return;
          }
          requestAnimationFrame(look);
        };
        look();
      }),
    { box: BOX, text: word, times },
  );
}

const waitState = (page, word, state, timeout) =>
  page.waitForFunction(
    ({ text, want }) => {
      const line = [...(document.querySelector('#comms-page-body')?.closest('.flex-col')?.querySelectorAll(':scope > ul > li') ?? [])].find((li) => li.innerText.includes(text));
      return line !== undefined && (line.getAttribute('data-pending-line') ?? 'sent') === want;
    },
    { text: word, want: state },
    { timeout },
  );

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--disable-audio-output'] });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));

    await page.goto(`${BASE}/comms`, { waitUntil: 'domcontentloaded' });
    await seed(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await dismiss(page);
    await page.waitForSelector(BOX, { timeout: 120000 });
    await sleep(1500);

    // C1. At once, then exactly one.
    const first = await sendWord(page, 'DRIVE-ALPHA');
    console.log(`  C1 the line showed ${first.at} ms after Enter; the box then held "${first.box}"`);
    if (EXPECT_RED) {
      assert.ok(first.at === null || first.at >= 1000, `RED expected: today's code drew the line in ${first.at} ms`);
      console.log('  C1 FAILED on today\'s code, as it should (the line waits for the store)');
      await sleep(3000);
      await sendWord(page, 'DRIVE-BRAVO', 2);
      await sleep(5000);
      const count = await linesWith(page, 'DRIVE-BRAVO');
      console.log(`  C2 two Enters in the same instant made ${count} line(s) on today's code`);
      assert.ok(count >= 2, `RED expected for C2: today's code made ${count} line`);
      console.log('\ndrive-comms-send --expect-red: C1 and C2 FAILED on today\'s code, as they should (C3 to C6 are new: no NOT SENT line exists today)');
      return;
    }
    assert.ok(first.at !== null && first.at <= 200, `the line took ${first.at} ms`);
    assert.equal(first.box, '', 'the box still held the words');
    assert.equal(await lineState(page, 'DRIVE-ALPHA'), 'sending', 'the line is not marked as sending while it goes');
    await waitState(page, 'DRIVE-ALPHA', 'sent', 15000);
    assert.equal(await linesWith(page, 'DRIVE-ALPHA'), 1, 'not exactly one line once the copy came back');
    pass(`C1 the line shows in ${first.at} ms with the box empty, SENDING... while the store takes 1.5 s; then exactly one line`);

    // C2. Two Enters in the same instant.
    const twice = await sendWord(page, 'DRIVE-BRAVO', 2);
    assert.ok(twice.at !== null && twice.at <= 200);
    await waitState(page, 'DRIVE-BRAVO', 'sent', 15000);
    await sleep(2500);
    assert.equal(await linesWith(page, 'DRIVE-BRAVO'), 1, 'two Enters made more than one line');
    pass('C2 two Enters in the same instant: exactly one line');

    // C3. Refused: NOT SENT with its words; TRY AGAIN sends it; REMOVE takes one away.
    await page.evaluate((key) => localStorage.setItem(key, 'fail'), KNOB);
    await sendWord(page, 'DRIVE-CHARLIE');
    await waitState(page, 'DRIVE-CHARLIE', 'failed', 15000);
    const failed = await page.evaluate(() => document.querySelector('[data-pending-line="failed"]')?.innerText ?? '');
    assert.match(failed, /NOT SENT/);
    assert.match(failed, /DRIVE-CHARLIE/);
    assert.match(failed, /\[ TRY AGAIN \]/);
    assert.match(failed, /\[ REMOVE \]/);
    await page.evaluate((key) => localStorage.removeItem(key), KNOB);
    await page.locator('[data-pending-line="failed"]').filter({ hasText: 'DRIVE-CHARLIE' }).getByText('[ TRY AGAIN ]').click();
    await waitState(page, 'DRIVE-CHARLIE', 'sent', 15000);
    assert.equal(await linesWith(page, 'DRIVE-CHARLIE'), 1);
    pass('C3 refused: NOT SENT with its words, [ TRY AGAIN ] and [ REMOVE ]; TRY AGAIN sends it, exactly one line');
    await page.evaluate((key) => localStorage.setItem(key, 'fail'), KNOB);
    await sendWord(page, 'DRIVE-DELTA');
    await waitState(page, 'DRIVE-DELTA', 'failed', 15000);
    await page.locator('[data-pending-line="failed"]').filter({ hasText: 'DRIVE-DELTA' }).getByText('[ REMOVE ]').click();
    await sleep(500);
    assert.equal(await linesWith(page, 'DRIVE-DELTA'), 0, 'REMOVE left the line');
    pass('C3 and REMOVE takes a NOT SENT line away');

    // C4. Stored, never heard back: NOT SENT after the wait and one more read.
    await page.evaluate((key) => localStorage.setItem(key, 'lose'), KNOB);
    const lostAt = Date.now();
    await sendWord(page, 'DRIVE-ECHO');
    assert.equal(await lineState(page, 'DRIVE-ECHO'), 'sending');
    await waitState(page, 'DRIVE-ECHO', 'failed', 40000);
    const waited = Math.round((Date.now() - lostAt) / 1000);
    assert.ok(waited >= 15, `NOT SENT after only ${waited} s`);
    await page.evaluate((key) => localStorage.removeItem(key), KNOB);
    pass(`C4 never heard back (no event, no poll): SENDING..., then NOT SENT after ${waited} s, never SENDING... for ever`);

    // C5. Stored, but the answer was lost: NOT SENT; TRY AGAIN is refused as a duplicate id, the inbox is read once,
    //     and the line shows as sent: one line on screen, one message stored.
    await page.evaluate((key) => localStorage.setItem(key, 'stored-lost'), KNOB);
    await sendWord(page, 'DRIVE-FOXTROT');
    await waitState(page, 'DRIVE-FOXTROT', 'failed', 15000);
    assert.equal(await storedWith(page, 'DRIVE-FOXTROT'), 1, 'the lost-answer send was not filed');
    await page.evaluate((key) => localStorage.removeItem(key), KNOB);
    const retriedAt = Date.now();
    await page.locator('[data-pending-line="failed"]').filter({ hasText: 'DRIVE-FOXTROT' }).getByText('[ TRY AGAIN ]').click();
    await waitState(page, 'DRIVE-FOXTROT', 'sent', 15000);
    const settled = Date.now() - retriedAt;
    await sleep(2000);
    assert.equal(await linesWith(page, 'DRIVE-FOXTROT'), 1, 'more than one line after the duplicate retry');
    assert.equal(await storedWith(page, 'DRIVE-FOXTROT'), 1, 'the retry filed a second message');
    // The 15 s poll could bring the copy first (about one run in eight); the end is the same either way.
    pass(`C5 stored but the answer lost: NOT SENT, then TRY AGAIN (refused as a duplicate, the inbox read) shows it sent in ${settled} ms; one line, one message stored`);

    // C6. A duplicate id refused when nothing was filed: the one inbox read finds nothing, NOT SENT (before the 15 s wait).
    await page.evaluate((key) => localStorage.setItem(key, 'refuse-id'), KNOB);
    const refusedAt = Date.now();
    await sendWord(page, 'DRIVE-GOLF');
    await waitState(page, 'DRIVE-GOLF', 'failed', 12000);
    const refusedIn = Date.now() - refusedAt;
    assert.ok(refusedIn < 12000, `NOT SENT only after ${refusedIn} ms`);
    assert.equal(await storedWith(page, 'DRIVE-GOLF'), 0, 'a refused id was filed');
    await page.evaluate((key) => localStorage.removeItem(key), KNOB);
    await page.locator('[data-pending-line="failed"]').filter({ hasText: 'DRIVE-GOLF' }).getByText('[ REMOVE ]').click();
    pass(`C6 a duplicate id with nothing filed: the inbox read finds nothing, NOT SENT in ${refusedIn} ms, nothing stored`);

    assert.deepEqual(errors, [], `page errors: ${errors.join(' | ')}`);
    console.log(`\ndrive-comms-send: ${passed} passed`);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
