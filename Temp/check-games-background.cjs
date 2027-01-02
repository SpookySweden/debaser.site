/*
 * A GAME AS THE SITE'S BACKGROUND (app/lib/games/background-game.ts, app/components/games/), offline:
 *   npx tsc app/components/games/GameBackground.tsx app/components/games/GameFrame.tsx app/components/games/GameSettingsWindow.tsx app/components/games/PlayList.tsx app/components/games/GameTile.tsx --rootDir app --outDir Temp/games-background-out --module commonjs --target es2022 --lib es2022,dom,dom.iterable --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-games-background.cjs [--plants]
 *
 *   keys       which press means what, in every state: ESC, TAB and F11, held down, with SHIFT, while writing, with something small open, under a film
 *   settings   what a framed game says of its settings: every kind it has is read, and whatever is not one of them is left out
 *   drawn      nothing on the page without a game; the list holds both games, the line of keys and whose game ROUNDS is; the frame is our own page
 * The browser's half is scripts/drive-games.cjs, with faults planted by Temp/games/plants.cjs; a real Edge window is Temp/games/esc-site.cjs.
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { keyMeans, PLAYS, GAME_KEYS } = require('./games-background-out/lib/games/background-game.js');
const { readSettings } = require('./games-background-out/lib/games/frame-words.js');
const { default: GameBackground } = require('./games-background-out/components/games/GameBackground.js');
const { default: GameFrame } = require('./games-background-out/components/games/GameFrame.js');
const { default: GameSettingsWindow } = require('./games-background-out/components/games/GameSettingsWindow.js');
const { default: GameTile } = require('./games-background-out/components/games/GameTile.js');
const { default: PlayList } = require('./games-background-out/components/games/PlayList.js');

const draw = (piece, props = {}) => renderToStaticMarkup(React.createElement(piece, props));
const PLAIN = { repeat: false, held: false, writing: false, small: false, picture: false, settings: false };
/** [what is pressed, in what state, what it means] */
const TABLE = [
  ['Escape', {}, 'settings'],
  ['Escape', { settings: true }, 'shut settings'],
  ['Escape', { small: true }, 'pass'],
  ['Escape', { small: true, settings: true }, 'pass'],
  ['Escape', { writing: true }, 'settings'],
  ['Escape', { repeat: true }, 'hold'],
  ['Escape', { held: true }, null],
  ['Escape', { picture: true }, 'leave picture'],
  ['Escape', { picture: true, repeat: true }, 'hold'],
  ['Tab', {}, 'site'],
  ['Tab', { settings: true }, 'site'],
  ['Tab', { small: true }, 'site'],
  ['Tab', { writing: true }, null],
  ['Tab', { held: true }, null],
  ['Tab', { repeat: true }, 'hold'],
  ['Tab', { picture: true }, null],
  ['F11', {}, 'screen'],
  ['F11', { writing: true }, 'screen'],
  ['F11', { repeat: true }, 'hold'],
  ['F11', { picture: true }, null],
  ['a', {}, null],
  ['Enter', { settings: true }, null],
];

const claims = {
  keys(means = keyMeans) {
    for (const [key, state, want] of TABLE) assert.equal(means({ ...PLAIN, key, ...state }), want, `${key} with ${JSON.stringify(state)}`);
    return `${TABLE.length} presses, each what it should mean`;
  },
  settings(read = readSettings) {
    const list = [
      { id: 'sound', label: 'SOUND', kind: 'switch', on: true },
      { id: 'loud', label: 'LOUDNESS', kind: 'range', value: 30, from: 0, to: 100, step: 5 },
      { id: 'look', label: 'LOOK', kind: 'choice', value: 'real', options: [['real', 'THE REAL ONE'], ['plain', 'PLAIN SHAPES'], 'nonsense'], restarts: true },
      { id: 'name', label: 'NAME', kind: 'text', value: 'A', most: 16, locked: true },
      { id: 'again', label: 'START AGAIN', kind: 'press' },
    ];
    const good = read(list);
    assert.deepEqual(good.map((one) => `${one.id} ${one.kind}`), ['sound switch', 'loud range', 'look choice', 'name text', 'again press'], 'every kind is read');
    assert.deepEqual([good[0].on, good[1].value, good[2].options.length, good[2].restarts, good[3].locked, good[4].locked], [true, 30, 2, true, true, false], 'with what it holds');
    assert.deepEqual(read([null, 7, 'x', {}, { id: 'a' }, { id: 'a', label: 'A', kind: 'script' }, { id: 3, label: 'A', kind: 'press' }]), [], 'nothing else is');
    assert.deepEqual([read(undefined), read('list'), read({ length: 2 })], [[], [], []], 'nor what is no list');
    assert.equal(read(Array.from({ length: 500 }, (_, i) => ({ id: `n${i}`, label: 'A', kind: 'press' }))).length, 24, 'and no endless one');
    return 'five kinds read, nonsense left out';
  },
  drawn() {
    assert.equal(draw(GameBackground), '', 'without the address nothing is drawn');
    assert.equal(draw(GameSettingsWindow), '', 'no settings without a game');
    assert.equal(draw(GameTile, { mark: null }), '', 'no tile in the dock without a game');
    const list = draw(PlayList).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const play of PLAYS) assert.ok(list.includes(play.title) && list.includes(play.line), `${play.title} is in the list`);
    assert.ok(list.includes('LANDFALL') && list.includes('PERMISSION'), 'whose game ROUNDS is stands with it');
    for (const key of GAME_KEYS) assert.ok(list.includes(key), `${key} stands in the list for good`);
    const frame = draw(GameFrame, { covered: true, leaving: false });
    assert.match(frame, /<iframe [^>]*src="\/arcade\/rounds\?frame=1"/, 'the frame is our own page, asked as a background');
    assert.match(frame, /data-covered="yes"/, 'and takes no press while it is covered');
    return 'nothing without a game; the list, and the frame';
  },
};

let failed = 0;
for (const [name, claim] of Object.entries(claims)) {
  try {
    console.log(`ok   ${name}: ${claim()}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL ${name}: ${error.message}`);
  }
}
// Each claim must see a fault in what it asks about.
const PLANTS = [
  ['ESC over a small thing opens the settings', 'keys', (facts) => keyMeans({ ...facts, small: false })],
  ['TAB in a text box lifts the site', 'keys', (facts) => keyMeans({ ...facts, writing: false })],
  ['a key held down counts again', 'keys', (facts) => keyMeans({ ...facts, repeat: false })],
  ['SHIFT + ESC is taken', 'keys', (facts) => keyMeans({ ...facts, held: false })],
  ['any kind of setting is taken', 'settings', (list) => (Array.isArray(list) ? list : [])],
];
for (const [what, name, planted] of PLANTS) {
  let caught = false;
  try {
    claims[name](planted);
  } catch {
    caught = true;
  }
  if (!caught) failed += 1;
  console.log(`${caught ? 'ok   plant seen' : 'FAIL plant missed'}: ${what}`);
}
console.log(failed === 0 ? 'check-games-background: all held' : `check-games-background: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
