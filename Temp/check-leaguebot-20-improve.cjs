/*
 * LEAGUEBOT 20, the IMPROVE tab (SPEC-leaguebot-20.md, push 5): the tab that places features 17 to 20, drawn to markup
 * from made-up games (Temp/leaguebot-20-next-fixture.cjs: no real person) and read. What each panel says is its own
 * check (check-leaguebot-20-self*, check-leaguebot-20-next*); this one is the tab around them. Pressing the keys needs a
 * real browser: scripts/drive-leaguebot-20.cjs.
 *   npx tsc app/components/LeagueImprove.tsx --rootDir app --outDir Temp/leaguebot-20-improve-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule --strict
 *   node Temp/check-leaguebot-20-improve.cjs
 *
 * - one sentence first, as the heading, saying how many games it rests on and how many of them were opened in REVIEW
 * - before the sections (R1201-35): ONE THING FOR THE NEXT GAME when the opened games give one, and always, directly
 *   under it, the card naming the next step with a key to it; then three numbered steps, STEP 1 GOALS (open), STEP 2 HABITS and STEP 3 TODAY AND
 *   PERSONAL BESTS (both folded), in that order, with one key that opens them all; nothing typed, every choice a key
 * - the opened games are read from this browser's own review store, for this player only: another player's opened
 *   games are not his habits
 * - no games: the one sentence and nothing else
 * - no drawing by code (no svg, canvas, inline style), every key a real button
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const F = require('./leaguebot-20-next-fixture.cjs');

const el = React.createElement;
const OUT = path.join(__dirname, 'leaguebot-20-improve-out');
const Improve = require(path.join(OUT, 'components', 'LeagueImprove.js'));
const R = require(path.join(OUT, 'lib', 'leaguebot', 'review-store.js'));
const G = require(path.join(OUT, 'lib', 'leaguebot', 'improve', 'goals.js'));

let passed = 0;
const check = (label, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${label}`);
};
const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const count = (markup, re) => (markup.match(re) ?? []).length;
const inside = (markup, attr) => text(new RegExp(`<p[^>]*${attr}[^>]*>(.*?)</p>`).exec(markup)?.[1] ?? '');
const pages = [];

const { T0, DAY, six } = F;
const REGION = 'euw';
const ID = { name: 'Tin Whistle', tag: 'OAK' };
const WHO = 'euw:Tin Whistle#OAK';
// What the window holds once Riot's data has loaded: one champion's name and the fixture's one item at 1,000 gold.
const data = {
  patch: '16.23.1',
  champions: new Map([[103, { name: 'Ahri' }]]),
  items: new Map([[9001, { from: [], completed: false, boots: false, consumable: false, gold: 1000 }]]),
  spells: new Map(),
  runes: new Map(),
};
// The six opened games as STATS holds them, and two more that were never opened.
const matches = [...six.map((g) => F.match(g.review.id, g.at)), F.match('G7', T0 - 7 * DAY), F.match('G8', T0 - 8 * DAY)];

/** Draws the tab as a browser would: `kept` is what this browser's review store holds (null: nothing). */
function draw(props, kept, goalsOf, blocked) {
  const storage = F.memory();
  // `goalsOf`: the goals this browser keeps, per player. `blocked`: a browser that refuses storage (reading it throws).
  for (const [who, list] of goalsOf ?? []) {
    const store = G.createGoalStore(storage, G.goalsKey('mock', who));
    for (const [kind, target, at] of list) assert.equal(store.set(kind, target, at), 'set');
  }
  for (const [who, games] of kept ?? []) {
    for (const game of games) R.keepReview(storage, R.MOCK_REVIEWS_KEY, R.reviewKey(REGION, who.name, who.tag, game.review.id), game.review);
  }
  globalThis.window = blocked
    ? Object.defineProperty({}, 'localStorage', {
        get() {
          throw new Error('The operation is insecure.');
        },
      })
    : { localStorage: storage };
  try {
    const markup = renderToStaticMarkup(el(Improve.default, { who: WHO, id: ID, region: REGION, profile: null, matches, data, ...props }));
    pages.push(markup);
    return markup;
  } finally {
    delete globalThis.window;
  }
}
const order = (markup, marks) => marks.map((mark) => markup.indexOf(mark));
const rising = (list) => list.every((at, i) => at >= 0 && (i === 0 || at > list[i - 1]));
// One section's markup: from its own mark to the next section's (a panel may hold a <section> of its own).
const section = (markup, id) => {
  const from = markup.indexOf(`data-chunk="improve:${id}"`);
  if (from < 0) return '';
  const next = markup.indexOf('data-chunk="improve:', from + 1);
  return markup.slice(from, next < 0 ? undefined : next);
};

