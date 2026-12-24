/*
 * ANIMATE on the server, push 5 (SPEC-pixel-mode.md "The server plan"), the mock door: a save sends only what the server hasn't got, a
 * version opens back byte for byte through the project-file reader, versions past the newest 10 unkept fall out with only their own files,
 * the door keeps the migration's rules (own folder, own project, 64 MB, the folder's types, NEARLY FULL), the autosave rule, and MY
 * PALETTES following you (stage C: the merge on signing in, then only what changed), and SHARE LINK (stage D: a link reads only its own
 * version, TURN OFF closes it at once, NEW LINK, one on per drawing, 60 opens a minute).
 * No database: the mock door in memory. The Supabase door is proved live after Luke's OK to the migration.
 *   npx tsc app/lib/animate/server-copy.ts app/lib/animate/server-repository.ts app/lib/animate/mock-server-repository.ts app/lib/animate/server-sync.ts app/lib/animate/project.ts app/lib/animate/zip.ts app/lib/animate/palette-sync.ts app/lib/animate/palette-library.ts app/lib/animate/share-link.ts app/lib/animate/animate-source.ts --rootDir app/lib --outDir Temp/animate-server-out --module commonjs --target es2022 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
// The switch unset, as on the live site, whatever this machine sets (the remote lane sets every data source to mock).
delete process.env.NEXT_PUBLIC_ANIMATE_DATA_SOURCE;
const C = require('./animate-server-out/animate/server-copy.js');
const M = require('./animate-server-out/animate/mock-server-repository.js');
const S = require('./animate-server-out/animate/server-sync.js');
const P = require('./animate-server-out/animate/project.js');
const Z = require('./animate-server-out/animate/zip.js');
const PS = require('./animate-server-out/animate/palette-sync.js');

const OWNER = 'mock-user-a';
const png = (seed, size = 64) => {
  const bytes = new Uint8Array(size);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (let i = 8; i < size; i += 1) bytes[i] = (seed * 31 + i * 7) & 0xff;
  return new Blob([bytes]);
};
const strokeOp = (id) => ({ kind: 'pixel', id, plane: 'line', colour: '#28c745', runs: [[0, 0, 4]] });

function makeProject() {
  let p = P.createProject('local-1', 'WALK CYCLE', 64, 64, 12);
  const layer = p.nodes.find((n) => n.kind === 'layer').id;
  const a = P.addDrawing(p, layer, 0, 1);
  p = P.addOp(a.project, a.cel.drawingId, 'line', strokeOp('s1'));
  const b = P.addDrawing(p, layer, 1, 1);
  p = P.addOp(b.project, b.cel.drawingId, 'line', strokeOp('s2'));
  // A picture placed in drawing b, and a drawing no cel uses (left behind, as in the project file).
  p = P.addOp(p, b.cel.drawingId, 'colour', { kind: 'image', id: 'i1', plane: 'colour', assetId: 'a_pic', x: 0, y: 0, width: 8, height: 8 });
  p = { ...p, drawings: { ...p.drawings, d_unused: P.blankDrawing('d_unused') } };
  return { project: p, a: a.cel.drawingId, b: b.cel.drawingId };
}

/** Two drawings and nothing else, under its own id. */
function plainProject(localId) {
  let p = P.createProject(localId, 'WALK CYCLE', 64, 64, 12);
  const layer = p.nodes.find((n) => n.kind === 'layer').id;
  const a = P.addDrawing(p, layer, 0, 1);
  p = P.addOp(a.project, a.cel.drawingId, 'line', strokeOp('s1'));
  const b = P.addDrawing(p, layer, 1, 1);
  p = P.addOp(b.project, b.cel.drawingId, 'line', strokeOp('s2'));
  return { project: p, a: a.cel.drawingId, b: b.cel.drawingId };
}

function readersFor(planes, assets) {
  return { plane: async (key) => planes.get(key) ?? null, asset: async (id) => assets.get(id) ?? null };
}

