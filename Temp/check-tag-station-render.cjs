/*
 * TAG STATION's page, drawn (SPEC-tag-station.md): signed out it shows a prompt and asks for nothing, words are marked with their
 * source, players don't load until asked for, and no third-party text is drawn as HTML.
 *   npx tsc app/components/TagStation.tsx app/components/TagStationGate.tsx app/components/HistoryNote.tsx app/components/HistoryPanel.tsx app/lib/tag-station/graph.ts app/lib/tag-station/mock-tag-repository.ts --rootDir app --outDir Temp/tag-station-render-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;

function stub(file, exports) {
  const resolved = require.resolve(file);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

/** Stands in for the address bar, so each draw can name what's in it. */
let address = new URLSearchParams();
const pushed = [];
stub('next/navigation', {
  useRouter: () => ({ push: (to) => pushed.push(['push', to]), replace: (to) => pushed.push(['replace', to]) }),
  useSearchParams: () => address,
});
let authStatus = 'signed-in';
// Updated on purpose 2026-11-13 (SPEC-recommender.md): FOR YOU sits at the top of the page and reads the signed-in person,
// the board (VANITY's filed songs) and the music library (barred songs), so the page is drawn inside stand-ins for them,
// as it always is on the site.
stub(path.join(__dirname, 'tag-station-render-out/components/AuthProvider.js'), { useAuth: () => ({ status: authStatus, user: authStatus === 'signed-in' ? { id: 'reader' } : null }) });
stub(path.join(__dirname, 'tag-station-render-out/components/ForumProvider.js'), { useForum: () => ({ threads: [] }), default: ({ children }) => children });
stub(path.join(__dirname, 'tag-station-render-out/components/MusicLibraryProvider.js'), { useMusicLibrary: () => ({ barredSrcs: new Set() }), default: ({ children }) => children });
stub(path.join(__dirname, 'tag-station-render-out/components/CommsProvider.js'), { useComms: () => ({ accounts: [] }), default: ({ children }) => children });
stub(path.join(__dirname, 'tag-station-render-out/components/MusicPlayerProvider.js'), {
  useMusicPlayer: () => ({ track: null, playing: false, toggle() {}, playList() {} }),
  default: ({ children }) => children,
});

const TagStation = require('./tag-station-render-out/components/TagStation.js');
const Gate = require('./tag-station-render-out/components/TagStationGate.js').default;
const { buildStationGraph } = require('./tag-station-render-out/lib/tag-station/graph.js');
const { MOCK_STATION_ROWS, MOCK_WORD_FACTS } = require('./tag-station-render-out/lib/tag-station/mock-tag-repository.js');
const { buildIndex } = require('./tag-station-render-out/lib/tag-station/query.js');

const index = buildIndex(buildStationGraph(MOCK_STATION_ROWS));
const draw = (query) => {
  address = new URLSearchParams(query);
  return renderToStaticMarkup(el(TagStation.Station, { index }));
};

// 1. The gate: signed out, a prompt and none of the page; loading, a line; signed in, the page.
const inside = () => el('p', null, 'INSIDE');
authStatus = 'signed-out';
const out = renderToStaticMarkup(el(Gate, null, el(inside)));
assert.ok(out.includes('SIGN IN TO USE DISCOVER'));
assert.ok(!out.includes('INSIDE'), 'nothing of the page, signed out');
authStatus = 'loading';
assert.ok(renderToStaticMarkup(el(Gate, null, el(inside))).includes('CHECKING'));
authStatus = 'signed-in';
assert.ok(renderToStaticMarkup(el(Gate, null, el(inside))).includes('INSIDE'));

// 2. Nothing chosen: the box, the three panels, an open invitation.
const home = draw('view=list');
for (const words of ['WORD, ITEM OR LINK', 'INPUT', 'WORDS', 'NEIGHBOURHOOD', 'MOST USED WORDS', 'PICK A WORD']) assert.ok(home.includes(words), words);
assert.ok(/role="combobox"/.test(home), 'the box is a combobox');
assert.ok(draw('link=https%3A%2F%2Fexample.org%2Fx&view=list').includes('READING THE LINK'), 'a link says so while it is read');

