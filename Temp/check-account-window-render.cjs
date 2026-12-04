/*
 * Scratch check for THE ACCOUNT window (R1202-12 THE DOCK step 6), run from the root:
 *   npx tsc app/components/AccountWindow.tsx --rootDir app --outDir Temp/account-window-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-account-window-render.cjs
 *
 * A server render of app/components/AccountWindow.tsx with the session, the bell and the profile faked: shut, it draws
 * nothing; small is your card, your notifications and SIGN OUT; wider adds the constitution and theme switches and the
 * windows' reset; big adds the account page's own parts; a guest gets one card that goes to the page. At no size, signed in
 * or not, does it draw a password field, the Google link, the danger zone or the lost account's key (ACCOUNT_PAGE_ONLY),
 * and none of those parts is anywhere in its import graph. Pressing, resizing, SIGN OUT and OPEN IN OS in a browser:
 * scripts/drive-dock.cjs step 14 (`--account-only`).
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = './account-window-render';
const OUT_DIR = path.join(__dirname, 'account-window-render');

function stub(file, exports) {
  const resolved = require.resolve(file);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}
const tag = (name, attrs = {}) => (props) => React.createElement('div', { [`data-stand-in`]: name, ...attrs }, props?.children);

const account = { id: 'u1', email: 'someone@mock.invalid', displayName: 'ANNA', createdAt: '2026-12-01T12:00:00.000Z', backend: 'mock' };
let auth = { user: account, status: 'authenticated', signOut: async () => undefined };
const profile = { status: 'drawing page 40', avatar: { versions: [] } };

stub(`${OUT}/components/AuthProvider.js`, { useAuth: () => auth });
stub(`${OUT}/components/DockWindow.js`, { default: ({ children }) => React.createElement('aside', { 'data-dock-window': 'account-window' }, children) });
stub(`${OUT}/components/NotificationMenu.js`, { default: tag('notification-menu') });
stub(`${OUT}/components/PreferencesWindow.js`, { ConstitutionChoice: tag('constitution'), ThemeList: tag('themes') });
stub(`${OUT}/components/PresenceProvider.js`, { usePresence: () => ({ status: 'online', record: undefined, noLamp: false, lampPrivate: false }) });
stub(`${OUT}/components/ForumProvider.js`, { useForum: () => ({ threads: [], ready: true }) });
stub(`${OUT}/components/PrivacySwitches.js`, { default: tag('privacy-switches') });
stub(`${OUT}/components/ProfileAvatar.js`, { default: tag('avatar') });
stub(`${OUT}/components/ProfileName.js`, { default: ({ author }) => React.createElement('span', null, author.displayName) });
stub(`${OUT}/components/ProfileBoardActivity.js`, { default: tag('board-activity') });
stub(`${OUT}/components/ProfileCustomiserWindow.js`, { default: () => null });
stub(`${OUT}/components/TimeStamp.js`, { default: () => React.createElement('span', null, 'THEN') });
stub(`${OUT}/lib/profile/use-public-profile.js`, { usePublicProfile: () => ({ profile, ready: true }) });
stub(`${OUT}/lib/profile/visibility.js`, { currentAvatarVersion: () => undefined });
stub(`${OUT}/lib/profile/avatar-crop.js`, { displayCrop: () => null });
stub(`${OUT}/lib/profile/name-colours.js`, { profileNameColour: () => null, nameColourHex: () => null });
stub(`${OUT}/lib/ui/window-layout.js`, { resetLayout: () => undefined });
stub(`${OUT}/lib/ui/theme-slot.js`, { subscribeToTheme: () => () => undefined, themeState: () => ({ id: 'original' }) });
stub('next/link', { default: ({ href, children, ...rest }) => React.createElement('a', { href, ...rest }, children) });
stub('next/navigation', { usePathname: () => '/forum', useRouter: () => ({ push: () => undefined, replace: () => undefined }), useSearchParams: () => new URLSearchParams('') });

// Spelled out (not `${OUT}`), so check-structure sees that this check renders the window.
const Module = require('./account-window-render/components/AccountWindow.js');
const AccountWindow = Module.default;
const { AccountWindowBody } = Module;
const { ACCOUNT_TIER_WIDER, ACCOUNT_TIER_BIG, ACCOUNT_PAGE_ONLY } = require(`${OUT}/lib/auth/account-window.js`);

let failures = 0;
function test(name, run) {
  try {
    run();
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`  FAIL ${name}\n       ${error.message.split('\n')[0]}`);
  }
}

const draw = (width) => renderToStaticMarkup(React.createElement(AccountWindowBody, { width }));
/** What a reader sees: the words between the tags (attributes, such as the explain boxes' words, left out). */
const words = (html) => html.replace(/<[^>]*>/g, ' ');
const SIZES = [['small', 0], ['wider', ACCOUNT_TIER_WIDER], ['big', ACCOUNT_TIER_BIG]];

