/*
 * Members' projects, the components drawn (server render, no effects run; the pages themselves are driven by
 * scripts/drive-project-space.cjs):
 *   npx tsc app/components/project-space/MemberProjects.tsx app/components/project-space/ProjectBody.tsx app/components/project-space/ProjectForm.tsx --rootDir app --outDir Temp/project-space-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-project-space-render.cjs
 *
 * The NEW PROJECT key is only for somebody signed in; a new project's form starts PRIVATE and offers only the shelves
 * that are built; a shelf offers its ADD key only to somebody who may write; a name wears its ink.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = path.join(__dirname, 'project-space-render');

let user = null;
function stub(resolved, exports) {
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}
stub(require.resolve(path.join(OUT, 'components/AuthProvider.js')), { useAuth: () => ({ user, status: user === null ? 'anonymous' : 'signed-in' }) });
stub(require.resolve(path.join(OUT, 'components/ModerationProvider.js')), {
  useModeration: () => ({ role: { moderator: false, owner: false }, standing: { banned: false }, roleKnown: true }),
});
stub(require.resolve('next/navigation'), { useRouter: () => ({ push: () => {} }) });
stub(require.resolve(path.join(OUT, 'components/CommsProvider.js')), { useComms: () => ({ accounts: [] }) });
stub(require.resolve(path.join(OUT, 'components/MusicPlayerProvider.js')), { useMusicPlayer: () => ({ track: undefined, playing: false, toggle: () => {}, playList: () => {} }) });

const MemberProjects = require('./project-space-render/components/project-space/MemberProjects.js').default;
const ProjectBody = require('./project-space-render/components/project-space/ProjectBody.js').default;
const ProjectForm = require('./project-space-render/components/project-space/ProjectForm.js').default;
const { EMPTY_PROJECT } = require('./project-space-render/components/project-space/ProjectForm.js');
const NotesShelf = require('./project-space-render/components/project-space/NotesShelf.js').default;
const LinksShelf = require('./project-space-render/components/project-space/LinksShelf.js').default;
const ProjectShelfNav = require('./project-space-render/components/project-space/ProjectShelfNav.js').default;
const ProjectName = require('./project-space-render/components/project-space/ProjectName.js').default;
const { CoverSlot } = require('./project-space-render/components/project-space/ProjectName.js');
const ConceptsShelf = require('./project-space-render/components/project-space/ConceptsShelf.js').default;
const GalleryShelf = require('./project-space-render/components/project-space/GalleryShelf.js').default;
const BoardShelf = require('./project-space-render/components/project-space/BoardShelf.js').default;
const TimelineShelf = require('./project-space-render/components/project-space/TimelineShelf.js').default;
const MusicShelf = require('./project-space-render/components/project-space/MusicShelf.js').default;
const PictureForm = require('./project-space-render/components/project-space/PictureForm.js').default;
const PictureKeys = require('./project-space-render/components/project-space/PictureKeys.js').default;
const PeopleShelf = require('./project-space-render/components/project-space/PeopleShelf.js').default;
const { shelfWords } = require('./project-space-render/components/project-space/PeopleShelf.js');
const ChatShelf = require('./project-space-render/components/project-space/chat/ChatShelf.js').default;
const DocShelf = require('./project-space-render/components/project-space/DocShelf.js').default;
const { NAME_COLOURS } = require('./project-space-render/lib/profile/name-colours.js');

const draw = (type, props) => renderToStaticMarkup(React.createElement(type, props));
const none = () => {};
const repository = {};

assert.doesNotMatch(draw(MemberProjects), /NEW PROJECT/, 'a visitor is not offered it');
user = { id: 'u', displayName: 'U' };
assert.match(draw(MemberProjects), /\+ NEW PROJECT/);
assert.match(draw(ProjectBody, { slug: 'glass-comic' }), /OPENING\.\.\./, 'nothing is said about a project before it is read');

const form = draw(ProjectForm, { initial: EMPTY_PROJECT, submit: 'CREATE', submitWhat: 'Makes the project and opens its page.', onSubmit: async () => {}, onCancel: none });
assert.match(form, /aria-pressed="true"[^>]*>\[ (<!-- -->)?PRIVATE/, 'it starts PRIVATE');
assert.match(form, /NOTES/);
assert.match(form, /LINKS/);
assert.match(form, /CONCEPTS/);
assert.match(form, /GALLERY/);
assert.match(form, /PEOPLE/);
assert.match(form, /BOARD/);
assert.match(form, /TIMELINE/);
assert.match(form, /MUSIC/);
assert.match(form, /Choose a cover picture/);
for (const unbuilt of ['CHAT', 'ANIMATE', 'DOCS', 'LORE']) {
  assert.doesNotMatch(form, new RegExp(`\\b${unbuilt}\\b`), `${unbuilt} is not built, so it is not offered`);
}

for (const [shelf, key] of [[NotesShelf, 'ADD A NOTE'], [LinksShelf, 'ADD A LINK'], [ConceptsShelf, 'ADD A SHEET'], [GalleryShelf, 'ADD A PICTURE'], [BoardShelf, 'ADD A CARD'], [TimelineShelf, 'ADD AN EVENT'], [MusicShelf, 'ADD A SONG']]) {
  assert.match(draw(shelf, { repository, projectId: 'p', canEdit: true, onChanged: none }), new RegExp(key));
  assert.doesNotMatch(draw(shelf, { repository, projectId: 'p', canEdit: false, onChanged: none }), new RegExp(key));
}

const columns = draw(BoardShelf, { repository, projectId: 'p', canEdit: false, onChanged: none });
for (const column of ['TO DO', 'DOING', 'DONE']) assert.match(columns, new RegExp(column), `the board has a ${column} column`);

assert.match(draw(ChatShelf, { project: { id: 'p', shelves: ['chat'] }, role: null, viewer: null, repository }), /SIGN IN TO SEE THE CHAT\./, 'a visitor sees no chat');

assert.match(draw(DocShelf, { projectId: 'p', shelf: 'lore', viewer: { id: 'u', name: 'U' }, canEdit: true }), /NEW PAGE/);
assert.match(draw(DocShelf, { projectId: 'p', shelf: 'docs', viewer: { id: 'u', name: 'U' }, canEdit: true }), /NEW DOCUMENT/);
assert.doesNotMatch(draw(DocShelf, { projectId: 'p', shelf: 'lore', viewer: null, canEdit: false }), /NEW PAGE/);

const project = { slug: 'glass-comic', name: 'Glass Comic', shelves: ['notes', 'links'] };
const nav = draw(ProjectShelfNav, { project, current: 'notes' });
assert.match(nav, /href="\/projects\/glass-comic"/);
assert.match(nav, /href="\/projects\/glass-comic\/links"/);
assert.doesNotMatch(nav, /href="\/projects\/glass-comic\/notes"/, 'the shelf you are on is marked, not linked');

assert.doesNotMatch(draw(ProjectName, { name: 'N', colour: '' }), /name-ink/);
const blue = NAME_COLOURS.find((colour) => colour.id === 'royal-blue');
assert.match(draw(ProjectName, { name: 'N', colour: blue.hex }), /name-ink/);
assert.match(draw(ProjectName, { name: 'N', colour: NAME_COLOURS.find((colour) => colour.id === 'flavine').hex }), /name-edge/, 'a colour the bright page swallows is outlined');

assert.match(draw(PictureForm, { repository, projectId: 'p', folder: 'gallery', submit: 'ADD PICTURE', onSubmit: async () => {}, onCancel: none }), /NO PICTURE CHOSEN\./);
assert.match(draw(PictureKeys, { repository, item: { id: 'i', title: 't' }, onChanged: none }), /\[ REMOVE \]/);
assert.match(draw(CoverSlot, { name: 'N', src: 'data:image/webp;base64,AA==' }), /data-project-cover/);
assert.doesNotMatch(draw(CoverSlot, { name: 'N', src: null }), /data-project-cover/);

const crew = { repository, projectId: 'p', viewerId: 'u', onChanged: none };
assert.match(draw(PeopleShelf, { ...crew, manages: true }), /ADD SOMEONE/);
assert.doesNotMatch(draw(PeopleShelf, { ...crew, manages: false }), /ADD SOMEONE/);
assert.equal(shelfWords(null), 'ALL SHELVES');
assert.equal(shelfWords([]), 'NO SHELF YET');
assert.equal(shelfWords(['notes', 'links']), 'NOTES, LINKS');

console.log('ok check-project-space-render: the key, the form, the shelves, the pictures, the people, the board, the timeline, music, the chat closed to visitors, the strip and the ink');
