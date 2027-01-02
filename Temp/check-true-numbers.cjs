/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * THE NUMBERS' GUARD: every physical number OMEGA draws with is true, or is marked as the owner's choice or as not yet true.
 * The list is `app/lib/backdrops/real/numbers.json`; beside each number in the code stands only its id (a REAL comment).
 * `real/not-real.json` holds the numbers of the watched files that stand for nothing real (or are not sorted yet).
 *
 *   node Temp/check-true-numbers.cjs          Pure: reads the code, no build, no network.
 *
 * Red when:
 *   1. the list is not true to the code (a listed place is gone or changed, or its id is not beside it);
 *   2. (strict only) a watched file holds a number, or a line of words with a unit in it, that is neither listed nor in not-real.json;
 *   3. a gap goes under a word (TRUE but more than twice off; any other mark without what it needs);
 *   4. two of our own numbers disagree and that is not known, or a known pair agrees and was not struck off;
 *   5. the pile of OVERSIGHT grows, or (strict only) the pile of unsorted numbers: lower a ceiling freely, never raise it without a line saying who allowed it.
 *
 * THE SWITCH: "strict" in numbers.json. Off while many lanes add numbers every hour: a number nobody has sorted is then a yellow
 * line, named and counted, and stops nobody. Turn it on when the lanes are quiet, after sorting what is yellow.
 * 6 is a yellow line only: docs/cosmology.md changed since the entries were last read against it.
 *
 * It then plants faults in what it reads (never on disk) and fails if one of them passes.
 *
 * It reads every file under app/ it needs with readdirSync from 'app/lib', so `checks:changed` picks it for any change of 'app'.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const LIST = 'app/lib/backdrops/real/numbers.json';
const NOT_REAL = 'app/lib/backdrops/real/not-real.json';
const WORDS_OF_A_KIND = ['cells', 'ms', 'look', 'seed', 'unsorted'];
const REAL_COMMENT = / ?\/\* REAL [A-Z0-9 ]+ \*\//g;

/** A planted fault: the file as it would read with it. */
const PLANTED = new Map();
/** Each file is read from disk once. */
const ON_DISK = new Map();
const read = (file) => {
  if (PLANTED.has(file)) return PLANTED.get(file);
  if (!ON_DISK.has(file)) ON_DISK.set(file, fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n'));
  return ON_DISK.get(file);
};
const json = (file) => JSON.parse(read(file));

/* ---------------------------------------------------------------- what is watched */
const USES = /import[^;]*\b(LY_PER_UNIT|UNITS|YEARS_PER_CYCLE)\b[^;]*from/;
function walk(dir, out = []) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const file = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walk(file, out);
    else if (file.endsWith('.ts')) out.push(file);
  }
  return out;
}
let TREE = null;
function watchedFiles(list) {
  const all = new Set(list.watched);
  for (const row of list.rows) for (const at of row.at) if (!at.file.endsWith('.md')) all.add(at.file);
  for (const file of (TREE ??= [...walk('app/lib/backdrops'), ...walk('app/lib/life')])) if (USES.test(read(file))) all.add(file);
  return [...all].filter((file) => ON_DISK.has(file) || fs.existsSync(path.join(ROOT, file))).sort();
}

/* ---------------------------------------------------------------- the numbers and the words of one file */
const HARMLESS = new Set([0, 1, 2]);
const UNIT_WORD = /\b(LY|AU|KM|SUNS|YEARS|KELVIN|HOURS)\b|light-years|each stands for/;

