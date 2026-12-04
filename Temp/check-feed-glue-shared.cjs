/*
 * Check for R1201-12, run from the root (no compile step):
 *   node Temp/check-feed-glue-shared.cjs
 *
 * MEDIA's default feed (loading, the first screen's gate, the profile, the ranking, the late lanes, BROWSER's fold and
 * LOAD MORE) lives in one hook, app/lib/web/use-ranked-feed.ts, used by both the desktop page (app/components/WebStream.tsx)
 * and the phone's MEDIA screen (app/lib/phone/media/use-media-feed.ts). It fails if either screen ranks the feed itself
 * again (its own rankFeed, buildProfile, whole-stream or signals read, or LIVE_WAIT_MS gate) or keeps its own copy of the
 * hook's helpers, so the two can never drift apart again. That both draw the same rows in the same order on the same data
 * is scripts/drive-phone-media.cjs.
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

const read = (path) => readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const HOOK = 'app/lib/web/use-ranked-feed.ts';
const SCREENS = ['app/components/WebStream.tsx', 'app/lib/phone/media/use-media-feed.ts'];
// The phone's copy file (app/lib/phone/media/feed.ts) is gone since R1204-10; the shared search rules must not grow a copy either.
const COPIES = [...SCREENS, 'app/lib/web/media-request.ts', 'app/lib/web/use-media-search.ts'];

let failures = 0;
function test(name, run) {
  try {
    run();
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`  FAIL ${name}\n       ${error.message.split('\n')[0]}`);
  }
}

let hook = '';
test('the shared hook exists and ranks the feed', () => {
  hook = read(HOOK);
  assert.match(hook, /export function useRankedFeed\(/);
  for (const call of ['rankFeed<', 'buildProfile(', 'useStreamPool(', 'useFeedSignals(', 'useLiveLane(', 'foldFeed(', 'noteFirstBlock(', 'LIVE_WAIT_MS)']) assert.ok(hook.includes(call), `the hook has no ${call}`);
});

for (const screen of SCREENS) {
  test(`${screen} uses the shared hook`, () => {
    const text = read(screen);
    assert.match(text, /\buseRankedFeed\(/, 'no useRankedFeed( call');
    assert.match(text, /from '[./]+(lib\/)?web\/use-ranked-feed'|from '\.\.\/\.\.\/web\/use-ranked-feed'/, 'not imported from use-ranked-feed');
  });
  test(`${screen} does not rank the feed itself`, () => {
    const text = read(screen);
    for (const own of [/\brankFeed\s*[<(]/, /\bbuildProfile\s*\(/, /\buseStreamPool\s*\(/, /\buseFeedSignals\s*\(/, /\buseLiveLane\s*\(/, /\buseFeedLanes\s*\(/, /\bfoldFeed\s*\(/, /\bnoteFirstBlock\s*\(/, /setTimeout\([^)]*LIVE_WAIT_MS/]) {
      assert.doesNotMatch(text, own, `its own ${own.source}`);
    }
  });
}

for (const file of COPIES) {
  test(`${file} keeps no copy of the hook's helpers`, () => {
    const text = read(file);
    for (const own of [/function\s+sharedInPool\b/, /function\s+filedWithMaker\b/, /function\s+plainFilters\b/, /type\s+MixLanes\b/, /const\s+FEED_FIRST_BLOCKS\b/, /const\s+FEED_MORE_BLOCKS\b/, /const\s+LIVE_WAIT_MS\b/]) {
      assert.doesNotMatch(text, own, `its own ${own.source}`);
    }
  });
}

console.log(failures === 0 ? 'check-feed-glue-shared: all passed' : `check-feed-glue-shared: ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
