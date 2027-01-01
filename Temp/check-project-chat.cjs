/*
 * A project's CHAT (SPEC-new-projects.md), the rules and the browser-only store:
 *   npx tsc app/lib/project-chat/types.ts app/lib/project-chat/rules.ts app/lib/project-chat/switch.ts app/lib/project-chat/mock-chat-repository.ts app/lib/project-chat/supabase-chat-repository.ts app/lib/project-space/mock-project-repository.ts app/lib/docs/rules.ts app/lib/profile/name-colours.ts app/lib/moderation/mock-moderation-repository.ts --outDir Temp/project-chat-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *   node Temp/check-project-chat.cjs
 *
 *   1. who sees the chat and who talks: anyone signed in who can see the project (Luke), never a visitor;
 *   2. channel names and lines;
 *   3. the store: a private project's chat is closed to others, channels are the owner's and managers', a line is
 *      edited by its writer and removed by its writer, those who run the project or a moderator; new lines are counted
 *      until read; fifty lines at a time; a shelf that is off;
 *   4. the database store, against a stand-in: it writes only the columns change C lets an account write, reads a page
 *      newest last, and says so when a change touched nothing.
 */
const assert = require('node:assert/strict');

// The switch is read when the modules load (project-chat/switch.ts): on, so a project can have the shelf.
process.env.NEXT_PUBLIC_PROJECT_CHAT_DATA_SOURCE = 'mock';
const rules = require('./project-chat-out/project-chat/rules.js');
const { createMockChatRepository } = require('./project-chat-out/project-chat/mock-chat-repository.js');
const { createMockProjectRepository } = require('./project-chat-out/project-space/mock-project-repository.js');

const kept = new Map();
global.window = { localStorage: { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) } };

const who = (id, more = {}) => ({ id, name: id.toUpperCase(), ...more });

