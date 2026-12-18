/*
 * check-export-page: DOWNLOAD MY THINGS, the page in the zip (SPEC-download-my-things.md push 3; app/lib/export/open-me.ts).
 * Runs `exportPage` on the mock account's gathered data and on a hand-made value holding every part, and reads what comes out:
 * its headings, its links, its pictures, its colours, its bytes. Red first: Temp/export/mutate-export-page.cjs.
 *
 * Steps: the runner reads `npx tsc ...` lines inside this comment block.
 *   npx tsc app/lib/export/open-me.ts app/lib/export/mock-export.ts app/lib/export/export-files.ts --outDir Temp/out-export-page --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule --strict
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const OUT = process.env.EXPORT_PAGE_OUT || path.join(ROOT, 'Temp', 'out-export-page');
const TZ_CHILD = process.argv.includes('--render-in-tz');

if (TZ_CHILD) {
  // Before anything is loaded: this child lives in Auckland (UTC+13 in December). If this Node ignores TZ it must say so.
  process.env.TZ = 'Pacific/Auckland';
  assert.equal(new Date('2026-12-03T12:00:00Z').getHours(), 1, 'this machine\'s Node ignores TZ: the local-time plant would pass silently');
}

const lib = (file) => require(path.join(OUT, file));
const { exportPage } = lib('lib/export/open-me.js');
const contents = lib('lib/export/contents.js');
const mock = lib('lib/export/mock-export.js');
const exportFiles = lib('lib/export/export-files.js');
const anchors = lib('lib/forum/anchors.js');

const ME = 'aaaaaaaa-0000-4000-8000-00000000000a';
const MADE = Date.UTC(2026, 11, 18, 9, 30);

async function mockGathered() {
  return contents.gatherMyThings(mock.createMockExportReader(mock.mockExportTables(ME)), { id: ME, anonymous: false });
}

/** What the job hands the page: the files really zipped, and the ones left out. */
function filesOf(gathered) {
  const { files, leftOut } = exportFiles.exportFiles(gathered, mock.MOCK_STORAGE);
  return { files, leftOut };
}

async function mockPage(browser) {
  const gathered = await mockGathered();
  const { files, leftOut } = filesOf(gathered);
  return exportPage({ gathered, made: MADE, files, leftOut, browser });
}

if (TZ_CHILD) {
  mockPage(undefined).then((page) => {
    process.stdout.write(page);
  });
  return;
}

const decode = (text) => text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const words = (html) => decode(html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());