/** `{ numbers: [{ name, line }], words: [{ text, line }] }`. A name is the top-level constant and the keys down to the figure. */
const SCANNED = new Map();
function scan(file, source) {
  const key = `${file}\n${source}`;
  if (!SCANNED.has(key)) SCANNED.set(key, scanNow(file, source));
  return SCANNED.get(key);
}
function scanNow(file, source) {
  const numbers = [];
  const words = [];
  if (file.endsWith('.json')) {
    const lines = source.split('\n');
    const down = (value, name) => {
      if (typeof value === 'number') {
        if (!HARMLESS.has(Math.abs(value))) numbers.push({ name, line: -1 });
      } else if (Array.isArray(value)) value.forEach((v) => down(v, `${name}[]`));
      else if (value !== null && typeof value === 'object') for (const [k, v] of Object.entries(value)) down(v, name ? `${name}.${k}` : k);
    };
    down(JSON.parse(lines.join('\n')), '');
    return { numbers, words };
  }
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const lineOf = (node) => tree.getLineAndCharacterOfPosition(node.getStart(tree)).line;
  const down = (node, name) => {
    if (ts.isFunctionLike(node) || ts.isClassLike(node) || ts.isTypeNode(node)) return;
    if (ts.isNumericLiteral(node)) {
      const hex = /^0[xX]/.test(node.getText(tree));
      if (!hex && !HARMLESS.has(Number(node.text)) && !/seed|hash/i.test(name)) numbers.push({ name, line: lineOf(node) });
      return;
    }
    if (ts.isPropertyAssignment(node)) return down(node.initializer, `${name}.${node.name.getText(tree).replace(/['"]/g, '')}`);
    if (ts.isArrayLiteralExpression(node)) return node.elements.forEach((e) => down(e, `${name}[]`));
    ts.forEachChild(node, (child) => down(child, name));
  };
  for (const statement of tree.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declared of statement.declarationList.declarations) if (declared.initializer) down(declared.initializer, declared.name.getText(tree));
  }
  const say = (node) => {
    if (ts.isImportDeclaration(node)) return;
    const text = ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node) ? node.text : ts.isTemplateExpression(node) ? null : undefined;
    if (typeof text === 'string' && UNIT_WORD.test(text) && /\d/.test(text)) words.push({ text, line: lineOf(node) });
    ts.forEachChild(node, say);
  };
  say(tree);
  return { numbers, words };
}

/** Which lines of a file a listed place stands on. */
function listedLines(list, file, source) {
  const lines = source.split('\n').map((line) => line.replace(REAL_COMMENT, ''));
  const on = new Set();
  for (const row of list.rows)
    for (const at of row.at) if (at.file === file) lines.forEach((line, i) => line.includes(at.text) && on.add(i));
  return on;
}

