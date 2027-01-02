/*
 * BROWSER's extension, OWN EYE (SPEC-seeing-machine.md, D1 and phase 4; Luke 2026-11-23), read as files and its pure parts run. (In a real
 * browser: scripts/drive-see-extension.cjs.)
 *   npx tsc app/lib/seeing/own-eye.ts app/lib/seeing/extension.ts app/lib/seeing/server/extension-files.ts app/lib/seeing/server/sign-ins.ts app/lib/seeing/bookmark-key.ts app/lib/ui/themes.ts --rootDir app --outDir Temp/see-extension-out --module commonjs --target es2022 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-see-extension.cjs
 *
 * - it asks for no site when it is put in, and for none of the browser's private things (cookies, history, webRequest, debugger, tabs)
 * - only https://debaser.site may speak to it, and only to say a few things, none answered with a site or a page but `back`: the addresses
 *   and titles BROWSER's own tab went to as a real page (0.9.0), to BROWSER's page in that tab; a theme is colours and nothing else
 * - REAL PAGE's bar (0.9.0): its one page is the only file a page may load, it is put only in a tab BROWSER sent and never on a sign-in, and
 *   it reads no page's words (in a real browser: scripts/drive-see-real.cjs with its mutants)
 * - a change to it comes with a new version (extension-versions.json), and what the site serves of it is these files and no others
 * - the site's updater (2026-11-23): nothing is written unless every file is proved, only in its own folder, and a failure leaves the old one
 * - the header rule is for frames made by its own page, of added sites, never a sign-in, and goes with the session
 * - its never-framed list is the server's own, and its id is the one the site asks for
 * - no remote code, no cookies, no passwords, no markup written from a page's words
 * - the bookmarks-bar key (2026-11-27): the same lens file and its strip as one address, which parses, holds colours and nothing else, and asks for nothing
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
// (2026-11-27) Its icons are pictures, read as they are; the rest are words, whatever the machine does with line ends.
const read = (file) => (file.endsWith('.png') ? fs.readFileSync(path.join(ROOT, 'extension', file)) : fs.readFileSync(path.join(ROOT, 'extension', file), 'utf8').replace(/\r\n/g, '\n'));
const asText = (contents) => (typeof contents === 'string' ? contents : new TextDecoder().decode(contents));
const files = fs.readdirSync(path.join(ROOT, 'extension'));
const manifest = JSON.parse(read('manifest.json'));

assert.equal(manifest.manifest_version, 3);
// (0.9.2, SIGN-IN COPY; Luke, 2026-11-29: "the sign in copy but mass automated by default") cookies, to copy a site's sign-in for debaser.site alone.
// (0.9.3, HEAR; Luke, 2026-11-30: "Yes, build it now") offscreen, the hidden page that listens to a tab once the reader lets it (no warning).
assert.deepEqual([...manifest.permissions].sort(), ['activeTab', 'cookies', 'declarativeNetRequestWithHostAccess', 'offscreen', 'scripting', 'sidePanel', 'storage'], 'nothing that reads history, other tabs or requests; cookies only for the sign-in copy; offscreen only for HEAR');
assert.equal(manifest.minimum_chrome_version, '119', 'a browser that keeps a cookie apart for debaser.site (partitionKey), so a copy can never land on the original');
// (0.9.7; Luke, 2026-12-01: "Every site from the start") every site's leave, held from install with nothing asking (debaser.site's own, 0.9.6, inside it).
assert.deepEqual(manifest.host_permissions, ['https://*/*', 'http://*/*'], 'every site from install');
{
  const worker = read('worker.js');
  // (0.9.7) The first-run page: on a first install only, never an update (drive-see-everysite T0 and U, mutants welcome and again).
  assert.ok(worker.includes("  if (reason === 'install') void chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') }).catch(() => undefined);") && (worker.match(/welcome\.html/g) ?? []).length === 1, 'the first-run page opens on a first install alone');
  assert.ok(!/fetch\(|sendMessage\(\{ see: '(?!uncopy)/.test(read('welcome.js')) && read('welcome.html').includes('<script type="module" src="welcome.js"></script>'), 'the first-run page says its two lines and holds the SIGN-IN COPY switch, nothing else');
}
// (2026-11-27) IMPORT FROM THIS BROWSER reads the browser's history once, on a press, and gives the leave back at once.
// (0.9.3) HEAR: a tab's sound, asked for on the reader's own press of the toolbar key, never at install.
assert.deepEqual(manifest.optional_permissions, ['history', 'tabCapture'], 'nothing else to ask for later');
assert.ok(read('machine.js').includes("await chrome.permissions.remove({ permissions: ['history'] }).catch(() => undefined);") && !/chrome\.history/.test(read('worker.js') + read('panel.js') + read('act.js')), 'given back after the one read, and read nowhere else');
assert.equal(manifest.content_scripts, undefined, 'and on no page until it is asked');
// (2026-11-27) and in one of BROWSER's tabs on debaser.site, where OWN EYE shows a page in a frame too.
assert.equal(read('frame.js').replace(/^\/\*[\s\S]*?\*\/\n/, ''), [
  "const OWN = chrome.runtime.getURL('').replace(/\\/$/, '');",
  "const ABOVE = location.ancestorOrigins === undefined ? null : location.ancestorOrigins[0];",
  "if (window !== window.top && window.parent === window.top && (ABOVE === null || ABOVE === OWN || ABOVE === 'https://debaser.site')) {",
  "  let told = '';",
  '  let looking = 0;',
  '  const tell = () => {',
  '    if (location.href === told) return;',
  '    told = location.href;',
  '    try {',
  "      chrome.runtime.sendMessage({ see: 'frame', href: told, title: document.title.slice(0, 160) }).catch(() => undefined);",
  '    } catch {',
  '      // The extension was reloaded under this page: nobody is left to tell.',
  '      clearInterval(looking);',
  '    }',
  '  };',
  '  const begin = () => {',
  '    if (looking !== 0) return;',
  '    looking = setInterval(tell, 500);',
  '    tell();',
  '  };',
  '  if (ABOVE === OWN) begin();',
  '  else {',
  "    addEventListener('message', (event) => {",
  "      if (event.source !== window.parent || event.data?.see !== 'own-eye' || globalThis.debaserFramedBy !== undefined) return;",
  "      if (event.origin !== 'https://debaser.site' && (ABOVE !== null || event.origin !== OWN)) return;",
  '      globalThis.debaserFramedBy = event.origin;',
  '      begin();',
  '    });',
  "    window.parent.postMessage({ see: 'own-eye?' }, 'https://debaser.site');",
  '    if (ABOVE === null) window.parent.postMessage({ see: \'own-eye?\' }, OWN);',
  '  }',
  '}',
  '',
].join('\n'), "(0.9.1: its own address read the same way in Firefox, moz-extension://, and where a browser can't say who the parent is, the question aimed at each parent it may be, only that one's yes taken) what runs on an added site says where it is, in the machine's frame or the one frame BROWSER made for OWN EYE (asked of BROWSER's page, 2026-11-28: no other frame on the site is answered for), once for each address it is at (the morning's gap G1, 2026-11-27: a video clicked on YouTube changes the address with no new page), and nothing else");
// The other half: BROWSER's page says yes to its own OWN EYE frame, and to no other window that asks.
assert.ok(read('../app/components/seeing/SeeingOwnFrame.tsx').includes("if (from === null || from === undefined || event.source !== from || (event.data as { see?: unknown } | null)?.see !== 'own-eye?') return;"), "BROWSER answers the frame it made, and nobody else");
// (2026-11-27, the morning's gaps) G2: the page BROWSER's ADD key opens for a site that stops itself in a frame has the ADD key on it. G3: every
// key the extension's pages hold says what it does and why when the pointer rests on it. G4: the server's eye is named for what it is.
{
  const machine = read('machine.js');
  const tabDoor = machine.slice(machine.indexOf('if (inATab(read)) {'), machine.indexOf('if (neverFramed(read)) {'));
  assert.ok(tabDoor.includes('door2(') && tabDoor.includes('`ADD ${site}`, add([site]), KEY_WORDS.add') && tabDoor.includes('if (await isAllowed(read)) {'), 'a site that opens in a tab can still be added from the page its ADD key opens, and says so once it is');
  for (const page of ['machine.html', 'panel.html']) {
    const keys = read(page).match(/<button\b[^>]*>/g) ?? [];
    const bare = keys.filter((each) => !/\bhidden\b/.test(each) && !/ title="[^"]{30,}"/.test(each));
    assert.deepEqual(bare, [], `${page}: every key has hover words`);
    assert.ok(read(page).includes('[ SERVER EYE: SIGNED OUT, ON DEBASER.SITE ↗ ]') && !read(page).includes('[ SERVER EYE ↗ ]'), `${page}: the server's eye says what it is`);
  }
  const act = read('act.js');
  for (const lens of ['standard', 'reader', 'xray', 'lowfi', 'yours']) assert.match(act, new RegExp(`\\n  ${lens}: '[^\\n]{40,}',\\n`), `the ${lens} lens says what it does`);
  assert.ok(/key\.title = LENS_WORDS\[id\]/.test(machine) && /key\.title = LENS_WORDS\[id\]/.test(read('panel.js')), 'on both pages');
  assert.ok(act.includes('if (about) key.title = about;') && machine.includes('}, KEY_WORDS.remove]]') && machine.includes('KEY_WORDS.toRoom]]') && read('panel.js').includes('KEY_WORDS.toRoom]]'), 'and the keys in its lists: REMOVE, TO THE ROOM');
}
// (2026-11-27, the review) and only its top frame: debaser.site framed inside another site's tab must not unlock frames in that tab.
assert.ok(read('worker.js').includes("if (port.name !== 'browser' || port.sender?.origin !== SITE || tab === undefined || port.sender?.frameId !== 0) return port.disconnect();"), "only debaser.site's own page, its top frame, holds a tab open for frames");
// (2026-11-27, the review) asks about a site go one at a time, so asks at once can't overrun the hour's few.
assert.ok(/let asking = Promise\.resolve\(\);\nfunction mayAsk\(site\) \{\n  const turn = asking\.then\(\(\) => mayAskNow\(site\)\);/.test(read('worker.js')), 'asks about sites go one at a time');
assert.ok(read('worker.js').includes("const ours = [...browsers].filter(([, tab]) => tab === sender.tab.id);") && read('worker.js').includes("for (const [port] of ours) port.postMessage"), "and where a framed page got to goes to that tab's page alone");
// (2026-11-27) a lens asked for by BROWSER's page is worn on the page framed in that tab only, and only one the extension has.
assert.ok(read('worker.js').includes("if (message?.see !== 'lens' || !LENS_IDS.includes(message.lens)) return;") && read('worker.js').includes('await putLens({ tabId: tab, frameIds: [frameId] }, lens)'), 'a lens on the framed page in that tab, of the lenses it has');
assert.deepEqual(manifest.externally_connectable, { matches: ['https://debaser.site/*'] });
assert.match(manifest.content_security_policy.extension_pages, /script-src 'self'; object-src 'none'/);
const id = [...crypto.createHash('sha256').update(Buffer.from(manifest.key, 'base64')).digest('hex').slice(0, 32)].map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
const ownEye = require('./see-extension-out/lib/seeing/own-eye.js');
assert.equal(ownEye.EXTENSION_ID, id, 'the site asks for the extension with this key');
assert.ok(read('README.md').includes(id));
// (0.9.1; Luke, 2026-11-29: "On Mozilla's store too", "Allow it (Recommended)", "Both, up front (Recommended)") The Firefox copy: the same files,
// a manifest written by scripts/build-firefox-extension.cjs. The one thing it adds is bridge.js on debaser.site's pages, top frame only (Firefox
// has no externally_connectable); no other permission, and it says up front what it sends. The bridge passes on only what the page posts to
// itself (scripts/drive-see-firefox.cjs, mutant `bridge`, proves it in Firefox), and the worker hears it only in a copy with no direct line.
{
  const { firefoxManifest, GECKO_ID } = require('../scripts/build-firefox-extension.cjs');
  const fox = firefoxManifest(manifest);
  assert.deepEqual([...fox.permissions].sort(), ['activeTab', 'cookies', 'declarativeNetRequestWithHostAccess', 'scripting', 'storage'], 'Firefox: the same permissions but the side panel it has no such thing as');
  assert.deepEqual([fox.host_permissions, fox.optional_permissions, fox.optional_host_permissions, fox.externally_connectable, fox.key], [['https://*/*', 'http://*/*'], ['history'], manifest.optional_host_permissions, undefined, undefined], 'every site at install, as in Chrome (0.9.7); the same leave asked for later (but HEAR\'s, which Firefox has no such thing as)');
  assert.deepEqual(fox.content_scripts, [{ matches: ['https://debaser.site/*'], js: ['bridge.js'], run_at: 'document_start', all_frames: false }], 'the bridge on debaser.site, top frame only, and nothing else on any page at install');
  assert.deepEqual(fox.browser_specific_settings, { gecko: { id: GECKO_ID, strict_min_version: '140.0', data_collection_permissions: { required: ['browsingActivity', 'websiteContent'] } } }, 'what it sends, said at install');
  assert.equal(GECKO_ID, 'seeing-machine@debaser.site');
  assert.deepEqual(fox.background, { scripts: ['worker.js'], type: 'module' });
  assert.equal(fox.sidebar_action.default_panel, 'panel.html');
  const bridge = read('bridge.js');
  assert.ok(bridge.includes("if (window === window.top) {") && bridge.includes('    if (event.source !== window || event.origin !== location.origin) return;\n'), 'the bridge: top frame only, and only what the page posts to itself');
  assert.deepEqual([(bridge.match(/window\.postMessage\(/g) ?? []).length, (bridge.match(/postMessage\(/g) ?? []).length], [1, 2], 'one way back to the page (the other is the line to the worker)');
  assert.ok(bridge.includes("window.postMessage({ debaser: 'from-extension', ...said }, location.origin)"), "and only to the page's own address");
  assert.ok(!/document\.|innerText|textContent|querySelector|localStorage|sessionStorage|getSelection/.test(bridge), 'it reads nothing of the page');
  assert.ok(bridge.includes("chrome.runtime.sendMessage({ see: 'site', message: copy(said.message) })") && bridge.includes("chrome.runtime.connect({ name: 'site:browser' })"), 'what it passes on is marked as from the site');
  const w = read('worker.js');
  assert.ok(w.includes('const BRIDGED = chrome.runtime.getManifest().externally_connectable === undefined;') && w.includes('if (!BRIDGED || sender?.id !== chrome.runtime.id || sender.tab?.id === undefined || sender.frameId !== 0 || typeof sender.url !== \'string\') return null;') && w.includes('return new URL(sender.url).origin === SITE ? { origin: SITE, tab: sender.tab, frameId: 0, url: sender.url } : null;'), 'the worker hears the bridge only in a copy with no direct line, from its own script on a debaser.site page in a tab\'s top frame');
  assert.ok(w.includes("if (port.name === 'site:browser') return bridged(port.sender) === null ? port.disconnect() : holdBrowser(port, tab);") && w.includes("if (message.see === 'site') {\n    const page = bridged(sender);\n    return page === null ? undefined : fromSite(message.message, page, answer);"), 'and through the same door as the direct line');
  assert.ok(w.includes("if (sender.origin !== 'https://debaser.site') return;\n  return fromSite(message, sender, answer);"), 'the direct line as before');
}

const YOUTUBE_FETCH = "answer = await fetch(address, { credentials: 'include', redirect: 'manual', cache: 'no-store', headers: { Accept: 'text/html' } });";
for (const file of files) {
  if (file.endsWith('.png')) continue;
  const text = read(file);
  assert.ok(!/BEGIN [A-Z ]*PRIVATE KEY/.test(text), file);
  if (!/\.(?:js|html)$/.test(file)) continue;
  assert.ok(!/document\.cookie|chrome\.cookies|type=["']?password|\.value\b.*password|innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|importScripts|XMLHttpRequest|\bfetch\(|WebSocket/i.test(file === 'signin.js' ? text.replace(/chrome\.cookies/g, '') : file === 'youtube.js' ? text.replace(YOUTUBE_FETCH, '') : text), `${file}: no cookies (but SIGN-IN COPY's, in signin.js alone, pinned below), passwords, markup from words, remote code or requests of its own (but READ WATCH LATER AND HISTORY's one, in youtube.js alone, pinned below)`);
  for (const src of text.matchAll(/<script[^>]*src="([^"]+)"/g)) assert.ok(!/^https?:|^\/\//.test(src[1]), file);
}
const worker = read('worker.js');
{
  const asks = worker.slice(worker.indexOf('chrome.runtime.onMessageExternal'), worker.indexOf('chrome.runtime.onMessage.addListener'));
  assert.deepEqual([...asks.matchAll(/message\.see === '(\w+)'/g)].map((each) => each[1]), ['ping', 'theme', 'open', 'has', 'settings', 'sites', 'keep', 'words', 'tool', 'newest', 'reload', 'real', 'signin', 'back']);
}
// (2026-11-28, extension 0.9.0; Luke: "Real page, BROWSER bar (Recommended)", "History yes, words no (Recommended)") REAL PAGE: BROWSER's
// own page, its top frame, sends its own tab and asks for that tab's trip back; no other tab is ever marked, and the trip handed back is the
// browser's own address and title of each page, nothing read from a page.
{
  const real = worker.slice(worker.indexOf('const realKey'), worker.indexOf('// Only debaser.site can speak to it'));
  assert.equal((real.match(/if \(tab === undefined \|\| sender\.frameId !== 0 \|\| !isBrowserPage\(sender\.url \?\? ''\)\) return/g) ?? []).length, 2, 'only BROWSER\'s own page, its top frame, sends a tab or hears where it went');
  assert.ok(real.includes("return url.origin === SITE && url.pathname === '/browser';"), "BROWSER's page is /browser on the site");
  assert.ok(real.includes('return { pages: trip.pages.map(({ href, title, at }) => ({ href, title, at })), then:'), 'the trip handed back is addresses, titles and times');
  assert.ok(real.includes('if (mark === null || mark.ended) return;') && real.includes('if (neverFramed(href)) {\n    await chrome.scripting.executeScript({ target, func: removeBar })'), 'a tab nobody marked is left alone; on a sign-in, bank or payment page the bar comes off');
  assert.ok(real.includes("if (typeof here !== 'string' || !/^https?:\\/\\//.test(here) || neverFramed(here)) return { gone: true };"), 'the bar does nothing on a page it must never be on');
  assert.ok(!/innerText|textContent|\.value\b|querySelector|getSelection|visibleWords/.test(real), 'nothing in it reads a page');
  assert.ok(real.includes("host.attachShadow({ mode: 'closed' }).append(frame);"), "the bar's frame is out of the page's reach");
  assert.ok(worker.includes('else if (BAR_SAYS.includes(message.see) && fromBar(sender)) void barSaid(sender.tab.id, message)'), 'the bar is heard only from its own frame');
  assert.deepEqual(manifest.web_accessible_resources, [{ resources: ['bar.html'], matches: ['https://*/*', 'http://*/*'], use_dynamic_url: true }], "the bar's page is the one file a page may load, at an address that changes");
  const bar = read('bar.js');
  assert.ok(!/postMessage|window\.parent|window\.top|document\.cookie/.test(bar), 'the bar says nothing to the page under it');
  const keys = read('bar.html').match(/<button\b[^>]*>/g) ?? [];
  assert.deepEqual(keys.filter((each) => !/ title="[^"]{30,}"/.test(each)), [], 'bar.html: every key has hover words');
  assert.equal((read('bar.html').match(/<input\b/g) ?? []).length, 1, 'one box on the bar, the address; never a name or a password');
}
// (2026-11-28, extension 0.8.2; Luke: "Keep every page") OWN WEB's switch is the extension's: the site reads it or switches it OFF, and the only
// place the worker ever writes it is `false`; a page's words are refused while it is off. (What is read, and from where: the real extension
// on pretend pages, scripts/drive-see-own-frame.cjs with its mutants keepoff, boxes and nevertool.)
assert.ok(worker.includes("void (message.off === true ? chrome.storage.local.set({ keep: false }) : Promise.resolve()).then(keeping).then((on) => answer({ see: 'keep', on }));"), 'the site may read the switch or switch it off');
assert.deepEqual([...worker.matchAll(/storage\.local\.set\(\{ keep: (\w+) \}\)/g)].map((each) => each[1]), ['false'], 'the worker never switches keeping on: only the SITES page does');
assert.ok(worker.includes("if (!(await keeping())) return { why: 'off' };"), "while the switch is off a page's words are handed to nothing");
assert.deepEqual(
  files.filter((file) => file.endsWith('.js') && /storage\.local\.set\(\{ keep\b/.test(read(file))).sort(),
  ['machine.js', 'worker.js'],
  'the switch is written in two places only: the SITES page (on and off, by a press) and the worker (off)',
);
// (2026-11-27) `has`: whether the one page it is asked about is on the list, and no more than a few sites asked about: never the list.
// (2026-11-28, ALLOW EVERY SITE) and whether its site is there by name; with every site allowed, "yes" past the few says nothing of the list.
assert.ok(worker.includes('void Promise.all([mayAsk(site), everySite()]).then(async ([may, every]) => answer(may ? { on: await isAllowed(read), site, named: await isNamed(read) } : every ? { on: await isAllowed(read), site, named: null, every: true } : { on: null }));'), 'whether the one page may be shown and is on the list, and nothing else (past the few, a set-aside site still no)');
assert.ok(/if \(asked\.sites\.length >= ASKED_MOST\) return false;/.test(worker) && /chrome\.storage\.session\.set\(\{ asked \}\)/.test(worker), 'a few sites an hour, counted while the browser is open, not while the worker is awake');
// SIGN-IN COPY (0.9.2): every copy is debaser.site's partitioned one; never a never-list page's cookie; the page is told a count, never a value.
{
  const signin = read('signin.js');
  assert.ok(signin.includes("export const PARTITION = { topLevelSite: SITE };") && (signin.match(/chrome\.cookies\.set\(/g) ?? []).length === 3 && signin.includes('    partitionKey: PARTITION,\n') && signin.includes("sameSite: 'no_restriction',"), "a copy is set only with debaser.site's partition (one more set puts back an original a browser wrote over, one more expires a copy)");
  assert.ok(signin.includes("expirationDate: 1, partitionKey: PARTITION };") && !/chrome\.cookies\.remove\(/.test(signin), 'a copy is taken away by expiring it in the partition, never by chrome.cookies.remove (which takes the original too)');
  assert.ok(signin.includes('made.partitionKey?.topLevelSite !== PARTITION.topLevelSite'), 'a copy that did not land in the partition is not kept');
  assert.ok(signin.includes('cookie.partitionKey === undefined && !neverFramed(urlOf(cookie))') && signin.includes('if (neverFramed(read)) return'), 'never a never-list page, never a copy of a copy');
  assert.ok(signin.includes("if (!(await copying())) return { copied: 0, on: false, why: 'off' };") && signin.includes("(await chrome.storage.local.get('copy')).copy !== false"), 'on by default, off by the switch');
  assert.ok(worker.includes("answer({ see: 'signin', copied: said.copied, on: said.on,") && !/value/.test(worker.slice(worker.indexOf("message.see === 'signin'"), worker.indexOf("message.see === 'back'"))), 'the page is told how many, never a value');
  assert.ok(!/\.value\b/.test(signin.replace('value: cookie.value,', '')), 'a value is read in one place: into its copy');
  assert.deepEqual(files.filter((file) => file.endsWith('.js') && /chrome\.cookies/.test(read(file))).sort(), ['signin.js'], 'cookies are touched in signin.js alone');
  // (the 0.9.5 review) No verdict for a reader who left BROWSER (the port gone), and a landing before the watch began counts; a tab-watch
  // address never keeps a ?part, and a YouTube page that isn't a video gives none.
  assert.ok(worker.includes('      forgetLanding(tab);') && signin.includes('landed.set(tab, { site: siteOf(host), at: Date.now() });') && signin.includes('if (seen?.site === waiting.site && seen.at >= waiting.since) {'), 'no verdict for a reader who left, nor for a frame that landed first');
  {
    const sites = read('sites.js');
    assert.ok(sites.includes("    url.search = '';\n") && sites.includes(": null;\n}") , 'nothing typed in a tab-watch address');
  }
  // (R1130-34) A site's copies are one whole set: made and followed together, each ending exactly with its original (0.9.5; Luke, 2026-11-30,
  // to a day's cap: "No time limit"); the update that brings this clears every
  // older set once, with no press; and debaser.site's own requests to a copied site carry no cookie (only a frame keeps its copies).
  assert.ok(signin.includes("if (!cookie.session && typeof cookie.expirationDate === 'number') copy.expirationDate = cookie.expirationDate;") && signin.includes('const landed = await copyOne(cookie).then(') && signin.includes('for (const cookie of originals) if (await copyOne(cookie)') && !/COPY_LIFE_SECONDS|86400|24 \* 60 \* 60/.test(signin), 'a copy ends with its original, no day of its own');
  assert.ok(signin.includes('  await wholeSets();\n  const all = await remembered();') && signin.includes('if ((await chrome.storage.local.get(SETS))[SETS] === 1) return;') && worker.includes('chrome.runtime.onInstalled.addListener(({ reason }) => {\n  void again();\n  sweep();\n'), 'the update that brings whole sets clears the older ones, with no press');
  assert.ok(signin.includes("requestHeaders: [{ header: 'cookie', operation: 'remove' }] }, condition: { initiatorDomains: [new URL(SITE).hostname], requestDomains: sites, excludedResourceTypes: ['main_frame', 'sub_frame'] }") && worker.includes('\nguardOwnRequests();\n'), "debaser.site's own requests to a copied site go without cookies; frames keep theirs");
  // NEVER MAKE IT WORSE (R1130-34; Luke, 2026-11-30: "persist in this"): a copy is watched only where the browser itself may sign the frame in
  // (the site's own SameSite=None cookies); refused (the frame never says where it is), it is taken away, the tab shown again without it,
  // and that remembered per site until its sign-in changes; confirmed only if the frame then gets there.
  assert.ok(signin.includes("if (tab !== null && key !== '' && made.length > 0) watchLanding(tab, site, key, 'copy', since);") && signin.includes('    const way = await wayOf(site, key);') && signin.includes("filter((cookie) => cookie.secure && cookie.sameSite === 'no_restriction' && !cookie.session).map((cookie) => cookie.name)") && !/Date\.now\(\) - kept\.at/.test(signin), 'a copy is watched only where the browser itself may sign the frame in');
  assert.ok(signin.includes("await dropAll((await remembered()).filter((each) => each.site === waiting.site));\n    await setWay(waiting.site, { way: 'own'") && signin.includes('await chrome.tabs.reload(tab).catch(() => undefined);') && worker.includes('      frameLanded(sender.tab.id, message.href);\n'), 'a refused copy is taken away and the tab shown again with the browser\'s own sign-in');
  assert.ok(signin.includes('const ownKey = (originals) =>') && !/value/.test(signin.slice(signin.indexOf('const ownKey = (originals) =>'), signin.indexOf('const ownKey = (originals) =>') + 200)), 'what a sign-in is, for this: names, never a value');
}
// HEAR (0.9.3; Luke, 2026-11-30: "Yes, build it now"; SPEC decision 85): a tab's sound is taken only after the reader presses the toolbar
// key on that tab while its debaser.site page asks; it is played back out and measured in the extension's own hidden page; the page gets
// loudness numbers by pitch band, never the sound. (What it does, in a real browser: scripts/drive-see-hear.cjs, mutants nopress and sound.)
{
  const hear = read('hear.js');
  const off = read('off.js');
  assert.deepEqual(files.filter((file) => file.endsWith('.js') && /chrome\.tabCapture/.test(read(file))).sort(), ['hear.js'], 'a tab is captured in hear.js alone');
  assert.equal((hear.match(/getMediaStreamId\(/g) ?? []).length, 1, 'one place asks for a tab\'s sound');
  assert.ok(hear.includes("if (!(await wasPressed(tab))) return say(port, { see: 'hear', on: false, why: 'press' });"), 'the page\'s ask takes nothing until the toolbar key was pressed on that tab');
  assert.ok(worker.includes('chrome.action.onClicked.addListener((tab) => {') && worker.includes('if (wantsHearing(tab.id)) return void hearOnPress(tab);'), 'the press is the toolbar key\'s own, on a tab whose page asks');
  assert.ok(worker.includes("chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false })") && worker.includes('void chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => undefined);'), 'otherwise the key opens the panel, as before (a press that only opens the panel is no press to the browser)');
  assert.deepEqual(files.filter((file) => file.endsWith('.js') && /permissions\.request\(\{ permissions: \['tabCapture'\] \}\)/.test(read(file))), ['hear.js'], 'its leave is asked for in one place, on that press');
  assert.ok(hear.includes("if (port.name !== 'hear' || port.sender?.origin !== SITE || port.sender.tab?.id === undefined || port.sender.frameId !== 0) return port.disconnect();"), 'only a debaser.site page, a tab\'s top frame, asks to hear, and only its own tab');
  assert.ok(worker.includes("if (port.name === 'hear') return hearLine(port);"), 'through its own line');
  assert.ok(/port\.onDisconnect\.addListener\(\(\) => \{\s*if \(lines\.get\(tab\) !== port\) return;\s*void chrome\.storage\.session\.remove\(pressedKey\(tab\)\);\s*void stopFor\(tab\);/.test(hear), 'the page gone, the listening stops and its press goes with it; a late goodbye from a replaced line leaves the new one be');
  assert.ok(hear.includes('let queue = Promise.resolve().then(() => closeOff());'), 'one start at a time, and a hidden page left from before the worker slept is closed');
  assert.ok(hear.includes("line.postMessage({ see: 'levels', levels: message.levels.slice(0, LEVELS).map(level) });") && hear.includes('const LEVELS = 128;'), 'the page gets 128 numbers, each 0 to 255, and nothing else');
  assert.equal((off.match(/getByteFrequencyData\(/g) ?? []).length, 1, 'off.js measures loudness by pitch band');
  assert.ok(!/TimeDomain|getFloatFrequencyData|MediaRecorder|captureStream|AudioWorklet|ScriptProcessor|createMediaStreamDestination|\bfetch\(|WebSocket|indexedDB|storage\./.test(off), 'off.js never takes the sound itself, records it, keeps it or sends it anywhere');
  assert.ok(off.includes('source.connect(context.destination);'), 'what it hears is played back out (capturing silences the tab)');
  assert.deepEqual([(off.match(/sendMessage\(/g) ?? []).length, off.includes("chrome.runtime.sendMessage({ see: 'hear-levels', levels: Array.from(bytes) })")], [2, true], 'off.js says the levels, and that the sound ended, to the worker alone');
  assert.ok(read('off.html').includes('<script src="off.js"></script>'));
}
// + ROOM in OWN EYE (0.9.6; BROWSER HOOKED IN stage 3; Luke, 2026-11-30: "the media button is basically hidden and obscured ... easily adding
// to a room or queue"): keys only in the frame BROWSER made in that tab, never a never-list page; a trusted press only; the address to that
// tab's BROWSER port alone. (What it does, in a real browser: scripts/drive-see-roomkey.cjs, with its mutants untrusted, anyframe, anytab.)
{
  const rk = read('roomkey.js');
  assert.ok(files.includes('roomkey.js'), 'roomkey.js is served with the rest');
  assert.ok(rk.includes("if (!event.isTrusted || (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ')) return;") && (rk.match(/sendMessage\(/g) ?? []).length === 1 && rk.includes("chrome.runtime.sendMessage({ see: 'room-key', address })"), 'a press the browser itself reports, saying only the address');
  assert.ok(rk.includes('held.address.set(key, address);') && !/dataset\.address|getAttribute\('data-address'\)/.test(rk), "the address kept out of the page's reach");
  assert.ok(!/innerText|innerHTML|getSelection|\.value\b|document\.cookie|chrome\.cookies|localStorage|sessionStorage|indexedDB|chrome\.storage/.test(rk), 'it reads no words, nothing typed, no storage');
  assert.ok(worker.includes('const [at] = await chrome.scripting.executeScript({ target, func: () => (window !== window.top && window.parent === window.top ? location.href : null) });\n  return typeof at?.result !== \'string\' || neverFramed(at.result) ? null : { target, host: new URL(at.result).host };') && worker.includes('if (frame !== null) await chrome.scripting.executeScript({ target: frame.target, func: roomKeysPage, args: [look, frame.host] });') && rk.includes('export function roomKeysPage(look, host) {\n  // Still the site the worker checked against the never-list a moment ago, or nothing.\n  if (location.host !== host) return false;') && (worker.match(/func: roomKeysPage/g) ?? []).length === 1, "drawn only in that tab's OWN EYE frame, never on a never-list page");
  assert.ok(worker.includes("if (framed === null || framed.frameId !== sender.frameId || kept[roomKeysKey(tab)]?.on !== true) return;") && worker.includes("for (const [port, held] of browsers) if (held === tab) port.postMessage({ see: 'room-key', address: message.address, href: framed.href });") && (worker.match(/see: 'room-key'/g) ?? []).length === 1, "a press from that frame alone, while its keys are on, to that tab's BROWSER page alone");
  assert.ok(rk.includes("if (!['play', 'queue'].includes(message.place) || !COLOUR.test(message.ink ?? '') || !COLOUR.test(message.paper ?? '')) return null;") && rk.includes('words: message.words.replace(/\\s+/g, \' \').trim().slice(0, WORDS_MOST)'), 'what BROWSER sends is checked before it reaches a page: two colours, where a press goes, short words');
}
// READ WATCH LATER AND HISTORY (0.9.6; SPEC-up-next.md step 9; Luke, 2026-11-30: "Build both (Recommended)"): only on YOUR YOUTUBE's press on
// debaser.site's own top frame; two youtube.com pages, read as the reader is signed in there, and nothing else; nothing kept by the
// extension; the leave asked for youtube.com by its own press on the SITES page and kept apart. (What it does, in a real browser:
// scripts/drive-see-youtube.cjs, with its mutant `guess`.)
{
  const yt = read('youtube.js');
  const machine = read('machine.js');
  assert.ok(files.includes('youtube.js'), 'youtube.js is served with the rest');
  assert.equal((yt.match(/\bfetch\(/g) ?? []).length, 1, 'one request in youtube.js');
  assert.ok(yt.includes(YOUTUBE_FETCH), 'as the reader is signed in on youtube.com (credentials), never a stored answer');
  assert.ok(yt.includes("const PAGES = { watchLater: 'https://www.youtube.com/playlist?list=WL', history: 'https://www.youtube.com/feed/history' };") && yt.includes('await Promise.all([readPage(PAGES.watchLater), readPage(PAGES.history)])') && (yt.match(/readPage\(/g) ?? []).length === 3, 'two pages only: Watch Later and history');
  assert.ok(yt.includes("if (answer.type === 'opaqueredirect') return { why: 'signed-out' };") && yt.includes("if (landed === 'accounts.google.com') return { why: 'signed-out' };") && yt.includes("if (!answer.ok || landed !== 'www.youtube.com') return { why: 'unread' };"), 'a page that went anywhere but youtube.com is not read');
  assert.ok(yt.includes("if (videos.length === 0 && (seen > 0 || !empty)) return { why: 'unread' };") && yt.includes("if (who === null || data === null) return { why: 'unread' };"), 'a page it cannot read says so; a list is empty only when youtube.com says it is');
  assert.ok(yt.includes("if (!(await mayReadYouTube()) || (apart !== undefined && !(apart.for ?? []).includes(READ))) {"), 'read only after its own press: leave kept apart for noting media never reads the lists');
  assert.ok(yt.includes("videos.push({ id, title: name, channel: clean(channel, 100), seconds: secondsOf(seconds) });"), 'each video: its id, title, channel and length, nothing more');
  assert.ok(!/chrome\.storage\.(?:session|sync)|localStorage|sessionStorage|indexedDB/.test(yt) && (yt.match(/chrome\.storage\.local\.set\(/g) ?? []).length === 1 && yt.includes('await chrome.storage.local.set({ unnamed: left });'), 'the extension keeps none of it: its one write is the leave kept apart');
  const asks = worker.slice(worker.indexOf('chrome.runtime.onMessageExternal'), worker.indexOf('chrome.runtime.onMessage.addListener'));
  assert.ok(asks.includes("} else if (message.see === 'youtube-lists') {") && asks.includes("if (sender.frameId !== 0) return answer({ see: 'youtube-lists', ok: false, why: 'unread' });") && (worker.match(/readYouTubeLists\(\)/g) ?? []).length === 1, "asked for only by debaser.site, its top frame");
  assert.ok(worker.includes("else if (message.see === 'youtube-read-set' && ['refused', 'off'].includes(message.set) && sender.tab?.id !== undefined && sender.url?.startsWith(chrome.runtime.getURL('machine.html')) === true)"), 'the SITES page can give the leave back, nothing else');
  assert.ok(machine.includes("keyFor('[ LET IT READ YOUTUBE.COM ]', KEY_WORDS.youtubeRead, () => {") && machine.includes("void chrome.storage.local.set({ unnamed: youtubeMarked });\n          void chrome.permissions.request({ origins: YOUTUBE_ORIGINS }).then("), 'the leave: asked by its own press, youtube.com marked apart in the same press');
  assert.ok(yt.includes("export const YOUTUBE_ORIGINS = ['https://www.youtube.com/*'];") && yt.indexOf('await takeCopies(SITE)') < yt.indexOf('await chrome.permissions.remove('), 'www.youtube.com alone; its copies taken before its leave is given back');
  assert.deepEqual(files.filter((file) => file.endsWith('.js') && /feed\/history|list=WL/.test(read(file))), ['youtube.js'], 'only youtube.js knows those pages');
}
// MEDIA IN ORDINARY TABS (0.9.5; SPEC-up-next.md step 8; Luke, 2026-11-30: "Build both (Recommended)"): off until two presses on the SITES
// page; the site reads it or switches it OFF; on media sites alone, top frame, seconds and nothing of a page but its address and title; the
// leave asked for those sites never counts as a site added by name. (What it does, in a real browser: scripts/drive-up-next-tabs.cjs
// --only extension, with its mutant `unnamed`.)
{
  const tw = read('tabwatch.js');
  const watchJs = read('watch.js');
  const sites = read('sites.js');
  const machine = read('machine.js');
  const asks = worker.slice(worker.indexOf('chrome.runtime.onMessageExternal'), worker.indexOf('chrome.runtime.onMessage.addListener'));
  assert.deepEqual([...asks.matchAll(/message\.see === '(tab-watch[\w-]*)'/g)].map((each) => each[1]), ['tab-watch', 'tab-watches', 'tab-watches-taken'], 'the site may say three things of it');
  assert.ok(asks.includes("void (message.off === true ? stopTabWatch() : Promise.resolve()).then(tabWatchOn).then((on) => answer({ see: 'tab-watch', on }));"), 'the site reads the switch or switches it off, never on');
  assert.deepEqual(files.filter((file) => file.endsWith('.js') && /tabWatch: true/.test(read(file))), ['tabwatch.js'], 'the switch goes on in tabwatch.js alone');
  assert.ok(worker.includes("else if (message.see === 'tab-watch-set' && ['on', 'refused', 'off'].includes(message.set) && sender.tab?.id !== undefined && sender.url?.startsWith(chrome.runtime.getURL('machine.html')) === true)") && (worker.match(/startTabWatch\(\)/g) ?? []).length === 1, 'and only on a press on the SITES page');
  assert.ok(machine.includes("keyFor('[ NOTE MEDIA IN MY TABS ]', KEY_WORDS.tabWatch, () => {") && machine.includes("keyFor('[ YES, NOTE THEM ]', KEY_WORDS.tabWatchYes, ask)"), 'two presses, the plain words between them');
  assert.ok(machine.includes("void chrome.storage.local.set({ unnamed: marked, tabWatch: 'asking' });\n      void chrome.permissions.request({ origins: missing }).then("), 'the media sites marked apart as the browser is asked, in the same press');
  assert.ok(sites.includes("export const MEDIA_ORIGINS = [...MEDIA_NAMES.flatMap((name) => ['https://' + name + '/*', 'https://*.' + name + '/*']), ...MEDIA_HOSTS.map((host) => 'https://' + host + '/*')];") && sites.includes("export const MEDIA_NAMES = ['youtube.com', 'youtu.be', 'archive.org', 'vimeo.com', 'bandcamp.com', 'twitch.tv', 'soundcloud.com'];") && sites.includes("export const MEDIA_HOSTS = ['video.blender.org', 'framatube.org', 'tilvids.com'];"), 'the media sites, https only, and no others');
  assert.ok(tw.includes("await chrome.scripting.registerContentScripts([{ id: WATCH, matches, js: ['watch.js'], allFrames: false, runAt: 'document_idle', persistAcrossSessions: false }]);") && tw.includes('const matches = await grantedMedia();') && tw.includes('if (state !== true) return;'), 'its script: on the media sites the extension may enter, top frame only, only while the switch is on');
  assert.ok(tw.includes("if (sender.id !== chrome.runtime.id || sender.tab?.id === undefined || sender.tab.incognito === true || sender.frameId !== 0) return;") && tw.includes('if (address === null || site === null || mediaSite(sender.url) !== site) return;') && tw.includes('if (!(await tabWatchOn())) return;'), 'heard from a tab\'s top frame on a media site, only while on');
  assert.ok(tw.includes('if (line.total < AT_LEAST || seconds < 1) continue;') && tw.includes('export const AT_LEAST = 30;'), 'a line is handed over only once it reaches 30 seconds');
  assert.ok(worker.includes("if (message.see === 'watched') return void watched(message, sender).catch(() => undefined);") && worker.includes("if (sender.frameId !== 0) return answer({ see: 'tab-watches', lines: [] });"), 'seconds from watch.js; the lines to debaser.site\'s own top frame only');
  assert.ok(tw.includes('await inTurn(() => chrome.storage.local.set({ tabWatch: false, tabLines: EMPTY }));') && tw.indexOf('await takeCopies(site)') < tw.indexOf('await chrome.permissions.remove({ origins: each.origins ?? [] })'), 'off: everything held forgotten, and each site\'s copies taken before its leave is given back');
  assert.deepEqual([...watchJs.matchAll(/sendMessage\(\{ see: '(\w+)', ([^}]*)\}/g)].map((each) => [each[1], each[2].trim()]), [['watched', 'address, title, length, seconds: Math.round(seconds * 10) / 10']], 'watch.js says one thing: the address, title, length and seconds played');
  assert.ok(!/innerText|textContent|innerHTML|getSelection|\.value\b|document\.cookie|chrome\.cookies|localStorage|sessionStorage|indexedDB|querySelectorAll|'(?:input|keydown|keyup|keypress|change|submit|paste)'/.test(watchJs) && (watchJs.match(/querySelector\(/g) ?? []).length === 1 && watchJs.includes("document.querySelector('video,audio') === null"), 'watch.js reads no words, nothing typed, no storage: only whether a player is on the page');
  assert.ok(watchJs.includes('if (!event.isTrusted || !(player instanceof HTMLMediaElement)) return;') && watchJs.includes("if (window !== window.top || globalThis.debaserWatch !== undefined) return;"), 'from the browser\'s own events, top frame only');
  assert.equal(manifest.incognito, 'not_allowed', 'never in a private window');
  // BROWSER's condition (a), 2026-11-30: leave kept apart for this is never "allowed" or "added by name".
  assert.ok(sites.includes('if (apart.includes(origin) || OWN_ORIGINS.includes(origin)) continue;') && sites.includes('const apart = [...(await unnamedOrigins()), ...OWN_ORIGINS];') && sites.includes("return ((await chrome.permissions.getAll()).origins ?? []).some((origin) => !apart.includes(origin) && covers(origin, site));"), 'leave kept apart, and debaser.site\'s own (0.9.6), never counts as allowed or named');
  assert.ok(sites.includes("export const OWN_ORIGINS = [SITE + '/*'];"), 'debaser.site\'s own leave is the one kept out');
  // (0.9.7) REMOVE sets a site aside, ahead of every other answer; TAKE IT BACK is the extension's own switch (drive-see-everysite, mutants aside, everyoff).
  assert.ok(sites.includes("  const site = siteOf(new URL(address).hostname);\n  if ((await keptList('aside')).includes(site)) return false;\n") && sites.includes("export const everySite = async () => (await everyHeld()) && (await chrome.storage.local.get('everyOff')).everyOff !== true;"), 'a site set aside is never allowed, and every site is off while taken back');
  assert.ok(worker.includes("if (typeof href === 'string' && /^https?:\\/\\//.test(href) && new URL(href).origin !== SITE && !(await isAllowed(href).catch(() => false))) href = undefined;"), 'nor carries REAL PAGE\'s bar');
  // (0.9.7) Every ADD goes through addByName (sites.js), which names the site: on the extension's own list, off SET ASIDE, no longer kept apart.
  assert.ok(sites.includes("  await chrome.storage.local.set({ named: [...new Set([...named, ...sites])].sort(), aside: aside.filter((site) => !sites.includes(site)) });\n  // (0.9.5) A site whose leave was asked only to note media is now added by name, as any other.\n  await nameSites(sites);\n"), 'adding by name names the site and takes it off SET ASIDE');
  for (const [file, adds] of [['machine.js', 4], ['panel.js', 1]]) assert.equal((read(file).match(/await addByName\(/g) ?? []).length, adds, `${file}: a site added by name, by any key, is no longer kept apart`);
}
// YOUR BROWSER'S OWN HISTORY (0.9.10; SPEC-bring-your-history.md step 3): off until two presses on the SITES page and the browser's own box; the site reads the switch or switches it OFF; given to
// debaser.site's top frame and one account alone; no address is kept by the extension. (What it does: Temp/check-own-history.cjs and, in a real
// browser, scripts/drive-see-ownhistory.cjs, with their mutants.)
{
  const own = read('ownhistory.js');
  const machine = read('machine.js');
  const asks = worker.slice(worker.indexOf('chrome.runtime.onMessageExternal'), worker.indexOf('chrome.runtime.onMessage.addListener'));
  assert.ok(files.includes('ownhistory.js'), 'ownhistory.js is served with the rest');
  assert.deepEqual([...new Set([...asks.matchAll(/message\.see === '(own-history[\w-]*)'/g)].map((each) => each[1]))], ['own-history', 'own-history-taken', 'own-history-wiped'], 'the site may say three things of it');
  assert.ok(!asks.includes('startOwnHistory') && !asks.includes('deleteOwnHistory') && asks.includes("void (message.off === true ? stopOwnHistory() : message.skip === true ? skipOwnHistory(message.reader) : Promise.resolve())"), 'the site switches it off, never on');
  assert.ok(asks.includes("if (sender.frameId !== 0) return answer({ see: 'own-history', on: false });"), "debaser.site's own top frame only");
  assert.ok((worker.match(/startOwnHistory\(\)/g) ?? []).length === 1 && worker.includes("else if (message.see === 'own-history-set' && ['on', 'off', 'delete'].includes(message.set) && sender.tab?.id !== undefined && sender.url?.startsWith(chrome.runtime.getURL('machine.html')) === true)"), 'on only from the SITES page');
  assert.deepEqual(files.filter((file) => file.endsWith('.js') && /ownHistory: \{ on: true/.test(read(file))), ['ownhistory.js'], 'the switch goes on in ownhistory.js alone');
  assert.ok(machine.includes("keyFor('[ BRING MY HISTORY ]', KEY_WORDS.ownHistory, () => {") && machine.includes("keyFor('[ YES, BRING IT ]', KEY_WORDS.ownHistoryYes, () => {") && machine.includes("void chrome.permissions.request({ permissions: ['history'] }).then("), 'two presses, the plain words between them, then the browser\'s own box');
  assert.ok(manifest.optional_permissions.includes('history') && !manifest.permissions.includes('history'), 'the history is an optional leave, never one it is put in with');
  assert.deepEqual(files.filter((file) => file.endsWith('.js') && /chrome\.history\b/.test(read(file))).sort(), ['machine.js', 'ownhistory.js'], 'the history is read by IMPORT and this alone');
  assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|chrome\.(?:tabs|scripting|cookies)/.test(own), 'it sends nothing itself and opens no page');
}
const external = worker.slice(worker.indexOf('onMessageExternal'), worker.indexOf('chrome.runtime.onMessage.addListener'));
assert.ok(!/allowedSites|chrome\.tabs\.query|chrome\.permissions|\bpages?\b.*answer/.test(external), 'the site is never told a site or a page (but its own tab\'s trip, by `back`, pinned above)');
// Its whole contents, whatever the machine does with line ends.
const whole = crypto.createHash('sha256');
for (const file of [...files].sort()) whole.update(file + '\n').update(read(file)).update('\n');
const now = whole.digest('hex');
const versions = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension-versions.json'), 'utf8'));
assert.equal(versions[manifest.version], now, `the extension changed: give it a new version in its manifest, and add "${manifest.version}": "${now}" to extension-versions.json (a version already there is never changed)`);
try {
  const published = JSON.parse(require('node:child_process').execFileSync('git', ['show', 'origin/main:extension-versions.json'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  // A version this copy hasn't got yet is a branch behind main, not a change (2026-12-02): a changed file without a new version is the
  // assert above, and a version's hash rewritten is this one.
  for (const [version, hash] of Object.entries(published)) if (version in versions) assert.equal(versions[version], hash, `${version} is out in the world already: what changed needs a new version`);
} catch (error) {
  if (error.code === 'ERR_ASSERTION') throw error;
}
assert.match(worker, /sender\.origin !== 'https:\/\/debaser\.site'\) return;/, 'who is speaking is asked first');
// (2026-11-27, on purpose) BROWSER's own tab on debaser.site may frame an added site too, asked for by that page or the site itself.
// (2026-11-28, ALLOW EVERY SITE, decisions 60 and 67) Every rule is for frames in the machine's own tabs and BROWSER's, never a sign-in, and
// only for a page that refuses to be framed: it is told who may frame it here in place of that, so a page shown here can't put a third site
// inside itself with that site's protection gone.
assert.ok(worker.includes("const scope = { tabIds, resourceTypes: ['sub_frame'] };"), "frames only, in the machine's own tabs and BROWSER's");
// (0.9.1) and Firefox's take, 4001, in the same tabs.
assert.deepEqual([(worker.match(/\bcondition: \{/g) ?? []).length, (worker.match(/\.\.\.scope\b/g) ?? []).length], [7, 7], 'every rule there is, in those tabs only');
assert.ok(worker.includes("{ id: RULE, priority: 1, condition: { ...scope, requestDomains: sites, excludedRequestDomains: never, responseHeaders: [refused], excludedResponseHeaders: [framing] }, action: lift('append', named) },"), 'an added site refused by X-Frame-Options alone keeps its own policy whole');
assert.ok(worker.includes("{ id: RULE + 3001, priority: 1, condition: { ...scope, requestDomains: sites, excludedRequestDomains: never, responseHeaders: [framing] }, action: lift('set', named) },"), 'an added site whose policy refuses framing has it replaced, as it always was for a site added by name');
assert.ok(worker.includes("{ id: RULE + 3002, priority: 1, condition: { ...scope, excludedRequestDomains: [...never, ...sites, ...aside], responseHeaders: [refused], excludedResponseHeaders: [framing] }, action: lift('append', anyone) },"), 'under EVERY SITE the same, for any site but a sign-in');
assert.ok(worker.includes("{ id: RULE + 3003, priority: 1, condition: { ...scope, excludedRequestDomains: [...never, ...sites, ...aside], responseHeaders: [framing], excludedResponseHeaders: [{ header: 'content-security-policy', values: PROTECTS }] }, action: lift('set', anyone) },"), 'and under EVERY SITE alone a policy is replaced only when it holds no script-safety rule (decision 67)');
assert.deepEqual([(worker.match(/lift\('set', anyone\)/g) ?? []).length, (worker.match(/lift\('append', anyone\)/g) ?? []).length, (worker.match(/operation: 'remove'/g) ?? []).length], [1, 1, 1], 'no other rule takes a header away');
// (0.9.1) Firefox refuses a rule chosen by a page's headers. Only on that refusal: a site added by name has its policy replaced (as adding by
// name says); under EVERY SITE alone nothing is lifted (a rule with no header condition would break the embeds inside a shown page: the
// code-reviewer's finding before the push).
assert.ok(worker.includes("if (rules.length === 0 || !String(error?.message).includes('responseHeaders')) throw error;"), 'the Firefox rules only when the browser refuses those');
{
  const fallback = worker.slice(worker.indexOf("if (rules.length === 0 || !String(error?.message)"), worker.indexOf('// One at a time: two at once'));
  assert.ok(fallback.includes("...(sites.length === 0 ? [] : [{ id: RULE + 4001, priority: 1, condition: { ...scope, requestDomains: sites, excludedRequestDomains: never }, action: lift('set', named) }]),") && fallback.includes("...rules.filter((rule) => rule.action.type === 'allow'),"), 'by name: replaced; the sign-ins under a site\'s name still let be');
  assert.ok(!/anyone|every/.test(fallback.replace(/\/\*[\s\S]*?\*\//g, '')), 'and nothing for every site in Firefox');
}
assert.ok(worker.includes("const framing = { header: 'content-security-policy', values: ['*frame-ancestors*'] };") && worker.includes("const lift = (operation, policy) => ({ type: 'modifyHeaders', responseHeaders: [{ header: 'x-frame-options', operation: 'remove' }, { header: 'content-security-policy', operation, value: policy }] });"), 'what is lifted is the no-framing line, and what is put is who may frame it here');
assert.ok(worker.includes('(sites.length === 0 && !every) || tabIds.length === 0 ? [] :') && worker.includes('const tabIds = [...new Set([...machines.values(), ...browsers.values()])];'), 'and no rule at all with no machine and no BROWSER open, or nothing allowed');
// ALLOW EVERY SITE is asked for by a press on the machine's own page and nowhere else, for exactly what the manifest says may be asked.
assert.ok(read('sites.js').includes("export const EVERY_SITE = ['https://*/*', 'http://*/*'];") && JSON.stringify(manifest.optional_host_permissions) === JSON.stringify(['https://*/*', 'http://*/*']), 'every site is the two patterns the manifest may ask for later');
assert.deepEqual([read('sites.js'), read('machine.js'), read('panel.js'), worker, read('act.js')].map((each) => (each.match(/permissions\.request\(\{ origins: EVERY_SITE \}\)/g) ?? []).length), [1, 0, 0, 0, 0], 'asked for in one place, setEverySite (only where the browser withholds the leave)');
assert.deepEqual([read('machine.js'), read('panel.js'), worker, read('act.js')].map((each) => (each.match(/setEverySite\(true\)/g) ?? []).length), [1, 0, 0, 0], 'and turned on by one key: the one on the SITES page');
assert.ok(read('machine.js').includes("      if (every) {\n        await chrome.runtime.sendMessage({ see: 'uncopy', site: null });\n        await setEverySite(false);\n      }") &&read('machine.js').includes("everyKey.title = every ? KEY_WORDS.everyBack : KEY_WORDS.every;"), 'the same key takes it back, and says what it does either way');
assert.ok(worker.includes('const matches = every ? EVERY_SITE : sites.flatMap(originsOf);'), 'the few lines that say where a framed page is go on every site only then');
{
  const act = read('act.js');
  const cost = /export const NAMED_COST = '([^']+)';/.exec(act)?.[1];
  assert.ok(cost !== undefined && /switching off its own script-safety rules/.test(cost) && /DuckDuckGo/.test(cost), 'what adding a site by name costs, in plain words');
  assert.ok(act.includes("then it asks in its own box. ' + NAMED_COST,"), 'said on every ADD key');
  assert.ok(fs.readFileSync(path.join(ROOT, 'app', 'components', 'seeing', 'SeeingOwnFrame.tsx'), 'utf8').includes(`export const NAMED_COST = '${cost}';`), "and in the same words on BROWSER's own page");
  assert.ok(read('machine.js').includes("cost.textContent = 'ADDED BY NAME: ' + NAMED_COST.toUpperCase()"), "and on the SITES page");
  for (const key of ['every', 'everyBack']) assert.match(act, new RegExp(`\\n  ${key}: '[^\\n]{120,}',\\n`), `${key}: the key says what it does`);
  assert.ok(/On from install \(Luke, 2026-12-01: "Every site from the start"\)/.test(act) && /The same key turns it on again, with no box\./.test(act) && /reading and sending nothing, unless the page is shown directly inside a debaser\.site page or the machine/.test(act), 'what it allows, what runs on every page, and how to take it back');
}
assert.match(worker, /port\.sender\?\.url\?\.startsWith\(chrome\.runtime\.getURL\('machine\.html'\)\) !== true/, "a tab is the machine's only while the machine's own page is in it");
assert.ok(!/updateDynamicRules|rule_resources/.test(worker + JSON.stringify(manifest)), 'the rule lasts as long as the browser is open');
assert.match(read('machine.html'), /sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"/, 'a site in the frame cannot move the machine');
assert.ok(!/allow-top-navigation/.test(read('machine.html')));

(async () => {
  // What the site serves of it.
  const served = require('./see-extension-out/lib/seeing/server/extension-files.js');
  const E = require('./see-extension-out/lib/seeing/extension.js');
  process.chdir(ROOT);
  assert.deepEqual([...served.EXTENSION_FILES].sort(), [...files].sort(), 'every file of it, and no other');
  const list = await served.extensionList();
  assert.deepEqual(E.listFrom(JSON.parse(JSON.stringify(list))), list);
  assert.equal(list.version, manifest.version);
  for (const { name, size, sha256 } of list.files) assert.deepEqual([size, sha256], [Buffer.byteLength(read(name)), crypto.createHash('sha256').update(read(name)).digest('hex')], name);
  for (const bad of ['../package.json', 'manifest.json/..', '.env.local', 'nothing.js', '']) assert.equal(await served.extensionFile(bad), null, bad);
  const zip = await served.extensionZip();
  assert.equal(zip.name, `debaser-extension-${manifest.version}.zip`);
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'see-zip-'));
  fs.writeFileSync(path.join(dir, 'it.zip'), zip.bytes);
  // Opened by Windows' own unzip, not by our reading of the format.
  if (process.platform === 'win32') {
    require('node:child_process').execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${path.join(dir, 'it.zip')}' -DestinationPath '${path.join(dir, 'out')}'`]);
    for (const file of files) assert.ok(fs.readFileSync(path.join(dir, 'out', 'debaser-extension', file)).equals(Buffer.from(read(file))), `${file} comes out as it went in`);
  }
  // (2026-11-27) The stores' copy: the same files, its manifest without the key (a store gives its own id).
  const storeZip = await served.extensionZip(true);
  assert.equal(storeZip.name, `debaser-extension-store-${manifest.version}.zip`);
  fs.writeFileSync(path.join(dir, 'store.zip'), storeZip.bytes);
  if (process.platform === 'win32') {
    require('node:child_process').execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${path.join(dir, 'store.zip')}' -DestinationPath '${path.join(dir, 'store')}'`]);
    const { key: _key, ...rest } = manifest;
    // Both stores read manifest.json at the top of the zip, not inside a folder (it was in one on 3d6537f: the upload would be refused).
    assert.ok(!fs.existsSync(path.join(dir, 'store', 'debaser-extension')), "the store's copy has no folder round its files");
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'store', 'manifest.json'), 'utf8')), rest, "the store's manifest is at the top of the zip, the same but for the key");
    for (const file of files) if (file !== 'manifest.json') assert.ok(fs.readFileSync(path.join(dir, 'store', file)).equals(Buffer.from(read(file))), `${file} in the store's copy`);
  }
  fs.rmSync(dir, { recursive: true, force: true });
  // (2026-11-27) The version before this one, so a store's copy one behind is let be: from the record of versions, in order.
  const versions = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'extension-versions.json'), 'utf8')));
  assert.equal(list.previous, versions[versions.indexOf(manifest.version) - 1], 'the version before');
  assert.equal(E.listFrom({ ...list, previous: '<b>' }).previous, undefined, 'and only a version');
  // The stores' ids: empty until Luke sends them, and then an id's shape (32 letters a to p), nothing else.
  const ids = fs.readFileSync(path.join(ROOT, 'app', 'lib', 'seeing', 'extension-ids.ts'), 'utf8');
  for (const name of ['CHROME_STORE_ID', 'EDGE_STORE_ID']) assert.match(ids, new RegExp(`export const ${name} = '(?:[a-p]{32})?';`), name);
  for (const bad of [null, {}, { ...list, version: 'x' }, { ...list, files: [] }, { ...list, files: [{ ...list.files[0], name: '../x.js' }] }, { ...list, files: [{ ...list.files[0], name: 'a/b.js' }] }, { ...list, files: [...list.files, list.files[0]] }, { ...list, files: list.files.filter((each) => each.name !== 'manifest.json') }, { ...list, files: list.files.map((each) => ({ ...each, sha256: 'x' })) }, { ...list, files: list.files.map((each) => ({ ...each, name: each.name.replace('.js', '.exe') })) }]) assert.equal(E.listFrom(bad), null, JSON.stringify(bad)?.slice(0, 80));
  for (const [one, other, is] of [['0.2.0', '0.1.0', true], ['0.1.0', '0.2.0', false], ['0.10.0', '0.9.9', true], ['1.0', '1.0.0', false], ['1.0.0.1', '1.0', true]]) assert.equal(E.isNewer(one, other), is, one);
  // (2026-11-27) A store's copy one version behind is let be while the store checks the new one; older, or the zip's, still updates first.
  const judged = { version: '0.7.1', previous: '0.7.0', files: [] };
  for (const [found, kind, checking] of [
    [null, 'missing', false],
    [{ version: '0.7.1', from: 'zip' }, 'current', false],
    [{ version: '0.7.0', from: 'zip' }, 'old', false],
    [{ version: '0.7.0', from: 'chrome' }, 'current', true],
    [{ version: '0.7.0', from: 'edge' }, 'current', true],
    [{ version: '0.6.0', from: 'chrome' }, 'old', false],
    [{ version: '0.7.1', from: 'edge' }, 'current', false],
  ]) assert.deepEqual(E.judgeVersion(found, judged), { kind, checking }, JSON.stringify(found));
  assert.deepEqual(E.judgeVersion({ version: '0.7.0', from: 'chrome' }, { ...judged, previous: undefined }), { kind: 'old', checking: false }, 'not knowing the version before: old');
  assert.equal(await E.idOfKey(manifest.key), id);
  assert.equal(await E.idOfKey('not a key!'), null);
  // (2026-11-27, Luke: "generate a text icon for debaser") Its icons: the manifest names them, each a PNG of its size, and the list carries them.
  const sizes = { 16: 'icon-16.png', 32: 'icon-32.png', 48: 'icon-48.png', 128: 'icon-128.png' };
  assert.deepEqual(manifest.icons, sizes);
  assert.deepEqual(manifest.action.default_icon, { 16: 'icon-16.png', 32: 'icon-32.png', 48: 'icon-48.png' });
  for (const [size, file] of Object.entries(sizes)) {
    const png = read(file);
    assert.ok(png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && png.readUInt32BE(16) === Number(size) && png.readUInt32BE(20) === Number(size), `${file} is a ${size} x ${size} PNG`);
  }
  assert.equal(list.files.filter((each) => each.name.endsWith('.png')).length, 4, 'and the list carries all four, byte for byte');

  // The updater, on a pretend folder: the last version in it, with one file changed.
  const bytesOf = (text) => (typeof text === 'string' ? new TextEncoder().encode(text) : new Uint8Array(text));
  const folderOf = (holds, trouble = {}) => {
    const disk = new Map(Object.entries(holds).map(([name, text]) => [name, bytesOf(text)]));
    let closes = 0;
    return {
      disk,
      name: 'debaser-extension',
      removeEntry: async (name) => void disk.delete(name),
      getFileHandle: async (name, { create = false } = {}) => {
        if (!create && !disk.has(name)) throw new Error('NotFoundError');
        // As a browser does: a file that is made is there, empty, before it is written.
        if (!disk.has(name)) disk.set(name, new Uint8Array());
        return {
          getFile: async () => ({ size: disk.get(name).byteLength, arrayBuffer: async () => disk.get(name).slice().buffer }),
          createWritable: async () => {
            if (trouble.open === name) throw new Error('NotAllowedError');
            let held = new Uint8Array();
            return {
              write: async (data) => { if (trouble.write === name) throw new Error('QuotaExceededError'); held = data; },
              close: async () => { closes += 1; if (trouble.close === closes) throw new Error('AbortError'); disk.set(name, held); },
              abort: async () => undefined,
            };
          },
        };
      },
    };
  };
  const text = (folder) => Object.fromEntries([...folder.disk].map(([name, bytes]) => [name, new TextDecoder().decode(bytes)]));
  const oldFiles = Object.fromEntries(files.map((file) => [file, file === 'manifest.json' ? read(file).replace(manifest.version, '0.0.9') : `old ${file}`]));
  oldFiles['mine.txt'] = 'a file of the reader\'s own';
  const fetched = async (name) => bytesOf(read(name));
  const good_ = folderOf(oldFiles);
  assert.deepEqual(await E.writeUpdate(good_, list, fetched), { ok: true });
  assert.deepEqual(text(good_), { ...Object.fromEntries(files.map((file) => [file, asText(read(file))])), 'mine.txt': oldFiles['mine.txt'] }, "the build's files, and nothing else touched");
  const unchanged = async (folder, fetching, why) => {
    const answer = await E.writeUpdate(folder, list, fetching);
    assert.equal(answer.ok, false, why);
    assert.deepEqual(text(folder), folder.was, `${why}: the old one is as it was`);
    return answer.reason;
  };
  const make = (holds, trouble) => Object.assign(folderOf(holds, trouble), { was: holds });
  assert.match(await unchanged(make({ 'manifest.json': JSON.stringify({ key: 'AAAA' }) }), fetched, 'another extension'), /ISN'T THE EXTENSION'S FOLDER/);
  assert.match(await unchanged(make({ 'a.txt': 'x' }), fetched, 'a folder with no manifest'), /ISN'T/);
  assert.match(await unchanged(make({ 'manifest.json': 'not json' }), fetched, 'a manifest that is not one'), /ISN'T/);
  assert.match(await unchanged(make(oldFiles), async (name) => (name === 'worker.js' ? bytesOf(read(name) + ' ') : fetched(name)), 'a tampered file'), /worker\.js IS NOT WHAT IT SHOULD BE/);
  assert.match(await unchanged(make(oldFiles), async (name) => (name === 'sites.js' ? bytesOf('x'.repeat(read(name).length)) : fetched(name)), 'the right size and the wrong words'), /sites\.js IS NOT/);
  assert.match(await unchanged(make(oldFiles), async (name) => (name === 'lens.js' ? null : fetched(name)), 'a file that does not come'), /DID NOT COME/);
  assert.match(await unchanged(make(oldFiles), async () => { throw new Error('offline'); }, 'no line'), /DID NOT COME/);
  assert.match(await unchanged(make(oldFiles, { open: 'panel.js' }), fetched, 'no leave to write'), /WOULDN'T WRITE/);
  assert.match(await unchanged(make(oldFiles, { write: 'manifest.json' }), fetched, 'no room'), /WOULDN'T WRITE/);
  const fewer = Object.fromEntries(Object.entries(oldFiles).filter(([name]) => name !== 'sites.js'));
  assert.match(await unchanged(make(fewer, { write: 'manifest.json' }), fetched, 'a file that is new in this version'), /WOULDN'T WRITE/);
  assert.match(await unchanged(make(fewer, { close: files.length }), fetched, 'the same, stopped at the last swap'), /PUT BACK/);
  for (const close of [1, 4, files.length]) assert.match(await unchanged(make(oldFiles, { close }), fetched, `stopped at swap ${close}`), /THE OLD ONE WAS PUT BACK/);
  // (2026-11-27) The first time, into a folder the reader picks: written whole when it is empty, and never over anything of the reader's.
  const listed = (folder) => Object.assign(folder, { keys: async function* () { yield* [...folder.disk.keys()]; } });
  const fresh_ = listed(folderOf({ 'desktop.ini': '[the computer]' }));
  assert.deepEqual(await E.writeUpdate(fresh_, list, fetched, true), { ok: true });
  assert.deepEqual(text(fresh_), { ...Object.fromEntries(files.map((file) => [file, asText(read(file))])), 'desktop.ini': '[the computer]' }, 'into an empty folder, the build whole');
  for (const [holds, why] of [[{ 'mine.txt': 'x' }, "a folder of the reader's"], [{ 'manifest.json': JSON.stringify({ key: 'AAAA' }) }, "another extension's folder"]]) {
    const folder = listed(make(holds));
    assert.match((await E.writeUpdate(folder, list, fetched, true)).reason ?? '', /ISN'T EMPTY/, why);
    assert.deepEqual(text(folder), holds, `${why}: nothing written`);
  }
  assert.match((await E.writeUpdate(make({}), list, fetched, true)).reason ?? '', /ISN'T EMPTY/, "a folder that can't be looked into is not taken for empty");
  assert.deepEqual(await E.writeUpdate(listed(folderOf(oldFiles)), list, fetched, true), { ok: true }, 'its own folder (a zip loaded before) is written as an update');
  assert.equal(await E.isEmptyFolder(listed(folderOf({ 'Thumbs.db': 'x', '.DS_Store': 'x' }))), true);

  // The pure parts, run as they are.
  const load = async (file) => import('data:text/javascript,' + encodeURIComponent(read(file).replace(/^import .*$/gm, '').replace(/^export \{.*$/gm, '')));
  const sites = await load('sites.js');
  const server = require('./see-extension-out/lib/seeing/server/sign-ins.js');
  assert.deepEqual(sites.NEVER_HOSTS, [...server.SIGN_IN_HOSTS], "the server's own list");
  assert.deepEqual(sites.NEVER_NAMES, [...server.SIGN_IN_NAMES, ...server.BANKS]);
  for (const address of ['https://accounts.google.com/signin', 'https://github.com/login', 'https://github.com/login?x', 'https://x.okta.com/', 'https://online.hsbc.co.uk/', 'nonsense']) assert.equal(sites.neverFramed(address), true, address);
  for (const address of ['https://github.com/loginov', 'https://www.google.com/', 'https://notokta.com/']) assert.equal(sites.neverFramed(address), false, address);
  for (const [address, refused] of [['https://accounts.google.com/', true], ['https://github.com/login', true], ['https://github.com/', false]]) assert.equal(server.refusesSignIn(new URL(address)) !== null, refused, 'and they say the same');
  assert.equal(sites.readAddress('example.com'), 'https://example.com/');
  for (const bad of ['javascript:alert(1)', 'file:///c:/', 'chrome://settings', 'https://a:b@example.com/', 'data:text/html,x', 'hello', 'chrome-extension://x/']) assert.equal(sites.readAddress(bad), null, bad);
  assert.deepEqual(sites.originsOf('example.com'), ['https://example.com/*', 'https://*.example.com/*', 'http://example.com/*', 'http://*.example.com/*']);
  assert.equal(sites.siteOf('www.bbc.co.uk'), 'bbc.co.uk');
  assert.equal(sites.siteOf('a.alice.github.io'), 'alice.github.io', "one person's, not everybody's");
  assert.equal(sites.siteOf('192.168.1.1'), '192.168.1.1');
  assert.deepEqual(sites.originsOf('192.168.1.1'), ['https://192.168.1.1/*', 'http://192.168.1.1/*']);
  // (2026-11-28) Who may frame a page shown here: itself, BROWSER's page, the machine's, and the sites added by name; never everybody.
  assert.equal(sites.framedBy('abcdefgh'), "frame-ancestors 'self' https://debaser.site chrome-extension://abcdefgh");
  assert.equal(sites.framedBy('abcdefgh', ['example.com', '192.168.1.1']), "frame-ancestors 'self' https://debaser.site chrome-extension://abcdefgh https://example.com https://*.example.com https://192.168.1.1");
  assert.ok(!/ \*(?: |$)|https:\/\/\*(?: |$)|http:/.test(sites.framedBy('abcdefgh', ['example.com'])), 'never any site at all, never plain http');
  assert.equal(sites.framedBy('x', Array.from({ length: 300 }, (_, i) => `site${i}.example`)).split(' ').length, 4 + 200, 'a long list is cut, not sent whole');
  assert.ok(['script-src', 'default-src', 'object-src', 'base-uri', 'form-action', 'sandbox', 'require-trusted-types-for', 'upgrade-insecure-requests'].every((rule) => sites.PROTECTS.some((each) => new RegExp('^' + each.replace(/[-]/g, '\\-').replace(/\*/g, '.*') + '$').test(`frame-ancestors 'none'; ${rule} 'self'`))), 'a policy holding any script-safety rule is one EVERY SITE leaves alone');
  assert.ok(!sites.PROTECTS.some((each) => new RegExp('^' + each.replace(/\*/g, '.*') + '$').test("frame-ancestors 'self' https://example.com; report-uri /r")), 'and one that is only about framing is not');
  const themeFrom = new Function(`${/export (function themeFrom[\s\S]*?\n\})/.exec(worker)[1]} return themeFrom;`)();
  const { THEMES } = require('./see-extension-out/lib/ui/themes.js');
  for (const theme of THEMES) assert.deepEqual(themeFrom(ownEye.ownEyeTheme(theme.tokens, theme.scheme)), ownEye.ownEyeTheme(theme.tokens, theme.scheme), `${theme.id} is worn as it is`);
  const good = ownEye.ownEyeTheme(THEMES[0].tokens, 'dark');
  for (const bad of [null, {}, 'x', { ...good, paper: 'red;}*{background:url(x)' }, { ...good, ink: '#fff' }]) assert.equal(themeFrom(bad), null, 'a theme is colours and nothing else');
  const pure = (name) => new Function(`${new RegExp(`export (function ${name}[\\s\\S]*?\\n\\})`).exec(worker)[1]} return ${name};`)();
  const settingsFrom = pure('settingsFrom');
  assert.deepEqual(settingsFrom({ lens: 'reader', wear: false, sites: ['x'] }), { lens: 'reader', wear: false });
  for (const bad of [null, 'x', {}, { lens: 'x', wear: true }, { lens: 'reader', wear: 'yes' }]) assert.equal(settingsFrom(bad), null);
  assert.deepEqual(ownEye.OWN_EYE_LENSES.map(([each]) => each), ['standard', 'reader', 'xray', 'lowfi', 'yours']);
  const newer = pure('newer');
  for (const [one, other, is] of [['0.3.0', '0.2.0', true], ['0.2.0', '0.2.0', false], ['<b>', '0.1', false], ['9', '10', false], ['0.10', '0.9', true]]) assert.equal(newer(one, other), is, one);
  // (2026-11-27) The bookmarks-bar key: the lens file the extension wears and its strip of keys, as one address. (In a real browser, on pages
  // with and without a rule about scripts: scripts/drive-bookmark-key.cjs.)
  const vm = require('node:vm');
  const K = require('./see-extension-out/lib/seeing/bookmark-key.js');
  const strip = fs.readFileSync(path.join(ROOT, 'bookmark', 'strip.js'), 'utf8');
  const keyCode = K.composeBookmarkKey(read('lens.js'), strip);
  assert.equal(keyCode.split(K.BOOKMARK_THEME_SLOT).length, 2, 'one place for the colours');
  assert.deepEqual([...new Set(keyCode.match(/https?:\/\/[^"'`\s]*/g))], ['https://debaser.site'], 'the only address written in it is the site');
  assert.ok(!/document\.cookie|type=["']?password|innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|importScripts|XMLHttpRequest|\bfetch\(|WebSocket|sendBeacon|\bimport\(|localStorage|sessionStorage|indexedDB|createElement\(['"]script/i.test(keyCode), 'the key: no cookies, passwords, markup from words, remote code, storage or requests of its own');
  assert.ok(!/createElement\(['"](img|iframe|link|audio|video|source|object|embed)['"]\)/.test(strip), 'the strip makes nothing that loads');
  for (const theme of THEMES) {
    const address = K.bookmarkAddress(keyCode, ownEye.ownEyeTheme(theme.tokens, theme.scheme));
    assert.ok(address.startsWith('javascript:') && address.length < 60000, `${theme.id}: an address a bookmark holds (Firefox keeps 65,536 characters)`);
    const ran = decodeURIComponent(address.slice('javascript:'.length));
    assert.doesNotThrow(() => new vm.Script(ran), `${theme.id}: it parses`);
    assert.ok(!ran.includes(K.BOOKMARK_THEME_SLOT) && ran.includes(JSON.stringify(theme.tokens.paper)) && !ran.includes('"scheme"'), `${theme.id}: its colours are in it, and nothing else of the theme`);
  }
  const forged = decodeURIComponent(K.bookmarkAddress(keyCode, { ...good, paper: '"});alert(1);({//', ink: 'red;}*{background:url(https://evil.example/)' }).slice('javascript:'.length));
  assert.ok(!forged.includes('alert(1)') && !forged.includes('evil.example') && forged.includes(JSON.stringify(good.accent)), 'a theme is colours and nothing else: the rest never reaches the address');
  // Run as it is, on a page made of the few things it touches: the strip goes on with five lenses, MEDIA and PUT AWAY; a second press takes it off.
  const made = [];
  const node = (tag) => {
    const it = { tag, children: [], attributes: {}, dataset: {}, style: {}, hidden: false, listeners: {}, append: (...more) => it.children.push(...more), replaceChildren: (...more) => (it.children = more), setAttribute: (name, value) => (it.attributes[name] = value), getAttribute: (name) => it.attributes[name] ?? null, addEventListener: (name, hear) => (it.listeners[name] = hear), remove: () => (it.gone = true), attachShadow: () => (it.shadow = Object.assign(node('#shadow'), { adoptedStyleSheets: [] })) };
    made.push(it);
    return it;
  };
  const html_ = node('html');
  const page = { documentElement: html_, adoptedStyleSheets: [], createElement: node, getElementById: (id) => made.find((each) => each.id === id && !each.gone) ?? null, querySelector: () => null, querySelectorAll: () => [], title: 'A page' };
  const world = { document: page, CSSStyleSheet: class { replaceSync(css) { this.css = css; } }, window: { open: () => null }, location: { href: 'https://example.com/a' }, getComputedStyle: () => ({}) };
  const press = () => vm.runInNewContext(decodeURIComponent(K.bookmarkAddress(keyCode, good).slice('javascript:'.length)), world);
  press();
  const host = page.getElementById('debaser-key');
  const keys = made.filter((each) => each.tag === 'button' && !each.gone).map((each) => each.textContent);
  assert.deepEqual(keys, ['[ STANDARD ]', '[ READER ]', '[ X-RAY ]', '[ LOW-FI ]', '[ YOUR THEME ]', '[ MEDIA ]', '[ PUT AWAY ]'], 'its seven keys, in words');
  assert.ok(host !== null && html_.children.includes(host) && host.shadow.adoptedStyleSheets.length === 1 && host.shadow.adoptedStyleSheets[0].css.includes(good.paper), 'its strip is on the page, dressed as a sheet object in the theme');
  assert.ok(!made.some((each) => each.tag === 'style'), 'and no style element, which a page with a rule would refuse and be told of');
  made.find((each) => each.dataset.lens === 'lowfi').listeners.click();
  assert.ok(page.adoptedStyleSheets.length === 1 && page.adoptedStyleSheets[0].css.includes(good.ink), "LOW-FI goes on the page as a sheet object, in the theme's ink");
  press();
  assert.ok(page.getElementById('debaser-key') === null && page.adoptedStyleSheets.length === 0, 'pressed again: put away, and the page as it was');
  console.log(`the extension: no site until it is added, ${sites.NEVER_HOSTS.length + sites.NEVER_NAMES.length} never framed, ${THEMES.length} themes worn`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
