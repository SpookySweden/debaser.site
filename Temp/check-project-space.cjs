/*
 * Members' projects (SPEC-new-projects.md), the rules and the mock store:
 *   npx tsc app/lib/project-space/types.ts app/lib/project-space/rules.ts app/lib/project-space/order.ts app/lib/project-space/files.ts app/lib/project-space/mock-project-repository.ts app/lib/docs/rules.ts app/lib/profile/name-colours.ts app/lib/moderation/mock-moderation-repository.ts app/lib/audio/project-song.ts app/lib/audio/format.ts app/lib/audio/mock-music-repository.ts app/lib/watch/links.ts app/lib/watch/songs.ts app/lib/audio/forum-tracks.ts app/lib/forum/mock-repository.ts --outDir Temp/project-space-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *   node Temp/check-project-space.cjs
 *
 *   1. every role against every action: see it, see a shelf, write on a shelf, change its settings, remove it;
 *   2. addresses: made from the name, `debaser` and `new` kept back, a taken one numbered;
 *   3. what may be written: names, lines, colours, shelves, web addresses (never a script);
 *   4. the mock store: it refuses through the same rules, hides a private project from others, keeps a renamed
 *      project's address, deletes its rows with it and deletes nothing when a shelf is turned off;
 *   5. pictures: what may go up, who may file one, a row only with a picture from its own folder, and every file gone
 *      with its row, its cover or its project;
 *   6. people: added by the owner and managers, an editor on the ticked shelves only, nobody raising themself, anybody
 *      leaving, and nobody adding a person who blocked them;
 *   7. the board: the order by drag and by key, whom a card is for, who may move one, and two people moving
 *      different cards both landing;
 *   8. the timeline: a real day or own words, real days kept in order among events in words, by filing and by key;
 *   9. music: who may file a song, and a project's song kept out of the published queue, the listen log, playlists
 *      and rooms' queues.
 *
 * The database's own rules (change A) are asked live when that lands.
 */
const assert = require('node:assert/strict');

const rules = require('./project-space-out/project-space/rules.js');
const { createMockProjectRepository, MOCK_FILES_KEY, MOCK_PROJECTS_KEY } = require('./project-space-out/project-space/mock-project-repository.js');
const files = require('./project-space-out/project-space/files.js');
const order = require('./project-space-out/project-space/order.js');
const { NAME_COLOURS } = require('./project-space-out/profile/name-colours.js');

const kept = new Map();
global.window = { localStorage: { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) } };

const who = (id, more = {}) => ({ id, name: id.toUpperCase(), ...more });
const OWNER = who('owner');
const project = (visibility, shelves = ['notes', 'links']) => ({ ownerId: 'owner', visibility, shelves });
const person = (id, role, shelves = null) => ({ projectId: 'p', personId: id, personName: id, role, credit: '', shelves });

