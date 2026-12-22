/*
 * CURATING THE MEDIA FEED (Luke, 2026-12-20: "a tool for me to help curate the media feed"): the marks, the file they are kept in, who may
 * read and write them, and that a hidden result leaves the feed however it came.
 *   npx tsc app/api/admin/curate/route.ts app/api/web/curated/route.ts app/lib/web/curation/marks.ts app/lib/web/curation/store.ts app/lib/web/feed-rank.ts app/components/CurateDesk.tsx --rootDir app --outDir Temp/media-curation-out --module commonjs --target es2022 --lib es2022,dom,dom.iterable --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-media-curation.cjs
 *
 * A real file in a temporary folder and the two routes themselves. No database, no network.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const OUT = path.join(__dirname, 'media-curation-out');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'check-media-curation-'));
const FILE = path.join(DIR, 'marks.json');
process.env.MEDIA_CURATION_DIR = DIR;
let passed = 0;
const same = (actual, expected, what) => {
  assert.deepEqual(actual, expected, what);
  passed += 1;
};
const ok = (value, what) => same(Boolean(value), true, what);

const asked = (over = {}) => ({ key: 'video:youtube:aaaaaaaaaaa', id: 'youtube:aaaaaaaaaaa', platform: 'youtube', kind: 'video', title: 'A title', creator: 'Maker', url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', lane: 'you', why: 'PICKED FOR TODAY', note: '', mark: 'good', ...over });
const post = (body, headers = {}) => new Request('http://localhost/api/admin/curate', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });

/** A pretend auth server: it knows every token by the account written in it. */
const auth = http.createServer((request, response) => {
  const token = (request.headers.authorization ?? '').replace('Bearer ', '');
  response.setHeader('content-type', 'application/json');
  response.end(JSON.stringify({ id: JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString() || '{}').sub, aud: 'authenticated', is_anonymous: false }));
});
const listening = () => new Promise((done) => auth.listen(0, '127.0.0.1', () => done(auth.address().port)));

