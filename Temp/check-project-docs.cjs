/*
 * A project's LORE and DOCS (SPEC-new-projects.md; database change B), the browser-only store and the switch:
 *   npx tsc app/lib/docs/types.ts app/lib/docs/rules.ts app/lib/docs/ui.ts app/lib/docs/project-switch.ts app/lib/docs/mock-docs-repository.ts app/lib/docs/supabase-docs-repository.ts app/lib/project-space/mock-project-repository.ts --outDir Temp/project-docs-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *   node Temp/check-project-docs.cjs
 *
 *   1. with the switch off nothing asks the database for what only change B adds; with it on, it does;
 *   2. the words: a project's document is never said to be open to EVERYONE;
 *   3. who writes, reads and deletes: the shelf's people, never everybody; the writer keeps reading after leaving;
 *      a visitor reads an EVERYONE project's document with no names, comments or history;
 *   4. it is in nobody's DOCS or search; deleting the project sends it back to its writer as ONLY ME.
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = path.join(__dirname, 'project-docs-out');
const kept = new Map();
global.window = { localStorage: { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) } };
global.BroadcastChannel = undefined;

/* A database that only writes down what it was asked. */
const asked = [];
const answer = { data: [], error: null };
const query = () => {
  const chain = new Proxy({}, { get: (_, name) => (name === 'then' ? (done) => done(answer) : () => chain) });
  return chain;
};
const clientFile = require.resolve(path.join(OUT, 'supabase/client.js'));
require.cache[clientFile] = {
  id: clientFile,
  filename: clientFile,
  loaded: true,
  exports: {
    __esModule: true,
    isSupabaseConfigured: true,
    getSupabaseBrowserClient: () => ({
      from: () => query(),
      rpc: (name) => {
        asked.push(name);
        return Promise.resolve({ data: name === 'project_doc_folder' ? 'folder-1' : [], error: null });
      },
      auth: { getSession: () => Promise.resolve({ data: { session: null } }) },
    }),
  },
};

/** The stores, read again with the switch as it now is. */
function load(on) {
  if (on) process.env.NEXT_PUBLIC_PROJECT_DOCS = 'on';
  else delete process.env.NEXT_PUBLIC_PROJECT_DOCS;
  for (const file of Object.keys(require.cache)) if (file.startsWith(OUT) && file !== clientFile) delete require.cache[file];
  return {
    supabase: require(path.join(OUT, 'docs/supabase-docs-repository.js')),
    mock: require(path.join(OUT, 'docs/mock-docs-repository.js')),
    projects: require(path.join(OUT, 'project-space/mock-project-repository.js')),
    rules: require(path.join(OUT, 'docs/rules.js')),
    ui: require(path.join(OUT, 'docs/ui.js')),
  };
}

const fromSupabase = (loaded) => {
  const make = loaded.supabase.getSupabaseDocsRepository ?? loaded.supabase.createSupabaseDocsRepository;
  return make();
};

const who = (id) => ({ id, name: id.toUpperCase() });

