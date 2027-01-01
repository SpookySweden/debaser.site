/**
 * FORUM on the phone as one page (docs/phone.md, "FORUM, one page"): what is new, in which order the posts lie, what waits, what is folded.
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/forum/one-page.ts --rootDir app --outDir Temp/one-page-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *
 * Every rule is asked twice: of the page's rules as they are, and once more with a fault put into them (PLANTS, below), which the rule
 * must see. A rule without a fault of its own is red, and so is a fault whose place in the code is gone: then write it anew.
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const Module = require('node:module');
const path = require('node:path');

const FILE = process.env.ONE_PAGE_JS ?? path.join(__dirname, 'one-page-out', 'lib', 'forum', 'one-page.js');
const SOURCE = readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
/** The rules, from this text of them. */
function rulesFrom(text) {
  const made = new Module(FILE, module);
  made.filename = FILE;
  made.paths = module.paths;
  made._compile(text, FILE);
  return made.exports;
}

// ---------------------------------------------------------------------------------------------------- a small board, a fixed clock
const NOW = Date.parse('2027-01-10T12:00:00.000Z');
const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const ago = (ms) => new Date(NOW - ms).toISOString();
const ME = 'me';
const who = (id) => ({ id, displayName: id.toUpperCase() });
const says = (id, by, ms, more = {}) => ({ id, body: `words of ${id}`, author: who(by), createdAt: ago(ms), tags: [], ...more });
const post = (id, by, ms, comments = [], more = {}) => ({ id, title: `NAME ${id}`, body: `words of ${id}`, author: who(by), createdAt: ago(ms), anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD', href: '/forum' }, tags: [], comments: comments.map((each) => ({ ...each, threadId: id })), origin: 'user', ...more });
const pin = (threadId, expiresAt = null) => ({ threadId, pinnedById: 'site', pinnedByName: 'site', pinnedAt: ago(DAY), expiresAt });
const ids = (list) => list.map((each) => each.id).join(' ');

const RULES = {
  'what the site filed by itself is no post, a stream\'s record only once somebody answered it'(page) {
    assert.equal(page.isPost(post('a', 'oda', HOUR)), true);
    const stream = { anchor: { kind: 'board', id: 'watch:room', label: 'STREAM' } };
    assert.equal(page.isPost(post('b', 'oda', HOUR, [], stream)), false);
    assert.equal(page.isPost(post('b', 'oda', HOUR, [says('b1', 'tess', MINUTE)], stream)), true);
    assert.equal(page.isPost(post('e', 'oda', HOUR, [says('e1', 'tess', MINUTE)], { body: '' })), false);
    assert.equal(page.isPost(post('c', 'oda', HOUR, [], { privateRecord: {} })), false);
  },
  'somebody who was never here is told nothing is new'(page) {
    assert.deepEqual(page.newOn(post('a', 'oda', HOUR, [says('a1', 'tess', MINUTE)]), {}, ME, NOW), { post: false, answers: [] });
  },
  'what one wrote oneself is never new'(page) {
    const found = page.newOn(post('a', ME, HOUR, [says('a1', ME, MINUTE), says('a2', 'tess', MINUTE)]), { z: ago(DAY) }, ME, NOW);
    assert.deepEqual(found, { post: false, answers: ['a2'] });
  },
  'on a post one has read, only the answers since are new'(page) {
    const found = page.newOn(post('a', 'oda', 3 * HOUR, [says('a1', 'tess', 2 * HOUR), says('a2', 'tess', HOUR / 2)]), { a: ago(HOUR) }, ME, NOW);
    assert.deepEqual(found, { post: false, answers: ['a2'] });
    assert.equal(page.newOn(post('b', 'oda', HOUR), { b: ago(2 * HOUR) }, ME, NOW).post, false);
  },
  'a post never read is new, unless it is older than a month and than one\'s last reading'(page) {
    const marks = { z: ago(50 * DAY) };
    const fresh = (days, more = marks) => page.newOn(post('a', 'oda', days * DAY), more, ME, NOW).post;
    assert.deepEqual([fresh(2, { z: ago(DAY) }), fresh(40), fresh(60)], [true, true, false]);
  },
  'answers to oneself come first, then a pinned post, then what was said last'(page) {
    const board = [post('old', 'oda', 9 * DAY, [says('o1', 'tess', MINUTE)]), post('late', 'oda', HOUR), post('pinned', 'oda', 8 * DAY), post('mine', ME, 7 * DAY, [says('m1', 'tess', 5 * DAY)])];
    const settled = page.settle(board, [pin('pinned')], { z: ago(20 * DAY) }, ME, NOW);
    assert.equal(settled.fresh.join(' '), 'mine pinned old late');
  },
  'what is not new lies by the day it was written, a pinned one before it, and a pin that ran out counts for nothing'(page) {
    const board = [post('old', 'oda', 9 * DAY, [says('o1', 'tess', 2 * DAY)]), post('late', 'oda', 3 * DAY), post('pinned', 'oda', 12 * DAY), post('ran-out', 'oda', 13 * DAY)];
    const read = Object.fromEntries(board.map((each) => [each.id, ago(DAY)]));
    const settled = page.settle(board, [pin('pinned'), pin('ran-out', ago(HOUR))], read, ME, NOW);
    assert.equal(settled.fresh.length, 0);
    assert.equal(settled.before.join(' '), 'pinned late old ran-out');
  },
  'pins that come after the board put the pinned post in its place and move nothing else'(page) {
    const board = [post('a', 'oda', 2 * DAY, [says('a1', 'tess', HOUR)]), post('mine', ME, 9 * DAY, [says('m1', 'tess', 5 * HOUR)]), post('b', 'oda', DAY, [says('b1', 'tess', 2 * HOUR)]), post('c', 'oda', 3 * DAY), post('d', 'oda', 4 * DAY), post('e', 'oda', 5 * DAY)];
    const marks = Object.fromEntries(board.map((each) => [each.id, ago(10 * HOUR)]));
    const settled = page.settle(board, [], marks, ME, NOW);
    assert.equal([settled.fresh.join(' '), settled.before.join(' ')].join('|'), 'mine a b|c d e');
    const later = [...board.slice(0, 3), post('c', 'oda', 3 * DAY), post('d', 'oda', 4 * DAY), post('e', 'oda', 5 * DAY, [says('e1', 'tess', -MINUTE)])];
    const put = page.withPins(settled, later, [pin('b'), pin('d'), pin('e', ago(HOUR))], ME, NOW);
    assert.equal([put.fresh.join(' '), put.before.join(' ')].join('|'), 'mine b a|d c e');
    assert.equal(put.upTo, settled.upTo);
  },
  'reading moves nothing: the order stays as it was settled'(page) {
    const board = [post('a', 'oda', 2 * DAY), post('b', 'oda', DAY)];
    const settled = page.settle(board, [], { z: ago(3 * DAY) }, ME, NOW);
    assert.equal(ids(page.lie([...board].reverse(), settled, ME).fresh), 'b a');
    const talked = [post('a', 'oda', 2 * DAY, [says('a1', ME, -MINUTE)]), board[1]];
    assert.equal(ids(page.lie(talked, settled, ME).fresh), 'b a');
  },
  'what others write meanwhile waits and is counted; the post it stands on is not read yet'(page) {
    const board = [post('a', 'oda', DAY, [says('a1', 'tess', HOUR)])];
    const settled = page.settle(board, [], { z: ago(3 * DAY) }, ME, NOW);
    const later = [post('a', 'oda', DAY, [says('a1', 'tess', HOUR), says('a2', 'tess', -MINUTE)]), post('b', 'tess', -MINUTE, [says('b1', 'oda', -2 * MINUTE)])];
    const lying = page.lie(later, settled, ME);
    assert.equal(ids(lying.fresh), 'a');
    assert.equal(ids(lying.fresh[0].comments), 'a1');
    assert.equal(lying.waiting, 3);
    assert.deepEqual([...lying.on].sort(), ['a', 'b']);
  },
  'what one writes oneself stands at once, a post on top'(page) {
    const board = [post('a', 'oda', DAY)];
    const settled = page.settle(board, [], { z: ago(3 * DAY) }, ME, NOW);
    const lying = page.lie([post('a', 'oda', DAY, [says('a1', ME, -MINUTE)]), post('b', ME, -MINUTE)], settled, ME);
    assert.equal(ids(lying.fresh), 'b a');
    assert.equal(ids(lying.fresh[1].comments), 'a1');
    assert.equal(lying.waiting, 0);
  },
  'an older post the board had not given yet lies at the end and is not lost'(page) {
    const board = [post('a', 'oda', DAY)];
    const settled = page.settle(board, [], { a: ago(HOUR) }, ME, NOW);
    assert.equal(ids(page.lie([...board, post('b', 'oda', 2 * DAY)], settled, ME).before), 'a b');
  },
  'answers lie in the order they were written'(page) {
    const board = [post('a', 'oda', DAY, [says('a2', 'tess', HOUR), says('a1', 'tess', 2 * HOUR)])];
    const lying = page.lie(board, page.settle(board, [], { z: ago(3 * DAY) }, ME, NOW), ME);
    assert.equal(ids(lying.fresh[0].comments), 'a1 a2');
  },
  'the last three answers lie open; a new one is never folded, and never one alone'(page) {
    const many = (n) => post('a', 'oda', DAY, Array.from({ length: n }, (_, i) => says(`a${i + 1}`, 'tess', HOUR - i * MINUTE)));
    assert.deepEqual([page.foldedAnswers(many(40), []), page.foldedAnswers(many(4), []), page.foldedAnswers(many(3), [])], [37, 0, 0]);
    assert.equal(page.foldedAnswers(many(40), ['a10', 'a40']), 9);
  },
  'the cover says the newest of what is new: who answered whom, and never one\'s own words'(page) {
    const a = post('a', 'oda', DAY, [says('a1', 'birke', HOUR), says('a2', 'tess', MINUTE, { parentId: 'a1' }), says('a3', ME, 0)]);
    assert.deepEqual(page.lastSaid(a, ['a1', 'a2'], ME), { words: 'TESS answered BIRKE', at: ago(MINUTE) });
    assert.equal(page.lastSaid(a, [], ME).words, 'ODA');
    assert.equal(page.lastSaid(post('b', ME, DAY, [says('b1', 'tess', HOUR)]), ['b1'], ME).words, 'TESS answered you');
    assert.equal(page.lastSaid(post('c', 'tess', DAY, [says('c1', 'tess', HOUR)]), ['c1'], ME).words, 'TESS answered');
  },
  'an answer answers the one it stands under, else whoever wrote the post'(page) {
    const a = post('a', 'oda', DAY, [says('a1', 'birke', HOUR), says('a2', 'tess', MINUTE, { parentId: 'a1' }), says('a3', 'tess', MINUTE, { parentId: 'gone' })]);
    assert.deepEqual(a.comments.map((each) => page.answeredBy(a, each).displayName), ['ODA', 'BIRKE', 'ODA']);
  },
  'the first line of a new post is its name; a single line is both, and is shown once'(page) {
    assert.deepEqual(page.nameAndWords('  A name \n\nwords\nmore '), { title: 'A name', body: 'words\nmore' });
    const single = page.nameAndWords('Film on Friday?');
    assert.deepEqual(single, { title: 'Film on Friday?', body: 'Film on Friday?' });
    assert.equal(page.wordsUnder(post('a', 'oda', DAY, [], single)), '');
    assert.equal(page.wordsUnder(post('a', 'oda', DAY)), 'words of a');
  },
  'FIND looks at the name, the words, the tags, the answers and the people, the last spoken-in first'(page) {
    const tag = { id: 'user:study', kind: 'user', label: 'STUDY' };
    const board = [post('a', 'oda', DAY, [], { tags: [tag] }), post('b', 'birke', 2 * DAY, [says('b1', 'tess', HOUR, { body: 'The BRIDGE is open' })]), post('c', 'juno', 3 * DAY, [], { title: 'A long way', body: 'round the harbour' })];
    const found = (word) => ids(page.findPosts(board, word));
    assert.deepEqual(['#study', 'bridge', 'tess', 'long WAY', 'harbour', 'juno', 'nobody', ''].map(found), ['a', 'b', 'b', 'c', 'c', 'c', '', 'b a c']);
  },
  'how long ago, in words'(page) {
    const said = (ms) => page.agoWords(ago(ms), NOW);
    assert.deepEqual([-MINUTE, 59000, MINUTE, 59 * MINUTE, HOUR, 23 * HOUR, DAY, 2 * DAY, 13 * DAY, 14 * DAY, 60 * DAY, 364 * DAY, 800 * DAY].map(said), ['now', 'now', '1 min ago', '59 min ago', '1 hour ago', '23 hours ago', 'yesterday', '2 days ago', '13 days ago', '2 weeks ago', '2 months ago', '12 months ago', '2 years ago']);
  },
};

/** What is put wrong, by the rule that must see it: [what stands there, what stands there instead], as the compiler writes it. */
const PLANTS = {
  'what the site filed by itself is no post, a stream\'s record only once somebody answered it': [
    ['thread.privateRecord === undefined && ', ''],
    [/ && \(0, board_query_1\.onFeed\)\(thread\)/, ''],
  ],
  'somebody who was never here is told nothing is new': [['if (here === null)\n        return { post: false, answers: [] };', '']],
  'what one wrote oneself is never new': [['if (me !== null && writer === me)\n        return false;', '']],
  'on a post one has read, only the answers since are new': [
    ['return written > at(mark);', 'return true;'],
    ['post: mark === undefined && ', 'post: '],
  ],
  'a post never read is new, unless it is older than a month and than one\'s last reading': [
    ['written > here || ', ''],
    [' || written > now - STILL_NEW_MS', ''],
  ],
  'answers to oneself come first, then a pinned post, then what was said last': [
    ['each.author.id === me ? 2 :', 'each.author.id === me ? 0 :'],
    ['pinned.has(each.id) ? 1 : 0', '0'],
    ['fresh.sort((a, b) => first(b) - first(a) || lastMoment(b) - lastMoment(a));', 'fresh.sort((a, b) => first(b) - first(a) || at(b.createdAt) - at(a.createdAt));'],
  ],
  'what is not new lies by the day it was written, a pinned one before it, and a pin that ran out counts for nothing': [
    ['Number(pinned.has(b.id)) - Number(pinned.has(a.id)) || ', ''],
    [/\(0, pins_1\.livePins\)\(pins, new Date\(now\)\)(?=[^]*function withPins)/, 'pins'],
    ['|| at(b.createdAt) - at(a.createdAt));\n    return { marks', '|| lastMoment(b) - lastMoment(a));\n    return { marks'],
  ],
  'pins that come after the board put the pinned post in its place and move nothing else': [
    ['mine.has(id) ? 2 :', 'mine.has(id) ? 0 :'],
    ['sort((a, b) => rank(b) - rank(a))', 'slice()'],
    ['sort((a, b) => Number(pinned.has(b)) - Number(pinned.has(a)))', 'slice()'],
  ],
  'reading moves nothing: the order stays as it was settled': [['fresh: [...mine, ...take(settled.fresh)]', 'fresh: [...held.values()]']],
  'what others write meanwhile waits and is counted; the post it stands on is not read yet': [
    ['waiting += 1 + thread.comments.length;', 'waiting += 1;'],
    ['waiting += thread.comments.length - comments.length;\n            on.push(thread.id);', 'waiting += thread.comments.length - comments.length;'],
    ['return at(iso) > upTo && ', 'return at(iso) > upTo && false && '],
  ],
  'what one writes oneself stands at once, a post on top': [
    [' && (me === null || writer !== me);', ';'],
    ['fresh: [...mine, ...take(settled.fresh)]', 'fresh: [...take(settled.fresh), ...mine]'],
  ],
  'an older post the board had not given yet lies at the end and is not lost': [['before: [...take(settled.before), ...found]', 'before: take(settled.before)']],
  'answers lie in the order they were written': [['.sort(byTime)', '']],
  'the last three answers lie open; a new one is never folded, and never one alone': [
    ['firstNew === -1 ? Infinity : firstNew', 'Infinity'],
    ['keep <= 1 ? 0 : keep', 'keep'],
    ['exports.LAST_ANSWERS = 3', 'exports.LAST_ANSWERS = 2'],
  ],
  'the cover says the newest of what is new: who answered whom, and never one\'s own words': [
    ['.filter((each) => fresh.includes(each.id)).at(-1)', '.at(-1)'],
    ["to.id === me ? ' you'", "to.id === null ? ' you'"],
  ],
  'an answer answers the one it stands under, else whoever wrote the post': [['each.id === one.parentId', 'each.id === one.id']],
  'the first line of a new post is its name; a single line is both, and is shown once': [
    [" || title };", ' };'],
    ["thread.body.trim() === thread.title.trim() ? '' : thread.body", 'thread.body'],
  ],
  'FIND looks at the name, the words, the tags, the answers and the people, the last spoken-in first': [
    ['.toLowerCase().includes(word)', '.includes(word)'],
    ['...each.comments.flatMap((one) => [one.body, one.author.displayName])', ''],
    ['.sort((a, b) => lastMoment(b) - lastMoment(a));\n    if (word', ';\n    if (word'],
  ],
  'how long ago, in words': [["${n === 1 ? '' : 's'}", 's'], ["return 'yesterday'", "return '1 day ago'"]],
};

let failed = 0;
const say = (good, words) => {
  if (!good) failed += 1;
  console.log(`  ${good ? 'ok  ' : 'FAIL'}  ${words}`);
};
const page = rulesFrom(SOURCE);
for (const [name, rule] of Object.entries(RULES)) {
  let wrong = null;
  try {
    rule(page);
  } catch (error) {
    wrong = error;
  }
  say(wrong === null, wrong === null ? name : `${name}\n        ${wrong.message}`);
  const plants = PLANTS[name] ?? [];
  if (plants.length === 0) say(false, `${name}: no fault is planted for it`);
  plants.forEach(([from, to], n) => {
    const times = SOURCE.split(from).length - 1;
    if (times !== 1) {
      say(false, `${name}: fault ${n + 1} has no place of its own in the code any more (${times} times): ${from}`);
      return;
    }
    let seen = false;
    const faulty = rulesFrom(SOURCE.replace(from, () => to));
    try {
      rule(faulty);
    } catch (error) {
      // A fault is seen when the rule says no to it, not when the planted code falls over.
      seen = error instanceof assert.AssertionError;
    }
    if (!seen) say(false, `${name}: fault ${n + 1} was not seen: ${from}`);
  });
}
const planted = Object.values(PLANTS).flat().length;
if (failed > 0) {
  console.error(`check-forum-one-page: ${failed} wrong`);
  process.exit(1);
}
console.log(`check-forum-one-page: ${Object.keys(RULES).length} rules hold, and each of the ${planted} planted faults was seen`);
