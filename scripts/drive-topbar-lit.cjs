/*
 * Whatever page you are on, its key in the top bar is lit (Luke, 2026-12-23: "when on docs, it doesnt appear as selected on
 * the top bar"). Every desktop page is opened and the bar is read back: exactly the page's own key says `aria-current="page"`
 * and wears the highlighter, or no key does where the page has none on the bar. VISITOR's four places are read the same way,
 * signed out and signed in. The full desktop is read twice: a visitor who is not signed in, and a signed-in member. A page file that is not named below fails the drive, so a new page cannot slip past it.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-topbar-lit.cjs --built
 *   node scripts/drive-topbar-lit.cjs --base http://localhost:3001      a mock dev server already running
 *
 * For mock data only: the account is seeded into this browser's own storage, and the live hosts are blocked. Every fault is
 * listed before it fails. Not in `npm run checks`: it needs a running site.
 */
const assert = require('node:assert/strict');
const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const ROOT = join(__dirname, '..');
const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3001';
const SLOW = 180000;
const BAR = 'nav[aria-label="Modules"]';
const ME = { id: 'tl-me', name: 'TOPBAR' };

/** Every module with a page, read from the list itself, so a new one is ticked on here without editing this file. */
const MODULES = [...readFileSync(join(ROOT, 'app/lib/ui/modules.ts'), 'utf8').matchAll(/\{ key: '(\w+)', label: '[^']+', href: '(\/[^']*)'/g)].map(([, key, href]) => ({ key, href }));

/** [address, the module whose key is lit; null where the page has none on the bar]. PROJECTS is `home`, MEDIA `web`, STREAM `cytube`, DISCOVER `tagstation`. */
const PAGES = [
  ['/', 'forum'],
  ['/forum', 'forum'],
  ['/media', 'web'],
  ['/media/book/x', 'web'],
  ['/docs', 'docs'],
  ['/docs/00000000-0000-4000-8000-000000000000', 'docs'],
  ['/stream', 'cytube'],
  ['/animate', 'animate'],
  ['/animate/share/x', 'animate'],
  ['/cardbot', 'cardbot'],
  ['/comic', 'comic'],
  ['/comic/studio', 'comic'],
  ['/comic/1', 'comic'],
  ['/comic/1/1', 'comic'],
  ['/discover', 'tagstation'],
  ['/recommendations', 'recommendations'],
  ['/read', 'read'],
  ['/read/x', 'read'],
  ['/browser', 'browser'],
  ['/leaguebot', 'leaguebot'],
  ['/beatbox', 'beatbox'],
  ['/beatbox/credits', 'beatbox'],
  ['/projects', 'home'],
  // The project's own pages sit under PROJECTS (their titles read PROJECTS / DEBASER / ...).
  ['/projects/debaser', 'home'],
  ['/concepts', 'home'],
  ['/links', 'home'],
  ['/lore', 'home'],
  ['/lore/x', 'home'],
  ['/notes', 'home'],
  // Counted under the board by their own pages.
  ['/unsubscribe', 'forum'],
  ['/profile/tl-other', 'forum'],
  // No key of their own on the bar (FILES, USERS, ACCOUNT, COMMS left it; the rest were never on it).
  ['/files', null],
  ['/users', null],
  ['/account', null],
  ['/comms', null],
  ['/privacy', null],
  ['/specimen', null],
  ['/admin/curate', null],
  ['/admin/ops', null],
];

/** VISITOR: [address, the place lit (comic, board, rooms, you) or null, signed in]. */
const VISITOR_PAGES = [
  ['/comic', 'comic', false],
  ['/comic/studio', 'comic', false],
  ['/comic/1/1', 'comic', false],
  ['/forum', 'board', false],
  ['/profile/tl-other', 'board', false],
  ['/stream', 'rooms', false],
  ['/account', 'you', false],
  ['/docs', null, false],
  [`/profile/${ME.id}`, 'you', true],
  ['/account', 'you', true],
];

/** Every desktop page file is in PAGES: `/m/...` is the phone's, which has no top bar. */
function unnamedPages(dir = join(ROOT, 'app'), route = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return route === '' && entry.name === 'm' ? [] : unnamedPages(join(dir, entry.name), `${route}/${entry.name}`);
    if (entry.name !== 'page.tsx') return [];
    const pattern = new RegExp(`^${(route || '/').replace(/\[[^\]]+\]/g, '[^/]+')}$`);
    return PAGES.some(([path]) => pattern.test(path)) ? [] : [route || '/'];
  });
}

