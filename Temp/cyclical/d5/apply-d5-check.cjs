// D5: check-omega-looks' claims for every path of the stamp migration. Exact-once, CRLF-aware edits.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'check-omega-looks.cjs');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const once = (a, b) => {
  if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 80));
  s = s.replace(a, () => b);
};
once(
  "const ONE = {\n  detail: 'high', cell: 4,",
  "// D5 (Luke, 2026-12-18): DETAIL comes AUTO again (it steps down by itself on a slow machine); from ONE LOOK until then it came HIGH.\nconst ONE = {\n  detail: 'auto', cell: 4,",
);
once(
  "const OLD_CLASSIC = { ...ONE, theme: true, detail: 'auto', cell: 3, colours: 'rainbow' };\n",
  "const OLD_CLASSIC = { ...ONE, theme: true, detail: 'auto', cell: 3, colours: 'rainbow' };\n// What a list written from ONE LOOK until D5 was stored lean against: the one default as it was, DETAIL HIGH.\nconst ONE_LOOK = { ...ONE, detail: 'high' };\n",
);
once(
  "assert.deepEqual(looks.OMEGA_OLD_SAVED_BASE, OLD_CLASSIC,",
  "assert.deepEqual(looks.OMEGA_ONE_LOOK_BASE, ONE_LOOK, 'what the lists of ONE LOOK\\'s days were stored against is frozen: the one default with DETAIL HIGH');\nassert.deepEqual(looks.OMEGA_OLD_SAVED_BASE, OLD_CLASSIC,",
);
once("assert.equal(rewritten.scenes.cyclical._sb, 2, 'a list written now carries its base stamp');", "assert.equal(rewritten.scenes.cyclical._sb, 3, 'a list written now carries its base stamp (3 since D5)');");
once(
  "// The account's row (store.ts: the one `user_aquarium` row,",
  `// D5 (Luke, 2026-12-18): DETAIL comes AUTO again, in code, nothing in the database. Every way a stored copy can come:
{
  const read = (scene) => store.parseSavedBackdrops(JSON.parse(JSON.stringify({ v: 2, scenes: { cyclical: scene } }))).scenes.cyclical;
  const fresh = store.parseSavedBackdrops({}).scenes.cyclical.values;
  assert.equal(fresh.detail, 'auto', 'D5: somebody with nothing stored starts on AUTO');
  assert.equal(read({}).values.detail, 'auto', 'D5: and so does an empty copy');
  // A copy written from ONE LOOK until D5 carried \`_d: 2\` when it held a knob, and left DETAIL out while it was HIGH.
  const oneLook = read({ _d: 2, stars: 120 });
  assert.deepEqual([oneLook.values.detail, oneLook.values.stars], ['high', 120], 'D5: a copy of ONE LOOK\\'s days that moved anything keeps HIGH');
  assert.equal(read({ _d: 2, stars: 120, detail: 'low' }).values.detail, 'low', 'D5: and one that chose a DETAIL keeps it');
  assert.equal(read({ _d: 2, stars: 120, detail: 'auto' }).values.detail, 'auto', 'D5: AUTO chosen then is AUTO');
  // The limit, tested: a copy that moved nothing holds no knob (and was never stamped), so it reads as the new default.
  assert.equal(read({ _d: 2 }).values.detail, 'auto', 'D5: a copy of those days that moved nothing starts on AUTO (the limit ONE LOOK named)');
  assert.equal(read({ _d: 2, _locks: ['stars'] }).values.detail, 'auto', 'D5: a lock alone is not a moved setting');
  // A copy written before ONE LOOK (no stamp) was written while DETAIL came AUTO: AUTO it is.
  assert.equal(read({ stars: 120 }).values.detail, 'auto', 'D5: a copy from before ONE LOOK reads AUTO, as it was written');
  // One written since D5 carries \`_d: 3\` and reads as written.
  assert.equal(read({ _d: 3, stars: 120 }).values.detail, 'auto', 'D5: a copy stamped 3 that left DETAIL out is AUTO');
  assert.equal(read({ _d: 3, stars: 120, detail: 'high' }).values.detail, 'high', 'D5: and one stamped 3 holding HIGH is HIGH');
  // Written again, a copy of ONE LOOK's days is stamped 3, holds HIGH itself, and reads back the same.
  const rewrote = store.rowObject(store.parseSavedBackdrops({ v: 2, scenes: { cyclical: { _d: 2, stars: 120 } } })).scenes.cyclical;
  assert.deepEqual([rewrote._d, rewrote.detail, rewrote.stars], [3, 'high', 120], 'D5: rewritten it carries _d 3 and DETAIL HIGH itself');
  assert.equal(read(rewrote).values.detail, 'high', 'D5: and reads back HIGH');
  assert.equal(store.rowObject(store.parseSavedBackdrops({})).scenes?.cyclical?._d, undefined, 'D5: the row of somebody who moved nothing carries no stamp');
  // The saved settings: a list stamped \`_sb: 2\` was stored lean against the one default with DETAIL HIGH.
  const list2 = read({ _sb: 2, _saved: [{ n: 'LEAN', c: 'mint', v: { stars: 120 } }, { n: 'AUTO', c: 'coral', v: { detail: 'auto' } }] }).extras.saved;
  assert.deepEqual(list2.map((e) => e.values.detail), ['high', 'auto'], 'D5: a saved entry of ONE LOOK\\'s days loads HIGH, and one saved on AUTO loads AUTO');
  assert.deepEqual(onKnobs(list2[0].values), { ...ONE_LOOK, stars: 120 }, 'D5: every value as it was saved');
  const list3 = read({ _sb: 3, _saved: [{ n: 'NEW', c: 'mint', v: { stars: 120 } }] }).extras.saved;
  assert.equal(list3[0].values.detail, 'auto', 'D5: one stamped 3 that left DETAIL out is AUTO');
  const relist = store.rowObject(store.parseSavedBackdrops({ v: 2, scenes: { cyclical: { _sb: 2, _saved: [{ n: 'LEAN', c: 'mint', v: { stars: 120 } }] } } })).scenes.cyclical;
  assert.deepEqual([relist._sb, relist._saved[0].v.detail], [3, 'high'], 'D5: rewritten the list carries _sb 3 and the entry holds HIGH itself');
  assert.equal(read(relist).extras.saved[0].values.detail, 'high', 'D5: and loads HIGH again');
  // STARFIELDPLUS is untouched: its own stamp stays 2, read and written as before (its old defaults: DRIFT 25, today's 76).
  const sfp = BACKDROP_DEFS.find((d) => d.id === 'starfieldplus');
  const readSfp = (scene) => store.parseSavedBackdrops(JSON.parse(JSON.stringify({ v: 2, scenes: { starfieldplus: scene } }))).scenes.starfieldplus.values;
  assert.equal(readSfp({ speed: 60 }).drift, 25, 'STARFIELDPLUS: an unstamped copy holding a knob reads its old defaults, as before');
  assert.equal(readSfp({ _d: 2, speed: 60 }).drift, sfp.defaults.drift, 'STARFIELDPLUS: one stamped 2 reads today\\'s, as before');
  assert.equal(readSfp({ _d: 3, speed: 60 }).drift, 25, 'STARFIELDPLUS: a stamp it never wrote is not its own (read as before ONE LOOK, as the old code did)');
  assert.equal(readSfp({}).drift, sfp.defaults.drift, 'STARFIELDPLUS: nothing stored, today\\'s');
  const sfpRow = store.rowObject(store.parseSavedBackdrops({ v: 2, scenes: { starfieldplus: { _d: 2, speed: 60 } } })).scenes.starfieldplus;
  assert.deepEqual(sfpRow, { speed: 60, _d: 2 }, 'STARFIELDPLUS: written back byte for byte as it came (its stamp 2)');
  const sfpOld = store.rowObject(store.parseSavedBackdrops({ v: 2, scenes: { starfieldplus: { speed: 60 } } })).scenes.starfieldplus;
  assert.deepEqual([sfpOld.speed, sfpOld.drift, sfpOld._d], [60, 25, 2], 'STARFIELDPLUS: an old copy rewritten holds its old DRIFT and stamp 2, as before');
  console.log('D5: fresh AUTO; ONE LOOK copies that moved something keep HIGH, those that moved nothing start on AUTO; saved lists of those days load HIGH; STARFIELDPLUS as it was');
}
// The account's row (store.ts: the one \`user_aquarium\` row,`,
);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
