/*
 * The catalogue (REUSE-FIRST, Luke 2026-11-30; scripts/catalogue.cjs, docs/catalogue/README.md). Run from the root:
 *   node Temp/check-catalogue.cjs
 * Offline: no search service is asked. Holds what the catalogue promises:
 * - `find` answers from both halves: what DEBASER already has (inside) and what was found outside;
 * - the inside half covers the shared pieces, every file it names exists, and Luke's own example (sound made in several
 *   places) shows as shared;
 * - licences: permissive ones pass, copyleft or unclear ones can't be marked in use without Luke's OK;
 * - no artwork entry can be added (the asset rule);
 * - `look` refuses anything that looks like a key.
 */
const assert = require('node:assert/strict');
const { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');

const ROOT = join(__dirname, '..');
const SCRIPT = join(ROOT, 'scripts', 'catalogue.cjs');
const load = (home) => {
  delete require.cache[require.resolve(SCRIPT)];
  if (home) process.env.CATALOGUE_HOME = home;
  else delete process.env.CATALOGUE_HOME;
  return require(SCRIPT);
};

// 1. The real catalogue is well-formed and has both halves.
let cat = load();
assert.deepEqual(cat.problems(), [], 'the committed catalogue has problems: npm run catalogue -- check');
const inside = require('node:fs').readdirSync(join(ROOT, 'docs', 'catalogue', 'inside'));
for (const id of ['web-audio', 'music-player', 'windows', 'realtime-presence', 'accounts-permissions', 'storage-uploads', 'data-source-switch', 'media-adapters', 'books-reader']) {
  assert.ok(inside.includes(`${id}.json`), `inside half is missing ${id} (run npm run catalogue -- seed)`);
}
for (const name of inside) {
  const entry = require(join(ROOT, 'docs', 'catalogue', 'inside', name));
  assert.ok(entry.files.length > 0, `${name} names no files`);
  for (const f of entry.files) assert.ok(existsSync(join(ROOT, f.path)), `${name} names ${f.path}, which is gone (re-seed)`);
}
const audio = require(join(ROOT, 'docs', 'catalogue', 'inside', 'web-audio.json'));
assert.ok(audio.areas.length >= 3, 'Web Audio should show as made in several areas (Luke\'s example)');

// 2. find answers from both halves.
const books = cat.find('epub reader books');
const [insidePart, rest] = books.split('FOUND BEFORE');
assert.match(insidePart, /ALREADY IN DEBASER[\s\S]*books-reader:/, 'find did not return the inside books-reader entry');
assert.match(rest.split('FILES')[0], /foliate-js:/, 'find did not return the outside foliate-js entry');
assert.match(cat.find('standard ebooks'), /FOUND BEFORE[\s\S]*standard-ebooks:/, 'find did not return the Standard Ebooks entry');
assert.match(cat.find('audio sound'), /ALREADY IN DEBASER[\s\S]*web-audio:/, 'find did not return web-audio');

// 3. Licences.
assert.equal(cat.licenceClass('MIT'), 'permissive');
assert.equal(cat.licenceClass('Apache-2.0'), 'permissive');
assert.equal(cat.licenceClass('CC0-1.0'), 'permissive');
assert.equal(cat.licenceClass('GPL-3.0'), 'ask');
assert.equal(cat.licenceClass('AGPL-3.0-only'), 'ask');
assert.equal(cat.licenceClass('LGPL-2.1'), 'ask');
assert.equal(cat.licenceClass('unknown'), 'ask');
assert.equal(cat.licenceClass(''), 'ask');
assert.equal(cat.licenceClass('MIT OR GPL-3.0'), 'permissive');
assert.equal(cat.licenceClass('(MIT AND GPL-3.0)'), 'ask');
assert.equal(cat.licenceClass('n/a'), 'n/a');
assert.equal(cat.licenceClass('(MIT OR Apache-2.0) AND GPL-3.0'), 'ask');

// 4. The rules hold on entries written into a scratch catalogue.
const home = mkdtempSync(join(tmpdir(), 'catalogue-check-'));
try {
  mkdirSync(join(home, 'outside'), { recursive: true });
  const put = (entry) => writeFileSync(join(home, 'outside', `${entry.id}.json`), JSON.stringify(entry));
  const base = { kind: 'library', url: 'https://example.org', what: 'parses things', status: 'integrated', checked: '2026-11-30' };
  put({ ...base, id: 'gpl-thing', name: 'gpl thing', licence: 'GPL-3.0', licenceClass: 'ask' });
  put({ ...base, id: 'gpl-okd', name: 'gpl okd', licence: 'GPL-3.0', licenceClass: 'ask', lukeOk: 'LUKE, 2026-11-30: "yes"' });
  put({ ...base, id: 'mit-thing', name: 'mit thing', licence: 'MIT', licenceClass: 'permissive' });
  put({ ...base, id: 'lying-class', name: 'lying', licence: 'AGPL-3.0', licenceClass: 'permissive', status: 'candidate' });
  put({ ...base, id: 'icons', name: 'Nice icon pack', licence: 'MIT', licenceClass: 'permissive', status: 'candidate' });
  put({ ...base, id: 'lucide', name: 'Lucide', what: 'beautiful SVG icons for React', licence: 'ISC', licenceClass: 'permissive', status: 'candidate' });
  put({ ...base, id: 'fake-seeded', name: 'sneaky', licence: 'GPL-3.0', licenceClass: 'ask', seeded: 'x' });
  put({ ...base, id: 'na-library', name: 'na', licence: 'n/a', licenceClass: 'n/a' });
  put({ ...base, id: 'wrong-name', name: 'misfiled', licence: 'MIT', licenceClass: 'permissive', status: 'candidate' });
  writeFileSync(join(home, 'outside', 'misfiled.json'), JSON.stringify({ ...base, id: 'other-id', name: 'x', licence: 'MIT', licenceClass: 'permissive' }));
  cat = load(home);
  const found = cat.problems().join('\n');
  assert.match(found, /gpl-thing\.json: a GPL-3\.0 entry is integrated without Luke's OK/);
  assert.doesNotMatch(found, /gpl-okd\.json/);
  assert.doesNotMatch(found, /mit-thing\.json/);
  assert.match(found, /lying-class\.json: licenceClass must be "ask"/);
  assert.match(found, /icons\.json: artwork never comes in/);
  assert.match(found, /lucide\.json: artwork never comes in/);
  assert.match(found, /fake-seeded\.json: a GPL-3\.0 entry is integrated without Luke's OK/);
  assert.match(found, /na-library\.json: licence n\/a is only for a service/);
  assert.match(found, /misfiled\.json: id must be the file name/);
} finally {
  rmSync(home, { recursive: true, force: true });
  cat = load();
}

// 6. The inside half fills by itself (R1130-22): what the code map says now is what `find` and `show` answer, with no
// `seed` and nothing written into the repository; with no code map in reach, the committed files answer.
const mapDir = mkdtempSync(join(tmpdir(), 'catalogue-map-'));
try {
  const booksFile = join(ROOT, 'docs', 'catalogue', 'inside', 'books-reader.json');
  const committed = readFileSync(booksFile, 'utf8');
  const path = JSON.parse(committed).files[0].path;
  writeFileSync(join(mapDir, 'x.json'), JSON.stringify({ path, hash: 'x', at: new Date().toISOString(), summary: 'Zyzzyva is what this file is for.' }));
  process.env.CATALOGUE_CODE_MAP = mapDir;
  assert.match(cat.show('books-reader'), /Zyzzyva is what this file is for/, "show did not take the code map's newer words");
  assert.match(cat.find('zyzzyva').split('FOUND BEFORE')[0], /books-reader:/, "find did not search the code map's newer words");
  assert.equal(readFileSync(booksFile, 'utf8'), committed, 'reading the catalogue wrote into the repository');
  process.env.CATALOGUE_CODE_MAP = join(mapDir, 'not-there');
  assert.deepEqual(JSON.parse(cat.show('books-reader')), JSON.parse(committed), 'with no code map the committed entry should answer');
} finally {
  delete process.env.CATALOGUE_CODE_MAP;
  rmSync(mapDir, { recursive: true, force: true });
}

// 5. Only words go out.
assert.throws(() => cat.safeWords('ghp_abcdefghijklmnopqrstuvwxyz0123456789'), /key/);
assert.throws(() => cat.safeWords('AIzaSyD-0123456789abcdefghijklmnopqrstu'), /key/);
assert.throws(() => cat.safeWords(''), /1-120/);
assert.equal(cat.safeWords('  opds parser '), 'opds parser');

console.log('check-catalogue: OK');
