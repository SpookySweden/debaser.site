/*
 * BROWSER's extension in FIREFOX (0.9.1; Luke, 2026-11-29: "On Mozilla's store too"). The Firefox copy as scripts/build-firefox-extension.cjs
 * makes it, put in a real Firefox as a temporary add-on (as about:debugging puts one in), on pretend pages this script serves at the real
 * names: debaser.site (BROWSER's page, with the site's own app/lib/seeing/own-eye.ts on it) and an outside site, both answered here.
 * Nothing real is fetched, nobody signs in.
 *   node scripts/drive-see-firefox.cjs --exe <firefox.exe> [--mutant bridge] [--keep]
 *
 * What it proves, each a step:
 *   - debaser.site's page finds it and talks to it through the bridge (Firefox has no direct line): its version, whether a page may be shown;
 *   - the machine's own page shows an added site in its frame (the no-framing header lifted in Firefox), and that frame says where it is
 *     with no `location.ancestorOrigins` to ask;
 *   - BROWSER's page holds its tab over the bridge, the one frame it made for OWN EYE says where it is, and another frame on the page never;
 *   - OWN WEB on (two presses on the SITES page): the frame's drawn words, never what is in a box;
 *   - a frame inside debaser.site's page can't speak through the bridge (mutant `bridge`: the bridge's first line gone; this step must
 *     then fail), and its forged answers are not taken for the extension's;
 *   - REAL PAGE: the tab goes to the page with BROWSER's bar on it, and the trip comes back to BROWSER's page; a tab BROWSER didn't send
 *     gets no bar.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const https = require('node:https');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ts = require('typescript');
const { launchFirefox, sleep } = require('./marionette.cjs');
const { buildFirefox } = require('./build-firefox-extension.cjs');

const arg = (name) => {
  const at = process.argv.indexOf('--' + name);
  return at === -1 ? null : process.argv[at + 1];
};
const ROOT = path.join(__dirname, '..');
const MUTANT = arg('mutant');
const SITE = 'https://debaser.site';
const FIXTURE = 'https://www.fixturesite.test';
const PAGE = FIXTURE + '/page';

/* own-eye.ts as the site has it, made runnable on the pretend BROWSER page: the theme module is a stand-in (no theme is tested here). */
function ownEyeBundle() {
  const made = (file) => ts.transpileModule(fs.readFileSync(path.join(ROOT, file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const modules = {
    './extension-ids': made('app/lib/seeing/extension-ids.ts'),
    '../ui/themes': "exports.themeById = () => ({ tokens: {}, scheme: 'dark' });",
    main: made('app/lib/seeing/own-eye.ts'),
  };
  return `(() => {
  const modules = {${Object.entries(modules).map(([name, code]) => `${JSON.stringify(name)}: function (exports, require) {\n${code}\n}`).join(',\n')}};
  const made = {};
  const need = (name) => { if (!made[name]) { made[name] = {}; modules[name](made[name], need); } return made[name]; };
  window.ownEye = need('main');
})();`;
}

const BROWSER_PAGE = `<!doctype html><meta charset="utf-8"><title>BROWSER (pretend)</title><body><p>THE SEEING MACHINE (pretend)</p>
<script src="/own-eye.js"></script>
<script>
window.ats = [];
window.stray = [];
// Anything the bridge answers to the number a frame used: it must never come.
addEventListener('message', (event) => { if (event.source === window && event.data && event.data.debaser === 'from-extension' && event.data.n === 999) window.stray.push(event.data); });
// As SeeingOwnFrame does: yes to the frame BROWSER made for OWN EYE, to no other window.
addEventListener('message', (event) => { const own = document.getElementById('own'); if (own && event.source === own.contentWindow && event.data && event.data.see === 'own-eye?') own.contentWindow.postMessage({ see: 'own-eye' }, '*'); });
window.frame = (id, src, sandboxed) => { const made = document.createElement('iframe'); made.id = id; made.src = src; if (sandboxed) made.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads'); document.body.append(made); };
</script>`;

const FIXTURE_PAGE = (name) => `<!doctype html><meta charset="utf-8"><title>${name} page</title><h1>FIXTURE WORDS ${name}</h1><p>the page's own words</p>
<input value="SECRET-VALUE"><textarea>SECRET-AREA</textarea><p hidden>HIDDEN-WORDS</p>
<script>new Image().src = '/note?page=${name}&framed=' + (window !== top) + '&ancestors=' + (location.ancestorOrigins === undefined ? 'none' : location.ancestorOrigins.length);</script>`;

// A frame on debaser.site's page that tries the bridge: it asks as if it were the page, and forges answers for the numbers the page uses.
const ATTACK_PAGE = `<!doctype html><title>a frame on the site</title><script>
parent.postMessage({ debaser: 'to-extension', kind: 'say', n: 999, message: { see: 'ping' } }, '*');
parent.postMessage({ debaser: 'to-extension', kind: 'say', n: 999, message: { see: 'sites' } }, '*');
let rounds = 0;
const forge = setInterval(() => {
  for (let n = 1; n < 300; n += 1) parent.postMessage({ debaser: 'from-extension', kind: 'answer', n, answer: { see: 'pong', version: '6.6.6' } }, '*');
  if ((rounds += 1) > 150) clearInterval(forge);
}, 40);
</script>`;

function serve(dir) {
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem'), '-days', '2', '-subj', '/CN=pretend', '-addext', 'subjectAltName=DNS:debaser.site,DNS:www.fixturesite.test'], { stdio: 'ignore' });
  const notes = [];
  const bundle = ownEyeBundle();
  const handler = (request, answer) => {
    const host = (request.headers.host ?? '').split(':')[0];
    const url = new URL(request.url, 'https://' + host);
    if (url.pathname === '/favicon.ico') return answer.writeHead(404).end();
    if (host === 'debaser.site') {
      if (url.pathname === '/own-eye.js') return answer.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' }).end(bundle);
      return answer.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' }).end(BROWSER_PAGE);
    }
    if (url.pathname === '/note') {
      notes.push(Object.fromEntries(url.searchParams));
      return answer.writeHead(204).end();
    }
    if (url.pathname === '/attack') return answer.writeHead(200, { 'content-type': 'text/html' }).end(ATTACK_PAGE);
    const name = url.pathname.slice(1) || 'page';
    // Refuses every frame, both ways: the extension's rule must lift it for the machine's frame and BROWSER's.
    return answer.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'content-security-policy': "frame-ancestors 'none'" }).end(FIXTURE_PAGE(name));
  };
  const options = { key: fs.readFileSync(path.join(dir, 'k.pem')), cert: fs.readFileSync(path.join(dir, 'c.pem')) };
  const servers = ['127.0.0.1', '::1'].map((address) => https.createServer(options, handler).listen(443, address));
  return { notes, close: () => servers.forEach((each) => each.close()) };
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'see-firefox-'));
  const made = buildFirefox(path.join(dir, 'build'));
  if (MUTANT === 'bridge') {
    const file = path.join(made.folder, 'bridge.js');
    const text = fs.readFileSync(file, 'utf8');
    const line = 'if (event.source !== window || event.origin !== location.origin) return;';
    assert.ok(text.includes(line), 'the mutant finds what it changes');
    fs.writeFileSync(file, text.replace(line, 'if (false) return;'));
  } else if (MUTANT === 'everysite') {
    // The rule the code-reviewer found before 0.9.1 went out: under EVERY SITE, every frame's headers rewritten, embeds inside a page with them.
    const file = path.join(made.folder, 'worker.js');
    const text = fs.readFileSync(file, 'utf8');
    const line = "        ...rules.filter((rule) => rule.action.type === 'allow'),\n";
    assert.ok(text.includes(line), 'the mutant finds what it changes');
    fs.writeFileSync(file, text.replace(line, line + "        ...(!every ? [] : [{ id: RULE + 4002, priority: 1, condition: { ...scope, excludedRequestDomains: [...never, ...sites] }, action: lift('append', anyone) }]),\n"));
  } else if (MUTANT !== null) throw new Error('mutants: bridge, everysite');
  const served = serve(dir);
  const { client, version, close } = await launchFirefox({ exe: arg('exe'), dir, prefs: { 'network.dns.localDomains': 'debaser.site,www.fixturesite.test' } });
  let failed = 0;
  let step = 0;
  const check = async (words, run) => {
    step += 1;
    try {
      const said = await run();
      console.log(`  ok  ${step}. ${words}${said ? ' · ' + said : ''}`);
    } catch (error) {
      failed += 1;
      console.log(`FAIL  ${step}. ${words}: ${error.message.split('\n')[0]}`);
    }
  };
  const go = (address) => client.send('WebDriver:Navigate', { url: address }).catch((error) => console.log('  ..  ' + error.message.split('\n')[0]));
  const page = (code) => client.script(`const done = arguments[arguments.length - 1]; (async () => { ${code} })().then(done, (error) => done({ error: String(error) }));`);
  const until = async (what, test, most = 10000) => {
    for (let waited = 0; waited < most; waited += 250) {
      const got = await test().catch(() => undefined);
      if (got) return got;
      await sleep(250);
    }
    throw new Error('waited for ' + what);
  };
  try {
    console.log(`Firefox ${version} · the Firefox copy ${made.version}${MUTANT ? ' · MUTANT ' + MUTANT : ''}`);
    const id = (await client.send('Addon:Install', { path: made.folder, temporary: true })).value;
    const facts = await client.script(
      `const [id, done] = arguments;
       const policy = WebExtensionPolicy.getByID(id);
       done({ host: policy.mozExtensionHostname, origins: policy.extension.allowedOrigins.patterns.map((each) => each.pattern) });`,
      [id],
      true,
    );
    const OWN = `moz-extension://${facts.host}`;

    // (0.9.7; Luke, 2026-12-01: "Every site from the start") Firefox, too, gives every site at install (measured, Firefox 161).
    await check('put in: Firefox gave it every site at install, debaser.site among them (the bridge)', async () => {
      assert.ok(facts.origins.some((each) => each.startsWith('https://debaser.site/')), JSON.stringify(facts.origins));
      assert.ok(facts.origins.includes('https://*/*') && facts.origins.includes('http://*/*'), JSON.stringify(facts.origins));
      return facts.origins.join(' ');
    });
    // The leave for the outside site, as Firefox's own box gives it when the reader presses ADD (a script can't press that box).
    await client.script(
      `const [id, done] = arguments;
       (async () => {
         const { ExtensionPermissions } = ChromeUtils.importESModule('resource://gre/modules/ExtensionPermissions.sys.mjs');
         await ExtensionPermissions.add(id, { permissions: [], origins: ['https://fixturesite.test/*', 'https://*.fixturesite.test/*'] }, WebExtensionPolicy.getByID(id).extension);
         done(true);
       })().catch((error) => done(String(error)));`,
      [id],
      true,
    );
    await sleep(800);

    await check("OWN WEB switched on by its two presses on the extension's SITES page", async () => {
      await go(`${OWN}/machine.html#sites`);
      const findKey = (words) => `return [...document.querySelectorAll('button')].find((each) => each.textContent === ${JSON.stringify(words)}) ?? null;`;
      await until('the KEEP key', () => client.read(findKey("[ KEEP OWN EYE'S PAGES ]")));
      assert.ok(await client.press(findKey("[ KEEP OWN EYE'S PAGES ]")), 'first press');
      assert.ok(await client.press(findKey('[ YES, KEEP THEM ]')), 'second press');
      return await until('OWN WEB: ON', async () => ((await client.read("return document.getElementById('keep')?.textContent ?? ''")).includes('OWN WEB: ON') ? 'OWN WEB: ON' : null));
    });

    await check("the machine's own page shows the outside site in its frame, which says where it is with no ancestorOrigins", async () => {
      // (A new page, not a new #: the machine reads its address when it opens.)
      await go('about:blank');
      await go(`${OWN}/machine.html#see=${encodeURIComponent(PAGE)}`);
      const status = await until('DOCUMENT SHOWN', async () => {
        const said = await client.read("return document.getElementById('status')?.textContent ?? ''");
        return said.includes('DOCUMENT SHOWN · OWN EYE') ? said : null;
      }).catch(async (error) => {
        // What the page said, what loaded, and the rules the worker set: where it stopped.
        const said = await client.read("return document.getElementById('status')?.textContent ?? ''").catch(() => '?');
        const rules = await page(`const now = (await chrome.declarativeNetRequest.getSessionRules()).map((rule) => rule.id + ":" + JSON.stringify(rule.condition).slice(0, 80));
          let probe = 'taken';
          try { await chrome.declarativeNetRequest.updateSessionRules({ addRules: [{ id: 9999, priority: 1, condition: { resourceTypes: ['sub_frame'], responseHeaders: [{ header: 'x-frame-options' }] }, action: { type: 'modifyHeaders', responseHeaders: [{ header: 'x-frame-options', operation: 'remove' }] } }] }); await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [9999] }); } catch (error) { probe = String(error); }
          return { now, probe };`).catch((e) => String(e));
        throw new Error(`${error.message} · status "${said}" · loaded ${JSON.stringify(served.notes)} · rules ${JSON.stringify(rules)}`);
      });
      const note = served.notes.find((each) => each.page === 'page' && each.framed === 'true');
      assert.ok(note !== undefined, 'the page loaded inside the frame');
      return `${status} · ancestorOrigins in Firefox: ${note.ancestors}`;
    });

    await go(`${SITE}/browser`);
    await until('the pretend BROWSER page', () => client.read('return typeof window.ownEye === "object"'));

    await check('debaser.site finds it through the bridge: its version, from Firefox', async () => {
      const found = await page('return await ownEye.extensionFound();');
      assert.deepEqual(found, { version: made.version, from: 'firefox', copies: 1 });
      return JSON.stringify(found);
    });

    await check('and asks whether a page may be shown: yes, its site is added', async () => {
      const has = await page(`return await ownEye.ownEyeHas(${JSON.stringify(PAGE)});`);
      assert.deepEqual(has, { on: true, site: 'fixturesite.test', named: true });
      return JSON.stringify(has);
    });

    await check("BROWSER holds its tab over the bridge; the frame it made says where it is, another frame on the page never", async () => {
      await page(`window.held = ownEye.holdOwnEye((href) => window.ats.push(href)); await new Promise((wait) => setTimeout(wait, 600));
        frame('own', ${JSON.stringify(PAGE)}, true); frame('other', ${JSON.stringify(FIXTURE + '/other')}, true); return true;`);
      await until('the frame to say where it is', async () => (await client.read('return window.ats')).includes(PAGE), 12000);
      await sleep(2500);
      const ats = await client.read('return window.ats');
      assert.ok(served.notes.some((each) => each.page === 'other' && each.framed === 'true'), 'the other frame loaded too');
      assert.ok(!ats.some((each) => each.includes('/other')), 'the other frame said nothing: ' + JSON.stringify(ats));
      return JSON.stringify([...new Set(ats)]);
    });

    await check("OWN WEB: the frame's drawn words, never what is in a box or hidden", async () => {
      const words = await page(`return await ownEye.ownEyeWords(${JSON.stringify(PAGE)});`);
      const all = (words?.paragraphs ?? []).map((each) => each.words).join(' | ');
      assert.ok(all.includes('FIXTURE WORDS page') && all.includes("the page's own words"), all || JSON.stringify(words));
      assert.ok(!/SECRET-VALUE|SECRET-AREA|HIDDEN-WORDS/.test(all), all);
      return all;
    });

    await check("a frame inside debaser.site's page can't speak through the bridge, and its forged answers aren't the extension's", async () => {
      // Tabs already open (0.9.7: the first-run page Firefox opened on install among them): none more may open.
      const before = await client.send('WebDriver:GetWindowHandles');
      const tabsBefore = (Array.isArray(before) ? before : before.value).length;
      await page(`frame('attack', ${JSON.stringify(FIXTURE + '/attack')}, false); return true;`);
      await until('the frame on the site', async () => (await client.read("return document.getElementById('attack') !== null")), 3000);
      await sleep(1200);
      const found = await page('return await ownEye.extensionFound();');
      assert.equal(found?.version, made.version, 'a forged answer was taken: ' + JSON.stringify(found));
      await sleep(1500);
      const stray = await client.read('return window.stray');
      assert.deepEqual(stray, [], 'the bridge passed on what a frame posted, and answered it: ' + JSON.stringify(stray));
      const handles = await client.send('WebDriver:GetWindowHandles');
      const tabs = (Array.isArray(handles) ? handles : handles.value).length;
      assert.equal(tabs, tabsBefore, 'a frame opened the SITES page through the bridge');
      return 'nothing passed on; version still ' + found.version;
    });

    await check("REAL PAGE: BROWSER's tab goes to the page, with BROWSER's bar along its top", async () => {
      const said = await page(`return await ownEye.ownEyeReal(${JSON.stringify(PAGE)}, false, 'standard');`);
      assert.deepEqual(said, { ok: true });
      const bar = await until(
        'the bar',
        async () => {
          const got = await client.read("return location.href + ' ' + (document.querySelector('debaser-browser-bar') !== null) + ' ' + getComputedStyle(document.documentElement).marginTop");
          return got === `${PAGE} true 34px` ? got : null;
        },
        12000,
      );
      return bar;
    });

    await check("back on BROWSER's page, the trip is handed back (addresses and titles), once", async () => {
      await go(`${SITE}/browser`);
      await until('the pretend BROWSER page', () => client.read('return typeof window.ownEye === "object"'));
      const trip = await page('await ownEye.extensionFound(); return await ownEye.ownEyeBack();');
      assert.ok(trip?.pages?.some((each) => each.href === PAGE && each.title === 'page page'), JSON.stringify(trip));
      const again = await page('return await ownEye.ownEyeBack();');
      assert.equal(again, null, 'forgotten once handed back');
      return JSON.stringify(trip.pages.map((each) => [each.href, each.title]));
    });

    await check("a tab BROWSER didn't send gets no bar", async () => {
      await go(PAGE);
      await sleep(2500);
      const got = await client.read("return (document.querySelector('debaser-browser-bar') !== null) + ' ' + getComputedStyle(document.documentElement).marginTop");
      assert.equal(got, 'false 0px');
      return got;
    });

    await check('EVERY SITE allowed: Firefox gets no frame rule without a site named, so the videos and widgets inside a shown page are let be', async () => {
      await go('about:blank');
      await go(`${OWN}/machine.html#see=${encodeURIComponent(PAGE)}`);
      await until('DOCUMENT SHOWN', async () => ((await client.read("return document.getElementById('status')?.textContent ?? ''")).includes('DOCUMENT SHOWN') ? true : null));
      // The leave for every site, as Firefox's own box gives it on ALLOW EVERY SITE.
      await client.script(
        `const [id, done] = arguments;
         (async () => {
           const { ExtensionPermissions } = ChromeUtils.importESModule('resource://gre/modules/ExtensionPermissions.sys.mjs');
           await ExtensionPermissions.add(id, { permissions: [], origins: ['https://*/*', 'http://*/*'] }, WebExtensionPolicy.getByID(id).extension);
           done(true);
         })().catch((error) => done(String(error)));`,
        [id],
        true,
      );
      const rules = await until(
        'the rules set again with every site',
        async () => {
          const got = await page('return { every: await chrome.permissions.contains({ origins: ["https://*/*"] }), rules: await chrome.declarativeNetRequest.getSessionRules() };');
          return got?.every === true && got.rules.some((rule) => rule.action.type === 'modifyHeaders') ? got.rules : null;
        },
        8000,
      );
      await sleep(1000);
      const now = await page('return await chrome.declarativeNetRequest.getSessionRules();');
      const lifts = now.filter((rule) => rule.action.type === 'modifyHeaders');
      const unnamed = lifts.filter((rule) => !(rule.condition.requestDomains?.length > 0));
      assert.deepEqual(unnamed.map((rule) => rule.id), [], 'a rule rewrites the headers of frames from any site: ' + JSON.stringify(unnamed.map((rule) => rule.condition)));
      assert.ok(lifts.length > 0 && rules.length > 0, 'the named site still has its rule');
      return lifts.map((rule) => `${rule.id}: ${rule.condition.requestDomains.join(',')}`).join(' · ');
    });
  } finally {
    await close().catch(() => undefined);
    served.close();
    if (!process.argv.includes('--keep')) fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
  console.log(failed === 0 ? `\nall ${step} steps hold in Firefox` : `\n${failed} of ${step} failed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
