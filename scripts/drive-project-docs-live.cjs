/*
 * Change B asked of the LIVE database (SPEC-new-projects.md, P8), as the kept test accounts A and B and a signed-out visitor.
 * Run at home, one short go:   node scripts/drive-project-docs-live.cjs
 *
 * A makes one private project with a document; B and a visitor get nothing of it; then EVERYONE: they read and write nothing, the visitor
 * without a name; B as an editor of LORE writes there and not in DOCS; A, the owner, deletes B's document; the project goes and A's own
 * document comes home as ONLY ME, then is deleted. Nothing else is written; it cleans up even when a line fails.
 */
const assert = require('node:assert/strict');
const { createClient } = require('@supabase/supabase-js');
const { loadEnv, testAccountClient } = require('./browser.cjs');

const pass = (what) => console.log(`  ok   ${what}`);
const count = (answer) => (answer.data ?? []).length;

(async () => {
  loadEnv();
  const a = await testAccountClient('A');
  const b = await testAccountClient('B');
  const visitor = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const docs = [];
  const write = async (who, folder, title) => {
    const made = await who.client.from('docs').insert({ title, access: 'project', folder_id: folder }).select('id').single();
    if (made.data) docs.push(made.data.id);
    return made;
  };

  const made = await a.client.from('projects').insert({ name: 'LIVE CHECK DELETE ME', visibility: 'private', shelves: ['lore', 'docs', 'people'] }).select('id').single();
  assert.equal(made.error, null, `A makes a project: ${made.error?.message}`);
  const id = made.data.id;
  const shelf = (who, name) => who.rpc('project_docs', { project: id, shelf: name });
  const folder = (who, name) => who.client.rpc('project_doc_folder', { project: id, shelf: name });
  try {
    const lore = await folder(a, 'lore');
    assert.equal(lore.error, null, `A gets the LORE folder: ${lore.error?.message}`);
    assert.equal((await folder(a, 'lore')).data, lore.data, 'asked twice, one folder');
    const plans = await folder(a, 'docs');
    const own = await write(a, lore.data, 'LIVE CHECK A');
    assert.equal(own.error, null, `A writes a document: ${own.error?.message}`);
    assert.equal(count(await a.client.from('docs').update({ summary: 'changed' }).eq('id', own.data.id).select('id')), 1, 'and changes it');
    assert.equal(count(await shelf(a.client, 'lore')), 1, 'and it is on the shelf');
    pass('A wrote a document on LORE of a private project');

    assert.equal(count(await shelf(b.client, 'lore')), 0, 'B gets nothing of the shelf');
    assert.equal(count(await b.client.rpc('project_doc', { target: own.data.id })), 0, 'nor the document');
    assert.equal(count(await b.client.from('docs').select('id').eq('id', own.data.id)), 0, 'nor its row');
    assert.notEqual((await folder(b, 'lore')).error, null, 'nor the folder to write in');
    assert.notEqual((await write(b, lore.data, 'B')).error, null, 'nor write there by its id');
    assert.equal(count(await shelf(visitor, 'lore')), 0, 'a visitor gets nothing of the shelf');
    assert.equal(count(await visitor.rpc('project_doc', { target: own.data.id })), 0, 'nor the document');
    pass('PRIVATE: B and a visitor get nothing');

    assert.equal(count(await a.client.from('projects').update({ visibility: 'public' }).eq('id', id).select('id')), 1, 'A opens it to everyone');
    assert.equal(count(await shelf(b.client, 'lore')), 1, 'B reads it');
    assert.equal(count(await b.client.from('docs').update({ summary: 'B' }).eq('id', own.data.id).select('id')), 0, 'and cannot change it');
    assert.equal(count(await b.client.from('docs').delete().eq('id', own.data.id).select('id')), 0, 'or delete it');
    const seen = await visitor.rpc('project_doc', { target: own.data.id });
    assert.equal(seen.data?.[0]?.title, 'LIVE CHECK A', 'a visitor reads it');
    assert.equal(seen.data[0].name, 'ANONYMOUS', 'without the writer\'s name');
    assert.equal(seen.data[0].person, null, 'or account');
    assert.equal(count(await visitor.from('docs').select('id').eq('id', own.data.id)), 0, 'and not the row itself');
    pass('EVERYONE: B and a visitor read and write nothing; no name for the visitor');

    assert.equal((await a.client.from('project_people').insert({ project: id, person: b.id, role: 'editor', shelves: ['lore'] })).error, null, 'A adds B as an editor of LORE');
    const theirs = await write(b, lore.data, 'LIVE CHECK B');
    assert.equal(theirs.error, null, `B writes on LORE: ${theirs.error?.message}`);
    assert.notEqual((await write(b, plans.data, 'B')).error, null, 'but not on DOCS');
    assert.equal(count(await b.client.from('docs').delete().eq('id', own.data.id).select('id')), 0, 'and cannot delete A\'s');
    assert.equal(count(await a.client.from('docs').delete().eq('id', theirs.data.id).select('id')), 1, 'A, the owner, deletes B\'s');
    pass('an editor writes only on their shelf; the owner can delete what is there');

    assert.equal(count(await a.client.from('projects').delete().eq('id', id).select('id')), 1, 'A deletes the project');
    const home = await a.client.from('docs').select('access, folder_id').eq('id', own.data.id).single();
    assert.deepEqual(home.data, { access: 'private', folder_id: null }, 'the document is home as ONLY ME');
    assert.equal(count(await b.client.from('docs').select('id').eq('id', own.data.id)), 0, 'and B no longer reads it');
    pass('the project went; its document came home as ONLY ME');
  } finally {
    for (const who of [a, b]) if (docs.length > 0) await who.client.from('docs').delete().in('id', docs).eq('owner_id', who.id);
    await a.client.from('projects').delete().eq('id', id);
    if (docs.length > 0) await a.client.from('docs').delete().in('id', docs).eq('owner_id', a.id);
    let left = count(await a.client.from('projects').select('id').eq('id', id));
    for (const who of [a, b]) left += count(await who.client.from('docs').select('id').in('id', docs));
    console.log(`  --   cleaned up, left behind: ${left}`);
    if (left > 0) process.exitCode = 1;
  }
  console.log('ok drive-project-docs-live: change B holds on the live database');
  process.exit();
})().catch((error) => {
  console.error(`FAIL ${error.message}`);
  process.exit(1);
});
