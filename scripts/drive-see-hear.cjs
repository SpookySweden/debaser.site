/*
 * HEAR through the extension (0.9.3; Luke, 2026-11-30: "Yes, build it now"; SPEC-seeing-machine decision 85), in a real Edge or Chrome: the
 * extension as it is, but for debaser.site being a pretend site this script serves (https://www.machinesite.test), and the browser's leave
 * (`tabCapture`) already given (a browser's own "allow" box can't be pressed by a script). The toolbar key is pressed the way DevTools
 * presses it (Extensions.triggerAction). A pretend page plays a 660 Hz tone and asks to hear its own tab.
 *
 *   H1  nothing is taken until the toolbar key is pressed on that tab: the page is told to ask for the press, and no tab is captured. Run with
 *       the browser's own press rule switched off (--allowlisted-extension-id), so it is the extension's own rule that holds.
 *   H2  a press on a tab whose page didn't ask opens the panel and takes nothing; the press on the asking tab hears it.
 *   H3  the page gets 128 numbers, each 0 to 255, about 30 times a second, and nothing else; they are loudness by band of pitch (the
 *       tone's band loud, the high bands quiet), never the sound's own wave.
 *   H4  the page gone (reloaded), the listening stops and its press goes with it: asked again, the press first; pressed, heard
 *       again; STOP stops it.
 *
 *   node scripts/drive-see-hear.cjs
 *   node scripts/drive-see-hear.cjs --mutant nopress   the page's ask takes the tab's sound with no press (must FAIL)
 *   node scripts/drive-see-hear.cjs --mutant sound     the page is sent the sound's own wave, not loudness by band (must FAIL)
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
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const MUTANT = process.argv.includes('--mutant') ? process.argv[process.argv.indexOf('--mutant') + 1] : null;
const SITE = 'https://www.machinesite.test';
/** The extension's id, from the key in its manifest (Temp/check-see-extension.cjs holds the two together). */
const ID = 'apbecjpegfcbbjjhjbcjojpfajjpokgn';

const PAGE = `<!doctype html><title>HEAR</title><p>the pretend debaser.site page</p><script>
window.said = [];
window.levels = [];
let tone = null;
window.startTone = async (hz) => { const c = new AudioContext(); await c.resume(); const o = c.createOscillator(); o.frequency.value = hz; o.connect(c.destination); o.start(); tone = { c, o }; return c.state; };
window.stopTone = async () => { if (tone) await tone.c.close(); tone = null; };
window.openHear = (id) => {
  const line = chrome.runtime.connect(id, { name: 'hear' });
  line.onMessage.addListener((message) => { if (message && message.see === 'levels') { window.levels.push(message); if (window.levels.length > 60) window.levels.shift(); } else window.said.push(message); });
  line.onDisconnect.addListener(() => window.said.push({ gone: true }));
  window.line = line;
  line.postMessage({ see: 'hear' });
};
</script>`;

async function launch(dir, extension, allowlisted) {
  const context = await chromium.launchPersistentContext(path.join(dir, `profile-${allowlisted ? 'a' : 'b'}`), {
    executablePath: findChrome(),
    headless: false,
    ignoreHTTPSErrors: true,
    args: [
      '--headless=new',
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      '--host-resolver-rules=MAP *.machinesite.test 127.0.0.1',
      '--disable-features=DisableLoadExtensionCommandLineSwitch',
      '--ignore-certificate-errors',
      '--autoplay-policy=no-user-gesture-required',
      '--enable-unsafe-extension-debugging',
      '--no-first-run',
      ...(allowlisted ? [`--allowlisted-extension-id=${ID}`] : []),
    ],
    ignoreDefaultArgs: ['--disable-extensions'],
  });
  let [worker] = context.serviceWorkers();
  worker ??= await context.waitForEvent('serviceworker', { timeout: 20000 });
  assert.equal(new URL(worker.url()).host, ID, 'the extension has its own id');
  const cdp = await context.browser().newBrowserCDPSession();
  const targets = async () => (await cdp.send('Target.getTargets')).targetInfos;
  /** The toolbar key, pressed on the tab showing `url`. */
  const press = async (url) => {
    const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab', exclude: false }] });
    const target = targetInfos.find((each) => each.type === 'tab' && each.url === url);
    assert.ok(target, `a tab at ${url} to press the key on`);
    await cdp.send('Extensions.triggerAction', { id: ID, targetId: target.targetId });
    await sleep(800);
  };
  const captured = () => context.serviceWorkers().at(-1).evaluate(() => new Promise((done) => chrome.tabCapture.getCapturedTabs((tabs) => done(tabs.filter((each) => each.status === 'active' || each.status === 'pending').length))));
  return { context, press, targets, captured };
}

