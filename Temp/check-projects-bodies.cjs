/*
 * The projects shelves' bodies, rendered (R1130-71 step 10a), run from the root:
 *   npx tsc app/components/projects/ProjectsIndexBody.tsx app/components/projects/DebaserProjectBody.tsx app/components/projects/ConceptsBody.tsx app/components/projects/NotesBody.tsx app/components/projects/LinksBody.tsx --rootDir app --outDir Temp/projects-bodies-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-projects-bodies.cjs
 *
 * The desktop pages /projects, /projects/debaser, /concepts, /notes and /links and their phone screens under /m draw the
 * same body (app/components/projects/*Body.tsx), so this is what both show: the projects map drawn from
 * ARCHIVE_PROJECTS, the project's five shelves with their counts, the concept sheets and REQUESTS, every note's title and
 * its link to its page, the archive's links and the outbound ones. The pages' own windows (and that their HTML did not
 * change when the bodies moved out) are scripts/drive-phone-reading.cjs's.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = path.join(__dirname, 'projects-bodies-render');

function stub(file, exports) {
  const resolved = require.resolve(path.join(OUT, file));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}
// A concept sheet's comment key asks the forum how many comments it has; closed, that is all it asks.
stub('components/ForumProvider.js', { useForum: () => ({ commentCountForAnchor: () => 0 }) });

const { ARCHIVE_PROJECTS, PROJECT_SECTIONS } = require('./projects-bodies-render/lib/projects/debaser.js');
const { PROJECT_NOTES } = require('./projects-bodies-render/lib/projects/notes.js');
const { ARCHIVE_LINKS, OUTBOUND_LINKS } = require('./projects-bodies-render/lib/projects/links.js');
const { CONCEPT_SHEETS } = require('./projects-bodies-render/lib/concepts/sheets.js');
// Each required by name: check-structure counts a component as rendered from a plain require of it.
const BODIES = {
  ProjectsIndexBody: require('./projects-bodies-render/components/projects/ProjectsIndexBody.js').default,
  DebaserProjectBody: require('./projects-bodies-render/components/projects/DebaserProjectBody.js').default,
  ConceptsBody: require('./projects-bodies-render/components/projects/ConceptsBody.js').default,
  NotesBody: require('./projects-bodies-render/components/projects/NotesBody.js').default,
  LinksBody: require('./projects-bodies-render/components/projects/LinksBody.js').default,
};
const body = (name) => renderToStaticMarkup(React.createElement(BODIES[name]));
const has = (html, href) => html.includes(`href="${href}"`);
const decoded = (html) => html.replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"');

let passed = 0;
function ok(name, fn) {
  fn();
  passed += 1;
  console.log(`ok   ${name}`);
}

ok('PROJECTS: the map lists every project of ARCHIVE_PROJECTS by its own link, and no shelf strip', () => {
  const html = body('ProjectsIndexBody');
  assert.ok(ARCHIVE_PROJECTS.length >= 1);
  for (const project of ARCHIVE_PROJECTS) assert.ok(has(html, project.href), `${project.href} missing`);
  assert.match(html, /THE PROJECTS/);
  assert.ok(!has(html, '/notes'), 'the index offers no shelf of a project not chosen yet');
});

ok('the DEBASER project: its five shelves, each a link to its page', () => {
  const html = body('DebaserProjectBody');
  assert.equal(PROJECT_SECTIONS.length, 5);
  for (const section of PROJECT_SECTIONS) {
    assert.ok(has(html, section.href.replace(/&/g, '&amp;')), `${section.label}: ${section.href} missing`);
    assert.ok(decoded(html).includes(section.label), `${section.label} not named`);
  }
  assert.match(html, new RegExp(`${PROJECT_NOTES.length} NOTES`), 'NOTES says how many');
  assert.match(html, new RegExp(`${ARCHIVE_LINKS.length + OUTBOUND_LINKS.length} LINKS`), 'LINKS says how many');
});

ok('CONCEPTS: the SHEET INDEX names every sheet, and REQUESTS is there', () => {
  const html = decoded(body('ConceptsBody'));
  assert.match(html, /SHEET INDEX:/);
  assert.match(html, /REQUESTS/);
  assert.ok(CONCEPT_SHEETS.length >= 1);
  for (const sheet of CONCEPT_SHEETS) assert.ok(html.includes(sheet.title), `${sheet.title} missing`);
});

ok('NOTES: every note is a closed <details> with its title, and its link to its page when it has one', () => {
  const html = decoded(body('NotesBody'));
  const details = html.match(/<details\b[^>]*>/g) ?? [];
  assert.equal(details.length, PROJECT_NOTES.length);
  assert.ok(details.every((tag) => !/\bopen\b/.test(tag)), 'all closed');
  for (const note of PROJECT_NOTES) {
    assert.ok(html.includes(note.title), `${note.title} missing`);
    if (note.href !== undefined) assert.ok(has(html, note.href), `${note.title}: ${note.href} missing`);
  }
});

ok('LINKS: every archive page and every outbound link', () => {
  const html = body('LinksBody');
  assert.match(html, /THE ARCHIVE/);
  for (const link of [...ARCHIVE_LINKS, ...OUTBOUND_LINKS]) assert.ok(has(html, link.href.replace(/&/g, '&amp;')), `${link.href} missing`);
});

console.log(`\ncheck-projects-bodies: ${passed} passed`);
