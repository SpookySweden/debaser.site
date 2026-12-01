/*
 * The phone's picture slots show Luke's drawing the day it is on disk (SPEC-android-app.md; the coordinator, 2026-12-01:
 * the slots were not in next.config.ts's ART_WATCHED, so `artOnDisk` stayed false and a drawing would never have shown).
 * Run from the project root:
 *   npx tsc next.config.ts app/lib/phone/destinations.ts app/lib/ui/art/on-disk.ts --outDir Temp/phone-art --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *   node Temp/check-phone-art.cjs
 *
 * What it holds, with the build's own list (next.config.ts) worked out in an empty folder, never in the real assets/:
 *   1. a file placed at assets/phone/tile-<key>.png makes `artOnDisk` true for that tile, for EVERY place HOME draws a
 *      tile for (DESTINATIONS), so a new place is caught the day it is added to the list and not to next.config.ts;
 *   2. the same for the DESKTOP ONLY card's picture and NOW PLAYING's cover;
 *   3. with nothing placed, every phone slot is false (no drawing claimed that is not there);
 *   4. PhoneArtSlot and PhoneHome still build the tile's path the way this check does.
 * No artwork is made: the placed files are empty and live in a folder made for the run, removed after.
 */
const assert = require('node:assert/strict');
const { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'Temp', 'phone-art');
const { DESTINATIONS } = require(path.join(OUT, 'app', 'lib', 'phone', 'destinations.js'));

const tile = (key) => `/assets/phone/tile-${key}.png`;
const OTHERS = ['/assets/phone/desktop-only.png', '/assets/phone/now-playing.png'];
const SLOTS = [...DESTINATIONS.map((place) => tile(place.key)), ...OTHERS];

/** The build's ART_ON_DISK and a fresh `artOnDisk`, as if built in a folder holding exactly `placed`. */
function buildWith(placed) {
  const dir = mkdtempSync(path.join(tmpdir(), 'phone-art-'));
  try {
    for (const file of placed) {
      mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      writeFileSync(path.join(dir, file), '');
    }
    process.chdir(dir);
    const configPath = path.join(OUT, 'next.config.js');
    delete require.cache[require.resolve(configPath)];
    const config = require(configPath).default;
    const onDiskPath = path.join(OUT, 'app', 'lib', 'ui', 'art', 'on-disk.js');
    delete require.cache[require.resolve(onDiskPath)];
    process.env.ART_ON_DISK = config.env.ART_ON_DISK;
    process.env.ART_NOT_ON_DISK = config.env.ART_NOT_ON_DISK;
    return require(onDiskPath);
  } finally {
    process.chdir(ROOT);
    rmSync(dir, { recursive: true, force: true });
  }
}

const failures = [];
const test = (name, fn) => {
  try {
    fn();
    console.log(`ok    ${name}`);
  } catch (error) {
    failures.push(name);
    console.log(`FAIL  ${name}\n      ${String(error.message).split('\n')[0]}`);
  }
};

test(`HOME's ${DESTINATIONS.length} tiles: a file placed at assets/phone/tile-<key>.png makes artOnDisk true for it`, () => {
  const { artOnDisk } = buildWith(DESTINATIONS.map((place) => tile(place.key)));
  const missed = DESTINATIONS.filter((place) => !artOnDisk(tile(place.key))).map((place) => place.key);
  assert.deepEqual(missed, [], `not watched by next.config.ts: ${missed.join(', ')}`);
});

test('the DESKTOP ONLY card and NOW PLAYING: a placed file makes artOnDisk true', () => {
  const { artOnDisk } = buildWith(OTHERS);
  const missed = OTHERS.filter((src) => !artOnDisk(src));
  assert.deepEqual(missed, [], `not watched: ${missed.join(', ')}`);
});

test('with nothing placed, no phone slot claims a drawing (and each is listed as not drawn)', () => {
  const { artOnDisk, artNotDrawn } = buildWith([]);
  assert.deepEqual(SLOTS.filter((src) => artOnDisk(src)), []);
  assert.deepEqual(SLOTS.filter((src) => !artNotDrawn(src)), []);
});

test("PhoneArtSlot's tileArt and PhoneHome build the tile's path as this check does", () => {
  const slot = readFileSync(path.join(ROOT, 'app', 'components', 'phone', 'PhoneArtSlot.tsx'), 'utf8');
  assert.match(slot, /tileArt = \(key: string\): string => `\/assets\/phone\/tile-\$\{key\}\.png`/);
  const home = readFileSync(path.join(ROOT, 'app', 'components', 'phone', 'PhoneHome.tsx'), 'utf8');
  assert.match(home, /<PhoneArtSlot src=\{tileArt\(place\.key\)\}/);
});

if (failures.length > 0) {
  console.log(`\ncheck-phone-art: ${failures.length} failed`);
  process.exit(1);
}
console.log('\ncheck-phone-art: all passed');
