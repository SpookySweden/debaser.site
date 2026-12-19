/*
 * The QUEUE window's search chips (QUEUE overhaul Q1; run by `npm run checks -- --only check-queue-chips`): offline rules in app/lib/watch/queue-chips.ts.
 *   npx tsc app/lib/watch/queue-chips.ts --outDir Temp/out-queue-chips --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - every filter the bar sets is one chip, read through the queue's own plan (its TYPE words are music, video, books), the words are no chip
 * - a chip's `removed` bar takes off just that filter: the words and the others stay, and the QUEUE's own `type:` word survives a creator coming off
 * - CLEAR ALL leaves the words
 */
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const OUT = join(__dirname, '..', 'Temp', 'out-queue-chips', 'lib');
const q = require(join(OUT, 'watch', 'queue-chips.js'));
const b = require(join(OUT, 'watch', 'blank-screen.js'));
const { ok, same, done } = makeAsserts('QUEUE chips');

same(q.queueChips(''), [], 'an empty bar has no chip');
same(q.queueChips('just words'), [], 'words alone make no chip');

const BAR = 'cats type:books in:youtube from:"Some Person" vibe:on sort:newest';
const chips = q.queueChips(BAR);
same(chips.map((c) => c.id), ['in', 'type', 'from:Some Person', 'vibe', 'sort'], 'every filter is one chip, in a steady order');
ok(chips.find((c) => c.id === 'type').label === 'KIND BOOKS', 'the queue TYPE word reads as KIND BOOKS (MEDIA\'s chips would have read it as nothing)');

const planOf = (bar) => b.queueSearchPlan(bar);
const by = Object.fromEntries(chips.map((c) => [c.id, c.removed]));
ok(planOf(by.type).preset === null && planOf(by.type).source === 'youtube' && planOf(by.type).vibe === true && planOf(by.type).words === 'cats', 'removing KIND takes only the kind off');
ok(planOf(by.in).source === 'all' && planOf(by.in).preset === 'books', 'removing FROM takes only the source off');
ok(planOf(by['from:Some Person']).authors.length === 0 && planOf(by['from:Some Person']).preset === 'books' && planOf(by['from:Some Person']).source === 'youtube', 'removing BY keeps the queue\'s own type:books and the source');
ok(planOf(by.vibe).vibe === false && planOf(by.vibe).preset === 'books', 'removing MOOD SEARCH takes only the mood off');
ok(planOf(by.sort).sort.sort === 'best' && planOf(by.sort).source === 'youtube', 'removing the order puts BEST MATCH back and keeps the rest');
same(q.queueCleared(BAR), 'cats', 'CLEAR ALL leaves the words');
same(q.queueFiltersOn(BAR), 5, 'five filters are on');
same(q.queueFiltersOn('type:music'), 1, 'a type word alone is one');

done();
