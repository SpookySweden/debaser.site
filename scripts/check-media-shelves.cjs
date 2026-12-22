/*
 * MEDIA's SHELVES view (MEDIA redesign piece 5), offline; run by `npm run checks`:
 *   node scripts/check-media-shelves.cjs [--root <a copy of the repo>]
 *   - SHELVES is one of the views, read from view= like the others; its cards are GRID cards and any other list under it a GRID
 *   - the big picks are the first rows with a picture (else the first row): one in a small feed, one more for every 8 cards, at most five
 *   - every card of the feed stands once on the page: in the picks or in one row, never both, none lost
 *   - the rows are the feed's sections under the section keys' own names, in a fixed order, each in the ranker's own order;
 *     a row holds 12 and the rest go to one row per kind (SEE ALL searches that kind)
 *   - CONTINUE only with something of the reader's own browsing; kept pages alone are KEPT IN BROWSER; no row is ever empty
 *   - signed out, or nothing personal to go on: NEW AND NOTABLE with NEW HERE, never PICKED FOR YOU
 * `--root`: compile another copy's files (the red run against the code before SHELVES).
 */
const { spawnSync } = require('node:child_process');
const { join, resolve } = require('node:path');
const assert = require('node:assert/strict');

const args = process.argv.slice(2);
const HERE = join(__dirname, '..');
const ROOT = args.includes('--root') ? resolve(args[args.indexOf('--root') + 1]) : HERE;
const OUT = join(HERE, 'Temp', 'out-media-shelves');
const { existsSync, rmSync } = require('node:fs');
// Cleared first, so a file compiled by an earlier run never stands in for one this copy does not have.
rmSync(OUT, { recursive: true, force: true });
const files = ['app/lib/web/media-view.ts', 'app/lib/web/media-shelves.ts', 'app/lib/web/feed-sections.ts'].filter((file) => existsSync(join(ROOT, file)));
const tsc = spawnSync(process.execPath, [join(HERE, 'node_modules/typescript/bin/tsc'), ...files, '--outDir', OUT, '--rootDir', 'app', '--module', 'commonjs', '--target', 'es2022', '--lib', 'es2022,dom', '--skipLibCheck', '--esModuleInterop', '--moduleResolution', 'node', '--jsx', 'preserve'], { cwd: ROOT, encoding: 'utf8' });
if (tsc.status !== 0) {
  console.error(tsc.stdout || tsc.stderr);
  process.exit(1);
}
const load = (name) => {
  try {
    return require(join(OUT, 'lib', 'web', `${name}.js`));
  } catch {
    return null;
  }
};
const view = load('media-view');
const shelves = load('media-shelves');

let failed = 0;
const check = (name, fn) => {
  try {
    fn();
    console.log(`  ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}\n       ${String(error.message).split('\n')[0]}`);
  }
};
const needPlan = () => assert.ok(shelves !== null && typeof shelves.planShelves === 'function', 'app/lib/web/media-shelves.ts planShelves is missing');

check('SHELVES is a view, read from view=', () => {
  assert.ok(view.MEDIA_VIEWS.some((choice) => choice.value === 'shelves' && choice.label === 'SHELVES'), 'no SHELVES among the views');
  assert.equal(view.viewFromParam('shelves'), 'shelves');
});
check("SHELVES' cards are GRID cards, and a search under it is a GRID", () => {
  assert.equal(view.layoutView('shelves'), 'grid');
  assert.equal(view.viewListClass('shelves'), 'media-grid');
});
check('the default view is still GRID', () => assert.equal(view.DEFAULT_VIEW, 'grid'));

/** A ranked feed: `spec` is [lane, kind, pictured, why?] per row, in the ranker's order. */
const feed = (spec) =>
  spec.map(([lane, kind, pictured, why], index) => ({ kind: 'feed', row: { lane, why: why ?? `BECAUSE YOU PLAYED ROW ${index}`, item: { id: `row-${index}`, kind, thumbnailUrl: pictured ? `https://pictures.example/${index}.jpg` : null } } }));
