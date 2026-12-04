/*
 * BROWSER, the DEBASER SEEING MACHINE, Phase 1 (SPEC-seeing-machine.md, Luke 2026-11-23): the pure parts of the shell.
 * (scripts/drive-see.cjs drives the page itself in a browser, on every theme.)
 *   npx tsc app/lib/seeing/address.ts app/lib/seeing/tabs.ts app/lib/seeing/frame.ts app/lib/seeing/test-engine.ts app/lib/seeing/time.ts app/lib/seeing/trail.ts app/lib/seeing/search.ts app/lib/seeing/margins.ts app/lib/seeing/sonify.ts app/lib/seeing/together.ts app/lib/seeing/keys.ts app/lib/seeing/refusals.ts app/lib/seeing/took.ts app/lib/seeing/status-line.ts app/lib/seeing/bot-check.ts app/lib/seeing/read-ref.ts app/lib/seeing/pages.ts app/lib/seeing/media.ts app/lib/seeing/ask.ts app/lib/seeing/doors.ts app/lib/seeing/room-keys.ts app/lib/seeing/room-key-limit.ts app/lib/seeing/own-eye.ts app/lib/seeing/browsed.ts app/lib/seeing/memory.ts app/lib/seeing/new-pages.ts app/lib/seeing/known-tab.ts app/lib/seeing/way.ts app/lib/seeing/lenses/registry.ts app/lib/ui/modules.ts --rootDir app --outDir Temp/seeing-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-seeing.cjs
 *
 * - an address: http and https only, no user names or passwords, no control characters, bare names get https, words are refused
 * - an address travels after the `#` and never in the path or the query; a bad one there is nothing
 * - tabs: eight at most, back and forward per tab, a visit forgets what was ahead, closing the last leaves a new one, fifty stops,
 *   stored and read back through one door (junk dropped, a javascript: stop dropped, drafts never stored)
 * - a page's title is plain text: no control or direction-changing characters, cut short
 * - the frame: two, each `allow-scripts` and nothing more; what each may load; our script first; messages read as a stranger's
 * - READER's words and links read 4.5:1 on their paper, on every theme and all four papers; WATCHERS' inks too; STANDARD wears nothing
 * - BROWSER is a module: off until ticked, WIP, and only its engine (the site's own routes) and BILLBOARD fetch anything
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const OUT = './seeing-out/lib/seeing/';
const { readAddress, addressInHash, browserHref, shortName } = require(`${OUT}address.js`);
const T = require(`${OUT}tabs.js`);
const F = require(`${OUT}frame.js`);
const { testEngine } = require(`${OUT}test-engine.js`);
const { lensById, lensOr } = require(`${OUT}lenses/registry.js`);
const { readerColours } = require(`${OUT}lenses/reader.js`);
const { lowFiColours } = require(`${OUT}lenses/lowfi.js`);
const { themeDyes } = require(`${OUT}lenses/dye.js`);
const { PAPERS, TEXT_SIZES, PALETTES, BLOCKS, SETTINGS_AT_FIRST, recipeText, recipeFrom } = require(`${OUT}lenses/lens.js`);
const { dialOf, dialTo } = require(`${OUT}time.js`);
const { readerRef } = require(`${OUT}read-ref.js`);
const { trayOf, trayItemAt, lengthText } = require(`${OUT}media.js`);
const RK = require(`${OUT}room-keys.js`);
const H = require(`${OUT}history.js`);
const { trailOf } = require(`${OUT}trail.js`);
const { askToSee, takeAsked } = require(`${OUT}ask.js`);
const D = require(`${OUT}doors.js`);
const { memoryFrom, siteIn } = require(`${OUT}memory.js`);
const { LENS_NAMES } = require(`${OUT}lenses/names.js`);
const { THEMES } = require('./seeing-out/lib/ui/themes.js');
const { contrastRatio } = require('./seeing-out/lib/ui/colour.js');
const { MODULES, moduleIsOn, NO_CHOICES } = require('./seeing-out/lib/ui/modules.js');

const ROOT = path.join(__dirname, '..');

/* ------------------------------------------------------------------ addresses */
const good = (text, address) => assert.deepEqual(readAddress(text), { ok: true, address }, text);
const bad = (text, why) => {
  const read = readAddress(text);
  assert.equal(read.ok, false, `${JSON.stringify(text)} is refused`);
  if (why) assert.match(read.reason, why);
};
good('example.com', 'https://example.com/');
good('  http://example.com/a?b=1#c ', 'http://example.com/a?b=1#c');
good('HTTPS://EXAMPLE.com', 'https://example.com/');
good('example.com:8080/x', 'https://example.com:8080/x');
// The house's own addresses are said at the box, in the server's words, in any spelling `new URL` turns into them.
for (const inside of ['http://[::1]/', '[2606:4700::1]', '127.0.0.1', 'http://0x7f.1/', 'https://2130706433/', '10.0.0.8:80/x', '192.168.1.1', '172.20.3.4', '169.254.169.254/latest', '100.100.1.1', '0.0.0.0', 'nas.local', 'http://router.home/', 'jellyfin.lan:80', 'box.tail1234.ts.net', 'printer.local./', 'x.home.arpa']) bad(inside, /^NOT A PUBLIC ADDRESS$/);
for (const [typed, address] of [['local.com', 'https://local.com/'], ['home.example.org', 'https://home.example.org/'], ['ts.net.example.com', 'https://ts.net.example.com/']]) good(typed, address);
for (const [typed, address] of [['93.184.216.34', 'https://93.184.216.34/'], ['172.32.0.1', 'https://172.32.0.1/'], ['100.128.0.1', 'https://100.128.0.1/'], ['11.0.0.1', 'https://11.0.0.1/']]) good(typed, address);
good('see:test', 'see:test');
good('SEE:TEST/2', 'see:test/2');
for (const text of ['javascript:alert(1)', 'JavaScript:alert(1)', 'data:text/html,x', 'file:///c:/', 'ftp://example.com', 'blob:https://example.com/x', 'mailto:a@example.com', 'view-source:https://example.com', 'about:blank']) bad(text, /ONLY HTTP/);
for (const text of ['https://user@example.com', 'https://user:pass@example.com', 'http://debaser.site@evil.example']) bad(text, /NAME OR PASSWORD/);
for (const text of ['', '   ', 'hello', 'two words', 'java\nscript:alert(1)', 'https://', 'see:<script>', 'localhost:3000', 'https://exa mple.com', `https://example.com/${'a'.repeat(2000)}`]) bad(text);
assert.equal(shortName('https://www.example.com/a'), 'example.com');

const href = browserHref('https://example.com/a?b=c&d#e');
assert.equal(href, '/browser#see=https%3A%2F%2Fexample.com%2Fa%3Fb%3Dc%26d%23e');
assert.equal(href.split('#')[0], '/browser', 'nothing of the address before the #');
assert.equal(addressInHash(href.slice(href.indexOf('#'))), 'https://example.com/a?b=c&d#e');
assert.equal(browserHref(null), '/browser');
for (const hash of ['', '#', '#see=', '#see=%', '#see=javascript%3Aalert(1)', '#other=https%3A%2F%2Fexample.com', '#see=hello']) assert.equal(addressInHash(hash), null, hash);

/* ------------------------------------------------------------------ tabs */
let s = T.freshTabs('a');
assert.equal(T.tabName(T.frontTab(s)), 'NEW TAB');
assert.ok(!T.canGoBack(T.frontTab(s)) && !T.canGoForward(T.frontTab(s)));
s = T.visit(s, 'a', 'https://one.example/');
s = T.visit(s, 'a', 'https://two.example/');
s = T.visit(s, 'a', 'https://three.example/');
assert.equal(T.visit(s, 'a', 'https://three.example/'), s, 'the page it is at is not written twice');
s = T.step(s, 'a', -1);
s = T.step(s, 'a', -1);
assert.equal(T.stopOf(T.frontTab(s)).address, 'https://one.example/');
assert.equal(T.step(s, 'a', -1), s, 'no further back');
s = T.step(s, 'a', 1);
s = T.visit(s, 'a', 'https://four.example/');
assert.deepEqual(T.frontTab(s).stops.map((stop) => stop.address), ['https://one.example/', 'https://two.example/', 'https://four.example/'], 'what was ahead is forgotten');
assert.ok(!T.canGoForward(T.frontTab(s)));
s = T.withTitle(s, 'a', 'https://four.example/', '  Four\u202e\n\u0007 pages ');
assert.equal(T.tabName(T.frontTab(s)), 'Four pages');
assert.equal(T.withTitle(s, 'a', 'https://one.example/', 'late'), s, 'a title that comes after the tab moved on is dropped');
assert.equal(T.cleanTitle('\u0000 '), null);
assert.equal(T.cleanTitle('x'.repeat(500)).length, 80);
assert.equal(T.cleanTitle('<b>hi</b>'), '<b>hi</b>', 'words, never markup: it is drawn as text');
for (let i = 0; i < 70; i += 1) s = T.visit(s, 'a', `https://example.com/${i}`);
assert.equal(T.frontTab(s).stops.length, T.STOPS_MOST);
assert.equal(T.stopOf(T.frontTab(s)).address, 'https://example.com/69');

let many = T.freshTabs('t0');
for (let i = 1; i < 12; i += 1) many = T.addTab(many, `t${i}`);
assert.equal(many.tabs.length, 8, 'eight at most');
assert.equal(many.front, 't7');
many = T.closeTab(many, 't7', 'x');
assert.equal(many.front, 't6', 'the last one closed: the one to its left');
many = T.closeTab(T.showTab(many, 't2'), 't2', 'x');
assert.equal(many.front, 't3', 'closed: the one to its right');
assert.equal(T.closeTab(many, 't0', 'x').front, 't3', 'closing one behind leaves the front alone');
assert.deepEqual(T.closeTab(T.freshTabs('a'), 'a', 'b'), T.freshTabs('b'), 'closing the last leaves a new tab');

const kept = T.withDraft(T.withLens(s, 'a', 'reader'), 'a', 'https://brought.example/');
const back = T.tabsFromStored(T.storedTabs(kept));
assert.equal(T.frontTab(back).draft, null, 'a draft is never stored');
assert.equal(T.frontTab(back).lens, 'reader');
assert.deepEqual(T.stopOf(T.frontTab(back)), T.stopOf(T.frontTab(s)));
for (const raw of [null, '', '{', '7', '{}', '{"tabs":[]}', '{"tabs":[{"id":"<x>","stops":[]}]}']) assert.equal(T.tabsFromStored(raw), null, String(raw));
const odd = T.tabsFromStored(JSON.stringify({ front: 'gone', tabs: [{ id: 'a', at: 2, lens: 'evil', stops: [{ address: 'https://one.example/' }, { address: 'javascript:alert(1)' }, { address: 'https://two.example/', title: 5 }] }, { id: 'a', stops: [] }] }));
assert.equal(odd.tabs.length, 1, 'a second tab of the same id is dropped');
assert.equal(odd.front, 'a');
assert.deepEqual(T.frontTab(odd).stops.map((stop) => stop.address), ['https://one.example/', 'https://two.example/']);
assert.equal(T.stopOf(T.frontTab(odd)).address, 'https://two.example/');
assert.equal(T.frontTab(odd).lens, 'standard');
assert.equal(T.tabsFromStored(JSON.stringify({ tabs: Array.from({ length: 20 }, (_, i) => ({ id: `t${i}`, stops: [] })) })).tabs.length, 8);

