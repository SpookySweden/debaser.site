/*
 * Check for R1204-10, run from the root (no compile step):
 *   node Temp/check-search-shared.cjs
 *
 * MEDIA's search rules (what the box asks for, which sources a search asks and in what order, the list's order, one page
 * from one source, LOAD MORE's sizes) live in one module, app/lib/web/media-request.ts, used by both the desktop page
 * (app/components/WebStream.tsx) and the phone's MEDIA screen (app/lib/phone/media/use-media-feed.ts and
 * app/components/phone/media/PhoneMedia.tsx). Until R1204-10 the phone carried a copy of them in app/lib/phone/media/feed.ts.
 * It fails if either screen defines one of them again, so the two can never drift apart. The phone asks each source the
 * main list's way (in the search's SORT order, no keyword), as its copy did: `readSource(..., undefined, true, signal)`; the signal (search phase 2) only stops an old search.
 * That both draw the same rows in the same order on the same data is scripts/drive-phone-media.cjs.
 */
const assert = require('node:assert/strict');
const { existsSync, readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const read = (path) => readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const SHARED = 'app/lib/web/media-request.ts';
const TYPES = ['Filters', 'Shown', 'Source', 'SourcePage'];
const CONSTS = ['MORE_ROWS', 'MAX_PULLS', 'sourceLabel'];
const FUNCTIONS = ['requestFor', 'searchWordsShown', 'readingAware', 'swapsOnly', 'sourcesFor', 'unsortedFor', 'orderFor', 'readSource'];
const phoneFiles = (dir, ext) => (existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith(ext)).map((name) => join(dir, name).replace(/\\/g, '/')) : []);
const SCREENS = ['app/components/WebStream.tsx', ...phoneFiles('app/lib/phone/media', '.ts'), ...phoneFiles('app/components/phone/media', '.tsx')];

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

let shared = '';
test('the shared module exists and holds every search rule', () => {
  shared = read(SHARED);
  for (const name of TYPES) assert.match(shared, new RegExp(`export type ${name}\\b`), `no export type ${name}`);
  for (const name of CONSTS) assert.match(shared, new RegExp(`export const ${name}\\b`), `no export const ${name}`);
  for (const name of FUNCTIONS) assert.match(shared, new RegExp(`export function ${name}\\b`), `no export function ${name}`);
});

test("readSource keeps the desktop's way of asking: a keyword for a related section, and the SORT order only when asked", () => {
  assert.match(shared, /export function readSource\(source: Source, what: Shown, after: string \| null, keyword\?: number, sorted = false, signal\?: AbortSignal\)/);
  assert.match(shared, /const order = sorted && what\.kind === 'search' \? searchOrder\(sortOf\(what\.filters\)\) : undefined;/);
});

test('the default feed and the search share one Filters type', () => {
  const hook = read('app/lib/web/use-ranked-feed.ts');
  assert.doesNotMatch(hook, /export type Filters\s*=/, 'use-ranked-feed.ts defines its own Filters');
});

for (const screen of SCREENS) {
  test(`${screen} keeps no copy of the search rules`, () => {
    const text = read(screen);
    for (const name of TYPES) assert.doesNotMatch(text, new RegExp(`\\btype ${name}\\s*=`), `its own type ${name}`);
    // Top level only: PhoneMedia.tsx's `sourceLabel` inside the component is the SOURCE chip's own words, not this one.
    for (const name of CONSTS) assert.doesNotMatch(text, new RegExp(`^(export )?const ${name}\\s*=`, 'm'), `its own const ${name}`);
    for (const name of FUNCTIONS) assert.doesNotMatch(text, new RegExp(`\\bfunction ${name}\\s*[<(]`), `its own function ${name}`);
  });
}

for (const screen of ['app/components/WebStream.tsx', 'app/lib/phone/media/use-media-feed.ts', 'app/components/phone/media/PhoneMedia.tsx']) {
  test(`${screen} takes the search rules from the shared module`, () => {
    assert.match(read(screen), /from '(\.\.\/)+(lib\/)?web\/media-request'/, 'not imported from media-request');
  });
}

test("the phone asks each source the main list's way (in SORT order, no keyword), as before", () => {
  // Since R1204-10 step 2 the phone asks through the search hook it shares with the desktop (use-media-search.ts).
  const phone = read('app/lib/phone/media/use-media-feed.ts');
  const asker = /from '\.\.\/\.\.\/web\/use-media-search'/.test(phone) ? read('app/lib/web/use-media-search.ts') : phone;
  const calls = asker.match(/readSource\([^\n]*/g) ?? [];
  assert.ok(calls.length > 0, 'the phone never calls readSource');
  for (const call of calls) assert.match(call, /^readSource\([^()]*, undefined, true[,)]/, `${call} is not the main list's way`);
});

test("the phone's copy file is gone", () => {
  assert.ok(!existsSync('app/lib/phone/media/feed.ts'), 'app/lib/phone/media/feed.ts is still there');
});

console.log(failures === 0 ? 'check-search-shared: all passed' : `check-search-shared: ${failures} failed`);
process.exit(failures === 0 ? 0 : 1);
