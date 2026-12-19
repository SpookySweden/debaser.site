/*
 * KEEP THE OLD PIECES (scripts/host/carry-static.cjs; TOOLING-1218, 2026-12-19, coordinator-1218's card): self-update.cjs copies into
 * the new build's .next/static every file the serving copy has and the new one lacks, before the switch. This check works on scratch
 * folders in the OS temp folder only (never G:\DEBASER-HOST):
 *   red today: after a "switch" with no carry, a file only the old build had is not in the new copy (the 404 on the live site)
 *   green: after carryStatic it is there, byte for byte; a file over 48 h old is not carried; a same-name file is never overwritten;
 *   a copy that fails never throws and the others are carried; a missing source is a no-op; the size cap keeps the newest;
 *   nothing is deleted or changed in either copy or beside them; the original times are kept so a chain expires (and a PLANT with
 *   that line cut must fail the chain test); the log line says how many files and MB.
 *   node Temp/check-carry-static.cjs
 * CHECK_CARRY_MODULE: another carry-static.cjs (the red-first proof: a stub that carries nothing).
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const real = path.join(__dirname, '..', 'scripts', 'host', 'carry-static.cjs');
const modulePath = process.env.CHECK_CARRY_MODULE || real;
const { carryStatic } = require(modulePath);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'carry-static-'));
const HOUR = 3600 * 1000;
const now = Date.now();
const put = (file, text, ageH = 1) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  const t = new Date(now - ageH * HOUR);
  fs.utimesSync(file, t, t);
};
const pair = (name) => {
  const a = path.join(tmp, name, 'site', '.next', 'static');
  const b = path.join(tmp, name, 'site-b', '.next', 'static');
  fs.mkdirSync(a, { recursive: true });
  fs.mkdirSync(b, { recursive: true });
  return { a, b, root: path.join(tmp, name) };
};
const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null);
const snapshot = (dir) => {
  const out = {};
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else out[path.relative(dir, f)] = `${fs.readFileSync(f, 'utf8')}@${fs.statSync(f).mtimeMs}`; } };
  walk(dir);
  return out;
};

try {
  // 1. the main case: a chunk only the old build had reaches the new copy, byte for byte; the new copy's own chunks stay
  {
    const { a, b } = pair('main');
    put(path.join(a, 'chunks', 'old-9f3a.js'), 'OLD CHUNK', 2);
    put(path.join(a, 'chunks', 'shared-1.js'), 'SHARED', 2);
    put(path.join(a, 'media', 'font-aa.woff2'), 'FONT', 2);
    put(path.join(b, 'chunks', 'shared-1.js'), 'SHARED', 1);
    put(path.join(b, 'chunks', 'new-77.js'), 'NEW CHUNK', 1);
    const lines = [];
    const r = carryStatic({ from: a, to: b, now, log: (t) => lines.push(t) });
    assert.equal(read(path.join(b, 'chunks', 'old-9f3a.js')), 'OLD CHUNK', 'a chunk only the old build had is in the new copy (today it answers 404)');
    assert.equal(read(path.join(b, 'media', 'font-aa.woff2')), 'FONT', 'in its own subfolder too');
    assert.equal(read(path.join(b, 'chunks', 'new-77.js')), 'NEW CHUNK', "the new build's own chunk is still there");
    assert.equal(r.carried, 2, 'two files carried');
    assert.equal(r.present, 1, 'the shared one was already there');
    assert.match(lines.join('\n'), /carried 2 file\(s\), 0\.0 MB/, 'the log says how many files and MB were carried');
  }
  // 2. 48 hours: the file's own age decides
  {
    const { a, b } = pair('age');
    put(path.join(a, 'chunks', 'fresh.js'), 'FRESH', 47);
    put(path.join(a, 'chunks', 'stale.js'), 'STALE', 49);
    const r = carryStatic({ from: a, to: b, now });
    assert.equal(read(path.join(b, 'chunks', 'fresh.js')), 'FRESH', 'a file 47 h old is carried');
    assert.equal(read(path.join(b, 'chunks', 'stale.js')), null, 'a file 49 h old is not');
    assert.equal(r.tooOld, 1);
  }
  // 3. a clash is never overwritten
  {
    const { a, b } = pair('clash');
    put(path.join(a, 'chunks', 'same-name.js'), 'OLD BYTES', 2);
    put(path.join(b, 'chunks', 'same-name.js'), 'NEW BYTES', 1);
    carryStatic({ from: a, to: b, now });
    assert.equal(read(path.join(b, 'chunks', 'same-name.js')), 'NEW BYTES', 'the new copy keeps its own bytes');
  }
  // 4. a copy that fails never throws, and the others are carried: a FILE where the folder should be
  {
    const { a, b } = pair('fail');
    put(path.join(a, 'chunks', 'blocked.js'), 'BLOCKED', 2);
    put(path.join(a, 'media', 'ok.woff2'), 'OK', 2);
    fs.writeFileSync(path.join(b, 'chunks'), 'a file where the folder chunks should be');
    const lines = [];
    let r;
    assert.doesNotThrow(() => { r = carryStatic({ from: a, to: b, now, log: (t) => lines.push(t) }); }, 'a failed copy does not throw');
    assert.equal(read(path.join(b, 'media', 'ok.woff2')), 'OK', 'the other file is still carried');
    assert.equal(r.failed, 1, 'one failure counted');
    assert.match(lines.join('\n'), /blocked\.js not carried/, 'and named in the log');
    assert.match(lines.join('\n'), /1 FAILED/, 'the summary line says FAILED');
  }
  // 5. no source, no folders, a log that throws: still no throw
  {
    assert.doesNotThrow(() => carryStatic({ from: path.join(tmp, 'nope'), to: path.join(tmp, 'nope2'), now }), 'a missing source is a no-op');
    assert.doesNotThrow(() => carryStatic({}), 'no folders given is a no-op');
    const { a, b } = pair('badlog');
    put(path.join(a, 'x.js'), 'X', 1);
    assert.doesNotThrow(() => carryStatic({ from: a, to: b, now, log: () => { throw new Error('log broke'); } }), 'even a log that throws does not stop it');
  }
  // 6. the size cap: newest first, the rest named
  {
    const { a, b } = pair('cap');
    put(path.join(a, 'new.js'), 'N'.repeat(100), 1);
    put(path.join(a, 'mid.js'), 'M'.repeat(100), 5);
    put(path.join(a, 'old.js'), 'O'.repeat(100), 10);
    const lines = [];
    const r = carryStatic({ from: a, to: b, now, maxBytes: 250, log: (t) => lines.push(t) });
    assert.ok(read(path.join(b, 'new.js')) && read(path.join(b, 'mid.js')) && !read(path.join(b, 'old.js')), 'the two newest fit under 250 bytes, the oldest is left');
    assert.equal(r.left, 1);
    assert.match(lines.join('\n'), /1 left for the \d+ MB limit/, 'the limit is named in the log');
  }
  // 7. nothing deleted or changed anywhere else
  {
    const { a, b, root } = pair('safe');
    put(path.join(a, 'chunks', 'c.js'), 'C', 2);
    put(path.join(b, 'chunks', 'keep.js'), 'KEEP', 1);
    put(path.join(root, 'site', 'package.json'), '{"name":"site"}', 3);
    put(path.join(root, 'site-b', '.next', 'BUILD_ID'), 'abc', 1);
    put(path.join(root, 'site-b', 'package.json'), '{"name":"site-b"}', 3);
    const before = { a: snapshot(a), root: snapshot(path.join(root, 'site')), other: snapshot(path.join(root, 'site-b')) };
    carryStatic({ from: a, to: b, now });
    assert.deepEqual(snapshot(a), before.a, 'the serving copy .next/static is exactly as it was');
    assert.deepEqual(snapshot(path.join(root, 'site')), before.root, 'the serving copy as a whole is exactly as it was');
    const after = snapshot(path.join(root, 'site-b'));
    for (const key of Object.keys(before.other)) assert.equal(after[key], before.other[key], `${key} in the new copy is unchanged`);
    assert.ok(Object.keys(after).length === Object.keys(before.other).length + 1, 'exactly one file was added to the new copy');
  }
  // 8. a chain A to B to C: the original time is kept, so a piece expires 48 h after ITS build
  {
    const A = pair('chain1');
    const B = pair('chain2');
    const C = pair('chain3');
    put(path.join(A.a, 'chunks', 'piece.js'), 'PIECE', 47); // built 47 h ago
    carryStatic({ from: A.a, to: B.a, now });
    assert.equal(read(path.join(B.a, 'chunks', 'piece.js')), 'PIECE', 'carried A to B at 47 h');
    const keptAge = (now - fs.statSync(path.join(B.a, 'chunks', 'piece.js')).mtimeMs) / HOUR;
    assert.ok(Math.abs(keptAge - 47) < 0.01, `the carried file keeps its own time (${keptAge.toFixed(2)} h old, not 0)`);
    carryStatic({ from: B.a, to: C.a, now: now + 2 * HOUR }); // two hours later it is 49 h since the build
    assert.equal(read(path.join(C.a, 'chunks', 'piece.js')), null, 'two hours later (49 h since its build) it is not carried again');
  }
  // 9. PLANT: the module with the time-restore line cut must fail the chain test
  if (!process.env.CHECK_CARRY_MODULE) {
    const source = fs.readFileSync(real, 'utf8');
    // (Windows' copy already keeps the time; the plant makes the time "now", as a platform whose copy stamps the copy would)
    const cut = source.replace('new Date(file.atimeMs), new Date(file.mtimeMs)', 'new Date(now), new Date(now)');
    assert.notEqual(cut, source, 'the plant changed the restored time');
    const plantFile = path.join(tmp, 'plant-carry-static.cjs');
    fs.writeFileSync(plantFile, cut);
    const planted = require(plantFile);
    const A = pair('plant1');
    const B = pair('plant2');
    const C = pair('plant3');
    put(path.join(A.a, 'chunks', 'piece.js'), 'PIECE', 47);
    planted.carryStatic({ from: A.a, to: B.a, now });
    planted.carryStatic({ from: B.a, to: C.a, now: now + 2 * HOUR });
    assert.equal(read(path.join(C.a, 'chunks', 'piece.js')), 'PIECE', 'PLANT: with the time stamped now instead of restored the piece is carried for ever (the chain test above would fail)');
  }
  console.log('ok: old pieces reach the new copy before the switch (today they 404); 48 h by the file\'s own time; a clash never overwritten; a failed copy never stops the rest; the cap keeps the newest; nothing deleted or changed elsewhere; a chain expires; the plant (time not restored) is caught; the log line counts files and MB');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