function seed({ visitor, account, keys }) {
  window.localStorage.setItem('debaser.tour.v2', 'done');
  window.localStorage.setItem('debaser.desk.auto.v1', '0');
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser-modules-v2', JSON.stringify({ on: Object.fromEntries(keys.map((key) => [key, true])), colours: {} }));
  window.localStorage.setItem('debaser.mode.drive', '1');
  window.localStorage.setItem('debaser.site.mode.v1', visitor ? 'visitor' : 'operator');
  if (account === null) return;
  const at = new Date(Date.now() - 60000).toISOString();
  const user = { id: account.id, email: `${account.id}@debaser.site`, displayName: account.name, createdAt: at, salt: '', secretHash: '', hidden: true };
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: account.id, bannedIds: [] }));
  const profile = { userId: account.id, displayName: account.name, bio: '', tags: [], comments: [], updatedAt: at, privacySeen: true };
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [account.id]: profile } }));
}

async function open(browser, { visitor = false, account = null } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site|\/\/debaser\.site|vercel\.app/, (route) => route.abort());
  await context.addInitScript(seed, { visitor, account, keys: MODULES.map((module) => module.key) });
  return { context, page: await context.newPage() };
}

/** The bar once this reader's own keys are on it (the server draws the starting three; the ticked ones and VISITOR's four come after). */
async function ready(page, visitor) {
  await page.waitForSelector(`${BAR} ${visitor ? '[data-visitor-key="you"]' : 'a[href="/leaguebot"]'}`, { timeout: 60000 });
  await page.waitForTimeout(1500);
}

/** The lit keys, each named: a visitor's place, else the module its link goes to, else its words. */
const lit = (page) =>
  page.$$eval(
    `${BAR} [aria-current="page"]`,
    (found, modules) =>
      found.map((word) => {
        const name = word.getAttribute('data-visitor-key') ?? modules.find((module) => module.href === word.getAttribute('href'))?.key ?? word.textContent.trim();
        return word.classList.contains('module-on') ? name : `${name} (no highlighter)`;
      }),
    MODULES,
  );

(async () => {
  assert.ok(MODULES.length >= 14, `the module list is read (${MODULES.length})`);
  assert.deepEqual(unnamedPages(), [], 'every desktop page is named in PAGES');
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const faults = [];
  let held = 0;

  const look = async (page, { label, path, want, visitor, click }) => {
    try {
      await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: SLOW });
      await ready(page, visitor);
      if (click) {
        await page.click(`${BAR} a[href="${click}"]`);
        await page.waitForURL(`${BASE}${click}`, { timeout: SLOW });
        await page.waitForTimeout(1500);
      }
      const got = await lit(page);
      const expected = want === null ? [] : [want];
      if (JSON.stringify(got) === JSON.stringify(expected)) held += 1;
      else faults.push(`${label}: lit [${got.join(', ')}], wanted [${expected.join(', ')}]`);
    } catch (error) {
      faults.push(`${label}: ${String(error.message).split('\n')[0]}`);
    }
  };

  try {
    for (const account of [null, ME]) {
      const who = account === null ? 'signed out' : 'member';
      const full = await open(browser, { account });
      const pages = account === null ? PAGES : [...PAGES, [`/profile/${ME.id}`, 'forum']];
      for (const [path, want] of pages) await look(full.page, { label: `${who} ${path}`, path, want, visitor: false });
      // Luke's way there: a press on the bar from another page, with no reload.
      await look(full.page, { label: `${who} pressing DOCS on /forum`, path: '/forum', click: '/docs', want: 'docs', visitor: false });
      await full.context.close();
    }

    for (const signedIn of [false, true]) {
      const { context, page } = await open(browser, { visitor: true, account: signedIn ? ME : null });
      for (const [path, want, needsAccount] of VISITOR_PAGES) {
        if (needsAccount === signedIn) await look(page, { label: `VISITOR${signedIn ? ' signed in' : ''} ${path}`, path, want, visitor: true });
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }

  console.log(`${held} page(s) light the right key; ${faults.length} do not.`);
  for (const fault of faults) console.log(`  FAIL  ${fault}`);
  process.exit(faults.length === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
