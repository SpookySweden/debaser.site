/*
 * FOR YOU's private history (`user_history`; Luke's OK 2026-11-13), read from the files, with no database: the table holds
 * no counts, token or message text, it goes with the account, it is capped and cleaned, and the hourly fetch runs the
 * clean-up. What the live database does with a row is asked at home by check-user-history.cjs.
 *   node Temp/check-user-history-code.cjs
 * Its claims are counted by Temp/claims.cjs.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { claim, done } = require('./claims.cjs').claims('user history, from the files');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');
const migration = read('supabase/migrations/20261113210656_user_history.sql');

claim('no counts, token or message text in the table', () => {
  const columns = /create table if not exists public\.user_history \(([\s\S]*?)\n\);/.exec(migration)[1];
  assert.doesNotMatch(columns, /count|views|likes|token|message/i);
});
claim('deleted with the account', () => assert.match(migration, /references auth\.users \(id\) on delete cascade/));
claim('the 3,000-row cap', () => assert.match(migration, /offset 3000/));
claim('the 90-day clean-up', () => assert.match(migration, /interval '90 days'/));
claim('the hourly fetch runs it with its lock', () => assert.match(read('app/api/web/ingest/route.ts'), /rpc\('web_forget_old_history', \{ p_secret: lock \}\)/));

done();