(async () => {
  // 1. The switch.
  const off = fromSupabase(load(false));
  assert.equal(await off.getDoc('x'), null);
  assert.deepEqual(await off.listProjectDocs('p', 'lore'), []);
  await assert.rejects(off.projectDocFolder('p', 'lore'), /NOT ON/);
  assert.deepEqual(asked, [], 'switched off, nothing of change B is asked for');
  const on = fromSupabase(load(true));
  await on.getDoc('x');
  await on.listProjectDocs('p', 'lore');
  await on.projectDocFolder('p', 'docs');
  assert.deepEqual(asked, ['project_doc', 'project_docs', 'project_doc_folder'], 'switched on, a visitor, a shelf and a new page each ask');

  // 2. The words.
  const { mock, projects: projectStore, rules, ui } = load(true);
  assert.equal(rules.isDocAccess('project'), true, 'the site knows the level');
  assert.equal(ui.accessWords('project', true), 'WHOEVER CAN SEE THE PROJECT');
  assert.equal(rules.DOC_ACCESS_ORDER.includes('project'), false, 'and nobody picks it in the sharing window');

  // 3. Who does what.
  kept.clear();
  const projects = projectStore.createMockProjectRepository(who('owner'));
  const made = await projects.create({ name: 'Glass', line: '', colour: '', visibility: 'private', shelves: ['lore', 'docs', 'people'] });
  assert.deepEqual(made.shelves, ['lore', 'docs', 'people'], 'the shelves are offered while the switch is on');
  const add = (id, role, shelves = null) => projects.addPerson(made.id, who(id), { role, credit: '', shelves });
  await add('manager', 'manager');
  await add('lorist', 'editor', ['lore']);
  await add('reader', 'reader');
  await add('leaver', 'editor');
  const docs = mock.getMockDocsRepository();
  const as = (id) => {
    docs.setViewer(id);
    return docs;
  };
  const roleOf = async (id, doc) => (await as(id).getDoc(doc.id))?.role ?? null;

  for (const id of ['reader', 'stranger', null]) await assert.rejects(as(id).projectDocFolder(made.id, 'docs'), 'only who writes on the shelf makes its folder');
  await assert.rejects(as('lorist').projectDocFolder(made.id, 'docs'), 'an editor ticked for LORE only');
  const lore = await as('lorist').projectDocFolder(made.id, 'lore');
  const folder = await as('owner').projectDocFolder(made.id, 'docs');
  assert.equal(await as('owner').projectDocFolder(made.id, 'docs'), folder, 'one folder a shelf');
  assert.equal((await as('owner').listFolders()).some((row) => row.id === folder || row.id === lore), false, 'and no part of anybody\'s DOCS');

  const start = (id, folderId, access = 'project') => as(id).createDoc({ title: `by ${id}`, summary: '', folderId, access, viewer: who(id) });
  await assert.rejects(start('owner', folder, 'public'), 'a project folder takes only the project level');
  await assert.rejects(start('owner', null, 'project'), 'and the level only a project folder');
  await assert.rejects(start('stranger', folder), 'nobody else puts one there');
  const page = await start('lorist', lore);
  const script = await start('leaver', folder);

  assert.deepEqual(await Promise.all(['owner', 'manager', 'lorist', 'reader', 'stranger', null].map((id) => roleOf(id, page))), ['edit', 'edit', 'owner', 'read', null, null]);
  assert.deepEqual(await Promise.all(['owner', 'leaver', 'lorist', 'reader'].map((id) => roleOf(id, script))), ['edit', 'owner', 'read', 'read']);
  assert.equal((await as('owner').listDocs()).some((doc) => doc.id === page.id || doc.id === script.id), false, 'in nobody\'s DOCS or search');
  assert.deepEqual((await as('reader').listProjectDocs(made.id, 'docs')).map((doc) => doc.id), [script.id]);
  assert.deepEqual(await as('stranger').listProjectDocs(made.id, 'docs'), []);
  await assert.rejects(as('reader').saveDoc({ id: page.id, state: '', bodyText: 'x', viewer: who('reader') }), 'a reader writes nothing');
  await assert.rejects(as('lorist').updateDoc(page.id, { access: 'public' }), 'its level can\'t change while it is filed there');

  // Delete: its writer while they can write there, or who runs the project.
  assert.equal((await as('lorist').getDoc(page.id)).project.mayRemove, true);
  assert.equal((await as('reader').getDoc(page.id)).project.mayRemove, false);
  await assert.rejects(as('lorist').deleteDoc(script.id), 'not somebody else\'s');

  // EVERYONE: seen by all, written by none but the shelf's people; a visitor gets no names, comments or history.
  await projects.update(made.id, { name: 'Glass', line: '', colour: '', visibility: 'public', shelves: ['lore', 'docs', 'people'] });
  assert.equal(await roleOf('stranger', page), 'read', 'EVERYONE does not mean every member writes');
  await as('owner').addComment({ docId: page.id, parentId: null, body: 'hm', anchorFrom: null, anchorTo: null, quote: '', viewer: who('owner') });
  const seen = await as(null).getDoc(page.id);
  assert.deepEqual([seen.role, seen.ownerId, seen.ownerLabel, seen.updatedByLabel], ['read', null, 'ANONYMOUS', 'ANONYMOUS']);
  assert.deepEqual([(await as(null).listComments(page.id)).length, (await as(null).listVersions(page.id)).length], [0, 0]);
  assert.equal((await as('reader').listComments(page.id)).length, 1);

  // Removed from the project: still reads what they started, changes nothing, deletes nothing.
  await projects.update(made.id, { name: 'Glass', line: '', colour: '', visibility: 'private', shelves: ['lore', 'docs', 'people'] });
  await projects.removePerson(made.id, 'leaver');
  assert.equal(await roleOf('leaver', script), 'read');
  assert.equal(await roleOf('leaver', page), null, 'and nothing else of the project');
  await assert.rejects(as('leaver').deleteDoc(script.id));
  await as('manager').deleteDoc(script.id);
  assert.equal(await as('owner').getDoc(script.id), null, 'a manager deletes another\'s');

  // 4. The project goes: the document goes home to its writer as ONLY ME.
  await projects.remove(made.id);
  const home = await as('lorist').getDoc(page.id);
  assert.deepEqual([home.access, home.folderId, home.role, home.project], ['private', null, 'owner', undefined]);
  assert.equal(await roleOf('owner', page), null, 'and is nobody else\'s');

  console.log('ok check-project-docs: the switch, the words, who writes reads and deletes, visitors, and a project going');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
