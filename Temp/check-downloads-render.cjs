/*
 * DOWNLOADS on screen (SPEC-downloads-playlists.md part 4, R1201-44): the window as it first draws, and a line of each
 * kind. (The list's rules are scripts/check-downloads-log.cjs; the window driven in a browser, Ctrl+J, the shelf key and a
 * real file saved, is scripts/drive-downloads.cjs.) From the root:
 *   npx tsc app/components/DownloadsWindow.tsx --rootDir app --outDir Temp/downloads-render-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-downloads-render.cjs
 *
 * - shut, the window draws nothing (server rendering always sees it shut; signed out is the drive's step a)
 * - its inside says where the browser's own list is, and reads the list first (no CLEAR ALL until there are lines)
 * - a sent line: its title opens it on MEDIA, where from, as what, SENT, FETCH AGAIN and x, each with its EXPLAIN words
 * - a refused line: FAILED with the server's words, or the plain words when there are none
 * - a working line (a job the server is making, push 3): the job's own words, its bar at how far, FETCH AGAIN held
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = path.join(__dirname, 'downloads-render-out');

function stub(file, exports) {
  const resolved = require.resolve(file);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

let auth = { status: 'anonymous', user: null };
stub(path.join(OUT, 'components/AuthProvider.js'), { useAuth: () => auth });
stub(path.join(OUT, 'components/DockWindow.js'), { default: ({ title, status, children }) => el('section', { 'data-window': title, 'data-status': status }, children) });
// The press and the browser's own storage are not here: the drive proves those in a browser.
stub(path.join(OUT, 'lib/downloads/download-press.js'), { pressDownload: async () => 'sent', watchJob: async () => 'sent' });
stub(path.join(OUT, 'lib/kept/kept.js'), {
  keptAccountOf: (userId) => `mock:${userId}`,
  keptSessionAccount: () => null,
  readKept: async () => null,
  writeKept: async () => undefined,
});
stub('next/navigation', { useSearchParams: () => new URLSearchParams(''), usePathname: () => '/forum', useRouter: () => ({ replace: () => undefined, push: () => undefined }) });
stub('next/link', { default: ({ href, children, ...rest }) => el('a', { href, ...rest }, children) });

const { default: DownloadsWindow, DownloadsList, DownloadLineRow } = require('./downloads-render-out/components/DownloadsWindow.js');
const { closeDownloads } = require('./downloads-render-out/lib/downloads/downloads-window.js');

/* --- the window ------------------------------------------------------------------------------------ */
closeDownloads();
assert.equal(renderToStaticMarkup(el(DownloadsWindow)), '', 'shut, it draws nothing');
auth = { status: 'signed-in', user: { id: 'u1' } };
// Server rendering always sees the window shut (its server state), so its inside is drawn on its own.
const html = renderToStaticMarkup(el(DownloadsList, { userId: 'u1' }));
assert.match(html, /aria-label="Your downloads"/, 'the list');
assert.match(html, /THE BROWSER&#x27;S OWN LIST: ITS ⋯ MENU, DOWNLOADS/, "where the browser's own list is");
assert.match(html, /READING YOUR LIST\.\.\./, 'it reads the list first');
assert.doesNotMatch(html, /CLEAR ALL/, 'no CLEAR ALL before there are lines');
console.log('  ok    the window draws nothing shut; its inside reads the list first');

/* --- a line of each kind --------------------------------------------------------------------------- */
const again = { platform: 'commons', externalId: 'File:Example.jpg', kind: 'image', title: 'Example', choice: 'file' };
const at = new Date(Date.now() - 60_000).toISOString();
const sent = renderToStaticMarkup(
  el(DownloadLineRow, { userId: 'u1', line: { id: 'a', title: 'Example & co', from: 'COMMONS', as: 'PICTURE', at, state: 'sent', again } }),
);
assert.match(sent, /data-downloads-state="sent"/, 'a sent line');
assert.match(sent, /href="\/media\?q=Example%20%26%20co"/, 'its title opens it on MEDIA, searched by the title');
assert.match(sent, /COMMONS · PICTURE · TODAY \d\d:\d\d/, 'where from, as what, and when');
assert.match(sent, /SENT TO YOUR BROWSER ✓/, 'SENT');
assert.match(sent, /\[ FETCH AGAIN \]/, 'FETCH AGAIN');
assert.match(sent, /\[ × \]/, 'x');
const explained = (sent.match(/data-explain=/g) ?? []).length;
assert.equal(explained, 3, `the title, FETCH AGAIN and x each explain themselves (${explained})`);
const refused = renderToStaticMarkup(
  el(DownloadLineRow, { userId: 'u1', line: { id: 'b', title: 'Gone', from: 'YOUTUBE', as: 'VIDEO', at, state: 'refused', words: 'THE PLATFORM SAID NO.', again } }),
);
assert.match(refused, /data-downloads-state="refused"/, 'a refused line');
assert.match(refused, /FAILED: THE PLATFORM SAID NO\./, "FAILED with the server's words");
const plain = renderToStaticMarkup(el(DownloadLineRow, { userId: 'u1', line: { id: 'c', title: 'Gone', from: 'YOUTUBE', as: 'VIDEO', at, state: 'refused', again } }));
assert.match(plain, /FAILED: IT COULDN&#x27;T BE DOWNLOADED JUST NOW\./, 'or the plain words when there are none');
console.log('  ok    a sent line and a refused line draw what they say');
const working = renderToStaticMarkup(
  el(DownloadLineRow, { userId: 'u1', line: { id: 'd', title: 'Big Buck Bunny', from: 'YOUTUBE', as: 'MP3', at, state: 'working', job: 'J'.repeat(32), words: 'FETCHING FROM YOUTUBE 41%', percent: 41.7, again } }),
);
assert.match(working, /data-downloads-state="working"/, 'a working line');
assert.match(working, /data-downloads-said="true">FETCHING FROM YOUTUBE 41%</, "the job's own words, and only those");
assert.match(working, /role="progressbar"[^>]*aria-valuenow="42"/, 'its bar says how far');
assert.match(working, /width:41.7%/, 'and is drawn that far');
assert.match(working, /<button[^>]*disabled=""[^>]*data-downloads-again/, 'FETCH AGAIN held while it is made');
assert.doesNotMatch(sent, /progressbar/, 'a sent line has no bar');
console.log('  ok    a working line shows the job and its bar');
