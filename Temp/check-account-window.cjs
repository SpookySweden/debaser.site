/*
 * THE ACCOUNT window (SPEC-dock.md step 6, R1202-12; Luke, 2026-12-02: "add a few more like media, forum, account, etc and
 * have them each open uniquely curated windows suiting to their purpose and contents"): its sizes, its address, the dock's
 * key, and what it never holds.
 *   npx tsc app/lib/auth/account-window.ts --rootDir app --outDir Temp/account-window-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
const W = require('./account-window-out/lib/auth/account-window.js');

// 1. Three sizes, read off the body's width, at the FORUM and MEDIA windows' breaks.
assert.equal(W.accountTier(0), 'small', 'not measured yet: small');
assert.equal(W.accountTier(W.ACCOUNT_WINDOW.size.w), 'small', 'its first box is the small window');
assert.equal(W.accountTier(W.ACCOUNT_TIER_WIDER - 1), 'small');
assert.equal(W.accountTier(W.ACCOUNT_TIER_WIDER), 'wider');
assert.equal(W.accountTier(W.ACCOUNT_TIER_BIG - 1), 'wider');
assert.equal(W.accountTier(W.ACCOUNT_TIER_BIG), 'big', 'filled on a laptop (1366): big');
assert.ok(W.ACCOUNT_WINDOW.min.w < W.ACCOUNT_TIER_WIDER, 'it can be made small again by hand');

// 2. Open and shut, and its address: `?accountwin=1` opens it; shutting spends only that word.
assert.equal(W.accountWindowState().open, false, 'shut to start');
W.openAccountWindow();
assert.equal(W.accountWindowState().open, true);
W.toggleAccountWindow();
assert.equal(W.accountWindowState().open, false, 'the key shuts it again');
assert.equal(W.accountWindowServerState().open, false, 'never open on the server');
assert.equal(W.accountWindowRequested('accountwin=1'), true);
assert.equal(W.accountWindowRequested('tab=privacy'), false);
assert.equal(W.withoutAccountWindow('?accountwin=1'), '', 'the window\'s word alone: nothing left');
assert.equal(W.withoutAccountWindow('tab=privacy&accountwin=1'), 'tab=privacy', 'the page\'s own part kept');

// 3. What stays on the page (the coordinator, 2026-12-04): four parts, each with a mark and the words on its keys.
assert.deepEqual(W.ACCOUNT_PAGE_ONLY.map((entry) => entry.part), ['password', 'google link', 'delete account', 'lost account']);
const accountPage = ['AccountSecurityPanel', 'AccountGoogleLink', 'AccountDetails'].map((name) => read(`app/components/${name}.tsx`)).join('\n');
assert.match(accountPage, /type="password"/, 'the page draws password fields (AccountSecurityPanel)');
assert.match(accountPage, /data-account-google/, 'the Google link wears its mark on the page');
assert.match(accountPage, /id="danger-zone"/, 'the danger zone wears its mark on the page');
assert.match(read('app/components/LostAccountWindow.tsx'), /\[ GET IT BACK \]/, 'the lost account\'s key reads GET IT BACK');
for (const [part, words] of [['password', '[ CHANGE PASSWORD ]'], ['google link', '[ LINK GOOGLE ACCOUNT ]'], ['delete account', '[ DELETE ACCOUNT ]'], ['lost account', '[ GET IT BACK ]']])
  assert.ok(W.ACCOUNT_PAGE_ONLY.find((entry) => entry.part === part).words.test(words), `${part}: its words find "${words}"`);

// 4. The window is built from the page's and PREFERENCES' parts, never the page-only ones.
const win = read('app/components/AccountWindow.tsx');
for (const name of ['AccountSecurityPanel', 'AccountGoogleLink', 'AccountForms', 'AccountDetails', 'AccountConsole', 'LostAccountWindow', 'GoogleSignInButton'])
  assert.doesNotMatch(win, new RegExp(`from '\\./${name}'`), `the window imports no ${name}`);
assert.match(win, /import NotificationMenu from '\.\/NotificationMenu'/, 'notifications: the bell\'s own list');
assert.match(win, /import \{ ConstitutionChoice, ThemeList \} from '\.\/PreferencesWindow'/, 'the switches: PREFERENCES\' own');
assert.match(win, /onClick=\{resetLayout\}/, 'the windows\' reset: the layout store\'s own');
assert.match(win, /<SignedIn key=\{user\.id\}/, 'the signed-in half is keyed by the account, so SIGN OUT leaves nothing of it');
assert.match(win, /maximisable\s+aboveBottomBar/, 'filled, it stops above the music bar');

// 5. The dock's ACCOUNT key opens the window (no longer the page), lit while it shows.
const dock = read('app/components/dock/Dock.tsx');
// Updated on purpose 2026-12-25 (WINDOW FOLD): the press goes through `pressWindow`, which brings a folded window back before it shuts one.
assert.match(dock, /account: \(\) => pressWindow\('account', accountWindowState\(\)\.open, no, toggleAccountWindow\)/, 'ACCOUNT opens the window');
assert.doesNotMatch(dock, /account: \(\) => goTo\('\/account'\)/, 'not the page any more');
assert.match(dock, /account: useOpen\(subscribeToAccountWindow, accountOpen\)/, 'lit while the window shows');
assert.match(read('app/lib/ui/dock.ts'), /key: 'account'[^\n]*what: 'Opens the ACCOUNT window/, 'its words say so');
// (2026-12-19) Each window stands in a boundary of its own there (Contained.tsx), so one that breaks goes alone.
assert.match(read('app/layout.tsx'), /<MediaWindow \/><\/Contained>\s*<Contained name="[^"]+"><AccountWindow \/>/, 'drawn once, in the layout, beside the MEDIA window');

console.log('check-account-window: all passed');
