/*
 * R1130-55 (visitor test, item 22), in a real browser against a MOCK dev server (no database is touched):
 *
 *   node scripts/drive-starter-wear.cjs --base http://localhost:3345
 *
 * As a new mock account with nothing saved and nothing on its profile:
 *   1. the CHAR tab opens with the starter picker (NEW FIGURE) already open over the bench;
 *   2. a starter picked and STARTed, [ SAVE AND WEAR ] in SAVED CHARACTERS keeps it on the shelf AND puts it on the profile
 *      in one press (ON YOUR PROFILE names it; the mock's shown record holds its strip);
 *   3. the CHAR tab opened again, with a figure saved, does not open the picker by itself;
 *   4. signed out (at /account, the window left open), SAVED CHARACTERS has [ SAVE ] and no [ SAVE AND WEAR ].
 * Every step runs and reports, so a red run names each step that fails. The workbench is ssr:false, so only a real
 * browser sees it (swiftshader for WebGL).
 */
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3345';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const USER = { id: `starter-drive-${Date.now().toString(36)}`, name: 'STARTER DRIVE' };
const NAME = 'FIRST FIGURE';
let passed = 0;
const failed = [];
const pass = (what) => {
  passed += 1;
  console.log(`  ok    ${what}`);
};
const fail = (what) => {
  failed.push(what);
  console.log(`  FAIL  ${what}`);
};

function seed(s) {
  if (sessionStorage.getItem('starter-drive.seeded') !== null) return;
  sessionStorage.setItem('starter-drive.seeded', '1');
  const user = JSON.parse(s);
  const at = new Date(Date.now() - 3600000).toISOString();
  localStorage.setItem('debaser.tour.v2', 'skipped');
  localStorage.setItem('debaser.lost-account.never.v1', '1');
  localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [{ id: user.id, email: `${user.id}@debaser.site`, displayName: user.name, createdAt: at, salt: '', secretHash: '' }], sessionUserId: user.id, bannedIds: [] }));
  localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [user.id]: { userId: user.id, displayName: user.name, bio: '', tags: [], comments: [], updatedAt: at, privacySeen: true } } }));
}

const picker = (page) => page.getByRole('dialog', { name: 'New figure' });
const shelfWindow = (page) => page.getByRole('dialog').filter({ hasText: 'SAVE FIGURE' });

