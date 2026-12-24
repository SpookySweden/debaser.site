/**
 * SHOW VIEW's corner (docs/lanes/show-and-true/BRIEF-2.md, 1), on the code the corner runs:
 *   1. at every share of a cycle, on the web, in a galaxy, a system, a world and low over it, it says only the time and age, the
 *      width with NOT TO SCALE, the sky's temperature and what the place is: none of the lines the brief took away;
 *   2. its lines, at the tokens' letter size and the stylesheet's line height, cover at most a tenth of 1920 x 1080 (the measured
 *      half is scripts/drive-show-view.cjs);
 *   3. the corner component draws these lines in SHOW, its keys are unseen there, and S OR ESC TO LEAVE is up for six seconds.
 * `--plants`: each plant must be seen red. Run: node Temp/check-show-corner.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical');
const read = (...at) => fs.readFileSync(path.join(...at), 'utf8').replace(/\r\n/g, '\n');
const WORDS = read(DIR, 'show-words.ts');
const PANEL = read(ROOT, 'app', 'components', 'backdrops', 'CyclicalReadout.tsx');
const CSS = read(ROOT, 'app', 'globals.css');
const TOKENS = read(ROOT, 'app', 'theme', 'tokens.css');

const GONE = /CYCLICAL OMEGA|CYCLE \d|E [■·]|ON A THREAD|IN A VOID|IN A KNOT|HOME|CLICK|WHEEL|1 S =|SEEN IN|\[ |SPREADING|THE SPREAD|DRAWING IN|WIDEST|PULLED|NEAREST|HEART|BODIES|GRAINS/;
const PLACES = {
  web: { scale: 0, 'view-ly': 4e10, place: 1, 'home-ly': 2e6, 'galaxy-grains': 4000 },
  galaxy: { scale: 1, kind: 1, 'galaxy-stage': 2, 'galaxy-ly': 1.1e5, 'heart-suns': 2.5e6, 'here-place': 1, 'here-count': 61 },
  system: { scale: 2, kind: 2, 'heart-ly': 26_000, 'next-ly': 4 },
  world: { scale: 3, kind: 0, 'sun-au': 1.4, 'heart-ly': 64_000 },
  unlit: { scale: 1, kind: 2, 'galaxy-stage': 0 },
  ground: { scale: 3, kind: 1, 'sun-au': 1.4, ground: 0, 'ground-to': 1, 'ground-km': 400, 'ground-way': 0 },
};

/** The most of the screen the panel may cover, from the lines themselves: IBM Plex Mono's letter is 0.6 of its size wide. */
function share(lines, leaveSize) {
  const size = (name) => Number(new RegExp(`--text-show-${name}: min\\(calc\\((\\d+)px`).exec(TOKENS)[1]);
  const rule = /html\[data-omega-show\] \.cyclical-readout-label \{[^}]*line-height: ([\d.]+);/.exec(CSS);
  const tall = Number(rule[1]);
  const widest = Math.max(...lines.map((line) => line.text.length)) * size('corner') * 0.6 + 16 + 4;
  const high = lines.length * size('corner') * tall + (leaveSize ?? size('card')) * tall + 8 + 4;
  return (widest * high) / (1920 * 1080);
}