// 2b. FOR YOU (SPEC-recommender.md): above the map, with its HISTORY key shut and its lanes reading; no score drawn.
assert.ok(home.indexOf('FOR YOU') !== -1 && home.indexOf('FOR YOU') < home.indexOf('WORD, ITEM OR LINK'), 'FOR YOU sits above the map');
assert.match(home, /aria-expanded="false"[^>]*aria-controls="for-you-history"/, 'its HISTORY key starts shut');
assert.ok(home.includes('data-for-you-lane="for-you-media"'), 'the MEDIA lane is there while it reads');
assert.ok(!home.includes('FROM YOUR YOUTUBE'), 'YOUR YOUTUBE draws nothing on DISCOVER while its switch is off');
// Its picks are MEDIA's own card since 2026-12-22 (ONE CARD), whose looks have a width in per cent: everything but the class names is read.
const drawnForYou = home.slice(home.indexOf('FOR YOU'), home.indexOf('WORD, ITEM OR LINK')).replace(/ class="[^"]*"/g, '');
assert.doesNotMatch(drawnForYou, /SCORE|\d+%/, 'no score drawn');
{
  const HistoryPanel = require('./tag-station-render-out/components/HistoryPanel.js').default;
  const panel = renderToStaticMarkup(el(HistoryPanel));
  for (const words of ['HISTORY', 'KEPT 90 DAYS. ONLY YOU CAN SEE IT.', '[ PAUSE HISTORY ]', '[ ERASE MY HISTORY ]', 'READING...']) assert.ok(panel.includes(words), words);
  const HistoryNote = require('./tag-station-render-out/components/HistoryNote.js').default;
  assert.equal(renderToStaticMarkup(el(HistoryNote, { kind: 'lore', refName: 'x', title: 'X' })), '', 'HistoryNote draws nothing');
}
assert.ok(home.includes('aria-label="Text size S"') && home.includes('aria-label="Text size XL"'), 'S to XL');

// 3. A word chosen: said out loud with its closest words, its related words with a reason, and its facts.
const dub = draw('tag=dub&view=list');
assert.ok(/role="status"[^>]*>dub\. CLOSEST: /.test(dub), 'picking reads out the word and its closest');
assert.ok(dub.includes('WITH dub ON 3 ITEMS'), 'a reason that is true');
assert.ok(dub.includes('CLOSE · '), 'close pairs are marked in words');
assert.ok(dub.includes('ABOUT THIS WORD') && dub.includes('OFTEN WITH'));
assert.ok(dub.includes('INTERNET ARCHIVE'), 'every item names its source');

// 4. An item chosen: its words marked with where they came from, its player not loaded until asked for.
const withPlayer = MOCK_STATION_ROWS.find((row) => row.item.embedUrl && row.item.kind === 'video') ?? MOCK_STATION_ROWS.find((row) => row.item.embedUrl);
const item = draw(`item=${encodeURIComponent(withPlayer.item.id)}&view=list`);
assert.ok(item.includes('ITS WORDS'));
assert.ok(/aria-label="Go to [^"]+, Claude&#x27;s word"/.test(item), "Claude's words say so");
assert.ok(!item.includes('<iframe'), 'no player until asked for');
assert.ok(item.includes('PLAY'), 'but a key for it');

// 5. An unknown word, a gone item: said plainly, with suggestions and no crash.
const typo = draw('tag=bristoll');
// Drawn on the server, before the catalogue has been asked: it says it's looking. NO SUCH WORD comes once the answer is in.
assert.ok(typo.includes('LOOKING FOR: bristoll'));
assert.ok(typo.includes('Go to bristol'), 'offers the near miss');
assert.ok(draw('item=gone%3Aitem').includes('THAT ITEM IS GONE'));

// A word the map doesn't show, in the recipe: asked for, not excludable, and nothing listed or hinted at until the catalogue has answered.
const offMap = draw('must=legal%20case&view=list');
assert.ok(offMap.includes('LOOKING...'), 'says it is looking');
assert.ok(offMap.includes('aria-label="legal case: MUST"') && offMap.includes('aria-label="legal case: ANY"'), 'can be a must-have or an any-of');
assert.ok(!offMap.includes('aria-label="legal case: NOT"'), 'cannot be excluded');
assert.ok(!offMap.includes('DROP MUST-HAVE') && !offMap.includes('NOTHING FOUND'), 'no verdict before the answer');
assert.ok(draw('not=legal%20case').includes('aria-label="legal case: NOT"'), 'one already excluded by an old link can still be moved');
assert.ok(!draw('must=dub&view=list').includes('LOOKING...'), 'a word on the map has nothing to look up');

