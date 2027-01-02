/*
 * Guests in streams (SPEC-guests.md): the site's code keeps its side of what a guest may near. What the database itself
 * lets a guest near is asked of the live database, at home, by check-guests.cjs.
 *   node Temp/check-guests-code.cjs
 * Its claims are counted by Temp/claims.cjs.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { claim, done } = require('./claims.cjs').claims('guests, the code');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');

claim('a room that could not be asked is not a dead link: a failed request throws, only an answer is null', () => {
  const ask = read('app/lib/watch/supabase-watch-repository.ts').split('async joinByLink(')[1].split('\n  }')[0];
  assert.match(ask, /if \(error\) throw /);
  assert.match(read('app/components/use-join-by-link.ts'), /\.then\(settle, \(\) => settle\(undefined\)\)/);
});

claim('the server routes that take a session token refuse a guest', () => {
  for (const file of ['app/lib/web/web-session.ts', 'app/api/media/upload/route.ts', 'app/api/profile/avatar/route.ts', 'app/api/web/youtube/mine/route.ts']) {
    assert.match(read(file), /is_anonymous/, `${file} takes a session token, so it has to refuse a guest's`);
  }
});

claim("only the room stores use a guest's connection", () => {
  const repository = read('app/lib/watch/supabase-watch-repository.ts');
  assert.ok(repository.includes('/* --- the store ---'), 'the store marker was found');
  const beforeStore = repository.slice(0, repository.indexOf('/* --- the store ---'));
  const store = repository.slice(repository.indexOf('/* --- the store ---'));
  assert.doesNotMatch(store, /getSupabaseBrowserClient/, 'the room store goes by the room connection, or a guest in a private room hears nothing');
  assert.match(beforeStore, /function joinWatchingChannel/, "the site-wide watching channel stays the account's");
  assert.doesNotMatch(read('app/lib/watch/supabase-canvas-repository.ts'), /getSupabaseBrowserClient/, 'so does the canvas store');
});

// Reading a new canvas back in the insert is refused for everybody, and no canvas opens: the read rule's function can't see a row still being written. Live proof: Temp/guest-drive.cjs.
claim('opening a canvas does not read the new row back', () => {
  const opening = read('app/lib/watch/supabase-canvas-repository.ts');
  const openCanvas = opening.slice(opening.indexOf('async openCanvas('), opening.indexOf('async readCanvas('));
  assert.ok(openCanvas.length > 0, 'openCanvas was found in the store');
  assert.doesNotMatch(openCanvas, /\.select\(/, 'opening a canvas must not read the new row back in the same request');
});

done();
