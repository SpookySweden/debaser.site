/*
 * The site's one player: what NEXT and back go to, offline:
 *   npx tsc app/lib/watch/up-next-bar.ts --outDir Temp/out-player-beside --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - everywhere but where a list is kept to (MEDIA on the phone), exactly what they always were: the shelf's own, round and round
 * - in a list kept to, the one the end of a song goes on to, and nothing past either end
 * - only the phone's MEDIA asks for a list to be kept to
 */
const assert = require('node:assert/strict');
const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const OUT = join(__dirname, '..', 'Temp', 'out-player-beside', 'lib');
const { barEnd, besideOnShelf } = require(join(OUT, 'watch', 'up-next-bar.js'));
const { nextIndex, previousIndex } = require(join(OUT, 'audio', 'format.js'));

const shelf = ['a', 'b', 'c', 'd', 'e'];
for (const length of [0, 1, 2, 5]) for (let at = 0; at < Math.max(1, length); at += 1) {
  const some = shelf.slice(0, length);
  assert.equal(besideOnShelf(some, at, null, 1), nextIndex(at, length), 'no list kept to: NEXT as ever');
  assert.equal(besideOnShelf(some, at, null, -1), previousIndex(at, length), 'no list kept to: back as ever');
}
const list = ['d', 'b', 'e'];
assert.deepEqual([3, 1, 4].map((at) => besideOnShelf(shelf, at, list, 1)), [1, 4, 4], 'NEXT by the list, and at its end it stays');
assert.deepEqual([3, 1, 4].map((at) => besideOnShelf(shelf, at, list, -1)), [3, 3, 1], 'back by the list, and at its start it stays');
for (const at of [3, 1]) assert.deepEqual(barEnd({ shelf, at, list, radio: false }), { do: 'walk', to: besideOnShelf(shelf, at, list, 1) }, 'the end of a song and NEXT: the same one');
assert.equal(besideOnShelf(shelf, 0, list, 1), 1, 'a song that is not in the list: as ever');

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((each) => (each.isDirectory() ? files(join(dir, each.name)) : /\.tsx?$/.test(each.name) ? [join(dir, each.name)] : []));
const asks = files(join(__dirname, '..', 'app', 'components')).filter((file) => /playList\([^()]*(?:\([^()]*\)[^()]*)*,[^,()]*,[^()]*\)/.test(readFileSync(file, 'utf8')) && !file.endsWith('MusicPlayerProvider.tsx'));
assert.deepEqual(asks.map((file) => file.split(/[\\/]/).at(-1)), ['hear.ts'], 'who keeps to a list');
console.log('ok: NEXT and back in the one player');
