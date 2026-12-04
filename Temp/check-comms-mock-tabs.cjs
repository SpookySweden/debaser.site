/**
 * The mock comms store and other tabs (SPEC-android-app.md step 8c; app/lib/comms/mock-comms-repository.ts): a write by
 * another tab of this browser reaches this tab's listeners through the browser's `storage` event, and one tab alone sees
 * exactly what it saw before. Pure: a fake window with its own localStorage, no browser.
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/comms/mock-comms-repository.ts --rootDir app --outDir Temp/comms-mock-tabs-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *
 * What it holds:
 *   1. another tab's write (the stored threads change, then a `storage` event for the store's key) reaches every
 *      listener here with the new threads, and the next read sees them;
 *   2. an event for another key, or a cleared storage (key null), tells nobody;
 *   3. one tab alone: a send here tells each listener once, as before (the browser never fires `storage` in the tab
 *      that wrote, so there is no second telling).
 * Red without the listener: step 1 fails (nobody is told, the read still shows the old threads).
 */
const assert = require('node:assert/strict');

const store = new Map();
const handlers = [];
global.window = {
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  },
  addEventListener: (type, handler) => {
    if (type === 'storage') handlers.push(handler);
  },
};
const KEY = 'debaser.comms.mock.v2';
const at = '2026-12-04T08:00:00.000Z';
const thread = (messages) => ({ id: 'dm:a|b', participants: ['a', 'b'], kind: 'dm', name: '', ownerId: null, createdAt: at, updatedAt: at, messages, readAt: {} });
const message = (id, authorId, body) => ({ id, threadId: 'dm:a|b', authorId, authorName: authorId, body, createdAt: at });
store.set(KEY, JSON.stringify({ version: 2, threads: [thread([message('m1', 'b', 'FIRST')])] }));

const { getMockCommsRepository } = require('./comms-mock-tabs-out/lib/comms/mock-comms-repository.js');
const repository = getMockCommsRepository();

let passed = 0;
const failed = [];
async function check(name, run) {
  try {
    await run();
    passed += 1;
    console.log(`  ok  ${name}`);
  } catch (error) {
    failed.push(name);
    console.log(`  FAIL  ${name}\n        ${error.message}`);
  }
}
const otherTab = (key, threads) => {
  if (threads !== undefined) store.set(KEY, JSON.stringify({ version: 2, threads }));
  for (const handler of handlers) handler({ key });
};

(async () => {
  const heard = [];
  repository.subscribe((snapshot) => heard.push(snapshot));
  const second = [];
  repository.subscribe((snapshot) => second.push(snapshot));
  assert.equal((await repository.listThreads('a'))[0].messages.length, 1, 'the first read');

  await check('1 another tab\'s write reaches every listener here, and the next read sees it', async () => {
    otherTab(KEY, [thread([message('m1', 'b', 'FIRST'), message('m2', 'b', 'FROM THE OTHER TAB')])]);
    assert.equal(heard.length, 1, 'the first listener is told once');
    assert.equal(second.length, 1, 'the second listener is told once');
    assert.deepEqual(heard[0][0].messages.map((m) => m.id), ['m1', 'm2']);
    assert.deepEqual((await repository.listThreads('a'))[0].messages.map((m) => m.id), ['m1', 'm2']);
  });

  await check('2 another key, or cleared storage, tells nobody', async () => {
    const before = heard.length;
    otherTab('debaser.forum.ugc.v2');
    otherTab(null);
    assert.equal(heard.length, before);
  });

  await check('3 one tab alone: a send here tells each listener once, with the message', async () => {
    const before = heard.length;
    await repository.sendMessage({ authorId: 'a', authorName: 'a', threadId: 'dm:a|b', body: 'FROM THIS TAB' });
    assert.equal(heard.length, before + 1);
    assert.ok(heard[heard.length - 1][0].messages.some((m) => m.body === 'FROM THIS TAB'));
    assert.ok(JSON.parse(store.get(KEY)).threads[0].messages.some((m) => m.body === 'FROM THIS TAB'), 'stored for the other tabs');
  });

  if (failed.length > 0) {
    console.log(`check-comms-mock-tabs: ${failed.length} FAILED, ${passed} passed`);
    process.exit(1);
  }
  console.log(`check-comms-mock-tabs: ${passed} passed`);
})();