/** The four page-only parts, by mark and by the words on their keys. */
function holdsNoPageOnlyPart(html, where) {
  for (const entry of ACCOUNT_PAGE_ONLY) {
    const marks = {
      password: /type="password"/,
      'google link': /data-account-google/,
      'delete account': /id="danger-zone"/,
      'lost account': /data-lost-account/,
    }[entry.part];
    assert.doesNotMatch(html, marks, `${where}: no ${entry.part} (its mark)`);
    assert.doesNotMatch(words(html), entry.words, `${where}: no ${entry.part} (its words)`);
  }
}

test('shut on the server: draws nothing', () => {
  assert.equal(renderToStaticMarkup(React.createElement(AccountWindow)), '');
});

test('small: your card (picture, name, your status line, ONLINE NOW), your notifications, SIGN OUT, OPEN IN OS', () => {
  const html = draw(0);
  assert.match(html, /data-account-window-tier="small"/);
  assert.match(html, /data-account-window-card="u1"/);
  assert.match(html, /data-stand-in="avatar"/);
  assert.match(html, />ANNA</);
  assert.match(html, /data-account-window-status[^>]*>drawing page 40</);
  assert.match(html, />ONLINE NOW</);
  assert.match(html, /data-account-window-part="NOTIFICATIONS"[\s\S]*data-stand-in="notification-menu"/);
  assert.match(html, /data-account-window-sign-out[^>]*>\[ SIGN OUT \]</);
  assert.match(html, /<a href="\/account"[^>]*data-account-window-open-in-os/);
  assert.doesNotMatch(html, /data-stand-in="constitution"|data-stand-in="themes"|data-account-window-reset|data-account-window-column="page"/);
});

test('wider: the constitution and theme switches and the windows\' reset too; not the page\'s parts', () => {
  const html = draw(ACCOUNT_TIER_WIDER);
  assert.match(html, /data-account-window-tier="wider"/);
  assert.match(html, /data-account-window-column="settings"[\s\S]*data-stand-in="constitution"[\s\S]*data-stand-in="themes"[\s\S]*data-account-window-reset/);
  assert.match(html, /data-account-window-sign-out/, 'SIGN OUT still there');
  assert.doesNotMatch(html, /data-account-window-column="page"/);
});

test('big: the account page\'s parts too: profile keys, details, board activity, PRIVACY', () => {
  const html = draw(ACCOUNT_TIER_BIG);
  assert.match(html, /data-account-window-tier="big"/);
  assert.match(html, /data-account-window-column="page"/);
  assert.match(html, /data-account-window-edit-profile/);
  assert.match(html, /<a href="\/profile\/u1"/);
  assert.match(html, /EMAIL: someone@mock\.invalid/);
  assert.match(html, /data-stand-in="board-activity"/);
  assert.match(html, /data-stand-in="privacy-switches"/);
});

test('signed in, at every size: no password field, Google link, danger zone or lost account', () => {
  for (const [name, width] of SIZES) holdsNoPageOnlyPart(draw(width), `signed in, ${name}`);
});

test('a guest, at every size: one card that goes to the page; no card, notifications, SIGN OUT, nor any page-only part', () => {
  auth = { user: null, status: 'anonymous', signOut: async () => undefined };
  try {
    for (const [name, width] of SIZES) {
      const html = draw(width);
      assert.match(html, /data-account-window-who="guest"/, name);
      assert.match(html, /<a href="\/account"[^>]*data-account-window-log-in/, `${name}: LOG IN goes to the page`);
      assert.doesNotMatch(html, /data-account-window-card|data-stand-in="notification-menu"|data-account-window-sign-out|ANNA|drawing page 40|someone@/, `${name}: nothing of an account`);
      holdsNoPageOnlyPart(html, `guest, ${name}`);
    }
  } finally {
    auth = { user: account, status: 'authenticated', signOut: async () => undefined };
  }
});

// Followed from the window's own compiled file through every local require, not read off the folder: a narrowed checks run
// keeps the folder, so a file an earlier compile left there must neither fail this nor stand in for a real import.
function importGraph(entry) {
  const seen = new Set();
  const stack = [entry];
  while (stack.length > 0) {
    const file = stack.pop();
    if (seen.has(file) || !fs.existsSync(file)) continue;
    seen.add(file);
    for (const match of fs.readFileSync(file, 'utf8').matchAll(/require\("(\.{1,2}\/[^"]+)"\)/g)) {
      const base = path.resolve(path.dirname(file), match[1]);
      stack.push(fs.existsSync(`${base}.js`) ? `${base}.js` : path.join(base, 'index.js'));
    }
  }
  return [...seen].map((file) => path.basename(file, '.js'));
}

test('its whole import graph holds none of the page-only parts', () => {
  const graph = importGraph(path.join(OUT_DIR, 'components', 'AccountWindow.js'));
  assert.ok(graph.includes('AccountWindow') && graph.includes('account-window') && graph.length > 10, `the graph was followed (${graph.length} files)`);
  for (const name of ['AccountSecurityPanel', 'AccountGoogleLink', 'AccountForms', 'AccountDetails', 'AccountConsole', 'LostAccountWindow', 'GoogleSignInButton'])
    assert.equal(graph.includes(name), false, `${name} is in the import graph: something the window imports draws it`);
});

console.log(failures === 0 ? 'check-account-window-render: all passed' : `check-account-window-render: ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
