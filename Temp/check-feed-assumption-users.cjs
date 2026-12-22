/*
 * WHO READS THE FEED'S ASSUMPTION (SPEC-media-redesign.md, phase 4; l2-polish-2): only the page that draws its keys. The dock's MEDIA window and
 * the phone's MEDIA screen share `app/lib/phone/media/use-media-feed.ts`; if that hook, a window or a phone file imported
 * `lib/web/feed-assumption`, the stored choice would change a feed that has no key to show it (a hidden setting).
 *   node Temp/check-feed-assumption-users.cjs
 *
 * Reads the source for the IMPORT only (what may know the store), which is the one thing a behaviour check cannot see from outside; the behaviour
 * (a feed without keys ranks by BALANCED whatever the store holds) is held by check-media-feed-sections.cjs `assumptionFor`.
 */
const assert = require('node:assert/strict');
const { readdirSync, readFileSync, statSync } = require('node:fs');
const { join, relative } = require('node:path');

const ROOT = join(__dirname, '..', 'app');
const ALLOWED = new Set(['app/lib/web/feed-assumption.ts', 'app/components/FeedSections.tsx', 'app/components/WebStream.tsx']);

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(name)) files.push(full);
  }
})(ROOT);

const users = files
  .filter((file) => /from\s+['"][^'"]*feed-assumption['"]/.test(readFileSync(file, 'utf8')))
  .map((file) => relative(join(__dirname, '..'), file).split('\\').join('/'))
  .sort();

assert.deepEqual(
  users.filter((file) => !ALLOWED.has(file)),
  [],
  'only the page (WebStream.tsx, FeedSections.tsx) may read the assumption: a window, the phone or a shared hook that does makes a setting with no key',
);
assert.ok(users.includes('app/components/WebStream.tsx'), 'the page still reads it (the check is looking at the right files)');
const hook = 'app/lib/phone/media/use-media-feed.ts';
assert.ok(files.some((file) => file.split('\\').join('/').endsWith(hook)), 'the shared window/phone hook exists where this check looks');
assert.ok(!users.includes(hook), 'the shared hook (dock window and phone) does not read it');
console.log(`  ok  ${users.length} files read the assumption: ${users.join(', ')}`);
console.log('1 steps passed');