/* ---------------------------------------------------------------- our own numbers against each other (claim 4) */
function loadTs() {
  require.extensions['.ts'] = (module, file) => {
    const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } });
    module._compile(out.outputText, file);
  };
  return (file) => require(path.join(ROOT, 'app/lib', file));
}
/** A number a file keeps to itself, read out of its text. */
function kept(file, pattern) {
  const found = read(file).match(pattern);
  assert.ok(found, `${file}: ${pattern} is not there any more`);
  return Number(found[1].replace(/_/g, ''));
}
function pairs() {
  const load = loadTs();
  const B = 'backdrops/';
  const edit = load(`${B}cyclical/edit-model.ts`);
  const places = load(`${B}cyclical/places.ts`);
  const cosmology = load(`${B}cyclical/cosmology.ts`);
  const width = load(`${B}cyclical/width-words.ts`);
  const sky = load(`${B}cyclical/sky-temperature.ts`);
  const stretch = load(`${B}starfieldplus/stretch.ts`);
  const dive = 'app/lib/backdrops/cyclical/dive.ts';
  const ruler = kept(dive, /const RULER_AU_PER_UNIT = ([\d._]+)/);
  const auPerLy = kept(dive, /const AU_PER_LY = ([\d._]+)/);
  const daySeconds = kept(dive, /export const GALAXY_DAY_S = ([\d._]+)/);
  const lyPerUnit = load(`${B}cyclical/layout.ts`).LY_PER_UNIT;
  const smallest = 0.14; // a world's least radius (universe.ts)
  const EARTHS_PER_SUN = 332946;
  const yearSeconds = 1 / edit.UNITS.yearsPerSecond;
  const middleSpin = 0.03 + 0.5 * 0.12; // bodies.ts, a rocky world's middle turning
  const powers = read('app/lib/backdrops/starfieldplus/powers.ts').match(/([\d.]+) \+ planet\.radius \* ([\d.]+),/);
  assert.ok(powers, 'powers.ts: a loose world\'s mass is not written as it was');
  const fog = cosmology.fOfYears(380_000);
  const today = cosmology.fOfYears(13.8e9);
  return [
    ['map-width', width.POINT_B_LY * cosmology.WIDTH.widest, Number(read('docs/cosmology.md').match(/\| THE PIECE \| About ([\d.]+) billion light-years/)?.[1]) * 1e9],
    ['hole-start', places.SUNS_PER_MASS, 10 ** cosmology.SEEDS.suns[1]],
    ['sky-width', width.widthLy(today) / width.widthLy(fog), 3000 / sky.SKY_NOW_K],
    ['early-warmth', load('life/where.ts').WARM.room, sky.skyKelvinAt(cosmology.fOfYears(50e6))],
    ['stars-gulf', (lyPerUnit * auPerLy) / ruler, stretch.STARS_TRUE],
    ['world-weight', (Number(powers[1]) + smallest * Number(powers[2])) * EARTHS_PER_SUN, smallest * edit.MASS_PER_RADIUS * edit.UNITS.earthsPerMass],
    ['world-ruler', (ruler * 149.6e6) / stretch.RATIOS.SUN, edit.UNITS.earthsPerRadius * 6371],
    ['second-days', daySeconds / 86_400, edit.UNITS.yearsPerSecond * 365.25],
    ['ground-pace', 86_400 / kept('app/lib/backdrops/starfieldplus/step-ground.ts', /const GROUND_DAY = ([\d._]+)/), 3600 /* asked for on 12 December */],
    ['land-ball', load(`${B}starfieldplus/terrain/grown/deep.ts`).RADIUS / 1000, edit.UNITS.earthsPerRadius * smallest * 6371],
    ['village-day', json('app/lib/life/data/time.json').clock.yearDays, yearSeconds / ((2 * Math.PI) / middleSpin)],
  ];
}
const agree = (a, b) => Math.abs(a - b) <= 0.1 * Math.max(Math.abs(a), Math.abs(b));

/* ---------------------------------------------------------------- the five claims */
const within = (ours, real) => {
  const [lo, hi] = Array.isArray(real) ? real : [real, real];
  return ours >= lo / 2 && ours <= hi * 2;
};