check('the sentence says what the tab rests on', () => {
  assert.equal(Improve.improveHeadline(0, 0), 'No ranked solo games found for this player yet.');
  assert.equal(Improve.improveHeadline(1, 0), 'From your last 1 ranked solo game: your goals, today and your records. Open a game in REVIEW and your habits are read from it too.');
  assert.equal(Improve.improveHeadline(8, 0), 'From your last 8 ranked solo games: your goals, today and your records. Open a game in REVIEW and your habits are read from it too.');
  assert.equal(Improve.improveHeadline(8, 6), 'From your last 8 ranked solo games, 6 of them opened in REVIEW: one thing for your next game, your goals, today, your records and your habits.');
});

const opened = draw({}, [[ID, six]]);

check('one sentence first, as the heading, before everything else on the tab', () => {
  assert.equal(inside(opened, 'data-headline="improve"'), 'From your last 8 ranked solo games, 6 of them opened in REVIEW: one thing for your next game, your goals, today, your records and your habits.');
  assert.ok(/<p class="[^"]*text-heading[^"]*" data-headline="improve"/.test(opened));
  assert.equal(count(opened, /data-headline="improve"/g), 1);
  assert.ok(rising(order(opened, ['data-leaguebot-improve', 'data-headline="improve"', 'data-chunk-all="improve"', 'data-one-thing=', 'data-chunk="improve:goals"'])));
});

check('ONE THING comes before the sections, from the games opened in REVIEW in this browser', () => {
  assert.equal(count(opened, /data-one-thing="offered"/g), 1);
  assert.equal(inside(opened, 'data-one-thing-sentence'), 'Next game, go back and spend before a fight when you hold over 1,000 gold: in 8 of your 17 deaths over your last 6 opened games you were carrying that much, about.');
  assert.ok(opened.indexOf('data-one-thing=') < opened.indexOf('<section'));
});

