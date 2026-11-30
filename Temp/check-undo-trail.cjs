/*
 * The undo trail behind the top bar's arrows (Luke, 2026-11-14: "make the back button in the top left not only go back on to the last
 * page you were on but act like a general undo button, for every function such as expanding even, with the other button acting in
 * reverse"). The trail's own rules, with no browser: the order of steps, redo, what a new step does to redo, the limit, stepping past
 * what is gone, and never pretending to undo what was sent. The browser's side is driven by Temp/browse drives, locally.
 *   npx tsc app/lib/ui/undo-trail.ts app/lib/ui/window-slot.ts --rootDir app --outDir Temp/undo-trail-out --module commonjs --target es2021 --lib es2021,dom,dom.iterable --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { createTrail, trailWords, pageWords, SENT_NOTICE, TRAIL_LIMIT, windowSlotChanged } = require('./undo-trail-out/lib/ui/undo-trail.js');
const { createWindowSlot } = require('./undo-trail-out/lib/ui/window-slot.js');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\r\n/g, '\n');

/** A thing that can be open or shut, and a step that opens it. `gone` makes it vanish from the page. */
function fold(name) {
  const thing = { open: false, gone: false };
  const set = (open) => () => {
    if (thing.gone || thing.open === open) return 'gone';
    thing.open = open;
    return 'done';
  };
  const opened = () => {
    thing.open = true;
    return { kind: 'view', undoWords: `CLOSE ${name}`, redoWords: `OPEN ${name}`, undo: set(false), redo: set(true) };
  };
  return { thing, opened };
}

// 1. Steps are undone newest first, and redone in the order they were undone.
const trail = createTrail();
assert.deepEqual(trail.state(), { steps: 0, undoWords: null, undoKind: null, redoWords: null, redoKind: null, notice: null }, 'an empty trail has nothing to say');
const filters = fold('FILTERS');
const thread = fold('THREAD');
let told = 0;
trail.subscribe(() => { told += 1; });
trail.record(filters.opened());
trail.record(thread.opened());
assert.equal(told, 2, 'whoever draws the arrows is told of each step');
assert.equal(trail.state().undoWords, 'CLOSE THREAD', 'the arrow says what the next undo will do');
assert.equal(trail.state().redoWords, null, 'and there is nothing to redo yet');
assert.equal(trail.undo(), true);
assert.equal(thread.thing.open, false, 'the newest step is undone first');
assert.equal(filters.thing.open, true, 'and only that one');
assert.equal(trail.state().undoWords, 'CLOSE FILTERS');
assert.equal(trail.state().redoWords, 'OPEN THREAD', 'the other arrow says what redo will do');
assert.equal(trail.undo(), true);
assert.equal(filters.thing.open, false);
assert.equal(trail.state().steps, 0, 'nothing left to undo');
assert.equal(trail.undo(), false, 'and a press then does nothing');
assert.equal(trail.redo(), true);
assert.equal(filters.thing.open, true, 'redo goes back the other way, oldest undone last');
assert.equal(trail.redo(), true);
assert.equal(thread.thing.open, true);
assert.equal(trail.redo(), false, 'and stops when everything is done again');

// 2. A new step after an undo clears what could have been redone, as an editor does.
trail.undo();
assert.equal(trail.state().redoWords, 'OPEN THREAD');
const comms = fold('COMMS');
trail.record(comms.opened());
assert.equal(trail.state().redoWords, null, 'a new step clears the redo side');
assert.equal(trail.redo(), false);
assert.equal(thread.thing.open, false, 'so the undone thread stays folded');

// 3. A control that has gone from the page, or is already the way undo would leave it, is stepped past: the press undoes the thing before.
const a = fold('A');
const b = fold('B');
const c = fold('C');
const skipping = createTrail();
skipping.record(a.opened());
skipping.record(b.opened());
skipping.record(c.opened());
c.thing.gone = true;
b.thing.open = false;
assert.equal(skipping.undo(), true, 'one press');
assert.equal(a.thing.open, false, 'steps past the two that cannot be undone and undoes the one that can');
assert.equal(skipping.state().steps, 0);
assert.equal(skipping.state().redoWords, 'OPEN A', 'and only what was really undone can be redone');

