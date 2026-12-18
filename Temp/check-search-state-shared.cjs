/*
 * Check for R1204-10 step 2, run from the root (no compile step):
 *   node Temp/check-search-state-shared.cjs
 *
 * MEDIA's search state and live merge (the box, what shows, the rows as each source answers, each source's next page,
 * settle / ask / start / restart / browseWith, the first answer, the hold, PeerTube's hosts, LOAD MORE and the by-date
 * top-up, MORE RESULTS, and the plain stream's picks order) live in one hook, app/lib/web/use-media-search.ts, used by both
 * the desktop page (app/components/WebStream.tsx) and the phone's MEDIA screen (app/lib/phone/media/use-media-feed.ts).
 * Until step 2 the phone carried a copy of all of it. It fails if either screen keeps its own again, so the two can never
 * drift apart; what differs comes in as options (the desktop's M14 kept search and what it clears beside a new search, the
 * phone's address under /m), and the chip handlers stay on each screen.
 * That the desktop shows what it showed before is scripts/drive-media-search.cjs --compare; the phone,
 * scripts/drive-phone-media.cjs.
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

const read = (path) => readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
/** The page's own component only: RELATED's sections further down the file keep their own small list. */
const component = (text, name) => {
  const start = text.indexOf(`export default function ${name}(`);
  if (start < 0) return text;
  const end = text.slice(start + 1).search(/\n(export )?function \w+/);
  return end < 0 ? text.slice(start) : text.slice(start, start + 1 + end);
};
const HOOK = 'app/lib/web/use-media-search.ts';
const DESKTOP = 'app/components/WebStream.tsx';
const PHONE = 'app/lib/phone/media/use-media-feed.ts';
/** The hook's own state: no screen holds one of these again. */
const STATE = ['shown', 'list', 'target', 'pulls', 'toppedUp', 'pulled', 'liveIds', 'cursors', 'asking', 'problems', 'linkOutcome', 'failed', 'refusal', 'peertubeHosts', 'announcement', 'focusId', 'tried'];
/** The hook's own work: no screen defines one of these again. */
const WORK = ['settle', 'ask', 'askNext', 'loadMore', 'showMore', 'browseWith', 'needHosts', 'extraHosts', 'pullable', 'drawn'];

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
test('the hook exists and holds the search state and its work', () => {
  hook = read(HOOK);
  assert.match(hook, /export function useMediaSearch\(/, 'no useMediaSearch');
  assert.match(hook, /export function usePicksOrder\(/, 'no usePicksOrder');
  for (const name of STATE) assert.match(hook, new RegExp(`const \\[${name}, set\\w+\\] = useState`), `no ${name} state`);
  for (const name of ['settle', 'ask', 'start', 'restart', 'browseWith']) assert.match(hook, new RegExp(`const ${name} = useCallback\\(`), `no ${name}`);
  for (const name of ['askNext', 'loadMore', 'showMore']) assert.match(hook, new RegExp(`const ${name} = \\(`), `no ${name}`);
});

test("the hook asks each source the main list's way (in SORT order, no keyword), as both screens did", () => {
  const calls = hook.match(/readSource\([^\n]*/g) ?? [];
  assert.ok(calls.length > 0, 'the hook never calls readSource');
  for (const call of calls) assert.match(call, /^readSource\([^()]*, undefined, true[,)]/, `${call} is not the main list's way`);
});

test('a kept search (M14) asks nothing, and starts as it was left', () => {
  assert.match(hook, /const kept = back !== undefined;\s*useEffect\(\(\) => \{\s*if \(kept\) return;/, 'the first answer is asked even for a kept search');
  assert.match(hook, /useState<Source\[\]>\(\(\) => \(back !== undefined \? \[\] : sourcesFor\(/, 'a kept search starts as asking');
});

test("a new search tells the screen, after its sources are asked, and writes the screen's address", () => {
  assert.match(hook, /for \(const source of sources\) ask\(asked, source, next, null, false\);\s*extras\.current\.onStart\?\.\(asked, next, isCurrent\);/, 'onStart is not called after the asks');
  // The screen's address, or none when it says null (the MEDIA window, R1205-10, keeps its searches out of the address).
  assert.match(hook, /const written = extras\.current\.address \? extras\.current\.address\(address\) : address;\s*if \(written !== null\) window\.history\.replaceState\(window\.history\.state, '', written\);/, "the screen's address is not used");
});

for (const screen of [DESKTOP, PHONE]) {
  test(`${screen} takes its search from the hook and keeps no copy`, () => {
    const whole = read(screen);
    const text = component(whole, 'WebStream');
    assert.match(whole, /from '(\.\.\/)+(lib\/)?web\/use-media-search'/, 'not imported from use-media-search');
    assert.match(text, /= useMediaSearch\(params, \{/, 'useMediaSearch is not called');
    assert.match(text, /= usePicksOrder\(shown, list\.shown, taste, openedAt, notForMe\)/, 'usePicksOrder is not called');
    for (const name of STATE) assert.doesNotMatch(text, new RegExp(`const \\[${name}, set\\w+\\] = useState`), `its own ${name} state`);
    for (const name of WORK) assert.doesNotMatch(text, new RegExp(`const ${name} = (useCallback|useMemo|\\(|[a-z])`), `its own ${name}`);
  });
}

test('the desktop hands the hook its M14 kept search and what it clears beside a new search', () => {
  const text = read(DESKTOP);
  assert.match(text, /initial: back,/, 'no kept search');
  assert.match(text, /onStart: \(asked, next, current\) => \{[\s\S]{0,200}setRelated\(null\);[\s\S]{0,80}setFirstRoundDone\(false\);[\s\S]{0,40}askRelated\(asked, next, current\);/, 'a new search no longer clears RELATED or asks it');
  assert.match(text, /setPicked\(null\);\s*restartSearch\(box\);/, 'a searched box no longer leaves RECOMMENDED or DISCOVER');
});

test('the phone writes its searches under /m', () => {
  // The phone's own /m address unless a caller gives its own (the MEDIA window, R1205-10, gives one that writes none).
  assert.match(read(PHONE), /address: options\.address \?\? phoneMediaAddress,/, "the phone's address is not /m/media");
});

console.log(failures === 0 ? 'check-search-state-shared: all passed' : `check-search-state-shared: ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