(async () => {
  // 1. Who sees and who talks.
  const project = (visibility, shelves = ['chat']) => ({ ownerId: 'owner', visibility, shelves });
  for (const [label, viewer, role, sees] of [
    // [who, what they are to it, sees the chat of a private / members / public project]
    ['the owner', who('owner'), 'owner', [true, true, true]],
    ['a reader on it', who('r'), 'reader', [true, true, true]],
    ['somebody else signed in', who('s'), null, [false, true, true]],
    ['a visitor', null, null, [false, false, false]],
  ]) {
    ['private', 'members', 'public'].forEach((visibility, i) => {
      assert.equal(rules.canSeeChat(project(visibility), role, viewer), sees[i], `${label}: sees a ${visibility} project's chat`);
      assert.equal(rules.canTalk(project(visibility), role, viewer), sees[i], `${label}: talks in a ${visibility} project`);
    });
  }
  assert.equal(rules.canSeeChat(project('public'), null, who('b', { banned: true })), true, 'banned reads');
  assert.equal(rules.canTalk(project('public'), null, who('b', { banned: true })), false, 'and does not talk');
  assert.equal(rules.canSeeChat(project('public', []), null, who('s')), false, 'a shelf that is off is hidden');
  assert.equal(rules.canSeeChat(project('public', []), 'owner', who('owner')), true, 'but not from who can turn it on');
  assert.equal(rules.canTalk(project('public', []), 'owner', who('owner')), false, 'and nobody talks in it');

  // 2. Words.
  assert.equal(rules.cleanChannel({ name: '  Ink & Paper! ', line: ' a   line ' }).value.name, 'ink-paper');
  assert.equal(rules.cleanChannel({ name: '!!!', line: '' }).ok, false);
  assert.equal(rules.cleanChannel({ name: 'x'.repeat(31), line: '' }).ok, false);
  assert.equal(rules.cleanLine('  a\r\nb  ').value, 'a\nb');
  assert.equal(rules.cleanLine('   ').ok, false);
  assert.equal(rules.cleanLine('x'.repeat(2001)).ok, false);

  // 3. The store.
  const projects = createMockProjectRepository(who('owner'));
  const made = await projects.create({ name: 'Room', line: '', colour: '', visibility: 'private', shelves: ['notes', 'people', 'chat'] });
  assert.ok(made.shelves.includes('chat'), 'the shelf is offered while the switch is on');
  const owner = createMockChatRepository(who('owner'));
  const bee = createMockChatRepository(who('bee'));
  const stranger = createMockChatRepository(who('s'));
  const visitor = createMockChatRepository(null);
  const [general] = await owner.channels(made.id);
  assert.equal(general.name, 'general', 'a project always has a channel');
  assert.equal((await owner.channels(made.id)).length, 1, 'and it is made once');
  for (const other of [bee, stranger, visitor]) {
    await assert.rejects(other.channels(made.id), 'a private project\'s chat is closed');
    await assert.rejects(other.lines(general.id));
    await assert.rejects(other.send(general.id, 'hi', null));
    await assert.rejects(other.unread(made.id));
  }
  await projects.addPerson(made.id, { id: 'bee', name: 'BEE' }, { role: 'reader', credit: '', shelves: null });
  const first = await owner.send(general.id, ' hello ', null);
  assert.equal(first.body, 'hello');
  assert.equal((await bee.unread(made.id))[general.id], 1, 'new to bee');
  assert.equal((await owner.unread(made.id))[general.id], 0, 'not to who said it');
  await bee.markRead(general.id);
  assert.equal((await bee.unread(made.id))[general.id], 0);
  const reply = await bee.send(general.id, 'hi back', first.id);
  assert.equal(reply.replyTo, first.id);
  await assert.rejects(bee.send(general.id, 'x', 'nothing'), /GONE/);
  await assert.rejects(bee.addChannel(made.id, { name: 'side', line: '' }), /ONLY THE OWNER/, 'a reader makes no channel');
  await assert.rejects(bee.edit(first.id, 'mine now'), /ONLY ITS WRITER/);
  await assert.rejects(owner.edit(reply.id, 'mine now'), /ONLY ITS WRITER/, 'not even the owner rewrites another');
  await assert.rejects(bee.remove(first.id), 'nor removes it');
  await bee.edit(reply.id, 'hi again');
  const after = (await owner.lines(general.id)).lines;
  assert.deepEqual(after.map((line) => [line.body, line.editedAt !== null]), [['hello', false], ['hi again', true]]);

  // EVERYONE: any account reads and talks; a visitor sees nothing.
  await projects.update(made.id, { name: 'Room', line: '', colour: '', visibility: 'public', shelves: ['notes', 'people', 'chat'] });
  const passing = await stranger.send(general.id, 'passing by', null);
  await assert.rejects(visitor.channels(made.id));
  await assert.rejects(visitor.lines(general.id));
  await owner.remove(passing.id);
  const another = await stranger.send(general.id, 'still here', null);
  await createMockChatRepository(who('mod', { moderator: true })).remove(another.id);
  assert.equal((await owner.lines(general.id)).lines.length, 2);

  // Channels.
  const side = await owner.addChannel(made.id, { name: 'Side Room', line: 'asides' });
  assert.equal(side.name, 'side-room');
  await assert.rejects(owner.addChannel(made.id, { name: 'side room', line: '' }), /ALREADY/);
  await owner.send(side.id, 'in the side room', null);
  await assert.rejects(stranger.removeChannel(side.id), /ONLY THE OWNER/);
  await owner.removeChannel(side.id);
  assert.equal(JSON.parse(kept.get('debaser.projects.chat.mock.v1')).lines.some((line) => line.channelId === side.id), false, 'its lines go with it');
  await assert.rejects(owner.removeChannel(general.id), /AT LEAST ONE/);
  for (let n = 1; n < rules.CHAT_LIMITS.channelsPerProject; n += 1) await owner.addChannel(made.id, { name: `c${n}`, line: '' });
  await assert.rejects(owner.addChannel(made.id, { name: 'one-more', line: '' }), /AT MOST/);

  // Fifty at a time.
  for (let n = 0; n < 118; n += 1) await owner.send(general.id, `line ${n}`, null);
  const newest = await owner.lines(general.id);
  assert.deepEqual([newest.lines.length, newest.more, newest.lines.at(-1).body], [50, true, 'line 117']);
  const older = await owner.lines(general.id, newest.lines[0].id);
  assert.deepEqual([older.lines.length, older.more], [50, true]);
  const oldest = await owner.lines(general.id, older.lines[0].id);
  assert.deepEqual([oldest.lines.length, oldest.more, oldest.lines[0].body], [20, false, 'hello']);

  // The shelf off: hidden from a passer-by, readable by the owner, nobody talking.
  await projects.update(made.id, { name: 'Room', line: '', colour: '', visibility: 'public', shelves: ['notes'] });
  await assert.rejects(stranger.lines(general.id));
  assert.equal((await owner.lines(general.id)).lines.length, 50);
  await assert.rejects(owner.send(general.id, 'x', null), /CAN'T TALK/);

  // 4. The database store.
  const wrote = [];
  let answer = { data: [], error: null };
  const chain = () => new Proxy({}, {
    get: (_, name) => {
      if (name === 'then') return (done) => done(answer);
      return (...args) => {
        if (name === 'insert' || name === 'update') wrote.push([name, Object.keys(args[0]).sort().join(',')]);
        return chain();
      };
    },
  });
  const on = [];
  let joined = () => {};
  let removed = 0;
  const line = { on: (kind, filter, heard) => { on.push([kind, heard]); return line; }, subscribe: (state) => { joined = state ?? joined; return line; } };
  const clientFile = require.resolve('./project-chat-out/supabase/client.js');
  require.cache[clientFile] = { id: clientFile, filename: clientFile, loaded: true, exports: { __esModule: true, isSupabaseConfigured: true, getSupabaseBrowserClient: () => ({ from: () => chain(), rpc: () => chain(), channel: () => line, removeChannel: () => { removed += 1; } }) } };
  const { createSupabaseChatRepository } = require('./project-chat-out/project-chat/supabase-chat-repository.js');
  const real = createSupabaseChatRepository();
  const lineRow = (n) => ({ id: `l${n}`, channel: 'c', project: 'p', author_id: 'a', author_label: 'A', body: `${n}`, reply_to: null, created_at: `2026-01-01T00:00:${String(n).padStart(2, '0')}Z`, edited_at: null });
  answer = { data: Array.from({ length: 51 }, (_, n) => lineRow(59 - n)), error: null };
  const paged = await real.lines('c');
  assert.deepEqual([paged.lines.length, paged.more, paged.lines[0].body, paged.lines.at(-1).body], [50, true, '10', '59']);
  answer = { data: lineRow(1), error: null };
  await real.send('c', ' hi ', null);
  answer = { data: { id: 'x', project: 'p', name: 'side', line: '', position: 2 }, error: null };
  await real.addChannel('p', { name: 'Side', line: '' });
  answer = { data: [{ id: 'x' }], error: null };
  await real.updateChannel('x', { name: 'side', line: '' });
  await real.edit('l1', 'new');
  assert.deepEqual(wrote, [['insert', 'body,channel,reply_to'], ['insert', 'line,name,project'], ['update', 'line,name'], ['update', 'body']], 'only what an account may write');
  answer = { data: [], error: null };
  await assert.rejects(real.edit('l1', 'x'), /ONLY ITS WRITER/);
  await assert.rejects(real.remove('l1'), /CAN'T REMOVE/);
  answer = { data: null, error: { message: 'a project keeps at least one channel' } };
  await assert.rejects(real.removeChannel('x'), /A PROJECT KEEPS AT LEAST ONE CHANNEL/);

  // 5. Lines said before the live line can hear are read when it can, and again after a dropped connection.
  let told = 0;
  const stop = real.subscribe('p', () => { told += 1; });
  assert.equal(told, 0);
  joined('SUBSCRIBED');
  assert.equal(told, 1, 'joined: read again');
  const system = on.find(([kind]) => kind === 'system')?.[1];
  assert.ok(system, 'it listens for the database being ready');
  system({ extension: 'postgres_changes', status: 'error' });
  assert.equal(told, 1, 'not for a fault');
  system({ extension: 'postgres_changes', status: 'ok' });
  assert.equal(told, 2, 'ready: read again');
  joined('CHANNEL_ERROR');
  assert.equal(told, 2);
  joined('SUBSCRIBED');
  assert.equal(told, 3, 'back again: read again');
  stop();
  assert.equal(removed, 1, 'and let go of');
  const roomSource = require('node:fs').readFileSync('app/components/project-space/chat/ChatRoom.tsx', 'utf8');
  for (const own of ['chat.send(', 'chat.edit(']) assert.match(roomSource.slice(roomSource.indexOf(own), roomSource.indexOf(own) + 420), /await read\(\)/, `${own} is shown without waiting for the live line`);

  console.log('ok check-project-chat: who sees and talks, channels, lines, unread, paging, the shelf off and the database store');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