const lastSaid = (page) => page.evaluate(() => window.said.at(-1) ?? null);
const waitSaid = async (page, count, ms = 6000) => {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    if ((await page.evaluate(() => window.said.length)) >= count) return lastSaid(page);
    await sleep(100);
  }
  return null;
};

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'see-hear-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem'), '-days', '1', '-subj', '/CN=pretend', '-addext', 'subjectAltName=DNS:*.machinesite.test'], { stdio: 'ignore' });
  const server = https.createServer({ key: fs.readFileSync(path.join(dir, 'k.pem')), cert: fs.readFileSync(path.join(dir, 'c.pem')) }, (request, answer) => answer.writeHead(200, { 'content-type': 'text/html' }).end(PAGE));
  await new Promise((done) => server.listen(443, '127.0.0.1', done));

  const extension = path.join(dir, 'extension');
  fs.cpSync(path.join(__dirname, '..', 'extension'), extension, { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(path.join(extension, 'manifest.json'), 'utf8'));
  // The reader's yes to the browser's box, given ahead.
  manifest.permissions = [...manifest.permissions, 'tabCapture'];
  manifest.optional_permissions = manifest.optional_permissions.filter((each) => each !== 'tabCapture');
  manifest.externally_connectable.matches = [`${SITE}/*`];
  fs.writeFileSync(path.join(extension, 'manifest.json'), JSON.stringify(manifest));
  for (const file of ['sites.js', 'worker.js', 'hear.js', 'off.js']) {
    let text = fs.readFileSync(path.join(extension, file), 'utf8').replace(/\r\n/g, '\n').replaceAll('https://debaser.site', SITE);
    const mutate = (from, to) => {
      assert.ok(text.includes(from), 'the mutant finds what it changes');
      text = text.replace(from, to);
    };
    if (file === 'hear.js' && MUTANT === 'nopress') mutate("if (!(await wasPressed(tab))) return say(port, { see: 'hear', on: false, why: 'press' });", 'if (false) return;');
    if (file === 'off.js' && MUTANT === 'sound') mutate('analyser.getByteFrequencyData(bytes);', 'analyser.getByteTimeDomainData(bytes);');
    fs.writeFileSync(path.join(extension, file), text);
  }

  try {
    console.log("\nH1: nothing is taken before the press (the browser's own press rule off, so the extension's holds)");
    {
      const { context, captured } = await launch(dir, extension, true);
      try {
        const page = await context.newPage();
        await page.goto(`${SITE}/hear`);
        await page.evaluate(() => window.startTone(660));
        await page.evaluate((id) => window.openHear(id), ID);
        const first = await waitSaid(page, 1);
        ok(first?.see === 'hear' && first.on === false && first.why === 'press', `the page is told to ask for the press (${JSON.stringify(first)})`);
        await sleep(1500);
        ok((await captured()) === 0, 'no tab is captured');
        ok((await page.evaluate(() => window.levels.length)) === 0, 'and no levels come');
      } finally {
        await context.close();
      }
    }

    console.log('\nH2-H4: the press, the levels, the page gone (as a reader has it)');
    const { context, press, targets, captured } = await launch(dir, extension, false);
    try {
      const page = await context.newPage();
      page.on('pageerror', (error) => note(`page error: ${error.message.slice(0, 160)}`));
      await page.goto(`${SITE}/hear`);
      await page.evaluate(() => window.startTone(660));
      await page.evaluate((id) => window.openHear(id), ID);
      ok((await waitSaid(page, 1))?.why === 'press', 'asked: the press first');

      // A press on another tab, whose page didn't ask: the panel, and nothing taken.
      const other = await context.newPage();
      await other.goto(`${SITE}/other`);
      await press(`${SITE}/other`);
      ok((await captured()) === 0, 'a press on a tab whose page did not ask takes nothing');
      ok((await targets()).some((each) => /\/panel\.html$/.test(each.url)), 'it opens the panel, as the key always did');
      await other.close();

      await page.bringToFront();
      await press(`${SITE}/hear`);
      const heard = await waitSaid(page, 2);
      ok(heard?.see === 'hear' && heard.on === true, `the press on the asking tab: heard (${JSON.stringify(heard)})`);
      ok((await captured()) === 1, 'one tab captured, the one pressed');
      await sleep(1500);
      const got = await page.evaluate(() => window.levels.slice());
      ok(got.length >= 20, `levels come (${got.length} in the last moments)`);
      const shapes = new Set(got.map((each) => Object.keys(each).sort().join(',')));
      ok(shapes.size === 1 && shapes.has('levels,see'), 'each says its levels and nothing else');
      ok(got.every((each) => Array.isArray(each.levels) && each.levels.length === 128 && each.levels.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)), 'each is 128 numbers, 0 to 255');
      const last = got.at(-1).levels;
      const peak = last.indexOf(Math.max(...last));
      const high = Math.max(...last.slice(40));
      note(`the last look: loudest band ${peak} (${last[peak]}), the high bands at most ${high}`);
      ok(last[peak] > 100 && peak >= 2 && peak <= 6, 'the tone (660 Hz) is loud in its own band of pitch');
      ok(high < 40, 'the bands far above it are quiet: loudness by pitch, not the wave of the sound');
      const steady = got.slice(-5).map((each) => each.levels[peak]);
      ok(Math.max(...steady) - Math.min(...steady) < 40, `a steady tone stays steady look to look (${steady.join(' ')})`);

      // The page reloaded: its line goes, and with it the listening.
      await page.reload();
      await sleep(1000);
      ok((await captured()) === 0, 'the page gone, nothing is captured');
      await page.evaluate(() => window.startTone(660));
      await page.evaluate((id) => window.openHear(id), ID);
      const again = await waitSaid(page, 1);
      ok(again?.on === false && again.why === 'press', `the page gone took its press with it: asked again after a reload, the press first (${JSON.stringify(again)})`);
      ok((await captured()) === 0, 'and nothing is captured meanwhile');
      await press(`${SITE}/hear`);
      const back = await waitSaid(page, 2);
      ok(back?.on === true && (await captured()) === 1, `pressed again: heard again (${JSON.stringify(back)})`);
      await page.evaluate(() => window.line.postMessage({ see: 'stop' }));
      await sleep(800);
      ok((await captured()) === 0, 'STOP: nothing captured');
    } finally {
      await context.close();
    }
    console.log(`\n${passed} passed`);
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch((error) => {
  console.error(`\nFAILED after ${passed} passed:`, error.message);
  process.exit(1);
});