const idOf = (entry) => (entry.kind === 'feed' ? entry.row.item.id : `${entry.kind}:${entry.n}`);
const everyOnce = (entries, plan) => {
  const placed = [...plan.picks, ...plan.shelves.flatMap((shelf) => shelf.entries)].map(idOf);
  assert.equal(new Set(placed).size, placed.length, `a card stands twice: ${placed.filter((id, i) => placed.indexOf(id) !== i).join(', ')}`);
  assert.deepEqual([...placed].sort(), entries.map(idOf).sort(), 'a card was lost or added');
};

// 30 rows the ranker might give a signed-in reader: mostly theirs, some new, a live, reading, people, YouTube.
const lanes = ['you', 'you', 'new', 'reading', 'live', 'you', 'new', 'you', 'youtube', 'reading', 'people', 'new'];
const kinds = ['video', 'audio', 'video', 'text', 'video', 'text', 'image', 'video', 'video', 'text', 'audio', 'other'];
const big = feed(Array.from({ length: 48 }, (_, i) => [lanes[i % 12], kinds[i % 12], i !== 0 && i % 3 !== 2]));
const withBrowser = [...big.slice(0, 5), { kind: 'browsed', n: 1 }, ...big.slice(5, 10), { kind: 'browsed', n: 2 }, { kind: 'kept', n: 1 }, ...big.slice(10)];

