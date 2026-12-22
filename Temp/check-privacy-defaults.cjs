/*
 * The lamp switch means what it says, on the real database (SPEC-privacy-phase-1.md). The defaults in the code and the
 * migration, the mock store and the window are judged with no database by check-privacy-defaults-code.cjs.
 *   node Temp/check-privacy-defaults.cjs
 *
 * Live: it signs in as kept test accounts A and B. Its writes: A's lamp off and back on, and A's own presence stamp.
 * With A's lamp on, B reads A's stamp and hears it change; with it off, B does neither, a visitor never does, and A still
 * reads its own.
 */
const assert = require('node:assert/strict');
const { createClient } = require('@supabase/supabase-js');
const { loadEnv, testAccountClient } = require('../scripts/browser.cjs');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* --- the real database ------------------------------------------------------------------------------ */

async function live() {
  loadEnv();
  const a = await testAccountClient('A');
  const b = await testAccountClient('B');
  const visitor = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

  const stamp = () => a.client.from('profile_presence').upsert({ user_id: a.id, last_seen_at: new Date().toISOString(), is_online: false }, { onConflict: 'user_id' });
  const bReads = async () => (await b.client.from('profile_presence').select('user_id').eq('user_id', a.id)).data?.length ?? 0;
  const setLamp = async (on) => {
    const { error } = await a.client.from('profiles').update({ show_online: on }).eq('id', a.id);
    assert.equal(error, null, 'A can set its own lamp');
  };

  let heard = 0;
  const ear = b.client.channel(`privacy-defaults-${Date.now()}`).on('postgres_changes', { event: '*', schema: 'public', table: 'profile_presence' }, (change) => {
    if (change.new?.user_id === a.id) heard += 1;
  });
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, 6000);
    ear.subscribe((status) => {
      if (status !== 'SUBSCRIBED') return;
      clearTimeout(timer);
      resolve();
    });
  });
  await wait(2000);

  try {
    await setLamp(true);
    await stamp();
    await wait(4000);
    assert.equal(await bReads(), 1, 'lamp on: B reads A');
    assert.ok(heard > 0, 'lamp on: B hears A');

    await setLamp(false);
    await wait(500);
    heard = 0;
    await stamp();
    await wait(4000);
    assert.equal(await bReads(), 0, 'lamp off: B cannot read A');
    assert.equal(heard, 0, 'lamp off: B does not hear A');
    assert.equal((await a.client.from('profile_presence').select('user_id').eq('user_id', a.id)).data?.length, 1, 'lamp off: A still reads its own');
    assert.equal((await visitor.from('profile_presence').select('user_id')).error?.code, '42501', 'a visitor never can');
    assert.equal((await visitor.from('profiles').select('show_online').limit(1)).error?.code, '42501', 'nor read the switch');
    console.log('  ok    the lamp switch on the real database');
  } finally {
    await setLamp(true);
    await b.client.removeChannel(ear);
  }
}

(async () => {
  await live();
  console.log('privacy defaults: the lamp switch holds on the real database.');
  process.exit(0);
})().catch((error) => {
  console.error(`FAILED: ${error.message}`);
  process.exit(1);
});
