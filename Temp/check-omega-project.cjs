/*
 * CYCLICAL OMEGA's project (Luke, 2026-12-24: "i need these added to a playlist on the website for me to view as referance,
 * in a new project for cyclical omega"), run from the root:
 *   npx tsc app/lib/projects/debaser.ts app/lib/projects/omega.ts app/lib/watch/links.ts app/lib/project-space/rules.ts app/components/projects/OmegaProjectBody.tsx app/components/projects/OmegaReferenceBody.tsx app/components/projects/OmegaLinksBody.tsx --rootDir app --outDir Temp/omega-project-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-omega-project.cjs
 *
 *   1. PROJECTS lists DEBASER, then CYCLICAL OMEGA with its line, then BEDROCK HORIZONS;
 *   2. the four videos, in order, each with its title, maker, length and what to look at, each a video the queue takes,
 *      and each ONE LINE of the data file (adding a video is one line);
 *   3. the reading link;
 *   4. its pages exist, and no member's project can take its address;
 *   5. the pages' bodies drawn: the shelves, every video's words, PLAY ALL and each PLAY, the link.
 *
 * PLAY ALL in a real browser is scripts/drive-omega-project.cjs's.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const { ARCHIVE_PROJECTS, CYCLICAL_OMEGA_PROJECT } = require('./omega-project-out/lib/projects/debaser.js');
const { OMEGA_LINKS, OMEGA_VIDEOS, videoLink } = require('./omega-project-out/lib/projects/omega.js');
const { queueRefusal, youtubeIdOf } = require('./omega-project-out/lib/watch/links.js');
const { RESERVED_ADDRESSES, isProjectAddress, projectAddress } = require('./omega-project-out/lib/project-space/rules.js');

// 1. The row.
assert.deepEqual(ARCHIVE_PROJECTS.map((project) => project.id), ['debaser', 'cyclical-omega', 'bedrock-horizons']);
assert.equal(CYCLICAL_OMEGA_PROJECT.title, 'CYCLICAL OMEGA');
assert.equal(CYCLICAL_OMEGA_PROJECT.summary, 'The universe behind the site. What we look at while we build it.');
assert.equal(CYCLICAL_OMEGA_PROJECT.href, '/projects/cyclical-omega');

// 2. The videos.
assert.deepEqual(OMEGA_VIDEOS.map((video) => video.id), ['rENyyRwxpHo', '8Are9dDbW24', '17jymDn0W6U', '08LBltePDZw']);
assert.deepEqual(OMEGA_VIDEOS.map((video) => video.title), ['Laniakea: Our home supercluster', 'Universe Size Comparison | Cosmic Eye', 'The Known Universe', 'A Flight Through the Universe']);
assert.deepEqual(OMEGA_VIDEOS.map((video) => video.maker), ['nature video', 'Scientificus', 'American Museum of Natural History', 'Sloan Digital Sky Survey / Berkeley Lab']);
assert.deepEqual(OMEGA_VIDEOS.map((video) => video.seconds), [251, 180, 391, 110]);
const source = fs.readFileSync(path.join(__dirname, '..', 'app', 'lib', 'projects', 'omega.ts'), 'utf8').split('\n');
for (const video of OMEGA_VIDEOS) {
  assert.ok(video.look.length > 20, `${video.id}: says what to look at`);
  const lines = source.filter((line) => line.includes(video.id));
  assert.equal(lines.length, 1, `${video.id} is written once`);
  for (const part of [video.maker, video.title, String(video.seconds), video.look.slice(0, 20)]) assert.ok(lines[0].includes(part), `${video.id}: ${part} is on its one line`);
  const link = videoLink(video);
  assert.equal(youtubeIdOf(link), video.id);
  assert.equal(link.title, video.title, 'the queue shows its name, not its id');
  assert.equal(queueRefusal(link), null, 'the queue takes it');
}

// 3. The link.
assert.deepEqual(OMEGA_LINKS.map((link) => link.href), ['https://nalum.itch.io/sceal-na-cruinne/devlog/1884651/scal-na-cruinne-one-zoom-from-the-web-of-galaxies-to-the-village']);

// 4. The pages and the address.
for (const page of ['', '/reference', '/links']) assert.ok(fs.existsSync(path.join(__dirname, '..', 'app', 'projects', 'cyclical-omega', ...page.split('/'), 'page.tsx')), `/projects/cyclical-omega${page} has a page`);
assert.ok(RESERVED_ADDRESSES.includes('cyclical-omega'));
assert.equal(projectAddress('Cyclical Omega', () => false), 'cyclical-omega-2');
assert.equal(isProjectAddress('cyclical-omega'), false);

// 5. Drawn.
// Each required by name: check-structure counts a component as rendered from a plain require of it.
const OmegaProjectBody = require('./omega-project-out/components/projects/OmegaProjectBody.js').default;
const OmegaReferenceBody = require('./omega-project-out/components/projects/OmegaReferenceBody.js').default;
const OmegaLinksBody = require('./omega-project-out/components/projects/OmegaLinksBody.js').default;
const OmegaSectionNav = require('./omega-project-out/components/projects/OmegaSectionNav.js').default;
const draw = (type, props) => renderToStaticMarkup(React.createElement(type, props));
const strip = draw(OmegaSectionNav, { current: 'links' });
assert.match(strip, /href="\/projects\/cyclical-omega\/reference"/);
assert.doesNotMatch(strip, /href="\/projects\/cyclical-omega\/links"/, 'the shelf you are on is marked, not linked');
const home = draw(OmegaProjectBody);
assert.match(home, /href="\/projects\/cyclical-omega\/reference"/);
assert.match(home, /href="\/projects\/cyclical-omega\/links"/);
assert.match(home, /4 VIDEOS/);
assert.match(home, /1 LINK\b/);
const reference = draw(OmegaReferenceBody);
for (const video of OMEGA_VIDEOS) assert.ok(reference.includes(video.maker), `${video.maker} is shown`);
for (const length of ['4:11', '3:00', '6:31', '1:50']) assert.ok(reference.includes(length), `${length} is shown`);
assert.match(reference, /\[ ▶ PLAY ALL \]/);
assert.equal((reference.match(/\[ ▶ PLAY \]/g) ?? []).length, 4, 'one PLAY a video');
const links = draw(OmegaLinksBody);
assert.ok(links.includes(OMEGA_LINKS[0].href) && links.includes('noopener'));

console.log('ok check-omega-project: the row, the four videos and their one line each, the link, the pages and what they draw');