// 4. What was sent is never undone, and never pretended: one line, and the press goes on to the thing before.
const sending = createTrail();
const menu = fold('MENU');
sending.record(menu.opened());
sending.record({ kind: 'sent', undoWords: SENT_NOTICE, redoWords: SENT_NOTICE, undo: () => { throw new Error('a sent step must never be run'); }, redo: () => { throw new Error('nor redone'); } });
assert.equal(sending.state().steps, 2);
assert.equal(sending.state().undoWords, null, 'the arrow does not promise to undo a sent thing');
assert.equal(sending.undo(), true, 'the press still undoes something: the thing before');
assert.equal(menu.thing.open, false);
assert.equal(sending.state().notice, "CAN'T UNDO: SENT", 'and says so in one line');
assert.equal(sending.state().redoWords, 'OPEN MENU', 'the sent thing is not on the redo side either');
sending.clearNotice();
assert.equal(sending.state().notice, null, 'the line goes away');
const onlySent = createTrail();
onlySent.record({ kind: 'sent', undoWords: SENT_NOTICE, redoWords: SENT_NOTICE, undo: () => 'gone', redo: () => 'gone' });
assert.equal(onlySent.undo(), false, 'with nothing before it, nothing is undone');
assert.equal(onlySent.state().notice, SENT_NOTICE, 'and the reader is told why');
assert.equal(onlySent.state().steps, 0);

// 5. Pages are steps like any other, named as back and forward.
const pages = createTrail();
let at = '/forum';
pages.record({ kind: 'page', undoWords: `BACK TO ${pageWords('/media?q=dune')}`, redoWords: `FORWARD TO ${pageWords('/forum')}`, undo: () => { at = '/media'; return 'done'; }, redo: () => { at = '/forum'; return 'done'; } });
assert.equal(pages.state().undoWords, 'BACK TO MEDIA');
assert.equal(pages.state().undoKind, 'page', 'so the arrow can keep its plain name, Back');
pages.undo();
assert.equal(at, '/media');
assert.equal(pages.state().redoWords, 'FORWARD TO FORUM');
// Going back by the browser's own key: the trail forgets back through its newest page step, so it never undoes things on a page left behind.
const mixed = createTrail();
const one = fold('ONE');
const two = fold('TWO');
mixed.record(one.opened());
mixed.record({ kind: 'page', undoWords: 'BACK TO MEDIA', redoWords: 'FORWARD TO FORUM', undo: () => 'done', redo: () => 'done' });
mixed.record(two.opened());
mixed.wentBackOutside();
assert.equal(mixed.state().steps, 1, 'the page step and what came after it are forgotten');
assert.equal(mixed.state().undoWords, 'CLOSE ONE', 'what was done on the page gone back to is still there to undo');
assert.equal(mixed.state().redoWords, null);

// 6. The trail has a length: the oldest steps fall off the far end.
assert.equal(TRAIL_LIMIT, 100);
const long = createTrail(3);
const folds = ['P', 'Q', 'R', 'S'].map(fold);
for (const each of folds) long.record(each.opened());
assert.equal(long.state().steps, 3, 'no longer than its limit');
long.undo();
long.undo();
long.undo();
assert.equal(long.undo(), false);
assert.equal(folds[0].thing.open, true, 'the oldest step fell off, so it is not undone');

// 7. Names: a control's words become a few plain capitals, the same whichever way the control is drawn.
assert.equal(trailWords('[ + FILTERS ]'), 'FILTERS');
assert.equal(trailWords('[ − FILTERS ]'), 'FILTERS', 'open or shut, the same name, so the control can be found again');
assert.equal(trailWords('[ COMMS ] ▾'), 'COMMS');
assert.equal(trailWords('About pins'), 'ABOUT PINS');
assert.equal(trailWords('[+] STREAM :: TEST ACCOUNT A :: 2026-11-14 0 REPLIES and a great deal more'), 'STREAM TEST ACCOUNT A', 'a long row is cut at a word');
assert.equal(trailWords('▾'), 'THIS', 'a bare mark still has something to be called');
assert.equal(pageWords('/'), 'HOME');
assert.equal(pageWords('/profile/abc?x=1'), 'PROFILE');

// 8. A window's store tells the trail, but nothing is recorded where there is no browser listening (the server, this check).
const slot = createWindowSlot({ open: false });
slot.set({ open: true });
assert.deepEqual(slot.state(), { open: true }, 'the store still works as before');
assert.doesNotThrow(() => windowSlotChanged({ open: false }, { open: true }, () => ({ open: true }), () => undefined));

