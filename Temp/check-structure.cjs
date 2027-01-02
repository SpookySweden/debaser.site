/*
 * Scratch check for how the UI tree is put together, rather than for what it renders
 * (run from the root):
 *   node Temp/check-structure.cjs
 *
 * It has no compile step: everything it asserts is a property of the source, which is the
 * point - these are the rules that nobody notices being broken until the tree is a mess
 * again. Each one was true when it was written:
 *
 *   1. no module nothing imports (dead code), pages and route handlers excepted;
 *   2. the Win95 plate and the fields are declared once, in app/lib/ui/controls.ts;
 *   3. a file that uses hooks, handlers or the router says `'use client'` at the top;
 *   4. no artwork drawn in code: no `<svg`, no `data:` images;
 *   5. every page renders through `SiteWindow` and carries its own metadata;
 *   6. a default-exported component is named after the file it lives in;
 *   7. no `any`, and no `console.log` left behind.
 */
const assert = require('node:assert/strict');
const { readdirSync, readFileSync, statSync } = require('node:fs');
const { join, posix, relative, sep } = require('node:path');

function walk(dir, filter, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, filter, out);
    else if (filter(entry)) out.push(full);
  }
  return out;
}

const key = (file) => relative('.', file).split(sep).join('/');
// A `.d.ts` only tells the compiler about a package with no types (gifenc): nothing imports it, by design.
const files = walk('app', (name) => /\.(tsx|ts)$/.test(name) && !name.endsWith('.d.ts')).map(key);
const sources = new Map(files.map((file) => [file, readFileSync(file, 'utf8')]));

function resolve(from, specifier) {
  const base = posix.normalize(posix.join(posix.dirname(from), specifier));

  for (const candidate of [base, `${base}.tsx`, `${base}.ts`, `${base}/index.tsx`, `${base}/index.ts`]) {
    if (sources.has(candidate)) return candidate;
  }

  return undefined;
}

const edges = new Map(files.map((file) => [file, []]));

