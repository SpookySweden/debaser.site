/**
 * A comment told from chat in a room, with nothing new kept for it (app/lib/watch/remarks.ts): its words begin with its moment, and the
 * line's own second is that moment.
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/watch/remarks.ts --rootDir app --outDir Temp/room-remarks-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *
 * Every rule is asked twice: of the rules as they are, and with a fault put into them (PLANTS), which the rule must see.
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const Module = require('node:module');
const path = require('node:path');

const FILE = path.join(__dirname, 'room-remarks-out', 'lib', 'watch', 'remarks.js');
const SOURCE = readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
function rulesFrom(text) {
  const made = new Module(FILE, module);
  made.filename = FILE;
  made.paths = module.paths;
  made._compile(text, FILE);
  return made.exports;
}
const line = (body, mediaSeconds) => ({ body, mediaSeconds });

const RULES = {
  'a comment comes back as it went in: its moment and its words'(r) {
    for (const at of [0, 7, 59, 60, 192, 3599, 3600, 3792, 36000]) assert.deepEqual(r.readRemark(line(r.remarkBody('  the wind here ', at + 0.7), at)), { at, words: 'the wind here' });
  },
  'the moment is written as people write it'(r) {
    assert.deepEqual([0, 7, 192, 3792].map(r.momentWords), ['0:00', '0:07', '3:12', '1:03:12']);
    assert.equal(r.momentWords(Number.NaN), '0:00');
  },
  'chat is chat, a time in it or not'(r) {
    assert.equal(r.readRemark(line('Good evening', 192)), null);
    assert.equal(r.readRemark(line('10:30 I am off to bed', 192)), null);
    assert.equal(r.readRemark(line('at 3:12 the wind', 192)), null);
    assert.equal(r.readRemark(line('3:12', 192)), null);
  },
  'a line kept with a part of a second is read by its whole one'(r) {
    assert.deepEqual(r.readRemark(line('3:12 here', 192.84)), { at: 192, words: 'here' });
  },
  'it is never longer than a line may be'(r) {
    const body = r.remarkBody('x'.repeat(500), 192);
    assert.equal(body.length, 500);
    assert.equal(r.readRemark(line(body, 192)).words.length, 495);
  },
  'more than one line of words stays whole'(r) {
    assert.equal(r.readRemark(line('0:07 one\ntwo', 7)).words, 'one\ntwo');
  },
};
/** The rule's name, what to find in the made code, what to put there. */
const PLANTS = [
  ['a comment comes back as it went in: its moment and its words', 'words.trim()', 'words'],
  ['the moment is written as people write it', "padStart(2, '0')", "padStart(1, '0')"],
  ['chat is chat, a time in it or not', /momentWords\(line\.mediaSeconds\) !== found\[1\]/, 'false'],
  ['a line kept with a part of a second is read by its whole one', 'at: Math.floor(line.mediaSeconds)', 'at: line.mediaSeconds'],
  ['it is never longer than a line may be', /\.slice\(0, [\w.]+\)/, ''],
  ['more than one line of words stays whole', '[\\s\\S]*', '.*'],
];

const real = rulesFrom(SOURCE);
for (const [name, rule] of Object.entries(RULES)) {
  rule(real);
  const plants = PLANTS.filter(([of]) => of === name);
  assert.ok(plants.length > 0, `no fault planted for: ${name}`);
  for (const [, find, put] of plants) {
    const bad = SOURCE.replace(find, () => put);
    assert.notEqual(bad, SOURCE, `the place of a fault is gone: ${find}`);
    assert.throws(() => rule(rulesFrom(bad)), `not seen: ${name}`);
  }
  console.log(`ok  ${name}`);
}
console.log(`check-room-remarks: ${Object.keys(RULES).length} rules, ${PLANTS.length} faults seen`);