(async () => {
  // 1. Every role against every action.
  const rows = [
    // [who, their row, can see (private, members, public), write notes, write links, settings, remove (public)]
    ['the owner', OWNER, null, [true, true, true], true, true, true, true],
    ['a manager', who('m'), person('m', 'manager'), [true, true, true], true, true, true, false],
    ['an editor of every shelf', who('e'), person('e', 'editor'), [true, true, true], true, true, false, false],
    ['an editor ticked for links', who('l'), person('l', 'editor', ['links']), [true, true, true], false, true, false, false],
    ['a reader', who('r'), person('r', 'reader'), [true, true, true], false, false, false, false],
    ['somebody else signed in', who('s'), null, [false, true, true], false, false, false, false],
    ['a visitor', null, null, [false, false, true], false, false, false, false],
    ['a moderator', who('mod', { moderator: true }), null, [false, true, true], false, false, false, true],
    ['the owner, banned', who('owner', { banned: true }), null, [true, true, true], false, false, false, false],
    ['a manager, banned', who('m', { banned: true }), person('m', 'manager'), [true, true, true], false, false, false, false],
  ];
  for (const [label, viewer, row, sees, notes, links, settings, removes] of rows) {
    ['private', 'members', 'public'].forEach((visibility, i) => {
      const p = project(visibility);
      const role = rules.roleFor(p, row, viewer?.id ?? null);
      assert.equal(rules.canRead(p, role, viewer), sees[i], `${label}: sees a ${visibility} project`);
    });
    const open = project('public');
    const role = rules.roleFor(open, row, viewer?.id ?? null);
    assert.equal(rules.canEditShelf(open, row, viewer, 'notes'), notes, `${label}: writes notes`);
    assert.equal(rules.canEditShelf(open, row, viewer, 'links'), links, `${label}: writes links`);
    assert.equal(rules.canManage(role, viewer), settings, `${label}: changes the settings`);
    assert.equal(rules.canRemove(open, role, viewer), removes, `${label}: removes it`);
  }
  // Not set is every shelf; an empty list is none (the owner ticked nothing).
  assert.equal(rules.canEditShelf(project('public'), person('z', 'editor', []), who('z'), 'notes'), false);
  // A moderator gets no key into a private one.
  assert.equal(rules.canRemove(project('private'), null, who('mod', { moderator: true })), false);
  // A shelf that is off: nobody writes it, and only those who can turn it on again still see it.
  const off = project('public', ['notes']);
  assert.equal(rules.canEditShelf(off, null, OWNER, 'links'), false, 'an off shelf takes no new row, even from its owner');
  assert.equal(rules.canReadShelf(off, 'owner', OWNER, 'links'), true);
  assert.equal(rules.canReadShelf(off, null, who('s'), 'links'), false, 'and is hidden from everybody else');
  assert.equal(rules.canReadShelf(off, null, null, 'notes'), true);

  // 2. Addresses.
  const none = () => false;
  assert.equal(rules.projectAddress('Night Shift!', none), 'night-shift');
  assert.equal(rules.projectAddress('CAFÉ', none), 'cafe');
  assert.equal(rules.projectAddress('!!!', none), 'project');
  assert.equal(rules.projectAddress('DEBASER', none), 'debaser-2', 'Luke\'s address is kept back');
  assert.equal(rules.projectAddress('new', none), 'new-2');
  assert.equal(rules.projectAddress('Twin', (slug) => slug === 'twin' || slug === 'twin-2'), 'twin-3');
  const long = rules.projectAddress('a'.repeat(90), (slug) => slug === 'a'.repeat(60));
  assert.equal(long, `${'a'.repeat(58)}-2`, 'a numbered long name still fits');

  // 3. What may be written.
  const input = { name: '  The   Glass  Comic ', line: ' one  line ', colour: NAME_COLOURS[2].hex, visibility: 'private', shelves: ['links', 'chat', 'notes', 'notes', 'junk'] };
  const clean = rules.cleanProject(input);
  assert.equal(clean.ok, true);
  assert.deepEqual(clean.value, { name: 'The Glass Comic', line: 'one line', colour: NAME_COLOURS[2].hex, visibility: 'private', shelves: ['notes', 'links'] }, 'only built shelves, in order, once');
  assert.equal(rules.cleanProject({ ...input, name: '   ' }).ok, false);
  assert.equal(rules.cleanProject({ ...input, name: 'x'.repeat(61) }).ok, false);
  assert.equal(rules.cleanProject({ ...input, line: 'x'.repeat(141) }).ok, false);
  assert.equal(rules.cleanProject({ ...input, colour: '#123456' }).ok, false, 'no colour of their own making');
  assert.equal(rules.cleanProject({ ...input, visibility: 'secret' }).ok, false);
  assert.equal(rules.cleanProject({ ...input, colour: '' }).ok, true);
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'file:///c:/x', 'mailto:a@b.com', 'not a site', 'localhost', '', `https://a.com/${'x'.repeat(2001)}`]) {
    assert.equal(rules.webAddress(bad), null, `refused: ${bad.slice(0, 40)}`);
  }
  assert.equal(rules.webAddress('debaser.site/forum'), 'https://debaser.site/forum');
  assert.equal(rules.webAddress('HTTP://Example.com'), 'http://example.com/');
  assert.equal(rules.cleanItem('links', { title: '', body: '', url: 'https://www.example.com/a' }).value.title, 'example.com', 'a link with no name takes its site');
  assert.equal(rules.cleanItem('notes', { title: '', body: 'x', url: '' }).ok, false);
  assert.equal(rules.cleanItem('notes', { title: 'T', body: 'a\r\nb', url: 'https://x.com' }).value.body, 'a\nb');
  assert.equal(rules.cleanItem('notes', { title: 'T', body: 'x'.repeat(5001), url: '' }).ok, false);

  // 4. The mock store.
  kept.clear();
  const owner = createMockProjectRepository(OWNER);
  const stranger = createMockProjectRepository(who('s'));
  const visitor = createMockProjectRepository(null);
  await assert.rejects(visitor.create({ ...input, name: 'x' }), /SIGN IN/);
  await assert.rejects(createMockProjectRepository(who('b', { banned: true })).create({ ...input, name: 'x' }), /SIGN IN/);
  const made = await owner.create(input);
  assert.equal(made.slug, 'the-glass-comic');
  assert.equal(made.ownerId, 'owner');
  assert.equal((await owner.create({ ...input, name: 'the glass comic' })).slug, 'the-glass-comic-2');
  const notes = await owner.addItem(made.id, 'notes', { title: 'FIRST', body: 'words', url: '' });
  const link = await owner.addItem(made.id, 'links', { title: '', body: '', url: 'example.com' });
  assert.ok(link.position > notes.position);
  // PRIVATE: nothing for anybody else, and no write.
  for (const other of [stranger, visitor]) {
    assert.equal(await other.open(made.slug), null);
    assert.equal((await other.list()).some((row) => row.id === made.id), false);
    assert.deepEqual(await other.listItems(made.id, 'notes'), []);
    await assert.rejects(other.update(made.id, input));
    await assert.rejects(other.remove(made.id));
  }
  await assert.rejects(stranger.addItem(made.id, 'notes', { title: 'x', body: '', url: '' }));
  await assert.rejects(stranger.updateItem(notes.id, { title: 'x', body: '', url: '' }));
  await assert.rejects(stranger.removeItem(notes.id));
  // EVERYONE: seen by all, written by none but its people.
  await owner.update(made.id, { ...input, name: 'Renamed', visibility: 'public' });
  const opened = await visitor.open('the-glass-comic');
  assert.equal(opened.project.name, 'Renamed', 'a rename keeps the address');
  assert.equal(opened.role, null);
  assert.deepEqual(opened.counts, { notes: 1, links: 1 });
  assert.equal((await visitor.listItems(made.id, 'links')).length, 1);
  await assert.rejects(stranger.addItem(made.id, 'notes', { title: 'x', body: '', url: '' }));
  // Turning a shelf off hides it and deletes nothing.
  await owner.update(made.id, { ...input, name: 'Renamed', visibility: 'public', shelves: ['notes'] });
  assert.deepEqual(await visitor.listItems(made.id, 'links'), []);
  assert.equal((await owner.listItems(made.id, 'links')).length, 1);
  await assert.rejects(owner.addItem(made.id, 'links', { title: '', body: '', url: 'b.com' }));
  await owner.update(made.id, { ...input, name: 'Renamed', visibility: 'public' });
  assert.equal((await visitor.listItems(made.id, 'links')).length, 1, 'turned on again, the link is still there');
  // A moderator can remove a public one; the rows go with it.
  const mod = createMockProjectRepository(who('mod', { moderator: true }));
  await assert.rejects(mod.update(made.id, input));
  await mod.remove(made.id);
  assert.equal(await owner.open(made.slug), null);
  assert.equal(JSON.parse(kept.get(MOCK_PROJECTS_KEY)).items.length, 0);
  // The most one person can make.
  kept.clear();
  for (let n = 0; n < rules.LIMITS.projectsPerPerson; n += 1) await owner.create({ ...input, name: `p${n}` });
  await assert.rejects(owner.create({ ...input, name: 'one more' }), /MOST ONE PERSON/);

  // 5. Pictures.
  assert.equal(files.pictureRefusal({ type: 'image/gif', size: 10 }), null);
  assert.match(files.pictureRefusal({ type: 'image/svg+xml', size: 10 }), /PNG, JPG, WEBP OR GIF/);
  assert.match(files.pictureRefusal({ type: 'image/png', size: files.PICTURE_MAX_BYTES + 1 }), /10 MB/);
  assert.equal(files.pictureRefusal({ type: 'image/png', size: files.PICTURE_MAX_BYTES }), null);
  kept.clear();
  const png = new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });
  const small = new Blob([new Uint8Array([1, 2])], { type: 'image/webp' });
  const held = await owner.create({ ...input, visibility: 'public', shelves: ['concepts', 'gallery', 'notes'] });
  const filed = () => Object.keys(JSON.parse(kept.get(MOCK_FILES_KEY) ?? '{}'));
  await assert.rejects(stranger.filePicture(held.id, 'gallery', png, small), 'somebody not on it files nothing');
  await assert.rejects(owner.filePicture(held.id, 'gallery', new Blob(['x'], { type: 'text/plain' }), small), /PNG/);
  const picture = await owner.filePicture(held.id, 'gallery', png, small);
  assert.ok(picture.file.startsWith(`${held.id}/gallery/`) && picture.file.endsWith('.png') && picture.thumb.endsWith('.webp'));
  assert.match(owner.pictureUrl(picture.file), /^data:image\/png;base64,/);
  await assert.rejects(owner.addItem(held.id, 'gallery', { title: '', body: '', url: '' }), /CHOOSE A PICTURE/, 'a picture row needs one');
  await assert.rejects(owner.addItem(held.id, 'notes', { title: 'n', body: '', url: '', picture }), /CHOOSE A PICTURE/, 'a note takes none');
  await assert.rejects(owner.addItem(held.id, 'concepts', { title: '', body: '', url: '', picture }), 'nor a picture filed for another shelf');
  const row = await owner.addItem(held.id, 'gallery', { title: ' A  caption ', body: 'dropped', url: 'https://x.com', picture });
  assert.deepEqual([row.title, row.body, row.url, row.file, row.thumb], ['A caption', '', '', picture.file, picture.thumb]);
  const renamed = await owner.updateItem(row.id, { title: 'New', body: '', url: '' });
  assert.equal(renamed.file, picture.file, 'a new caption keeps the picture');
  await owner.removeItem(row.id);
  assert.deepEqual(filed(), [], 'removing the row removes both files');
  const first = await owner.filePicture(held.id, 'cover', small, small);
  assert.equal(first.file, first.thumb, 'a cover is one small picture');
  await assert.rejects(stranger.setCover(held.id, first.file));
  await assert.rejects(owner.setCover(held.id, picture.file), 'only a picture from the cover folder');
  assert.equal((await owner.setCover(held.id, first.file)).cover, first.file);
  const second = await owner.filePicture(held.id, 'cover', small, small);
  await owner.setCover(held.id, second.file);
  assert.deepEqual(filed(), [second.file], 'the old cover goes');
  await owner.addItem(held.id, 'concepts', { title: '', body: '', url: '', picture: await owner.filePicture(held.id, 'concepts', png, small) });
  await owner.remove(held.id);
  assert.deepEqual(filed(), [], 'a deleted project leaves no file');

  // 6. People.
  kept.clear();
  kept.set('debaser.moderation.mock.v1', JSON.stringify({ blocks: { cee: ['owner'] } }));
  const team = await owner.create({ ...input, visibility: 'private', shelves: ['notes', 'links', 'people'] });
  const bee = createMockProjectRepository(who('bee'));
  const add = (repository, id, role, shelves = null) => repository.addPerson(team.id, { id, name: id.toUpperCase() }, { role, credit: '  inks  ', shelves });
  await assert.rejects(add(stranger, 's', 'manager'), /ONLY THE OWNER/);
  await assert.rejects(add(owner, 'owner', 'editor'), /ALREADY/);
  await assert.rejects(add(owner, 'cee', 'editor'), /CAN'T ADD/, 'somebody who blocked you');
  await add(owner, 'bee', 'editor', ['links', 'people', 'junk']);
  await assert.rejects(add(owner, 'bee', 'reader'), /ALREADY/);
  let crew = await owner.listPeople(team.id);
  assert.deepEqual(crew.owner, { id: 'owner', name: 'OWNER' });
  assert.deepEqual(crew.people.map((p) => [p.personId, p.role, p.credit, p.shelves]), [['bee', 'editor', 'inks', ['links']]], 'ticked for links only, and PEOPLE is never an editor\'s');
  assert.ok(await bee.open(team.slug), 'added, they see the private project');
  await bee.addItem(team.id, 'links', { title: '', body: '', url: 'b.com' });
  await assert.rejects(bee.addItem(team.id, 'notes', { title: 'n', body: '', url: '' }), 'an editor ticked for links writes no note');
  await assert.rejects(add(bee, 's', 'reader'), 'an editor adds nobody');
  await assert.rejects(bee.updatePerson(team.id, 'bee', { role: 'manager', credit: '', shelves: null }));
  await owner.updatePerson(team.id, 'bee', { role: 'manager', credit: '', shelves: ['links'] });
  crew = await owner.listPeople(team.id);
  assert.equal(crew.people[0].shelves, null, 'only an editor has ticks');
  await assert.rejects(bee.updatePerson(team.id, 'bee', { role: 'editor', credit: '', shelves: null }), /OWN ROLE/, 'even a manager');
  await add(bee, 's', 'reader');
  await assert.rejects(stranger.addItem(team.id, 'notes', { title: 'n', body: '', url: '' }), 'a reader writes nothing');
  assert.equal((await owner.open(team.slug)).counts.people, 3, 'two people and the owner');
  await stranger.removePerson(team.id, 's');
  assert.equal(await stranger.open(team.slug), null, 'leaving, they no longer see it');
  await assert.rejects(stranger.removePerson(team.id, 'bee'), 'and take nobody else off');
  // A visitor to an EVERYONE project is named nobody.
  await owner.update(team.id, { ...input, visibility: 'public', shelves: ['notes', 'links', 'people'] });
  crew = await visitor.listPeople(team.id);
  assert.deepEqual([crew.owner, crew.people.map((p) => [p.personId, p.personName])], [{ id: null, name: 'ANONYMOUS' }, [[null, 'ANONYMOUS']]]);
  // PEOPLE off: others see no list, each still sees their own row.
  await owner.update(team.id, { ...input, visibility: 'public', shelves: ['notes', 'links'] });
  assert.equal((await stranger.listPeople(team.id)).people.length, 0);
  assert.equal((await bee.listPeople(team.id)).people.length, 1);
  await bee.removePerson(team.id, 'bee');
  assert.equal((await owner.listPeople(team.id)).people.length, 0);

  // 7. The board. First the order, by itself.
  const card = (id, lane, position) => ({ id, lane, position });
  const deck = [card('a', null, 1), card('b', 'todo', 2), card('c', 'todo', 3), card('d', 'done', 4)];
  const column = (cards, lane) => order.inLane(cards, lane).map((one) => one.id).join('');
  const put = (cards, id, lane, index) => order.applyMoves(cards, order.placeCard(cards, id, lane, index));
  assert.equal(column(deck, 'todo'), 'abc', 'a card in no column is to do');
  assert.equal(column(put(deck, 'c', 'todo', 0), 'todo'), 'cab');
  assert.equal(column(put(deck, 'a', 'todo', 1), 'todo'), 'bac');
  assert.equal(column(put(deck, 'a', 'todo', 9), 'todo'), 'bca');
  assert.equal(column(put(deck, 'b', 'done', 0), 'done'), 'bd');
  assert.deepEqual(order.placeCard(deck, 'b', 'todo', 1), [], 'where it is already, nothing is written');
  assert.equal(order.placeCard(deck, 'c', 'todo', 1).length, 1, 'one move, one row');
  // Halving between the same two again and again runs out of numbers: the column is numbered afresh and the order holds.
  let tight = [card('a', 'todo', 1), card('b', 'todo', 2), card('c', 'todo', 3)];
  let renumbered = false;
  for (let n = 0; n < 200; n += 1) {
    const want = [...column(tight, 'todo')];
    want.splice(1, 0, want.pop());
    const moves = order.placeCard(tight, want[1], 'todo', 1);
    renumbered ||= moves.length > 1;
    tight = order.applyMoves(tight, moves);
    assert.equal(column(tight, 'todo'), want.join(''), `move ${n}`);
  }
  assert.ok(renumbered, 'and it did run out');
  // The keys.
  assert.equal(order.stepFrom(deck, 'a', 'up'), null);
  assert.equal(order.stepFrom(deck, 'a', 'left'), null);
  assert.equal(order.stepFrom(deck, 'c', 'down'), null);
  assert.equal(order.stepFrom(deck, 'd', 'right'), null);
  assert.deepEqual(order.stepFrom(deck, 'a', 'down'), { lane: 'todo', index: 1 });
  assert.deepEqual(order.stepFrom(deck, 'c', 'up'), { lane: 'todo', index: 1 });
  assert.deepEqual(order.stepFrom(deck, 'a', 'right'), { lane: 'doing', index: 0 });
  assert.deepEqual(order.stepFrom(deck, 'd', 'left'), { lane: 'doing', index: 0 });

  // Then the store.
  kept.clear();
  const wall = await owner.create({ ...input, visibility: 'public', shelves: ['notes', 'board', 'people'] });
  const pin = (repository, title, more = {}) => repository.addItem(wall.id, 'board', { title, body: '', url: '', ...more });
  const ink = await pin(owner, 'INK');
  assert.deepEqual([ink.lane, ink.assignee], ['todo', null]);
  await assert.rejects(pin(owner, 'x', { assignee: 'bee' }), /NOT ON THE PROJECT/);
  await assert.rejects(pin(owner, ''), /TITLE/);
  await assert.rejects(pin(owner, 'x', { lane: 'later' }), /PICK A COLUMN/);
  await owner.addPerson(wall.id, { id: 'bee', name: 'BEE' }, { role: 'editor', credit: '', shelves: ['board'] });
  await owner.addPerson(wall.id, { id: 'cee2', name: 'CEE' }, { role: 'editor', credit: '', shelves: ['notes'] });
  const letter = await pin(owner, 'LETTER', { assignee: 'bee' });
  assert.ok(letter.position > ink.position, 'a new card goes to the bottom');
  // New words keep its column and whom it is for.
  await owner.moveItem(letter.id, { lane: 'doing', position: 1 });
  let edited = await owner.updateItem(letter.id, { title: 'LETTERS', body: 'a\r\nb', url: '' });
  assert.deepEqual([edited.lane, edited.assignee, edited.title, edited.body], ['doing', 'bee', 'LETTERS', 'a\nb']);
  await assert.rejects(owner.updateItem(letter.id, { title: 'L', body: '', url: '', assignee: 's' }), /NOT ON THE PROJECT/);
  edited = await owner.updateItem(letter.id, { title: 'LETTERS', body: '', url: '', assignee: null });
  assert.equal(edited.assignee, null);
  await owner.updateItem(letter.id, { title: 'LETTERS', body: '', url: '', assignee: 'bee' });
  // A visitor reads the columns and is told nobody's name on a card.
  assert.deepEqual((await visitor.listItems(wall.id, 'board')).map((one) => [one.title, one.lane, one.assignee]), [['INK', 'todo', null], ['LETTERS', 'doing', null]]);
  // Only who may write the board moves its cards.
  const cee = createMockProjectRepository(who('cee2'));
  for (const other of [stranger, visitor, cee]) await assert.rejects(other.moveItem(ink.id, { lane: 'done', position: 1 }));
  await assert.rejects(owner.moveItem(ink.id, { lane: 'later', position: 1 }));
  await assert.rejects(owner.moveItem(ink.id, { lane: 'done', position: Number.NaN }));
  const scrap = await owner.addItem(wall.id, 'notes', { title: 'n', body: '', url: '', assignee: 'bee', lane: 'done' });
  assert.deepEqual([scrap.lane, scrap.assignee], [null, null], 'only a card has a column');
  await assert.rejects(owner.moveItem(scrap.id, { lane: 'done', position: 1 }));
  // Two people, each with the board as it was before the other moved: both moves land.
  const beeAgain = createMockProjectRepository(who('bee'));
  const mine = await owner.listItems(wall.id, 'board');
  const theirs = await beeAgain.listItems(wall.id, 'board');
  for (const one of order.placeCard(mine, ink.id, 'done', 0)) await owner.moveItem(one.id, one);
  for (const one of order.placeCard(theirs, letter.id, 'todo', 0)) await beeAgain.moveItem(one.id, one);
  assert.deepEqual((await owner.listItems(wall.id, 'board')).map((one) => [one.title, one.lane]).sort(), [['INK', 'done'], ['LETTERS', 'todo']]);

  // 8. The timeline.
  const event = (id, position, date = null) => ({ id, position, date });
  const line = (events) => order.inTime(events).map((one) => one.id).join('');
  const filed2 = (events, id) => line(order.applyMoves(events, order.fileByDate(events, id)));
  // a=2020, w=words, b=2030, then one more filed at the end.
  const days = [event('a', 1, '2020-01-01'), event('w', 2), event('b', 3, '2030-01-01')];
  assert.equal(filed2([...days, event('n', 4, '2025-06-01')], 'n'), 'awnb', 'just before the first later day');
  assert.equal(filed2([...days, event('n', 4, '2010-06-01')], 'n'), 'nawb');
  assert.equal(filed2([...days, event('n', 4, '2040-06-01')], 'n'), 'awbn');
  assert.deepEqual(order.fileByDate([...days, event('n', 4)], 'n'), [], 'own words stay where they are put');
  assert.deepEqual(order.fileByDate([...days, event('n', 4, '2030-01-01')], 'n'), [], 'the same day after it is in order already');
  assert.equal(filed2([event('p', 1), event('b', 2, '2030-01-01'), event('n', 3, '2020-01-01')], 'n'), 'pnb', 'words before it stay before it');
  assert.equal(line([event('z', 2, '2022-01-01'), event('y', 2, '2021-01-01')]), 'yz', 'two filed in one place at once go by their days');
  // The keys: an event in words goes anywhere, two real days never swap the wrong way round.
  assert.equal(order.stepEvent(days, 'w', 'up'), 0);
  assert.equal(order.stepEvent(days, 'w', 'down'), 2);
  assert.equal(order.stepEvent(days, 'b', 'up'), 1, 'past an event in words');
  const touching = [event('a', 1, '2020-01-01'), event('b', 2, '2030-01-01'), event('c', 3, '2030-01-01')];
  assert.equal(order.stepEvent(touching, 'b', 'up'), null, 'not above an earlier day');
  assert.equal(order.stepEvent(touching, 'a', 'down'), null, 'nor below a later one');
  assert.equal(order.stepEvent(touching, 'c', 'up'), 1, 'the same day either way');

  assert.equal(rules.isDay('2026-02-28'), true);
  for (const bad of ['2026-02-30', '2026-13-01', '0000-01-01', '26-01-01', 'winter', '']) assert.equal(rules.isDay(bad), false, bad);
  const time = (more) => rules.cleanItem('timeline', { title: 'T', body: '', url: '', ...more });
  assert.match(time({}).why, /SAY WHEN/);
  assert.match(time({ date: '2026-02-30' }).why, /NOT A DATE/);
  assert.match(time({ dateWords: 'x'.repeat(61) }).why, /60 LETTERS/);
  assert.deepEqual(time({ date: '2026-12-25', dateWords: 'also' }).value, { title: 'T', body: '', url: '', date: '2026-12-25', dateWords: '' }, 'a real day wins');
  assert.deepEqual(time({ date: '', dateWords: '  YEAR  12, WINTER ' }).value, { title: 'T', body: '', url: '', date: null, dateWords: 'YEAR 12, WINTER' });

  kept.clear();
  const saga = await owner.create({ ...input, visibility: 'public', shelves: ['timeline'] });
  const when = (title, more) => owner.addItem(saga.id, 'timeline', { title, body: '', url: '', ...more });
  const fall = await when('FALL', { date: '2030-01-01' });
  const winter = await when('WINTER', { dateWords: 'YEAR 12' });
  assert.deepEqual([winter.date, winter.dateWords, winter.lane], [null, 'YEAR 12', null]);
  await assert.rejects(when('x', {}), /SAY WHEN/);
  await assert.rejects(owner.moveItem(fall.id, { lane: 'done', position: 1 }), 'an event has no column');
  await assert.rejects(stranger.moveItem(fall.id, { position: 9 }));
  await owner.moveItem(winter.id, { position: fall.position - 1 });
  assert.deepEqual(order.inTime(await visitor.listItems(saga.id, 'timeline')).map((one) => one.title), ['WINTER', 'FALL']);
  const changedDay = await owner.updateItem(fall.id, { title: 'FALL', body: '', url: '', date: null, dateWords: 'LATER' });
  assert.deepEqual([changedDay.date, changedDay.dateWords], [null, 'LATER'], 'a real day can become words');

  // 9. Music.
  const { isProjectSong, PROJECT_SONG_STAYS } = require('./project-space-out/audio/project-song.js');
  const { queueRefusal } = require('./project-space-out/watch/links.js');
  const { songLink } = require('./project-space-out/watch/songs.js');
  const { getMockMusicRepository } = require('./project-space-out/audio/mock-music-repository.js');
  const private_ = 'https://api.debaser.site/storage/v1/object/public/project-files/abc/music/x.mp3';
  const theme = '/assets/audio/theme.mp3';
  for (const yes of [private_, 'data:audio/wav;base64,AA', 'project:item-1']) assert.equal(isProjectSong(yes), true, yes);
  for (const no of [theme, 'https://api.debaser.site/storage/v1/object/public/mp3/a.mp3', '', null, undefined]) assert.equal(isProjectSong(no), false, String(no));
  assert.equal(queueRefusal(songLink({ src: private_, title: 't' })), PROJECT_SONG_STAYS, 'no room\'s queue takes it');
  assert.equal(queueRefusal(songLink({ src: theme, title: 't' })), null, 'other songs still queue');

  kept.clear();
  const music = getMockMusicRepository();
  const row1 = (trackId) => ({ userId: 'u', trackId, trackIndex: 0, trackTotal: 1, positionSeconds: 1, isPublic: true });
  const everything = () => JSON.stringify([...kept]);
  await music.logListen('u', private_);
  await music.publishQueue(row1(private_));
  assert.equal(await music.readOwnQueue('u'), null, 'nothing is published');
  assert.equal(everything().includes('project-files'), false, 'no listen row and no queue row');
  await music.logListen('u', theme);
  await music.publishQueue(row1(theme));
  assert.notEqual(await music.readOwnQueue('u'), null, 'another song publishes as before');
  const entry = (trackId, link) => ({ trackId, addedAt: '2026-01-01T00:00:00.000Z', ...(link ? { link } : {}) });
  const playlist = await music.savePlaylist({ ownerId: 'u', name: 'mine', items: [entry('a'), entry(private_), entry('b', songLink({ src: private_, title: 't' }))] });
  assert.deepEqual(playlist.items.map((one) => one.trackId), ['a'], 'a saved list leaves a project\'s song out');
  await assert.rejects(music.togglePlaylistTrack({ ownerId: 'u', playlistId: playlist.id, trackId: 'project:item-1' }), /STAYS IN ITS PROJECT/);

  // A post is public: nothing is filed under one, and neither forum store takes one.
  const { trackTargets } = require('./project-space-out/audio/forum-tracks.js');
  const { getMockForumRepository } = require('./project-space-out/forum/mock-repository.js');
  const shelfTrack = (src) => ({ id: src, title: src, credit: 'x', kind: '', src, length: '--:--', tags: [], folderPath: null, shelf: 'bucket' });
  assert.deepEqual(trackTargets([shelfTrack(theme), shelfTrack(private_)]).map((one) => one.anchor.id), [`track:${theme}`], 'FILE UNDER leaves it out');
  const forum = getMockForumRepository();
  const post = { title: 'T', body: 'B', author: { id: 'u', displayName: 'U' }, anchor: { kind: 'general', id: 'general', label: 'BOARD' } };
  const carried = { src: private_, title: 't', credit: 'x', tags: [] };
  await assert.rejects(forum.createThread({ ...post, track: carried }), /STAYS IN ITS PROJECT/);
  await assert.rejects(forum.createThread({ ...post, anchor: { kind: 'track', id: `track:${private_}`, label: 't' } }), /STAYS IN ITS PROJECT/);
  await assert.rejects(forum.createThread({ ...post, anchor: { kind: 'track', id: 'track:data:audio/wav;base64,AA', label: 't' } }), /STAYS IN ITS PROJECT/);
  const kind = await forum.createThread(post);
  await assert.rejects(forum.addComment({ threadId: kind.id, body: 'b', author: post.author, track: carried }), /STAYS IN ITS PROJECT/);

  kept.clear();
  const album = await owner.create({ ...input, visibility: 'public', shelves: ['music'] });
  const wav = new Blob([new Uint8Array([82, 73, 70, 70])], { type: 'audio/wav' });
  await assert.rejects(stranger.fileSound(album.id, wav), 'somebody not on it files nothing');
  await assert.rejects(owner.fileSound(album.id, new Blob(['x'], { type: 'video/mp4' })), /MP3, M4A/);
  assert.match(files.soundRefusal({ type: 'audio/mpeg', size: files.SOUND_MAX_BYTES + 1 }), /20 MB/);
  const songFile = await owner.fileSound(album.id, wav);
  assert.ok(songFile.startsWith(`${album.id}/music/`) && songFile.endsWith('.wav'));
  const sound = { file: songFile, seconds: 4, bytes: 4 };
  const add9 = (more) => owner.addItem(album.id, 'music', { title: 'T', body: 'SCORE', url: '', sound, ...more });
  await assert.rejects(add9({ sound: undefined }), /CHOOSE A SOUND/);
  await assert.rejects(add9({ body: 'REMIX' }), /SCORE OR A ROUGH MIX/);
  await assert.rejects(add9({ title: ' ' }), /TITLE/);
  await assert.rejects(owner.addItem(album.id, 'gallery', { title: '', body: '', url: '', sound }), 'only MUSIC takes a sound');
  const song = await add9({});
  assert.deepEqual([song.file, song.thumb, song.seconds, song.body], [songFile, null, 4, 'SCORE']);
  assert.equal(isProjectSong(owner.pictureUrl(song.file)), true, 'the address it plays from is known for a project\'s');
  assert.equal((await owner.updateItem(song.id, { title: 'T2', body: 'ROUGH MIX', url: '' })).file, songFile, 'new words keep the sound');
  await owner.removeItem(song.id);
  assert.deepEqual(filed(), [], 'removing the song removes its file');

  console.log('ok check-project-space: every role against every action, addresses, what may be written, the mock store, pictures, people, the board, the timeline and music');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
