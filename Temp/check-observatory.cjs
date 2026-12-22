/**
 * OBSERVATORY's own marks, held where they can fail (SPEC-media-redesign.md phase 5): MEDIA's results numbered ENTRY NO., and the
 * gold corner ticks on its cards. Two claims, read out of `app/globals.css`:
 *   1. no number is ever skipped: what is counted is exactly what shows a number, the same marked lines in both rules;
 *   2. they show in no other theme: every rule that writes the words, draws a tick or wears an observatory dye is OBSERVATORY's alone.
 * The page itself is driven by `scripts/drive-observatory.cjs`.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = (css) => [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map((m) => ({ head: m[1].trim().replace(/\s+/g, ' '), body: m[2] }));
/** A selector list apart at its top-level commas (`:is(.a, .b)` stays one). */
const apart = (head) => {
  const out = [''];
  let depth = 0;
  for (const letter of head) {
    if (letter === ',' && depth === 0) {
      out.push('');
      continue;
    }
    depth += letter === '(' ? 1 : letter === ')' ? -1 : 0;
    out[out.length - 1] += letter;
  }
  return out.map((one) => one.trim());
};
const site = rules(read('app/globals.css'));
const OWN = "html[data-theme='observatory']";

const says = site.filter((rule) => /content:\s*'ENTRY NO\. ' counter\(media-entry\)/.test(rule.body));
assert.equal(says.length, 1, 'one rule writes ENTRY NO. and its number');
const counts = site.filter((rule) => rule.head.startsWith(OWN) && /counter-increment:\s*media-entry/.test(rule.body));
assert.equal(counts.length, 1, 'one rule counts the entries');
const shown = /li\[data-view\] :is\(([^)]*)\)::before$/.exec(says[0].head);
const counted = /section\[data-media-density\] li\[data-view\]:not\(\[data-site-card='waiting'\]\):has\(([^)]*)\)$/.exec(counts[0].head);
assert.ok(shown, 'the number stands before the marked lines of a result');
assert.ok(counted, 'only a result that shows its number is counted');
assert.equal(counted[1], shown[1], 'the lines that show a number are the lines that are counted, so none is skipped');

const reset = site.filter((rule) => rule.head.startsWith(OWN) && /counter-reset:\s*media-entry/.test(rule.body));
assert.deepEqual(reset.map((rule) => rule.head), [`${OWN} section[data-media-density]`], "the count starts once, on MEDIA's own stream");

// Everything in its block of the style sheet is its own, the plain rules (a margin, a field's hint) as well as the marks.
const whole = fs.readFileSync(path.join(__dirname, '..', 'app/globals.css'), 'utf8').replace(/\r/g, '');
const from = whole.indexOf('/* ARCHIVE / OBSERVATORY');
assert.ok(from > 0, 'its block is found');
const next = whole.slice(from).search(/\n\/\* [^*]*\*\/\n(?!html\[data-theme='observatory'\]|@media)/);
const block = rules(whole.slice(from, next === -1 ? undefined : from + next).replace(/\/\*[\s\S]*?\*\//g, ''));
assert.ok(block.length >= 15, `its rules are read (${block.length})`);
for (const rule of block) for (const one of apart(rule.head)) assert.ok(one.startsWith(OWN), `every rule in its block is its own: "${one}"`);

const ticks = site.filter((rule) => /--tick\b/.test(rule.body));
assert.equal(ticks.length, 1, 'one rule draws the corner ticks');
const sheets = [...site, ...rules(read('app/theme/constitution.css'))];
const wearing = sheets.filter((rule) => /ENTRY NO|--tick\b|--dye-observatory-/.test(rule.body));
assert.ok(wearing.length >= 5, `the rules are found (${wearing.length})`);
for (const rule of wearing)
  for (const one of apart(rule.head))
    assert.ok(one.startsWith(OWN) || one.startsWith("html[data-constitution='glass'][data-theme='observatory']"), `only OBSERVATORY wears it: "${one}"`);

console.log(`observatory: the counted lines are the numbered lines (${shown[1]}); ${wearing.length} rules with its marks, all its own`);
