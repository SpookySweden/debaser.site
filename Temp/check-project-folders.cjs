/*
 * A project owns top folders of the MP3 archive (SPEC-vanity.md, "Project folders"), and VANITY's FOR YOU offers it like an artist. From the root:
 *   npx tsc app/lib/projects/folders.ts app/lib/audio/for-you.ts app/lib/audio/vanity.ts --rootDir app --outDir Temp/project-folders-out --module commonjs --target es2022 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-project-folders.cjs
 *
 *   1. whose a folder is: by its first name, whatever its capitals; a folder inside it too; never a name that only begins the same;
 *   2. no folder is in two projects, and every project named is one the site has;
 *   3. the pick: a project's songs scored together, the best row's rules kept (no barred song, nobody's pick without a play);
 *   4. by where a song is FILED, never by who posted it or whom it credits; 5. without the list, FOR YOU is as it was.
 */
const assert = require('node:assert/strict');
const { PROJECT_FOLDERS, projectOfFolder } = require('./project-folders-out/lib/projects/folders.js');
const { ARCHIVE_PROJECTS, DEBASER_PROJECT } = require('./project-folders-out/lib/projects/debaser.js');
const { forYou, isEmpty } = require('./project-folders-out/lib/audio/for-you.js');
const { vanitySongs } = require('./project-folders-out/lib/audio/vanity.js');

// 1.
for (const path of ['HEXHAM', 'hexham', 'HEXHAM/GRIDLOCK', ' Hexham / GRIDLOCK / SIDE B', '/HEXHAM/']) assert.equal(projectOfFolder(path), DEBASER_PROJECT, path);
for (const path of ['HEXHAM TWO', 'GRIDLOCK/HEXHAM', 'WU TANG', '', '/', null, undefined]) assert.equal(projectOfFolder(path), null, String(path));
// 2.
const names = PROJECT_FOLDERS.flatMap((each) => each.folders.map((name) => name.toUpperCase()));
assert.equal(new Set(names).size, names.length, 'a folder is in one project at most');
assert.ok(names.every((name) => name !== '' && !name.includes('/')), 'top folders only');
assert.ok(PROJECT_FOLDERS.every((each) => ARCHIVE_PROJECTS.includes(each.project)));

// 3.
const track = (id, folderPath, credit = 'SOMEBODY') => ({ id, src: `/a/${id}.mp3`, title: id, credit, folderPath });
const shelf = [track('one', 'HEXHAM/GRIDLOCK'), track('two', 'hexham'), track('barred', 'HEXHAM'), track('wu', 'WU TANG'), track('loose', null, 'HEXHAM')];
const filed = [{ track: track('posted', null), poster: 'HEXHAM' }];
const plays = new Map([['/a/one.mp3', 4], ['/a/two.mp3', 3], ['/a/barred.mp3', 90], ['/a/wu.mp3', 5], ['/a/loose.mp3', 50], ['/a/posted.mp3', 60]]);
const songs = vanitySongs(shelf, filed, plays, () => null);
const ask = (more = {}) => forYou({ songs, rows: [{ personId: 'friend', closeness: 2, reason: 'messages', src: '/a/two.mp3', plays: 3 }], mine: new Map(), barred: new Set(['/a/barred.mp3']), selfId: 'me', projectOf: projectOfFolder, ...more });
const picks = ask();
assert.deepEqual(picks.projects.map((pick) => [pick.key, pick.name, pick.songs.map((song) => song.track.id)]), [['debaser', 'DEBASER PROJECT', ['one', 'two']]]);
assert.deepEqual(picks.projects[0].faces, [{ personId: 'friend', plays: 3 }]);
assert.equal(picks.projects[0].why, 'PLAYED BY SOMEONE YOU MESSAGE');
assert.ok(Math.abs(picks.projects[0].score - (6 + 0.7)) < 1e-9, 'its songs scored together');
// 4. The credit and the poster's name both say HEXHAM there, and neither song is the project's: the ARTISTS row has them.
assert.ok(picks.artists.find((pick) => pick.key === 'HEXHAM').songs.some((song) => song.track.id === 'posted'));
// Nobody played anything of it: not offered.
assert.equal(ask({ rows: [], songs: songs.map((song) => ({ ...song, plays: 0 })) }).projects.length, 0);
assert.equal(isEmpty({ ...picks, songs: [], artists: [], albums: [], onRepeat: [], orbits: [] }), false, 'a project alone is something to show');
// 5.
const before = ask({ projectOf: undefined });
assert.deepEqual(before.projects, []);
for (const row of ['songs', 'artists', 'albums', 'onRepeat', 'orbits', 'pool']) assert.deepEqual(before[row], picks[row], row);
console.log('check-project-folders: whose a folder is, one project each, the pick, filed not credited, and the rest as it was');
