/*
 * TV MODE on MEDIA's SHELVES (Luke, 2026-12-16: "Real TV mode"), the rules offline; run by `npm run checks`:
 *   node scripts/check-tv-mode.cjs [--root <a copy of the repo>]
 *   - an arrow goes along a line and stays put at its ends; RIGHT past the last card reaches the line's key (SEE ALL, NEXT PICK)
 *   - UP and DOWN go to the card standing nearest under this one, and step over a row with nothing on it
 *   - the focus comes back to the same card wherever it is now, else the same place, else the row standing there now; it waits while there is none
 *   - a card is scrolled whole into view, by the least that does it
 *   - offered to televisions and to big screens with only a finger to point, never to a laptop, a phone or a tablet, never once turned down
 *   - the ring is 6px in the theme's glow colour and stands off every theme 3:1; keys 48px; nothing in the mode slides or fades
 * scripts/drive-tv-mode.cjs proves it in a browser.
 */
const { spawnSync } = require('node:child_process');
const { existsSync, readFileSync, rmSync } = require('node:fs');
const { join, resolve } = require('node:path');
const assert = require('node:assert/strict');

const args = process.argv.slice(2);
const HERE = join(__dirname, '..');
const ROOT = args.includes('--root') ? resolve(args[args.indexOf('--root') + 1]) : HERE;
const OUT = join(HERE, 'Temp', 'out-tv-mode');
rmSync(OUT, { recursive: true, force: true });
const files = ['app/components/web-tv/tv-moves.ts', 'app/lib/ui/themes.ts', 'app/lib/ui/colour.ts'].filter((file) => existsSync(join(ROOT, file)));
const tsc = spawnSync(process.execPath, [join(HERE, 'node_modules/typescript/bin/tsc'), ...files, '--outDir', OUT, '--rootDir', 'app', '--module', 'commonjs', '--target', 'es2022', '--lib', 'es2022,dom', '--skipLibCheck', '--esModuleInterop', '--moduleResolution', 'node'], { cwd: ROOT, encoding: 'utf8' });
if (tsc.status !== 0) {
  console.error(tsc.stdout || tsc.stderr);
  process.exit(1);
}
const { tvMove, linesByTop, tvReturn, scrollToShow, isTvAgent, offersTv } = require(join(OUT, 'components/web-tv/tv-moves.js'));
const { THEMES } = require(join(OUT, 'lib/ui/themes.js'));
const { contrastRatio } = require(join(OUT, 'lib/ui/colour.js'));
const read = (file) => readFileSync(join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');

let failed = 0;
const check = (name, fn) => {
  try {
    fn();
    console.log(`  ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}\n       ${String(error.message).split('\n').slice(0, 3).join(' ')}`);
  }
};

/* A page: a line of three keys, the big pick with NEXT PICK, a shelf of 6 with SEE ALL, an empty one, a shelf of 2 scrolled along. */
const lines = [{ cards: 0, tail: 3 }, { cards: 1, tail: 1 }, { cards: 6, tail: 1 }, { cards: 0, tail: 0 }, { cards: 2, tail: 0 }];
const middles = [[50, 150, 250], [600, 300], [200, 600, 1000, 1400, 1800, 2200, 1100], [], [-200, 640]];
const middle = ({ line, at }) => middles[line][at];
const go = (line, at, key) => {
  const to = tvMove(lines, { line, at }, key, middle);
  return [to.line, to.at];
};
check('LEFT and RIGHT go along a line and stay put at its ends', () => {
  assert.deepEqual(go(2, 0, 'ArrowRight'), [2, 1]);
  assert.deepEqual(go(2, 3, 'ArrowLeft'), [2, 2]);
  assert.deepEqual(go(2, 0, 'ArrowLeft'), [2, 0]);
  assert.deepEqual(go(0, 2, 'ArrowRight'), [0, 2]);
});
check('RIGHT past the last card reaches SEE ALL or NEXT PICK, and LEFT comes back', () => {
  assert.deepEqual(go(2, 5, 'ArrowRight'), [2, 6]);
  assert.deepEqual(go(2, 6, 'ArrowRight'), [2, 6]);
  assert.deepEqual(go(2, 6, 'ArrowLeft'), [2, 5]);
  assert.deepEqual(go(1, 0, 'ArrowRight'), [1, 1]);
});
check('DOWN and UP go to the card nearest under this one, never to a line\'s key while it has cards', () => {
  assert.deepEqual(go(1, 0, 'ArrowDown'), [2, 1]);
  assert.deepEqual(go(2, 6, 'ArrowUp'), [1, 0]);
  assert.deepEqual(go(1, 1, 'ArrowUp'), [0, 2]);
});
check('a row with nothing on it is stepped over, both ways', () => {
  assert.deepEqual(go(2, 1, 'ArrowDown'), [4, 1]);
  assert.deepEqual(go(4, 1, 'ArrowUp'), [2, 1]);
});
check('at the top and the foot of the page the focus stays where it is', () => {
  assert.deepEqual(go(0, 1, 'ArrowUp'), [0, 1]);
  assert.deepEqual(go(4, 0, 'ArrowDown'), [4, 0]);
  const footless = tvMove([{ cards: 2, tail: 0 }, { cards: 0, tail: 0 }], { line: 0, at: 1 }, 'ArrowDown', () => 0);
  assert.deepEqual(footless, { line: 0, at: 1 });
});
check('keys are read as lines, top to bottom and left to right, a few pixels apart being one line', () => {
  assert.deepEqual(linesByTop([{ left: 90, top: 4 }, { left: 10, top: 0 }, { left: 10, top: 60 }, { left: 50, top: 2 }]), [[1, 3, 0], [2]]);
});

const rows = [
  { line: 1, row: 'pick', cards: ['p'], tail: 1 },
  { line: 2, row: 'picked', cards: ['a', 'b', 'c'], tail: 1 },
  { line: 3, row: 'new', cards: ['d', 'e'], tail: 0 },
];
const was = (over) => ({ layout: 'shelves', row: 'picked', card: 'b', nth: 1, at: 1, ...over });
check('the focus comes back to the same card, wherever it stands now', () => {
  assert.deepEqual(tvReturn(rows, 'shelves', was({})), { line: 2, at: 1 });
  assert.deepEqual(tvReturn(rows, 'shelves', was({ card: 'e' })), { line: 3, at: 1 });
});
check('the card gone: the same place in its row, or the row\'s last', () => {
  assert.deepEqual(tvReturn(rows, 'shelves', was({ card: 'gone', at: 2 })), { line: 2, at: 2 });
  assert.deepEqual(tvReturn(rows, 'shelves', was({ card: 'gone', at: 9 })), { line: 2, at: 3 });
});
check('the row gone: the row standing there now, or the last', () => {
  assert.deepEqual(tvReturn([rows[0], rows[2]], 'shelves', was({ card: 'gone' })), { line: 3, at: 1 });
  assert.deepEqual(tvReturn([rows[0]], 'shelves', was({ card: 'gone', nth: 4 })), { line: 1, at: 0 });
});
check('a search after SEE ALL, or nothing remembered: the first card', () => {
  assert.deepEqual(tvReturn(rows, 'grid', was({ card: 'gone' })), { line: 1, at: 0 });
  assert.deepEqual(tvReturn(rows, 'shelves', null), { line: 1, at: 0 });
});
check('no card yet (rows still being read, or all empty): it waits', () => {
  assert.equal(tvReturn([], 'shelves', was({})), null);
  assert.equal(tvReturn([{ line: 0, row: 'new', cards: [], tail: 1 }], 'shelves', null), null);
});
check('scrolling: nothing when it is whole, the least that shows it, its start when it is too big', () => {
  assert.equal(scrollToShow(100, 300, 0, 500), 0);
  assert.equal(scrollToShow(400, 600, 0, 500), 100);
  assert.equal(scrollToShow(-50, 150, 0, 500), -50);
  assert.equal(scrollToShow(200, 900, 0, 500), 200);
});

const AGENTS = {
  tv: [
    'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.5) AppleWebKit/537.36 (KHTML, like Gecko) 85.0.4183.93/6.5 TV Safari/537.36',
    'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.5359.211 Safari/537.36 WebAppManager',
    'Mozilla/5.0 (Linux; Android 9; AFTT Build/PS7233) AppleWebKit/537.36 (KHTML, like Gecko) Silk/108.4.6 like Chrome/108 Safari/537.36',
    'Mozilla/5.0 (Linux; Android 12; BRAVIA 4K VH2) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux armv7l) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0 Safari/537.36 CrKey/1.56.500000',
  ],
  not: [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
    'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    'Mozilla/5.0 (Linux; Tizen 2.3; SAMSUNG SM-Z130H) AppleWebKit/537.3 (KHTML, like Gecko) Version/2.3 Mobile Safari/537.3',
  ],
};
check('televisions are known by what their browsers say, and nothing else is', () => {
  for (const agent of AGENTS.tv) assert.ok(isTvAgent(agent), agent);
  for (const agent of AGENTS.not) assert.ok(!isTvAgent(agent), agent);
});
check('offered to a television and to a big screen with only a finger; never to a laptop, a tablet, a phone, or once turned down', () => {
  const plain = { agent: AGENTS.not[0], longSide: 1920, coarse: false, dismissed: false };
  assert.equal(offersTv(plain), false);
  assert.equal(offersTv({ ...plain, coarse: true }), true);
  assert.equal(offersTv({ ...plain, coarse: true, longSide: 1376 }), false);
  assert.equal(offersTv({ ...plain, agent: AGENTS.tv[1], longSide: 960 }), true);
  assert.equal(offersTv({ ...plain, agent: AGENTS.tv[1], dismissed: true }), false);
  assert.equal(offersTv({ ...plain, coarse: true, dismissed: true }), false);
});

const css = read('app/globals.css');
const block = css.slice(css.indexOf('/* ==== TV MODE (web-tv/'), css.indexOf('/* ==== TV MODE ==== END'));
const bare = block.replace(/\/\*[\s\S]*?\*\//g, '');
check('the ring is 6px in the glow colour, on cards and on keys, and stands off every theme 3:1', () => {
  assert.equal((bare.match(/outline: calc\(var\(--border-width-line\) \* 3\) solid var\(--color-accent\);/g) ?? []).length, 2);
  assert.match(read('app/theme/tokens.css'), /--border-width-line: 2px;/);
  const faint = THEMES.flatMap((theme) => ['paper', 'sun-pale'].map((ground) => [theme.id, ground, contrastRatio(theme.tokens.accent, theme.tokens[ground])])).filter(([, , ratio]) => ratio < 3);
  assert.deepEqual(faint, []);
});
check('with the mode off not one rule applies: every rule asks for the mark, or for the hints that are only drawn with it', () => {
  const selectors = [...bare.matchAll(/(?:^|[{}])\s*([^{}@]+)\{/g)].flatMap((match) => match[1].trim().split(/,(?![^(]*\))/).map((one) => one.trim()));
  assert.ok(selectors.length > 12, `read ${selectors.length} rules`);
  assert.deepEqual(selectors.filter((one) => !one.startsWith('html[data-tv-mode] ') && !one.includes('.media-tv-hints')), []);
});
check('nothing slides, fades or glides, so there is nothing for reduced motion to stop', () => {
  assert.doesNotMatch(bare, /transition|animation|scroll-behavior/);
  assert.doesNotMatch(read('app/components/web-tv/use-tv-mode.ts'), /'smooth'/);
});

console.log(failed === 0 ? 'ok: TV MODE' : `FAILED: ${failed}`);
process.exit(failed === 0 ? 0 : 1);
