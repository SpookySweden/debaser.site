/*
 * A signed-in person can still upload a file: one real upload as test account A into its own folder, removed at once. The
 * words of the rules on storage.objects are read, with no database, by check-storage-rules-words.cjs; they can be fine and
 * the upload still broken.
 *   node Temp/check-storage-rules.cjs
 */
const assert = require('node:assert/strict');
const { loadEnv, testAccountClient } = require('../scripts/browser.cjs');

(async () => {
  loadEnv();
  const a = await testAccountClient('A');
  const name = `${a.id}/check-storage-rules-${Date.now()}.mp3`;
  const { error } = await a.client.storage.from('mp3').upload(name, Buffer.from([0xff, 0xfb, 0x90, 0x00, 0, 0, 0, 0]), { contentType: 'audio/mpeg', upsert: false });
  assert.equal(error, null, `a signed-in person can upload into their own folder: ${error?.message}`);
  const gone = await a.client.storage.from('mp3').remove([name]);
  assert.equal((gone.data ?? []).length, 1, 'and take it out again');
  console.log('  ok    a real upload goes through, and was removed');
})()
  .then(() => {
    console.log('storage rules: uploads work.');
    process.exit(0);
  })
  .catch((failure) => {
    console.error(`FAILED: ${failure.message}`);
    process.exit(1);
  });
