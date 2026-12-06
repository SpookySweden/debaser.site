/*
 * ANIMATE on the server, push 5 (SPEC-pixel-mode.md "The server plan"), the mock door: a save sends only what the server hasn't got, a
 * version opens back byte for byte through the project-file reader, versions past the newest 10 unkept fall out with only their own files,
 * the door keeps the migration's rules (own folder, own project, 64 MB, the folder's types, NEARLY FULL), the autosave rule, and MY
 * PALETTES following you (stage C: the merge on signing in, then only what changed).
 * No database: the mock door in memory. The Supabase door is proved live after Luke's OK to the migration.
 *   npx tsc app/lib/animate/server-copy.ts app/lib/animate/server-repository.ts app/lib/animate/mock-server-repository.ts app/lib/animate/server-sync.ts app/lib/animate/project.ts app/lib/animate/zip.ts app/lib/animate/palette-sync.ts app/lib/animate/palette-library.ts --rootDir app/lib --outDir Temp/animate-server-out --module commonjs --target es2022 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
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
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
