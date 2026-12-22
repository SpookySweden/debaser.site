/*
 * MEDIA's VIEW setting (Luke, 2026-11-14: "settings for the media ui that show the current view and a few others such as
 * a more thumbnail view like youtube has"), read from the files:
 *   node Temp/check-media-view.cjs
 *
 * - four views, GRID the default (LIST until 2026-11-20), kept in this browser only (guarded), and previews made of text characters
 * - every MEDIA result list follows it; GRID is a 4-across grid that narrows where a card would be too narrow for its keys
 * - a row changes its picture box and what it shows, never how it plays: a video still goes through playFloating
 * - KINO and media-server cards keep their own card, the whole width of a GRID
 * - the summary line says the view
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');

const store = fs.readFileSync('app/lib/web/media-view.ts', 'utf8').replace(/\r\n/g, '\n');
// Updated on purpose 2026-12-19 (MEDIA redesign piece 5): SHELVES beside GRID.
assert.deepEqual([...store.matchAll(/value: '(\w+)', label: '(\w+)'/g)].map((m) => m[2]), ['LIST', 'GRID', 'SHELVES', 'LARGE', 'EDITORIAL', 'CATALOGUE'], 'the six views, in order (2026-12-16, Luke: COMPACT went into DENSE, which became CATALOGUE 2026-12-17; SHELVES 2026-12-19)');
// Updated on purpose 2026-11-20 (MEDIADETAILS, Luke: "make grid view default view in media page too"): GRID, not LIST.
assert.match(store, /const DEFAULT_VIEW: MediaView = 'grid';/, 'GRID is the default');
assert.match(store, /: DEFAULT_VIEW;\n  \} catch \{\n    return DEFAULT_VIEW;/, 'GRID when nothing is kept or storage refuses');
assert.match(store, /try \{\n    window\.localStorage\.setItem\(KEY, view\);\n  \} catch/, 'keeping it is guarded');
assert.match(store, /\(\) => DEFAULT_VIEW,\n  \);/, "the server's draw is GRID too, so a reader who never chose sees nothing change as the page wakes");
assert.doesNotMatch(store, /supabase|fetch\(/, 'no database or network: this browser only');
// Updated on purpose 2026-11-17 (list 4, MEDIACARD): the columns follow the room the list has (the side panel takes some), not
// the screen's width, so a card is never narrower than its PLAY / QUEUE key (156px) and no key breaks inside its brackets.
// Updated on purpose 2026-12-19 (MEDIA redesign piece 5): a list under SHELVES that is not the feed (a search) is a GRID too.
assert.match(store, /return view === 'grid' \|\| view === 'shelves' \? 'media-grid' : view === 'editorial' \? 'media-editorial' : '';/, 'GRID lays its cards out with .media-grid');
const css = fs.readFileSync('app/globals.css', 'utf8').replace(/\r\n/g, '\n');
assert.match(css, /\.media-grid \{\n  display: grid;\n  column-gap: calc\(var\(--spacing\) \* 3\);\n  grid-template-columns: repeat\(auto-fill, minmax\(max\(calc\(var\(--spacing\) \* 39\), calc\(\(100% - var\(--spacing\) \* 9\) \/ 4\)\), 1fr\)\);/, '... four across at most, each card at least 156px');
for (const line of store.match(/preview: \[[^\]]*\]/g)) assert.doesNotMatch(line, /<svg|<img|url\(/, 'previews are text characters, never drawn art');

const stream = fs.readFileSync('app/components/WebStream.tsx', 'utf8') + '\n' + require('fs').readdirSync(require('path').join(__dirname, '..', 'app', 'components', 'media-card')).map((f) => require('fs').readFileSync(require('path').join(__dirname, '..', 'app', 'components', 'media-card', f), 'utf8')).join('\n');
// Updated on purpose 2026-11-14: YOUR YOUTUBE is a view of its own now, its list laid out by VIEW like the others.
// Updated on purpose 2026-11-15 (YOUTUBE session; Luke: the IMPORT YOUTUBE HISTORY key beside LINK YOUTUBE): YOUR YOUTUBE's
// view is its own component now (WebYouTubeHome.tsx). The page still hands it the VIEW's list layout, and it draws its list with it.
for (const list of ['listClass={viewListClass(view)}','<ul className={viewListClass(view)} aria-label={picksOrdered', 'className={viewListClass(view)}>{list.shown.map(renderRow)}']) {
  assert.ok(stream.includes(list), `a result list follows the view: ${list.slice(0, 40)}`);
}
assert.ok(fs.readFileSync('app/components/WebYouTubeHome.tsx', 'utf8').includes('<ul aria-label="From your YouTube" className={listClass}>'), "YOUR YOUTUBE's list follows the view");
// Updated on purpose 2026-11-14 (Luke's list M8): the box is `relative`, for OPEN in its corner.
// Updated on purpose 2026-11-20 (MEDIADETAILS): its corner holds DETAILS' `i` now, and in GRID it takes the card's first line.
assert.match(stream, /<span data-card-thumb className=\{`relative block \$\{thumbBox\(view, shape\)\} shrink-0 overflow-hidden border border-ink-plate bg-paper \$\{(m\.)?slot\.thumb\}`\}>/, 'the picture box is fixed per view, so a slow picture never moves the row');
assert.match(stream, /grid: 'aspect-video w-full'/, 'GRID pictures are 16:9');
assert.match(stream, /grid: 'text-sm line-clamp-2'/, 'GRID titles are two lines, then cut');
assert.match(stream, /item\.description && full && view !== 'grid'/, 'GRID and COMPACT leave the description out; LARGE shows more of it');
// Updated on purpose 2026-11-14 (Luke: "separate the view button as a separate button next to the filters"): VIEW is its
// own key beside FILTERS, saying the view, and folding its four choices open under the row.
assert.match(stream, /\{`\[ VIEW: \$\{viewLabel\(view\)\} \]`\}/, 'the VIEW key says the view');
assert.match(stream, /aria-expanded=\{folds\.has\('media-view'\)\} aria-controls="media-view-panel"/, '... and says whether its choices are open');
assert.equal((stream.match(/playFloating\(\{/g) ?? []).length, 1, 'a video still plays only through the floating player');
assert.ok(fs.readFileSync('app/components/WebPickedList.tsx', 'utf8').includes("className={viewListClass(view)}"), 'RECOMMENDED and DISCOVER follow it');
// Updated on purpose 2026-12-06 (R1205-10 stage 5, coordinator-1206's (a)): the MEDIA window passes its grid as `listClass`;
// the page passes none and keeps its view (check-media-window-render draws the page's list with no prop: 'media-grid').
assert.ok(fs.readFileSync('app/components/WebCatalogueFinds.tsx', 'utf8').includes('<ul className={listClass ?? viewListClass(view)}>'), 'the tagged catalogue follows it');
assert.equal((fs.readFileSync('app/components/WebMediaRow.tsx', 'utf8').match(/rule-pixel col-span-full py-2/g) ?? []).length, 2, 'KINO and media-server cards keep their whole-width card in a GRID');

const key = fs.readFileSync('app/components/WebViewKey.tsx', 'utf8');
assert.match(stream, /<div id="media-view-panel" hidden=\{!folds\.has\('media-view'\)\}[^>]*>\s*<WebViewKey \/>/, 'the four choices fold open under the row, outside FILTERS');
assert.match(key, /aria-pressed=\{on\}/, 'each choice says whether it is on');
assert.match(key, /aria-hidden="true"[^>]*whitespace-pre/, 'the preview is decoration for screen readers; the label and line say it');

console.log('ok: MEDIA VIEW: four views, kept in this browser, every list follows it, playing unchanged');
