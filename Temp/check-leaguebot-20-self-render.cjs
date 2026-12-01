/*
 * LEAGUEBOT 20 on screen, the parts that need only the games already loaded (SPEC-leaguebot-20.md, features 13, 18, 20): each panel drawn to markup from made-up games and read. (The arithmetic is Temp/check-leaguebot-20-self.cjs.
 * Pressing, typing, the browser's own storage and the keyboard need a real browser: the drive, once they are wired in.)
 *   npx tsc app/components/LeagueNotebook.tsx app/components/LeagueGoals.tsx app/components/LeagueBests.tsx --rootDir app --outDir Temp/leaguebot-20-self-render-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule --strict
 *   node Temp/check-leaguebot-20-self-render.cjs
 *
 * - 13 MATCHUP NOTEBOOK: a kept note comes back by itself for its champion (the small panel LIVE and REVIEW will mount);
 *   no note says so and offers WRITE; the whole notebook lists every note, newest first, with COPY ALL
 * - 18 GOALS: one sentence first; each goal with kind words, the text bar and its words for a screen reader; three set
 *   says so in words on the key; no goal yet draws no list
 * - 20 TODAY, AND PERSONAL BESTS: today's line each game and the LP word; the records table starts on the newest game's
 *   champion, with NEW BEST in words; CS at 10 and gold at 15 only when opened games are handed in
 * - every panel: no drawing by code (no svg, canvas, inline style), every key a real button, every field labelled
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = path.join(__dirname, 'leaguebot-20-self-render-out');
const C = (name) => require(path.join(OUT, 'components', `${name}.js`)).default;
const Notebook = C('LeagueNotebook');
const Note = C('LeagueNotebookNote');
const Goals = C('LeagueGoals');
const Bests = C('LeagueBests');
const N = require(path.join(OUT, 'lib', 'leaguebot', 'notebook', 'notes.js'));
const G = require(path.join(OUT, 'lib', 'leaguebot', 'improve', 'goals.js'));

let passed = 0;
const check = (label, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${label}`);
};
const html = (node) => renderToStaticMarkup(node);
const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const count = (markup, re) => (markup.match(re) ?? []).length;
const inside = (markup, attr) => text(new RegExp(`<p[^>]*${attr}[^>]*>(.*?)</p>`).exec(markup)?.[1] ?? '');
const rowOf = (markup, key) => text(new RegExp(`<tr[^>]*="${key}"[^>]*>(.*?)</tr>`).exec(markup)?.[1] ?? '');

const HOUR = 3600 * 1000;
const T0 = Date.UTC(2026, 10, 20, 12);
let serial = 0;
const game = (ago, over = {}) => ({
  id: `G${++serial}`, version: '16_23', at: T0 - ago * HOUR, durationSec: 1800, win: true, championId: 103, lane: 'MID',
  kills: 8, deaths: 3, assists: 10, cs: 210, gold: 12000, damage: 24000, vision: 30, killParticipation: 60,
  items: [], spells: [], runes: [], primaryStyle: null, subStyle: null, team: 100, players: [], ...over,
});
const LOSS = { win: false, kills: 4, deaths: 6, assists: 5, cs: 180, gold: 10500, damage: 18000, killParticipation: 50 };
const NAMES = { 103: 'Ahri', 89: 'Leona', 238: 'Zed' };
const nameOf = (id) => NAMES[id] ?? `Champion ${id}`;
const memory = () => {
  const kept = new Map();
  return { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => void kept.set(k, String(v)), removeItem: (k) => void kept.delete(k) };
};

const pages = [];
const draw = (node) => {
  const markup = html(node);
  pages.push(markup);
  return markup;
};

// --- 13 ---
const noteStore = () => {
  const book = N.createNotebook(memory(), 'k');
  book.save(238, 'respect level 6', 1000);
  book.save(89, 'do not walk up at level 2', 2000);
  return book;
};
check('notebook: a kept note comes back by itself for its champion; the champion with none says so and offers WRITE', () => {
  const zed = draw(el(Note, { championId: 238, championName: 'Zed', icon: 'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/Zed.png', source: 'mock', notebook: noteStore() }));
  assert.match(text(zed), /YOUR NOTE AGAINST ZED: respect level 6/);
  assert.match(zed, /role="group" aria-label="Your note against Zed"/);
  assert.match(zed, /\[ CHANGE \]/);
  assert.match(zed, /\[ DELETE \]/);
  assert.match(zed, /<img src="https:\/\/ddragon\.leagueoflegends\.com\/cdn\/16\.23\.1\/img\/champion\/Zed\.png"/);
  const ahri = draw(el(Note, { championId: 103, championName: 'Ahri', source: 'mock', notebook: noteStore() }));
  assert.match(text(ahri), /YOUR NOTE AGAINST AHRI: NONE YET\./);
  assert.match(ahri, /\[ WRITE A NOTE \]/);
  assert.ok(!/\[ DELETE \]/.test(ahri), 'nothing to delete');
  assert.equal(count(ahri, /<textarea/g), 0, 'the box opens on a press, not by itself');
});
check('notebook: the whole notebook, one sentence first, every note newest first, a labelled champion list and COPY ALL', () => {
  const champions = [{ id: 238, name: 'Zed' }, { id: 103, name: 'Ahri' }, { id: 89, name: 'Leona' }];
  const page = draw(el(Notebook, { source: 'mock', champions, notebook: noteStore() }));
  assert.equal(inside(page, 'data-notebook-headline'), '2 notes in your notebook. The newest is against Leona.');
  assert.deepEqual(page.match(/data-note="\d+"/g), ['data-note="89"', 'data-note="238"']);
  assert.match(page, /<label for="lb-notebook-add"[^>]*>WRITE A NOTE AGAINST<select id="lb-notebook-add"/);
  assert.deepEqual(page.match(/<option value="\d+">[A-Z]+<\/option>/g).map((o) => text(o)), ['AHRI', 'LEONA', 'ZED']);
  assert.match(page, /\[ COPY ALL AS TEXT \]/);
  assert.match(text(page), /KEPT IN THIS BROWSER ONLY/);
  const empty = draw(el(Notebook, { source: 'mock', champions, notebook: N.createNotebook(memory(), 'k') }));
  assert.match(inside(empty, 'data-notebook-headline'), /^No notes yet\./);
  assert.equal(count(empty, /data-note=/g), 0);
});

// --- 18 ---
const goalGames = [game(0, { deaths: 2 }), game(1, { deaths: 5 }), game(2, { deaths: 7 }), game(3, { deaths: 4 }), game(4, { deaths: 9 }), game(5, { deaths: 1 })];
const goalStore = (kinds) => {
  const store = G.createGoalStore(memory(), 'k');
  kinds.forEach(([kind, target], index) => store.set(kind, target, T0 - 4.5 * HOUR + index));
  return store;
};
check('goals: one sentence first; a goal with kind words, the text bar, and the bar said in words for a screen reader', () => {
  const page = draw(el(Goals, { games: goalGames, source: 'mock', store: goalStore([['deathsMax', 5]]) }));
  assert.equal(inside(page, 'data-goals-headline'), 'Last game ticked your goal.');
  assert.ok(page.indexOf('data-goals-headline') < page.indexOf('data-goals-list'));
  assert.match(text(page), /DEATHS · 5 DEATHS OR FEWER/);
  assert.equal(inside(page, 'data-goal-words'), 'TICKED LAST GAME · 2 IN A ROW · 3 OF 5 SINCE YOU SET IT');
  assert.match(page, /<span class="tabular-nums" role="img" aria-label="The last 10 games, oldest first: not this game, ticked, not this game, ticked, ticked\." data-goal-bar="true">\[-#-##     \]<\/span>/);
  assert.match(text(page), /# TICKED · - NOT THIS GAME · \? NO NUMBER/);
  assert.ok(!/FAIL|WRONG|BAD|confetti/i.test(text(page)), 'kind words');
  // The house key flashes while it is pressed (`active:animate-flash`); nothing else on the panel may move.
  assert.ok(!/(?<!active:)animate-|transition|marquee|autoplay/.test(page), 'nothing moves by itself');
  assert.match(page, /\[ REMOVE \]/);
});
check('goals: three set says so in words on the key; no goal yet draws no list; the kind is a key, the number has [ - ] and [ + ]', () => {
  const full = draw(el(Goals, { games: goalGames, source: 'mock', store: goalStore([['csMin', 7], ['kdaMin', 3], ['kpMin', 50]]) }));
  assert.equal(count(full, /data-goal="/g), 3);
  assert.match(full, /aria-disabled="true"[^>]*data-goal-set[^>]*>\[ SET THIS GOAL \] · THREE ARE SET</);
  const none = draw(el(Goals, { games: goalGames, source: 'mock', store: G.createGoalStore(memory(), 'k') }));
  assert.match(inside(none, 'data-goals-headline'), /^No goals yet\. Set up to 3/);
  assert.equal(count(none, /data-goals-list/g), 0);
  // R1201-35, "Keys, not typing": a key for each kind, the first pressed; [ - ] and [ + ] around the number; no field.
  assert.match(none, /role="group" aria-labelledby="lb-goal-kind-words"/);
  assert.match(none, /<p id="lb-goal-kind-words"[^>]*>A GOAL FOR YOUR NEXT GAMES<\/p>/);
  assert.equal(count(none, /data-goal-kind="(deathsMax|csMin|visionMin|kpMin|kdaMin)"/g), 5);
  assert.equal(count(none, /aria-pressed="true"[^>]*data-goal-kind="deathsMax"/g), 1, 'DEATHS is the one pressed to begin with');
  assert.equal(count(none, /aria-pressed="true"[^>]*data-goal-kind=/g), 1);
  assert.match(text(none), /HOW MANY \(0 TO 12\): \[ - \] /);
  assert.equal(inside(none.replace(/<span([^>]*data-goal-target[^>]*)>(.*?)<\/span>/, '<p$1>$2</p>'), 'data-goal-target'), G.goalKind('deathsMax').say(G.goalKind('deathsMax').start).toUpperCase());
  assert.match(none, /data-goal-less[^>]*>\[ - \]<\/button>/);
  assert.match(none, /data-goal-more[^>]*>\[ \+ \]<\/button>/);
  assert.equal(count(none, /<select|<input/g), 0, 'nothing typed, nothing picked from a list');
  assert.match(text(none), /A CONTROL WARD BEFORE 10 MINUTES CAN'T BE A GOAL YET/);
});

// --- 20 ---
const NOW = new Date(T0);
const local = (h) => new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate(), h).getTime();
const at = (ms, over) => ({ ...game(0, over), at: ms });
const bestGames = [
  at(local(11), { kills: 14, deaths: 4 }),
  at(local(9), { ...LOSS, championId: 238 }),
  at(local(11) - 50 * HOUR, { kills: 9, deaths: 1, cs: 255 }),
  at(local(11) - 80 * HOUR, { kills: 11, deaths: 5 }),
];
check('today: one sentence, a line each game newest first, and the LP change with a sign and a word', () => {
  const lp = [{ at: new Date(local(0) - HOUR).toISOString(), tier: 'GOLD', division: 2, lp: 41 }, { at: new Date(local(11.5)).toISOString(), tier: 'GOLD', division: 2, lp: 62 }];
  const page = draw(el(Bests, { games: bestGames, nameOf, lp, now: NOW }));
  assert.equal(inside(page, 'data-today-headline'), 'Today: 2 games, 1 won, 1 lost.');
  assert.equal(inside(page, 'data-today-lp'), '▲ +21 LP TODAY');
  // `<li` followed by a space or `>`: React puts a `<link rel="preload">` for the stat icons at the top of the markup.
  assert.deepEqual(page.match(/<li(?:\s[^>]*)?>.*?<\/li>/g).map(text),['WON · AHRI · 14/4/10 · 7.0 CS A MINUTE · 30:00', 'LOST · ZED · 4/6/5 · 6.0 CS A MINUTE · 30:00']);
  const quiet = draw(el(Bests, { games: bestGames.slice(2), nameOf, now: NOW }));
  assert.equal(inside(quiet, 'data-today-headline'), 'No ranked game today yet.');
  assert.equal(count(quiet, /data-today-lp/g), 0);
});
check('bests: the table starts on the newest game\'s champion, with NEW BEST in words; minute records only from opened games', () => {
  const page = draw(el(Bests, { games: bestGames, nameOf, now: NOW }));
  assert.equal(inside(page, 'data-bests-headline'), 'New best on Ahri in your last game: MOST KILLS (14).');
  // R1201-35: a key for each champion played, the shown one pressed, never a drop-down list.
  assert.match(page, /aria-pressed="true"[^>]*data-bests-pick="103"[^>]*>AHRI \(3\) · NEW BEST<\/button>/);
  assert.match(page, /aria-pressed="false"[^>]*data-bests-pick="238"[^>]*>ZED \(1\)<\/button>/);
  assert.match(page, /role="group" aria-labelledby="lb-bests-champion"/);
  assert.equal(count(page, /<select|<option/g), 0);
  assert.match(rowOf(page, 'kills'), /^KILLS MOST KILLS 14 · NEW BEST \d+ NOV 2026 IN 3 GAMES$/);
  assert.match(rowOf(page, 'deaths'), /^DEATHS FEWEST DEATHS 1 \d+ NOV 2026 IN 3 GAMES$/);
  assert.equal(count(page, /data-best-new/g), 1);
  assert.equal(count(page, /data-best="(csAt10|goldAt15)"/g), 0);
  assert.match(text(page), /NOT A LADDER/);
  assert.match(text(page), /CS AT 10 AND GOLD AT 15 SHOW ONCE TIME HAS OPENED GAMES/);
  const frames = Array.from({ length: 21 }, (_, minute) => ({ minute, gold: [minute * 410, 0], cs: [minute * 8, 0], xp: [0, 0] }));
  const withMinutes = draw(el(Bests, { games: bestGames, nameOf, now: NOW, opened: { championId: 103, games: [{ id: 'A', frames }] } }));
  assert.equal(rowOf(withMinutes, 'csAt10'), 'CS MOST CS AT 10 MINUTES 80 - IN 1 OPENED GAME');
  assert.equal(rowOf(withMinutes, 'goldAt15'), 'GOLD MOST GOLD AT 15 MINUTES 6,150 - IN 1 OPENED GAME');
  const other = draw(el(Bests, { games: bestGames, nameOf, now: NOW, opened: { championId: 238, games: [{ id: 'A', frames }] } }));
  assert.equal(count(other, /data-best="(csAt10|goldAt15)"/g), 0, 'opened games on another champion are not this champion\'s records');
});

// --- every panel ---
check(`all ${'panels'}: no drawing by code, every key a real button, every field labelled`, () => {
  assert.ok(pages.length >= 9);
  for (const page of pages) {
    assert.ok(!/<svg|<canvas|style="|<path|background-image/.test(page), 'no drawing by code');
    assert.ok(!/(text|bg|border)-(red|green|blue|yellow|black|white|gray|slate)-?\d*/.test(page), 'no colour outside the tokens');
    assert.ok(!/(text|bg|w|h|p|m)-\[[^\]]+\]/.test(page), 'no bracketed sizes');
    for (const key of page.match(/<button[^>]*>/g) ?? []) assert.match(key, /type="button"/);
    for (const field of page.match(/<(select|input|textarea)[^>]*>/g) ?? []) {
      const id = /id="([^"]+)"/.exec(field)?.[1];
      assert.ok(id && page.includes(`<label for="${id}"`), `a label for ${field.slice(0, 60)}`);
    }
    // The only pictures are Riot's own, from Riot's servers.
    for (const img of page.match(/<img[^>]*>/g) ?? []) assert.match(img, /src="https:\/\/(ddragon\.leagueoflegends\.com|raw\.communitydragon\.org)\//);
  }
});

console.log(`\n${passed} checks passed`);
