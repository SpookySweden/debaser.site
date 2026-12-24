/**
 * WHAT IS REAL's key while its card is up (docs/lanes/show-and-true/BRIEF-2.md, 2): a filled pill like the site's other open keys,
 * at 4.5 to 1 or better on every theme, and winning over the pale fill every other open button gets. The measured half is
 * scripts/drive-show-view.cjs.
 * `--plants`: each plant must be seen red. Run: node Temp/check-open-key.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (...at) => fs.readFileSync(path.join(__dirname, '..', 'app', ...at), 'utf8').replace(/\r\n/g, '\n');
const CSS = read('globals.css');
const THEMES = read('lib', 'ui', 'themes.ts');

const luminance = (hex) => {
  const c = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

function run(css = CSS, themes = THEMES) {
  const rule = /\n(button\.seen-in\[aria-expanded='true'\]:not\(:active\)) \{([^}]*)\}/.exec(css);
  assert.ok(rule, 'the open key has its own look (a rule that names the button, so it wins over the pale fill)');
  const of = (name) => new RegExp(`(?:^|\\n)\\s*${name}: var\\(--color-(\\w+)\\);`).exec(rule[2])?.[1];
  const [fill, words] = [of('background-color'), of('color')];
  assert.ok(fill && words, 'a fill and words, both from the theme');
  const dyes = Object.fromEntries([...themes.matchAll(/^ {2}(\w+): '(#[0-9a-fA-F]{6})',/gm)].map((m) => [m[1], m[2]]));
  const inks = (name) => [...themes.matchAll(new RegExp(`^\\s+'?${name}'?: DYES\\.(\\w+),`, 'gm'))].map((m) => dyes[m[1]]);
  const [fills, on] = [inks(fill), inks(words)];
  assert.ok(fills.length > 10 && fills.length === on.length, `every theme was read (${fills.length}, ${on.length})`);
  let least = 21;
  fills.forEach((each, i) => {
    const [a, b] = [luminance(each), luminance(on[i])];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    assert.ok(ratio >= 4.5, `theme ${i}: ${words} on ${fill} is ${ratio.toFixed(1)} to 1`);
    least = Math.min(least, ratio);
  });
  return { themes: fills.length, least };
}

if (process.argv.includes('--plants')) {
  const sub = (text, from, to) => {
    assert.ok(text.includes(from), `the plant's line is there: ${from}`);
    return text.replace(from, () => to);
  };
  const plants = {
    'no look of its own (orange on cream again)': () => run(sub(CSS, "button.seen-in[aria-expanded='true']:not(:active) {", '.never {')),
    'the sun for words on a pale fill': () => run(sub(CSS, "  background-color: var(--color-sun);\n  color: var(--color-hardware);", '  background-color: var(--color-sun-pale);\n  color: var(--color-sun);')),
  };
  let missed = 0;
  for (const [name, plant] of Object.entries(plants)) {
    try {
      plant();
      console.log(`NOT CAUGHT: ${name}`);
      missed += 1;
    } catch (error) {
      console.log(`caught: ${name} (${error.message.split('\n')[0]})`);
    }
  }
  process.exit(missed === 0 ? 0 : 1);
}

const got = run();
console.log(`check-open-key: all passed (${got.themes} themes, the least ${got.least.toFixed(1)} to 1)`);
