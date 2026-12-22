/*
 * MEDIA opened to signed-out visitors (2026-11-09), read from the migration, with no database: the RECOMMENDED feed names
 * people only for signed-in accounts. What a visitor really gets is asked of the live site and database, at home, by
 * check-media-visitors.cjs.
 *   node Temp/check-media-visitors-code.cjs
 * Its claims are counted by Temp/claims.cjs.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { claim, done } = require('./claims.cjs').claims('media visitors, from the files');

const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261109003047_media_open_to_visitors.sql'), 'utf8').replace(/\r\n/g, '\n');

claim('the feed names people only for signed-in accounts (the migration)', () => {
  assert.match(sql, /named boolean := auth\.uid\(\) is not null and not coalesce\(public\.is_guest\(\), false\);/);
  assert.match(sql, /select case when named then r\.person end, case when named then p\.display_name end,/);
});

done();
