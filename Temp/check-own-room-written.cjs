/**
 * Your own room is in the database before anything is put into it, by whatever way in; and a refusal says its own cause.
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/watch/refusal-words.ts --rootDir app --outDir Temp/own-room-written-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *
 * What it does in a browser: scripts/drive-own-room-unwritten.cjs. Here: no file writes things into a room by its id without asking
 * `ownRoomWritten` first, unless it is named below with its reason. A new way in that forgets it is red.
 */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');

/** The writes that are refused in a room the database does not hold. */
const WRITES = /\.(addToQueue|addSeriesToQueue|playNow|announceRoom)\(|repository\.sendMessage\(\{\s*(?:\n\s*)?roomId/;
const WITHOUT = {
  'app/lib/watch/go-live.ts': 'makes the stream room it writes to, a line before',
  'app/lib/watch/my-queue.ts': 'a room that is live: it was read a moment before; your own goes through its session',
  'app/components/WatchInRoomKey.tsx': 'a room that is live: read a line before',
  'app/components/WatchWindow.tsx': "somebody else's room, which one is in",
  'app/components/StreamQueueWindow.tsx': "somebody else's room; in your own it goes through its session",
};
function unguarded(files) {
  const red = [];
  for (const [file, text] of files) if (WRITES.test(text) && !/\bownRoomWritten\(/.test(text) && WITHOUT[file] === undefined) red.push(file);
  return red;
}
const files = execFileSync('git', ['ls-files', 'app/components', 'app/lib'], { encoding: 'utf8' })
  .split('\n')
  .filter((file) => /\.tsx?$/.test(file) && !/app\/lib\/watch\/(mock-|supabase-|repository)/.test(file))
  .map((file) => [file, readFileSync(file, 'utf8').replace(/\r\n/g, '\n')]);
assert.deepEqual(unguarded(files), [], 'these write into a room by its id and never ask ownRoomWritten');
for (const name of Object.keys(WITHOUT)) assert.ok(WRITES.test(files.find(([file]) => file === name)?.[1] ?? ''), `${name} writes nothing of the kind any more: take it off the list`);
assert.deepEqual(unguarded([['app/new.ts', 'await repository.addToQueue({ roomId })']]), ['app/new.ts'], 'a new way in that forgets it is seen');
console.log('ok  every way into a room asks for it to be written first');

const room = files.find(([file]) => file === 'app/components/WatchRoom.tsx')[1];
assert.ok(/if \(!openOwn\) return;\n\s*void ownRoomWritten\(roomId\)/.test(room), 'your own room is written as soon as it is open');
console.log('ok  and as soon as it is open');

const words = require('./own-room-written-out/lib/watch/refusal-words.js');
const RULE = 'ONLY THE HOST CAN CHANGE THAT.';
const cases = [
  [{ code: '42501', message: 'not allowed' }, true, RULE],
  [{ code: '', message: 'new row violates row-level security policy' }, true, RULE],
  [{ code: '42501', message: 'not allowed' }, false, words.SIGN_IN_RAN_OUT],
  [{ code: 'PGRST301', message: 'JWT expired' }, true, words.SIGN_IN_RAN_OUT],
  [{ code: '57014', message: 'canceling statement due to statement timeout' }, true, words.TOO_SLOW],
  [{ code: 'PGRST003', message: 'Timed out acquiring connection from connection pool.' }, true, words.TOO_SLOW],
  [{ code: '', message: 'TypeError: Failed to fetch' }, true, words.NOT_REACHED],
  [null, true, words.NOT_REACHED],
  [{ code: 'XX000', message: 'internal' }, true, words.DID_NOT_WORK],
];
for (const [error, signedIn, said] of cases) assert.equal(words.whyRefused(error, RULE, signedIn), said, JSON.stringify(error));
assert.equal(cases.filter(([, , said]) => said === RULE).length, 2, 'only the rule itself says the rule');
console.log('ok  only the rule says ONLY THE HOST; a lost sign-in, a slow server and a lost line say their own');
const store = readFileSync('app/lib/watch/supabase-watch-repository.ts', 'utf8');
assert.ok(!/throw new Error\([^)]*'ONLY THE HOST/.test(store), 'the store never says ONLY THE HOST without asking why');
console.log('check-own-room-written: 4 passed');
