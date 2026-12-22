/*
 * HISTORY, lines brought in (SPEC-bring-your-history.md, step 1; l2-history-1): the Takeout reader, the keeping rules, the
 * import run, ARRANGE BY and SHOW, and the promises in /privacy and DOWNLOAD MY THINGS, proved by running them.
 *   npx tsc app/lib/history/visits/visit-address.ts app/lib/history/visits/takeout-visits.ts app/lib/history/visits/visits-core.ts app/lib/history/visits/import-run.ts app/lib/history/visits/arrange.ts app/lib/export/contents.ts app/lib/history/visits/account-guards.ts --rootDir app/lib --outDir Temp/history-visits-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-history-visits.cjs
 *
 * - the never-brought-in site lists are the extension's own, line for line
 * - an address loses its #, its keys and sign-in codes; this computer, the home network, bare numbers and bank/sign-in sites are refused
 * - the Takeout reader: watch-history JSON and HTML, YouTube and YouTube Music, adverts and removed videos passed over, Watch Later's CSV
 *   (only by its name), a playlist CSV that is not Watch Later and a wrong file are refused in plain words
 * - keeping: the same line twice is one; overlapping files make no second line; a line known only by its day gives way to its time;
 *   FORGET refuses later lines; DON'T LEARN keeps them
 * - the run: progress, STOP, a second import adds nothing, PAUSED stops it, the summary counts came in / already there / could not be read
 * - ARRANGE BY groups with counts of the person's own lines; SHOW chips add up and come off one at a time; a search reads title, maker and site
 * - the files: /privacy says what is true, the three tables are export parts (owner only, no one else's rows), nothing here uploads a file
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const out = path.join(__dirname, 'history-visits-out');
const visits = require(path.join(out, 'history/visits/visit-address.js'));
const takeout = require(path.join(out, 'history/visits/takeout-visits.js'));
const core = require(path.join(out, 'history/visits/visits-core.js'));
const run = require(path.join(out, 'history/visits/import-run.js'));
const arr = require(path.join(out, 'history/visits/arrange.js'));
const exportContents = require(path.join(out, 'export/contents.js'));
const types = require(path.join(out, 'history/visits/types.js'));

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const NOW = Date.parse('2026-12-18T12:00:00Z');
let steps = 0;
const step = async (name, fn) => {
  await fn();
  steps += 1;
  console.log(`  ok  ${name}`);
};

(async () => {
  await step('the never-brought-in lists are the extension\'s own', () => {
    const sites = read('extension/sites.js');
    const grab = (name) => [...sites.match(new RegExp(`export const ${name} = \\[([\\s\\S]*?)\\];`))[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const ours = require(path.join(out, 'history/visits/never-sites.js'));
    assert.deepEqual([...ours.NEVER_HOSTS], grab('NEVER_HOSTS'));
    assert.deepEqual([...ours.NEVER_NAMES], grab('NEVER_NAMES'));
  });

  await step('an address is cleaned, and what must not be kept is refused', () => {
    assert.equal(visits.visitAddress('https://example.com/a?b=1#top'), 'https://example.com/a?b=1', 'no # part');
    assert.equal(visits.visitAddress('https://example.com/a?token=abc&x=1&sessionid=2&q=ok'), 'https://example.com/a?x=1&q=ok', 'keys and sign-in codes dropped, the rest kept');
    assert.equal(visits.visitAddress('https://example.com/a?code=1'), 'https://example.com/a', 'a query of only secrets is gone');
    for (const bad of ['http://my.localhost/', 'http://127.0.0.1/x', 'http://192.168.1.4/router', 'https://nas.local/files', 'https://printer.home/', 'https://x.ts.net/a', 'https://nodot/a', 'https://user:pw@example.com/', 'ftp://example.com/a', 'javascript:alert(1)', 'https://example.com/\n', 5, null])
      assert.equal(visits.visitAddress(bad), null, String(bad));
    assert.equal(visits.neverBroughtIn('https://accounts.google.com/signin'), true);
    assert.equal(visits.neverBroughtIn('https://www.paypal.com/myaccount'), true);
    assert.equal(visits.neverBroughtIn('https://secure.barclays.co.uk/x'), true, 'a bank, by name');
    assert.equal(visits.neverBroughtIn('https://github.com/login'), true);
    assert.equal(visits.neverBroughtIn('https://github.com/user/repo'), false);
    assert.equal(visits.neverBroughtIn('https://www.youtube.com/watch?v=abc'), false);
    assert.equal(visits.siteOfAddress('https://www.Example.com/x'), 'example.com');
    assert.equal(visits.siteUnder('music.youtube.com', 'youtube.com'), true);
    assert.equal(visits.siteUnder('notyoutube.com', 'youtube.com'), false);
  });

  const entry = (over) => ({ header: 'YouTube', title: 'Watched Lathe basics', titleUrl: 'https://www.youtube.com/watch?v=aaaaaaaaaaa&list=PLx&t=30', subtitles: [{ name: 'Bench Notes', url: 'https://www.youtube.com/channel/UCx' }], time: '2026-12-01T10:00:00.000Z', products: ['YouTube'], ...over });
  const json = JSON.stringify([
    entry({}),
    entry({ title: 'Watched A song', header: 'YouTube Music', titleUrl: 'https://music.youtube.com/watch?v=bbbbbbbbbbb', subtitles: [{ name: 'Tape Loop - Topic' }], time: '2026-12-02T10:00:00.000Z' }),
    entry({ title: 'Watched An advert', titleUrl: 'https://www.youtube.com/watch?v=ccccccccccc', details: [{ name: 'From Google Ads' }] }),
    { header: 'YouTube', title: 'Watched a video that has been removed', time: '2026-12-03T10:00:00.000Z' },
    entry({ time: 'yesterday-ish', titleUrl: 'https://www.youtube.com/watch?v=ddddddddddd' }),
    entry({ title: 'Watched a Short', titleUrl: 'https://www.youtube.com/shorts/eeeeeeeeeee', time: '2026-12-04T10:00:00.000Z', subtitles: undefined }),
    { header: 'Search', title: 'Searched for lathes', time: '2026-12-01T10:00:00.000Z' },
    'junk',
  ]);

  await step('watch-history.json: watches in, adverts and other products passed over, removed videos counted as unreadable', () => {
    const file = takeout.readTakeoutFile('watch-history.json', json);
    assert.equal(file.ok, true);
    assert.equal(file.kind, 'history');
    assert.equal(file.lines.length, 3);
    assert.deepEqual(file.lines[0], { source: 'youtube', address: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', title: 'Lathe basics', maker: 'Bench Notes', at: Date.parse('2026-12-01T10:00:00.000Z') }, 'list and time-in-video dropped; "Watched" is Google\'s word, not the title\'s');
    assert.equal(file.lines[1].source, 'youtube-music');
    assert.equal(file.lines[1].address, 'https://music.youtube.com/watch?v=bbbbbbbbbbb');
    assert.equal(file.lines[2].address, 'https://www.youtube.com/shorts/eeeeeeeeeee');
    assert.equal(file.lines[2].maker, '');
    assert.equal(file.unreadable, 2, 'the removed video and the undated watch');
  });

  await step('watch-history.html reads the same way', () => {
    const cell = (title, channel, date, id) => `<div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">Watched&nbsp;<a href="https://www.youtube.com/watch?v=${id}">${title}</a><br><a href="https://www.youtube.com/channel/UCxxxx">${channel}</a><br>${date}</div>`;
    const html = `<html><body><div class="mdl-grid">${cell('Rusty &amp; true', 'Workshop Wanda', 'Oct 1, 2026, 12:34:56&#8239;PM GMT', 'fffffffffff')}${cell('Second', 'Bench Notes', 'Oct 2, 2026, 1:00:00 PM GMT', 'ggggggggggg')}</div></body></html>`;
    const file = takeout.readTakeoutFile('watch-history.html', html);
    assert.equal(file.ok, true);
    assert.equal(file.lines.length, 2);
    assert.equal(file.lines[0].title, 'Rusty & true');
    assert.equal(file.lines[0].maker, 'Workshop Wanda');
    assert.equal(file.lines[0].address, 'https://www.youtube.com/watch?v=fffffffffff');
  });

  await step('Watch Later: only the file named for it, with Google\'s header; a playlist or a wrong file is refused in words', () => {
    const csv = 'Video ID,Playlist video creation timestamp\r\naaaaaaaaaaa,2026-11-01T10:00:00+00:00\r\nhhhhhhhhhhh,2026-11-02T10:00:00+00:00\r\nbad id!,2026-11-02T10:00:00+00:00\r\n';
    const file = takeout.readTakeoutFile('Watch later-videos.csv', csv);
    assert.equal(file.ok, true);
    assert.equal(file.kind, 'watch-later');
    assert.equal(file.lines.length, 2);
    assert.equal(file.lines[0].address, 'https://www.youtube.com/watch?v=aaaaaaaaaaa');
    assert.equal(file.unreadable, 1);
    const playlist = takeout.readTakeoutFile('Favourites-videos.csv', csv);
    assert.equal(playlist.ok, false);
    assert.match(playlist.problem, /PLAYLIST, NOT YOUR WATCH LATER/);
    assert.equal(takeout.readTakeoutFile('notes.txt', 'hello').ok, false);
    assert.equal(takeout.readTakeoutFile('watch-history.json', '[]').ok, false, 'an empty list says what to do');
    assert.match(takeout.readTakeoutFile('watch-history.json', '[]').problem, /SET HISTORY TO JSON/);
    assert.equal(takeout.readTakeoutFile('watch-history.json', '{"a":1}').ok, false);
    assert.equal(takeout.readTakeoutFile('Watch later-videos.csv', 'a,b\n1,2').ok, false);
  });

  await step('HTML times: zone words read (BST, CET, JST...), IST refused rather than guessed, a JSON hint when any line was unreadable', () => {
    const cell = (date, id) => `<div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">Watched <a href="https://www.youtube.com/watch?v=${id}">T ${id}</a><br><a href="https://www.youtube.com/channel/UCxxxx">C</a><br>${date}</div>`;
    const html = (...cells) => `<html><body><div class="mdl-grid">${cells.join('')}</div></body></html>`;
    assert.equal(takeout.htmlTime('Jul 1, 2024, 10:15:30 PM BST'), Date.parse('2024-07-01T21:15:30Z'), 'BST is an hour ahead of UTC');
    assert.equal(takeout.htmlTime('Jan 1, 2024, 10:15:30 PM CET'), Date.parse('2024-01-01T21:15:30Z'));
    assert.equal(takeout.htmlTime('Jul 1, 2024, 10:15:30 AM JST'), Date.parse('2024-07-01T01:15:30Z'));
    assert.equal(takeout.htmlTime('Jul 1, 2024, 10:15:30 AM ACST'), Date.parse('2024-07-01T00:45:30Z'), 'half-hour zones');
    assert.equal(takeout.htmlTime('Jul 1, 2024, 10:15:30 AM GMT'), Date.parse('2024-07-01T10:15:30Z'));
    assert.ok(Number.isNaN(takeout.htmlTime('Jul 1, 2024, 10:15:30 AM IST')), 'three different zones: not guessed');
    const ok = takeout.readTakeoutFile('watch-history.html', html(cell('Jul 1, 2024, 10:15:30\u202fPM BST', 'iiiiiiiiiii')));
    assert.equal(ok.lines.length, 1);
    assert.equal(ok.lines[0].at, Date.parse('2024-07-01T21:15:30Z'));
    assert.equal(ok.hint, undefined);
    const mixed = takeout.readTakeoutFile('watch-history.html', html(cell('Jul 1, 2024, 10:15:30 PM BST', 'jjjjjjjjjjj'), cell('Jul 1, 2024, 10:15:30 PM IST', 'kkkkkkkkkkk')));
    assert.equal(mixed.lines.length, 1);
    assert.equal(mixed.unreadable, 1);
    assert.match(mixed.hint, /SET HISTORY TO JSON/, 'the hint fires when some lines were unreadable, not only when none came in');
  });

  await step('HTML then JSON is one line: times are compared at whole seconds', () => {
    const jsonFile = takeout.readTakeoutFile('watch-history.json', JSON.stringify([entry({ time: '2026-12-01T10:00:00.757Z' })]));
    assert.equal(jsonFile.lines[0].at % 1000, 0);
    const cell = '<div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">Watched <a href="https://www.youtube.com/watch?v=aaaaaaaaaaa">Lathe basics</a><br><a href="https://www.youtube.com/channel/UCx">Bench Notes</a><br>Dec 1, 2026, 10:00:00 AM GMT</div>';
    const htmlFile = takeout.readTakeoutFile('watch-history.html', '<html><body><div class="mdl-grid">' + cell + '</div></body></html>');
    assert.equal(htmlFile.lines[0].at, jsonFile.lines[0].at);
    let { state } = core.addVisits(core.EMPTY_STATE, htmlFile.lines.map((l) => ({ ...l })), NOW);
    const again = core.addVisits(state, [{ source: 'youtube', address: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', title: 'T', maker: 'M', at: Date.parse('2026-12-01T10:00:00.757Z') }], NOW);
    assert.deepEqual(again.result, { added: 0, had: 1, refused: 0 }, 'a raw millisecond time from anywhere makes no second line');
  });

  await step('a removed video is not a date problem; a YouTube Music watch is the same line from the JSON and the HTML', () => {
    const cell = (header, date, id, extra = '') => `<div class="outer-cell mdl-cell"><div class="mdl-grid"><div class="header-cell mdl-cell mdl-cell--12-col"><p class="mdl-typography--title">${header}<br></p></div><div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">Watched <a href="https://www.youtube.com/watch?v=${id}">T ${id}</a><br><a href="https://www.youtube.com/channel/UCx">C</a><br>${date}${extra}</div></div></div>`;
    const removed = '<div class="outer-cell mdl-cell"><div class="mdl-grid"><div class="header-cell mdl-cell mdl-cell--12-col"><p class="mdl-typography--title">YouTube<br></p></div><div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">Watched a video that has been removed<br>Dec 1, 2026, 10:00:00 AM GMT</div></div></div>';
    const html = takeout.readTakeoutFile('watch-history.html', '<html><body>' + cell('YouTube', 'Dec 1, 2026, 10:00:00 AM GMT', 'vvvvvvvvvvv') + cell('YouTube Music', 'Dec 2, 2026, 10:00:00 AM GMT', 'mmmmmmmmmmm') + removed + '</body></html>');
    assert.equal(html.lines.length, 2);
    assert.equal(html.unreadable, 1, 'the removed video is counted');
    assert.equal(html.hint, undefined, 'and is not blamed on dates');
    assert.equal(html.lines[1].source, 'youtube-music', "the entry's own header says it is music");
    const json = takeout.readTakeoutFile('watch-history.json', JSON.stringify([
      entry({ titleUrl: 'https://www.youtube.com/watch?v=vvvvvvvvvvv', time: '2026-12-01T10:00:00.412Z' }),
      entry({ header: 'YouTube Music', titleUrl: 'https://www.youtube.com/watch?v=mmmmmmmmmmm', time: '2026-12-02T10:00:00.9Z' }),
    ]));
    assert.deepEqual(json.lines.map((l) => l.address), html.lines.map((l) => l.address), 'the same address from either reader');
    let { state } = core.addVisits(core.EMPTY_STATE, html.lines, NOW);
    const both = core.addVisits(state, json.lines, NOW);
    assert.deepEqual(both.result, { added: 0, had: 2, refused: 0 }, 'HTML then JSON adds nothing, music included');
    const bad = takeout.readTakeoutFile('watch-history.html', '<html><body>' + cell('YouTube', 'Dec 1, 2026, 10:00:00 AM IST', 'wwwwwwwwwww') + '</body></html>');
    assert.match(bad.hint, /1 LINES .* HAD A DATE THAT COULD NOT BE READ/, 'a real date problem still says so');
  });

  await step('Watch Later keeps PAUSE and FORGET like the watches: refused when paused, none from a forgotten site, FORGET takes the site\'s lines, a removed marker stays', () => {
    const lines = [{ address: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', addedAt: 1 }, { address: 'https://www.youtube.com/watch?v=bbbbbbbbbbb', addedAt: 2 }];
    let done = core.addLater([], lines, []);
    assert.deepEqual(done.result, { added: 2, had: 0, refused: 0 });
    assert.deepEqual(core.addLater(done.rows, lines, []).result, { added: 0, had: 2, refused: 0 });
    const marker = done.rows.map((row, n) => (n === 0 ? { ...row, removed: true } : row));
    assert.deepEqual(core.addLater(marker, lines, []).result, { added: 0, had: 2, refused: 0 }, 'a line taken away is never brought back');
    const forgotten = core.addLater([], lines, [{ site: 'youtube.com', rule: 'forget' }]);
    assert.deepEqual(forgotten.result, { added: 0, had: 0, refused: 2 });
    assert.deepEqual(core.addLater([], lines, [{ site: 'youtube.com', rule: 'dont-learn' }]).result, { added: 2, had: 0, refused: 0 }, "DON'T LEARN keeps lines");
    assert.equal(core.laterWithoutSite(done.rows, 'youtube.com').length, 0, 'FORGET takes the site\'s Watch Later lines');
    assert.equal(core.laterWithoutSite(done.rows, 'example.com').length, 2);
  });

  const empty = core.EMPTY_STATE;
  const line = (over) => ({ source: 'youtube', address: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', title: 'T', maker: 'M', at: Date.parse('2026-12-01T10:00:00Z'), ...over });

  await step('keeping: the same line twice is one, overlapping lines add only what is new, refusals are counted', () => {
    let { state, result } = core.addVisits(empty, [line({}), line({}), line({ at: line({}).at + 60000 })], NOW);
    assert.deepEqual(result, { added: 2, had: 1, refused: 0 });
    ({ state, result } = core.addVisits(state, [line({}), line({ address: 'https://www.youtube.com/watch?v=zzzzzzzzzzz' })], NOW));
    assert.deepEqual(result, { added: 1, had: 1, refused: 0 });
    ({ result } = core.addVisits(state, [line({ address: 'http://my.localhost/' }), line({ address: 'https://accounts.google.com/x' }), line({ at: NOW + 3 * 86_400_000 }), line({ at: 5 }), line({ source: 'tv' })], NOW));
    assert.deepEqual(result, { added: 0, had: 0, refused: 5 }, 'this computer, a sign-in site, the far future, before 2000, an unknown source');
    assert.equal(state.visits.length, 3);
  });

  await step('a line known only by its day gives way to the same address with its time; its day does not double a timed line', () => {
    const day = line({ dayOnly: true, at: Date.parse('2026-12-01T00:00:00Z') });
    let { state } = core.addVisits(empty, [day], NOW);
    assert.equal(state.visits.length, 1);
    ({ state } = core.addVisits(state, [line({})], NOW));
    assert.equal(state.visits.length, 1, 'the day line made way');
    assert.equal(state.visits[0].dayOnly, false);
    const { result } = core.addVisits(state, [day], NOW);
    assert.deepEqual(result, { added: 0, had: 1, refused: 0 });
  });

  await step('FORGET erases a site (and what is under it) and refuses it later; DON\'T LEARN keeps its lines', () => {
    let { state } = core.addVisits(empty, [line({}), line({ address: 'https://music.youtube.com/watch?v=bbbbbbbbbbb', source: 'youtube-music' }), line({ address: 'https://example.com/a', source: 'browser' })], NOW);
    const made = core.setRule(state, 'www.YouTube.com', 'forget');
    assert.equal(made.gone, 2);
    assert.deepEqual(made.state.visits.map((visit) => visit.site), ['example.com']);
    const again = core.addVisits(made.state, [line({})], NOW);
    assert.deepEqual(again.result, { added: 0, had: 0, refused: 1 }, 'never taken again');
    const quiet = core.setRule(state, 'example.com', 'dont-learn');
    assert.equal(quiet.gone, 0);
    assert.equal(quiet.state.visits.length, 3);
    assert.throws(() => core.setRule(state, 'not a site', 'forget'));
  });

  const repoOver = (initial) => {
    let state = initial ?? core.EMPTY_STATE;
    let paused = false;
    let later = [];
    const calls = { add: 0 };
    return {
      get state() { return state; },
      pause(on) { paused = on; },
      calls,
      async add(lines) {
        calls.add += 1;
        if (paused) throw new types.HistoryPaused('paused');
        const done = core.addVisits(state, lines, NOW);
        state = done.state;
        return done.result;
      },
      async addSaved(lines) {
        if (paused) throw new types.HistoryPaused('paused');
        const done = core.addLater(later, lines, state.rules);
        later = done.rows;
        return done.result;
      },
      get later() { return later; },
    };
  };
  const fileOf = (name, text) => ({ name, size: text.length, text: async () => text });
  const many = JSON.stringify(Array.from({ length: 1300 }, (_, n) => entry({ titleUrl: `https://www.youtube.com/watch?v=v${String(n).padStart(10, '0')}`, time: new Date(Date.parse('2026-01-01T00:00:00Z') + n * 60000).toISOString() })));

  await step('the run: progress in chunks, a second import adds nothing, the summary counts', async () => {
    const repo = repoOver();
    const seen = [];
    const first = await run.runImport(repo, [fileOf('watch-history.json', many), fileOf('Watch later-videos.csv', 'Video ID,Playlist video creation timestamp\naaaaaaaaaaa,2026-11-01T10:00:00Z\n')], (p) => seen.push(`${p.file}:${p.done}/${p.total}`), () => false);
    assert.equal(first.added, 1300 + 1);
    assert.equal(first.had, 0);
    assert.equal(first.unreadable, 0);
    assert.deepEqual(seen.filter((s) => s.startsWith('watch-history')), ['watch-history.json:0/1300', 'watch-history.json:500/1300', 'watch-history.json:1000/1300', 'watch-history.json:1300/1300']);
    const second = await run.runImport(repo, [fileOf('watch-history.json', many)], () => undefined, () => false);
    assert.deepEqual([second.added, second.had], [0, 1300], 'importing twice never makes a second line');
    assert.equal(repo.state.visits.length, 1300);
    assert.match(run.summaryWords(second), /0 CAME IN, 1300 WERE ALREADY THERE, 0 COULD NOT BE READ/);
    const fresh = await run.runImport(repo, [fileOf('watch-history.json', json)], () => undefined, () => false);
    assert.deepEqual([fresh.added, fresh.had, fresh.unreadable], [3, 0, 2], 'a file with new lines adds them');
    const overlap = await run.runImport(repo, [fileOf('watch-history.json', json), fileOf('watch-history.json', many)], () => undefined, () => false);
    assert.deepEqual([overlap.added, overlap.had], [0, 1303], 'files that overlap, in any order, add only what is new');
  });

  await step('STOP leaves what came in; PAUSED stops with a say; a bad or huge file is named and the rest carry on', async () => {
    const repo = repoOver();
    let calls = 0;
    const stopped = await run.runImport(repo, [fileOf('watch-history.json', many)], () => (calls += 1), () => calls >= 2);
    assert.equal(stopped.stopped, true);
    assert.equal(stopped.added, 500, 'one chunk came in before STOP');
    assert.match(run.summaryWords(stopped), /^STOPPED\. 500 CAME IN/);
    const paused = repoOver();
    paused.pause(true);
    const wait = await run.runImport(paused, [fileOf('watch-history.json', many)], () => undefined, () => false);
    assert.equal(wait.paused, true);
    assert.equal(wait.added, 0);
    assert.match(run.summaryWords(wait), /HISTORY IS PAUSED/);
    const mixed = await run.runImport(repoOver(), [fileOf('nonsense.txt', 'hello'), { name: 'huge.json', size: 300 * 1024 * 1024, text: async () => '' }, fileOf('watch-history.json', json)], () => undefined, () => false);
    assert.equal(mixed.problems.length, 2);
    assert.match(mixed.problems[1], /TOO BIG/);
    assert.equal(mixed.added, 3, 'the good file was still read');
  });

  await step('a paused history takes no Watch Later line either, whatever the file order', async () => {
    const repo = repoOver();
    repo.pause(true);
    await run.runImport(repo, [fileOf('Watch later-videos.csv', 'Video ID,Playlist video creation timestamp\naaaaaaaaaaa,2026-11-01T10:00:00Z\n')], () => undefined, () => false).then((sum) => {
      assert.equal(sum.paused, true);
      assert.equal(sum.added, 0);
      assert.equal(repo.later.length, 0, 'nothing written while paused');
    });
  });

  const play = (id, over) => ({ id, kind: 'song', ref: '/assets/audio/a.mp3', title: 'A SONG', maker: 'ME', picture: null, how: 'yourself', whereLabel: '', whereHref: null, addedBy: null, addedByName: '', roomId: null, queueEntryId: null, letterId: null, sourceRef: null, playedAt: '2026-12-01T09:00:00.000Z', stoppedAt: null, leftAtSeconds: null, lengthSeconds: null, ...over });
  const visit = (id, over) => ({ id, source: 'youtube', browser: '', address: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', site: 'youtube.com', title: 'Lathe basics', maker: 'Bench Notes', visitedAt: '2026-12-01T10:00:00.000Z', dayOnly: false, ...over });
  const lines = [
    arr.lineOfPlay(play('1')),
    arr.lineOfPlay(play('2', { kind: 'video', ref: 'https://www.twitch.tv/x', title: 'A STREAM', leftAtSeconds: 95, lengthSeconds: 100 })),
    arr.lineOfPlay(play('3', { kind: 'video', ref: 'https://vimeo.com/1', title: 'HALF', leftAtSeconds: 10, lengthSeconds: 100 })),
    arr.lineOfVisit(visit('1')),
    arr.lineOfVisit(visit('2', { title: 'Rusty lathe', visitedAt: '2026-12-02T10:00:00.000Z' })),
    arr.lineOfVisit(visit('3', { source: 'youtube-music', title: 'A tune', maker: 'Tape Loop', site: 'music.youtube.com', visitedAt: '2026-12-02T11:00:00.000Z' })),
    arr.lineOfVisit(visit('4', { source: 'browser', site: 'example.com', title: 'A page', maker: '', visitedAt: '2026-12-03T10:00:00.000Z' })),
  ];

  await step('ARRANGE BY: groups of the person\'s own lines, counted, the biggest first; DAY keeps plays and lines under one heading', () => {
    const now = new Date('2026-12-04T12:00:00');
    const bySource = arr.arrange(lines, 'source', now);
    assert.deepEqual(bySource.map((g) => [g.label, g.lines.length]), [['DEBASER', 3], ['YOUTUBE', 2], ['BROWSER PAGE', 1], ['YOUTUBE MUSIC', 1]]);
    assert.deepEqual(arr.arrange(lines, 'kind', now).map((g) => [g.label, g.lines.length]), [['VIDEO', 4], ['MUSIC', 2], ['PAGE', 1]]);
    assert.deepEqual(arr.arrange(lines, 'site', now).find((g) => g.label === 'YOUTUBE.COM').lines.length, 2);
    assert.equal(arr.arrange(lines, 'maker', now).find((g) => g.label === 'NO NAME GIVEN').lines.length, 1);
    assert.equal(bySource[0].lines[0].at >= bySource[0].lines[1].at, true, 'newest first inside a group');
    const days = arr.arrangeDays(lines, now);
    assert.deepEqual(days.map((d) => d.key), ['2026-12-03', '2026-12-02', '2026-12-01']);
    assert.equal(days.reduce((n, d) => n + d.entries.length, 0), 7);
    assert.ok(days[2].entries.some((e) => e.kind === 'visit') && days[2].entries.some((e) => e.kind === 'play'), 'one day holds both');
  });

  await step('SHOW: chips add up, come off one at a time; finished only for plays that know; dates and words narrow', () => {
    const show = (over) => ({ ...arr.SHOW_ALL, ...over });
    const count = (s) => lines.filter((l) => arr.passesShow(l, s)).length;
    assert.equal(count(arr.SHOW_ALL), 7);
    assert.equal(count(show({ sources: ['youtube'] })), 2);
    assert.equal(count(show({ sources: ['youtube', 'browser'] })), 3, 'sources add up');
    assert.equal(count(show({ sources: ['youtube', 'site'], kinds: ['video'] })), 4, 'and narrow with a kind');
    assert.equal(count(show({ finished: 'yes' })), 1);
    assert.equal(count(show({ finished: 'no' })), 1, 'a line that never says is neither');
    assert.equal(count(show({ text: 'lathe' })), 2);
    assert.equal(count(show({ text: 'bench lathe' })), 2, 'all the words, in title, maker or site');
    assert.equal(count(show({ text: 'example' })), 1, 'a site');
    assert.equal(count(show({ from: '2026-12-02', to: '2026-12-02' })), 2);
    const combined = show({ sources: ['youtube'], kinds: ['video'], finished: 'no', text: 'x' });
    const chips = arr.showChips(combined);
    assert.equal(chips.length, 4);
    for (const chip of chips) assert.equal(arr.showChips(chip.without).length, 3, `${chip.label} comes off alone`);
    assert.equal(arr.showIsAll(arr.SHOW_ALL), true);
    assert.deepEqual(arr.toggled(['a'], 'b'), ['a', 'b']);
    assert.deepEqual(arr.toggled(['a', 'b'], 'a'), ['b']);
  });

  await step('DOWNLOAD MY THINGS: lines, site rules and Watch Later are parts, owner only, a removed Watch Later line left out', () => {
    for (const [key, table] of [['visits', 'user_visits'], ['site-rules', 'user_site_rules'], ['watch-later', 'watch_later']]) {
      const part = exportContents.EXPORT_PARTS.find((each) => each.key === key);
      assert.ok(part, key);
      assert.equal(part.table, table);
      assert.equal(part.owner, 'person');
      assert.equal(part.side, 'kept');
    }
    assert.equal(exportContents.EXPORT_PARTS.find((p) => p.key === 'watch-later').liveOnly, 'removed_at');
    assert.match(exportContents.EXPORT_PARTS.find((p) => p.key === 'history-settings').columns, /learn_from_visits/);
    assert.doesNotThrow(() => exportContents.gatherPlan());
  });

  await step('the files: /privacy says what is true, the import never uploads a file, the window is wired', () => {
    const privacy = read('app/privacy/page.tsx');
    assert.match(privacy, /BRING IN YOUR HISTORY \(only if you choose to\)/);
    assert.match(privacy, /never uploaded as files/);
    assert.match(privacy, /This summary holds no videos, titles or times/, 'the summary import\'s promise now names itself');
    assert.match(privacy, /Other pages are never used\./);
    assert.match(privacy, /They stay in your browser for a week, under your account, and are never sent to or stored by the site[^']*\(This is only that key\./, 'READ WATCH LATER says what its promise covers');
    assert.doesNotMatch(privacy, /not used to suggest anything yet/, 'the suggestions do learn from them now');
    assert.match(privacy, /While LEARN FROM BROUGHT-IN HISTORY is on/);
    assert.doesNotMatch(read('app/components/HistoryBrought.tsx'), /nothing you brought in steers anything/);
    assert.match(privacy, /its address and the time you added it/, 'the exact time is kept, and /privacy says so');
    assert.doesNotMatch(privacy, /the day you added it/);
    assert.match(read('app/components/HistoryWindow.tsx'), /erases your whole log, every line you brought in and your Watch Later lines/, "[ ERASE ]'s words cover what it erases");
    assert.match(read('app/components/HistoryBrought.tsx'), /HISTORY IS PAUSED, SO NOTHING IS TAKEN/, 'the drop box refuses while paused too');
    assert.match(read('app/components/HistoryWindow.tsx'), /SHOWING THE NEWEST \$\{visits\.length\} OF \$\{visitsTotal\} BROUGHT-IN LINES/, 'an honest line when older lines are not shown');
    for (const file of ['import-run.ts', 'takeout-visits.ts', 'visits-core.ts', 'arrange.ts']) assert.doesNotMatch(read(`app/lib/history/visits/${file}`), /\bfetch\(|XMLHttpRequest|sendBeacon/, `${file} sends nothing`);
    const window = read('app/components/HistoryWindow.tsx');
    for (const mark of ['<BringIn', '<ArrangeShow', 'VisitRow', 'data-history-visit-play', 'data-history-visit-queue', 'data-history-visit-bar', 'eraseVisits(null)']) assert.ok(window.includes(mark), mark);
    assert.match(read('app/components/HistoryPanel.tsx'), /eraseVisits\(null\)/, "PRIVACY's ERASE clears what was brought in too");
    const brought = read('app/components/HistoryBrought.tsx');
    for (const mark of ['data-history-bring-stop', 'data-history-forget-site', 'data-history-dont-learn', 'LEARN FROM BROUGHT-IN HISTORY', 'ERASE ALL BROUGHT IN']) assert.ok(brought.includes(mark), mark);
    assert.match(brought, /from '\.\/WebFilterFold'/, 'the shared key look');
  });

  // The account half's two guards, run against a fake database client (l2-history-3): what the real Supabase calls would see.
  const guards = require(path.join(out, 'history/visits/account-guards.js'));
  const fake = (tables) => {
    const log = [];
    const client = {
      log,
      from(table) {
        const state = { table, filters: [], op: 'select', cols: null, range: null };
        const done = () => {
          const t = tables[table] ?? {};
          if (state.op === 'select') {
            if (t.error) return { data: null, error: { message: 'boom' } };
            let rows = t.rows ?? [];
            if (state.range) rows = rows.slice(state.range[0], state.range[1] + 1);
            return { data: t.single ? (t.rows ?? [])[0] ?? null : rows, error: null };
          }
          log.push({ table, op: state.op, filters: state.filters });
          const deletes = log.filter((l) => l.op === 'delete' && l.table === table).length;
          if (t.deleteError || (t.deleteErrorAfter !== undefined && deletes > t.deleteErrorAfter)) return { data: null, error: { message: 'boom' } };
          const inF = state.filters.find((f) => f[0] === 'in');
          let hit = (t.rows ?? []).filter((r) => (inF ? inF[2].includes(r.address) : true));
          if (t.matchOnly !== undefined) hit = hit.slice(0, t.matchOnly);
          t.rows = (t.rows ?? []).filter((r) => !hit.includes(r));
          return { data: hit, error: null };
        };
        const q = {
          select: () => q,
          delete: () => ((state.op = 'delete'), q),
          eq: (c, v) => (state.filters.push(['eq', c, v]), q),
          in: (c, v) => (state.filters.push(['in', c, v]), q),
          order: () => q,
          range: (a, b) => ((state.range = [a, b]), q),
          maybeSingle: () => ((tables[table] = { ...(tables[table] ?? {}), single: true }), Promise.resolve(done())),
          then: (ok, bad) => Promise.resolve(done()).then(ok, bad),
        };
        return q;
      },
    };
    return client;
  };

  await step('PAUSE fails closed: a read error, an odd value or a throw is "paused"; only "no row" or false is not', async () => {
    assert.equal(await guards.pausedOrUnknown(fake({ user_history_settings: { error: true } })), true, 'a read error = paused');
    assert.equal(await guards.pausedOrUnknown(fake({ user_history_settings: { rows: [{ paused: 'yes' }] } })), true, 'an unknown value = paused');
    assert.equal(await guards.pausedOrUnknown(fake({ user_history_settings: { rows: [{ paused: null }] } })), true, 'a null = paused');
    assert.equal(await guards.pausedOrUnknown({ from() { throw new Error('offline'); } }), true, 'a throw = paused');
    assert.equal(await guards.pausedOrUnknown(fake({ user_history_settings: { rows: [{ paused: true }] } })), true);
    assert.equal(await guards.pausedOrUnknown(fake({ user_history_settings: { rows: [{ paused: false }] } })), false, 'known and not paused');
    assert.equal(await guards.pausedOrUnknown(fake({ user_history_settings: { rows: [] } })), false, 'never set = not paused');
  });

  await step('FORGET reads the host a line really goes to: a name before the host, a trailing dot and upper case cannot move a line to another site (review S2/S3)', async () => {
    const odd = [
      { address: 'https://youtube.com:80@evil.com/x' },
      { address: 'https://evil.com:x@youtube.com/x' },
      { address: 'https://youtube.com./x' },
      { address: 'https://YOUTUBE.COM:443/x' },
      { address: 'not an address' },
    ];
    assert.deepEqual(guards.laterAddressesUnder(odd.map((r) => r.address), 'youtube.com'), [odd[1].address, odd[2].address, odd[3].address], 'the line that goes to evil.com stays; the three that go to youtube.com go');
    assert.deepEqual(core.laterWithoutSite(odd.map((r) => ({ address: r.address })), 'youtube.com').map((r) => r.address), [odd[0].address, odd[4].address], "the mock's FORGET agrees");
  });

  await step('FORGET takes the site\'s Watch Later lines by their host, not by a pattern that runs across a path', async () => {
    const rows = [
      { address: 'https://www.youtube.com/watch?v=aaa' },
      { address: 'https://music.youtube.com/watch?v=bbb' },
      { address: 'https://youtube.com/watch?v=ccc' },
      { address: 'https://evilyoutube.com/watch?v=ddd' },
      { address: 'https://evil.com/a.youtube.com/watch' },
      { address: 'https://web.archive.org/web/2020/https://www.youtube.com/watch?v=eee' },
      { address: 'https://notyoutube.com/x' },
    ];
    assert.deepEqual(guards.laterAddressesUnder(rows.map((r) => r.address), 'youtube.com'), [rows[0].address, rows[1].address, rows[2].address], 'youtube.com, www. and music. only');
    const client = fake({ watch_later: { rows: rows.map((r) => ({ ...r })) } });
    const erased = await guards.eraseLaterUnder(client, 'me', 'youtube.com');
    assert.deepEqual(erased, { gone: 3, left: 0, incomplete: false }, 'three lines went, none left');
    const left = client.from('watch_later');
    assert.deepEqual(client.log.map((l) => l.op), ['delete'], 'one delete call');
    assert.ok(client.log[0].filters.some((f) => f[0] === 'eq' && f[1] === 'person' && f[2] === 'me'), 'only this person\'s rows');
    assert.ok(!client.log.some((l) => l.filters.some((f) => f[0] === 'like' || f[0] === 'or')), 'no LIKE pattern is sent');
    const unread = fake({ watch_later: { error: true } });
    assert.deepEqual(await guards.eraseLaterUnder(unread, 'me', 'youtube.com'), { gone: 0, left: 0, incomplete: true }, 'a failed read deletes nothing and says it could not look');
    assert.equal(unread.log.length, 0, 'no delete was sent after a failed read');
  });

  await step('FORGET after a failed batch: the count is what really went, the words say so (and never "could not do that")', async () => {
    const many = Array.from({ length: 250 }, (_, n) => ({ address: `https://www.youtube.com/watch?v=v${String(n).padStart(4, '0')}` }));
    const client = fake({ watch_later: { rows: many.map((r) => ({ ...r })), deleteErrorAfter: 1 } });
    const part = await guards.eraseLaterUnder(client, 'me', 'youtube.com');
    assert.deepEqual(part, { gone: 100, left: 150, incomplete: false }, 'the first batch of 100 went, 150 are still there: that is what is reported');
    assert.equal(client.log.filter((l) => l.op === 'delete').length, 2, 'it stopped at the failing batch');
    const words = guards.forgetWords('youtube.com', 2, part);
    assert.match(words, /^YOUTUBE\.COM FORGOTTEN IN YOUR HISTORY: 2 LINES ERASED, NONE TAKEN AGAIN\./, words);
    assert.match(words, /100 WATCH LATER LINES WENT, BUT 150 COULD NOT BE CLEARED\./, words);
    assert.match(words, /ERASE ALL BROUGHT IN CLEARS THE REST\./, words);
    assert.doesNotMatch(words, /COULD NOT DO THAT/, 'the rule and the log lines did go, so it must not say nothing was done');
    const whole = guards.forgetWords('youtube.com', 23, { gone: 2, left: 0, incomplete: false });
    assert.equal(whole, 'YOUTUBE.COM FORGOTTEN: 25 LINES ERASED (WATCH LATER INCLUDED), AND NONE TAKEN AGAIN.', 'a whole success counts log and Watch Later together');
    assert.match(guards.forgetWords('youtube.com', 1, { gone: 0, left: 0, incomplete: true }), /SOME COULD NOT BE CHECKED/, 'an unread list is said, not hidden');
    // a delete that matches fewer rows than asked (an odd address the request list cannot carry) is counted as left, not as done
    const lessDeleted = fake({ watch_later: { rows: [{ address: 'https://youtube.com/a' }, { address: 'https://youtube.com/b' }], matchOnly: 1 } });
    assert.deepEqual(await guards.eraseLaterUnder(lessDeleted, 'me', 'youtube.com'), { gone: 1, left: 1, incomplete: false }, 'a delete that took fewer than asked is not counted as done');
  });

  console.log(`check-history-visits: ${steps} steps green`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