(async () => {
  /* --- the parts ------------------------------------------------------------------------------------------------------ */
  const { project, a, b } = makeProject();
  const planes = new Map([[`${a}.line`, png(1)], [`${b}.line`, png(2)], [`${b}.colour`, png(3)]]);
  const assets = new Map([['a_pic', new Blob([new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9])])]]);
  const readers = readersFor(planes, assets);
  const one = await C.buildServerCopy(project, readers, 1000);
  const two = await C.buildServerCopy(project, readers, 2000);
  assert.deepEqual(Object.keys(one.manifest.drawings).sort(), [a, b].sort(), 'both used drawings, not the unused one');
  assert.equal(Object.keys(one.manifest.planes).length, 3, 'one PNG per drawn plane');
  assert.equal(Object.keys(one.manifest.assets).length, 1, 'the placed picture');
  assert.deepEqual(C.manifestFingerprints(one.manifest), C.manifestFingerprints(two.manifest), 'the same project has the same fingerprints');
  for (const sha of C.manifestFingerprints(one.manifest)) assert.ok(one.manifest.files[sha], `every fingerprint has its size and type (${sha.slice(0, 8)})`);
  assert.equal(one.manifest.files[one.manifest.head].type, 'application/gzip', 'JSON goes up gzipped');
  assert.equal(one.manifest.files[one.manifest.planes[`${a}.line`]].type, 'image/png', 'a plane goes up as a PNG');
  assert.equal(one.manifest.files[one.manifest.assets.a_pic].type, 'application/gzip', 'a file of no known type goes up gzipped');
  console.log('  ok    a project becomes parts by fingerprint; the same project, the same parts');

  assert.equal(C.sniffType(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), ''), 'image/png');
  assert.equal(C.sniffType(new TextEncoder().encode('ID3\x03'), ''), 'audio/mpeg');
  assert.equal(C.sniffType(new TextEncoder().encode('RIFF\0\0\0\0WAVE'), ''), 'audio/wav');
  assert.equal(C.sniffType(new Uint8Array([1, 2, 3]), 'application/octet-stream'), null);
  assert.equal(C.sniffType(new Uint8Array([1, 2, 3]), 'image/webp'), 'image/webp', 'the browser\'s own type when the folder takes it');
  console.log('  ok    pictures and sounds keep their type; anything else is gzipped');

  /* --- saving: only what changed -------------------------------------------------------------------------------------- */
  const repo = M.createMockServerRepository(OWNER, M.memoryShelf());
  const first = await S.saveToServer(repo, project, readers, { now: 1000 });
  assert.ok(first.ok, first.why);
  const partCount = Object.keys(one.manifest.files).length;
  assert.equal(first.value.sent, partCount, 'the first save sends every part');
  const again = await S.saveToServer(repo, project, readers, { now: 2000 });
  assert.ok(again.ok);
  assert.equal(again.value.sent, 0, 'nothing changed: nothing sent');
  assert.equal(again.value.skipped, partCount);

  const changed = P.addOp(project, a, 'line', strokeOp('s3'));
  planes.set(`${a}.line`, png(9));
  const three = await S.saveToServer(repo, changed, readers, { now: 3000 });
  assert.ok(three.ok);
  const before = new Set(C.manifestFingerprints(one.manifest));
  const after = await C.buildServerCopy(changed, readers, 3000);
  const fresh = C.manifestFingerprints(after.manifest).filter((sha) => !before.has(sha));
  assert.equal(three.value.sent, fresh.length, `one drawing changed: only its new parts go (${fresh.length})`);
  assert.ok(three.value.sent <= 3, `drawing a's JSON and plane, and the head at most (${three.value.sent})`);
  assert.equal(three.value.project.headVersion, three.value.version.id, 'the project points at its newest version');
  console.log(`  ok    a save sends only what the server hasn't got (${partCount}, then 0, then ${three.value.sent})`);

  /* --- opening a version back ------------------------------------------------------------------------------------------ */
  const opened = await S.projectFileFromServer(repo, three.value.version);
  assert.ok(opened.ok, opened.why);
  const zip = new Uint8Array(await opened.value.arrayBuffer());
  const entries = Z.zipList(zip);
  const json = JSON.parse(new TextDecoder().decode(await Z.zipExtract(zip, entries.find((e) => e.name === 'project.json'))));
  const back = P.readProject(json);
  assert.ok(back, 'the version reads as a project');
  const kept = { ...changed, drawings: Object.fromEntries(Object.entries(changed.drawings).filter(([id]) => id !== 'd_unused')) };
  assert.deepEqual(back, P.readProject(kept), 'the project comes back as saved');
  for (const [key, blob] of planes) {
    const entry = entries.find((e) => e.name === `planes/${key}.png`);
    assert.ok(entry, `plane ${key} is in the file`);
    assert.deepEqual([...(await Z.zipExtract(zip, entry))], [...new Uint8Array(await blob.arrayBuffer())], `plane ${key} byte for byte`);
  }
  const pic = entries.find((e) => e.name === 'assets/a_pic');
  assert.deepEqual([...(await Z.zipExtract(zip, pic))], [1, 2, 3, 4, 5, 6, 7, 8, 9], 'the gzipped picture comes back as it was');
  console.log('  ok    a server version opens back byte for byte as a project file');

  /* --- versions falling out ----------------------------------------------------------------------------------------------- */
  const vrepo = M.createMockServerRepository(OWNER, M.memoryShelf());
  let p = project;
  let keptVersion = null;
  const firstPlane = new Map(planes);
  for (let i = 0; i < 14; i += 1) {
    p = P.addOp(p, b, 'line', strokeOp(`v${i}`));
    const vplanes = new Map(firstPlane);
    vplanes.set(`${b}.line`, png(100 + i));
    const saved = await S.saveToServer(vrepo, p, readersFor(vplanes, assets), { now: 10_000 + i, kept: i === 1 });
    assert.ok(saved.ok, saved.why);
    if (i === 1) keptVersion = saved.value.version;
  }
  const projectRow = (await vrepo.listProjects()).value[0];
  const versions = (await vrepo.listVersions(projectRow.id)).value;
  assert.equal(versions.filter((v) => !v.kept).length, 10, `10 unkept versions stay (${versions.filter((v) => !v.kept).length})`);
  assert.ok(versions.some((v) => v.id === keptVersion.id), 'the KEPT version stays');
  assert.ok(versions.some((v) => v.id === projectRow.headVersion), 'the newest stays');
  const files = (await vrepo.listFiles(projectRow.id)).value;
  for (const version of versions) {
    const manifest = C.readManifest(JSON.parse(await (await vrepo.readFile(version.manifestPath)).value.text()));
    for (const sha of C.manifestFingerprints(manifest)) assert.ok(files.has(sha), 'every staying version still has all its files');
  }
  const needed = new Set();
  for (const version of versions) {
    const manifest = C.readManifest(JSON.parse(await (await vrepo.readFile(version.manifestPath)).value.text()));
    C.manifestFingerprints(manifest).forEach((sha) => needed.add(sha));
  }
  assert.deepEqual([...files].filter((sha) => !needed.has(sha)), [], 'the files only fallen versions listed are gone');
  console.log(`  ok    past 10 unkept versions the oldest fall out, KEPT stays, no file is lost or left over (${versions.length} versions, ${files.size} files)`);
  assert.deepEqual(C.versionsToDrop([{ id: 'h', createdAt: '1', kept: false }], 'h').length, 0, 'the head never falls out');

  /* --- the door keeps the migration's rules ------------------------------------------------------------------------------- */
  const rrepo = M.createMockServerRepository(OWNER, M.memoryShelf());
  const row = (await rrepo.upsertProject({ localId: 'x', name: 'X', width: 8, height: 8, frames: 1, fps: 12, pixel: true })).value;
  const sha = 'a'.repeat(64);
  assert.ok((await rrepo.putFile(row.id, sha, png(1), 'image/png')).ok, 'your own project takes a file');
  assert.ok((await rrepo.putFile(row.id, sha, png(2), 'image/png')).ok, 'the same fingerprint again is fine');
  assert.deepEqual([...new Uint8Array(await (await rrepo.readFile(`${OWNER}/${row.id}/files/${sha}`)).value.arrayBuffer())], [...new Uint8Array(await png(1).arrayBuffer())], 'and never replaces the first');
  assert.equal((await rrepo.putFile('00000000-0000-0000-0000-000000000000', sha, png(1), 'image/png')).ok, false, "a project that isn't yours takes nothing");
  assert.equal((await rrepo.putFile(row.id, 'not-a-fingerprint', png(1), 'image/png')).ok, false, 'a name that is not a fingerprint is refused');
  assert.equal((await rrepo.putFile(row.id, 'b'.repeat(64), png(1), 'application/x-msdownload')).ok, false, "a type the folder doesn't take is refused");
  const big = await rrepo.putFile(row.id, 'c'.repeat(64), new Blob([new Uint8Array(C.SERVER_FILE_MAX + 1)]), 'image/png');
  assert.equal(big.ok, false, 'over 64 MB is refused');
  assert.match(big.why, /64 MB/);
  rrepo.setFull(true);
  const full = await rrepo.putFile(row.id, 'd'.repeat(64), png(1), 'image/png');
  assert.equal(full.why, 'THE SERVER IS NEARLY FULL: YOUR WORK IS SAFE IN THIS BROWSER, SAVE A FILE TOO', 'NEARLY FULL in the SPEC\'s words');
  rrepo.setFull(false);
  const other = M.createMockServerRepository('mock-user-b', M.memoryShelf());
  assert.equal((await other.readFile(`${OWNER}/${row.id}/files/${sha}`)).ok, false, "another account can't read your files");
  assert.equal((await rrepo.changeProject(row.id, { headVersion: '11111111-1111-1111-1111-111111111111' })).ok, false, "the newest version must be this project's own");
  console.log('  ok    the mock door keeps the migration\'s rules: own folder and project, fingerprints, types, 64 MB, NEARLY FULL, no replacing');

  /* --- when a server version is due ----------------------------------------------------------------------------------------- */
  const due = (s, now) => C.serverSaveDue(s, now);
  assert.equal(due({ changedAt: null, firstChangeAt: null, lastServerAt: 0, penAt: 0 }, 999_999), false, 'nothing changed: not due');
  assert.equal(due({ changedAt: 50_000, firstChangeAt: 50_000, lastServerAt: 10_000, penAt: 50_000 }, 65_000), false, 'under a minute since the last: not due');
  assert.equal(due({ changedAt: 80_000, firstChangeAt: 80_000, lastServerAt: 10_000, penAt: 80_000 }, 81_000), false, 'pen still moving: not due');
  assert.equal(due({ changedAt: 80_000, firstChangeAt: 80_000, lastServerAt: 10_000, penAt: 80_000 }, 82_000), true, 'pen rested 2 s: due');
  assert.equal(due({ changedAt: 300_000, firstChangeAt: 100_000, lastServerAt: 10_000, penAt: 300_000 }, 300_500), true, '3 minutes of steady drawing: due');
  assert.equal(due({ changedAt: 5_000, firstChangeAt: 5_000, lastServerAt: 10_000, penAt: 5_000 }, 99_000), false, 'changed before the last save: not due');
  console.log('  ok    a server version is due a minute after the last, once the pen rests 2 s or after 3 minutes of steady drawing');

  assert.equal(C.readManifest({ format: 1, localId: 'x', head: 'nope' }), null, 'a broken manifest is refused');
  assert.equal(C.readManifest({ ...one.manifest, planes: { k: '../../etc' } }), null, 'a manifest pointing outside fingerprints is refused');
  console.log('  ok    a manifest that is not one is refused');

  /* --- MY PALETTES follow you (stage C) ---------------------------------------------------------------------------------------- */
  const prepo = M.createMockServerRepository(OWNER, M.memoryShelf());
  const facts = (name, colours, position = 0) => ({ name, colours, source: null, position, starred: false });
  const p1 = await prepo.addPalette(facts('SUNSET', ['#ff0000', '#00ff00'], 1));
  const p0 = await prepo.addPalette(facts('SEA', ['#0000ff'], 0));
  assert.ok(p1.ok && p0.ok, 'palettes go up');
  assert.deepEqual((await prepo.listPalettes()).value.map((p) => p.name), ['SEA', 'SUNSET'], 'they come back in their order');
  assert.equal((await prepo.addPalette(facts('COMMAS', ['#aaaaaa,#bbbbbb']))).ok, false, 'two colours hidden in one are refused');
  assert.equal((await prepo.addPalette(facts('LOUD', ['#FF0000']))).ok, false, 'capital letters are refused (the table keeps small ones)');
  assert.equal((await prepo.addPalette(facts('HUGE', Array.from({ length: 257 }, () => '#000000')))).ok, false, 'over 256 colours is refused');
  assert.equal((await prepo.addPalette(facts('', ['#000000']))).ok, false, 'a palette needs a name');
  assert.equal((await prepo.changePalette(p1.value.id, { name: 'DUSK' })).value.name, 'DUSK', 'a rename goes up');
  await prepo.deletePalette(p0.value.id);
  assert.deepEqual((await prepo.listPalettes()).value.map((p) => p.name), ['DUSK'], 'a delete goes up');
  console.log('  ok    the mock door keeps palettes with the table\'s rules: 1 to 256 colours, each #rrggbb in small letters, a name');

  const swatch = (colour) => ({ name: colour.slice(1).toUpperCase(), colour });
  const server = [
    { id: 'srv-1', name: 'RENAMED ELSEWHERE', colours: ['#111111'], source: null, position: 0, starred: true, updatedAt: '' },
    { id: 'srv-3', name: 'MADE ELSEWHERE', colours: ['#333333', '#444444'], source: null, position: 2, starred: false, updatedAt: '' },
  ];
  const local = [
    { id: 'l1', name: 'OLD NAME', swatches: [swatch('#111111')], starred: false, serverId: 'srv-1', serverOwner: OWNER },
    { id: 'l2', name: 'DELETED ELSEWHERE', swatches: [swatch('#222222')], starred: false, serverId: 'srv-2', serverOwner: OWNER },
    { id: 'l3', name: 'ONLY HERE', swatches: [swatch('#555555')], starred: false },
    { id: 'l4', name: 'ANOTHER ACCOUNT', swatches: [swatch('#666666')], starred: false, serverId: 'srv-9', serverOwner: 'mock-user-b' },
  ];
  const merged = PS.mergePalettes(local, server, OWNER);
  assert.deepEqual(merged.palettes.map((p) => p.name), ['RENAMED ELSEWHERE', 'ONLY HERE', 'ANOTHER ACCOUNT', 'MADE ELSEWHERE'], 'merged: the server wins, a delete elsewhere goes, new ones come down after');
  assert.equal(merged.palettes[0].id, 'l1', 'a palette keeps its browser id when the server copy wins');
  assert.equal(merged.palettes[0].starred, true, 'and its star from the server');
  assert.deepEqual(merged.upload, ['l3'], 'only the palette made here goes up; another account\'s never does');
  assert.equal(merged.palettes[2].serverOwner, 'mock-user-b', 'another account\'s palette is left as it was');
  console.log('  ok    signing in merges MY PALETTES: the server wins, deletes elsewhere follow, new ones come down, one made here goes up');

  const sent = new Map([['srv-1', JSON.stringify(PS.paletteFacts(merged.palettes[0], 0))], ['srv-3', 'old']]);
  const steps = PS.planPaletteSteps(merged.palettes, sent, OWNER, new Set());
  assert.deepEqual(steps.map((s) => `${s.kind}:${s.id ?? s.serverId}`), ['add:l3', 'change:srv-3'], 'an unsent palette is added, a changed one changed, an unchanged one left');
  assert.deepEqual(PS.planPaletteSteps(merged.palettes, sent, OWNER, new Set(['l3'])).map((s) => s.kind), ['change'], 'one already on its way up is not added twice');
  const withoutSea = merged.palettes.filter((p) => p.serverId !== 'srv-3');
  assert.deepEqual(PS.planPaletteSteps(withoutSea, sent, OWNER, new Set(['l3'])).map((s) => `${s.kind}:${s.serverId}`), ['delete:srv-3'], 'a palette deleted here is deleted there');
  console.log('  ok    after a change only what changed goes up: add, change or delete, never twice');

  // Two browsers, one account: what one keeps, the other gets; a rename in the second reaches the server.
  const shared = M.createMockServerRepository(OWNER, M.memoryShelf());
  const L = require('./animate-server-out/animate/palette-library.js');
  const rest = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  L.useLibrary.setState({ palettes: [], last: null, loaded: true });
  L.keepPalette('FIRST BROWSER', [swatch('#123456'), swatch('#abcdef')]);
  await PS.paletteKeeper.start(shared);
  await rest(50);
  await PS.paletteKeeper.settled();
  assert.deepEqual((await shared.listPalettes()).value.map((p) => `${p.name} ${p.colours.join(' ')}`), ['FIRST BROWSER #123456 #abcdef'], 'kept in the first browser, it is on the server');
  assert.ok(L.useLibrary.getState().palettes[0].serverId, 'and the browser knows its server row');
  PS.paletteKeeper.stop();
  L.useLibrary.setState({ palettes: [], last: null, loaded: true });
  await PS.paletteKeeper.start(shared);
  assert.deepEqual(L.useLibrary.getState().palettes.map((p) => p.name), ['FIRST BROWSER'], 'the second browser gets it on signing in');
  L.renamePalette(L.useLibrary.getState().palettes[0].id, 'RENAMED IN THE SECOND');
  await rest(900);
  await PS.paletteKeeper.settled();
  assert.deepEqual((await shared.listPalettes()).value.map((p) => p.name), ['RENAMED IN THE SECOND'], 'a rename in the second browser reaches the server');
  L.deletePalette(L.useLibrary.getState().palettes[0].id);
  await rest(900);
  await PS.paletteKeeper.settled();
  assert.equal((await shared.listPalettes()).value.length, 0, 'and so does a delete');
  PS.paletteKeeper.stop();
  console.log('  ok    two browsers, one account: a palette kept in one comes to the other, and its rename and delete go back up');

  {
    // With the switch unset (the live site until the Supabase door lands) a real account gets no door, so nothing claims to be on the server.
    const source = require('./animate-server-out/animate/animate-source.js');
    assert.equal(source.serverDoorKind(false), null, 'switch unset: no server keeping for a real account');
    assert.equal(source.shareVisitorFor(false), null, 'switch unset: no share links for a real account');
    assert.equal(source.serverDoorKind(true), 'mock', 'the mock accounts get the mock door');
    console.log('  ok    with the switch unset a real account gets no server keeping and no share links');
  }
  {
  /* --- SHARE LINK (stage D) ------------------------------------------------------------------------------------------------- */
  const SL = require('./animate-server-out/animate/share-link.js');
  const shelf = M.memoryShelf();
  let clock = 5_000_000;
  const owner = M.createMockServerRepository(OWNER, shelf, () => new Date(clock));
  const visitor = M.createMockShareVisitor(shelf, () => new Date(clock));
  const shareMade = makeProject();
  const sharePlanes = new Map([[`${shareMade.a}.line`, png(11)], [`${shareMade.b}.line`, png(12)], [`${shareMade.b}.colour`, png(13)]]);
  const shareReaders = readersFor(sharePlanes, new Map([['a_pic', new Blob([new Uint8Array([9, 9, 9])])]]));
  const v1 = await S.saveToServer(owner, shareMade.project, shareReaders, { now: clock });
  assert.ok(v1.ok, 'a version to share');
  const link = await SL.makeShareLink(owner, v1.value.project, v1.value.version);
  assert.ok(link.ok, `SHARE LINK makes a link: ${link.why}`);
  assert.match(link.value.token, /^[A-Za-z0-9_-]{43}$/, 'the secret is 43 letters (32 random bytes)');
  assert.equal((await owner.listVersions(v1.value.project.id)).value.find((v) => v.id === v1.value.version.id).kept, true, 'the shared version is KEPT, so it never falls out');
  const opened = await visitor.open(link.value.token);
  assert.equal(opened.name, 'WALK CYCLE', 'a visitor opens the link');
  assert.equal(opened.allowDownload, false, 'no download keys unless allowed');
  const readBack = await S.readVersionParts((path) => visitor.readFile(path), opened.manifest);
  assert.ok(readBack.ok, `a visitor reads the shared version through the link: ${readBack.why}`);
  assert.deepEqual(Object.keys(readBack.value.project.drawings).sort(), [shareMade.a, shareMade.b].sort(), 'with its drawings');
  assert.equal(readBack.value.planes.size, 3, 'and its pictures');
  console.log('  ok    SHARE LINK: a 43-letter secret, the shared version KEPT, and a visitor with no account reads exactly that version');

  assert.equal(await visitor.open('x'.repeat(43)), null, 'a wrong secret opens nothing');
  assert.equal(await visitor.open(link.value.token.slice(0, 42)), null, 'part of the secret opens nothing');
  assert.equal(await visitor.open(`${link.value.token}x`), null, 'a longer one opens nothing');
  // Newer work: a new drawing's picture is not readable through the link until UPDATE LINK.
  const newer = { ...shareMade.project, name: 'WALK CYCLE', nodes: shareMade.project.nodes };
  sharePlanes.set(`${shareMade.a}.line`, png(21));
  const v2 = await S.saveToServer(owner, newer, shareReaders, { now: (clock += 120_000) });
  assert.ok(v2.ok, 'a newer version');
  const newPlane = `${OWNER}/${v2.value.project.id}/files/${(await S.readServerManifest((p) => owner.readFile(p), v2.value.version.manifestPath)).planes[`${shareMade.a}.line`]}`;
  assert.equal((await visitor.readFile(newPlane)).ok, false, 'a file of a newer version is not readable through the link');
  assert.equal((await visitor.readFile(v2.value.version.manifestPath)).ok, false, "nor the newer version's manifest");
  const shareRow = (await owner.getShare(v1.value.project.id)).value;
  const updated = await SL.updateShareLink(owner, shareRow, v2.value.version);
  assert.ok(updated.ok, 'UPDATE LINK');
  assert.equal((await visitor.readFile(newPlane)).ok, true, 'after UPDATE LINK the newer work is readable');
  assert.equal((await visitor.open(link.value.token)).manifest, v2.value.version.manifestPath, 'and the same link opens the newer version');
  console.log('  ok    a link reads only its own version: newer work only after UPDATE LINK, same secret');

  await owner.changeShare(shareRow.id, { allowDownload: true });
  assert.equal((await visitor.open(link.value.token)).allowDownload, true, 'ALLOW DOWNLOAD reaches the player');
  await owner.changeShare(shareRow.id, { isOn: false });
  assert.equal(await visitor.open(link.value.token), null, 'TURN OFF LINK: it opens nothing');
  assert.equal((await visitor.readFile(newPlane)).ok, false, 'and every file it listed is closed at once');
  const fresh = await SL.makeShareLink(owner, v2.value.project, v2.value.version);
  assert.ok(fresh.ok && fresh.value.token !== link.value.token, 'NEW LINK: a new secret');
  assert.equal(await visitor.open(link.value.token), null, 'the old link stays off');
  assert.equal((await visitor.open(fresh.value.token)).name, 'WALK CYCLE', 'the new one opens');
  const again2 = await SL.makeShareLink(owner, v2.value.project, v2.value.version);
  assert.equal(await visitor.open(fresh.value.token), null, 'one link on per drawing: a newer link turns the older off');
  assert.equal((await owner.changeShare(fresh.value.share.id, { isOn: true })).ok, false, 'and an old link cannot be turned back on beside it');
  console.log('  ok    TURN OFF LINK closes it and its files at once; NEW LINK makes a fresh secret; one link on per drawing');

  const stranger = M.createMockServerRepository('mock-user-b', shelf);
  assert.equal((await stranger.makeShare(v2.value.project.id, v2.value.version.id, 'a'.repeat(64), [v2.value.version.manifestPath])).ok, false, "another account can't share your drawing");
  const own = await stranger.upsertProject({ localId: 'b-1', name: 'B', width: 8, height: 8, frames: 1, fps: 12, pixel: false });
  assert.equal((await owner.makeShare(v2.value.project.id, v2.value.version.id, 'b'.repeat(64), [`mock-user-b/${own.value.id}/versions/${v2.value.version.id}.json`])).ok, false, "a link can't list a file outside its own drawing");
  console.log("  ok    only the owner can share a drawing, and a link lists only that drawing's own files");

  for (let i = 0; i < 60; i += 1) assert.notEqual(await visitor.open(again2.value.token), 'busy', `open ${i + 1} of 60 in a minute`);
  assert.equal(await visitor.open(again2.value.token), 'busy', 'the 61st open in a minute is refused');
  clock += 61_000;
  assert.notEqual(await visitor.open(again2.value.token), 'busy', 'a minute later it opens again');
  console.log('  ok    at most 60 opens a minute per link');
  }
  {
    /* --- a long film: one drawing changed, one drawing read (S3) --------------------------------------------------------------- */
    let read = [];
    /** A picture in a file, as the browser's private storage hands it over: its bytes are only read when asked for. */
    class Counted extends File {
      arrayBuffer() {
        read.push(this.name);
        return super.arrayBuffer();
      }
    }
    const old = Date.now() - 60_000;
    let film = P.createProject('film', 'LONG FILM', 1920, 1080, 24);
    const layer = film.nodes.find((n) => n.kind === 'layer').id;
    const files = new Map();
    const ids = [];
    for (let i = 0; i < 300; i += 1) {
      const made = P.addDrawing(film, layer, i, 1);
      film = P.addOp(made.project, made.cel.drawingId, 'line', strokeOp(`f${i}`));
      ids.push(made.cel.drawingId);
      files.set(`${made.cel.drawingId}.line`, new Counted([await png(i % 250, 64 + i).arrayBuffer()], `${made.cel.drawingId}.line`, { lastModified: old }));
    }
    let digests = 0;
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    crypto.subtle.digest = (...args) => {
      digests += 1;
      return digest(...args);
    };
    const reader = readersFor(files, new Map());
    const memory = new C.CopyMemory();
    const door = M.createMockServerRepository(OWNER, M.memoryShelf());
    const save = async (what) => {
      const saved = await S.saveToServer(door, film, reader, { memory });
      assert.ok(saved.ok, `${what}: ${saved.why}`);
      return saved.value;
    };
    const whole = async (version, seed, at) => {
      const back = await S.readVersionParts((path) => door.readFile(path), version.manifestPath);
      assert.ok(back.ok, back.why);
      assert.equal(back.value.planes.size, 300, 'every picture is in the version');
      assert.deepEqual([...back.value.planes.get(`${ids[at]}.line`)], [...new Uint8Array(await seed.arrayBuffer())], 'the picture is the one that was there');
    };
    await save('the first save');
    assert.equal(read.length, 300, 'the first save reads every picture');
    read = [];
    digests = 0;
    const redrawn = png(251, 500);
    film = P.addOp(film, ids[7], 'line', strokeOp('again'));
    files.set(`${ids[7]}.line`, new Counted([await redrawn.arrayBuffer()], `${ids[7]}.line`, { lastModified: old + 5000 }));
    const second = await save('the second save');
    assert.deepEqual(read, [`${ids[7]}.line`], 'one drawing changed: one picture read');
    assert.ok(digests <= 3, `and only its parts and the head fingerprinted (${digests})`);
    assert.ok(second.sent >= 2 && second.sent <= 3, 'and only those sent: ' + second.sent);
    await whole(second.version, redrawn, 7);

    // The picture alone changed (a smart fill laid again under the same strokes): its file says so.
    const refilled = png(252, 500);
    files.set(`${ids[9]}.line`, new Counted([await refilled.arrayBuffer()], `${ids[9]}.line`, { lastModified: old + 9000 }));
    await whole((await save('a picture redone')).version, refilled, 9);
    const same = png(253, 500);
    files.set(`${ids[9]}.line`, new Counted([await same.arrayBuffer()], `${ids[9]}.line`, { lastModified: old + 9001 }));
    await whole((await save('the same size, a moment later')).version, same, 9);

    // No time to go by (the fallback storage), or changed this very moment: read every time.
    read = [];
    files.set(`${ids[1]}.line`, new Counted([await png(1, 700).arrayBuffer()], `${ids[1]}.line`, { lastModified: Date.now() }));
    await save('just changed');
    const twin = png(2, 700);
    files.set(`${ids[1]}.line`, new Counted([await twin.arrayBuffer()], `${ids[1]}.line`, { lastModified: files.get(`${ids[1]}.line`).lastModified }));
    await whole((await save('changed again in the same tick')).version, twin, 1);
    files.set(`${ids[2]}.line`, png(3, 800));
    await save('no time');
    const later = png(4, 800);
    files.set(`${ids[2]}.line`, later);
    await whole((await save('no time, again')).version, later, 2);

    // Something known but gone from the server is read again and sent.
    const listed = (await S.readServerManifest((path) => door.readFile(path), second.version.manifestPath)).planes[`${ids[20]}.line`];
    await door.deleteFiles(second.project.id, [listed]);
    await whole((await save('a part the server lost')).version, png(20, 84), 20);

    // Past 10 versions, clearing out reads no list it has already read.
    let lists = 0;
    const looking = { ...door, readFile: (path) => ((lists += path.endsWith('.json') ? 1 : 0), door.readFile(path)) };
    for (let i = 0; i < 6; i += 1) {
      film = P.addOp(film, ids[30], 'line', strokeOp(`t${i}`));
      assert.ok((await S.saveToServer(looking, film, reader, { memory })).ok);
    }
    assert.equal(lists, 0, 'the lists of kept versions are read once, not at every save');
    crypto.subtle.digest = digest;
    console.log('  ok    a 300-drawing film with one drawing changed: 1 picture read, not 300; a picture redone under the same strokes still goes');
  }
  {
    const shelf = M.memoryShelf();
    let clock = 9_000_000;
    const door = () => M.createMockServerRepository(OWNER, shelf, () => new Date((clock += 1000)));
    const R = require('./animate-server-out/animate/server-repository.js');
    const SL = require('./animate-server-out/animate/share-link.js');
    await require('./animate-two-browsers.cjs')({ C, S, SL, P, R, one: door(), two: door(), makeProject: plainProject, readersFor: (planes) => readersFor(planes, new Map()), png, strokeOp });
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