/* ------------------------------------------------------------------ the frame */
assert.equal(F.FRAME_SANDBOX, 'allow-scripts', 'the frame may run scripts and nothing else: never allow-same-origin, popups, top navigation or downloads');
const ASSETS = 'https://see.example.org/api/see/asset/';
const asked = (more = {}) => ({ html: '<p>hello</p>', address: 'https://page.example.org/a', nonce: 'NONCE', siteOrigin: 'https://debaser.site', assets: ASSETS, scripts: true, ...more });
const policyOf = (more) => Object.fromEntries(F.framePolicy(asked(more)).split('; ').map((line) => [line.split(' ')[0], line.split(' ').slice(1).join(' ')]));
for (const scripts of [true, false]) {
  const policy = policyOf({ scripts });
  for (const name of ['default-src', 'connect-src', 'media-src', 'worker-src', 'frame-src', 'object-src', 'base-uri', 'form-action']) assert.equal(policy[name], "'none'", `${name} is nothing`);
  assert.equal(policy.webrtc, "'block'");
  assert.equal(policy['img-src'], `${ASSETS} data: blob:`);
  assert.equal(policy['script-src'], scripts ? `${ASSETS} 'unsafe-inline' 'unsafe-eval' data: blob:` : "'nonce-NONCE'", scripts ? 'scripts from our signed files and the page itself' : 'scripts off: ours alone');
}
for (const assets of ['https://evil.example', 'https://a.example/api/see/asset/; img-src *', "https://a.example/api/see/asset/ 'self'", '*', 'https:']) assert.equal(F.framePolicy(asked({ assets })), F.framePolicy(asked({ assets: null })), `no place but a plain one: ${assets}`);
const inner = F.pageDocument(asked());
assert.ok(inner.indexOf('Content-Security-Policy') < inner.indexOf('<script') && inner.indexOf('<script') < inner.indexOf('<p>hello'), 'the policy, then our script, then the page');
assert.equal((inner.match(/<script/g) ?? []).length, 1);
assert.ok(inner.includes('"site":"https://debaser.site"'), 'its messages go to the site alone');
for (const address of ['https://x.example/</script><script>', 'https://x.example/"onload="']) assert.equal((F.pageDocument(asked({ address })).match(/<\/?script/g) ?? []).length, 2, 'nothing written into our script can close it');
const outer = F.frameDocument(asked({ html: '"></iframe><script>evil()</script>' }));
assert.equal((outer.match(/<script/g) ?? []).length, 0, "the outer frame has no script, and the page can't write one into it");
assert.equal((outer.match(/<iframe/g) ?? []).length, 1);
assert.match(outer, /<iframe sandbox="allow-scripts" /, 'the inner frame is held as the outer is');
assert.match(F.OUTER_POLICY, /frame-src 'none'/, 'and can be taken nowhere');
const { HOOK } = require(`${OUT}hook.js`);
assert.ok(!/<\//.test(HOOK), 'our script holds nothing that could close its element');
new Function(`return ${HOOK}`);
const viewport = fs.readFileSync(path.join(ROOT, 'app/components/seeing/SeeingViewport.tsx'), 'utf8');
assert.match(viewport, /sandbox=\{FRAME_SANDBOX\}/);
assert.match(viewport, /if \(from === null \|\| event\.source !== from\) return;\s*\n\s*const message = readFrameMessage/, 'only the page in front is heard, and before its words are read');
for (const data of [null, 5, 'ready', [], {}, { see: 'go' }, { see: 'open' }, { see: 'open', address: 5 }, { see: 'open', address: '' }, { see: 'open', address: 'x'.repeat(5000) }, { see: 'ask', id: 'x', address: 'a' }, { see: 'ask', id: 1.5, address: 'a' }, { see: 'ask', id: 1 }, { see: 'seal', id: 1, files: 'x' }, { see: 'seal', id: 1, files: [{ address: 5, kind: 'picture' }] }, { see: 'seal', id: 1, files: Array(51).fill({ address: 'a', kind: 'picture' }) }, { see: 'art', index: -1 }, { see: 'art', index: 1e9 }, { see: 'restricted', count: 'x' }, { see: 'dress', css: 'x' }, { see: 'answer', id: 1 }]) assert.equal(F.readFrameMessage(data), null, JSON.stringify(data)?.slice(0, 60));
assert.deepEqual(F.readFrameMessage({ see: 'open', address: 'https://a.example/', newTab: 'yes', extra: 1 }), { see: 'open', address: 'https://a.example/', newTab: false });
assert.deepEqual(F.readFrameMessage({ see: 'ready', css: 'x' }), { see: 'ready', ads: false });

/* ------------------------------------------------------------------ lenses, on every theme */
assert.deepEqual(LENS_NAMES.filter((lens) => lensById(lens.id) !== null).map((lens) => lens.id), LENS_NAMES.map((lens) => lens.id), 'every lens is built (Phase 3)');
assert.equal(lensOr('nonsense').id, 'standard', 'a lens that is not built draws STANDARD');
assert.ok(THEMES.length >= 18);
let pairs = 0;
const reads = (ink, surface, what) => {
  pairs += 1;
  assert.ok(contrastRatio(ink, surface) >= 4.5, `${what}: ${contrastRatio(ink, surface).toFixed(2)}`);
};
for (const theme of THEMES) {
  for (const paper of PAPERS) {
    const colours = readerColours(theme.tokens, paper);
    for (const ink of ['ink', 'link', 'quiet']) reads(colours[ink], colours.paper, `${theme.id} READER ${paper} ${ink}`);
    for (const size of TEXT_SIZES) {
      const look = { tokens: theme.tokens, scheme: theme.scheme, face: 'monospace', settings: { ...SETTINGS_AT_FIRST, reader: { paper, size } } };
      const css = lensById('reader').css(look);
      for (const colour of [colours.paper, colours.ink, colours.link]) assert.ok(css.includes(colour), `${theme.id} ${paper}: ${colour} is in the stylesheet`);
      assert.ok(!/undefined|NaN|url\(|@import|expression/.test(css), css);
      assert.equal(lensById('standard').css(look), '', 'STANDARD wears nothing');
    }
  }
  const t = theme.tokens;
  const settings = (more) => ({ tokens: t, scheme: theme.scheme, face: 'monospace', settings: { ...SETTINGS_AT_FIRST, ...more } });
  for (const palette of PALETTES) {
    const colours = lowFiColours(t, palette);
    reads(colours.ink, colours.paper, `${theme.id} LOW-FI ${palette}`);
    reads(colours.link, colours.paper, `${theme.id} LOW-FI ${palette} link`);
    const css = lensById('lowfi').css(settings({ palette }));
    assert.match(css, /@media \(prefers-reduced-motion:no-preference\)\{[^}]*steps\(/, 'its lines move in steps, and only for those who want motion');
    assert.ok(!/ease|cubic-bezier|linear infinite/.test(css));
  }
  // DYE's dyes hold a pair that reads on every one of them, so words can always be made to.
  const dyes = themeDyes(t);
  for (const ground of dyes) assert.ok(dyes.some((ink) => contrastRatio(ink, ground) >= 4.5), `${theme.id} DYE: something reads on ${ground}`);
  reads(t.ink, t.paper, `${theme.id} GLASS`);
  reads(t['accent-ink'], t.paper, `${theme.id} GLASS link`);
  for (const { id } of BLOCKS) for (const lens of ['xray', 'lowfi', 'dye', 'glass', 'custom']) assert.ok(!/undefined|NaN|url\(|@import/.test(lensById(lens).css(settings({ recipe: [id] }))), `${lens} ${id}`);
  reads(t.ink, t.paper, `${theme.id} WATCHERS`);
  reads(t['ink-quiet'], t.paper, `${theme.id} WATCHERS host`);
  reads(t['ink-bar'], t['bubble-pale'], `${theme.id} refused chip`);
  reads(t.paper, t.ink, `${theme.id} the tab in front`);
  reads(t['accent-ink'], t.paper, `${theme.id} keys`);
}

/* ------------------------------------------------------------------ Phase 3's own */
assert.deepEqual(recipeFrom(recipeText(['words', 'mono'])), ['words', 'mono']);
assert.deepEqual(recipeFrom(' see:MONO+nonsense+words '), ['words', 'mono'], 'in the blocks\' own order, and nothing that is not one');
for (const text of ['', 'words', 'SEE:<b>', 'SEE:{}', 'SEE:words;x']) assert.equal(recipeFrom(text), null, text);
assert.deepEqual(dialOf('https://web.archive.org/web/20040701000000if_/http://example.com/a'), { address: 'http://example.com/a', year: 2004 });
assert.deepEqual(dialOf('https://web.archive.org/web/2011/https:/example.com/'), { address: 'https://example.com/', year: 2011 });
assert.deepEqual(dialOf('https://example.com/'), { address: 'https://example.com/', year: null });
/* ------------------------------------------------------------------ a book seen, read in the site's own reader */
for (const [address, ref] of [
  ['https://openlibrary.org/works/OL45804W/Fantastic_Mr_Fox', 'books:OL45804W'],
  ['https://www.openlibrary.org/works/OL1W', 'books:OL1W'],
  ['https://archive.org/stream/alice00carr/alice00carr_djvu.txt', 'internet_archive:alice00carr'],
  ['https://archive.org/download/alice00carr/alice00carr.pdf', 'internet_archive:alice00carr'],
  ['http://archive.org/download/a.b-c_d/x/A.EPUB', 'internet_archive:a.b-c_d'],
  ['https://archive.org/details/alice00carr', null],
  ['https://archive.org/download/film01/film01.mp4', null],
  ['https://archive.org/download/alice00carr.pdf', null],
  ['https://openlibrary.org/books/OL7353617M', null],
  ['https://openlibrary.org/works/OL0W', null],
  ['https://openlibrary.org.evil.org/works/OL1W', null],
  ['https://evil.org/download/x/y.pdf', null],
  ['https://archive.org/stream/..%2F..%2Fx', null],
  ['javascript:alert(1)', null],
  ['not an address', null],
]) assert.equal(readerRef(address), ref, address);
// An item's own page is a book only when the page drawn says so.
const TEXTS_META = '<head><meta property="mediatype" content="texts"></head>';
assert.equal(readerRef('https://archive.org/details/alice00carr', TEXTS_META), 'internet_archive:alice00carr');
assert.equal(readerRef('https://archive.org/details/alice00carr', "<meta content='texts' property='mediatype'/>"), 'internet_archive:alice00carr');
assert.equal(readerRef('https://archive.org/details/film01', '<meta property="mediatype" content="movies">'), null);
assert.equal(readerRef('https://archive.org/details/film01', '<a mediatype="texts">'), null);
assert.equal(readerRef('https://archive.org/details/film01', '<meta property="mediatype" content="textsx">'), null);
assert.equal(readerRef('https://evil.org/details/alice00carr', TEXTS_META), null);
assert.equal(readerRef('https://archive.org/details/..%2Fx', TEXTS_META), null);
assert.equal(dialTo('https://web.archive.org/web/2004if_/http://example.com/', 1999), 'https://web.archive.org/web/19990701000000if_/http://example.com/');
assert.equal(dialTo('https://web.archive.org/web/2004if_/http://example.com/', null), 'http://example.com/');
for (const selector of ['#a', 'div:nth-of-type(2)', 'body:nth-of-type(1) > div:nth-of-type(2) > my-tag:nth-of-type(10)', '#a > p:nth-of-type(1)']) assert.ok(F.isSelector(selector), selector);
// An address's #part: a plain id only, brought into sight once drawn.
assert.deepEqual(['https://a.com/p#end', 'https://a.com/p#Part-2_b', 'https://a.com/p', 'https://a.com/p#', 'https://a.com/p#a%20b', 'https://a.com/p#%E0%A4%A', 'https://a.com/#x{}*', 'https://a.com/#2nd', null].map(F.partOf), ['#end', '#Part-2_b', null, null, null, null, null, null, null]);
for (const selector of ['', '*', 'a{}', '#a{} *', 'div', '#a, #b', '#a]', 'x:nth-of-type(1){background:url(x)}', '#a > *', '@import', 'a:hover', '/**/', '#a\n', `#${'a'.repeat(600)}`]) assert.ok(!F.isSelector(selector), JSON.stringify(selector));
assert.deepEqual(F.readFrameMessage({ see: 'erase', selector: '#a' }), { see: 'erase', selector: '#a' });
for (const data of [{ see: 'erase', selector: '*{}' }, { see: 'erase' }, { see: 'pointer', x: 'a', y: 1 }, { see: 'pointer', x: Infinity, y: 1 }, { see: 'scroll', x: 1, y: 1 }, { see: 'point' }, { see: 'point', path: Array(20).fill('x') }]) assert.equal(F.readFrameMessage(data), null, JSON.stringify(data));
const told = F.readFrameMessage({ see: 'point', path: ['x'.repeat(500), 5], kind: {}, size: 'x'.repeat(500), words: 'w'.repeat(5000), inside: -1 });
assert.ok(told.point.path[0].length === 60 && told.point.path[1] === '' && told.point.kind === '' && told.point.words.length === 160 && told.point.inside === 0);
const counted = F.readFrameMessage({ see: 'census', counts: { words: 5, scripts: 'x' }, rows: [...Array(300).fill({ depth: 99, name: 'x'.repeat(99), inside: 1 }), 7] });
assert.ok(counted.census.rows.length === 160 && counted.census.rows[0].depth === 6 && counted.census.rows[0].name.length === 60 && counted.census.counts.scripts === 0 && counted.census.counts.words === 5);
// A row's place goes into a stylesheet when it is lit (decision 45): only the one shape our script makes is kept.
const placed = F.readFrameMessage({ see: 'census', counts: {}, rows: [{ depth: 0, name: 'main', inside: 1, at: 'body:nth-of-type(1) > main:nth-of-type(1)' }, { depth: 0, name: 'x', inside: 0, at: 'main{} *{background:url(https://x.org/)}' }, { depth: 0, name: 'y', inside: 0, at: 7 }, { depth: 0, name: 'z', inside: 0 }] });
assert.deepEqual(placed.census.rows.map((row) => row.at), ['body:nth-of-type(1) > main:nth-of-type(1)', null, null, null]);
const kept3 = memoryFrom({ 'example.com': 'reader', 'bad site': 'reader', 'x.org': 'evil' }, { 'example.com': ['#a', '*{}', 5], 'y.org': 'x' }, [{ address: 'https://example.com/', title: 'A\u202eB' }, { address: 'javascript:alert(1)', title: 'x' }, 5]);
assert.deepEqual(kept3, { lenses: { 'example.com': 'reader' }, erased: { 'example.com': ['#a'] }, good: [{ address: 'https://example.com/', title: 'A B' }] });
assert.deepEqual(memoryFrom(null, 'x', { a: 1 }), { lenses: {}, erased: {}, good: [] });
assert.equal(siteIn('https://web.archive.org/web/19990701000000if_/http://foo.example.com/a'), 'foo.example.com', 'an old copy is its own site');
assert.equal(siteIn('javascript:x'), null);
// New pages open in your theme (Luke, 2026-11-28: "Every new page (Recommended)", "Everybody, with a switch (Recommended)"); games, BROWSER's own pages and the switch say STANDARD.
{
  const { lensForPage, playsHere } = require(`${OUT}new-pages.js`);
  assert.equal(lensForPage('https://example.com/a', 'theme'), 'dye', 'a page from the web opens in your theme');
  assert.equal(lensForPage('https://example.com/a', 'standard'), 'standard', 'unless switched off');
  assert.equal(lensForPage('https://openfront.io/', 'theme'), 'standard', 'a game opens as its makers made it');
  assert.equal(lensForPage('https://www.openfront.io/game/x', 'theme'), 'standard', 'every name under it too');
  assert.equal(lensForPage('https://notopenfront.io/', 'theme'), 'dye', 'but not a name that only ends the same');
  assert.equal(lensForPage('see:test', 'theme'), 'standard', "BROWSER's own pages wear your theme already");
  assert.ok(playsHere('https://openfront.io/') && !playsHere(null) && !playsHere('javascript:openfront.io'));
}
// The ways of seeing are one choice (Luke, 2026-11-28: "always automatically using the best option with it still being selectable in every
// case"; SPEC decision 79): AUTOMATIC takes the best rung that can show the page, a hand pick wins where it can, and why is always said.
{
  const W = require(`${OUT}way.js`);
  const page = 'https://example.com/a';
  const ask = (more = {}) => ({ extension: 'current', version: '0.8.2', has: true, signIn: false, known: false, houseShut: false, picked: null, ...more });
  const is = (got, way, why, what) => assert.deepEqual(got, { way, why }, what);
  assert.ok(W.versionAtLeast('0.9.0', '0.9.0') && W.versionAtLeast('0.10.0', '0.9.0') && W.versionAtLeast('1.0', '0.9.0'));
  assert.ok(!W.versionAtLeast('0.8.2', '0.9.0') && !W.versionAtLeast(null, '0.9.0') && !W.versionAtLeast('0.9.0-beta', '0.9.0'));
  // AUTOMATIC, every row
  // (Luke, 2026-11-29: "by defauly it needs to open "inside debaser"", decision 83: INSIDE DEBASER first, REAL PAGE where it can't.)
  is(W.wayFor(page, ask({ version: '0.9.0' })), 'inside', 'best', 'the newest extension still shows the page inside DEBASER first');
  is(W.wayFor(page, ask({ version: '0.9.1', known: true })), 'real', 'best', 'a site that stops itself inside another: the real page, where the extension has it');
  is(W.wayFor(page, ask({ version: '0.9.1', signIn: true })), 'real', 'best', 'a sign-in page with the newest extension: the real page (no bar on it), never inside');
  is(W.wayFor(page, ask()), 'inside', 'best', 'an extension too old for the real page shows it inside DEBASER');
  is(W.wayFor(page, ask({ has: null })), 'inside', 'best', 'not said yet: inside, where the frame asks');
  is(W.wayFor(page, ask({ has: false })), 'tab', 'add', 'a site not added yet: the tab key and ADD');
  is(W.wayFor(page, ask({ version: '0.9.0', has: false })), 'tab', 'add', 'the same with the newest extension');
  for (const extension of ['asking', 'unable', 'missing', 'old']) {
    is(W.wayFor(page, ask({ extension })), 'house', 'no-extension', `no working extension (${extension}): the house, where it can be had`);
    is(W.wayFor(page, ask({ extension, houseShut: true })), 'tab', 'no-extension', `no working extension (${extension}) and the house shut: a tab`);
  }
  is(W.wayFor(page, ask({ known: true })), 'tab', 'known', 'a site that stops itself inside another: a tab');
  is(W.wayFor(page, ask({ known: true, extension: 'missing' })), 'house', 'no-extension', 'the house shows it without the extension');
  is(W.wayFor(page, ask({ signIn: true })), 'tab', 'sign-in', 'a sign-in page: a tab');
  is(W.wayFor(page, ask({ signIn: true, extension: 'missing' })), 'tab', 'sign-in', 'a sign-in page without the extension: a tab, never the house');
  is(W.wayFor('see:test', ask()), 'house', 'own-page', "BROWSER's own pages are the house's");
  is(W.wayFor('see:test', ask({ picked: 'tab' })), 'house', 'own-page', 'whatever was picked');
  // the never-list (sign-in, bank, payment) is only ever REAL PAGE or PLAIN TAB, picked or not
  for (const picked of [null, 'auto', 'real', 'inside', 'tab', 'house']) {
    for (const version of ['0.8.2', '0.9.0']) {
      const got = W.wayFor(page, ask({ signIn: true, picked, version }));
      assert.ok(got.way === 'real' || got.way === 'tab', `a sign-in page never inside or from the house (${picked}, ${version})`);
    }
  }
  // the house is taken by itself only where no extension can show the page, and never for an account it is shut to
  const extensions = ['asking', 'unable', 'missing', 'old', 'current'];
  for (const extension of extensions) for (const has of [true, false, null]) for (const known of [true, false]) for (const version of [null, '0.8.2', '0.9.0']) {
    if (extension === 'current') assert.notEqual(W.wayFor(page, ask({ extension, has, known, version })).way, 'house', `automatic not the house with the extension in (${has} ${known} ${version})`);
    for (const picked of [null, 'real', 'inside', 'tab', 'house']) assert.notEqual(W.wayFor(page, ask({ extension, has, known, version, houseShut: true, picked })).way, 'house', `never a shut house (${extension} ${picked})`);
  }
  // a hand pick wins wherever its rung can show the page
  is(W.wayFor(page, ask({ picked: 'house' })), 'house', 'picked', 'FROM THE HOUSE by hand');
  is(W.wayFor(page, ask({ picked: 'tab' })), 'tab', 'picked', 'PLAIN TAB by hand');
  is(W.wayFor(page, ask({ picked: 'inside', version: '0.9.0' })), 'inside', 'picked', 'INSIDE DEBASER by hand over the real page');
  is(W.wayFor(page, ask({ picked: 'house', extension: 'missing' })), 'house', 'picked', 'the house needs no extension');
  is(W.wayFor(page, ask({ picked: 'auto', version: '0.9.0' })), 'inside', 'best', 'AUTOMATIC is no pick');
  is(W.wayFor(page, ask({ picked: 'real', version: '0.9.0' })), 'real', 'picked', 'REAL PAGE by hand with the newest extension');
  // where it can't, what AUTOMATIC takes, and why the pick couldn't be had
  is(W.wayFor(page, ask({ picked: 'real' })), 'inside', 'needs-update', 'REAL PAGE picked with 0.8.2: inside, and why');
  is(W.wayFor(page, ask({ picked: 'real', extension: 'missing' })), 'house', 'no-extension', 'REAL PAGE picked with none: the house, and why');
  is(W.wayFor(page, ask({ picked: 'real', extension: 'missing', houseShut: true })), 'tab', 'no-extension', 'and with the house shut: a tab');
  is(W.wayFor(page, ask({ picked: 'inside', known: true })), 'tab', 'known', 'INSIDE picked for a site that stops it: a tab');
  is(W.wayFor(page, ask({ picked: 'house', houseShut: true })), 'inside', 'house-shut', 'a shut house: the best that can, and why');
  is(W.wayFor(page, ask({ picked: 'house', houseShut: true, extension: 'missing' })), 'tab', 'house-shut', 'a shut house and no extension: a tab, and why');
  is(W.wayFor(page, ask({ picked: 'house', signIn: true })), 'tab', 'sign-in', 'FROM THE HOUSE picked on a sign-in page: a tab');
  // each rung tried once, in order: every answer is a rung that can show the page, or PLAIN TAB
  for (const picked of [null, 'real', 'inside', 'tab', 'house']) for (const extension of extensions) for (const signIn of [true, false]) {
    const one = ask({ picked, extension, signIn, version: '0.9.0' });
    const got = W.wayFor(page, one);
    assert.ok(got.way === 'tab' || W.wayCan(got.way, one) === null, `never a rung that can't show the page (${picked} ${extension} ${signIn})`);
  }
  // what is kept: a pick per site, junk dropped, the old eye switch read once
  assert.deepEqual(W.wayMemoryFrom({ every: 'house', sites: { 'example.com': 'tab', 'bad site': 'tab', 'x.org': 'evil' } }, null), { every: 'house', sites: { 'example.com': 'tab' }, houseShut: false });
  assert.deepEqual(W.wayMemoryFrom(null, 'server'), { every: 'house', sites: {}, houseShut: false }, 'SERVER EYE chosen before is FROM THE HOUSE');
  assert.deepEqual(W.wayMemoryFrom(null, 'own'), { every: null, sites: {}, houseShut: false }, 'OWN EYE chosen before is AUTOMATIC');
  assert.deepEqual(W.wayMemoryFrom({ sites: [] }, 'server'), { every: null, sites: {}, houseShut: false }, 'once the way is kept, the old switch is not read again');
  assert.deepEqual(W.wayMemoryFrom('x', null), { every: null, sites: {}, houseShut: false });
}
// The lens tools run in the page's window: what they hold of the browser's own is called without asking it.
assert.ok(!/plain\w+\.(?:set|get)\.(?:call|apply)/.test(HOOK), 'nothing captured is called by way of something the page could put in its place');

/* ------------------------------------------------------------------ Phase 4: the tray and SEE */
const found = (address, from = 'link', title = '', seconds = null) => ({ address, title, from, seconds });
const tray = trayOf([found('https://youtu.be/aqz-KE-bpKQ', 'player', 'Bunny', 635), found('https://www.youtube.com/watch?v=aqz-KE-bpKQ'), found('https://media.example.org/a.mp4', 'video', 'A'), found('http://media.example.org/b.mp4', 'video'), found('https://x.example.org/embed/1', 'player'), found('https://x.example.org/watch/1', 'declared', 'Film'), found('https://x.example.org/a.m3u8', 'video'), found('nonsense', 'video'), found('javascript:alert(1)', 'video')]);
assert.deepEqual(tray.map((item) => [item.rung, item.kind, item.title]), [[1, 'YOUTUBE', 'Bunny'], [2, 'VIDEO', 'A'], [2, 'STREAM', 'x.example.org'], [5, 'VIDEO', 'media.example.org'], [5, 'VIDEO', 'Film']], 'one of each, the best rung first, and a frame nobody called media left out');
assert.ok(tray.every((item) => item.rung === 5 ? item.reason.length > 0 && !('link' in item) : item.link.url.startsWith('https://')), 'what can go to the Room has a link, what cannot says why');
assert.deepEqual([lengthText(59), lengthText(61.4), lengthText(3723)], ['0:59', '1:01', '1:02:03']);
// SPEC-browser-hooked-in.md stage 1: YouTube's own still first, else the page's own picture (signed, or https), else none.
const pictured = trayOf([
  found('https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'link', 'Bunny'),
  { ...found('https://www.youtube.com/watch?v=YE7VzlLtp-4', 'link', 'Housed'), picture: '/api/see/asset/picture-1' },
  { ...found('https://www.youtube.com/watch?v=eRsGyueVLvQ', 'link', 'Housed, none'), picture: null },
  { ...found('https://media.example.org/a.mp4', 'video', 'A'), picture: '/api/see/asset/picture-2' },
  { ...found('https://media.example.org/b.mp4', 'video', 'B'), picture: 'javascript:alert(1)' },
  { ...found('https://media.example.org/c.mp4', 'video', 'C'), picture: 'http://media.example.org/c.jpg' },
  found('https://x.example.org/watch/1', 'declared', 'Film'),
]);
assert.deepEqual(
  pictured.map((item) => [item.title, item.picture]),
  [['Bunny', 'https://i.ytimg.com/vi/aqz-KE-bpKQ/mqdefault.jpg'], ['Housed', '/api/see/asset/picture-1'], ['Housed, none', null], ['A', '/api/see/asset/picture-2'], ['B', null], ['C', null], ['Film', null]],
  'the platform\'s still only for a find from the reader\'s own browser; one through the house keeps the house\'s picture or none; nothing that is not https or signed',
);
assert.ok(tray.every((item) => 'picture' in item), 'every find says whether it has a picture');
assert.deepEqual(F.readFrameMessage({ see: 'media', media: [{ address: 'https://a.example/x.mp4', title: 'T'.repeat(500), from: 'evil', seconds: -5 }, { address: 'javascript:x' }, 5] }), { see: 'media', media: [{ address: 'https://a.example/x.mp4', title: 'T'.repeat(160), from: 'video', seconds: null, picture: null }] });
assert.equal(F.readFrameMessage({ see: 'media' }), null);
askToSee('https://example.com/');
assert.equal(takeAsked(), 'https://example.com/');
assert.equal(takeAsked(), null, 'once');

// SPEC-browser-hooked-in.md stage 2: the doors. mediaOnPage is what BROWSER's page last told it, the same object until it changes,
// heard only on a real change, and nothing once BROWSER closes; openInside opens only an http(s) address, as a press.
{
  assert.deepEqual(D.mediaOnPage(), { page: null, items: [] }, 'nothing before BROWSER says anything');
  assert.deepEqual(D.mediaOnPageOnServer(), { page: null, items: [] });
  let heard = 0;
  const stop = D.subscribeToMediaOnPage(() => (heard += 1));
  D.tellMediaOnPage('https://a.example/page', pictured);
  const first = D.mediaOnPage();
  assert.equal(first.page, 'https://a.example/page');
  assert.deepEqual(first.items.map((item) => [item.title, item.picture]), pictured.map((item) => [item.title, item.picture]), "the tray's finds, in its order, with their pictures");
  assert.equal(heard, 1);
  D.tellMediaOnPage('https://a.example/page', pictured.map((item) => ({ ...item })));
  assert.equal(heard, 1, 'the same finds again is no change');
  assert.equal(D.mediaOnPage(), first, 'the same object until it changes (useSyncExternalStore)');
  D.tellMediaOnPage('https://a.example/page', pictured.slice(1));
  assert.equal(heard, 2, 'a find gone is a change');
  D.tellMediaOnPage('https://b.example/', pictured.slice(1));
  assert.equal(heard, 3, 'another page is a change');
  D.tellMediaOnPage(null, pictured);
  assert.deepEqual(D.mediaOnPage(), { page: null, items: [] }, 'BROWSER closed: nothing, whatever else was said');
  assert.equal(heard, 4);
  stop();
  D.tellMediaOnPage('https://c.example/', pictured);
  assert.equal(heard, 4, 'a listener that stopped hears nothing');
  D.tellMediaOnPage(null, []);

  const went = [];
  assert.equal(D.openInside('https://example.com/a?b=1', (href) => went.push(href)), true);
  assert.deepEqual(went, [browserHref('https://example.com/a?b=1')], "BROWSER's own address for it");
  assert.equal(takeAsked(), 'https://example.com/a?b=1', 'as a press here: it opens at once, no GO');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'see:kept/abc', 'two words', '', 'file:///c:/x']) {
    assert.equal(D.openInside(bad, (href) => went.push(href)), false, `refused: ${bad}`);
  }
  assert.equal(went.length, 1, 'nothing refused was opened');
  assert.equal(takeAsked(), null, 'nothing refused was asked for');
}

// SPEC-browser-hooked-in.md stage 3: the + ROOM key in the page. Its message carries only a web address; the site sends only a find its
// tray already holds (the player's own address and its watch address are one find), never one the Room can not have; and a site's keys
// can be taken away, www and case aside.
{
  assert.deepEqual(F.readFrameMessage({ see: 'room-key', address: 'https://www.youtube.com/embed/aqz-KE-bpKQ', extra: 1 }), { see: 'room-key', address: 'https://www.youtube.com/embed/aqz-KE-bpKQ' });
  for (const data of [{ see: 'room-key' }, { see: 'room-key', address: 5 }, { see: 'room-key', address: '' }, { see: 'room-key', address: 'javascript:alert(1)' }, { see: 'room-key', address: 'data:video/mp4,x' }, { see: 'room-key', address: `https://a.example/${'x'.repeat(5000)}` }, { see: 'room-said', address: 'https://a.example/', words: 'x', fault: false }]) {
    assert.equal(F.readFrameMessage(data), null, JSON.stringify(data).slice(0, 60));
  }
  assert.equal(trayItemAt(tray, 'https://www.youtube.com/embed/aqz-KE-bpKQ')?.title, 'Bunny', "a page's player is the tray's find for the same video");
  assert.equal(trayItemAt(tray, 'https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=5')?.title, 'Bunny');
  assert.equal(trayItemAt(tray, 'https://media.example.org/a.mp4')?.title, 'A');
  assert.equal(trayItemAt(tray, 'https://www.youtube.com/embed/YE7VzlLtp-4'), null, 'a player the tray does not hold is not sent');
  assert.equal(trayItemAt(tray, 'http://media.example.org/b.mp4'), null, 'nor one the Room can not have');
  assert.equal(trayItemAt(tray, 'nonsense'), null);
  assert.equal(trayItemAt([], 'https://media.example.org/a.mp4'), null);

  assert.equal(RK.roomKeySite('WWW.Example.COM'), 'example.com');
  assert.equal(RK.hostOfAddress('https://www.example.com/a?b'), 'www.example.com');
  for (const bad of ['see:kept/abc', 'javascript:x', 'two words', 'file:///c:/x']) assert.equal(RK.hostOfAddress(bad), null, bad);
  assert.equal(RK.roomKeysOn([], 'www.example.com'), true, 'on everywhere to begin with');
  assert.equal(RK.roomKeysOn(['example.com'], 'WWW.EXAMPLE.COM'), false, 'a site and its www are one switch');
  assert.equal(RK.roomKeysOn(['example.com'], 'other.org'), true, 'for that site only');
  assert.deepEqual(RK.roomKeysOffOnServer(), []);

  // The key in the page: drawn only where the house found a player, sent only by a real press, out of every page script's way.
  assert.match(HOOK, /tools\.roomKeys/, 'drawn only when the site asks for them');
  assert.match(HOOK, /function pressKey\(event\) \{[^]{0,200}!event\.isTrusted[^]{0,300}see: 'room-key'/, 'a key says it was pressed only on a real press');
  assert.match(HOOK, /document\.documentElement\.appendChild\(key\)/, 'the keys sit outside the page\'s body, where dye, GLASS and X-RAY do not walk');
  assert.match(viewport, /case 'room-key':[^]{0,500}justPressed\(frame\.current\)/, 'the site hears a key only as the reader\'s own press');
  assert.match(fs.readFileSync(path.join(ROOT, 'app/components/seeing/SeeingMachine.tsx'), 'utf8'), /trayItemAt\(tray, at\)/, 'and sends only what the tray holds');
}

// The same key in OWN EYE's frame (the extension draws it from 0.9.6; the coordinator's review of da572f60): the site asks for the keys
// on its held line and asks again once held again; a press comes back as only a web address from a web page, is answered on that line
// in at most 120 characters, and an older copy is never asked. Both eyes share one limit: thirty presses at once send one.
(async () => {
  const OE = require(`${OUT}own-eye.js`);
  const RL = require(`${OUT}room-key-limit.js`);
  const WAY = require(`${OUT}way.js`);
  assert.equal(OE.ROOM_KEYS_FROM, '0.9.6');
  assert.equal(WAY.versionAtLeast('0.9.5', OE.ROOM_KEYS_FROM), false, '0.9.5 has no keys to draw');
  assert.equal(WAY.versionAtLeast('0.9.6', OE.ROOM_KEYS_FROM), true);
  const posted = [];
  let hear = null;
  globalThis.chrome = { runtime: { connect: () => ({ onMessage: { addListener: (heard) => (hear = heard) }, onDisconnect: { addListener: () => undefined }, postMessage: (message) => posted.push(message), disconnect: () => undefined }) } };
  const presses = [];
  const hold = OE.holdOwnEye(() => undefined, () => undefined, async (href, address) => (presses.push([href, address]), { words: 'IN YOUR QUEUE ✓'.padEnd(200, '!'), fault: false }));
  hold.roomKeys({ on: true, place: 'queue', ink: '#111111', paper: '#eeeeee' });
  assert.deepEqual(posted.pop(), { see: 'room-keys', on: true, place: 'queue', ink: '#111111', paper: '#eeeeee' }, 'the keys asked for on the held line');
  hear({ see: 'ready' });
  assert.deepEqual(posted.filter((message) => message.see === 'room-keys').length, 1, 'and asked again once the extension is held again');
  posted.length = 0;
  for (const bad of [{ see: 'room-key', address: 'javascript:alert(1)', href: 'https://p.org/' }, { see: 'room-key', address: `https://y.org/${'x'.repeat(5000)}`, href: 'https://p.org/' }, { see: 'room-key', address: 'https://y.org/a.mp4' }, { see: 'room-key', address: 5, href: 'https://p.org/' }, { see: 'room-key', address: 'https://y.org/a.mp4', href: 'see:kept/1' }]) hear(bad);
  hear({ see: 'room-key', address: 'https://www.youtube.com/embed/aqz-KE-bpKQ', href: 'https://p.org/' });
  await new Promise((done) => setTimeout(done, 0));
  assert.deepEqual(presses, [['https://p.org/', 'https://www.youtube.com/embed/aqz-KE-bpKQ']], `only a web address from a web page is a press (${JSON.stringify(presses).slice(0, 200)})`);
  assert.equal(posted.length, 1, 'answered once');
  assert.equal(posted[0].see, 'room-said');
  assert.equal(posted[0].address, 'https://www.youtube.com/embed/aqz-KE-bpKQ');
  assert.ok(posted[0].words.length === 120 && posted[0].fault === false, 'in at most 120 characters');
  hold.release();
  posted.length = 0;
  const older = OE.holdOwnEye(() => undefined, () => undefined, null);
  hear({ see: 'room-key', address: 'https://www.youtube.com/embed/aqz-KE-bpKQ', href: 'https://p.org/' });
  await new Promise((done) => setTimeout(done, 0));
  assert.ok(presses.length === 1 && posted.length === 0, 'with no answerer (an older copy) a press is nothing');
  older.release();
  delete globalThis.chrome;

  const limiter = RL.roomKeyLimiter();
  let sends = 0;
  const answers = await Promise.all(Array.from({ length: 30 }, (_, at) => RL.sendLimited(at % 2 ? 'https://a.org/1' : 'https://a.org/2', async () => ((sends += 1), { words: 'SENT', fault: false }), limiter, 1000)));
  assert.equal(sends, 1, 'thirty presses at once send one');
  assert.ok(answers.filter((each) => each.fault && Object.values(RL.ROOM_KEY_HELD).includes(each.words)).length === 29, 'the rest say why not');
  const failing = await RL.sendLimited('https://a.org/3', async () => { throw new Error('gone'); }, limiter, 5000);
  assert.deepEqual(failing, { words: RL.ROOM_KEY_BROKE, fault: true }, 'a send that fails says so on the key, never thrown');
  assert.notEqual(limiter.may('https://a.org/3', 9000), 'sending', 'a send that failed holds its find no longer');
  // Note 1: a send that never answers says so after the wait (15 s on the site; 30 ms here); since R1201-25 it keeps its find.
  const hanging = await RL.sendLimited('https://a.org/4', () => new Promise(() => undefined), limiter, 12000, 30);
  assert.deepEqual(hanging, { words: RL.ROOM_KEY_SLOW, fault: true }, 'a send that never answers says so after the wait');
  assert.equal(limiter.may('https://a.org/4', 14000), 'sending', 'and holds its find while it may still land');
  // R1201-25: a send still going after the wait holds its find until it really ends. A second press meanwhile sends nothing and says
  // STILL SENDING THAT ONE (before, the key said PRESS AGAIN, and a late first send plus the second put the same find in twice);
  // the real answer is told late, once; then the find may go again. One that never ends is freed after the hold, saying look first.
  {
    let sent = 0;
    let land = null;
    const told = [];
    const slow = RL.sendLimited('https://a.org/5', () => ((sent += 1), new Promise((done) => (land = done))), limiter, 20000, 30, (said) => told.push(said));
    assert.deepEqual(await slow, { words: RL.ROOM_KEY_SLOW, fault: true }, 'R1201-25: after the wait the key says it is still going');
    assert.ok(!/PRESS AGAIN/.test(RL.ROOM_KEY_SLOW) && /STILL SENDING/.test(RL.ROOM_KEY_SLOW), 'and never tells the reader to press again while it is');
    const again = await RL.sendLimited('https://a.org/5', async () => ((sent += 1), { words: 'SENT', fault: false }), limiter, 25000, 30);
    assert.deepEqual(again, { words: RL.ROOM_KEY_HELD.sending, fault: true }, 'a second press while it goes says STILL SENDING THAT ONE');
    assert.equal(sent, 1, 'and sends nothing');
    land({ words: "IN THE ROOM'S QUEUE ✓", fault: false });
    await new Promise((done) => setTimeout(done, 0));
    assert.deepEqual(told, [{ words: "IN THE ROOM'S QUEUE ✓", fault: false }], 'the late answer is told, once');
    assert.equal(limiter.may('https://a.org/5', 30000), 'send', 'then the find may go again');
    limiter.answered('https://a.org/5');
    const quickTold = [];
    const quick = await RL.sendLimited('https://a.org/7', async () => ({ words: 'SENT', fault: false }), limiter, 35000, 30, (said) => quickTold.push(said));
    assert.ok(quick.words === 'SENT' && quickTold.length === 0, 'an answer inside the wait is said once, with nothing late');
    const lostTold = [];
    const lost = await RL.sendLimited('https://a.org/6', () => new Promise(() => undefined), limiter, 40000, 20, (said) => lostTold.push(said), 60);
    await new Promise((done) => setTimeout(done, 90));
    assert.ok(lost.words === RL.ROOM_KEY_SLOW && lostTold.length === 1 && lostTold[0].words === RL.ROOM_KEY_LOST, `a send that never ends is let go after the hold (${JSON.stringify(lostTold)})`);
    assert.notEqual(limiter.may('https://a.org/6', 50000), 'sending', 'and its find with it');
    assert.ok(RL.ROOM_KEY_HOLD_MS === 120000 && /LOOK IN YOUR QUEUE/.test(RL.ROOM_KEY_LOST) && RL.ROOM_KEY_LOST.length <= 120, 'after 2 minutes, saying to look in the queue first');
    // OWN EYE's key is told both: the still-going words, then the real answer on the same held line.
    const posts = [];
    let hearOwn = null;
    globalThis.chrome = { runtime: { connect: () => ({ onMessage: { addListener: (heard) => (hearOwn = heard) }, onDisconnect: { addListener: () => undefined }, postMessage: (message) => posts.push(message), disconnect: () => undefined }) } };
    let landOwn = null;
    const lateHold = OE.holdOwnEye(() => undefined, () => undefined, (href, address, late) => ((landOwn = late), Promise.resolve({ words: RL.ROOM_KEY_SLOW, fault: true })));
    hearOwn({ see: 'room-key', address: 'https://y.org/a.mp4', href: 'https://p.org/' });
    await new Promise((done) => setTimeout(done, 0));
    landOwn({ words: 'IN YOUR QUEUE ✓', fault: false });
    assert.deepEqual(posts.filter((message) => message.see === 'room-said').map((message) => message.words), [RL.ROOM_KEY_SLOW, 'IN YOUR QUEUE ✓'], "OWN EYE's key is told it is still going, then the real answer");
    lateHold.release();
    delete globalThis.chrome;
    // Both eyes hand the late answer on (the house's copy: the drive's roomkeys phase, a live room on the mock with a slow store).
    const viewportLate = fs.readFileSync(path.join(ROOT, 'app/components/seeing/SeeingViewport.tsx'), 'utf8');
    const machineLate = fs.readFileSync(path.join(ROOT, 'app/components/seeing/SeeingMachine.tsx'), 'utf8');
    assert.ok(/sendLimited\(address, \(\) => send\(address\), undefined, undefined, undefined, told\)\.then\(told\)/.test(viewportLate) && /sendLimited\(at, send, undefined, undefined, undefined, late\)/.test(machineLate), 'both eyes pass the late answer on');
  }
  assert.equal(RL.ROOM_KEY_WAIT_MS, 15000, 'the wait is 15 s');
  // Note A: FROM YOUR BROWSING's own room key waits the same way.
  assert.deepEqual(await RL.answerWithin(() => new Promise(() => undefined), 30), { words: RL.ROOM_KEY_SLOW, fault: true }, 'the lane\'s wait too');
  // R1201-19: the lane's read and keys live in use-browsed.ts, shared by FOR YOU's row and the cards among MEDIA's feed.
  const laneSource = fs.readFileSync(path.join(ROOT, 'app/components/use-browsed.ts'), 'utf8');
  assert.match(laneSource, /answerWithin\(\(\) => sendFind\(/, 'FROM YOUR BROWSING\'s room key goes through the same wait');
  // R1201-25: and holds its card the same way: a second press while the send is going sends nothing, the late answer is written.
  assert.match(laneSource, /if \(going\.current\.has\(card\.key\)\) \{/, 'a card still sending refuses a second press');
  assert.match(laneSource, /answerWithin\(\(\) => sendFind\(item, place, me\), undefined, put, undefined, \(\) => going\.current\.delete\(card\.key\)\)\.then\(put\)/, 'its late answer is written, and it is freed only when the send ends');
  const viewportSource = fs.readFileSync(path.join(ROOT, 'app/components/seeing/SeeingViewport.tsx'), 'utf8');
  const machineSource = fs.readFileSync(path.join(ROOT, 'app/components/seeing/SeeingMachine.tsx'), 'utf8');
  assert.ok(/sendLimited\(address, /.test(viewportSource) && /sendLimited\(at, /.test(machineSource) && !/roomKeyLimiter\(/.test(viewportSource + machineSource), 'both eyes go through the one shared count');
  assert.match(machineSource, /ownKeysFit = extension === 'current' && versionAtLeast\(extensionHas\.version, ROOM_KEYS_FROM\)/, 'the keys asked of the extension only from 0.9.6');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});

/* ------------------------------------------------------------------ Phase 5: history and TRAIL */
const NOW = 1_800_000_000_000;
const DAY = 86_400_000;
const seen = (address, at, from = null, title = 'T') => ({ address, title, at, from });
let h = H.withVisit([], seen('https://a.example/', NOW - 5000));
h = H.withVisit(h, seen('https://a.example/', NOW - 1000, null, 'Better'));
assert.deepEqual(h.map((row) => row.title), ['Better'], 'the same page again at once is the same visit');
h = H.withVisit(h, seen('https://b.example/x?secret=1', NOW, 'https://a.example/'));
assert.equal(H.withVisit(h, seen('see:test', NOW)).length, 2, 'the built-in pages are not history');
assert.deepEqual(H.keptRows([seen('https://a.example/', NOW - 91 * DAY), seen('https://b.example/', NOW - 89 * DAY)], NOW).map((row) => row.address), ['https://b.example/'], 'ninety days');
assert.equal(H.keptRows(Array.from({ length: 3000 }, (_, i) => seen('https://a.example/', NOW - i * 1000)), NOW).length, H.HISTORY_MOST);
assert.deepEqual(H.findIn(h, 'b.example').length, 1);
assert.deepEqual(H.recentPages([seen('https://a.example/#2', 9), seen('https://b.example/', 8), seen('https://a.example/#1', 7), seen('https://c.example/', 6), seen('https://d.example/', 5)], 3).map((row) => row.address), ['https://a.example/#2', 'https://b.example/', 'https://c.example/'], 'a new tab: the last pages, each once, newest first');
assert.equal(H.without(h, NOW, 'https://b.example/x?secret=1').length, 1);
assert.deepEqual(H.rowsFrom([seen('javascript:x', NOW), seen('https://a.example/', 'x'), null, { address: 'https://c.example/', title: 'A\u202eB', at: NOW, from: 'javascript:x' }], NOW), [{ address: 'https://c.example/', title: 'A B', at: NOW, from: null }]);
assert.deepEqual(H.rowsFrom('x', NOW), []);
// A page OWN EYE showed (the morning's gap G6): a row of this browser's, read back as one, and never one the account hears of.
const ownRow = { ...seen('https://own.example/', NOW), own: true };
assert.deepEqual(H.rowsFrom([ownRow, { ...seen('https://b.example/', NOW - 1), own: 'yes' }], NOW), [ownRow, seen('https://b.example/', NOW - 1)], "OWN EYE's row is read back as OWN EYE's; anything but true is not");
// (Luke, 2026-11-28: "On the account too") A page OWN EYE shows from now on is one the account is told of (`told`); a row noted before that,
// under the words KEPT IN THIS BROWSER ONLY, never is.
const toldRow = { ...seen('https://own.example/new', NOW), own: true, told: true };
assert.deepEqual(H.forAccount([ownRow, toldRow, seen('https://b.example/', NOW - 1)]).map((row) => row.address), ['https://own.example/new', 'https://b.example/'], "the account is told of a page OWN EYE shows now, and never of one noted while they were kept in this browser only");
assert.deepEqual(H.rowsFrom([toldRow, { ...seen('https://b.example/', NOW - 1), told: true }, { ...seen('https://c.example/', NOW - 2), own: true, told: 'yes' }], NOW), [toldRow, seen('https://b.example/', NOW - 1), { ...seen('https://c.example/', NOW - 2), own: true }], 'told is read back only as true, and only on a row of OWN EYE');
assert.deepEqual(H.asHere([seen('https://own.example/new', NOW), seen('https://b.example/', NOW - 1), seen('https://own.example/', NOW - 9)], [toldRow, ownRow]), [toldRow, seen('https://b.example/', NOW - 1), seen('https://own.example/', NOW - 9)], "what the account knows of keeps this browser's OWN EYE mark, by time and address; another row at the same address does not");
assert.deepEqual(H.withVisit([toldRow], { ...seen('https://own.example/new', NOW + 5, null, 'Real'), own: true, told: true })[0], { ...toldRow, title: 'Real' }, 'the same visit stays one the account was told of');
assert.equal(H.withVisit([ownRow], { ...seen('https://own.example/', NOW + 5), own: true, told: true })[0].told, undefined, 'a row from before stays in this browser, whatever looks at it again');
assert.deepEqual(H.withVisit([ownRow], { ...seen('https://own.example/', NOW + 5, null, 'Real'), own: true })[0], { ...ownRow, title: 'Real' }, "the same visit in OWN EYE stays OWN EYE's, with the title it brought");
assert.equal(H.withVisit([seen('https://own.example/', NOW)], { ...seen('https://own.example/', NOW + 5), own: true })[0].own, undefined, 'a row the account has heard of stays an ordinary one');
assert.equal(H.withVisit([{ ...ownRow, title: 'Real' }], { ...seen('https://own.example/', NOW + 5, null, 'https://own.example/'), own: true })[0].title, 'Real', 'a look that brought no title keeps the one already there');
const walk = [seen('https://c.example/2', NOW, 'https://b.example/'), seen('https://b.example/', NOW - 1, 'https://www.a.example/'), seen('https://www.a.example/', NOW - 2), seen('https://b.example/old', NOW - 3, 'https://www.a.example/')];
const trail = trailOf(walk);
assert.deepEqual(trail.places.map((place) => [place.site, place.visits, place.last]), [['b.example', 2, 'https://b.example/'], ['a.example', 1, 'https://www.a.example/'], ['c.example', 1, 'https://c.example/2']]);
assert.deepEqual(trail.steps, [{ from: 'b.example', to: 'c.example', times: 1 }, { from: 'a.example', to: 'b.example', times: 2 }]);
assert.deepEqual(trailOf(walk), trail, 'the same walk makes the same map');
const big = trailOf(Array.from({ length: 400 }, (_, i) => seen(`https://s${i % 90}.example/`, NOW - i, i > 0 ? `https://s${(i * 7) % 90}.example/` : null)));
assert.ok(big.places.length === 60 && big.places.every((place) => place.x >= 0.05 && place.x <= 0.95 && place.y >= 0.05 && place.y <= 0.95), 'sixty places, all on the map');
assert.ok(big.places.every((one, i) => big.places.every((other, j) => i === j || Math.hypot(one.x - other.x, one.y - other.y) > 0.005)), 'no two in one place');
const one = trailOf([seen('https://a.example/', NOW)]).places[0];
assert.ok(Math.abs(one.x - 0.5) < 1e-9 && Math.abs(one.y - 0.5) < 1e-9, 'one place is in the middle');
assert.deepEqual(trailOf([]), { places: [], steps: [] });

/* ------------------------------------------------------------------ FROM YOUR BROWSING (SPEC-browser-hooked-in.md stage 4) */
{
  const B = require(`${OUT}browsed.js`);
  const P_KEPT = (id) => require(`${OUT}pages.js`).keptAddress(id);
  const DAY = Date.UTC(2026, 10, 30, 12);
  assert.equal(B.dayText(DAY), '30 NOV', 'the day as the why-line says it');
  const row = (address, title, back = 0) => ({ address, title, at: DAY - back * 86400000 });
  const rows = [
    row('https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'Big Buck Bunny - YouTube'),
    row('https://www.youtube.com/results?search_query=fog', 'fog - YouTube'),
    row('https://music.youtube.com/watch?v=dQw4w9WgXcQ', 'A song', 1),
    row('https://en.wikipedia.org/wiki/Comics', 'Comics', 1),
    row('https://youtu.be/aqz-KE-bpKQ', 'the same video again', 2),
    row('https://open.spotify.com/track/1', 'not played by the room', 2),
  ];
  const page = (id, ownerId, address, at, hasCopy) => ({ id, ownerId, ownerLabel: 'X', address, title: `Kept ${id}`, description: '', site: new URL(address).hostname, picture: '/api/see/asset/p', language: '', date: '', at, tags: [], note: '', quotes: [], hasCopy, private: false });
  const kept = [page('k1', 'me', 'https://news.example/a', DAY + 5, true), page('k2', 'them', 'https://b.example/', DAY + 9, false), page('k3', 'me', 'https://vimeo.com/76979871', DAY - 3 * 86400000, false)];
  const cards = B.browsedCards(rows, kept, 'me', new Set());
  assert.deepEqual(
    cards.map((card) => `${card.kind} ${card.ref}`),
    ['page https://news.example/a', 'video https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'music https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'page https://vimeo.com/76979871'],
    'newest first; only what the room plays from the media sites, each once; a search page, an ordinary page and a site the room does not play are not cards; only my own kept pages',
  );
  assert.equal(cards[1].why, 'YOU WATCHED THIS ON 30 NOV', 'each says why it is there');
  assert.equal(cards[2].why, 'YOU LISTENED TO THIS ON 29 NOV');
  assert.equal(cards[0].why, 'YOU KEPT THIS ON 30 NOV');
  assert.equal(cards[1].title, 'Big Buck Bunny', "the site's name is taken off the title");
  assert.equal(cards[1].picture, 'https://i.ytimg.com/vi/aqz-KE-bpKQ/mqdefault.jpg', "a video's picture is the platform's own still");
  assert.equal(cards[0].picture, '/api/see/asset/p', "a kept page's picture is the one the house kept");
  assert.ok(cards[0].copy && cards[0].open === P_KEPT('k1'), 'a kept page with a copy opens the copy');
  assert.ok(cards[0].item === null && cards[3].item !== null && cards[3].item.rung === 1, 'a kept page goes to the room only when the room plays it');
  assert.ok(cards.every((card) => card.key === `media:${card.ref}`), "each is FOR YOU's own name for it, so NOT FOR ME is one thing");
  assert.deepEqual(B.browsedCards(rows, kept, 'me', new Set(['media:https://www.youtube.com/watch?v=aqz-KE-bpKQ'])).map((card) => card.ref).includes('https://www.youtube.com/watch?v=aqz-KE-bpKQ'), false, 'NOT FOR ME takes it away, under either address');
  assert.deepEqual(B.browsedCards([], [], 'me', new Set()), [], 'nothing browsed, nothing drawn');
  const many = Array.from({ length: 40 }, (_, i) => row(`https://www.youtube.com/watch?v=aaaaaaaaa${String(i).padStart(2, '0')}`, `v${i}`, i / 100));
  assert.equal(B.browsedCards(many, [], 'me', new Set()).length, B.BROWSED_MOST, 'at most a lane of them');
  // The lane reads it only through the switch, and draws only for the signed-in person.
  const reader = fs.readFileSync(path.join(__dirname, '..', 'app/lib/seeing/browsed-read.ts'), 'utf8');
  assert.ok(/if \(!\(await readBrowserSuggests\(\)\)\) return \{ on: false, rows: \[\] \};/.test(reader), 'the switch first: off, nothing is read');
  // R1201-19: the read and keys are use-browsed.ts; FOR YOU's row (BrowsedLane.tsx) and MEDIA's feed cards (WebStream.tsx's
  // FoldedCard) only draw them. MEDIA has no row above the feed any more: the cards are folded among it (feed-fold.ts).
  const lane = fs.readFileSync(path.join(__dirname, '..', 'app/components/use-browsed.ts'), 'utf8');
  const laneRow = fs.readFileSync(path.join(__dirname, '..', 'app/components/BrowsedLane.tsx'), 'utf8');
  const stream = fs.readFileSync(path.join(__dirname, '..', 'app/components/WebStream.tsx'), 'utf8');
  const foldedCard = stream.slice(stream.indexOf('function browsedFold('), stream.indexOf("/** Where the bar's globe sends"));
  assert.ok(foldedCard.includes('function FoldedCard('), 'the folded card is found');
  assert.ok(/if \(me === null\) return \[\];/.test(lane) && /if \(!read\.on\) return \[\];/.test(lane) && /if \(me === null \|\| cards === null \|\| picks\.length === 0\) return null;/.test(laneRow), 'signed out or switched off, no cards');
  // R1201-12: the fold is MEDIA's shared feed hook (use-ranked-feed.ts), which WebStream.tsx and the phone's MEDIA both call.
  const rankedFeed = fs.readFileSync(path.join(__dirname, '..', 'app/lib/web/use-ranked-feed.ts'), 'utf8');
  assert.ok(!/<BrowsedLane/.test(stream) && /useRankedFeed\(/.test(stream) && /foldFeed\(feedRows, browsedLane, keptLane\)/.test(rankedFeed) && /useBrowsed\(\)/.test(rankedFeed), "MEDIA's feed folds them in, with no row above it");
  assert.ok(![lane, laneRow, foldedCard].some((text) => /target=|_blank|window\.open/.test(text)) && /openInside\(/.test(lane) && /keys\.open\(card\)/.test(foldedCard), 'it opens only inside the site');
  assert.ok(/sendFind\(item, place, me\)/.test(lane), "the room key is BROWSER's own send");
  // Note C: a hidden list that can't be read draws no lane (fail closed), as the switch off does.
  assert.ok(!B.laneFrom({ on: true, rows }, null).on && B.laneFrom({ on: true, rows }, new Set()).on && /readHistory\(\)\.then\(hiddenKeys, \(\) => null\)/.test(lane) && /setRead\(laneFrom\(/.test(lane), 'hidden list unreadable: no lane');
  // Stage 5: BROWSER's 18 tools in three ways in. Every key, list and dial on the row carries its way, so none is left out of every way
  // (drive-see's `toolways` phase proves the same on the drawn page, and that each way's count is what it holds).
  const machineAll = fs.readFileSync(path.join(__dirname, '..', 'app/components/seeing/SeeingMachine.tsx'), 'utf8');
  const toolsAll = fs.readFileSync(path.join(__dirname, '..', 'app/components/seeing/SeeingTools.tsx'), 'utf8');
  const rowBlock = machineAll.slice(machineAll.indexOf('<SeeingToolStrip'), machineAll.indexOf('</SeeingToolStrip>'));
  const toolsBlock = toolsAll.slice(toolsAll.indexOf('data-seeing-tools>'), toolsAll.indexOf('<span className="contents">{children}</span>'));
  const opened = (text) => (text.match(/<(button|Link|a|select|label)\b/g) ?? []).length;
  const wayed = (text) => (text.match(/data-seeing-way="(page|mark|go)"/g) ?? []).length;
  assert.ok(rowBlock.length > 0 && toolsBlock.length > 0 && opened(rowBlock) === wayed(rowBlock) && opened(toolsBlock) === wayed(toolsBlock), `every tool on the row is in a way (${opened(rowBlock)}/${wayed(rowBlock)}, ${opened(toolsBlock)}/${wayed(toolsBlock)})`);
  assert.ok(['SEAM', 'LOUPE', 'ERASE', 'BRING BACK', 'SCRIPTS OFF', 'TIME', 'KEEP PAGE', 'NOTES', 'GRAFFITI', 'GOOD', 'SEARCH THIS', 'FEED', 'READ IT', 'SONIFY', 'SHOW MY ROOM', 'OPEN SOURCE', 'ADD', 'SCAN'].every((name) => (rowBlock + toolsBlock).includes(`[ ${name}`)), 'all 18 are there');
}
/* ------------------------------------------------------------------ Phase 5: kept pages */
assert.deepEqual(F.readFrameMessage({ see: 'select', text: ` a\n b ${'x'.repeat(900)}` }).text.length <= 300, true);
assert.equal(F.readFrameMessage({ see: 'select' }), null);
const P = require(`${OUT}pages.js`);
const ID = '0123abcd-0000-4000-8000-00000000abcd';
assert.equal(P.keptId(P.keptAddress(ID)), ID);
assert.deepEqual(readAddress(P.keptAddress(ID)), { ok: true, address: P.keptAddress(ID) }, "a copy's address is one the machine takes");
for (const bad of ['see:kept/x', 'see:kept/0123', 'see:test', 'https://a.example/see:kept/']) assert.equal(P.keptId(bad), null);
assert.deepEqual(P.cleanTags('fog, #Fog , harbours,,' + 'x'.repeat(90)), ['FOG', 'HARBOURS', 'X'.repeat(40)]);
assert.equal(P.cleanTags('a,b,c,d,e,f,g,h,i,j').length, P.TAGS_MOST);
const row = { id: ID, ownerId: 'me', ownerLabel: 'Me', address: 'https://a.example/x', title: 'T', description: 'D', picture: 'data:image/webp;base64,AAAA', language: 'en', date: '2026-11-23', at: NOW, tags: ['fog'], note: 'n', quotes: ['q'.repeat(900), ''], hasCopy: true, private: false };
const keptRow = P.pageFrom(row);
assert.ok(keptRow.site === 'a.example' && keptRow.quotes.length === 1 && keptRow.quotes[0].length === P.QUOTE_LENGTH && keptRow.tags[0] === 'FOG');
for (const bad of [{ id: 'x' }, { address: 'javascript:1' }, { address: 'see:test' }, { at: 'x' }]) assert.equal(P.pageFrom({ ...row, ...bad }), null, JSON.stringify(bad));
for (const picture of ['https://tracker.example/p.gif', 'data:image/svg+xml;base64,AAAA', 'data:image/webp;base64,"onerror=', `data:image/webp;base64,${'A'.repeat(70000)}`]) assert.equal(P.pageFrom({ ...row, picture }).picture, null, 'a card asks nothing of anywhere');
assert.equal(P.pageFrom({ ...row, private: undefined }).private, true, 'private unless it says otherwise');
assert.equal(P.copyFrom({ reading: 'x' }), null);
assert.deepEqual(P.copyFrom({ html: 'a', reading: 3, title: 4 }), { html: 'a', reading: null, title: '' });

/* ------------------------------------------------------------------ Phase 6: SONIFY, heard by BeepBox itself */
const S = require(`${OUT}sonify.js`);
const sonPage = '<h1>a</h1><h1x><a href="https://x.example/1">l</a><a name=n>no</a><img src=x><h2>b</h2>' + Array.from({ length: 30 }, (_, i) => `<a class=k href='/p${i}'>w</a><h3>c</h3>`).join('');
const parts = S.partsOf(sonPage);
assert.deepEqual(parts.slice(0, 4).map((part) => part.kind), ['heading', 'link', 'picture', 'heading']);
assert.equal(parts.length, 64);
assert.equal(S.songOf(S.partsOf('<p>words</p><img src=x>')), null);
assert.deepEqual(S.songOf(parts), S.songOf(S.partsOf(sonPage)), 'the same page sounds the same');
const { Song } = require('beepbox');
const hash = new URL(S.beatBoxHref(sonPage), 'https://debaser.site').hash;
assert.ok(hash.length < 30_000 && !/example|secret/.test(decodeURIComponent(hash)), "no word or address of the page is in it");
const heard = new Song(decodeURIComponent(hash.slice(1)));
assert.equal(heard.barCount, 4);
assert.equal(heard.tempo, 112);
const played = (noise) => heard.channels.flatMap((channel, i) => (heard.getChannelIsNoise(i) === noise ? channel.patterns.flatMap((pattern) => pattern.notes) : []));
assert.ok(played(true).length >= 20 && played(false).length >= 20, `BeepBox reads its notes (${played(true).length}, ${played(false).length})`);
assert.ok(played(true).some((note) => note.pitches[0] === 0) && played(true).every((note) => note.start % 6 === 0), 'the headings are the beat');
for (const n of [1, 200, 4100]) assert.ok(new Song(JSON.stringify(S.songOf(S.partsOf('<h2>x</h2><a href=/q>y</a>'.repeat(n))))).barCount <= 8);

/* ------------------------------------------------------------------ Phase 6: MARGINALIA and GRAFFITI */
const M = require(`${OUT}margins.js`);
const PG = 'https://a.example/x';
assert.equal(M.pageOf(`${PG}#part`), PG);
assert.equal(M.pageOf('see:test'), null);
let marginAll = M.withNote(M.NO_MARGINS, { id: ID, page: PG, quote: ' a  b ', note: ' n ', at: NOW });
assert.deepEqual(marginAll.notes, [{ id: ID, page: PG, quote: 'a b', note: 'n', at: NOW }]);
assert.equal(M.withNote(marginAll, { id: ID, page: PG, quote: 'a', note: ' ', at: NOW }), marginAll, 'no note of nothing');
assert.equal(M.withoutNote(marginAll, ID).notes.length, 0);
const line = { ink: 'sun', points: [0, 10, 500, 20] };
marginAll = M.withStrokes(marginAll, M.drawingKey(PG, false), [line]);
assert.deepEqual([M.strokesOn(marginAll, PG).length, M.strokesOn(marginAll, M.drawingKey(PG, true)).length, M.strokesOn(marginAll, '__proto__').length, M.strokesOn(marginAll, 'constructor').length], [1, 0, 0, 0]);
assert.deepEqual(M.marginsFrom(JSON.parse(JSON.stringify(marginAll))), marginAll, 'kept and read back the same');
assert.deepEqual(M.marginsFrom({ notes: [{ id: 'x', page: PG, quote: 'q', note: 'n', at: 1 }, { id: ID, page: 'javascript:1', quote: 'q', note: 'n', at: 1 }], drawings: { [PG]: [{ ink: 'red', points: [1, 2] }, { ink: 'sun', points: [1] }, { ink: 'sun', points: [1, 'x'] }], 'see:test': [line] } }), M.NO_MARGINS);
assert.deepEqual(Object.keys(M.withStrokes(marginAll, PG, []).drawings), []);
const heavy = { notes: [], drawings: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`https://a.example/${i}`, Array.from({ length: 40 }, () => ({ ink: 'sun', points: Array(600).fill(12345) }))])) };
const light = M.storedMargins(heavy);
assert.ok(light.text.length <= M.STORED_MOST && 'https://a.example/29' in light.margins.drawings && !('https://a.example/0' in light.margins.drawings), 'kept within its room, the newest kept');
let pagesDrawn = M.NO_MARGINS;
for (let i = 0; i < 40; i += 1) pagesDrawn = M.withStrokes(pagesDrawn, `https://a.example/${i}`, [line]);
assert.ok(Object.keys(pagesDrawn.drawings).length === M.DRAWN_PAGES_MOST && 'https://a.example/39' in pagesDrawn.drawings && !('https://a.example/0' in pagesDrawn.drawings));

/* ------------------------------------------------------------------ Phase 6: SEEN TOGETHER, a room's words read as a stranger's */
const G = require(`${OUT}together.js`);
assert.deepEqual(G.readTogether({ see: 'at', address: 'https://a.example/x#part', y: 40, whole: 900 }), { see: 'at', address: 'https://a.example/x', y: 40, whole: 900 });
assert.deepEqual(G.readTogether({ see: 'at', address: 'https://a.example/x', y: 5000, whole: 0 }), { see: 'at', address: 'https://a.example/x', y: 0, whole: 1 }, 'never further down than the page');
assert.deepEqual([G.readTogether({ see: 'over', address: 'x' }), G.readTogether({ see: 'who' })], [{ see: 'over' }, { see: 'who' }]);
for (const bad of [null, 'at', { see: 'at', address: 'javascript:alert(1)', y: 1, whole: 2 }, { see: 'at', address: 'see:kept/x', y: 1, whole: 2 }, { see: 'at', address: 'https://user:pw@a.example/', y: 1, whole: 2 }, { see: 'at', address: 'https://a.example/', y: -1, whole: 2 }, { see: 'at', address: 'https://a.example/', y: NaN, whole: 2 }, { see: 'at', address: 'https://a.example/', y: 1, whole: 1e9 }, { see: 'at', address: 'https://a.example/', y: '1', whole: 2 }, { see: 'go', address: 'https://a.example/' }]) {
  assert.equal(G.readTogether(bad), null, `refused: ${JSON.stringify(bad)}`);
}
assert.deepEqual([G.samePage('https://a.example/x#a', 'https://a.example/x#b'), G.samePage('https://a.example/x', 'https://a.example/y'), G.samePage(null, null)], [true, false, false]);

/* ------------------------------------------------------------------ the keys: never one the browser keeps, never while typing */
const K = require(`${OUT}keys.js`);
const press = (more) => ({ key: '', code: '', altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, typing: false, ...more });
assert.deepEqual(K.seeingKey(press({ key: '/' })), { do: 'box' });
assert.deepEqual(K.seeingKey(press({ altKey: true, code: 'KeyR' })), { do: 'reload' }, 'Alt+R asks again');
assert.ok(K.KEYS_LINE.includes('ALT+R'), 'and is listed');
assert.equal(K.seeingKey(press({ key: '/', typing: true })), null, 'a / typed in a box is a /');
assert.deepEqual([K.seeingKey(press({ altKey: true, code: 'KeyH' })), K.seeingKey(press({ altKey: true, code: 'KeyK', typing: true })), K.seeingKey(press({ altKey: true, shiftKey: true, code: 'KeyH' }))], [{ do: 'history' }, { do: 'kept' }, null], 'Alt+H HISTORY, Alt+K KEPT');
assert.ok(K.KEYS_LINE.includes('ALT+H HISTORY · ALT+K KEPT · ALT+R ASK AGAIN · ESC PUTS THEM AWAY'), 'and they are listed');
assert.deepEqual([K.seeingKey(press({ key: 'Escape' })), K.seeingKey(press({ key: 'Escape', typing: true })), K.seeingKey(press({ key: 'Escape', ctrlKey: true }))], [{ do: 'away' }, { do: 'away' }, null], 'Escape asks them away, in a box too');
assert.deepEqual([K.seeingKey(press({ altKey: true, code: 'KeyN', typing: true })), K.seeingKey(press({ altKey: true, code: 'KeyW' })), K.seeingKey(press({ altKey: true, code: 'Digit3' }))], [{ do: 'new' }, { do: 'close' }, { do: 'tab', index: 2 }]);
assert.deepEqual(K.seeingKey(press({ altKey: true, code: 'KeyL' })), { do: 'lens' }, 'Alt+L the next lens');
assert.ok(K.KEYS_LINE.includes('ALT+L'), 'and it is listed');
for (const theirs of [{ ctrlKey: true, code: 'KeyW' }, { ctrlKey: true, code: 'KeyT' }, { ctrlKey: true, code: 'KeyL' }, { altKey: true, code: 'KeyD' }, { altKey: true, code: 'Digit9' }, { altKey: true, shiftKey: true, code: 'KeyN' }, { metaKey: true, key: '/' }]) {
  assert.equal(K.seeingKey(press(theirs)), null, `the browser's own: ${JSON.stringify(theirs)}`);
}

/* ------------------------------------------------------------------ a refusal said plainly, and what may still be tried */
/* ------------------------------------------------------------------ the status line's measures */
const W = require(`${OUT}took.js`);
assert.deepEqual([0, 812, 1024, 49152, 1468006].map(W.weighs), ['0 B', '812 B', '1 KB', '48 KB', '1.4 MB']);
{
  const page = { html: 'å'.repeat(10) };
  assert.equal(W.pageBytes(page), 20, 'a page is weighed in bytes as sent, not letters');
  page.html = '';
  assert.equal(W.pageBytes(page), 20, 'and counted once a page');
}
{
  const { shownLine } = require(`${OUT}status-line.js`);
  const page = { eye: 'SERVER EYE', files: 1, refused: 2, status: 200, html: 'x'.repeat(2048) };
  assert.equal(shownLine(page, 'STANDARD', 0, 412), 'DOCUMENT RECONSTRUCTED · SERVER EYE · 1 FILE · 2 REFUSED · PAGE 2 KB · LENS: STANDARD · IN 412 MS');
  assert.equal(shownLine({ ...page, status: 404 }, 'X-RAY', 3, undefined), 'DOCUMENT RECONSTRUCTED · SERVER EYE · 1 FILE · 2 REFUSED · PAGE 2 KB · LENS: X-RAY · 3 RESTRICTED · HTTP 404', 'restricted and a 404 said; no time when none was measured');
}

const R = require(`${OUT}refusals.js`);
const general = R.refusalHelp('SOMETHING NOBODY SAYS');
// Every reason the server can give (read from its own source) has its own words, not the general ones.
const serverSays = new Set();
// (2026-11-23 late) public-address.ts too, and reasons with digits or an apostrophe: four were missed before.
for (const file of ['app/lib/web/safe-fetch.ts', 'app/lib/web/public-address.ts', 'app/lib/seeing/server/open.ts', 'app/lib/seeing/server-engine.ts', 'app/lib/seeing/server/gate.ts']) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  for (const m of source.matchAll(/(?:AnySiteRefusal\(|said\(\d+, |reason: |refuse\()(?:'([A-Z][A-Z0-9 ,:-]+)'|"([A-Z][A-Z0-9 ,:'-]+)")/g)) serverSays.add(m[1] ?? m[2]);
}
for (const reason of ['NOT UNDERSTOOD', 'SOMETHING WENT WRONG', "THAT ISN'T AN ADDRESS"]) serverSays.delete(reason);
assert.ok(serverSays.size >= 12, `the server's reasons were found (${serverSays.size})`);
for (const reason of serverSays) assert.notEqual(R.refusalHelp(reason), general, `${reason} is said plainly`);
for (const guarded of ['NOT A PUBLIC ADDRESS', 'KNOWN FOR MALWARE OR PHISHING']) assert.deepEqual(R.refusalHelp(guarded).tries, [], `${guarded}: nothing to try`);
assert.ok(R.refusalHelp('THE SOURCE TOOK TOO LONG').tries.includes('again'));
// A set-aside name or a Tor address is refused the same, but never said to be inside a house; a house name still is.
assert.match(R.refusalHelp('NOT A PUBLIC ADDRESS', 'https://no-such-host.invalid/').means, /SET ASIDE/);
assert.match(R.refusalHelp('NOT A PUBLIC ADDRESS', 'http://shop.example/x').means, /SET ASIDE/);
assert.match(R.refusalHelp('NOT A PUBLIC ADDRESS', 'http://abc.onion/').means, /TOR/);
assert.match(R.refusalHelp('NOT A PUBLIC ADDRESS', 'http://nas.local/').means, /INSIDE A HOUSE/);
assert.match(R.refusalHelp('NOT A PUBLIC ADDRESS', 'http://contest.com/').means, /INSIDE A HOUSE/);
assert.deepEqual(R.refusalHelp('NOT A PUBLIC ADDRESS', 'http://abc.test/').tries, []);
// Two the scan above can't read (built from the answer's type): a file is never told to come again, only to open in your own browser.
for (const reason of ['NOT SHOWN HERE: APPLICATION/ZIP', "IT DOESN'T SAY WHAT IT IS"]) assert.deepEqual(R.refusalHelp(reason).tries, ['source'], `${reason} is said plainly`);

/* ------------------------------------------------------------------ search: an address or words, and to whom */
const Q = require(`${OUT}search.js`);
const box = (text, choices = Q.CHOICES_AT_FIRST) => Q.readBox(text, choices);
for (const [typed, address] of [['example.com', 'https://example.com/'], ['https://example.com/a b', 'https://example.com/a%20b'], ['example.com/a?b=c d'.replace(' ', '%20'), 'https://example.com/a?b=c%20d'], ['bbc.co.uk/news', 'https://bbc.co.uk/news'], ['example.com:8080/x', 'https://example.com:8080/x'], ['93.184.216.34', 'https://93.184.216.34/'], ['b\u00fccher.example', 'https://xn--bcher-kva.example/'], ['\u0645\u062b\u0627\u0644.\u0625\u062e\u062a\u0628\u0627\u0631', new URL('https://\u0645\u062b\u0627\u0644.\u0625\u062e\u062a\u0628\u0627\u0631').href], ['see:test', 'see:test'], ['readme.md/x', 'https://readme.md/x']]) assert.deepEqual(box(typed), { kind: 'address', address }, typed);
for (const words of ['localhost', 'c++', 'what is 1.5', '1.5', 'a.b', 'node.js', 'notes.txt', 'hello', 'and/or', 'who@example.com', 'example.com is down', 'javascript: the good parts', 'q?', '...', 'a..b.com', '-x.com', '\u65e5\u672c\u8a9e \u6771\u4eac', 'cats & dogs', '100%']) assert.deepEqual([box(words).kind, box(words).words], ['search', words], words);
for (const refused of ['javascript:alert(1)', 'file:///c:/', 'data:text/html,x', 'chrome://settings', 'mailto:a@b.c', 'https://a:b@example.com/', 'about:blank', 'localhost:3000', 'ftp://x.com']) assert.equal(box(refused).kind, 'refused', refused);
// As a browser reads them: no slashes after the scheme, or none before the name; only for a site's name.
for (const [typed, address] of [['//example.com/a', 'https://example.com/a'], ['https:example.com', 'https://example.com/'], ['HTTP:example.com/x', 'http://example.com/x']]) assert.deepEqual(box(typed), { kind: 'address', address }, typed);
for (const words of ['//comment', '//', 'https:', 'http:hello']) assert.equal(box(words).kind, 'search', words);
assert.deepEqual(box('localhost:3000'), { kind: 'refused', reason: 'NOT A PUBLIC ADDRESS' }, 'a house computer is said to be one, in the server\'s words');
assert.equal(box('  ').kind, 'nothing');
assert.equal(box('!').kind, 'list');
assert.equal(box('\u202eexample.com').address, 'https://example.com/', 'nothing that turns a line round is kept');
for (const [typed, id, words] of [['g fog horn', 'google', 'fog horn'], ['!b fog', 'bing', 'fog'], ['W  fog', 'wikipedia', 'fog'], ['m films', 'media', 'films'], ['s posts', 'debaser', 'posts'], ['x fog', 'duckduckgo', 'x fog']]) assert.deepEqual([box(typed).engine.id, box(typed).words], [id, words], typed);
assert.equal(box('g fog', { ...Q.CHOICES_AT_FIRST, off: ['google'] }).engine.id, 'duckduckgo', 'one that is off has no letters');
assert.equal(box('!g fog', { ...Q.CHOICES_AT_FIRST, off: ['google'] }).engine.id, 'google', 'unless it is named outright');
assert.equal(new Set(Q.ENGINES.map((each) => each.id)).size, Q.ENGINES.length);
assert.equal(new Set(Q.ENGINES.map((each) => each.short)).size, Q.ENGINES.length, 'no letters twice');
for (const awkward of ['a&b=c', 'x#y', '100%', '"quoted" \'words\'', '\ud83c\udf0a wave', '\u65e5\u672c\u8a9e', '$& $1 %s', 'a/b?c', '<script>', 'broken \ud83c half']) {
  for (const engine of Q.ENGINES.filter((each) => each.opens !== 'site')) {
    const address = Q.searchAddress(engine, awkward);
    const url = new URL(address);
    assert.equal(url.hostname, new URL(engine.address).hostname, engine.id);
    assert.equal(url.hash, '', `${engine.id}: ${awkward}`);
    assert.ok(readAddress(address).ok);
    const asked = Q.askedOf(address, Q.CHOICES_AT_FIRST);
    assert.deepEqual([asked.engine.id, asked.words], [engine.id, Q.cleanWords(awkward)], `${engine.id} is asked for exactly the words`);
  }
}
assert.equal(Q.askedOf('https://en.wikipedia.org/wiki/Fog', Q.CHOICES_AT_FIRST), null);
assert.equal(Q.askedOf('https://www.google.com/search?q=', Q.CHOICES_AT_FIRST), null);
const madeOwn = Q.ownEngine(' My  engine ', 'https://find.example.com/?q=%s', 'own-1');
assert.deepEqual([madeOwn.name, madeOwn.opens, madeOwn.group], ['My engine', 'here', 'YOURS']);
for (const bad of ['http://find.example.com/?q=%s', 'https://find.example.com/', 'https://find.example.com/?q=%s&r=%s', 'https://%s.example.com/', 'https://a:b@find.example.com/?q=%s', 'https://localhost/?q=%s', 'https://192.168.0.154/?q=%s', 'https://127.0.0.1/?q=%s', 'https://[::1]/?q=%s', 'https://2130706433/?q=%s', 'https://0x7f.1/?q=%s', 'https://jellyfin.local/?q=%s', 'https://box.tail1234.ts.net/?q=%s', 'https://api.debaser.site/?q=%s', 'https://find.example.com:8096/?q=%s', 'https://router/?q=%s', 'javascript:%s', '']) assert.equal(typeof Q.ownEngine('x', bad, 'own-1'), 'string', `${bad} can not be added`);
assert.equal(typeof Q.ownEngine('', 'https://find.example.com/?q=%s', 'own-1'), 'string');
const kept_ = Q.choicesFrom(JSON.parse(JSON.stringify({ chosen: 'own-1', off: ['google', 'nonsense'], order: ['bing'], all: ['bing', 'mojeek', 'wiby', 'brave'], own: [{ id: 'own-1', name: 'Mine', address: 'https://find.example.com/?q=%s', opens: 'site', short: 'g' }, { id: 'own-2', name: 'Bad', address: 'https://192.168.0.1/?q=%s' }, { id: 'google', name: 'Not Google', address: 'https://evil.example.com/?q=%s' }] })));
assert.deepEqual([kept_.chosen, kept_.off, kept_.all, kept_.own.map((each) => [each.id, each.opens, each.short])], ['own-1', ['google'], ['bing', 'mojeek', 'wiby'], [['own-1', 'here', '']]]);
assert.deepEqual(Q.choicesFrom('x'), Q.CHOICES_AT_FIRST);
assert.equal(Q.enginesOf(kept_)[0].id, 'bing');
const up = Q.moved(Q.CHOICES_AT_FIRST, 'bing', -1);
assert.deepEqual(Q.enginesOf(up).slice(0, 3).map((each) => each.id), ['duckduckgo', 'bing', 'google']);
assert.equal(Q.moved(Q.CHOICES_AT_FIRST, 'duckduckgo', -1), Q.CHOICES_AT_FIRST);
assert.deepEqual(Q.enginesOf(Q.moved(Q.CHOICES_AT_FIRST, 'wiby', 1)).filter((each) => each.group === 'GENERAL').map((each) => each.id), Q.ENGINES.filter((each) => each.group === 'GENERAL').map((each) => each.id), 'and only within its own group');
assert.match(Q.sayBox(box('fog')), /^SEARCH DUCKDUCKGO FOR fog$/);
assert.match(Q.sayBox(box('g fog')), /GOOGLE FOR fog ↗$/);
assert.match(Q.sayBox(box('example.com')), /^GO TO https:\/\/example\.com\/$/);
// A port the server refuses is said before GO, first on the line; the ordinary two are not.
assert.match(Q.sayBox(box('example.com:8080/x')), /^THE SERVER'S EYE ASKS ONLY PORTS 80 AND 443 · GO TO https:\/\/example\.com:8080\/x$/);
for (const typed of ['example.com:443', 'http://example.com:80/', 'https://example.com:443/']) assert.match(Q.sayBox(box(typed)), /^GO TO /, typed);

/* ------------------------------------------------------------------ the built-in pages and the module */
const browser = MODULES.find((module) => module.key === 'browser');
assert.deepEqual({ label: browser.label, href: browser.href, wip: browser.wip }, { label: 'BROWSER', href: '/browser', wip: true });
assert.equal(moduleIsOn(browser, NO_CHOICES), false, 'off the bar until ticked');

function files(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? files(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]));
}
for (const file of [...files('app/lib/seeing'), ...files('app/components/seeing'), 'app/browser/page.tsx']) {
  const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
  // (2026-11-23, on purpose) What keeps the extension up to date asks for the build's own list and files, and nothing else.
  if (file.endsWith('/extension-store.ts')) assert.deepEqual([...source.matchAll(/\bfetch\(([^,]+),/g)].map((each) => each[1]), ["'/api/extension/list'", '`/api/extension/file/${encodeURIComponent(name)}?v=${sha256}`']);
  // The page asks our own routes, and BILLBOARD the art: nothing else in the browser reaches anywhere. (Phase 2, 2026-11-23: it was nothing at all.)
  if (!file.startsWith('app/lib/seeing/server/') && !/\/(?:hook|server-engine|billboards|extension-store)\.ts$/.test(file)) assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket\(/.test(source), `${file} fetches nothing`);
  if (file.endsWith('server-engine.ts')) assert.deepEqual([...source.matchAll(/\bfetch\(([^,]+),/g)].map((m) => m[1]), ['`/api/see/${path}`'], 'the engine asks the site and nobody else');
  // The hook runs in the frame, not here.
  if (!file.endsWith('/hook.ts')) assert.ok(!/dangerouslySetInnerHTML|innerHTML/.test(source), `${file} puts no markup in the site's own page`);
}

(async () => {
  const steps = [];
  const answer = await testEngine.open('see:test', (step) => steps.push(step), new AbortController().signal);
  assert.ok(answer.ok && answer.document.reading.length > 0);
  assert.deepEqual(steps, ['ACQUIRING SOURCE']);
  assert.equal(answer.document.files + answer.document.refused, 0, 'no made-up counts');
  assert.equal((await testEngine.open('see:nowhere', () => {}, new AbortController().signal)).ok, false);
  // A site's check that a person is asking (decision 48): its title alone, or a challenge mark with an answer that turns visitors away.
  const { isBotCheck } = require(`${OUT}bot-check.js`);
  assert.equal(isBotCheck({ title: 'Just a moment...', html: '', status: 403 }), true, 'Cloudflare by its title');
  assert.equal(isBotCheck({ title: 'Attention Required! | Cloudflare', html: '', status: 200 }), true);
  assert.equal(isBotCheck({ title: 'Shop', html: '<script>window._cf_chl_opt={}</script>', status: 403 }), true, 'by its mark, turned away');
  assert.equal(isBotCheck({ title: 'Shop', html: '<script src="https://geo.captcha-delivery.com/c.js"></script>', status: 403 }), true, 'DataDome');
  assert.equal(isBotCheck({ title: 'Shop', html: '<div class="g-recaptcha"></div><script src="https://www.google.com/recaptcha/api.js">', status: 200 }), false, 'a contact form with a CAPTCHA is a page');
  assert.equal(isBotCheck({ title: 'Just a moment in history', html: '', status: 200 }), false, 'a title that only starts so is a page');
  assert.equal(isBotCheck({ title: 'A page about Cloudflare challenges', html: 'challenges.cloudflare.com', status: 200 }), false, 'an article about them is not one');
  assert.equal(isBotCheck({ title: 'Not found', html: '', status: 404 }), false);
  // Round 1's wordings (Reddit twice, Amazon), by their titles alone.
  for (const title of ['Prove your humanity', "You've been blocked by network security", 'You’ve been blocked by network security.', 'Max challenge attempts exceeded']) {
    assert.equal(isBotCheck({ title, html: '', status: null }), true, `round 1's check: ${title}`);
  }
  assert.equal(isBotCheck({ title: 'How to prove your humanity online: a guide', html: '', status: 200 }), false, 'an article that starts so is a page');

  // Part 3: pages that belong in a tab (known-tab.ts): sign-ins, banks and payments from the house's list, round 1's two sites, a check's title.
  const { knownTab, checkTab, KNOWN_TAB, SIGN_IN_LISTS } = require(`${OUT}known-tab.js`);
  // Page code holds its own copy of the house's sign-in list (it never reaches the server's files): held equal to server/sign-ins.ts.
  {
    const ts = require('typescript');
    const source = fs.readFileSync(path.join(ROOT, 'app/lib/seeing/server/sign-ins.ts'), 'utf8');
    const server = {};
    new Function('exports', ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(server);
    for (const name of ['SIGN_IN_HOSTS', 'SIGN_IN_NAMES', 'BANKS']) assert.deepEqual([...SIGN_IN_LISTS[name]], [...server[name]], `known-tab.ts's ${name} is the server's`);
    const { refusesSignIn } = server;
    for (const address of ['https://discord.com/login', 'https://github.com/login/oauth', 'https://github.com/loginx', 'https://id.twitch.tv/', 'https://x.okta.com/', 'https://wise.com/', 'https://example.org/login']) {
      assert.equal(knownTab(address)?.kind === 'sign-in', refusesSignIn(new URL(address)) !== null, `the same answer as the server's for ${address}`);
    }
  }
  assert.equal(knownTab('https://discord.com/channels/@me')?.kind, 'known', 'Discord opens as the tab key');
  assert.equal(knownTab('https://discord.com/login')?.kind, 'sign-in', "Discord's sign-in page is a sign-in first");
  assert.equal(knownTab('https://www.amazon.co.uk/dp/B000')?.kind, 'known', 'Amazon (UK), any page of it');
  assert.equal(knownTab('https://smile.amazon.com/')?.kind, 'known', 'a place inside amazon.com');
  assert.equal(knownTab('https://accounts.google.com/signin')?.kind, 'sign-in', 'a sign-in page');
  assert.equal(knownTab('https://www.paypal.com/checkout')?.kind, 'sign-in', 'a payment page');
  assert.equal(knownTab('https://online.monzo.com/')?.kind, 'sign-in', 'a bank');
  for (const address of ['https://en.wikipedia.org/wiki/Comics', 'https://notdiscord.com/', 'https://amazon.com.example.org/', 'https://github.com/', 'see:test', 'not an address', 'javascript:discord.com']) {
    assert.equal(knownTab(address), null, `shown as usual: ${address}`);
  }
  assert.ok(knownTab('https://discord.com/').line.length > 20 && /TAB/.test(knownTab('https://accounts.google.com/').line), 'each says why');
  assert.ok(KNOWN_TAB.every((each) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(each.site) && each.why === each.why.toUpperCase()), 'the list: plain site names, the why in capitals');
  assert.equal(checkTab('Prove your humanity')?.kind, 'check', 'a check by its title turns into the tab key');
  assert.equal(checkTab('Just a moment...')?.kind, 'check');
  assert.equal(checkTab('Wikipedia, the free encyclopedia'), null);
  assert.equal(checkTab(''), null);
  assert.equal(checkTab(null), null);
  console.log(`BROWSER: addresses, tabs, the frame, ${pairs} pairs over ${THEMES.length} themes, the module`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
