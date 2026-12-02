/*
 * LEAGUEBOT 20 on screen, features 17 and 19 (SPEC-leaguebot-20.md, push 5): each panel drawn to markup from made-up
 * opened games (Temp/leaguebot-20-next-fixture.cjs: no real person) and read. (The arithmetic is
 * Temp/check-leaguebot-20-next.cjs. Pressing the keys needs a real browser: the drive, once the panels are mounted.)
 *   npx tsc app/components/LeagueHabits.tsx app/components/LeagueOneThing.tsx --rootDir app --outDir Temp/leaguebot-20-next-render-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule --strict
 *   node Temp/check-leaguebot-20-next-render.cjs
 *
 * - 17 HABITS: one sentence first (the heading); a row a habit with the usual, what it rests on, the newest game and a
 *   sign WITH a word; the one that stands out says STANDS OUT in words; FEW GAMES in words with no sign; deaths by five
 *   minutes as plain numbers; the stat words through main's icon seam (a word Riot has no icon for stays a word); no
 *   opened games draws the sentence and no table
 * - 19 ONE THING: ONE sentence and one key; nothing at all when the numbers are thin; once kept, the same sentence with
 *   whether it happened in words, and the key to pick the next; another player's kept thing is not shown
 * - every panel: no drawing by code (no svg, canvas, inline style), every key a real button
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const F = require('./leaguebot-20-next-fixture.cjs');

const el = React.createElement;
const OUT = path.join(__dirname, 'leaguebot-20-next-render-out');
const C = (name) => require(path.join(OUT, 'components', `${name}.js`)).default;
const Habits = C('LeagueHabits');
const OneThing = C('LeagueOneThing');
const O = require(path.join(OUT, 'lib', 'leaguebot', 'improve', 'one-thing.js'));

let passed = 0;
const check = (label, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${label}`);
};
const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const count = (markup, re) => (markup.match(re) ?? []).length;
const inside = (markup, attr) => text(new RegExp(`<p[^>]*${attr}[^>]*>(.*?)</p>`).exec(markup)?.[1] ?? '');
const rowMarkup = (markup, key) => new RegExp(`<tr[^>]*data-habit="${key}"[^>]*>(.*?)</tr>`).exec(markup)?.[1] ?? '';
const pages = [];
const draw = (node) => {
  const markup = renderToStaticMarkup(node);
  pages.push(markup);
  return markup;
};
const { T0, book, six } = F;
const HOUR = 3600 * 1000;
const WHO = 'euw:Tin Whistle#OAK';

// --- 17 HABITS ---
const usual = draw(el(Habits, { games: six, book }));

check('17: one sentence first, as the heading, before the table', () => {
  assert.equal(inside(usual, 'data-habits-headline'), 'The habit that stands out: in 8 of your 17 deaths (47%) you were carrying over 1,000 gold, about, over your last 6 opened games.');
  assert.ok(/<p class="[^"]*text-heading[^"]*" data-habits-headline/.test(usual));
  assert.ok(usual.indexOf('data-habits-headline') < usual.indexOf('<table'));
  assert.equal(count(usual, /<table/g), 1);
  assert.ok(text(usual).includes('YOUR HABITS, FROM 6 OPENED GAMES (6 WITH THE WHOLE GAME)'));
});

check('17: a row a habit: the usual, what it rests on, the newest game, and a sign WITH a word', () => {
  assert.equal(count(usual, /<tr[^>]*data-habit="/g), 6);
  assert.equal(text(rowMarkup(usual, 'unspent')), 'DEATHS WITH OVER 1,000 GOLD UNSPENT (ABOUT) · STANDS OUT 47% 8 OF 17 DEATHS (47%) 2 DEATHS ▲ +0.7 MORE THAN USUAL');
  assert.equal(text(rowMarkup(usual, 'firstWard')).replace(/^.*?(?=2:10)/, ''), '2:10 MEDIAN OF 5 GAMES · NO WARD IN 1 1:35 ▼ -0:35 EARLIER THAN USUAL');
  assert.equal(text(rowMarkup(usual, 'deathBand')).replace(/^.*?(?=10:00)/, ''), '10:00 TO 15:00 7 OF 17 DEATHS (41%) 1 DEATH THEN = SAME AS USUAL');
  // Every sign has a word after it: never a sign alone.
  for (const m of usual.matchAll(/<td[^>]*data-habit-word[^>]*>(.*?)<\/td>/g)) assert.ok(/^[▲▼=] .*[A-Z]{4}/.test(text(m[1])), m[1]);
  assert.equal(count(usual, /data-habit-stands/g), 1);
});

check('17: deaths by five minutes as plain numbers, and where the numbers come from', () => {
  assert.equal(inside(usual, 'data-habit-bands'), 'DEATHS BY FIVE MINUTES: 0:00 TO 5:00 · 0 | 5:00 TO 10:00 · 3 | 10:00 TO 15:00 · 7 | 15:00 TO 20:00 · 3 | 20:00 TO 25:00 · 1 | 25:00 TO 30:00 · 1 | 30:00 TO 35:00 · 2');
  assert.ok(text(usual).includes('READ FROM THE GAMES YOU HAVE OPENED IN REVIEW, WHICH THIS BROWSER KEEPS.'));
  assert.ok(text(usual).includes('ABOUT RIGHT, NOT EXACT'));
});

check("17: the stat words go through main's icon seam: Riot's icon where it has one, the word alone where it has none", () => {
  // Gold, vision, the game clock and CS have an icon; DEATHS has none (three rows).
  assert.equal(count(usual, /data-stat-icon="shown"/g), 4);
  for (const key of ['unspent', 'firstWard', 'firstBack', 'csAt10']) assert.equal(count(rowMarkup(usual, key), /data-stat-icon="shown"/g), 1, key);
  for (const key of ['deathBand', 'deathPlace']) assert.equal(count(rowMarkup(usual, key), /<img|data-stat-icon/g), 0, key);
  for (const m of usual.matchAll(/<img([^>]*)>/g)) {
    assert.ok(/alt=""/.test(m[1]), 'the icon is decoration');
    assert.ok(/src="https:\/\/raw\.communitydragon\.org\//.test(m[1]), "Riot's own file, from Community Dragon");
  }
});

check('17: FEW GAMES in words with no sign and nothing standing out; no item prices says so', () => {
  const few = draw(el(Habits, { games: six.slice(0, 4), book }));
  assert.equal(inside(few, 'data-habits-headline'), 'Few games: 4 opened games carry the whole game, and habits need 5.');
  assert.equal(count(few, /<td[^>]*data-habit-word[^>]*>FEW GAMES<\/td>/g), 6);
  assert.ok(!/[▲▼]/.test(few));
  assert.equal(count(few, /data-habit-stands/g), 0);
  const bare = draw(el(Habits, { games: six, book: null }));
  assert.ok(text(rowMarkup(bare, 'unspent')).endsWith('- NO ITEM PRICES YET - NO NUMBER'));
  assert.equal(count(rowMarkup(bare, 'deathBand'), /data-habit-stands/g), 1);
});

check('17: no opened games draws the sentence and no table', () => {
  const none = draw(el(Habits, { games: [], book }));
  assert.equal(inside(none, 'data-habits-headline'), 'No opened games yet: each game you open in REVIEW is read here for your habits.');
  assert.equal(count(none, /<table|data-habit-bands/g), 0);
});

// --- 19 ONE THING ---
const noGoals = { list: () => [] };
const things = (kept) => {
  const storage = F.memory();
  const store = O.createThingStore(storage, O.thingKey('mock'));
  if (kept) store.keep(kept.who, kept.thing, kept.setAt);
  return store;
};
const props = (over = {}) => ({ who: WHO, source: 'mock', matches: [], opened: six, book, goalStore: noGoals, store: things(null), ...over });
const HABIT = 'Next game, go back and spend before a fight when you hold over 1,000 gold: in 8 of your 17 deaths over your last 6 opened games you were carrying that much, about.';

check('19: ONE sentence, as the heading, and one key to keep it', () => {
  const offered = draw(el(OneThing, props()));
  assert.ok(/data-one-thing="offered"/.test(offered));
  assert.equal(inside(offered, 'data-one-thing-sentence'), HABIT);
  assert.ok(/<p class="[^"]*text-heading[^"]*" data-one-thing-sentence/.test(offered));
  assert.equal(count(offered, /data-one-thing-sentence/g), 1);
  assert.equal(count(offered, /<button/g), 1);
  assert.ok(/<button[^>]*data-one-thing-keep[^>]*>\[ I'LL TRY THIS NEXT GAME \]<\/button>/.test(offered.replace(/&#x27;/g, "'")));
  // The line the verdict is said on is there from the start, blank: keeping the thing must not push the page down.
  assert.ok(/<p[^>]*role="status"[^>]*data-one-thing-verdict="none"[^>]*>\u00a0<\/p>/.test(offered), 'the verdict line is drawn blank before anything is kept');
  assert.equal(count(offered, /data-one-thing-verdict/g), 1);
  // R1202-02: the fixed-rule line is said on the key itself (its explanation), no longer a line of its own.
  assert.ok(/<button[^>]*data-explain-note="ONE THING ONLY, PICKED BY A FIXED RULE FROM YOUR OWN GOALS AND HABITS[^"]*"[^>]*data-one-thing-keep/.test(offered) || /<button[^>]*data-one-thing-keep[^>]*data-explain-note="ONE THING ONLY, PICKED BY A FIXED RULE FROM YOUR OWN GOALS AND HABITS/.test(offered), 'the key says how the one thing is picked');
  assert.ok(!text(offered).includes('PICKED BY A FIXED RULE'), 'and it is not a line of its own any more');
});

check('19: his own goal comes before the habit', () => {
  const goal = { id: 'deathsMax-1', kind: 'deathsMax', target: 5, setAt: T0 - 10 * HOUR };
  const since = [7, 4, 8, 9].map((deaths, i) => F.match(`A${4 - i}`, T0 - (i + 1) * HOUR, { deaths }));
  const offered = draw(el(OneThing, props({ matches: since, goalStore: { list: () => [goal] } })));
  assert.equal(inside(offered, 'data-one-thing-sentence'), 'Next game, go for your own goal, 5 deaths or fewer: it was ticked in 1 of the 4 games since you set it.');
});

check('19: when the numbers are thin it draws nothing at all', () => {
  assert.equal(renderToStaticMarkup(el(OneThing, props({ opened: six.slice(0, 4) }))), '');
  assert.equal(renderToStaticMarkup(el(OneThing, props({ opened: F.plainSix() }))), '');
  assert.equal(renderToStaticMarkup(el(OneThing, props({ opened: [] }))), '');
});

check('19: once kept, the same sentence with whether it happened in words, and the key to pick the next', () => {
  const thing = { from: 'habit', key: 'unspent', sentence: HABIT };
  const waiting = draw(el(OneThing, props({ store: things({ who: WHO, setAt: T0, thing }) })));
  assert.ok(/data-one-thing="kept"/.test(waiting));
  assert.equal(inside(waiting, 'data-one-thing-sentence'), HABIT);
  assert.equal(inside(waiting, 'data-one-thing-verdict="waiting"'), 'KEPT FOR YOUR NEXT GAME.');
  assert.ok(/<button[^>]*data-one-thing-next[^>]*>\[ LET IT GO \]<\/button>/.test(waiting));
  const next = F.match('N1', T0 + HOUR);
  const unread = draw(el(OneThing, props({ matches: [next], store: things({ who: WHO, setAt: T0, thing }) })));
  assert.equal(inside(unread, 'data-one-thing-verdict="unread"'), 'OPEN YOUR NEXT GAME IN REVIEW TO SEE WHETHER IT HAPPENED.');
  const opened = [{ at: T0 + HOUR, review: F.review('N1', { deaths: [[700, 'R', F.J], [900, 'P', F.J]] }) }, ...six];
  const not = draw(el(OneThing, props({ matches: [next], opened, store: things({ who: WHO, setAt: T0, thing }) })));
  assert.equal(inside(not, 'data-one-thing-verdict="not"'), '- NOT THIS GAME: 1 DEATH WITH OVER 1,000 GOLD UNSPENT');
  assert.ok(/<button[^>]*data-one-thing-next[^>]*>\[ PICK THE NEXT ONE \]<\/button>/.test(not));
  const did = draw(el(OneThing, props({ matches: [next], opened: [{ at: T0 + HOUR, review: F.review('N1', { deaths: [[700, 'P', F.J]] }) }, ...six], store: things({ who: WHO, setAt: T0, thing }) })));
  assert.equal(inside(did, 'data-one-thing-verdict="happened"'), '# IT HAPPENED: NO DEATH WITH OVER 1,000 GOLD UNSPENT');
  assert.ok(/role="status"/.test(did));
  for (const page of [waiting, unread, not, did]) assert.equal(count(page, /<button/g), 1);
  // What was kept stays on screen even when today's numbers would pick something else (here: the habit above).
  const older = { from: 'habit', key: 'firstWard', sec: 180, sentence: 'Next game, place your first ward before 3:00: it usually goes down at 4:00 over your last 6 opened games.' };
  const still = draw(el(OneThing, props({ store: things({ who: WHO, setAt: T0, thing: older }) })));
  assert.equal(inside(still, 'data-one-thing-sentence'), older.sentence, 'the kept sentence, not a fresh pick');
});

check("19: another player's kept thing is not shown: the window offers this player's own", () => {
  const thing = { from: 'habit', key: 'firstWard', sec: 180, sentence: 'Next game, place your first ward before 3:00: somebody else.' };
  const other = draw(el(OneThing, props({ store: things({ who: 'euw:Brass Button#ELM', setAt: T0, thing }) })));
  assert.ok(/data-one-thing="offered"/.test(other));
  assert.equal(inside(other, 'data-one-thing-sentence'), HABIT);
});

check('every panel: no drawing by code, every key a real button, no score of ours', () => {
  assert.ok(pages.length >= 11);
  for (const markup of pages) {
    assert.ok(!/<svg|<canvas|style="/.test(markup), 'no svg, canvas or inline style');
    for (const m of markup.matchAll(/<button([^>]*)>/g)) assert.ok(/type="button"/.test(m[1]), `a key without type=button: ${m[0]}`);
    assert.ok(!/SCORE|RATING|GRADE|BETTER|WORSE/.test(text(markup)), 'no score or judging word');
  }
});

console.log(`${passed} checks passed: LEAGUEBOT 20 on screen, features 17 and 19 (habits, one thing for the next game).`);