check('the big picks: the first five rows with a picture, in the ranker order', () => {
  needPlan();
  const plan = shelves.planShelves(big, true);
  assert.deepEqual(plan.picks.map(idOf), ['row-1', 'row-3', 'row-4', 'row-6', 'row-7']);
});
check('a small feed has one pick, so NEXT PICK never holds most of it back', () => {
  needPlan();
  assert.equal(shelves.planShelves(big.slice(0, 12), true).picks.length, 1);
  assert.equal(shelves.planShelves(big.slice(0, 24), true).picks.length, 3);
  assert.equal(shelves.planShelves(big.slice(0, 2), true).picks.length, 1);
});
check('no picture anywhere: the first row is the pick', () => {
  needPlan();
  const plan = shelves.planShelves(feed([['you', 'text', false], ['you', 'text', false]]), true);
  assert.deepEqual(plan.picks.map(idOf), ['row-0']);
});
check("a film or server title is never the big pick (it draws its own row, not a big card)", () => {
  needPlan();
  const films = feed([['you', 'video', true], ['you', 'video', true]]);
  films[0].row.item.media = { copies: [] };
  assert.deepEqual(shelves.planShelves(films, true).picks.map(idOf), ['row-1']);
  films[1].row.item.media = { copies: ['a'] };
  const none = shelves.planShelves(films, true);
  assert.equal(none.picks.length, 0);
  everyOnce(films, none);
});
check('every card stands once: in the picks or in one row', () => {
  needPlan();
  everyOnce(withBrowser, shelves.planShelves(withBrowser, true));
  everyOnce(withBrowser, shelves.planShelves(withBrowser, false));
});
check('the rows are the sections in a fixed order, then the kinds', () => {
  needPlan();
  const ids = shelves.planShelves(withBrowser, true).shelves.map((shelf) => shelf.id);
  assert.deepEqual(ids.filter((id) => !id.startsWith('kind-')), ['picked', 'continue', 'live', 'youtube', 'new', 'community', 'reading']);
  const firstKind = ids.findIndex((id) => id.startsWith('kind-'));
  assert.ok(firstKind > 0 && ids.slice(firstKind).every((id) => id.startsWith('kind-')), `kinds come last: ${ids.join(' ')}`);
});
check("a row is named as the list view's section key names it", () => {
  needPlan();
  const names = load('feed-sections').SECTIONS;
  for (const shelf of shelves.planShelves(withBrowser, true).shelves.filter((one) => !one.id.startsWith('kind-'))) {
    assert.equal(shelf.title, names.find((section) => section.id === shelf.id).label);
  }
});
check("each row keeps the ranker's order", () => {
  needPlan();
  for (const shelf of shelves.planShelves(big, true).shelves) {
    const at = shelf.entries.map((entry) => Number(idOf(entry).slice(4)));
    assert.deepEqual(at, [...at].sort((a, b) => a - b), `${shelf.id} is out of order`);
  }
});
check('a lane row holds 12; the rest go to a row of their kind, with SEE ALL for that kind', () => {
  needPlan();
  const plan = shelves.planShelves(big, true);
  const you = plan.shelves.find((shelf) => shelf.id === 'picked');
  assert.equal(you.entries.length, shelves.LANE_MAX);
  const video = plan.shelves.find((shelf) => shelf.id === 'kind-video');
  assert.ok(video && video.entries.length > 0 && video.entries.every((entry) => entry.row.item.kind === 'video'), 'no MORE TO WATCH row of videos');
  assert.equal(video.seeAll, 'type:video');
  assert.ok(plan.shelves.every((shelf) => shelf.entries.length <= shelves.LANE_MAX || shelf.id.startsWith('kind-')), 'a lane row holds more than 12');
});
check('ON NOW searches what is on now', () => {
  needPlan();
  assert.equal(shelves.planShelves(big, true).shelves.find((shelf) => shelf.id === 'live').seeAll, 'is:live');
});
check('CONTINUE only with your own browsing; kept pages alone are KEPT IN BROWSER', () => {
  needPlan();
  const plain = shelves.planShelves(big, true).shelves;
  assert.ok(!plain.some((shelf) => shelf.id === 'continue'), 'a CONTINUE row with nothing in it');
  const mine = shelves.planShelves(withBrowser, true).shelves.find((shelf) => shelf.id === 'continue');
  assert.equal(mine.title, 'CONTINUE');
  assert.equal(mine.entries.length, 3);
  const keptOnly = shelves.planShelves([...big, { kind: 'kept', n: 9 }], true).shelves.find((shelf) => shelf.id === 'continue');
  assert.equal(keptOnly.title, 'KEPT IN BROWSER');
  assert.equal(shelves.planShelves(withBrowser, false).shelves.find((shelf) => shelf.id === 'continue').title, 'KEPT IN BROWSER', 'a visitor has nothing to continue');
  assert.ok(shelves.planShelves(withBrowser, true).shelves.every((shelf) => shelf.entries.length > 0), 'an empty row');
});
check('signed out: NEW AND NOTABLE with NEW HERE, never PICKED FOR YOU', () => {
  needPlan();
  const plan = shelves.planShelves(big, false);
  const ids = plan.shelves.map((shelf) => shelf.id);
  assert.equal(plan.personal, false);
  assert.ok(ids.includes('new-here') && !ids.includes('picked') && !ids.includes('new'), ids.join(' '));
  const first = plan.shelves[0];
  assert.deepEqual([first.title, first.why], ['NEW AND NOTABLE', 'NEW HERE']);
});
check('signed in with nothing to go on (every why PICKED FOR TODAY): NEW HERE too', () => {
  needPlan();
  const cold = feed(Array.from({ length: 20 }, (_, i) => [i % 4 === 3 ? 'reading' : i % 3 === 0 ? 'new' : 'you', 'video', true, i % 4 === 3 ? "TODAY'S NEWS" : 'PICKED FOR TODAY']));
  const plan = shelves.planShelves(cold, true);
  assert.equal(plan.personal, false);
  assert.ok(!plan.shelves.some((shelf) => shelf.title === 'PICKED FOR YOU'));
});
check('signed in with a history: PICKED FOR YOU leads', () => {
  needPlan();
  const plan = shelves.planShelves(big, true);
  assert.equal(plan.personal, true);
  assert.equal(plan.shelves[0].title, 'PICKED FOR YOU');
});
check('an empty feed: no picks and no rows', () => {
  needPlan();
  const plan = shelves.planShelves([], true);
  assert.equal(plan.picks.length + plan.shelves.length, 0);
});

console.log(failed === 0 ? 'ok: MEDIA shelves' : `FAILED: ${failed}`);
process.exit(failed === 0 ? 0 : 1);