// The count beside what's held, in the list of words and in a word's facts.
assert.ok(/ON \d+ ITEMS? · (ALL FOUND|\d+ FOUND SO FAR)/.test(dub) || /ON 1 ITEM/.test(dub), 'a word never just says how many the catalogue has');
assert.ok(!/>ON \d+ ITEMS</.test(dub), 'no bare count');
assert.ok(!/>ON \d+ ITEMS</.test(home), 'nor in the most used words, with nothing chosen');
assert.ok(/>ON \d+ ITEMS · /.test(home), 'which say what is found too');

// 6. Third-party text is only ever text.
const hostile = buildIndex(buildStationGraph([{ item: { id: 'peertube:x', platform: 'peertube', externalId: 'x', kind: 'video', url: 'javascript:alert(1)', canonicalUrl: '', title: '<img src=x onerror=alert(1)>', creator: '<script>bad()</script>', description: '<b>x</b>', embedUrl: 'https://evil.example/frame', thumbnailUrl: 'https://evil.example/t.png', publishedAt: '2026-01-01T00:00:00.000Z', fetchedAt: '' }, claudeWords: ['<i>word</i>'] }]));
address = new URLSearchParams('item=peertube%3Ax&view=list');
const safe = renderToStaticMarkup(el(TagStation.Station, { index: hostile }));
assert.ok(!safe.includes('<img src=x') && !safe.includes('<script>'), 'markup is escaped');
assert.ok(!safe.includes('evil.example') && !safe.includes('javascript:'), 'a bad address draws no link, picture or player');
for (const name of fs.readdirSync(path.join(__dirname, '..', 'app/components')).filter((file) => file.startsWith('TagStation'))) {
  const source = fs.readFileSync(path.join(__dirname, '..', 'app/components', name), 'utf8');
  assert.ok(!source.includes('dangerouslySetInnerHTML'), `${name}: never as HTML`);
  assert.ok(!/transition|ease-|animate-/.test(source), `${name}: nothing eases`);
}