let PAIRS = null;
function problems() {
  const list = json(LIST);
  const notReal = json(NOT_REAL);
  const red = [];
  const unmarked = [];
  // Where a number or words that nobody has sorted go: red when strict, else yellow.
  const open = list.strict === true ? red : unmarked;
  const ids = new Map(list.rows.map((row) => [row.id, row]));
  if (ids.size !== list.rows.length) red.push('two rows share an id');

  /* 1: the list is true to the code */
  for (const row of list.rows) {
    if (!row.at.length && !row.absent) red.push(`${row.id}: no place in the code, and no "absent" saying why`);
    for (const at of row.at) {
      if (!fs.existsSync(path.join(ROOT, at.file))) {
        red.push(`${row.id}: ${at.file} is gone`);
        continue;
      }
      const lines = read(at.file).split('\n');
      const bare = lines.map((line) => line.replace(REAL_COMMENT, ''));
      const hits = bare.flatMap((line, i) => (line.includes(at.text) ? [i] : []));
      if (hits.length !== 1) red.push(`${row.id}: ${at.file} no longer holds exactly one \`${at.text}\` (${hits.length}). Say in numbers.json what the new figure is`);
      else if (!/\.(json|md)$/.test(at.file)) {
        const beside = `${lines[hits[0] - 1] ?? ''}\n${lines[hits[0]]}`;
        if (![...beside.matchAll(/\/\* REAL ([A-Z0-9 ]+) \*\//g)].some((m) => m[1].split(' ').includes(row.id))) red.push(`${row.id}: the id is not beside \`${at.text}\` in ${at.file}`);
      }
    }
  }

  /* 2: a new number has a mark */
  let unsorted = 0;
  for (const file of watchedFiles(list)) {
    const source = read(file);
    for (const [, said] of source.matchAll(/\/\* REAL ([A-Z0-9 ]+) \*\//g))
      for (const id of said.split(' ')) if (!ids.get(id)?.at.some((at) => at.file === file)) red.push(`${file}: REAL ${id} stands there, and the list has no such place`);
    const { numbers, words } = scan(file, source);
    const on = listedLines(list, file, source);
    const sorted = new Map();
    for (const word of WORDS_OF_A_KIND) for (const name of notReal.numbers[file]?.[word] ?? []) sorted.set(name, word);
    const seen = new Set();
    for (const { name, line } of numbers) {
      if (on.has(line)) continue;
      if (sorted.get(name) === 'unsorted' && !seen.has(name)) unsorted += 1;
      seen.add(name);
      if (!sorted.has(name)) {
        open.push(`a new number: ${file} line ${line + 1}, ${name}. Give it a row in numbers.json, or if it stands for nothing real add "${name}" to not-real.json under this file (cells, ms, look or seed)`);
        sorted.set(name, 'reported');
      }
    }
    const said = new Set(notReal.words[file] ?? []);
    for (const { text, line } of words)
      if (!on.has(line) && !said.has(text)) open.push(`new words with a unit: ${file} line ${line + 1}, ${JSON.stringify(text)}. A row in numbers.json, or this text in not-real.json under "words"`);
  }

  /* 3: no gap goes under a word */
  const computed = (PAIRS ??= pairs());
  for (const row of list.rows) {
    const need = (ok, what) => ok || red.push(`${row.id} (${row.mark}): ${what}`);
    need(['TRUE', 'CHOICE', 'MACHINE', 'OVERSIGHT', 'CLASH'].includes(row.mark), 'no such mark');
    need(typeof row.ours === 'number' && row.from, 'ours and from are needed');
    need(row.real !== null || row.why, 'no real figure and no "why"');
    if (row.mark === 'TRUE') {
      need(row.real !== null && within(row.ours, row.real), `ours ${row.ours} is more than twice off ${row.real}`);
      need(/^https:\/\//.test(row.from), 'a true number names the page it was looked up on');
    }
    if (row.mark === 'CHOICE') need(/^\d{4}-\d\d-\d\d$/.test(row.his?.day ?? '') && row.his?.row, "the owner's choice needs the day and the row");
    if (row.mark === 'MACHINE') need(row.cost && row.round, 'needs what it would cost and the way round');
    if (row.mark === 'CLASH') need(computed.some(([name]) => name === row.pair), 'needs the pair that works it out');
  }

  /* 4: our own numbers agree */
  for (const [name, a, b] of computed) {
    const known = list.knownClashes.includes(name);
    assert.ok(Number.isFinite(a) && Number.isFinite(b), `pair ${name}: ${a} and ${b}`);
    if (!agree(a, b) && !known) red.push(`two of our own numbers disagree, ${name}: ${a} and ${b}`);
    if (agree(a, b) && known) red.push(`pair ${name} has come right (${a} and ${b}): strike it from knownClashes and mark its row again`);
  }

  /* 5: the piles only shrink */
  const oversights = list.rows.filter((row) => row.mark === 'OVERSIGHT').length;
  if (oversights > list.oversightMost) red.push(`${oversights} numbers nobody asked about, ${list.oversightMost} allowed`);
  if (list.strict === true && unsorted > list.unsortedMost) red.push(`${unsorted} unsorted numbers, ${list.unsortedMost} allowed: sort the new one (cells, ms, look, seed) or give it a row`);

  /* 6: the goal grew */
  const goal = crypto.createHash('sha1').update(read('docs/cosmology.md')).digest('hex').slice(0, 12);
  const yellow = goal === list.goal.hash ? null : `docs/cosmology.md changed since ${list.rows.length} entries were read against it (now ${goal})`;

  const marks = {};
  for (const row of list.rows) marks[row.mark] = (marks[row.mark] ?? 0) + 1;
  return { red, yellow, unmarked, marks, unsorted, pairs: computed };
}

/* ---------------------------------------------------------------- the planted faults */
const row = (id, change) => (text) => {
  const at = text.split('\n').findIndex((line) => line.includes(`"id":"${id}"`));
  const lines = text.split('\n');
  const end = lines[at].endsWith(',') ? ',' : '';
  lines[at] = `  ${JSON.stringify(change(JSON.parse(lines[at].trim().replace(/,$/, ''))))}${end}`;
  return lines.join('\n');
};
const B = 'app/lib/backdrops/';
const PLACES = `${B}cyclical/places.ts`;
const FAULTS = [
  ['224 suns made 225', PLACES, (t) => t.replace('systems: 224', 'systems: 225'), /C1: .*no longer holds/],
  ['224 suns called TRUE', LIST, row('C1', (r) => ({ ...r, mark: 'TRUE' })), /C1 \(TRUE\): ours 224 is more than twice off/],
  ["the owner's choice with no day", LIST, row('C1', (r) => ({ ...r, mark: 'CHOICE' })), /C1 \(CHOICE\)/],
  ['STARS_TRUE made 212', `${B}starfieldplus/stretch.ts`, (t) => t.replace('STARS_TRUE = 211', 'STARS_TRUE = 212'), /C3: .*no longer holds/],
  ['one more nobody asked about', LIST, row('C1', (r) => ({ ...r, mark: 'OVERSIGHT' })), /nobody asked about/],
  ['the id taken from the code', PLACES, (t) => t.replace(/(\/\* REAL [A-Z0-9 ]*?) C1\b/g, '$1'), /C1: the id is not beside/],
];
// (The fifth: the ceiling one lower is the same as one OVERSIGHT more.)
FAULTS[4] = ['one more nobody asked about', LIST, (t) => t.replace(/"oversightMost": (\d+)/, (_, n) => `"oversightMost": ${n - 1}`), /nobody asked about/];

/** A new number, looked at with the switch each way: strict it is red; not strict it is named in yellow and nothing is red. */
const FATED = `${B}cyclical/fated.ts`;
const NEW_NUMBER = /a new number: .*COMETS_A_YEAR/;
const strictly = (on) => (text) => text.replace(/"strict": (true|false)/, `"strict": ${on}`);

function withPlants(changes, look) {
  for (const [file, change] of changes) {
    const was = read(file);
    const now = change(was);
    assert.ok(now !== was || file === LIST, `a planted fault no longer changes ${file}`);
    PLANTED.set(file, now);
  }
  const found = look(problems());
  PLANTED.clear();
  return found;
}
const comets = [FATED, (t) => `${t}\nconst COMETS_A_YEAR = 12;\n`];

function planted() {
  const faults = FAULTS.map(([name, file, change, expected]) => [name, withPlants([[file, change]], ({ red }) => red.some((line) => expected.test(line)))]);
  return [
    ...faults,
    ['a new number, strict: red', withPlants([comets, [LIST, strictly(true)]], ({ red }) => red.some((line) => NEW_NUMBER.test(line)))],
    ['a new number, not strict: yellow and not red', withPlants([comets, [LIST, strictly(false)]], ({ red, unmarked }) => unmarked.some((line) => NEW_NUMBER.test(line)) && !red.some((line) => NEW_NUMBER.test(line)))],
  ];
}

module.exports = { scan, watchedFiles, listedLines, problems, read, LIST, NOT_REAL, ROOT };

if (require.main === module) {
  const { red, yellow, unmarked, marks, unsorted } = problems();
  if (yellow) console.log(`yellow - ${yellow}`);
  for (const line of unmarked) console.log(`yellow - ${line}`);
  if (unmarked.length) console.log(`yellow - ${unmarked.length} not sorted by anybody yet (red when "strict" is on)`);
  for (const line of red) console.log(`not ok - ${line}`);
  assert.equal(red.length, 0, `${red.length} number(s) not held`);
  for (const [name, caught] of planted()) {
    assert.ok(caught, `the planted fault passed: ${name}`);
    console.log(`ok - caught: ${name}`);
  }
  console.log(`ok - ${Object.values(marks).reduce((a, b) => a + b, 0)} numbers held: ${JSON.stringify(marks)}, ${unsorted} others not sorted yet`);
}
