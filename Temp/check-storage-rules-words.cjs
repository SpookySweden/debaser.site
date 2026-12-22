/*
 * The rules on uploaded files (storage.objects) must never read storage.objects themselves. Postgres calls that infinite recursion, and it refuses every insert into the
 * table, for every bucket, because a table's insert rules are all put together before any is decided: every signed-in upload on the site failed for three days
 * in November 2026 because of one such rule. A function can read it; a rule can't.
 *   node Temp/check-storage-rules-words.cjs
 * Its claims are counted by Temp/claims.cjs.
 *
 * Reads the migrations in order, so it sees what is in force: a dropped rule stops counting, a recreated one counts by its new words.
 * `STORAGE_RULES_BEFORE=<timestamp>` reads only the migrations before that one, which is how this check is shown catching the rule that did it.
 * The rules' words can be fine and the upload still broken: check-storage-rules.cjs makes one real upload, at home.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { claim, done } = require('./claims.cjs').claims('storage rules, the words');

const DIR = path.join(__dirname, '..', 'supabase', 'migrations');
const before = process.env.STORAGE_RULES_BEFORE ?? '';
const rules = new Map();
for (const file of fs.readdirSync(DIR).filter((name) => name.endsWith('.sql')).sort()) {
  if (before !== '' && file >= before) continue;
  // Comments can name what they like.
  const sql = fs.readFileSync(path.join(DIR, file), 'utf8').replace(/\r\n/g, '\n').replace(/--.*$/gm, '');
  for (const match of sql.matchAll(/(drop policy(?: if exists)?|create policy)\s+"([^"]+)"\s+on\s+storage\.objects\b([\s\S]*?);/gi)) {
    if (match[1].toLowerCase().startsWith('drop')) rules.delete(match[2]);
    else rules.set(match[2], { file, body: match[3] });
  }
}

claim(`the rules were found (${rules.size})`, () => assert.ok(rules.size >= 10, `the rules were found (${rules.size})`));

claim(`none of the ${rules.size} rules in force reads its own table`, () => {
  const reading = [...rules].filter(([, rule]) => /\bstorage\s*\.\s*objects\b|\bfrom\s+objects\b/i.test(rule.body)).map(([name, rule]) => `"${name}" (${rule.file})`);
  assert.deepEqual(reading, [], `a rule on storage.objects reads storage.objects, which refuses every upload on the site: ${reading.join(', ')}`);
});

done();