(async () => {
  const marks = require(path.join(OUT, 'lib/web/curation/marks.js'));
  const store = require(path.join(OUT, 'lib/web/curation/store.js'));
  const desk = require(path.join(OUT, 'api/admin/curate/route.js'));
  const open = require(path.join(OUT, 'api/web/curated/route.js'));
  const { sameKeyOf } = require(path.join(OUT, 'lib/web/feed-rank.js'));

  /* ------------------------------------------------------------------ what a mark is */
  for (const wrong of [null, 'good', [], {}, asked({ mark: 'best' }), asked({ mark: undefined }), asked({ key: '' }), asked({ id: '' }), asked({ title: 7 }), asked({ key: 'x'.repeat(2001) })]) same(marks.readAsked(wrong), null, `refused: ${JSON.stringify(wrong)?.slice(0, 60)}`);
  same(marks.readAsked(asked({ title: 'x'.repeat(900) })).title.length, 400, 'long words are cut');
  same(Object.keys(marks.readAsked({ ...asked(), secret: 'x' })).includes('secret'), false, 'nothing else comes along');

  /* ------------------------------------------------------------------ the file */
  same(await store.readMarks(DIR), [], 'no file yet: no marks');
  const at = (minute) => () => new Date(Date.UTC(2026, 11, 20, 4, minute));
  await store.saveMark(DIR, asked(), at(1));
  let rows = await store.saveMark(DIR, asked({ mark: 'hide' }), at(2));
  same(rows.map((row) => [row.mark, row.at]), [['hide', '2026-12-20T04:02:00.000Z']], 'a second mark on one result takes the place of the first');
  rows = await store.saveMark(DIR, asked({ mark: null }), at(3));
  same(rows, [], 'a mark taken back is gone');
  await Promise.all(Array.from({ length: 25 }, (_, n) => store.saveMark(DIR, asked({ key: `link:${n}`, id: `news:${n}`, mark: n % 2 === 0 ? 'hide' : 'investigate' }))));
  rows = await store.readMarks(DIR);
  same(rows.length, 25, '25 presses at once: every one is kept');
  same(marks.countMarks(rows), { good: 0, investigate: 12, hide: 13 }, 'and counted');

  // Every feed visit reads the file while he presses: no press may be refused for it.
  let reading = true;
  const readers = Array.from({ length: 6 }, async () => {
    while (reading) {
      await store.readMarks(DIR);
      await new Promise((done) => setTimeout(done, 2));
    }
  });
  try {
    for (let n = 0; n < 150; n += 1) await store.saveMark(DIR, asked({ key: 'link:busy', mark: n % 2 === 0 ? 'good' : null }));
  } finally {
    reading = false;
  }
  await Promise.all(readers);
  same((await store.readMarks(DIR)).length, 25, '150 presses while six readers read: all kept');
  // The file is only opened again once it has changed: a change made by somebody else (a session, the other server) is still seen.
  const byHand = JSON.parse(fs.readFileSync(FILE, 'utf8')).slice(1);
  fs.writeFileSync(FILE, JSON.stringify(byHand));
  rows = await store.readMarks(DIR);
  same(rows.length, 24, 'a change made outside is read');
  if (process.platform === 'win32') {
    const letter = [...'QRSTUVWXYZ'].find((one) => !fs.existsSync(`${one}:\\`));
    await assert.rejects(store.readMarks(`${letter}:\\DEBASER\\media-curation`), 'a missing drive is an error, not "no marks yet"');
    passed += 1;
  }

  /* ------------------------------------------------------------------ who may ask */
  const hidden = await (await open.GET()).json();
  same(Object.keys(hidden), ['hidden'], "everybody's answer holds the hidden keys and nothing else");
  same([...hidden.hidden].sort(), rows.filter((row) => row.mark === 'hide').map((row) => row.key).sort(), 'and only the ones marked HIDE');
  const before = fs.readFileSync(FILE, 'utf8');
  // Not the mock's open door: a site with real accounts, asked with no session.
  Object.assign(process.env, { NEXT_PUBLIC_AUTH_BACKEND: 'supabase', NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${await listening()}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'x', SCREENS_OWNER_ID: 'owner-account', SCREENS_DEV_OPEN: '1' });
  const as = (account) => ({ authorization: `Bearer x.${Buffer.from(JSON.stringify({ sub: account })).toString('base64url')}.x` });
  same((await desk.GET(new Request('http://localhost/api/admin/curate', { headers: as('owner-account') }))).status, 200, 'the owner, signed in, may read the marks (so the refusals below mean something)');
  same((await desk.GET(new Request('http://localhost/api/admin/curate', { headers: as('someone-else') }))).status, 403, 'another account may not');
  same((await desk.POST(post(asked({ key: 'link:someone' }), as('someone-else')))).status, 403, 'nor mark');
  same((await desk.GET(new Request('http://localhost/api/admin/curate'))).status, 403, 'a stranger may not read the marks');
  same((await desk.POST(post(asked({ key: 'link:stranger' })))).status, 403, 'a stranger may not mark');
  same((await desk.POST(post(asked({ key: 'link:other' }), { ...as('owner-account'), 'sec-fetch-site': 'cross-site' }))).status, 403, "nor another site's page");
  same(fs.readFileSync(FILE, 'utf8'), before, 'and nothing was written');
  Object.assign(process.env, { NEXT_PUBLIC_AUTH_BACKEND: 'mock', NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '' });
  same((await desk.POST(post('{not json'))).status, 400, 'not JSON is refused');
  same((await desk.POST(post(asked({ mark: 'best' })))).status, 400, 'not a mark is refused');
  same((await desk.POST(post(asked({ key: 'link:new' })))).status, 200, 'the owner (the local door) may mark');
  same((await (await desk.GET(new Request('http://localhost/api/admin/curate'))).json()).rows[0].key, 'link:new', 'and reads it back, newest first');

  /* ------------------------------------------------------------------ a broken file is never written over */
  fs.writeFileSync(FILE, '[{"half":');
  await assert.rejects(store.saveMark(DIR, asked()), 'a file that cannot be read refuses the mark');
  same(fs.readFileSync(FILE, 'utf8'), '[{"half":', 'and is left as it was');
  same((await open.GET()).status, 503, 'the feed is told it could not be read, not that nothing is hidden');
  same((await desk.POST(post(asked()))).status, 500, 'and the page is told it was not kept');
  fs.rmSync(FILE);
  same((await store.saveMark(DIR, asked())).length, 1, 'a mark after a failed one still goes in');

  /* ------------------------------------------------------------------ the feed */
  same(sameKeyOf({ id: 'a', platform: 'youtube', externalId: 'aaaaaaaaaaa', url: 'https://youtu.be/aaaaaaaaaaa', canonicalUrl: '' }), sameKeyOf({ id: 'b', platform: 'youtube', externalId: 'aaaaaaaaaaa', url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', canonicalUrl: '' }), 'one video has one key however it came, so hiding it hides it everywhere');
  const hook = fs.readFileSync(path.join(__dirname, '..', 'app', 'lib', 'web', 'use-ranked-feed.ts'), 'utf8');
  ok(/dropped: \(item\) => [^\n]*takenOut\(item\)/.test(hook), 'the feed drops what was taken out (driven: scripts/drive-media-curate.cjs)');

  /* ------------------------------------------------------------------ the card */
  const { createElement } = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const { CurateCard } = require('./media-curation-out/components/CurateDesk.js');
  const item = { id: 'youtube:aaaaaaaaaaa', platform: 'youtube', externalId: 'aaaaaaaaaaa', kind: 'video', url: 'https://youtu.be/aaaaaaaaaaa', canonicalUrl: 'https://youtu.be/aaaaaaaaaaa', title: 'A title', creator: 'Maker', publishedAt: '2026-11-20T00:00:00Z', fetchedAt: '2026-11-20T00:00:00Z', alsoOn: [] };
  const draw = (mark, over = {}) => renderToStaticMarkup(createElement(CurateCard, { place: { key: 'k', row: { item, why: { why: 'PICKED FOR TODAY', people: [], block: 0 } } }, marked: mark === null ? undefined : { ...asked({ mark }), at: '' }, failed: null, onMark: () => undefined, ...over }));
  const pressed = (html) => [...html.matchAll(/aria-pressed="(true|false)"[^>]*data-curate-key="(\w+)"/g)].filter((one) => one[1] === 'true').map((one) => one[2]);
  same([draw(null), draw('good'), draw('investigate'), draw('hide')].map(pressed), [[], ['good'], ['investigate'], ['hide']], 'the key of its mark, and only that one, is pressed');
  same([draw('good'), draw('investigate'), draw('hide')].map((html) => html.includes('data-curate-note')), [false, true, false], 'only INVESTIGATE asks what is wrong');
  ok(draw(null, { failed: { mark: 'good', note: '' } }).includes('NOT SAVED'), 'a mark that was not kept says so');
  ok(draw(null).includes('PICKED FOR TODAY') && draw(null).includes('href="https://youtu.be/aaaaaaaaaaa"'), 'it says why the feed shows it and opens at its source');

  console.log(`check-media-curation: ${passed} passed`);
})()
  .catch((error) => {
    console.error(`FAIL ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => {
    auth.close();
    auth.closeAllConnections();
    fs.rmSync(DIR, { recursive: true, force: true });
  });