// 9. The rules the browser's side keeps, read from the source.
const source = read('app/lib/ui/undo-trail.ts');
assert.match(source, /const TOGGLES = 'button\[aria-expanded\], \[role="button"\]\[aria-expanded\], summary';/, 'every fold on the site is seen by one listener, by what the markup says');
assert.match(source, /form\.getAttribute\('role'\) === 'search'/, "a search box's form is not a send");
assert.match(source, /if \(way === null \|\| typingIn\(event\.target\)\) return;/, "Ctrl+Z in a text box is left to the browser");
assert.match(source, /event\.defaultPrevented \|\| document\.querySelector\(OWN_UNDO\) !== null/, 'and a tool with its own undo keeps the key');
assert.match(source, /if \(inRoom\(before\) \|\| inRoom\(after\)\) return;/, "a stream room's window is never put back by the arrows");
assert.match(source, /whileReplaying\(\(\) => found\.click\(\)\)/, 'undo presses the same control again, so a window that asks before closing still asks');
const arrows = read('app/components/SiteArrows.tsx');
assert.match(arrows, /useEffect\(\(\) => startUndoTrail\(\), \[\]\)/, 'the arrows start the listening');
assert.ok(arrows.includes('if (hasSteps && (undoStep() || undoTrailState().notice !== null)) return;') && arrows.includes('goSiteHistory(-1);'), "with nothing in the trail, or nothing left in it that can still be undone, they are the site's back and forward, as before");
assert.match(arrows, /disabled=\{!undoes && !back\}/, 'and each goes quiet when it has nothing to do');
assert.match(arrows, /role="status"/, 'the one-line notice is read out');
const slotSource = read('app/lib/ui/window-slot.ts');
assert.ok(slotSource.includes('watcher?.(before, next, () => state,'), 'the window store tells whoever is watching, and lets them see what the store holds now');
// The store must stay loadable by everything: about seventy checks compile it for an older target, and an import of the trail
// (which needs a browser's newer types) broke every one of them on the first build. The trail asks the store, never the reverse.
assert.doesNotMatch(slotSource, /from '\.\/undo-trail'/, 'the window store does not import the trail');
assert.ok(source.includes('watchWindowSlots(windowSlotChanged);'), 'the trail asks to watch the stores when it starts in a browser');
assert.doesNotMatch(source, /new WeakRef\(|typeof WeakRef/, 'and names nothing newer than the rest of the site compiles with');
// A watcher hears of a write, can read the store, and can write a state back without hearing of that write.
const { watchWindowSlots } = require('./undo-trail-out/lib/ui/window-slot.js');
const heard = [];
const watched = createWindowSlot({ open: false });
watchWindowSlots((was, now, current, restore) => { heard.push([was, now, current()]); if (heard.length === 1) restore({ open: false, put: 'back' }); });
watched.set({ open: true });
assert.deepEqual(heard, [[{ open: false }, { open: true }, { open: true }]], 'the watcher is told what was, what is, and can read the store');
assert.deepEqual(watched.state(), { open: false, put: 'back' }, 'and what it writes back lands without it being told again');
watchWindowSlots(null);
// Found by a fresh-context review of the first build (2026-11-14), each held here so it cannot come back:
assert.ok(source.includes("openOf(now) === wantOpen || inRoom(now)) return 'gone';"), 'a window already the way a step would leave it, or one that has since become a stream room, is stepped past and never written over');
assert.ok(source.includes(`found.closest(OWN_UNDO) !== null || found.matches('[type="submit"]') ? null : found;`), 'a key that sends is never pressed again by the trail');
assert.ok(source.includes("if (started || typeof window === 'undefined') return;"), 'the listening starts once and stays for the life of the tab, so a page with no arrows on it loses no step');
assert.ok(source.includes("+ step] === undefined) return 'gone';"), 'a page step with nowhere to go is stepped past, and nothing is waited for');
assert.ok(source.includes("const parts = folded ? mine.parts.filter((part) => part.kind !== 'window') : mine.parts;"), 'a press that folded something and opened a window through it is one step, undone through the fold');
assert.ok(source.includes('if (mine.pending > 0) {'), 'and a slow frame does not split one press into two steps');
assert.ok(source.includes('Weak === undefined ? { deref: (): Element | undefined => control }'), 'an old browser without WeakRef is not broken by a press');

// 10. The second step (Luke, 2026-11-15): a pick among a panel's choices, where the panel's owner has marked the group.
const { picksMoved, pickWords } = require('./undo-trail-out/lib/ui/undo-trail.js');
const picks = (entries) => new Map(entries);
const start = picks([['WHERE FROM', ['SOURCE ALL']], ['WHAT KIND', ['TYPE ALL']], ['VIEW', ['VIEW LIST']]]);
const video = picks([['WHERE FROM', ['SOURCE ALL']], ['WHAT KIND', ['TYPE VIDEO']], ['VIEW', ['VIEW LIST']]]);
assert.equal(picksMoved(start, picks([...start])), false, 'the same picks have not moved');
assert.equal(picksMoved(start, video), true, 'one row picked differently is a change');
assert.equal(picksMoved(start, picks([...start].slice(0, 2))), false, 'a group that has gone from the page (a page change) is not a pick');
assert.equal(picksMoved(picks([]), start), false, 'nor is one that has just arrived');
assert.equal(pickWords(video, start), 'PICK TYPE ALL', 'undoing a pick says which choice comes back');
assert.equal(pickWords(start, video), 'PICK TYPE VIDEO', 'and redoing says which is picked again');
// A quick pick moves two rows with one press: it is one step, named for the first row it puts back.
const quick = picks([['WHERE FROM', ['SOURCE YOUTUBE']], ['WHAT KIND', ['TYPE VIDEO']], ['VIEW', ['VIEW LIST']]]);
assert.equal(pickWords(quick, start), 'PICK SOURCE ALL');
// A switch in a group (on, then nothing on) is let go again.
assert.equal(pickWords(picks([['MOOD', ['MOOD ON']]]), picks([['MOOD', []]])), 'UNPICK MOOD ON');
assert.ok(source.includes("const PICK_GROUPS = '[data-undo-picks]';") && source.includes("const PICK_KEYS = 'button[aria-pressed]';"), 'only keys inside a group its owner marked are ever pressed by the trail: an unmarked like or follow key never is');
// Found by the first local drive: presses made in one breath each started from the same old picture, so the second wiped out the
// first, and a row still drawing its old state was pressed back again. Presses are spaced, and a second look never lets go.
assert.ok(source.includes('setTimeout(() => go(presses, pass), PICK_GAP_MS);'), 'picks are put back one press at a time, with a moment for the page to draw between');
assert.ok(source.includes('const extra = missing.length > 0 || !lettingGo ? [] :'), 'in a one-of-many row only the choice that should be on is pressed, never the one that should be off');
assert.ok(source.includes('const more = pass < 3 ? pressesToward(want, false) : [];'), 'a second look only presses what is still missing, a few times at most');
assert.ok(source.includes("const picksBefore = document.querySelector(PICK_GROUPS) === null || event.target.closest(OWN_UNDO) !== null ? null : picksNow();"), 'the marked groups are read on any press, since a quick pick or a reset key sets rows it does not sit in');
// MEDIA's marks: every FILTERS row (one place), VIEW's four choices, ORDER's four.
assert.ok(read('app/components/WebFilterFold.tsx').includes('data-filter-row={label} data-undo-picks={label}'), "every FILTERS row is marked, in the row's own component");
assert.ok(read('app/components/WebViewKey.tsx').includes('data-view-key data-undo-picks="VIEW"'), "VIEW's choices are marked");
assert.ok(read('app/components/WebStream.tsx').includes('data-undo-picks="ORDER" className="flex flex-col items-start gap-1 py-1" data-order-panel>'), "ORDER's choices are marked");
// Not marked, on purpose: the quick picks and the top row's KINO only set the rows above, which are; marking them too would have two
// groups answering for one choice.
const stream = read('app/components/WebStream.tsx');
assert.doesNotMatch(stream, /data-quick-picks data-undo-picks|data-top-row data-undo-picks/, 'the quick picks and the top row are not marked themselves');

// 11. A link's address is written from inside Next's `useInsertionEffect` (2026-11-30: "useInsertionEffect must not schedule
// updates"): the trail takes the page change in at once, but tells whoever draws the arrows only a microtask later.
{
  const { startUndoTrail, subscribeToUndoTrail, undoTrailState } = require('./undo-trail-out/lib/ui/undo-trail.js');
  const real = globalThis.queueMicrotask;
  const later = [];
  let entryChanged = null;
  const navigation = { currentEntry: { index: 0 }, entries: () => [1, 2], addEventListener: (type, listener) => void (entryChanged = listener) };
  const location = { pathname: '/forum', search: '' };
  globalThis.window = { navigation, location, addEventListener: () => undefined };
  globalThis.document = { addEventListener: () => undefined };
  globalThis.queueMicrotask = (job) => void later.push(job);
  startUndoTrail();
  let told = 0;
  subscribeToUndoTrail(() => (told += 1));
  navigation.currentEntry = { index: 1 };
  location.pathname = '/media';
  entryChanged();
  assert.equal(told, 0, 'nothing is redrawn while the address is being written');
  later.splice(0).forEach((job) => job());
  assert.deepEqual([told, undoTrailState().steps, undoTrailState().undoKind], [1, 1, 'page'], 'then the page change is a step');
  navigation.currentEntry = { index: 0 };
  location.pathname = '/forum';
  entryChanged();
  assert.equal(told, 1, 'going back some other way waits the same way');
  later.splice(0).forEach((job) => job());
  assert.deepEqual([told, undoTrailState().steps], [2, 0], 'and then the trail forgets that step');
  globalThis.queueMicrotask = real;
  delete globalThis.window;
  delete globalThis.document;
}

console.log('undo trail: newest first, redo in reverse, a new step clears redo, gone steps and sent things stepped past, 100 long: OK');
