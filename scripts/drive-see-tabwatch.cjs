/*
 * MEDIA IN ORDINARY TABS (extension 0.9.5; SPEC-up-next.md step 8; Luke, 2026-11-30: "Build both (Recommended)"), the extension's half, in a
 * real browser on pretend https sites (youtube.com, soundcloud.com and the rest are this script's own server; the browser reaches nothing
 * else). debaser.site is a pretend page at https://www.machinesite.test, as in drive-see-signin.cjs. A browser's own "allow" box can't be
 * pressed by a script, so its two answers are played: refused (the page's `permissions.request` answers no), and yes while nobody waited
 * (the box left open, then the browser started again with the leave given, as the reader's yes would give it).
 *
 *   T1  off for everybody: the site is told off, the extension has no leave for a media site, nothing is noted;
 *   T2  [ NOTE MEDIA IN MY TABS ] shows the plain words first; [ YES, NOTE THEM ] asks the browser; refused, nothing is marked and it stays off;
 *   T3  the box left open, then the leave given: on at the next start, its script on the media sites alone;
 *   T4  BROWSER's condition (a): a site whose leave was asked only for this is NOT added: the site is told it is not allowed, no sign-in copy,
 *       no OWN EYE frame, not on the SITES list (mutant `unnamed` must FAIL here);
 *   T5  plays: 40 s of a YouTube video noted under one address per video (a jump not counted), a page that changes address without loading
 *       a new one noted as two, a muted player and 20 s are not handed, another site is never noted, a sound not on the page (SoundCloud)
 *       counted by the browser's media keys;
 *   T6  the hand-over is handed again, unchanged, until debaser.site says it took it under that mark, and only then forgotten;
 *   T7  debaser.site switches it OFF (never on): what was held is forgotten; on again from the SITES page with nothing more to ask;
 *   T8  [ STOP NOTING ]: off, forgotten, its script gone, and leave the browser would not give back still kept apart (never "added").
 *
 *   node scripts/drive-see-tabwatch.cjs
 *   node scripts/drive-see-tabwatch.cjs --mutant unnamed   leave asked for this alone counted as a site added by name (must FAIL)
 *   node scripts/drive-see-tabwatch.cjs --mutant typed     a search's words kept in a line's address (must FAIL)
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
const HOSTS = ['www.machinesite.test', 'www.othersite.test', 'youtube.com', 'www.youtube.com', 'soundcloud.com'];
const BROWSER = 'https://www.machinesite.test/browser';
const MEDIA_ORIGINS = ['youtube.com', 'youtu.be', 'archive.org', 'vimeo.com', 'bandcamp.com', 'twitch.tv', 'soundcloud.com'].flatMap((name) => [`https://${name}/*`, `https://*.${name}/*`]).concat(['video.blender.org', 'framatube.org', 'tilvids.com'].map((host) => `https://${host}/*`));

/** A minute of silence, 8 kHz 8-bit: a sound the page can play four times over in a quarter of the time. */
function silence(seconds) {
  const rate = 8000;
  const size = rate * seconds;
  const wav = Buffer.alloc(44 + size, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + size, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(size, 40);
  return wav;
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'see-tabwatch-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem'), '-days', '1', '-subj', '/CN=pretend', '-addext', `subjectAltName=${HOSTS.map((each) => `DNS:${each}`).join(',')}`], { stdio: 'ignore' });
  const tone = silence(60);
  // A page with one player: `title` its title, `muted` a muted one, `rate` how fast it plays.
  const player = (title, { muted = false, rate = 4 } = {}) =>
    `<title>${title}</title><p>${title}</p><audio id=a src="/tone.wav" ${muted ? 'muted' : ''}></audio><script>const a=document.getElementById('a');a.playbackRate=${rate};a.play();</script>`;
  const server = https.createServer({ key: fs.readFileSync(path.join(dir, 'k.pem')), cert: fs.readFileSync(path.join(dir, 'c.pem')) }, (request, answer) => {
    const host = request.headers.host.split(':')[0];
    const url = new URL(request.url, `https://${host}`);
    const html = { 'content-type': 'text/html' };
    if (url.pathname === '/tone.wav') return answer.writeHead(200, { 'content-type': 'audio/wav', 'accept-ranges': 'none', 'content-length': tone.length }).end(tone);
    if (host === 'www.machinesite.test') return answer.writeHead(200, html).end('<title>TOP</title><p>BROWSER</p>');
    if (host === 'soundcloud.com') {
      // A sound never put on the page, as SoundCloud plays: only the browser's media keys know it plays.
      return answer.writeHead(200, html).end("<title>A Track</title><p>track</p><script>const s=new Audio('/tone.wav');s.loop=true;s.play().then(()=>{navigator.mediaSession.playbackState='playing';});</script>");
    }
    if (host === 'www.othersite.test') return answer.writeHead(200, html).end(player('Other Site Video'));
    const v = url.searchParams.get('v');
    if (url.pathname === '/watch' && v === 'Mutedvideo1') return answer.writeHead(200, html).end(player('Muted Video', { muted: true }));
    if (url.pathname === '/watch') return answer.writeHead(200, html).end(player(`Video ${v} - YouTube`));
    // A search page with a player still playing (YouTube's miniplayer): the words typed are in the address and the title.
    if (url.pathname === '/results') return answer.writeHead(200, html).end(player(`${url.searchParams.get('search_query')} - YouTube`));
    if (url.pathname.startsWith('/shorts/')) return answer.writeHead(200, html).end(player('A Short - YouTube'));
    return answer.writeHead(404, html).end('none');
  });
  await new Promise((done) => server.listen(443, '127.0.0.1', done));

  const extension = path.join(dir, 'extension');
  /** The extension as it is, but for debaser.site (a pretend page) and, from T3 on, the leave the reader's yes gives. */
  const build = (given) => {
    fs.rmSync(extension, { recursive: true, force: true });
    fs.cpSync(path.join(__dirname, '..', 'extension'), extension, { recursive: true });
    const manifest = JSON.parse(fs.readFileSync(path.join(extension, 'manifest.json'), 'utf8'));
    // debaser.site's own leave (0.9.6) points at the pretend site, as everything else here does.
    // (0.9.7) as a browser that withholds every site (its site access setting), with the leave 0.9.6 shipped: this drive's own subject is unchanged there; every site from install is drive-see-everysite.cjs.
    const own = ['https://www.machinesite.test/*'];
    manifest.host_permissions = given ? [...MEDIA_ORIGINS, ...own] : own;
    manifest.externally_connectable.matches = ['https://www.machinesite.test/*'];
    fs.writeFileSync(path.join(extension, 'manifest.json'), JSON.stringify(manifest));
    for (const file of ['sites.js', 'frame.js', 'act.js', 'worker.js', 'signin.js']) {
      let text = fs.readFileSync(path.join(extension, file), 'utf8').replace(/\r\n/g, '\n').replaceAll('https://debaser.site', 'https://www.machinesite.test');
      const mutate = (from, to) => {
        assert.ok(text.includes(from), `the mutant finds what it changes: ${from}`);
        text = text.replace(from, to);
      };
      if (file === 'signin.js') mutate('export const PARTITION = { topLevelSite: SITE };', "export const PARTITION = { topLevelSite: 'https://machinesite.test' };");
      if (file === 'sites.js' && MUTANT === 'typed') {
        mutate("    url.search = '';\n", '');
        mutate("'https://www.youtube.com/watch?v=' + id : null;", "'https://www.youtube.com/watch?v=' + id : url.href;");
      }
      if (file === 'sites.js' && MUTANT === 'unnamed') {
        mutate('    if (apart.includes(origin) || OWN_ORIGINS.includes(origin)) continue;\n', '');
        mutate('  if (await everySite()) return true;', '  return true;');
      }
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
      args: ['--headless=new', `--disable-extensions-except=${extension}`, `--load-extension=${extension}`, `--host-resolver-rules=${HOSTS.map((each) => `MAP ${each} 127.0.0.1`).join(', ')}, EXCLUDE localhost`, '--disable-features=DisableLoadExtensionCommandLineSwitch', '--ignore-certificate-errors', '--autoplay-policy=no-user-gesture-required'],
      ignoreDefaultArgs: ['--disable-extensions'],
    });
    [worker] = context.serviceWorkers();
    worker ??= await context.waitForEvent('serviceworker', { timeout: 20000 });
    page = await context.newPage();
    page.on('pageerror', (error) => note(`page error: ${error.message.slice(0, 160)}`));
    await page.goto(BROWSER);
  };
  const store = (key) => worker.evaluate(async (name) => (await chrome.storage.local.get(name))[name], key);
  const scripts = () => worker.evaluate(async () => (await chrome.scripting.getRegisteredContentScripts()).map((each) => ({ id: each.id, matches: each.matches, allFrames: each.allFrames })));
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
    await sites.waitForSelector('#tabwatch', { timeout: 10000 });
    return sites;
  };
  /** A tab that plays until its player is `seconds` in (in the media's own time), then is left on a blank page. */
  const play = async (url, seconds) => {
    const tab = await context.newPage();
    await tab.goto(url);
    await tab.waitForFunction((wanted) => (document.querySelector('audio')?.currentTime ?? 0) >= wanted, seconds, { timeout: 60000 });
    return tab;
  };

  build(false);
  await open();
  try {
    id = new URL(worker.url()).host;

    console.log('\nT1: off for everybody');
    ok((await say({ see: 'tab-watch' }))?.on === false, 'the site is told it is off');
    ok(!(await worker.evaluate(() => chrome.permissions.contains({ origins: ['https://www.youtube.com/*'] }))), 'no leave for a media site');
    ok(!(await scripts()).some((each) => each.id === 'watch'), 'its script is on no page');

    console.log('\nT2: two presses, the words between them; refused');
    let sites = await sitesPage();
    ok(/MEDIA IN ORDINARY TABS: OFF/.test(await sites.locator('#tabwatch').innerText()), 'the SITES page says it is off');
    await sites.locator('#tabwatch button', { hasText: 'NOTE MEDIA IN MY TABS' }).click();
    const words = await sites.locator('#tabwatch').innerText();
    ok(/NEVER THE WORDS OF A PAGE, NEVER WHAT YOU TYPE, NEVER COOKIES, NEVER A PRIVATE WINDOW, NEVER ANOTHER SITE/.test(words) && /90 DAYS/.test(words) && /\[ YES, NOTE THEM \]/.test(words) && /\[ NO \]/.test(words), 'the plain words, then YES and NO');
    ok((await store('tabWatch')) === undefined && (await store('unnamed')) === undefined, 'nothing asked or stored by the first press');
    await sites.evaluate(() => {
      Object.defineProperty(chrome.permissions, 'request', { value: () => Promise.resolve(false), configurable: true });
    });
    await sites.locator('#tabwatch button', { hasText: 'YES, NOTE THEM' }).click();
    await sites.waitForFunction(() => /MEDIA IN ORDINARY TABS: OFF/.test(document.getElementById('tabwatch')?.textContent ?? ''), null, { timeout: 8000 });
    ok((await store('tabWatch')) === false && Object.keys((await store('unnamed')) ?? {}).length === 0, 'the box refused: off, and nothing kept marked');
    await sites.close();

    console.log('\nT3: the box left open, then the leave given');
    sites = await sitesPage();
    await sites.locator('#tabwatch button', { hasText: 'NOTE MEDIA IN MY TABS' }).click();
    await sites.evaluate(() => {
      Object.defineProperty(chrome.permissions, 'request', { value: () => new Promise(() => undefined), configurable: true });
    });
    await sites.locator('#tabwatch button', { hasText: 'YES, NOTE THEM' }).click();
    const asking = await waitFor(async () => ((await store('tabWatch')) === 'asking' ? await store('unnamed') : null));
    const marked = Object.values(asking ?? {}).flatMap((each) => each.origins).sort();
    ok(marked.join(' ') === [...MEDIA_ORIGINS].sort().join(' ') && Object.values(asking).every((each) => each.for.join() === 'watch'), `asking: the media sites marked apart, as the box is up (${marked.length} origins)`);
    ok((await say({ see: 'tab-watch' }))?.on === false, 'still off while the box is up');
    await context.close();
    build(true);
    await open();
    ok((await waitFor(async () => (await store('tabWatch')) === true)) === true, 'the browser started with the leave given: on');
    const registered = await waitFor(async () => (await scripts()).find((each) => each.id === 'watch'));
    ok(registered !== null && registered.allFrames === false && [...registered.matches].sort().join(' ') === [...MEDIA_ORIGINS].sort().join(' '), 'its script on the media sites alone, top frame only');
    ok((await say({ see: 'tab-watch' }))?.on === true, 'the site is told it is on');

    console.log("\nT4: BROWSER's condition (a): leave asked for this alone is not a site added");
    const has = await say({ see: 'has', address: 'https://www.youtube.com/watch?v=Abcdefghijk' });
    ok(has?.on === false && has.named === false, `the site is told youtube.com is not allowed (${JSON.stringify(has)})`);
    const copy = await say({ see: 'signin', address: 'https://www.youtube.com/' });
    ok(copy?.copied === 0 && copy.why === 'not-allowed', `no sign-in copy (${JSON.stringify(copy)})`);
    ok(!(await scripts()).some((each) => each.id === 'frame'), "no OWN EYE frame script on it (it goes only where a site was added)");
    const machine = await context.newPage();
    await machine.goto(`chrome-extension://${id}/machine.html#see=${encodeURIComponent('https://www.youtube.com/watch?v=Abcdefghijk')}`);
    await machine.waitForFunction(() => /ADDED/.test(document.getElementById('status')?.textContent ?? ''), null, { timeout: 8000 });
    ok(/NOT ADDED: youtube\.com/.test(await machine.locator('#status').innerText()), `OWN EYE says it is not added (${await machine.locator('#status').innerText()})`);
    await machine.close();
    sites = await sitesPage();
    const listed = await sites.locator('#beside').innerText();
    ok(/NO SITE ADDED BY NAME/.test(listed), `not on the SITES list (${listed.slice(0, 160).replace(/\s+/g, ' ')})`);
    ok(/MEDIA IN ORDINARY TABS: ON/.test(await sites.locator('#tabwatch').innerText()), 'and the SITES page says it is on');
    await sites.close();

    console.log('\nT5: plays');
    const cloud = await context.newPage();
    await cloud.goto('https://soundcloud.com/someone/a-track');
    // (the 0.9.5 review) Searches, with something playing: nothing typed may ride along in a line.
    const searchCloud = await context.newPage();
    await searchCloud.goto('https://soundcloud.com/search?q=typed%20words');
    const searchTube = await context.newPage();
    await searchTube.goto('https://www.youtube.com/results?search_query=typed+words');
    const started = Date.now();
    const watch = await play('https://www.youtube.com/watch?v=Abcdefghijk&t=5#here', 40);
    // A jump forward is not play.
    await watch.evaluate(() => {
      const a = document.querySelector('audio');
      a.currentTime = Math.min(a.currentTime + 10, 50);
    });
    // The page moves to another video without loading a page (as YouTube does).
    await watch.evaluate(() => {
      history.pushState(null, '', '/watch?v=Nextvideo11');
      document.title = 'Video Nextvideo11 - YouTube';
      const a = document.querySelector('audio');
      a.currentTime = 0;
    });
    await watch.waitForFunction(() => document.querySelector('audio').currentTime >= 35, null, { timeout: 60000 });
    await watch.goto('about:blank');
    const short = await play('https://www.youtube.com/shorts/Zyxwvutsrqp', 20);
    await short.goto('about:blank');
    const muted = await play('https://www.youtube.com/watch?v=Mutedvideo1', 40);
    await muted.goto('about:blank');
    const other = await play('https://www.othersite.test/', 40);
    await other.goto('about:blank');
    // The sound not on the page: 30 seconds by the clock.
    await new Promise((done) => setTimeout(done, Math.max(0, 40_000 - (Date.now() - started))));
    await cloud.goto('about:blank');
    await searchCloud.goto('about:blank');
    await searchTube.goto('about:blank');
    const lines = await waitFor(async () => {
      const held = await store('tabLines');
      return held && Object.keys(held.lines).length >= 4 ? held.lines : null;
    });
    note(`held: ${JSON.stringify(Object.fromEntries(Object.entries(lines ?? {}).map(([address, line]) => [address, Math.round(line.total)])))}`);
    const first = await say({ see: 'tab-watches' });
    const by = Object.fromEntries((first?.lines ?? []).map((line) => [line.address, line]));
    const video = by['https://www.youtube.com/watch?v=Abcdefghijk'];
    ok(video !== undefined && video.seconds >= 37 && video.seconds <= 46 && video.title === 'Video Abcdefghijk - YouTube' && video.length === 60, `40 s of a video, under one address per video, the jump not counted (${JSON.stringify(video)})`);
    const next = by['https://www.youtube.com/watch?v=Nextvideo11'];
    ok(next !== undefined && next.seconds >= 32 && next.seconds <= 40 && next.title === 'Video Nextvideo11 - YouTube', `the page moved to another video: a line of its own (${JSON.stringify(next)})`);
    ok(Object.keys(lines ?? {}).includes('https://www.youtube.com/watch?v=Zyxwvutsrqp') && by['https://www.youtube.com/watch?v=Zyxwvutsrqp'] === undefined, 'a short played 20 s: noted here, never handed over');
    ok(!Object.keys(lines ?? {}).some((address) => address.includes('Mutedvideo1')), 'a muted player: not counted');
    ok(!Object.keys(lines ?? {}).some((address) => address.includes('othersite')), 'another site: never noted');
    ok(Object.keys(lines ?? {}).includes('https://soundcloud.com/search') && !Object.keys(lines ?? {}).some((address) => /typed|search_query|[?&]q=|\/results/.test(address)), `nothing typed rides along: a search page's words dropped from its address, a YouTube page that isn't a video gives no line (${Object.keys(lines ?? {}).join(' ')})`);
    const track = by['https://soundcloud.com/someone/a-track'];
    ok(track !== undefined && track.seconds >= 30 && track.length === null, `a sound not on the page, by the browser's media keys (${JSON.stringify(track)})`);
    ok((first?.lines ?? []).every((line) => Object.keys(line).sort().join(' ') === 'address first last length seconds title'), 'each line: address, title, seconds, length, first and last, nothing more');

    console.log('\nT6: handed again until taken');
    const again = await say({ see: 'tab-watches' });
    // The extension's storage keeps a line's keys in its own order: the same line, compared key by key.
    const same = (lines) => JSON.stringify((lines ?? []).map((line) => Object.fromEntries(Object.entries(line).sort(([a], [b]) => a.localeCompare(b)))));
    ok(again?.mark === first.mark && same(again.lines) === same(first.lines), `asked again: the same hand-over, the same mark (first ${first?.mark} ${same(first?.lines)}; again ${JSON.stringify(again)})`);
    await say({ see: 'tab-watches-taken', mark: 'not-it-1' });
    ok((await say({ see: 'tab-watches' }))?.mark === first.mark, 'told another mark was taken: still held');
    await say({ see: 'tab-watches-taken', mark: first.mark });
    const after = await say({ see: 'tab-watches' });
    ok(after?.mark === undefined && after.lines.length === 0, `taken under its mark: forgotten (${JSON.stringify(after)})`);

    console.log('\nT7: the site switches it OFF, never on');
    const replay = await play('https://www.youtube.com/watch?v=Abcdefghijk', 12);
    await replay.goto('about:blank');
    await waitFor(async () => (await store('tabLines'))?.lines['https://www.youtube.com/watch?v=Abcdefghijk']?.pending > 0);
    ok((await say({ see: 'tab-watch', off: true }))?.on === false, 'switched off from the site');
    ok(Object.keys((await store('tabLines'))?.lines ?? {}).length === 0 && !(await scripts()).some((each) => each.id === 'watch'), 'what was held forgotten, its script gone');
    ok((await say({ see: 'tab-watch', on: true }))?.on === false, 'the site can not switch it on');
    sites = await sitesPage();
    await sites.locator('#tabwatch button', { hasText: 'NOTE MEDIA IN MY TABS' }).click();
    await sites.locator('#tabwatch button', { hasText: 'YES, NOTE THEM' }).click();
    await sites.waitForFunction(() => /MEDIA IN ORDINARY TABS: ON/.test(document.getElementById('tabwatch')?.textContent ?? ''), null, { timeout: 8000 });
    ok((await store('tabWatch')) === true && (await waitFor(async () => (await scripts()).some((each) => each.id === 'watch'))) === true, 'on again from the SITES page, nothing more to ask');

    console.log('\nT8: [ STOP NOTING ]');
    await sites.locator('#tabwatch button', { hasText: 'STOP NOTING' }).click();
    await sites.waitForFunction(() => /MEDIA IN ORDINARY TABS: OFF/.test(document.getElementById('tabwatch')?.textContent ?? ''), null, { timeout: 8000 });
    await sites.close();
    ok((await store('tabWatch')) === false && Object.keys((await store('tabLines'))?.lines ?? {}).length === 0 && !(await scripts()).some((each) => each.id === 'watch'), 'off, forgotten, its script gone');
    // Here the leave is the copy's own (written in its manifest), which no extension can give back: it must stay apart, never "added".
    const kept = Object.values((await store('unnamed')) ?? {}).flatMap((each) => each.origins);
    note(`leave the browser would not give back, still kept apart: ${kept.length} origins`);
    const later = await say({ see: 'has', address: 'https://www.youtube.com/' });
    ok(kept.length > 0 && later?.on === false, `still not a site added by name (${JSON.stringify(later)})`);
  } finally {
    await context.close();
    server.close();
  }
  console.log(`\n${passed} passed`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
