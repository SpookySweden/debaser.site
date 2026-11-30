/*
 * UP NEXT step 8 (SPEC-up-next.md; Luke, 2026-11-30: "Build both (Recommended)"): the one live check of `tab_watches`. Against
 * the live database on SERVER, as the kept test accounts:
 *   - TEST ACCOUNT A notes lines through `tab_watches_note` (a media line kept; another site's, and one under 30 s, refused)
 *     and reads them back; the same address again adds its seconds;
 *   - nobody writes the table straight, A included;
 *   - TEST ACCOUNT B can neither read A's lines, change them, forge one in A's name, nor delete them;
 *   - a visitor cannot read the table or call the function;
 *   - A's CLEAR (its own delete) leaves nothing behind, so the check leaves no rows.
 *
 *   node scripts/probe-tab-watches.cjs     (through heavy-step.cjs --live-check)
 */
const assert = require('node:assert/strict');
const { createClient } = require('@supabase/supabase-js');
const { loadEnv, testAccountClient } = require('./browser.cjs');

const ADDRESS = 'https://www.youtube.com/watch?v=probe000001';

(async () => {
  loadEnv();
  const a = await testAccountClient('A');
  const b = await testAccountClient('B');
  const visitor = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const now = Date.now();
  const line = (address, seconds) => ({ address, title: 'PROBE LINE', seconds, length: 600, first: now - 60000, last: now - 60000 });

  // A, through the checked function only.
  const noted = await a.client.rpc('tab_watches_note', { p_lines: [line(ADDRESS, 45), line('https://mail.google.com/mail/u/0/', 300), line('https://vimeo.com/probe', 10)] });
  assert.equal(noted.error, null, `A notes its lines (${noted.error?.message ?? ''})`);
  assert.equal(noted.data, 1, 'one line kept: another site and a play under 30 s are refused');
  const again = await a.client.rpc('tab_watches_note', { p_lines: [line(ADDRESS, 30)] });
  assert.equal(again.error, null);
  const own = await a.client.from('tab_watches').select('address, site, seconds, length_seconds, first_at').eq('person', a.id);
  assert.equal(own.error, null);
  assert.deepEqual(own.data.map((row) => [row.address, row.site, row.seconds, row.length_seconds]), [[ADDRESS, 'youtube', 75, 600]], 'A reads its one line; the same address added up');
  assert.ok(Math.abs(Date.parse(own.data[0].first_at) - (now - 60000)) < 5000, `the time played is the one handed over, not the time it was saved (${own.data[0].first_at})`);
  console.log('  ok    A notes through tab_watches_note, refused lines are not kept, the same address adds up');

  const straight = await a.client.from('tab_watches').insert({ person: a.id, address: 'https://vimeo.com/straight', site: 'vimeo', seconds: 40 });
  assert.notEqual(straight.error, null, 'A cannot write the table straight');
  const bends = await a.client.from('tab_watches').update({ seconds: 999 }).eq('person', a.id).select('seconds');
  assert.ok(bends.error !== null || (bends.data ?? []).length === 0, 'A cannot change a line straight');
  console.log('  ok    nobody writes the table straight, A included');

  // B, someone else.
  const bReads = await b.client.from('tab_watches').select('address').eq('person', a.id);
  assert.equal(bReads.error, null);
  assert.equal(bReads.data.length, 0, "B cannot read A's lines");
  const bAll = await b.client.from('tab_watches').select('person');
  assert.ok((bAll.data ?? []).every((row) => row.person === b.id), "B's whole read holds only B's own lines, if any");
  const bForges = await b.client.from('tab_watches').insert({ person: a.id, address: 'https://vimeo.com/forged', site: 'vimeo', seconds: 40 });
  assert.notEqual(bForges.error, null, "B cannot write a line in A's name");
  const bDeletes = await b.client.from('tab_watches').delete().eq('person', a.id).select('address');
  assert.equal((bDeletes.data ?? []).length, 0, "B cannot delete A's lines");
  console.log("  ok    B cannot read, change, forge or delete A's lines");

  // A visitor.
  const seen = await visitor.from('tab_watches').select('person');
  assert.notEqual(seen.error, null, 'a visitor is refused the table outright (no grant)');
  const calls = await visitor.rpc('tab_watches_note', { p_lines: [line(ADDRESS, 45)] });
  assert.notEqual(calls.error, null, 'a visitor cannot call the function');
  console.log('  ok    a visitor is refused the table and the function');

  // A's own CLEAR: nothing left behind.
  const kept = await a.client.from('tab_watches').select('address').eq('person', a.id);
  assert.equal(kept.data.length, 1, "A's line is untouched by B");
  const cleared = await a.client.from('tab_watches').delete().eq('person', a.id).select('address');
  assert.equal(cleared.error, null, `A clears its own lines (${cleared.error?.message ?? ''})`);
  const after = await a.client.from('tab_watches').select('address').eq('person', a.id);
  assert.equal(after.data.length, 0, 'nothing left behind');
  console.log("  ok    A's CLEAR deletes its own lines; no rows left behind");
  await Promise.all([a.client.auth.signOut(), b.client.auth.signOut()]);
  console.log('probe-tab-watches: ok');
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