function run(source = WORDS, panel = PANEL, css = CSS) {
  const file = path.join(os.tmpdir(), `show-words-${process.pid}-${Math.random().toString(36).slice(2)}.ts`);
  fs.writeFileSync(file, source);
  const S = loadTs(file, path.join(DIR, 'show-words.ts'));
  const Y = loadTs(path.join(DIR, 'cycle.ts'));
  let most = 0;
  const said = new Set();
  for (const [name, readings] of Object.entries(PLACES)) {
    const meters = Object.entries(readings).map(([id, value]) => ({ id, value }));
    for (let f = 0.0001; f < 1; f += f < 0.02 ? 0.0001 : 0.002) {
      const lines = S.showCornerLines(Y.CYCLE_EPOCH + (5 + f) * 3_600_000, 60, meters);
      const all = lines.map((line) => line.text).join(' / ');
      assert.doesNotMatch(all, GONE, `1: ${name} at ${f.toFixed(4)}: ${all}`);
      for (const kind of ['time', 'sky']) assert.ok(lines.some((line) => line.kind === kind), `1: ${name} at ${f}: no ${kind}: ${all}`);
      assert.match(all, /TIME .*AGE |TIME .* \/ AGE /, `1: time and age: ${all}`);
      if (name === 'web') assert.ok(lines.some((line) => line.kind === 'width'), `1: a width on the web at ${f}: ${all}`);
      else assert.ok(lines.some((line) => line.kind === 'place'), `1: ${name} says what it is: ${all}`);
      if (name === 'web' && f < 0.249 && /LIGHT-YEAR/.test(all)) assert.match(all, /NOT TO SCALE/, `1: not to scale at ${f}: ${all}`);
      const part = share(lines);
      assert.ok(part <= 0.1, `2: ${name} at ${f.toFixed(4)} covers ${(part * 100).toFixed(1)}%: ${all}`);
      most = Math.max(most, part);
      said.add(all.replace(/TIME [\d:]+|AGE [^/·]+|SKY [^/·]+/g, ''));
    }
  }
  const all = [...said].join('\n');
  for (const words of ['A SPIRAL GALAXY', 'BURNING', 'A SYSTEM IN', 'A GIANT GALAXY', 'A WORLD', '1.4 AU FROM ITS SUN', 'IN A DWARF GALAXY', 'NOT TO SCALE', 'NO GALAXY HERE YET']) assert.ok(all.includes(words), `1: never said: ${words}`);

  assert.match(panel, /\{showing \? \([\s\S]*?showCornerLines\(now, minutes, meters\)[\s\S]*?<LeaveLine \/>[\s\S]*?\) : \(/, '3: SHOW draws these lines in place of the corner');
  assert.match(panel, /const LEAVE_MS = 6_000;/, '3: six seconds');
  assert.match(panel, /S OR ESC TO LEAVE/, '3: the way out is said');
  assert.match(css, /html\[data-omega-show\] \.corner-keys \{\s*display: none;/, '3: the keys are unseen');
  return most;
}

if (process.argv.includes('--plants')) {
  const sub = (text, from, to) => {
    assert.ok(text.includes(from), `the plant's line is there: ${from}`);
    return text.replace(from, () => to);
  };
  const plants = {
    'the act said again': () => run(sub(WORDS, "...lines('time', joined(clock, age)),", "...lines('time', joined(clock, age)),\n    { kind: 'time', text: 'CYCLICAL OMEGA · CYCLE 442' },")),
    'the width in one long line': () => run(sub(WORDS, 'widthParts(width)', '[width]')),
    'no NOT TO SCALE': () => run(sub(WORDS, "if (!rest.includes('NOT TO SCALE')) return parts;", 'return parts;')),
    'a galaxy unnamed': () => run(sub(WORDS, "if (scale === undefined || scale < 1) return [];", 'return [];')),
    'a galaxy named before it lights': () => run(sub(WORDS, "return ['NO GALAXY HERE YET'];", "return ['A GIANT GALAXY'];")),
    'the whole corner still drawn': () => run(undefined, sub(PANEL, '{showing ? (', '{false ? (')),
    'the keys left in sight': () => run(undefined, undefined, sub(CSS, "html[data-omega-show] .corner-keys {\n  display: none;", 'html[data-omega-show] .corner-keys {\n  display: flex;')),
  };
  let missed = 0;
  for (const [name, plant] of Object.entries(plants)) {
    try {
      plant();
      console.log(`NOT CAUGHT: ${name}`);
      missed += 1;
    } catch (error) {
      console.log(`caught: ${name} (${error.message.split('\n')[0].slice(0, 150)})`);
    }
  }
  process.exit(missed === 0 ? 0 : 1);
}

const most = run();
console.log(`check-show-corner: all passed (five places; at most ${(most * 100).toFixed(1)}% of 1920 x 1080)`);
