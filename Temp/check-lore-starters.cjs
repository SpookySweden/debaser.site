/*
 * Only Luke and moderators start lore pages (Luke, 2026-11-30, card R1130-63; SPEC-live-docs.md decision 9), held on the live
 * database by supabase/migrations/20261130221032_lore_pages_by_moderators.sql:
 *   node Temp/check-lore-starters.cjs
 *
 * TEST ACCOUNT A (a kept, hidden test account, not a moderator):
 *   1. is refused a new document in the LORE folder, with the trigger's own words;
 *   2. is refused a move of its own document into LORE, and may still rename that document (an edit that is not a move);
 *   3. is refused a new row in the old lore_pages table.
 * Everything A makes is deleted again at the end, whatever happens; if a refusal ever fails, the row that got in is deleted
 * too, so a broken rule never leaves a lore page up.
 * Not held here: Luke or a moderator starting a page (no moderator's sign-in in checks); editing a page already in LORE
 * (the trigger only looks at a change of folder; the mock check holds the rest).
 */
const assert = require('node:assert/strict');
const { loadEnv, testAccountClient } = require('../scripts/browser.cjs');

const LORE = '00000000-0000-4000-8000-00000000d0c1';
const REFUSED = /only Luke and moderators start lore pages/;

(async () => {
  loadEnv();
  const a = await testAccountClient('A');
  const db = a.client;
  const aId = (await db.auth.getUser()).data.user.id;
  const made = [];
  try {
    // 1. A new document in LORE.
    const inLore = await db
      .from('docs')
      .insert({ title: 'CHECK LORE STARTERS', summary: '', access: 'public', folder_id: LORE, slug: 'check-lore-starters', owner_label: 'TEST ACCOUNT A', created_by_label: 'TEST ACCOUNT A', updated_by_label: 'TEST ACCOUNT A' })
      .select('id')
      .maybeSingle();
    if (inLore.data) made.push(inLore.data.id);
    assert.ok(inLore.error, 'a new lore page by a member is refused');
    assert.match(inLore.error.message, REFUSED, `and refused by the lore rule: ${inLore.error.message}`);

    // 2. A's own document, moved into LORE.
    const own = await db
      .from('docs')
      .insert({ title: 'CHECK LORE STARTERS OWN', summary: '', access: 'private', folder_id: null, owner_label: 'TEST ACCOUNT A', created_by_label: 'TEST ACCOUNT A', updated_by_label: 'TEST ACCOUNT A' })
      .select('id')
      .single();
    assert.ifError(own.error);
    made.push(own.data.id);
    const moved = await db.from('docs').update({ folder_id: LORE }).eq('id', own.data.id).select('folder_id');
    assert.ok(moved.error, 'a move into LORE by a member is refused');
    assert.match(moved.error.message, REFUSED, `and refused by the lore rule: ${moved.error.message}`);
    const renamed = await db.from('docs').update({ title: 'CHECK LORE STARTERS RENAMED' }).eq('id', own.data.id).select('title').single();
    assert.ifError(renamed.error);
    assert.equal(renamed.data.title, 'CHECK LORE STARTERS RENAMED', 'an edit that is not a move still goes through');

    // 3. The old table.
    const old = await db.from('lore_pages').insert({ slug: 'check-lore-starters', title: 'CHECK', created_by: aId, updated_by: aId }).select('id').maybeSingle();
    if (old.data) await db.from('lore_pages').delete().eq('id', old.data.id);
    assert.ok(old.error, 'a new lore_pages row by a member is refused');

    console.log('check-lore-starters: a member is refused a new lore page, a move into LORE and a lore_pages row; renaming its own document still works');
  } finally {
    if (made.length > 0) await db.from('docs').delete().in('id', made).eq('owner_id', aId);
    await db.from('docs').delete().eq('owner_id', aId).like('title', 'CHECK LORE STARTERS%');
    await db.auth.signOut();
  }
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