function sections(page) {
  const out = new Map();
  for (const match of page.matchAll(/<section><h2 id="[^"]*">(.*?)<\/h2>([\s\S]*?)<\/section>/g)) out.set(decode(match[1]), match[2]);
  return out;
}
const headingsOf = (page) => [...page.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((match) => decode(match[1]));
const itemsOf = (html) => html.split('<li>').slice(1);
/** Every tag's attributes, as [tag, name, value]. Escaped text has no `<`, so a `<` always opens a real tag. */
function attributes(page) {
  const out = [];
  for (const tag of page.matchAll(/<([a-zA-Z][a-zA-Z0-9]*)((?:\s[^<>]*)?)>/g)) {
    for (const attr of tag[2].matchAll(/([a-zA-Z:-]+)="([^"]*)"/g)) out.push([tag[1], attr[1], decode(attr[2])]);
  }
  return out;
}

// --- colours, worked out from the page's own rules ---
function channel(value) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
function luminance(hex) {
  const text = hex.trim().replace('#', '');
  const full = text.length === 3 ? [...text].map((c) => c + c).join('') : text;
  assert.match(full, /^[0-9a-fA-F]{6}$/, `a hex colour, got ${hex}`);
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
function rules(page) {
  const style = /<style>([\s\S]*?)<\/style>/.exec(page);
  assert.ok(style, 'the page has its style');
  const found = [];
  for (const match of style[1].matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const declarations = {};
    for (const declaration of match[2].split(';')) {
      const colon = declaration.indexOf(':');
      if (colon > 0) declarations[declaration.slice(0, colon).trim()] = declaration.slice(colon + 1).trim();
    }
    found.push({ selector: match[1].trim(), declarations });
  }
  return found;
}
function contrastProblems(page) {
  const all = rules(page);
  const root = all.find((rule) => rule.selector === ':root');
  assert.ok(root, 'the page has its :root colours');
  const resolve = (value) => {
    const match = /^var\((--[\w-]+)\)$/.exec(value);
    if (!match) return value;
    assert.ok(root.declarations[match[1]], `${match[1]} is given in :root`);
    return root.declarations[match[1]];
  };
  const body = all.find((rule) => rule.selector === 'body');
  const paper = resolve(body.declarations.background);
  const problems = [];
  let checked = 0;
  for (const rule of all) {
    if (rule.declarations.color === undefined) continue;
    // A rule that gives its own background is judged on it; every other sits on the body's.
    const on = rule.declarations.background === undefined ? paper : resolve(rule.declarations.background);
    const found = ratio(resolve(rule.declarations.color), on);
    checked += 1;
    if (found < 4.5) problems.push(`${rule.selector}: ${found.toFixed(2)}`);
  }
  assert.ok(checked >= 6, 'the body, headings, links and quiet words each give a colour');
  for (const needed of ['body', 'h1', 'h2', 'a', '.quiet']) assert.ok(all.some((rule) => rule.selector === needed && rule.declarations.color !== undefined), `${needed} gives a colour`);
  return problems;
}

/** A gathered value holding every part, each column filled with a plain stand-in. */
function everyPart() {
  const parts = {};
  for (const part of contents.EXPORT_PARTS) {
    const row = {};
    for (const column of part.columns.split(',')) row[column] = column === 'at' || column.endsWith('_at') ? '2026-12-03T12:00:00Z' : `${part.key}-${column}`;
    parts[part.key] = [row];
  }
  return { member: ME, parts, capped: [], failed: [] };
}

let passed = 0;
async function step(what, run) {
  await run();
  passed += 1;
  console.log(`  ok   ${what}`);
}

process.exitCode = 1;

(async () => {
  const gathered = await mockGathered();
  const { files, leftOut } = filesOf(gathered);
  const page = exportPage({ gathered, made: MADE, files, leftOut, browser: undefined });
  const expectedHeadings = [
    ...contents.EXPORT_PARTS.filter((part) => part.side === 'made').map((part) => part.title),
    'WHAT THE SITE KEEPS ABOUT YOU',
    ...contents.EXPORT_PARTS.filter((part) => part.side === 'kept').map((part) => part.title),
  ];

  await step('one heading per part, made side first, then WHAT THE SITE KEEPS ABOUT YOU and the kept side', () => {
    const found = headingsOf(page);
    assert.deepEqual(found.slice(0, expectedHeadings.length), expectedHeadings);
    assert.ok(found.length > expectedHeadings.length, 'the browser line and the left-out heading follow');
    assert.match(page, /MADE 2026-12-18 09:30 UTC/);
  });

  await step('an empty part says NOTHING YET, a part with rows does not', () => {
    const shown = sections(page);
    let empty = 0;
    for (const part of contents.EXPORT_PARTS) {
      const inner = shown.get(part.title);
      assert.notEqual(inner, undefined, `${part.title} has its section`);
      const rows = gathered.parts[part.key].length;
      if (rows === 0) {
        empty += 1;
        assert.match(inner, /NOTHING YET/, `${part.title} is empty`);
      } else assert.doesNotMatch(inner, /NOTHING YET/, `${part.title} has ${rows} rows`);
    }
    assert.ok(empty >= 5, 'the mock account has several empty parts');
  });

  await step('a post and a reply link back to their own addresses on the site', () => {
    const shown = sections(page);
    const posts = shown.get('YOUR POSTS');
    assert.ok(posts.includes(`href="https://debaser.site${anchors.boardThreadHref('mock-thread-mine')}"`));
    const replies = shown.get('YOUR REPLIES');
    assert.ok(replies.includes(`href="https://debaser.site${anchors.boardCommentHref('mock-reply-mine')}"`));
    assert.ok(replies.includes(`href="https://debaser.site${anchors.boardThreadHref('mock-thread-theirs')}"`), 'the thread the reply sits in');
    assert.match(words(replies), /IN THEIR THREAD/);
    assert.ok(!page.includes('mock-reply-theirs'), 'their reply under yours is nowhere');
  });

  await step("other people's words are absent; their thread's title and their name are there by design", () => {
    for (const text of ['THEIR WORDS.', 'THEIR REPLY UNDER YOURS.', 'THEIR LINE.', 'NOT IN YOUR FILE.']) assert.ok(!page.includes(text), `${text} must not be in the page`);
    assert.ok(page.includes('THEIR THREAD'));
    assert.ok(page.includes('SOMEONE ELSE'));
  });

  await step('the COMMS line is its own row with its UTC time and who it went to', () => {
    const lines = sections(page).get('YOUR COMMS LINES');
    const row = itemsOf(lines).find((each) => each.includes('YOUR LINE.'));
    assert.ok(row, 'the row for YOUR LINE.');
    assert.match(words(row), /^2026-12-03 12:00 UTC TO SOMEONE ELSE YOUR LINE\.$/);
    assert.equal(itemsOf(lines).length, 1, 'only your own line');
  });

  await step("a picture is shown from the zip's own folder by its file's name; the song is linked at its own", () => {
    const picture = files.find((file) => file.part === 'pictures');
    assert.equal(picture.name, 'pictures/0001-PICTURE v1.png');
    const shown = attributes(page);
    const pictures = shown.filter(([tag, name]) => tag === 'img' && name === 'src').map(([, , value]) => value);
    assert.ok(pictures.includes('pictures/0001-PICTURE v1.png') || pictures.includes('pictures/0001-PICTURE%20v1.png'), `pictures shown: ${pictures.join(' | ')}`);
    const song = files.find((file) => file.part === 'songs');
    assert.ok(shown.some(([tag, name, value]) => tag === 'a' && name === 'href' && (decodeURIComponent(value) === song.name)), 'the song is linked at its own name');
    for (const file of files) assert.ok(!decode(page).includes(`${file.folder}/${file.name}`), 'no folder in front twice');
    assert.ok(pictures.every((value) => !value.startsWith('http')));
  });

  await step('a left-out upload is named with its reason and never linked', () => {
    const uploads = sections(page).get('FILES YOU UPLOADED');
    const stored = itemsOf(uploads).find((each) => each.includes('A SITE FILE'));
    const theirs = itemsOf(uploads).find((each) => each.includes('A DRAWING ALREADY ON THE SITE'));
    assert.ok(stored && theirs);
    assert.ok(words(theirs).includes(exportFiles.NOT_YOURS) && words(theirs).includes('NOT IN THE ZIP'));
    assert.ok(words(stored).includes(exportFiles.NOT_STORAGE));
    for (const each of [stored, theirs]) assert.ok(!/<a |<img/.test(each), 'no link, no picture');
    assert.equal(itemsOf(uploads).filter((each) => /<img/.test(each)).length, 1, 'only the upload in the zip is shown');
  });

  await step('every href and src is the site, a file in files, or a # link to something in the page', () => {
    const names = new Set(files.map((file) => file.name));
    const ids = new Set([...page.matchAll(/ id="([^"]*)"/g)].map((match) => match[1]));
    let seen = 0;
    for (const [tag, name, value] of attributes(page)) {
      if (name !== 'href' && name !== 'src') continue;
      seen += 1;
      const ok = value.startsWith('https://debaser.site/') || names.has(decodeURIComponent(value)) || (value.startsWith('#') && ids.has(value.slice(1)));
      assert.ok(ok, `<${tag} ${name}="${value}"> is not an address the page may carry`);
    }
    assert.ok(seen > 20, 'there are links to check');
  });

  await step('a capped part says only the first 200000 are in the file; a failed one says it could not be read, never NOTHING YET', () => {
    assert.equal(contents.MAX_ROWS_PER_PART, 200000);
    const made = { ...gathered, parts: { ...gathered.parts, replies: [], letters: [] }, capped: ['posts'], failed: [{ part: 'replies', message: 'YOUR REPLIES COULD NOT BE READ THIS TIME.' }] };
    const shown = sections(exportPage({ gathered: made, made: MADE, files, leftOut, browser: undefined }));
    assert.match(shown.get('YOUR POSTS'), /ONLY THE FIRST 200000 ARE IN THE FILE/);
    assert.doesNotMatch(shown.get('YOUR REPLIES'), /NOTHING YET/);
    assert.match(shown.get('YOUR REPLIES'), /COULD NOT BE READ THIS TIME/);
    assert.match(shown.get('YOUR LETTERS'), /NOTHING YET/, 'an empty part that did not fail still says NOTHING YET');
  });

  await step("the browser's own copies get headings when sent, and one line saying so when not", () => {
    const without = headingsOf(page);
    assert.ok(!without.includes('YOUR READING PACE') && !without.includes('YOUR DOWNLOADS LIST'));
    assert.match(words(page), /YOUR READING PACE AND YOUR DOWNLOADS LIST: KEPT ONLY IN YOUR BROWSER, AND NOT SENT THIS TIME/);
    const browser = { 'reading-pace': { 'book-one': { wordsPerMinute: 230 } }, downloads: [{ name: 'a-playlist.zip', at: '2026-12-03T12:00:00Z' }, 'plain text line'] };
    const withIt = exportPage({ gathered, made: MADE, files, leftOut, browser });
    const shown = sections(withIt);
    assert.ok(headingsOf(withIt).includes('YOUR READING PACE') && headingsOf(withIt).includes('YOUR DOWNLOADS LIST'));
    assert.match(words(shown.get('YOUR READING PACE')), /book-one .*230/);
    assert.match(words(shown.get('YOUR DOWNLOADS LIST')), /a-playlist\.zip/);
    assert.match(words(shown.get('YOUR DOWNLOADS LIST')), /plain text line/);
    assert.doesNotMatch(words(withIt), /AND NOT SENT THIS TIME/);
    const oneOnly = exportPage({ gathered, made: MADE, files, leftOut, browser: { downloads: [] } });
    assert.match(sections(oneOnly).get('YOUR DOWNLOADS LIST'), /NOTHING YET/);
    assert.match(words(oneOnly), /YOUR READING PACE: KEPT ONLY IN YOUR BROWSER, AND NOT SENT THIS TIME/);
  });

  await step('a hand-made value holding every part: every heading and a row in each, no NOTHING YET', () => {
    const every = everyPart();
    const text = exportPage({ gathered: every, made: MADE, files: [], leftOut: [], browser: undefined });
    assert.deepEqual(headingsOf(text).slice(0, expectedHeadings.length), expectedHeadings);
    assert.doesNotMatch(text, /NOTHING YET/);
    const shown = sections(text);
    for (const part of contents.EXPORT_PARTS) assert.ok(itemsOf(shown.get(part.title)).length >= 1, `${part.title} lists its row`);
    assert.match(words(shown.get('YOUR CHARACTERS')), /2026-12-03 12:00 UTC/);
    assert.ok(attributes(text).every(([, name]) => !name.startsWith('on')));
  });

  await step('odd rows (a date x, no dates, numbers and objects for text, a loop, null) render without a throw', () => {
    const loop = {};
    loop.self = loop;
    const odd = [{ id: 1, title: { a: 1 }, body: 42, created_at: 'x', tags: 5 }, {}, null, 5, 'text', [1, 2], { id: null, created_at: null, thread_id: loop, name: loop }, { created_at: 12345678, saved_at: {}, items: 'x' }];
    const parts = {};
    for (const part of contents.EXPORT_PARTS) parts[part.key] = odd;
    const gatheredOdd = { member: 7, parts, capped: [5, 'posts'], failed: [null, { part: 'docs' }, 'x'] };
    for (const browser of [null, [], 5, 'x', { 'reading-pace': null, downloads: loop }, { downloads: [null, 3, loop] }, undefined]) {
      const text = exportPage({ gathered: gatheredOdd, made: MADE, files: files, leftOut, browser });
      assert.ok(headingsOf(text).includes('YOUR POSTS'), 'the sections still came out');
      assert.ok(/[> ]x[< ]/.test(text), 'a date that is not a date is written as it came');
    }
    for (const made of [Number.NaN, Infinity, 'x', 1e20, undefined]) assert.equal(typeof exportPage({ gathered, made, files, leftOut, browser: undefined }), 'string');
    for (const junk of [{}, null, undefined, { parts: null }, { parts: { posts: 'x' } }, { parts: [] }]) {
      assert.equal(typeof exportPage({ gathered: junk, made: MADE, files: null, leftOut: undefined, browser: null }), 'string');
    }
  });

  await step('a script in a body, a quote in a title and a hostile id come out escaped', () => {
    const hostile = structuredClone(gathered);
    hostile.parts.posts[0].body = '<script>alert(1)</script>';
    hostile.parts.posts[0].title = 'He said "hi" & \'bye\' <b>';
    hostile.parts.posts[0].id = 'p"><img src=x onerror=alert(1)>';
    hostile.parts.replies[0].body = '</li></ul><script src=//evil.test/x.js></script>';
    const text = exportPage({ gathered: hostile, made: MADE, files, leftOut, browser: { downloads: ['<script>x</script>', { '"><i onclick=1>': 'y' }] } });
    assert.ok(text.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(text.includes('He said &quot;hi&quot; &amp; &#39;bye&#39; &lt;b&gt;'));
    assert.doesNotMatch(text, /<script/i);
    assert.ok(attributes(text).every(([, name]) => !name.startsWith('on')), 'no on... attribute inside a tag');
    assert.ok(!/<img src=x/.test(text), 'the id never opens a tag');
    assert.ok(!/<i\b/.test(text), 'a browser key never opens a tag');
    assert.ok(text.includes('&quot;&gt;&lt;img src=x onerror=alert(1)&gt;'), 'the id is in its link, escaped');
  });

  await step('nothing is loaded from outside, and no script anywhere', () => {
    assert.doesNotMatch(page, /<script/i);
    assert.doesNotMatch(page, /@import|url\(http|src="http|font-face/i);
    assert.ok(attributes(page).every(([, name]) => !name.startsWith('on')));
    assert.doesNotMatch(rules(page).map((rule) => JSON.stringify(rule)).join(''), /https?:/, 'no address in a style');
    for (const [tag, name, value] of attributes(page)) if (name === 'src') assert.ok(!/^[a-z]+:/i.test(value), `<${tag} src="${value}"> has no scheme`);
  });

  await step('every text colour is at least 4.5:1 against what it sits on, from the page\'s own rules', () => {
    assert.deepEqual(contrastProblems(page), []);
  });

  await step('the same input twice gives the same bytes', async () => {
    assert.equal(await mockPage(undefined), page);
    assert.equal(exportPage({ gathered, made: MADE, files, leftOut, browser: { downloads: [1] } }), exportPage({ gathered, made: MADE, files, leftOut, browser: { downloads: [1] } }));
  });

  await step('dates are UTC text on a machine in Auckland too', () => {
    const child = spawnSync(process.execPath, [__filename, '--render-in-tz'], { env: { ...process.env, TZ: 'Pacific/Auckland', EXPORT_PAGE_OUT: OUT }, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    assert.equal(child.status, 0, `the Auckland child ran: ${child.stderr}`);
    assert.ok(child.stdout.includes('2026-12-03 12:00 UTC'), 'the child wrote the UTC time');
    assert.equal(child.stdout, page, 'the same bytes in Auckland as here');
  });

  // Last: it adds to the loaded list of parts.
  await step('a part added later, with no renderer of its own, is listed as plain rows', () => {
    contents.EXPORT_PARTS.push({ key: 'visits-test', title: 'TEST VISITS', side: 'kept', table: 'user_visits', owner: 'person', columns: 'at,address', order: ['at'] });
    const later = structuredClone(gathered);
    later.parts['visits-test'] = [{ at: '2026-12-03T12:00:00Z', address: 'https://visits.test/one' }, { at: '2026-12-04T08:15:00Z', address: 'https://visits.test/two' }];
    const text = exportPage({ gathered: later, made: MADE, files, leftOut, browser: undefined });
    const found = headingsOf(text);
    assert.ok(found.indexOf('TEST VISITS') > found.indexOf('WHAT THE SITE KEEPS ABOUT YOU'), 'under the kept side');
    const shown = sections(text).get('TEST VISITS');
    assert.equal(itemsOf(shown).length, 2);
    assert.ok(words(shown).includes('https://visits.test/one') && words(shown).includes('2026-12-04 08:15 UTC'));
    assert.ok(words(shown).includes('https://visits.test/two'));
    assert.doesNotMatch(shown, /NOTHING YET/);
  });

  console.log(`check-export-page: ${passed} steps passed`);
  process.exitCode = 0;
})().catch((failure) => {
  console.error(failure);
  process.exitCode = 1;
});