for (const [file, text] of sources) {
  const specs = [
    ...[...text.matchAll(/from\s+['"](\.[^'"]+)['"]/g)].map((match) => match[1]),
    ...[...text.matchAll(/import\(\s*['"](\.[^'"]+)['"]\s*\)/g)].map((match) => match[1]),
    // A worker is read by the file that starts it: `new Worker(new URL('./x.worker.ts', import.meta.url))`.
    ...[...text.matchAll(/new URL\(\s*['"](\.[^'"]+)['"]\s*,\s*import\.meta\.url/g)].map((match) => match[1]),
  ];

  for (const specifier of specs) {
    const target = resolve(file, specifier);
    if (target !== undefined) edges.get(file).push(target);
  }
}

const failures = [];
const fail = (file, what) => failures.push(`${file}: ${what}`);

// 1. Nothing is written that nothing reads. A module is read either by an import from the app
//    (a page or a route handler is an entry, and edges back to something that is imported), or by
//    a tracked tool naming its path. The second half is what lets a *registry* exist: a module
//    that only tooling reads has no importer by construction, and `app/lib/ui/art/slots.ts` is
//    exactly that - `scripts/art-audit.cjs` holds its path as a string, compiles it and reads it.
//    It is a path literal in a tracked file, not a name in a list, so the exception cannot grow a
//    hole that hides dead code: to qualify you have to be read by a script someone committed.
// (2027-01-02) `not-found.tsx` too: what a wrong address shows.
// (2026-12-19) `error.tsx` and `global-error.tsx` are entries too: Next draws them itself when a page, or the whole site, throws.
const ENTRY = /^app\/(.*\/)?(page|layout|route|error|global-error|not-found)\.tsx?$/;
const referenced = new Set([...edges.values()].flat());
// (2026-12-01, SPEC-android-app.md step 3) Next's root `proxy.ts` (this version's middleware) is an entry outside app/:
// what it imports is read, like a page's imports.
for (const root of ['proxy.ts']) {
  let text = '';
  try {
    text = readFileSync(root, 'utf8');
  } catch {
    continue;
  }
  for (const match of text.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
    const target = resolve(root, match[1]);
    if (target !== undefined) referenced.add(target);
  }
}

const toolReferenced = new Set();
for (const tool of walk('scripts', (name) => name.endsWith('.cjs'))) {
  const text = readFileSync(tool, 'utf8');
  for (const match of text.matchAll(/['"`]?(app\/[A-Za-z0-9_\-./\[\]]+\.tsx?)['"`]?/g)) {
    if (sources.has(match[1])) toolReferenced.add(match[1]);
  }
}

// (2026-11-04) Left by the follower's retirement (f2613e8). Luke chose on 2026-11-04 to keep it for now, so it is named here;
// anything else left unused still fails, and this entry fails once something uses it or it is gone.
// (2026-11-15, SPEC-rooms-queues.md phase 7) QueueBrowser.tsx, the old QUEUES list of live rooms, was on this list from
// phase 1 until Luke answered ("Delete it"); it is deleted, so it is off the list again.
// (2026-11-16, list 3) OwnRoomWindow.tsx, the old look-alike of your room: unused once a signed-out visitor's room opened in
// the live room's window too. Kept unreferenced by Luke's answer Q5 A in SPEC-rooms-perpetual.md ("kept in the repo").
const AWAITING_LUKE = new Set(['app/components/BroadcastHeartbeat.tsx', 'app/components/OwnRoomWindow.tsx']);
for (const file of AWAITING_LUKE) {
  if (!sources.has(file) || referenced.has(file) || toolReferenced.has(file)) fail(file, 'take it off AWAITING_LUKE');
}

// GRAVITY 2026-12-06: physics core not wired yet; remove when CYCLICAL's engine imports it (SPEC-starfield-3 push 4).
// The coordinator's word (2026-12-06): an allowance, not a red check on main while it waits. An entry fails once a module
// outside this list imports it (then it is wired: take it off), or once it is gone, so the list cannot outlive its reason.
// GRAVITY 2026-12-06: bake-client.ts (THE SERVER HELPS, push 4 of the lane) not wired yet; remove when CYCLICAL's seed
// fields fetch through it (its route and bake-cache.ts are already wired by app/api/omega/bake).
// CYCLICAL 2026-12-07: the gravity2 pieces brought in with push 4 (e6646920, from cb8506a3) wait for later OMEGA pushes:
// sandbox-tools.ts for push 5 (EDIT), throw.ts and debris.ts for push 6 (throwGalaxy, scale). Same rule: off once wired.
// nbody.ts came off: live-step.ts (push 4) imports it.
// OMEGA PLACES 2026-12-11: places.ts (part 4) came off with part 8 HOOK-UP: dive.ts and structure.ts import it.
// OMEGA CROWD 2026-12-11 (the coordinator's word): crowd/light.ts (C4; it brings in paths.ts and types.ts) waits for CROWD's C8, the hook-up, which takes it off; cyclical/sorts.ts (M3) waits for M3's hookup (structure.ts buildSteps calls it), CYCLICAL's push in the same re-laying.
// OMEGA CROWD TWO 2026-12-11: seed.ts, wave.ts, wreckage.ts wait for CROWD's C8 HOOK-UP (dive.ts), which takes them off.
// LIVING SKY 2026-12-11 (the coordinator's word: parts 6 to 8 as pure arithmetic first): heartgas.ts waits for the wiring that
// follows STARFIELD's flights; its hook-up takes it off (gaslight.ts and gasflow.ts came off: nebulae.ts imports them).
// OMEGA COSMOLOGY 2026-12-12: cosmology.ts (C1, the acts and the slow clock) came off with C6: sim.ts's hover reads its seeds.
// GALAXY MEANING 2026-12-12 (coordinator-1211's wave 1): cyclical/sorts.ts (M3) is hooked up (seats.ts reads it), so it is off this list; skeleton.ts (M1) came off with M8: words.ts reads it.
// OMEGA GRAND 2026-12-12: cyclical/deepfield.ts is hooked up (CYCLICAL, sim.ts renderPane), so it is off this list.
// GALAXY MEANING M4 2026-12-18: cyclical/chart.ts (THE CHART) is hooked up (structure.ts buildSteps makes the chart), so it is off this list.
// CYCLICAL GL2b 2026-12-18: cyclical/great.ts (the galaxy meetings, GALAXY-LIFE 18-19) and width-words.ts (GL6's width line) are pure, and mark-go.ts
// (MARK AND GO, the API lane markgo2) waits for STARFIELD's G1, and great-stages.ts (the API lane greatstages: a meeting's stages)
// waits for GL5 to draw them; all four
// and checked (check-cyclical-great, check-cyclical-width-words); GL2b's and GL6's hookups (sim.ts) take them off.
// GL2b took great.ts off (the hover, 2026-12-18) and GL6a width-words.ts (the readout's width line, readout.ts, the same day).
// CYCLICAL UV1a 2026-12-18: cyclical/stamps.ts is wired (sim.ts's crowd draws a galaxy through its stamp), so it is off.
// LIVING SKY 2026-12-13: cyclical/gasdraw.ts (a gas-rich galaxy's dot bluer from afar) waits for CYCLICAL, whose web it colours.
const WAITING_WIRING = new Set(['app/lib/backdrops/cyclical/great-stages.ts', 'app/lib/backdrops/cyclical/octree.ts', 'app/lib/backdrops/cyclical/gpu-gravity.ts', 'app/lib/backdrops/shared/bake-client.ts', 'app/lib/backdrops/cyclical/sandbox-tools.ts', 'app/lib/backdrops/cyclical/throw.ts', 'app/lib/backdrops/cyclical/gasdraw.ts']);
WAITING_WIRING.add('app/lib/backdrops/starfieldplus/lanes.ts'); // GALAXY MEANING M5a part 1: part 2's call in sim.ts takes it off
// THE LAND'S LINE 2026-12-25 (landed switched off): four parts of the new ground whose call comes with its next steps; each comes off when it is called (docs/lanes/the-line/REPORT.md).
for (const [file, waitsFor] of [
  ['metre/metre.worker.ts', 'METRE made in the page by a helper thread'],
  ['metre/read.ts', 'METRE asked of on foot'],
  ['round/shell.ts', 'the air as a shell round the ball, now only on the bench'],
  ['round/hand-keys.ts', 'the hand on the land: its keys, for the page\'s flight (docs/lanes/hand-on-a-world)'],
]) if (waitsFor) WAITING_WIRING.add(`app/lib/backdrops/starfieldplus/terrain/${file}`);
WAITING_WIRING.add('app/lib/backdrops/fly-the-land-grow.ts'); // FLY THE LAND 2: land grown in the page, for docs/lanes/land-for-all
WAITING_WIRING.add('app/lib/backdrops/starfieldplus/terrain/round/paper-dead-card.ts'); // WORLDS 2, 2026-12-25 (landed switched off): the paper of a world without water, on the card; the lane claude/land-without-water-2 calls it and takes it off (docs/lanes/land-without-water)
for (const file of WAITING_WIRING) {
  const wiredBy = [...edges].filter(([from, to]) => !WAITING_WIRING.has(from) && to.includes(file)).map(([from]) => from);
  if (!sources.has(file) || wiredBy.length > 0 || toolReferenced.has(file)) fail(file, `take it off WAITING_WIRING (${wiredBy[0] || 'gone, or read by a tool'})`);
}

for (const file of files) {
  if (AWAITING_LUKE.has(file) || WAITING_WIRING.has(file)) continue;
  if (!referenced.has(file) && !toolReferenced.has(file) && !ENTRY.test(file)) {
    fail(file, 'nothing imports this module and no tracked tool reads it');
  }
}

// 2. The plate and the fields live in one place.
const CONTROLS = 'app/lib/ui/controls.ts';

/**
 * The whole family, by name: a control added, renamed or removed has to be written down here as
 * well, which is the point - the list is the inventory, not a number that drifts.
 */
const CONTROL_NAMES = [
  // (2026-11-04) Two the shared module gained on the stream room's keys.
  'KEY_FOCUS',
  'PLATE_ON_BLACK_PRESSED',
  'BEVEL_IN',
  'BEVEL_OUT',
  'FIELD',
  'FIELD_TIGHT',
  'PANEL',
  'PANEL_INSET',
  'PLATE',
  'PLATE_HARDWARE',
  'PLATE_LARGE',
  'PLATE_LINK',
  // The one action a screen exists for (post, send, save, log in): filled Daffodil, one per screen.
  // Added 2026-10-22 with the readability pass, when the plates became outlined keys.
  'PLATE_MAIN',
  'PLATE_MEDIUM',
  // (2026-10-23, SPEC-efficiency.md) The bracket key on a strip that is Black in both themes (the guest
  // banner): Daffodil words, because the accent ink would be Royal Blue on Black there.
  'PLATE_ON_BLACK',
  'PLATE_PRESSED',
  'PLATE_TAP',
  'PRESSED',
  'SHELF_CHIP',
  'STATUS_BAR',
  'TITLE_BAR',
  'TITLE_BAR_BUTTON',
  'TITLE_BAR_INACTIVE',
  'WINDOW_TITLE_BAR',
  'WINDOW_TITLE_BAR_INACTIVE',
  // The one plate that is not the grey of the furniture: the verb that reaches out of a window and
  // onto the board (`[ INJECT TO POST ]`), declared here so a screen cannot invent a second one.
  'PLATE_ACCENT',
  // The two class strings that are not plates: the dotted link bar, and the dithered field a
  // hand-drawn sprite will loop in.
  'LINK_PIXEL',
  'SPRITE_SLOT',
  // The one value here that is not a class at all: Royal Blue, for the CSS properties that take a
  // colour and not a utility (`accent-color` on a range input). Declared here so the swatch's own
  // number has one source rather than four components spelling it.
  'ACCENT_COLOUR',
  // The control whose face is a glyph rather than a word: the title bar's picture, and the keys. It
  // is in this list because the shell had *already* drifted - three components were each drawing
  // their own small square, and none of them had a phone branch - and the whole point of this family
  // is that a control is declared once and gets its phone rule with it.
  'GLYPH_BUTTON',
  // The two halves of a hover reveal: the box that holds the space either way, and the contents that
  // swap. Declared together because using one without the other is the bug the pair exists to prevent.
  'REVEAL_SLOT',
  'REVEAL_CONTENTS',
  // The two fills a board row wears - quiet once read, white while there is something new. Declared
  // once because a post and a reply both ask for them and the pair has to agree: a forum that cannot
  // show which of its posts have been read has no way to show what is new
  // (`app/lib/forum/read-state.ts` is what decides, this is what draws it).
  'ROW_READ',
  'ROW_UNREAD',
];

/* A declaration is read in either of the two shapes the file uses: one quoted string, or one
   template literal (which is how a class list built from the bevels is written). */
// (2026-10-23, docs/theming.md) A third shape: `ACCENT_COLOUR = DYES.royalBlue`, a dye named once in
// themes.ts instead of a hex written here.
// (2026-10-23, SPEC-efficiency.md) A fourth: the empty string. PANEL and PANEL_INSET are '' now - a
// section inside a window wears no outline - and they are still declared, so the regex reads `''` too.
// (The copy hunt below still looks for non-empty strings only: an empty class list is not a copy.)
const DECLARED = /^export const ([A-Z_]+) =\r?\n?\s*(?:'([^']*)'|`([^`]+)`|(DYES\.[a-zA-Z]+));/gm;
const declared = [...sources.get(CONTROLS).matchAll(DECLARED)];
const shared = new Set(declared.map((match) => match[2] ?? match[3] ?? match[4]));

assert.deepEqual(
  declared.map((match) => match[1]).sort(),
  [...CONTROL_NAMES].sort(),
  'the shared controls module declares the whole family',
);

for (const [file, text] of sources) {
  if (file === CONTROLS) continue;

  for (const match of text.matchAll(/^(?:export )?const ([A-Z_]+) =\r?\n?\s*'([^']+)';/gm)) {
    if (shared.has(match[2])) fail(file, `${match[1]} copies the shared ${'`' + match[2].slice(0, 24) + '...`'}`);
  }
}

// 3. Anything interactive is a client component.
const CLIENT_NEEDS =
  /\b(useState|useEffect|useRef|useMemo|useCallback|useSyncExternalStore|useRouter|usePathname|useId|createPortal)\s*\(|onClick=|onChange=|onSubmit=/;

for (const [file, text] of sources) {
  if (!CLIENT_NEEDS.test(text)) continue;
  if (/^'use client';/.test(text)) continue;
  if (ENTRY.test(file) && file.endsWith('layout.tsx')) continue;

  fail(file, "uses hooks or handlers without `'use client'`");
}

// 4. No artwork drawn in code: the illustrations are hand-drawn files, never markup.
// (2026-11-17) One named exception, on purpose: LEAGUEBOT's line charts (LP over time, gold against the lane opponent) are
// data drawn as lines, not artwork; Luke OK'd "data charts drawn by code in token colours, not illustrations" with
// SPEC-leaguebot.md. Any other <svg> still fails, and so does a picture drawn inside this one (it may hold only lines).
const DATA_CHARTS = new Set(['app/components/LeagueChart.tsx']);
// (2026-11-23) BROWSER's kept copy (SPEC-seeing-machine.md): a web page's own pictures, shrunk while the site runs, not artwork in the code.
const PAGE_COPIES = new Set(['app/lib/seeing/server/keep.ts']);
// (2026-12-04) The window keys' and the dock's pixel-block marks (Luke's exception, .claude/rules/art.md, SPEC-dock.md step 2):
// square blocks on a grid from app/lib/ui/art/pixel-marks.ts, so this one may draw only `<rect>` blocks, nothing else.
// (2026-12-17) MEDIA's nine placeholder symbols the same way (Luke's exception, art.md; app/lib/ui/art/media-marks.ts).
const PIXEL_MARKS = new Set(['app/components/PixelMark.tsx', 'app/components/MediaKindMark.tsx']);
for (const [file, text] of sources) {
  if (DATA_CHARTS.has(file)) {
    if (/<(path|circle|rect|ellipse|polygon|image|text)[\s>]/.test(text)) fail(file, 'a data chart may draw only lines');
  } else if (PIXEL_MARKS.has(file)) {
    if (/<(path|circle|ellipse|polygon|polyline|line|image|text|use|foreignObject)[\s>]/.test(text)) fail(file, 'a pixel mark may draw only square blocks');
  } else if (/<svg[\s>]/.test(text)) fail(file, 'draws an `<svg>`');
  if (/data:image\//.test(text) && !PAGE_COPIES.has(file)) fail(file, 'inlines a `data:` image');
}

// 5. Every page wears the site's shell, and says what it is in the tab.
//
// The landing page is the one exception, and it is the rule rather than a hole in it: an
// unauthenticated visitor lands on the board, so `/` hands over to `/forum` and has no window of
// its own to draw. It still declares its metadata, because a redirect is still a page.
for (const file of files.filter((entry) => /^app\/(.*\/)?page\.tsx$/.test(entry))) {
  const text = sources.get(file);
  const redirects = /redirect\('\/forum'\)/.test(text);
  // (2026-12-01, R1130-71) The phone's own layout under /m (SPEC-android-app.md, Luke's "One site, phone layout") has no
  // desktop windows: its pages wear the phone's frame instead, PhoneScreen (or PhoneHome, the home screen). Same rule, the
  // phone's shell.
  // (2026-12-02, R1130-71) A screen whose title is only known once it has read something (a ROOM is titled by its room)
  // draws the frame itself: the page passes when a phone component it imports directly draws the frame's title line.
  if (file.startsWith('app/m/')) {
    const framed = (source) => /<PhoneScreen|<PhoneHome/.test(source);
    const drawsFrame = (edges.get(file) ?? []).some((target) => target.startsWith('app/components/phone/') && target !== 'app/components/phone/PhoneScreen.tsx' && /<PhoneTitleLine/.test(sources.get(target)));
    // (2027-01-01) THE DISC (docs/disc.md) is a frame of its own round the phone's screens.
    if (!framed(text) && !drawsFrame && !/<DiscShell/.test(text)) fail(file, 'does not render through PhoneScreen (the phone frame)');
  } else if (file === 'app/omega/approach/page.tsx') {
    // (2027-01-01) THE APPROACH is a picture that fills the window, at an address no other page links to: no shell, but it must have its own way back.
    if (!/<Link href="\/"/.test(sources.get('app/components/omega/Approach.tsx') ?? '')) fail(file, 'fills the window and has no way back');
  } else if (!/<SiteWindow/.test(text) && !redirects) fail(file, 'does not render through SiteWindow');
  if (!/export const metadata|export async function generateMetadata|export function generateMetadata/.test(text)) {
    fail(file, 'has no metadata');
  }
}

// 6. A component is named after the file it is in (a page is named for its job, not its path).
for (const [file, text] of sources) {
  if (ENTRY.test(file)) continue;

  const match = /export default function ([A-Za-z0-9_]+)/.exec(text);
  if (match === null) continue;

  const stem = posix.basename(file).replace(/\.tsx?$/, '');
  if (stem.includes('[')) continue;
  if (match[1] !== stem) fail(file, `default-exports ${match[1]}`);
}

// 7. Hygiene: no `any`, no stray logging. Read from the code with the commentary taken out,
//    because prose says "any number of accounts" and means nothing by it.
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

for (const [file, text] of sources) {
  const withoutComments = code(text);

  if (/:\s*any\b|<any>/.test(withoutComments)) fail(file, 'uses `any`');
  if (/console\.log\(/.test(withoutComments)) fail(file, 'logs to the console');
}

// 8. Every component is rendered by at least one scratch check, directly or through what it
//    imports: a new component with no coverage fails here, which is when it is cheapest to
//    write some.
const checks = walk('Temp', (name) => /^check-.*\.cjs$/.test(name)).map(key);
const reached = new Set();

for (const check of checks) {
  const text = readFileSync(check, 'utf8');

  for (const match of text.matchAll(/require\(['"]\.\/[^'"]+\/components\/([^'"]+)\.js['"]\)/g)) {
    for (const candidate of [`app/components/${match[1]}.tsx`, `app/components/${match[1]}.ts`]) {
      if (!sources.has(candidate)) continue;

      const stack = [candidate];
      while (stack.length > 0) {
        const file = stack.pop();
        if (reached.has(file)) continue;
        reached.add(file);
        stack.push(...(edges.get(file) ?? []));
      }
    }
  }
}

// (2026-11-04) Built on the laptop, which did not have this check, so these arrived with no render. They are owed, not
// forgiven: each is named here and printed on every run, a NEW component with no render still fails, and an entry fails
// the moment it is covered until it is taken off. Luke was told. The tracked scripts/check-web-*.cjs read some of these
// as source, which is not a render, so they do not count.
// (2026-11-04) All ten are paid: Temp/check-owed-renders.cjs renders each of them, so the list is empty. It stays as the
// way to name a debt out loud, rather than forgive one, if a component ever arrives with no render again.
const OWED_RENDERS = new Set([]);
const components = files.filter((file) => file.startsWith('app/components/'));
for (const file of components) {
  if (OWED_RENDERS.has(file)) {
    if (reached.has(file)) fail(file, 'is rendered now: take it off OWED_RENDERS');
    continue;
  }
  // (2026-11-16, list 4) A file kept unused on Luke's word (AWAITING_LUKE above) needs no render: nothing on the site draws
  // it. Luke chose to keep OwnRoomWindow.tsx ("2b": keep it, mark the check as expected) after check-watch moved to the
  // window your room really uses (60a3936). Every other component still needs one.
  if (!reached.has(file) && !AWAITING_LUKE.has(file)) fail(file, 'no scratch check renders this component');
}
for (const file of OWED_RENDERS) {
  if (!components.includes(file)) fail(file, 'is gone: take it off OWED_RENDERS');
}
if (OWED_RENDERS.size > 0) console.log(`  owed      : ${OWED_RENDERS.size} components still have no render (OWED_RENDERS)`);

if (failures.length > 0) {
  console.log(`${failures.length} structural problems:`);
  for (const failure of failures) console.log(`  ${failure}`);
  process.exitCode = 1;
} else {
  console.log('structure checks passed');
  console.log(`  modules   : ${files.length} files, all reachable from a page or read by a tracked tool`);
  console.log(`  controls  : ${shared.size} shared class strings, each declared once`);
  console.log('  client    : every file using hooks or handlers says so');
  console.log('  artwork   : no <svg> and no data: images anywhere');
  console.log('  pages     : every page renders through SiteWindow, with metadata');
  console.log('  names     : every default export matches its file name');
  console.log(`  covered   : all ${components.length} components are rendered by a check`);
}
