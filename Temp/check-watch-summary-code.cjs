/*
 * An imported YouTube history's summary on the account (`user_watch_summary`, Luke's OK 2026-11-14: "A: Yes, new
 * table"), read from the files, with no database: the shape Luke OK'd and nothing more, and the hourly fetch runs the
 * clean-up. Who may read and write it is asked of the live database, at home, by check-watch-summary.cjs.
 *   node Temp/check-watch-summary-code.cjs
 * Its claims are counted by Temp/claims.cjs.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { claim, done } = require('./claims.cjs').claims('watch summary, from the files');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
const migration = read('supabase/migrations/20261114223035_watch_summary.sql');

claim('the person, channel names with a strength and a month, words, and when: no videos, titles or addresses', () => {
  const columns = /create table if not exists public\.user_watch_summary \(([\s\S]*?)\n\);/.exec(migration)[1];
  assert.deepEqual([...columns.matchAll(/^  ([a-z_]+) [a-z]/gm)].map((match) => match[1]).filter((name) => name !== 'constraint'), ['person', 'channels', 'words', 'imported_at'], 'the person, channel names with a strength and a month, words, and when');
  assert.doesNotMatch(columns, /title|url|video|token/i);
});
claim('deleted with the account', () => assert.match(migration, /references auth\.users \(id\) on delete cascade/));
claim('visitors have no grant', () => assert.match(migration, /revoke all on public\.user_watch_summary from public, anon, authenticated;/));
claim('the clean-up is 12 months', () => assert.match(migration, /interval '12 months'/));
claim('the hourly fetch runs the clean-up with its lock', () => assert.match(read('app/api/web/ingest/route.ts'), /rpc\('web_forget_old_watch_summary', \{ p_secret: lock \}\)/));

done();
