/*
 * ANIMATE's server copy, live (push 5, migration 20261206185736_animate_server.sql): one real upload as kept test account A into
 * its own project folder, then everything removed. The rules' words can be right and the upload still broken (Temp/check-storage-rules.cjs),
 * and the upload rule here also calls animate_upload_allowed(), which reads storage.objects inside a definer function and needs a fresh
 * disk reading (TOOLING's task) to say yes.
 *   cd G:\debaser.site   (the folder with .env.local and .env.test)
 *   node <this worktree>\Temp\check-animate-upload.cjs
 *
 * What it does, all as test account A unless named: asks animate_upload_allowed(); adds one throwaway animate_projects row; uploads one
 * small gzip file to <A>/<project>/files/<sha256>; reads it back; checks a visitor with no session and test account B can't read it;
 * then removes the file and the row and checks both are gone. Nothing on a real account.
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { loadEnv, testAccountClient } = require('../scripts/browser.cjs');

(async () => {
  if (!loadEnv()) throw new Error('no .env.local here: run it from the main checkout');
  const a = await testAccountClient('A');
  const allowed = await a.client.rpc('animate_upload_allowed');
  assert.equal(allowed.error, null, `animate_upload_allowed() answers: ${allowed.error?.message}`);
  assert.equal(allowed.data, true, 'the disk reading is fresh and big enough, so uploads are allowed (false: TOOLING\'s disk task has not written a reading in the last 30 minutes)');
  console.log('  ok    animate_upload_allowed() says yes for test account A');

  const added = await a.client
    .from('animate_projects')
    .insert({ local_id: `check-animate-upload-${Date.now()}`, name: 'CHECK ANIMATE UPLOAD', width: 8, height: 8 })
    .select('id')
    .single();
  assert.equal(added.error, null, `test account A can add its own project row: ${added.error?.message}`);
  const project = added.data.id;
  const body = zlib.gzipSync(Buffer.from(JSON.stringify({ check: 'animate upload', at: new Date().toISOString() })));
  const sha = crypto.createHash('sha256').update(body).digest('hex');
  const name = `${a.id}/${project}/files/${sha}`;
  const bucket = a.client.storage.from('animate');
  try {
    const up = await bucket.upload(name, body, { contentType: 'application/gzip', upsert: false });
    assert.equal(up.error, null, `test account A can upload into its own project folder: ${up.error?.message}`);
    console.log(`  ok    one upload went through (${body.length} bytes)`);

    const back = await bucket.download(name);
    assert.equal(back.error, null, `and read it back: ${back.error?.message}`);
    assert.ok(Buffer.from(await back.data.arrayBuffer()).equals(body), 'the same bytes come back');
    console.log('  ok    test account A reads back the same bytes');

    const { createClient } = require('@supabase/supabase-js');
    const visitor = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const seen = await visitor.storage.from('animate').download(name);
    assert.ok(seen.error !== null || seen.data === null, 'a visitor with no session cannot read an unshared file');
    console.log('  ok    a visitor with no session cannot read it');

    const b = await testAccountClient('B');
    const other = await b.client.storage.from('animate').download(name);
    assert.ok(other.error !== null || other.data === null, 'test account B cannot read test account A\'s file');
    console.log('  ok    test account B cannot read it');
  } finally {
    const gone = await bucket.remove([name]);
    const dropped = await a.client.from('animate_projects').delete().eq('id', project);
    const left = await bucket.list(`${a.id}/${project}/files`);
    const rows = await a.client.from('animate_projects').select('id').eq('id', project);
    console.log(`  clean up: file removed ${(gone.data ?? []).length}, row delete ${dropped.error === null ? 'ok' : dropped.error.message}, files left ${(left.data ?? []).length}, rows left ${(rows.data ?? []).length}`);
    assert.equal((left.data ?? []).length, 0, 'no file is left behind');
    assert.equal((rows.data ?? []).length, 0, 'no project row is left behind');
  }
  console.log('  ok    the file and the row are gone');
})()
  .then(() => {
    console.log('animate upload: allowed, uploaded, private, and cleaned up.');
    process.exit(0);
  })
  .catch((failure) => {
    console.error(`FAILED: ${failure.message}`);
    process.exit(1);
  });
