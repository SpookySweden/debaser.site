/*
 * Check for the profile layout editor and its saving (SPEC-profile-pages.md, push 2; R1205-11), run from the root:
 *   npx tsc app/lib/profile/layout.ts app/lib/profile/supabase-profile-repository.ts app/lib/profile/mock-profile-repository.ts app/lib/profile/frame-picture.ts --outDir Temp/profile-editor-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *   node Temp/check-profile-editor.cjs
 * (or both at once: node Temp/run-check-profile-editor.cjs)
 *
 * What it holds:
 * 1. The editor's moves (layout.ts): + BLOCK puts a missing kind in the first free place at its usual size (else its
 *    smallest), never twice and never onto another block; a MOVE or SIZE step that would leave the grid, cover a block or
 *    pass the kind's sizes is refused and changes nothing; [ x ] takes a block off but never the NAME CARD; two layouts
 *    listed in different orders are the same layout.
 * 2. The save rules: null (back to the default) always saves; a layout the page would refuse, or one too big, does not,
 *    in words the bar can show; the copy stored is the clean one (no extra fields); a look must be an object under its cap.
 * 3. Both stores: a saved layout comes back on the next read exactly; a refused one throws and stores nothing; null
 *    clears it; a profile nobody arranged reads as no layout, no look and autoplay off (the database default). The
 *    Supabase store asks for the three columns on every read, writes the clean copy and nothing for a field not in
 *    the patch.
 * 4. The page: react-grid-layout is imported by ProfileLayoutEditor.tsx alone, and the page reaches the editor only
 *    through next/dynamic with ssr off (so a visitor's page never downloads it: proved in the browser by the drive,
 *    scripts/drive-profile-blocks.cjs); the page draws the stored layout, not the default.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
// Temp/red-profile-frame-file.cjs points this at a planted copy.
const OUT = process.env.PROFILE_EDITOR_CHECK_OUT || path.join(__dirname, 'profile-editor-out');
const find = (tail) => {
  for (const base of [OUT, path.join(OUT, 'lib'), path.join(OUT, 'app', 'lib')]) {
    const file = path.join(base, tail);
    if (fs.existsSync(file)) return file;
  }
  throw new Error(`not compiled: ${tail} (run the header's npx tsc line)`);
};

// --- A stand-in Supabase client: one profiles table, upsert and the reads the store makes. ---------------------------
const TABLE = new Map();
const writes = [];
const reads = [];
const baseRow = (id) => ({
  id, display_name: 'ARRANGER', name_colour: null, bio: '', status: '', show_tags: true, show_profile_comments: true,
  show_avatar_comments: true, show_song_comments: true, hide_listening: false, current_version_id: null, avatar_crop: null,
  avatar_crop_x: null, avatar_crop_y: null, current_song_version_id: null, country_code: '', updated_at: '2026-12-05T00:00:00Z',
  show_online: true, privacy_seen: true, room_chat_on_discuss: true,
  // The columns as the migration makes them: no layout, no look, autoplay off.
  profile_layout: null, profile_look: null, song_autoplay: false,
  profile_avatar_versions: [], profile_song_versions: [], profile_tags: [], profile_comments: [],
});
const fakeClient = {
  auth: { getSession: async () => ({ data: { session: { access_token: 't' } } }) },
  from(table) {
    const answerOne = (id) => ({ data: TABLE.has(id) ? JSON.parse(JSON.stringify(TABLE.get(id))) : null, error: null });
    return {
      select(columns) {
        return {
          eq(column, value) {
            reads.push({ table, columns });
            // The picture history (push 5a, Luke's 2B): the highest version number filed, newest first.
            const versions = () => [...(TABLE.get(value)?.profile_avatar_versions ?? [])].sort((a, b) => b.version - a.version);
            return {
              maybeSingle: async () => answerOne(value),
              single: async () => answerOne(value),
              order: () => ({ limit: async (n) => ({ data: versions().slice(0, n).map((row) => ({ version: row.version })), error: null }) }),
            };
          },
          in(column, values) {
            reads.push({ table, columns });
            return Promise.resolve({ data: values.filter((id) => TABLE.has(id)).map((id) => TABLE.get(id)), error: null });
          },
        };
      },
      insert(row) {
        writes.push({ table, row: JSON.parse(JSON.stringify(row)) });
        const id = `version-${row.user_id}-${row.version}`;
        const owner = TABLE.get(row.user_id);
        owner.profile_avatar_versions = [...owner.profile_avatar_versions, { id, restored_from_version: null, created_at: '2026-12-06T00:00:00Z', ...row }];
        return { select: () => ({ single: async () => ({ data: { id }, error: null }) }) };
      },
      upsert(row) {
        writes.push({ table, row: JSON.parse(JSON.stringify(row)) });
        const { id, ...rest } = row;
        TABLE.set(id, { ...(TABLE.get(id) ?? baseRow(id)), ...rest });
        return Promise.resolve({ error: null });
      },
    };
  },
};
const realLoad = Module._load;
// The frame's upload road, stood in for (push 5a): the catalogue knows nothing, the upload answers an address.
const uploads = [];
Module._load = function load(request, parent, isMain) {
  if (/supabase\/client(\.js)?$/.test(request)) return { getSupabaseBrowserClient: () => fakeClient, hasSupabaseBrowserConfig: () => true };
  if (/media\/upload(\.js)?$/.test(request)) return { findOriginal: async () => ({ fingerprint: {}, original: null }), recordMedia: async () => null };
  if (/media\/uses(\.js)?$/.test(request)) return { recordUses: () => undefined };
  if (/\.\/avatar-upload(\.js)?$/.test(request) && /frame-picture/.test(parent?.filename ?? '')) {
    return { AVATAR_BUCKET: 'avatars', validateAvatarFile: () => undefined, uploadAvatarDrawing: async (input) => { uploads.push(input); return { ok: true, src: `https://files.test/avatars/${input.userId}/frame.png`, note: 'UPLOADED.' }; } };
  }
  return realLoad.call(this, request, parent, isMain);
};

const L = require(find('profile/layout.js'));
const { DEFAULT_PROFILE_LAYOUT: DEFAULT, PROFILE_BLOCKS, checkLayout } = L;
const pick = (mod, source) => {
  for (const value of Object.values(mod)) {
    const made = typeof value === 'function' && value.length === 0 ? (() => { try { return value(); } catch { return null; } })() : null;
    if (made && made.source === source && typeof made.saveProfile === 'function') return made;
    if (value && value.source === source && typeof value.saveProfile === 'function') return value;
  }
  throw new Error(`no ${source} profile repository exported`);
};
const supabase = pick(require(find('profile/supabase-profile-repository.js')), 'supabase');
const mock = pick(require(find('profile/mock-profile-repository.js')), 'mock');
const { filePictureForFrame } = require(find('profile/frame-picture.js'));

let passed = 0;
const ok = (what) => { passed += 1; console.log(`  ok  ${what}`); };
const clone = (layout) => layout.map((block) => ({ ...block }));
const byId = (layout, id) => layout.find((block) => block.id === id);

(async () => {
  // 1. The editor's moves.
  const withoutBio = clone(DEFAULT).filter((block) => block.kind !== 'bio');
  // Push 5a: a TEXT BOX (up to four) and a PICTURE FRAME are not on the default page, so the list always offers them (push 5b: a SHOWCASE too).
  assert.deepEqual(L.kindsNotPlaced(withoutBio), ['bio', 'textbox', 'frame', 'showcase'], 'the + BLOCK list offers exactly what is missing');
  assert.deepEqual(L.kindsNotPlaced(DEFAULT), ['textbox', 'frame', 'showcase'], 'and only the new blocks when every block of the default page is placed');
  const placed = L.placeBlock(withoutBio, 'bio');
  assert.ok(placed !== null, 'a missing block is placed');
  assert.equal(checkLayout(placed).ok, true, 'and the result passes the rules (no overlap, in the grid)');
  const bio = byId(placed, 'bio');
  assert.deepEqual({ w: bio.w, h: bio.h }, { w: 4, h: 4 }, 'at its usual size when that fits');
  assert.deepEqual({ x: bio.x, y: bio.y }, { x: 8, y: 4 }, 'in the first free place, top to bottom then left to right');
  assert.equal(L.placeBlock(DEFAULT, 'bio'), null, 'a kind already on the page is not placed twice');
  // A page full but for a hole too small for the usual size: the smallest size is used.
  const tightPage = [{ id: 'name', kind: 'name', x: 0, y: 0, w: 10, h: 6 }, { id: 'room', kind: 'room', x: 0, y: 6, w: 12, h: 14 }, { id: 'song', kind: 'song', x: 0, y: 20, w: 12, h: 14 }, { id: 'board', kind: 'board', x: 0, y: 34, w: 12, h: 16 }, { id: 'comments', kind: 'comments', x: 0, y: 50, w: 12, h: 10 }];
  assert.equal(checkLayout(tightPage).ok, true, '(the crowded page is itself valid)');
  const squeezed = L.placeBlock(tightPage, 'tags');
  assert.ok(squeezed !== null, 'a block fits a hole too small for its usual size');
  assert.deepEqual(byId(squeezed, 'tags'), { id: 'tags', kind: 'tags', x: 10, y: 0, w: 2, h: 2 }, 'at its smallest, in the hole');
  assert.equal(L.placeBlock(L.placeBlock(squeezed, 'bio') ?? squeezed, 'picture'), null, 'no room at all: not placed (the bar says so)');
  ok('+ BLOCK: only missing kinds, first free place, usual size else smallest, never twice, never without room');

  const right = L.nudgeBlock(DEFAULT, 'bio', { dx: -1 });
  assert.equal(right, null, 'BIO one left would cover SONG: refused');
  const down = L.nudgeBlock(DEFAULT, 'bio', { dy: 1 });
  assert.ok(down !== null && byId(down, 'bio').y === 7, 'BIO one down: moved');
  assert.deepEqual(down.filter((b) => b.id !== 'bio'), DEFAULT.filter((b) => b.id !== 'bio'), 'and nothing else moved');
  assert.equal(L.nudgeBlock(DEFAULT, 'name', { dy: -1 }), null, 'off the top: refused');
  assert.equal(L.nudgeBlock(DEFAULT, 'room', { dw: 1 }), null, 'wider than 12 columns: refused');
  assert.equal(L.nudgeBlock(DEFAULT, 'wire', { dh: 2 }), null, 'past its kind\'s biggest: refused');
  assert.equal(L.nudgeBlock(DEFAULT, 'picture', { dw: -2 }), null, 'past its kind\'s smallest: refused');
  const taller = L.nudgeBlock(DEFAULT, 'bio', { dh: 1 });
  assert.ok(taller !== null && byId(taller, 'bio').h === 5, 'BIO one taller into empty space: done');
  ok('MOVE and SIZE: a step into empty space is taken; off the grid, onto a block or past its sizes is refused, nothing else moves');

  const noTags = L.removeBlock(DEFAULT, 'tags');
  assert.equal(noTags.length, DEFAULT.length - 1, '[ x ] takes a block off');
  assert.equal(byId(noTags, 'tags'), undefined);
  assert.equal(checkLayout(noTags).ok, true, 'and the page is still valid');
  assert.deepEqual(L.removeBlock(DEFAULT, 'name'), DEFAULT, 'the NAME CARD never comes off (REPORT and BLOCK stay reachable)');
  assert.equal(L.sameLayout(DEFAULT, [...clone(DEFAULT)].reverse()), true, 'the same places listed in another order are the same layout');
  assert.equal(L.sameLayout(DEFAULT, down), false, 'one block moved is not');
  ok('[ x ] takes off any block but the NAME CARD; sameLayout ignores the listing order');

  // 2. The save rules.
  assert.equal(L.layoutSaveProblem(null), undefined, 'null saves (back to the default)');
  assert.equal(L.layoutSaveProblem(down), undefined, 'a valid layout saves');
  assert.match(L.layoutSaveProblem(L.removeBlock(DEFAULT, 'tags').filter((b) => b.kind !== 'name')) ?? '', /^THAT LAYOUT CANNOT BE SAVED: .*NAME CARD/, 'no NAME CARD: refused in words');
  assert.match(L.layoutSaveProblem('nonsense') ?? '', /^THAT LAYOUT CANNOT BE SAVED/, 'not a list: refused');
  // Ids are at most 40 characters and each kind is placed once, so the biggest valid layout is far under the cap: the
  // cap is a backstop, and the page never refuses a layout the rules allow for its size.
  const biggest = clone(DEFAULT).map((block, i) => ({ ...block, id: String(i).padStart(40, 'n') }));
  assert.equal(L.layoutSaveProblem(biggest), undefined, 'the biggest valid layout saves');
  assert.ok(JSON.stringify(biggest).length * 1.3 < L.MAX_LAYOUT_BYTES, 'with room to spare under the byte cap');
  assert.match(L.layoutSaveProblem(clone(DEFAULT).map((block, i) => (i === 0 ? { ...block, id: 'n'.repeat(41) } : block))) ?? '', /CANNOT BE SAVED/, 'an id past 40 characters: refused');
  assert.ok(L.MAX_LAYOUT_BYTES * 1.3 < 16_384 && L.MAX_LOOK_BYTES * 1.3 < 4_096, 'the caps sit well under the database\'s');
  const extra = clone(DEFAULT).map((block) => ({ ...block, colour: 'red' }));
  assert.deepEqual(L.storedLayout(extra), DEFAULT, 'the stored copy is the clean one: extra fields dropped');
  assert.equal(L.storedLayout({ not: 'a layout' }), null, 'a stored value the rules refuse reads as nothing');
  assert.equal(L.lookSaveProblem(null), undefined);
  assert.equal(L.lookSaveProblem({ theme: 'x' }), undefined);
  assert.equal(L.lookSaveProblem(['x']), 'THAT LOOK CANNOT BE SAVED.');
  assert.equal(L.lookSaveProblem({ v: 'x'.repeat(3_100) }), 'THAT LOOK IS TOO BIG TO SAVE.');
  ok('save rules: null and valid layouts save; refused or too big say why; the clean copy is stored; a look is a small object');

  // 3. Both stores.
  for (const [name, store, id] of [['mock', mock, 'arranger-mock'], ['supabase', supabase, 'arranger-supa']]) {
    if (name === 'supabase') TABLE.set(id, baseRow(id));
    else await store.saveProfile(id, { displayName: 'ARRANGER' });
    const fresh = await store.getProfile(id);
    assert.equal(fresh.layout ?? null, null, `${name}: nobody arranged it: no layout`);
    assert.equal(fresh.look ?? null, null, `${name}: no look`);
    assert.equal(fresh.songAutoplay, false, `${name}: autoplay off`);

    writes.length = 0;
    const saved = await store.saveProfile(id, { layout: extra });
    assert.deepEqual(saved.layout, DEFAULT, `${name}: the save answers with the clean layout`);
    assert.deepEqual((await store.getProfile(id)).layout, DEFAULT, `${name}: and the next read gives it back`);
    if (name === 'supabase') {
      assert.equal(writes.length, 1);
      assert.deepEqual(writes[0].row.profile_layout, DEFAULT, 'supabase: the clean copy is what is written');
      assert.ok(!('profile_look' in writes[0].row) && !('song_autoplay' in writes[0].row), 'supabase: fields not in the patch are not written');
    }

    const before = (await store.getProfile(id)).layout;
    writes.length = 0;
    await assert.rejects(store.saveProfile(id, { layout: [{ id: 'bio', kind: 'bio', x: 0, y: 0, w: 4, h: 4 }] }), /THAT LAYOUT CANNOT BE SAVED/, `${name}: a layout without a NAME CARD is refused`);
    await assert.rejects(store.saveProfile(id, { look: ['x'] }), /THAT LOOK CANNOT BE SAVED/, `${name}: a look that is not an object is refused`);
    assert.deepEqual((await store.getProfile(id)).layout, before, `${name}: and nothing changed`);
    if (name === 'supabase') assert.equal(writes.length, 0, 'supabase: a refused save writes nothing');

    await store.saveProfile(id, { songAutoplay: true, look: { theme: 'x' } });
    const both = await store.getProfile(id);
    assert.equal(both.songAutoplay, true, `${name}: autoplay saves`);
    assert.deepEqual(both.look, { theme: 'x' }, `${name}: the look saves`);
    assert.deepEqual(both.layout, DEFAULT, `${name}: and saving them leaves the layout alone`);

    await store.saveProfile(id, { layout: null });
    assert.equal((await store.getProfile(id)).layout ?? null, null, `${name}: null clears the layout (the page draws the default)`);
    ok(`${name} store: no layout until saved; a save reads back clean; a refusal throws and stores nothing; look and autoplay save apart; null clears`);
  }
  // A row someone wrote by hand with a broken layout reads as none (the page draws the default, not a broken page).
  TABLE.set('hand-written', { ...baseRow('hand-written'), profile_layout: [{ id: 'bio', kind: 'bio', x: 50, y: 0, w: 4, h: 4 }], song_autoplay: null });
  const hand = await supabase.getProfile('hand-written');
  assert.equal(hand.layout, null, 'supabase: a stored layout the rules refuse reads as none');
  assert.equal(hand.songAutoplay, false, 'supabase: autoplay is only on when the column says true');
  reads.length = 0;
  await supabase.getProfile('arranger-supa');
  assert.ok(reads.length > 0 && reads.every((r) => /profile_layout/.test(r.columns) && /profile_look/.test(r.columns) && /song_autoplay/.test(r.columns)), 'supabase: every read asks for the three columns');
  ok('supabase reads: the three columns on every read; a broken stored layout or a null autoplay reads safe');

  // 3b. A PICTURE FRAME's own picture (Luke, 2026-12-06: "1a 2b"): filed into the PICTURE history, never the main picture.
  for (const [name, store, id] of [['mock', mock, 'framer-mock'], ['supabase', supabase, 'framer-supa']]) {
    if (name === 'supabase') TABLE.set(id, baseRow(id));
    else await store.saveProfile(id, { displayName: 'FRAMER' });
    const main = await store.addAvatarVersion(id, { src: 'https://files.test/main.png' });
    const mainId = main.avatar.currentVersionId;
    assert.ok(mainId !== null, `${name}: a picture filed the usual way is the main one`);
    // The owner moved the main picture's square: a frame's picture must leave it where it is (code review, 2026-12-06).
    await store.saveProfile(id, { avatarCrop: { x: 0.2, y: 0.8 } });
    const cropBefore = (await store.getProfile(id)).avatarCrop;
    assert.notDeepEqual({ x: cropBefore.x, y: cropBefore.y }, { x: 0.5, y: 0.5 }, `${name}: (the square was moved off the middle)`);

    writes.length = 0;
    uploads.length = 0;
    const file = { name: 'frame.png', type: 'image/png', size: 1000 };
    const framed = await filePictureForFrame({ file, userId: id, name: 'FRAMER', repository: store, nextVersion: 2 });
    const after = await store.getProfile(id);
    assert.equal(after.avatar.currentVersionId, mainId, `${name}: the frame's picture does NOT become the main picture`);
    assert.equal(after.avatar.versions.length, 2, `${name}: it is in the PICTURE history`);
    assert.deepEqual(after.avatarCrop, cropBefore, `${name}: and the main picture's square stays where the owner put it`);
    const entry = after.avatar.versions.find((version) => version.id === framed);
    assert.ok(entry !== undefined, `${name}: the id answered is the version just filed`);
    assert.deepEqual({ version: entry.version, src: entry.src, note: entry.note }, { version: 2, src: `https://files.test/avatars/${id}/frame.png`, note: 'FILED FOR A PICTURE FRAME' }, `${name}: numbered next, with its address and its note`);
    assert.equal(uploads.length, 1, `${name}: through the same upload as PICTURE`);
    assert.equal(uploads[0].userId, id, `${name}: into the owner's own folder`);
    if (name === 'supabase') {
      assert.deepEqual(writes.map((write) => write.table), ['profile_avatar_versions'], 'supabase: one history row written, and the profile row (its main picture) untouched');
    }
    // And the usual road still makes the main one: the switch is the frame's alone.
    const next = await store.addAvatarVersion(id, { src: 'https://files.test/next.png' });
    assert.equal(next.avatar.versions.find((version) => version.id === next.avatar.currentVersionId)?.src, 'https://files.test/next.png', `${name}: a picture filed the usual way still becomes the main one`);
    ok(`${name} store: a PICTURE FRAME's own picture goes into the history, numbered next, and the main picture stays`);
  }

  // 4. The page and the editor's loading.
  const sources = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(tsx?|jsx?|mjs|cjs)$/.test(entry.name)) sources.push(full);
    }
  };
  walk(path.join(ROOT, 'app'));
  const importers = sources.filter((file) => /from ['"]react-grid-layout|import\(['"]react-grid-layout|require\(['"]react-grid-layout/.test(fs.readFileSync(file, 'utf8')));
  assert.deepEqual(importers.map((file) => path.relative(ROOT, file).replace(/\\/g, '/')), ['app/components/ProfileLayoutEditor.tsx'], 'react-grid-layout is imported by the editor alone');
  const editorImporters = sources.filter((file) => /from ['"]\.\/ProfileLayoutEditor['"]|from ['"][./]*components\/ProfileLayoutEditor['"]/.test(fs.readFileSync(file, 'utf8')));
  assert.deepEqual(editorImporters, [], 'nothing imports the editor statically');
  const page = fs.readFileSync(path.join(ROOT, 'app/components/PublicProfileWindow.tsx'), 'utf8');
  assert.match(page, /dynamic\(\(\) => import\('\.\/ProfileLayoutEditor'\), \{ ssr: false \}\)/, 'the page reaches it through next/dynamic, ssr off');
  assert.match(page, /layoutOrDefault\(profile\.layout \?\? null\)/, 'the page draws the stored layout');
  assert.match(page, /editingLayout && owner \?/, 'the editor is the owner\'s alone');
  // A visitor sees no FILE key: it lives in the editor's frame panel only, and only when the page hands the editor its road.
  const editor = fs.readFileSync(path.join(ROOT, 'app/components/ProfileLayoutEditor.tsx'), 'utf8');
  assert.match(editor, /onFilePicture === undefined \? null/, 'the editor offers FILE A PICTURE only when given the road');
  assert.equal((page.match(/onFilePicture=/g) ?? []).length, 1, 'and the page gives it in one place, the owner\'s editor');
  const ownerBranch = page.indexOf('editingLayout && owner ?');
  const visitorBranch = page.indexOf('<ProfileBlocks layout', ownerBranch);
  const handed = page.indexOf('onFilePicture=');
  assert.ok(ownerBranch > 0 && ownerBranch < handed && handed < visitorBranch, 'inside the owner\'s branch, before the page every visitor gets');
  assert.equal((page.match(/data-frame-file/g) ?? []).length, 0, 'and the page itself draws no FILE key');
  ok('the drag library and the editor load only on demand, for the owner; the page draws the stored layout');

  console.log(`check-profile-editor: ${passed} groups passed`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