async function openCharTab(page) {
  await page.goto(`${BASE}/profile/${encodeURIComponent(USER.id)}`, { waitUntil: 'domcontentloaded', timeout: 240000 });
  const close = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  const edit = page.getByRole('button', { name: '[ EDIT PROFILE ]' }).first();
  await edit.waitFor({ timeout: 120000 });
  if ((await close.count()) > 0) await close.first().click();
  await edit.click();
  await page.getByRole('button', { name: '[ CHAR 🐰 ]' }).click();
  await page.locator('section[aria-label="FRONT view"] canvas').first().waitFor({ timeout: 120000 });
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    console.log(`starter and SAVE AND WEAR (R1130-55), ${BASE}, new mock account ${USER.id}`);
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.route(/supabase\.(co|in)\/|api\.debaser\.site/, (route) => route.abort());
    await context.addInitScript(seed, JSON.stringify(USER));
    const page = await context.newPage();
    page.on('pageerror', (error) => console.log(`  page error: ${String(error).slice(0, 200)}`));
    await openCharTab(page);

    // 1. The picker is open by itself.
    const opened = await picker(page).waitFor({ timeout: 10000 }).then(() => true, () => false);
    if (opened) pass('the CHAR tab opened with the starter picker (NEW FIGURE) already open, nothing saved and nothing shown');
    else {
      fail('the CHAR tab opened with the starter picker already open (it did not open by itself in 10 s)');
      await page.getByRole('button', { name: /^NEW$/ }).first().click();
      await picker(page).waitFor({ timeout: 10000 });
    }

    // 2. A starter, then SAVE AND WEAR.
    const cards = picker(page).locator('ul button');
    await cards.nth(1).click();
    const starter = (await cards.nth(1).locator('span.text-key').innerText()).split('\n')[0].trim();
    await picker(page).getByRole('button', { name: '[ START ]' }).click();
    await picker(page).waitFor({ state: 'detached', timeout: 10000 });
    await page.getByRole('button', { name: '[ SAVED CHARACTERS ]' }).click();
    const shelf = shelfWindow(page);
    await shelf.waitFor({ timeout: 20000 });
    await shelf.locator('#character-save-name').fill(NAME);
    const wear = shelf.getByRole('button', { name: '[ SAVE AND WEAR ]' });
    if ((await wear.count()) === 0) {
      fail('SAVED CHARACTERS has a [ SAVE AND WEAR ] key beside [ SAVE ] (none there)');
    } else {
      await wear.click();
      await shelf.getByText(NAME, { exact: true }).first().waitFor({ timeout: 20000 });
      const worn = await page
        .waitForFunction(
          (name) => {
            const pick = document.querySelector('#profile-character-pick');
            const chosen = pick?.selectedOptions[0]?.textContent ?? '';
            return chosen.startsWith(name) ? chosen : false;
          },
          NAME,
          { timeout: 120000 },
        )
        .then((handle) => handle.jsonValue(), () => null);
      const record = await page.evaluate((id) => {
        const all = JSON.parse(localStorage.getItem('debaser.profile-character.v1') ?? '{}');
        const mine = all[id];
        return mine === undefined ? null : { characterId: mine.characterId, mood: mine.mood, strip: typeof (mine.stripUrl ?? mine.strip ?? mine.url) === 'string' ? String(mine.stripUrl ?? mine.strip ?? mine.url).slice(0, 22) : JSON.stringify(Object.keys(mine)) };
      }, USER.id);
      const saved = await shelf.locator('ul > li').count();
      if (worn !== null && record !== null && saved === 1) pass(`one press of [ SAVE AND WEAR ]: ${starter} kept as ${NAME} (shelf ${saved}), ON YOUR PROFILE says "${worn}", the mock's shown record holds it (mood ${record.mood}, strip ${record.strip}...)`);
      else fail(`one press of [ SAVE AND WEAR ] keeps and wears it (shelf ${saved}; ON YOUR PROFILE ${worn ?? 'not it'}; shown record ${JSON.stringify(record)})`);
      const status = await page.getByRole('status').filter({ hasText: 'ON YOUR PROFILE.' }).count();
      if (status > 0) pass('the tab\'s line says ON YOUR PROFILE.');
      else fail('the tab\'s line says ON YOUR PROFILE.');
    }
    await shelf.getByRole('button', { name: 'Close window' }).click();

    // 3. Reopened with a figure saved: no picker by itself.
    await openCharTab(page);
    await sleep(5000);
    if ((await picker(page).count()) === 0) pass('the CHAR tab opened again with a figure saved: the picker stays shut');
    else fail('the CHAR tab opened again with a figure saved: the picker stays shut (it opened)');

    // 4. Signed out with the window open: [ SAVE ] and no [ SAVE AND WEAR ]. The window is drawn in the layout, so it stays
    //    open across a move to /account, where [ SIGN OUT ] is (a sign-out in another tab does not sign this one out:
    //    AuthProvider keeps a session in hand).
    await page.getByRole('button', { name: '[ SAVED CHARACTERS ]' }).click();
    await shelf.waitFor({ timeout: 20000 });
    await page.evaluate(() => window.next.router.push('/account'));
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === '[ SIGN OUT ]'), null, { timeout: 120000 });
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '[ SIGN OUT ]').click());
    const out = await page.waitForFunction(() => /NOT SIGNED IN/.test(document.querySelector('[data-top-bar]')?.textContent ?? ''), null, { timeout: 30000 }).then(() => true, () => false);
    const stillOpen = (await shelf.count()) > 0;
    if (!out) fail('signed out from /account (the guest strip never said NOT SIGNED IN)');
    else if (!stillOpen) fail('signed out, SAVED CHARACTERS stays open to be read (it closed)');
    else {
      const keys = { save: await shelf.getByRole('button', { name: '[ SAVE ]' }).count(), wear: await shelf.getByRole('button', { name: '[ SAVE AND WEAR ]' }).count() };
      if (keys.save === 1 && keys.wear === 0) pass('signed out (from /account, the window left open): SAVED CHARACTERS has [ SAVE ] and no [ SAVE AND WEAR ]');
      else fail(`signed out: [ SAVE ] ${keys.save}, [ SAVE AND WEAR ] ${keys.wear} (want 1 and 0)`);
    }
    await context.close();
  } finally {
    await browser.close();
  }
  console.log(`${passed} passed, ${failed.length} failed`);
  console.log(failed.length === 0 ? 'DRIVE PASSED' : `DRIVE FAILED: ${failed.length}`);
  process.exit(failed.length === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
