/*
 * YOUR YOUTUBE on the account (`user_youtube_taste`, Luke's OK 2026-11-13), read from the files, with no database: no
 * counts or token in the table or the browser's copy, and UNLINK deletes the row. Who may read and write it is asked of
 * the live database, at home, by check-youtube-taste.cjs.
 *   node Temp/check-youtube-taste-code.cjs
 * Its claims are counted by Temp/claims.cjs.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { claim, done } = require('./claims.cjs').claims('youtube taste, from the files');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
const migration = read('supabase/migrations/20261113173009_youtube_taste.sql');

claim('no counts and no token in the table', () => {
  const columns = /create table if not exists public\.user_youtube_taste \(([\s\S]*?)\n\);/.exec(migration)[1];
  assert.doesNotMatch(columns, /count|views|likes|token/i);
});
claim('deleted with the account', () => assert.match(migration, /references auth\.users \(id\) on delete cascade/));
claim('visitors have no grant', () => assert.match(migration, /revoke all on public\.user_youtube_taste from public, anon, authenticated;/));
claim('the clean-up is 30 days', () => assert.match(migration, /interval '30 days'/));
claim('the account copy never carries a token', () => assert.doesNotMatch(read('app/lib/web/youtube-taste.ts'), /provider_token|access_token/));
claim('UNLINK deletes the row', () => assert.match(read('app/lib/web/youtube-link.ts'), /void forgetAccountTaste\(\);/));
claim('the hourly fetch runs the clean-up with its lock', () => assert.match(read('app/api/web/ingest/route.ts'), /rpc\('web_forget_old_youtube_taste', \{ p_secret: lock \}\)/));

done();
