/*
 * Change C asked of the LIVE database (SPEC-new-projects.md, P10), as the kept test accounts A and B and a signed-out visitor.
 * Run at home, one short go:   node scripts/drive-project-chat-live.cjs
 *
 * A makes one private project with CHAT: it has #general; B and a visitor get nothing of it, by asking or live; then EVERYONE: B reads, talks,
 * and A hears the line live; B makes no channel and touches no line of A's; the visitor still gets nothing; A removes B's line, then the
 * project, and the chat goes with it. Nothing else is written; it cleans up even when a line fails.
 */
const assert = require('node:assert/strict');
const { createClient } = require('@supabase/supabase-js');
const { loadEnv, testAccountClient } = require('./browser.cjs');

const pass = (what) => console.log(`  ok   ${what}`);
const count = (answer) => (answer.data ?? []).length;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const until = async (asked, ms = 15000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) if (asked()) return true;
  return false;
};

(async () => {
  loadEnv();
  const a = await testAccountClient('A');
  const b = await testAccountClient('B');
  const visitor = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  /** Hears a project's new lines, the way the site does. */
  const listen = async (who, project) => {
    const heard = [];
    let state = '';
    who.client.channel(`live-check-${project}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'project_messages', filter: `project=eq.${project}` }, (change) => heard.push(change.new.body))
      .subscribe((next) => { state = next; });
    assert.ok(await until(() => state === 'SUBSCRIBED'), `listening (${state})`);
    await sleep(2500); // the database takes up a new listener a moment after it says so
    return heard;
  };

  const made = await a.client.from('projects').insert({ name: 'LIVE CHECK DELETE ME', visibility: 'private', shelves: ['chat', 'people'] }).select('id').single();
  assert.equal(made.error, null, `A makes a project: ${made.error?.message}`);
  const id = made.data.id;
  const channels = (who) => who.from('project_channels').select('id, name').eq('project', id);
  const lines = (who) => who.from('project_messages').select('id, body').eq('project', id);
  try {
    const own = await channels(a.client);
    assert.deepEqual((own.data ?? []).map((row) => row.name), ['general'], 'it has #general');
    const general = own.data[0].id;
    const say = (who, body) => who.from('project_messages').insert({ channel: general, body }).select('id').single();
    const heardByA = await listen(a, id);
    const heardByB = await listen(b, id);
    const first = await say(a.client, 'live check A');
    assert.equal(first.error, null, `A says a line: ${first.error?.message}`);
    assert.ok(await until(() => heardByA.includes('live check A')), 'A hears it live');
    pass('A has #general, says a line and hears it live');

    assert.equal(count(await channels(b.client)) + count(await lines(b.client)), 0, 'B sees no channel and no line');
    assert.notEqual((await say(b.client, 'B')).error, null, 'and cannot talk');
    assert.equal(heardByB.length, 0, 'and heard nothing live');
    assert.equal(count(await channels(visitor)) + count(await lines(visitor)), 0, 'nor does a visitor');
    pass('PRIVATE: B and a visitor get nothing, live or asked');

    assert.equal(count(await a.client.from('projects').update({ visibility: 'public' }).eq('id', id).select('id')), 1, 'A opens it to everyone');
    assert.equal(count(await lines(b.client)), 1, 'B reads the line');
    assert.equal((await b.client.rpc('project_unread', { project: id })).data?.[0]?.lines, 1, 'as one unread');
    assert.equal((await b.client.rpc('project_mark_read', { target: general })).error, null, 'marks it read');
    assert.equal((await b.client.rpc('project_unread', { project: id })).data?.[0]?.lines, 0, 'and none is left');
    const theirs = await say(b.client, 'live check B');
    assert.equal(theirs.error, null, `B talks: ${theirs.error?.message}`);
    assert.ok(await until(() => heardByA.includes('live check B')), 'and A hears it live');
    pass('EVERYONE: B reads, talks, and A hears it live');

    assert.notEqual((await b.client.from('project_channels').insert({ project: id, name: 'theirs' })).error, null, 'B makes no channel');
    assert.equal(count(await b.client.from('project_messages').update({ body: 'x' }).eq('id', first.data.id).select('id')), 0, 'rewrites no line of A\'s');
    assert.equal(count(await b.client.from('project_messages').delete().eq('id', first.data.id).select('id')), 0, 'and removes none');
    assert.equal(count(await a.client.from('project_messages').update({ body: 'x' }).eq('id', theirs.data.id).select('id')), 0, 'A rewrites no line of B\'s');
    assert.equal(count(await channels(visitor)) + count(await lines(visitor)), 0, 'a visitor still gets nothing');
    assert.notEqual((await say(visitor, 'visitor')).error, null, 'and cannot talk');
    assert.equal(count(await a.client.from('project_messages').delete().eq('id', theirs.data.id).select('id')), 1, 'A, the owner, removes B\'s line');
    pass('nobody touches another\'s words; the owner can remove a line; a visitor gets nothing');
  } finally {
    await a.client.removeAllChannels();
    await b.client.removeAllChannels();
    await a.client.from('projects').delete().eq('id', id);
    const left = count(await a.client.from('projects').select('id').eq('id', id)) + count(await channels(a.client)) + count(await lines(a.client));
    console.log(`  --   cleaned up, left behind: ${left}`);
    if (left > 0) process.exitCode = 1;
  }
  console.log('ok drive-project-chat-live: change C holds on the live database');
  process.exit();
})().catch((error) => {
  console.error(`FAIL ${error.message}`);
  process.exit(1);
});
