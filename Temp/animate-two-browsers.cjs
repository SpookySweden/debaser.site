/*
 * One drawing in two browsers (ANIMATE's server saving, S2; Luke, 2026-12-06: "it needs to be done in a way where it never ever gets wiped").
 * The same claims against both doors: Temp/check-animate-server.cjs runs them on the mock one, Temp/check-animate-door.cjs on the real
 * client against the stand-in database. `one` and `two`: two doors of the same person on the same server.
 */
const assert = require('node:assert/strict');

module.exports = async function twoBrowsers({ C, S, SL, P, R, one, two, makeProject, readersFor, png, strokeOp }) {
  const { project, a, b } = makeProject('two-browsers');
  const planes = new Map([[`${a}.line`, png(41)], [`${b}.line`, png(42)]]);
  const readers = readersFor(planes);
  const draw = (from, id, seed) => {
    planes.set(`${a}.line`, png(seed));
    return P.addOp(from, a, 'line', strokeOp(id));
  };
  const well = (saved, what) => {
    assert.ok(saved.ok, `${what}: ${saved.why}`);
    return saved.value;
  };
  const only = (...ids) => (version) => ids.includes(version);
  const nobody = () => false;
  const rowNow = async () => well(await one.projectOf('two-browsers'), 'the row');
  const versionsNow = async () => well(await one.listVersions((await rowNow()).id), 'the versions');

  assert.equal(well(await one.projectOf('two-browsers'), 'a drawing not there yet'), null);
  const first = well(await S.saveToServer(one, project, readers, { knows: nobody }), 'the first save of a drawing asks nothing');
  // Browser two opened that version; browser one drew on.
  const better = draw(project, 'one-more', 43);
  const good = well(await S.saveToServer(one, { ...better, name: 'THE GOOD ONE' }, readers, { knows: only(first.version.id) }), 'browser one goes on');
  const before = (await versionsNow()).length;
  const old = draw(project, 'on-the-old-one', 44);
  const refused = await S.saveToServer(two, old, readers, { knows: only(first.version.id) });
  assert.equal(refused.ok, false, "browser two's older copy is not put over newer work");
  assert.equal(refused.why, R.SERVER_WORDS.newer, 'and it is told why');
  assert.equal((await rowNow()).headVersion, good.version.id, 'the good version is still the newest');
  assert.equal((await rowNow()).name, 'THE GOOD ONE', 'and nothing else about the drawing was changed');
  assert.equal((await versionsNow()).length, before, 'and nothing was added');

  // Both save at the same moment: each looked before the other had finished.
  let meanwhile = null;
  const racing = { ...two, addVersion: async (...args) => {
    const added = await two.addVersion(...args);
    if (meanwhile === null) meanwhile = well(await S.saveToServer(one, draw(better, 'just-before', 45), readers, { knows: only(good.version.id) }), 'browser one, in between');
    return added;
  } };
  const late = await S.saveToServer(racing, draw(better, 'just-after', 46), readers, { knows: only(good.version.id) });
  assert.equal(late.why, R.SERVER_WORDS.newer, 'two saves at the same moment: the second is refused by the change itself');
  assert.equal((await rowNow()).headVersion, meanwhile.version.id, 'and the first stays the newest');
  assert.equal((await one.changeProject((await rowNow()).id, { name: 'X' }, null)).why, R.SERVER_WORDS.newer, 'expecting no version when there is one is refused too');

  // OPEN IT: what this browser had goes beside it, KEPT, unless it is only what the server already has.
  const row = await rowNow();
  planes.set(`${a}.line`, png(44));
  assert.equal(well(await S.keepAside(two, row, old, readers, [first.version.id]), 'putting it aside'), true, 'work of its own is put aside');
  const aside = (await versionsNow()).find((v) => v.kept);
  assert.ok(aside, 'as a KEPT version');
  assert.equal((await rowNow()).headVersion, row.headVersion, 'and never as the newest');
  const back = await S.readVersionParts((path) => two.readFile(path), aside.manifestPath);
  assert.ok(back.ok && JSON.stringify(back.value.project).includes('on-the-old-one'), 'with its own stroke in it');
  const count = (await versionsNow()).length;
  planes.set(`${a}.line`, png(41));
  assert.equal(well(await S.keepAside(two, row, project, readers, [first.version.id]), 'nothing of its own'), false, 'a copy with nothing of its own adds no version');
  assert.equal((await versionsNow()).length, count);

  // A link: its version can't be let go, and never falls out even if it was.
  let head = await rowNow();
  let newest = (await versionsNow()).find((v) => v.id === head.headVersion);
  const link = well(await SL.makeShareLink(one, head, newest), 'a link');
  assert.equal((await S.keepOrLetGo(one, newest, false)).why, R.SERVER_WORDS.linked, 'UNKEEP is refused on the version a link shows');
  assert.equal((await versionsNow()).find((v) => v.id === newest.id).kept, true);
  assert.equal(well(await S.keepOrLetGo(one, aside, false), 'UNKEEP elsewhere').kept, false, 'and works on any other');
  well(await one.keepVersion(newest.id, false), 'let go behind its back');
  let going = better;
  for (let i = 0; i < 12; i += 1) {
    going = draw(going, `more-${i}`, 60 + i);
    const saved = well(await S.saveToServer(one, going, readers, { knows: only(head.headVersion) }), 'more saves');
    head = saved.project;
  }
  assert.ok((await versionsNow()).some((v) => v.id === newest.id), "12 saves later the link's version is still there");
  assert.ok((await S.readVersionParts((path) => one.readFile(path), newest.manifestPath)).ok, 'with all its files');
  assert.ok(!(await versionsNow()).some((v) => v.id === good.version.id), 'while an ordinary old one has gone');
  assert.equal(well(await one.getShare(head.id), 'the link').id, link.share.id);

  // Clearing out old versions while another browser saves: no version ever loses a file it needs.
  let slipped = null;
  let looks = 0;
  const clearing = { ...one, listVersions: async (...args) => {
    looks += 1;
    // Its second look (just before the files go): by now browser two has kept a version made of the very parts about to go.
    if (looks === 2 && slipped === null) slipped = well(await S.keepAside(two, head, oldest.project, readersFor(oldest.planes), []), 'browser two, meanwhile');
    return one.listVersions(...args);
  } };
  const falling = [...(await versionsNow())].filter((v) => !v.kept && v.id !== newest.id).sort((x, y) => x.createdAt.localeCompare(y.createdAt))[0];
  const parts = await S.readVersionParts((path) => one.readFile(path), falling.manifestPath);
  const oldest = { project: parts.value.project, planes: new Map([...parts.value.planes].map(([key, bytes]) => [key, new Blob([bytes], { type: 'image/png' })])) };
  going = draw(going, 'the-last', 90);
  const last = well(await S.saveToServer(clearing, going, readers, { knows: only(head.headVersion) }), 'a save that clears one out');
  assert.equal(slipped, true, 'browser two did save in between');
  const files = well(await one.listFiles(last.project.id), 'the files');
  for (const version of await versionsNow()) {
    const manifest = await S.readServerManifest((path) => one.readFile(path), version.manifestPath);
    for (const sha of C.manifestFingerprints(manifest)) assert.ok(files.has(sha), 'every version on the server has every file it lists');
  }

  // A part another browser clears away just as this one relies on it is sent again.
  const shared = (await S.readServerManifest((path) => one.readFile(path), last.version.manifestPath)).planes[`${b}.line`];
  const thief = { ...one, addVersion: async (...args) => {
    const added = await one.addVersion(...args);
    await two.deleteFiles(last.project.id, [shared]);
    return added;
  } };
  const mended = well(await S.saveToServer(thief, going, readers, { knows: only(last.version.id) }), 'a save with a part pulled from under it');
  assert.ok((await S.readVersionParts((path) => one.readFile(path), mended.version.manifestPath)).value.planes.has(`${b}.line`), 'the part is back, so the version opens whole');
  console.log("  ok    one drawing in two browsers: an older copy never goes over newer work, not even at the same moment; what is set aside is KEPT; a link's version stays");
};