// 7. The map: one Tab stop, real text, the recipe's marks. A server render has no size yet, so its labels are drawn with a
// measured size given through the map's own state.
const realUseState = React.useState;
React.useState = (initial) => {
  const value = typeof initial === 'function' ? initial() : initial;
  const seeded = value !== null && typeof value === 'object' && 'width' in value && 'height' in value ? { width: 900, height: 640 } : value;
  return realUseState(seeded);
};
const map = draw('tag=dub&must=bristol&not=vocals');
React.useState = realUseState;
assert.ok(map.includes('aria-label="Map of words.'), 'the map says how to use it');
const labels = map.match(/data-word="[^"]+"/g) ?? [];
assert.ok(labels.length > 5, 'real text labels');
assert.equal((map.match(/data-word="[^"]+"[^>]*tabindex="0"|tabindex="0"[^>]*data-word="[^"]+"/gi) ?? []).length, 1, 'one Tab stop');
assert.ok(map.includes('>+ <!-- -->bristol') || map.includes('>+ bristol'), 'a must-have is marked without colour');
assert.ok(map.includes('border-dotted'), 'dotted lines to its closest words');
// The lists beside the map may carry MEDIA's placeholder symbols (art.md, 2026-12-17); nothing else is drawn.
const withoutKindMarks = map.replace(/<span[^>]*class="media-kind-mark[^>]*><svg[^>]*>(?:<g[^>]*>(?:<rect[^>]*><\/rect>)*<\/g>)*<\/svg><\/span>/g, '');
assert.ok(!withoutKindMarks.includes('<svg'), 'with no drawn picture');

// 8. The recipe: everything set from the address shows, folded open, with CLEAR.
const recipe = draw('tag=dub&must=bristol&any=reggae&not=vocals&strict=most&niche=rare&near=far&src=claude&era=1990s&kind=audio&sort=new&view=list');
for (const words of ['MUST HAVE: bristol', 'ANY OF: reggae', 'EXCLUDE: vocals', 'CLEAR', 'STRICT', 'NICHE', 'HOW FAR', 'WORDS FROM', 'ERA', 'TYPE', 'SOURCE', 'FROM', 'ADD A WORD']) assert.ok(recipe.includes(words), words);
assert.ok(!draw('tag=dub&view=list').includes('[ CLEAR ]'), 'nothing set, nothing to clear');

// Once the catalogue has answered (a server render never gets that far by itself). Luke's filter box can now ask for any word, so the verdict waits for the answer (2026-11-06).
const digging = require('./tag-station-render-out/lib/tag-station/more.js');
const realMoreItems = digging.useMoreItems;
const answered = (answer) => {
  digging.useMoreItems = (map) => ({ answer, loading: false, digging: false, more: answer.next !== null, dig() {}, index: digging.withMore(map, answer.items, answer.tags) });
};
answered({ items: [], next: null, files: 3, tags: [] });
const noSuch = draw('tag=dub&must=nothing+like+it&view=list');
assert.ok(noSuch.includes('NOTHING FOUND'), 'an empty result says so');
assert.ok(/DROP MUST-HAVE nothing like it: \d+ MORE/.test(noSuch), 'and what to loosen, with what it gains');
assert.ok(noSuch.includes('NO SUCH WORD') && !noSuch.includes('LOOKING...'), 'and that the word does not exist');
const heldRows = MOCK_STATION_ROWS.slice(0, 2).map(({ item }) => ({ ...item, id: `found:${item.id}`, words: [{ word: 'legal case', claude: true, platform: false }] }));
answered({ items: heldRows, next: null, files: 3, tags: [{ word: 'legal case', items: 5 }] });
const foundWord = draw('must=legal%20case&view=list');
assert.ok(!foundWord.includes('NO SUCH WORD') && !foundWord.includes('LOOKING...'), 'a word the catalogue has is simply in the recipe');
assert.ok(!foundWord.includes('aria-label="legal case: NOT"'), 'and still cannot be excluded');
assert.ok(foundWord.includes('ITEMS: 2') || foundWord.includes('CLOSEST ITEMS: 2'), 'and lists what was found');
assert.ok(foundWord.includes('ON 5 ITEMS · 2 FOUND, ALL FILES READ'), 'the files ran out short of the count: said plainly');
answered({ items: heldRows, next: 2, files: 3, tags: [{ word: 'legal case', items: 5 }] });
assert.ok(draw('must=legal%20case&view=list').includes('ON 5 ITEMS · 2 FOUND SO FAR'), 'files left: so far');
answered({ items: [], next: null, files: 0, tags: [] });
assert.ok(!draw('tag=dub&view=list').includes('ALL FILES READ'), 'a read that failed has read nothing');
digging.useMoreItems = realMoreItems;

// 9. The word pass on the page: a letter and a word for each type, the filter, and nothing of either before it has answered.
const withFacts = buildIndex(buildStationGraph(MOCK_STATION_ROWS, MOCK_WORD_FACTS));
address = new URLSearchParams('tag=dub&view=list&facet=genre');
const typed = renderToStaticMarkup(el(TagStation.Station, { index: withFacts }));
assert.ok(typed.includes('aria-label="Go to dub, a genre"'), 'a word says its type');
assert.ok(typed.includes('WORD TYPE'), 'the filter is there');
const listed = typed.slice(typed.indexOf('aria-label="Words, closest first"'), typed.indexOf('id="ts-near"'));
assert.ok(listed.includes('Go to reggae, a genre') && !listed.includes('Go to bristol, a place'), 'and the list of words leaves out other types');
assert.ok(!draw('tag=dub&view=list').includes('WORD TYPE'), 'no answers yet, no filter');
assert.ok(draw('tag=dub&view=list&facet=genre').includes('WORD TYPE'), 'unless a link set one, so it can be cleared');
address = new URLSearchParams('tag=bristol&view=list');
assert.ok(renderToStaticMarkup(el(TagStation.Station, { index: withFacts })).includes('Go to dub, a genre'));

// 10. The one header key, and nothing else outside the page.
const nav = fs.readFileSync(path.join(__dirname, '..', 'app/lib/ui/modules.ts'), 'utf8');
assert.equal((nav.match(/href: '\/discover'/g) ?? []).length, 1, 'one nav entry');
assert.ok(nav.includes("label: 'DISCOVER'"), 'reads DISCOVER');
assert.ok(!/TAG STATION|Tag Station/.test(fs.readdirSync(path.join(__dirname, '..', 'app/components')).filter((name) => name.startsWith('TagStation')).map((name) => fs.readFileSync(path.join(__dirname, '..', 'app/components', name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')).join('\n')), 'no reader-visible old name');
const config = fs.readFileSync(path.join(__dirname, '..', 'next.config.ts'), 'utf8');
assert.ok(/source: '\/tag-station', destination: '\/discover', permanent: true/.test(config), 'the old address redirects for good');

console.log('check-tag-station-render: all passed');