check('then three numbered steps: GOALS, HABITS, TODAY AND PERSONAL BESTS, in that order, each panel inside its own section', () => {
  assert.ok(rising(order(opened, ['data-chunk="improve:goals"', 'data-chunk="improve:habits"', 'data-chunk="improve:today"'])));
  assert.equal(count(opened, /<section[^>]*data-chunk="improve:/g), 3);
  assert.ok(/ data-goals="true"/.test(section(opened, 'goals')));
  assert.ok(/ data-bests="true"/.test(section(opened, 'today')));
  assert.ok(/ data-habits="true"/.test(section(opened, 'habits')));
  for (const panel of ['goals', 'bests', 'habits']) assert.equal(count(opened, new RegExp(` data-${panel}="true"`, 'g')), 1, `${panel} is drawn once`);
  const titles = [...opened.matchAll(/<button[^>]*aria-controls="lb-improve-(\w+)-body"[^>]*>(.*?)<\/button>/g)].map((m) => text(m[2]).replace(/ · NEW$/, ''));
  assert.deepEqual(titles, ['[-] STEP 1 · GOALS', '[+] STEP 2 · HABITS (6)', '[+] STEP 3 · TODAY AND PERSONAL BESTS']);
  // The coordinator's ruling (2026-12-01): the step card is always seen, directly under ONE THING, before the steps.
  assert.equal(count(opened, /data-improve-next=/g), 1, 'the step card is there beside ONE THING');
  assert.ok(rising(order(opened, ['data-one-thing=', 'data-improve-next=', 'data-chunk="improve:goals"'])), 'ONE THING on top, the step card directly under it, then the steps');
  assert.equal(count(opened, /<select|<input[^>]*type="(number|text|search)"/g), 0, 'nothing on the tab is typed or picked from a list: every choice is a key');
  assert.equal(inside(section(opened, 'habits'), 'data-habits-headline'), 'The habit that stands out: in 8 of your 17 deaths (47%) you were carrying over 1,000 gold, about, over your last 6 opened games.');
});

check('GOALS is open to begin with; the other two are folded, with one key that opens them all', () => {
  const state = (id) => ({
    key: new RegExp(`<button[^>]*aria-expanded="(true|false)"[^>]*aria-controls="lb-improve-${id}-body"`).exec(opened)?.[1],
    hidden: new RegExp(`<div id="lb-improve-${id}-body" hidden=""`).test(opened),
  });
  assert.deepEqual(state('goals'), { key: 'true', hidden: false });
  assert.deepEqual(state('today'), { key: 'false', hidden: true });
  assert.deepEqual(state('habits'), { key: 'false', hidden: true });
  assert.ok(/<button[^>]*data-chunk-all="improve"[^>]*>\[ OPEN ALL \]<\/button>/.test(opened));
  assert.ok(text(opened).includes('PICK UP TO THREE FOR YOUR NEXT GAMES, KEPT IN THIS BROWSER ONLY'));
  assert.ok(text(opened).includes('HOW IT WENT, AGAINST YOUR OWN RECORDS ONLY: NOT A LADDER'));
  assert.ok(text(opened).includes('PLAY, THEN OPEN THE GAME IN REVIEW: YOUR HABITS ARE READ FROM IT'));
});

check('the next step: a goal first, then a game opened in REVIEW, then today and records', () => {
  assert.deepEqual(Improve.nextStep(0, 0), { step: 1, chunk: 'goals', sentence: 'Start with step 1: pick one goal for your next games.' });
  assert.deepEqual(Improve.nextStep(0, 6), { step: 1, chunk: 'goals', sentence: 'Start with step 1: pick one goal for your next games.' });
  assert.deepEqual(Improve.nextStep(2, 0), { step: 2, chunk: 'habits', sentence: 'Next is step 2: after your next game, open it in REVIEW and your habits are read from it.' });
  assert.deepEqual(Improve.nextStep(1, 3), { step: 3, chunk: 'today', sentence: 'Step 3: see how today went, against your own records.' });
});

check('nothing opened in REVIEW yet: no ONE THING, and HABITS says how to fill it', () => {
  const none = draw({}, null);
  assert.equal(inside(none, 'data-headline="improve"'), 'From your last 8 ranked solo games: your goals, today and your records. Open a game in REVIEW and your habits are read from it too.');
  assert.equal(count(none, /data-one-thing/g), 0);
  assert.equal(count(none, /data-improve-next="1"/g), 1, 'with no ONE THING, the one card names the next step');
  assert.equal(inside(none, 'data-improve-next-sentence'), 'Start with step 1: pick one goal for your next games.');
  assert.ok(/<button[^>]*data-improve-next-go[^>]*data-explain="[^"]+"[^>]*>\[ GO TO STEP 1 \]<\/button>/.test(none), 'with a key to that step, which says what it does');
  assert.ok(none.indexOf('data-improve-next=') < none.indexOf('data-chunk="improve:goals"'), 'the card comes before the steps');
  assert.equal(count(none, /<section[^>]*data-chunk="improve:/g), 3);
  assert.ok(/HABITS \(0\)/.test(text(none)));
  assert.equal(inside(section(none, 'habits'), 'data-habits-headline'), 'No opened games yet: each game you open in REVIEW is read here for your habits.');
});

check("another player's opened games in this browser are not this player's habits", () => {
  const other = draw({}, [[{ name: 'Brass Button', tag: 'ELM' }, six]]);
  assert.equal(count(other, /data-one-thing/g), 0);
  assert.ok(/HABITS \(0\)/.test(text(other)));
  assert.ok(inside(other, 'data-headline="improve"').startsWith('From your last 8 ranked solo games: your goals'));
});

check("a player's goals are their own: another player looked up in this browser sees none, and gets no ONE THING from them", () => {
  const goals = [[WHO, [['deathsMax', 2, T0 - 9 * DAY]]]];
  const mine = draw({}, null, goals);
  assert.equal(count(section(mine, 'goals'), /data-goal="deathsMax"/g), 1);
  assert.equal(count(mine, /data-one-thing="offered"/g), 1);
  assert.ok(inside(mine, 'data-one-thing-sentence').includes('2 deaths or fewer'), inside(mine, 'data-one-thing-sentence'));
  const other = draw({ who: 'euw:Brass Button#ELM', id: { name: 'Brass Button', tag: 'ELM' } }, null, goals);
  assert.equal(count(other, /data-goal="/g), 0);
  assert.equal(inside(section(other, 'goals'), 'data-goals-headline'), "No goals yet. Set up to 3: each game you play after that ticks them, or doesn't.");
  assert.equal(count(other, /data-one-thing/g), 0);
});

check('a browser that refuses storage: the tab still draws, with nothing kept and nothing offered', () => {
  const refused = draw({}, [[ID, six]], [[WHO, [['deathsMax', 2, T0 - 9 * DAY]]]], true);
  assert.equal(count(refused, /<section[^>]*data-chunk="improve:/g), 3);
  assert.ok(/ data-goals="true"/.test(section(refused, 'goals')));
  assert.equal(count(refused, /data-goal="/g), 0);
  assert.equal(count(refused, /data-one-thing/g), 0);
  assert.ok(/HABITS \(0\)/.test(text(refused)));
});

check('the line ONE THING answers on is there from the start, blank, so keeping it moves nothing below', () => {
  assert.ok(/<p[^>]*role="status"[^>]*data-one-thing-verdict="none"[^>]*>\u00a0<\/p>/.test(opened));
});

check('fewer opened games than the habit floor: counted, but no ONE THING is made up from them', () => {
  const four = draw({}, [[ID, six.slice(0, 4)]]);
  assert.ok(inside(four, 'data-headline="improve"').includes('4 of them opened in REVIEW'));
  assert.ok(/HABITS \(4\)/.test(text(four)));
  assert.equal(count(four, /data-one-thing/g), 0);
});

check('no games: the one sentence and nothing else', () => {
  const empty = draw({ matches: [] }, [[ID, six]]);
  assert.equal(inside(empty, 'data-headline="improve"'), 'No ranked solo games found for this player yet.');
  assert.equal(count(empty, /<section|<button|data-one-thing|data-chunk-all/g), 0);
});

check("Riot's data not loaded yet: the tab still draws, with numbered champions", () => {
  const bare = draw({ data: null }, [[ID, six]]);
  assert.equal(count(bare, /<section[^>]*data-chunk="improve:/g), 3);
  assert.ok(inside(bare, 'data-headline="improve"').includes('6 of them opened in REVIEW'));
});

check('no drawing by code, every key a real button', () => {
  assert.ok(pages.length >= 6);
  for (const markup of pages) {
    assert.ok(!/<svg|<canvas|style="/.test(markup), 'no svg, canvas or inline style');
    for (const m of markup.matchAll(/<button([^>]*)>/g)) assert.ok(/type="button"/.test(m[1]), `a key without type=button: ${m[0]}`);
  }
});

console.log(`ok - LEAGUEBOT 20, the IMPROVE tab: ${passed} checks passed`);
