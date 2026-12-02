/*
 * READ WATCH LATER AND HISTORY (extension 0.9.6; SPEC-up-next.md step 9; Luke, 2026-11-30: "Build both (Recommended)"), the extension's half,
 * in a real browser on a pretend https www.youtube.com (this script's own server; the browser reaches nothing else). debaser.site is a
 * pretend page at https://www.machinesite.test, as in drive-see-tabwatch.cjs. The browser's own "allow" box is played as there: refused,
 * and left open, then the browser started again with the leave given.
 *
 *   Y1  no leave: the site is told `leave`, and the SITES page opens at its YouTube row, which asks nothing until pressed;
 *   Y2  [ LET IT READ YOUTUBE.COM ] refused: nothing kept marked;
 *   Y3  the box left open, then the leave given: youtube.com marked apart for reading, and the row says so with STOP;
 *   Y4  kept apart: youtube.com is not "allowed", gets no sign-in copy, is not on the SITES list;
 *   Y5  signed in: both lists, in youtube.com's order, every shape read (old and new), each video once, the side column's suggestions and
 *       the "more" item never taken; read as the reader is signed in (the browser's cookie goes with it); the account's name;
 *   Y6  never guessed: signed out (youtube.com says so, or sends the sign-in page) is `signed-out`; a page whose shape changed is `unread`,
 *       never an empty list (mutant `guess` must FAIL here); an empty list youtube.com says is empty is an empty list;
 *   Y7  [ STOP READING YOUTUBE.COM ]: no longer marked for reading, and leave the browser would not give back still kept apart.
 *
 *   node scripts/drive-see-youtube.cjs
 *   node scripts/drive-see-youtube.cjs --mutant guess   a page that could not be read taken as an empty list (must FAIL)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const https = require('node:https');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

let passed = 0;
const ok = (value, what) => {
  assert.ok(value, what);
  passed += 1;
  console.log(`  ok  ${what}`);
};
const note = (what) => console.log(`  ..  ${what}`);
const MUTANT = process.argv.includes('--mutant') ? process.argv[process.argv.indexOf('--mutant') + 1] : null;
const HOSTS = ['www.machinesite.test', 'www.youtube.com', 'accounts.google.com'];
const BROWSER = 'https://www.machinesite.test/browser';

/* --- youtube.com's pages, in the shapes its pages use ---------------------------------------------------- */
const runs = (text) => ({ runs: [{ text }] });
const oldPlaylistRow = (videoId, title, channel, seconds) => ({ playlistVideoRenderer: { videoId, title: runs(title), shortBylineText: runs(channel), lengthSeconds: String(seconds), lengthText: { simpleText: 'x' } } });
const lockup = (contentId, title, channel, badge) => ({
  lockupViewModel: {
    contentId,
    contentType: 'LOCKUP_CONTENT_TYPE_VIDEO',
    contentImage: { thumbnailViewModel: { overlays: [{ thumbnailOverlayBadgeViewModel: { thumbnailBadges: [{ thumbnailBadgeViewModel: { text: badge } }] } }] } },
    metadata: { lockupMetadataViewModel: { title: { content: title }, metadata: { contentMetadataViewModel: { metadataRows: [{ metadataParts: [{ text: { content: channel } }, { text: { content: '1M views' } }] }] } } } },
  },
});
const videoRow = (videoId, title, channel, length) => ({ videoRenderer: { videoId, title: runs(title), ownerText: runs(channel), lengthText: { simpleText: length } } });
const more = { continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: 'x'.repeat(40) } } } };
const tabs = (items) => ({ twoColumnBrowseResultsRenderer: { tabs: [{ tabRenderer: { content: { sectionListRenderer: { contents: [{ itemSectionRenderer: { contents: items } }] } } } }] } });
const WATCH_LATER = {
  contents: tabs([
    { playlistVideoListRenderer: { contents: [oldPlaylistRow('WatchLater1', 'First To Watch', 'Channel One', 245), lockup('WatchLater2', 'Second To Watch', 'Channel Two', '1:02:03'), oldPlaylistRow('WatchLater1', 'First To Watch', 'Channel One', 245), oldPlaylistRow('Deleted0001', '', '', 0), more] } },
  ]),
};
const HISTORY = {
  contents: tabs([
    videoRow('Watched0001', 'Watched Today', 'Channel Three', '12:34'),
    lockup('Watched0002', 'Watched Lockup', 'Channel Four', '3:21'),
    { reelShelfRenderer: { items: [{ shortsLockupViewModel: { onTap: { innertubeCommand: { reelWatchEndpoint: { videoId: 'AShort00001' } } }, overlayMetadata: { primaryText: { content: 'A Short' } } } }] } },
    more,
  ]),
  secondaryResults: { results: [videoRow('Suggested01', 'Never Taken', 'Someone', '1:00')] },
};
const EMPTY = { contents: tabs([{ messageRenderer: { text: runs('This playlist has no videos.') } }]) };
const pageOf = (data, loggedIn, account) =>
  `<!doctype html><title>YouTube</title><script>ytcfg.set({"LOGGED_IN":${loggedIn},"INNERTUBE_API_KEY":"none"});</script>` +
  `<script>var ytInitialData = ${JSON.stringify(data)};</script>` +
  (account ? `<script>window.menu = {"accountName":{"simpleText":${JSON.stringify(account)}}};</script>` : '') +
  '<p>a page of words never read</p>';

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'see-youtube-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem'), '-days', '1', '-subj', '/CN=pretend', '-addext', `subjectAltName=${HOSTS.map((each) => `DNS:${each}`).join(',')}`], { stdio: 'ignore' });
  let mode = 'in';
  const heard = [];
  const server = https.createServer({ key: fs.readFileSync(path.join(dir, 'k.pem')), cert: fs.readFileSync(path.join(dir, 'c.pem')) }, (request, answer) => {
    const host = request.headers.host.split(':')[0];
    const url = new URL(request.url, `https://${host}`);
    const html = { 'content-type': 'text/html; charset=utf-8' };
    if (host === 'www.machinesite.test') return answer.writeHead(200, html).end('<title>TOP</title><p>BROWSER</p>');
    if (host === 'accounts.google.com') return answer.writeHead(200, html).end('<title>Sign in</title>');
    if (url.pathname === '/') {
      // The reader signed in on youtube.com: the browser holds its cookies.
      return answer.writeHead(200, { ...html, 'set-cookie': ['NONE=1; Secure; SameSite=None; Path=/', 'LAX=1; Secure; SameSite=Lax; Path=/'] }).end('<title>YouTube</title>');
    }
    const which = url.pathname === '/playlist' && url.searchParams.get('list') === 'WL' ? 'watchLater' : url.pathname === '/feed/history' ? 'history' : null;
    if (which === null) return answer.writeHead(404, html).end('none');
    heard.push({ which, cookie: request.headers.cookie ?? '' });
    if (mode === 'redirect') return answer.writeHead(302, { location: 'https://accounts.google.com/ServiceLogin?continue=x' }).end();
    if (mode === 'changed') return answer.writeHead(200, html).end('<title>YouTube</title><script>ytcfg.set({"LOGGED_IN":true});</script><script>var somethingNew = {"contents":{}};</script>');
    // The same lists in a shape changed under it: a video whose title moved, beside youtube.com's own words, is never an empty list.
    if (mode === 'moved') return answer.writeHead(200, html).end(pageOf({ contents: tabs([{ lockupViewModel: { contentId: 'MovedTitle1', contentType: 'LOCKUP_CONTENT_TYPE_VIDEO', metadata: { lockupMetadataViewModel: { titleText: { content: 'Moved' } } } } }, { messageRenderer: { text: runs('Some videos are hidden.') } }]) }, true));
    if (mode === 'out') return answer.writeHead(200, html).end(pageOf({ contents: tabs([{ backgroundPromoRenderer: { title: runs('Keep track of what you watch') } }]) }, false));
    if (mode === 'empty') return answer.writeHead(200, html).end(pageOf(EMPTY, true));
    return answer.writeHead(200, html).end(pageOf(which === 'watchLater' ? WATCH_LATER : HISTORY, true, which === 'history' ? 'Pretend Person' : null));
  });
  await new Promise((done) => server.listen(443, '127.0.0.1', done));

  const extension = path.join(dir, 'extension');
  const build = (given) => {
    fs.rmSync(extension, { recursive: true, force: true });
    fs.cpSync(path.join(__dirname, '..', 'extension'), extension, { recursive: true });
    const manifest = JSON.parse(fs.readFileSync(path.join(extension, 'manifest.json'), 'utf8'));
    // debaser.site's own leave (0.9.6) points at the pretend site, as everything else here does.
    // (0.9.7) as a browser that withholds every site (its site access setting), with the leave 0.9.6 shipped: this drive's own subject is unchanged there; every site from install is drive-see-everysite.cjs.
    const own = ['https://www.machinesite.test/*'];
    manifest.host_permissions = given ? ['https://www.youtube.com/*', ...own] : own;
    manifest.externally_connectable.matches = ['https://www.machinesite.test/*'];
    fs.writeFileSync(path.join(extension, 'manifest.json'), JSON.stringify(manifest));
    for (const file of ['sites.js', 'frame.js', 'act.js', 'worker.js', 'signin.js', 'youtube.js']) {
      let text = fs.readFileSync(path.join(extension, file), 'utf8').replace(/\r\n/g, '\n').replaceAll('https://debaser.site', 'https://www.machinesite.test');
      const mutate = (from, to) => {
        assert.ok(text.includes(from), `the mutant finds what it changes: ${from}`);
        text = text.replace(from, to);
      };
      if (file === 'signin.js') mutate('export const PARTITION = { topLevelSite: SITE };', "export const PARTITION = { topLevelSite: 'https://machinesite.test' };");
      if (file === 'youtube.js' && MUTANT === 'guess') mutate("  if (videos.length === 0 && (seen > 0 || !empty)) return { why: 'unread' };\n", '');
      fs.writeFileSync(path.join(extension, file), text);
    }
  };
  let context;
  let worker;
  let page;
  const open = async () => {
    context = await chromium.launchPersistentContext(path.join(dir, 'profile'), {
      executablePath: findChrome(),
      headless: false,
      ignoreHTTPSErrors: true,
      viewport: { width: 1280, height: 800 },
      args: ['--headless=new', `--disable-extensions-except=${extension}`, `--load-extension=${extension}`, `--host-resolver-rules=${HOSTS.map((each) => `MAP ${each} 127.0.0.1`).join(', ')}, EXCLUDE localhost`, '--disable-features=DisableLoadExtensionCommandLineSwitch', '--ignore-certificate-errors'],
      ignoreDefaultArgs: ['--disable-extensions'],
    });
    [worker] = context.serviceWorkers();
    worker ??= await context.waitForEvent('serviceworker', { timeout: 20000 });
    page = await context.newPage();
    page.on('pageerror', (error) => note(`page error: ${error.message.slice(0, 160)}`));
    await page.goto(BROWSER);
  };
  const store = (key) => worker.evaluate(async (name) => (await chrome.storage.local.get(name))[name], key);
  const waitFor = async (check, tries = 40) => {
    for (let at = 0; at < tries; at += 1) {
      const got = await check();
      if (got) return got;
      await new Promise((done) => setTimeout(done, 250));
    }
    return null;
  };
  let id = null;
  const say = (message) => page.evaluate(([extensionId, said]) => new Promise((done) => chrome.runtime.sendMessage(extensionId, said, (answer) => done(chrome.runtime.lastError ? null : (answer ?? null)))), [id, message]).catch(() => 'gone');
  const sitesPage = async () => {
    const sites = await context.newPage();
    await sites.goto(`chrome-extension://${id}/machine.html#sites`);
    await sites.waitForSelector('#youtube', { timeout: 10000 });
    return sites;
  };

  build(false);
  await open();
  try {
    id = new URL(worker.url()).host;

    console.log('\nY1: no leave');
    const counted = () => context.pages().filter((each) => !each.url().endsWith('/welcome.html')).length;
    const before = counted();
    const none = await say({ see: 'youtube-lists' });
    ok(none?.ok === false && none.why === 'leave', `the site is told the extension may not read youtube.com (${JSON.stringify(none)})`);
    // (0.9.8, R1201-39) The one machine tab: an open first-run page becomes it, at a fresh ?n=.
    const opened = await waitFor(async () => context.pages().find((each) => /machine\.html(\?n=\d+)?#youtube$/.test(each.url())));
    ok(opened !== null && counted() === before + 1, 'the SITES page opened at its YouTube row');
    await opened.waitForSelector('#youtube', { timeout: 10000 });
    ok(/YOUTUBE\.COM: NOT READ/.test(await opened.locator('#youtube').innerText()) && /\[ LET IT READ YOUTUBE\.COM \]/.test(await opened.locator('#youtube').innerText()), 'it says not read, with the key');
    ok(heard.length === 0 && (await store('unnamed')) === undefined, 'nothing read, nothing asked, nothing marked');
    await opened.close();

    console.log('\nY2: refused');
    let sites = await sitesPage();
    await sites.evaluate(() => {
      Object.defineProperty(chrome.permissions, 'request', { value: () => Promise.resolve(false), configurable: true });
    });
    await sites.locator('#youtube button', { hasText: 'LET IT READ YOUTUBE.COM' }).click();
    await waitFor(async () => (await store('unnamed')) !== undefined && !((await store('unnamed'))['youtube.com']));
    ok(!((await store('unnamed')) ?? {})['youtube.com'], 'the box refused: nothing kept marked');
    await sites.close();

    console.log('\nY3: the box left open, then the leave given');
    sites = await sitesPage();
    await sites.evaluate(() => {
      Object.defineProperty(chrome.permissions, 'request', { value: () => new Promise(() => undefined), configurable: true });
    });
    await sites.locator('#youtube button', { hasText: 'LET IT READ YOUTUBE.COM' }).click();
    const marked = await waitFor(async () => ((await store('unnamed')) ?? {})['youtube.com']);
    ok(marked?.for?.join() === 'read' && marked.origins.join() === 'https://www.youtube.com/*', `youtube.com marked apart for reading as the box is up (${JSON.stringify(marked)})`);
    await context.close();
    build(true);
    await open();
    sites = await sitesPage();
    const row = await sites.locator('#youtube').innerText();
    ok(/READ ONLY WHEN YOU PRESS/.test(row) && /\[ STOP READING YOUTUBE\.COM \]/.test(row), 'the row says it reads only on a press, with STOP');

    console.log('\nY4: kept apart');
    const has = await say({ see: 'has', address: 'https://www.youtube.com/watch?v=Abcdefghijk' });
    ok(has?.on === false && has.named === false, `the site is told youtube.com is not allowed (${JSON.stringify(has)})`);
    const copy = await say({ see: 'signin', address: 'https://www.youtube.com/' });
    ok(copy?.copied === 0 && copy.why === 'not-allowed', `no sign-in copy (${JSON.stringify(copy)})`);
    const listed = await sites.locator('#beside').innerText();
    ok(/NO SITE ADDED BY NAME/.test(listed), `not on the SITES list (${listed.slice(0, 160).replace(/\s+/g, ' ')})`);
    await sites.close();

    console.log('\nY5: signed in');
    const yt = await context.newPage();
    await yt.goto('https://www.youtube.com/');
    await yt.close();
    heard.length = 0;
    const lists = await say({ see: 'youtube-lists' });
    ok(lists?.ok === true, `both lists (${JSON.stringify(lists).slice(0, 200)})`);
    ok(JSON.stringify(lists.watchLater) === JSON.stringify([{ id: 'WatchLater1', title: 'First To Watch', channel: 'Channel One', seconds: 245 }, { id: 'WatchLater2', title: 'Second To Watch', channel: 'Channel Two', seconds: 3723 }]), 'Watch Later in order, old and new shapes, once each, a row with no title left out, the "more" item not followed');
    ok(JSON.stringify(lists.history) === JSON.stringify([{ id: 'Watched0001', title: 'Watched Today', channel: 'Channel Three', seconds: 754 }, { id: 'Watched0002', title: 'Watched Lockup', channel: 'Channel Four', seconds: 201 }, { id: 'AShort00001', title: 'A Short', channel: '', seconds: null }]), 'history in order, a Short too, the side column\'s suggestion never taken');
    ok(lists.account === 'Pretend Person', 'the account\'s name, as youtube.com\'s page showed it');
    ok(heard.length === 2 && heard.every((each) => /\bNONE=1\b/.test(each.cookie)), 'both pages read as the reader is signed in (the browser\'s cookie went with them)');
    note(`a SameSite=Lax cookie went too: ${heard.every((each) => /\bLAX=1\b/.test(each.cookie))}`);
    ok(!Object.keys(lists).some((key) => !['see', 'ok', 'watchLater', 'history', 'account'].includes(key)), 'nothing else handed over');

    console.log('\nY6: never guessed');
    mode = 'out';
    ok((await say({ see: 'youtube-lists' }))?.why === 'signed-out', 'youtube.com says nobody is signed in: signed-out');
    mode = 'redirect';
    ok((await say({ see: 'youtube-lists' }))?.why === 'signed-out', 'youtube.com sends the sign-in page: signed-out');
    mode = 'empty';
    const empty = await say({ see: 'youtube-lists' });
    ok(empty?.ok === true && empty.watchLater.length === 0 && empty.history.length === 0, 'youtube.com says the lists are empty: empty lists');
    mode = 'changed';
    const changed = await say({ see: 'youtube-lists' });
    ok(changed?.ok === false && changed.why === 'unread', `a page whose shape changed: unread, never an empty list (${JSON.stringify(changed)})`);
    mode = 'moved';
    const moved = await say({ see: 'youtube-lists' });
    ok(moved?.ok === false && moved.why === 'unread', `videos it can't read, beside youtube.com's words: unread, never an empty list (${JSON.stringify(moved)})`);
    mode = 'in';

    console.log('\nY7: STOP READING YOUTUBE.COM');
    sites = await sitesPage();
    await sites.locator('#youtube button', { hasText: 'STOP READING YOUTUBE.COM' }).click();
    const after = await waitFor(async () => {
      const kept = ((await store('unnamed')) ?? {})['youtube.com'];
      return kept && !kept.for.includes('read') ? kept : null;
    });
    ok(after !== null, `no longer marked for reading (${JSON.stringify(after)})`);
    const stillApart = await say({ see: 'has', address: 'https://www.youtube.com/' });
    ok(stillApart?.on === false, 'leave the browser would not give back (written in this pretend manifest) is still kept apart, never "added"');
    const heardBefore = heard.length;
    const afterStop = await say({ see: 'youtube-lists' });
    ok(afterStop?.ok === false && afterStop.why === 'leave' && heard.length === heardBefore, `its own press only: once stopped, a press reads nothing though the browser still gives the leave (${JSON.stringify(afterStop)})`);
    await sites.close();

    console.log(`\n${passed} ok${MUTANT ? ` (mutant ${MUTANT}: it should have failed)` : ''}`);
  } finally {
    await context?.close().catch(() => undefined);
    server.close();
  }
  if (MUTANT) process.exit(3);
})().catch((error) => {
  console.error(`\nFAILED: ${error.message}`);
  process.exit(1);
});
