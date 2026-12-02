/**
 * The keyboard's ring, held where it can fail (R1130-59).
 *
 * The site draws its own ring round whatever the keyboard is on: a 2px dotted outline. It was always the theme's `bubble`, and on
 * the light themes that ring all but vanished into the cream (CRUMB 1.80:1, SHERBET PINK 1.06:1, nine themes under 3:1, which is
 * the floor for a mark that shows where you are, WCAG 1.4.11). So this reads the ring rules out of `app/globals.css` itself, takes
 * the colour each one actually draws in, and measures it in every theme against the window (`paper`) and the pale panel
 * (`sun-pale`: a field you are typing in, the top bar, and the LIQUID GLASS halo, which is one of the two). A rule that paints a
 * ring in a colour that cannot be seen fails here, whatever its name.
 *
 * Steps: the runner matches the `npx tsc ` prefix literally, inside this block.
 *   npx tsc app/lib/ui/themes.ts app/lib/ui/colour.ts --outDir Temp/themes-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { contrastRatio } = require('./themes-out/colour.js');
const { THEMES } = require('./themes-out/themes.js');

const css = fs.readFileSync(path.join(__dirname, '..', 'app', 'globals.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Every rule whose selector is a keyboard state and whose body draws the dotted ring, with the colour it draws it in. */
const rings = [];
for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const selector = match[1].trim().replace(/\s+/g, ' ');
  const body = match[2];
  if (!/:focus(-visible)?\b/.test(selector)) continue;
  const ring = body.match(/outline:\s*2px dotted var\(--color-([a-z-]+)\)/) ?? body.match(/outline-color:\s*var\(--color-([a-z-]+)\)/);
  if (!ring) continue;
  rings.push({ selector, token: ring[1] });
}

// The rings a component draws for itself in its classes (`focus-visible:outline-bubble` and the like): every one in app/.
function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx|ts)$/.test(entry.name)) out.push(full);
  }
  return out;
}
const APP = path.join(__dirname, '..', 'app');
for (const file of walk(APP)) {
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(/(?:peer-|group-)?focus(?:-visible|-within)?:outline-([a-z]+(?:-[a-z]+)*)/g)) {
    const token = match[1];
    // Not a colour; or `current`, the key's own word colour, which reads on its ground by the 4.5:1 rule already; or the beat
    // box's own fixed palette (`bb-*`, a tool with a look of its own that no theme reaches).
    if (/^(none|hidden|dotted|dashed|solid|double|offset|current|bb-|[0-9])/.test(token)) continue;
    rings.push({ selector: `${path.relative(APP, file)}: ${match[0]}`, token });
  }
}

// Every ring sits one pixel out from its key, on the window or the pale panel, the accent plate's included (its own colour is
// only so it isn't the plate's: `focus-ring-accent`).
const HOUSE = rings;
assert.ok(HOUSE.length >= 2, `expected the plates' and the fields' rings in globals.css, found ${HOUSE.length}`);

const short = [];
for (const ring of HOUSE) {
  for (const theme of THEMES) {
    const ink = theme.tokens[ring.token];
    assert.ok(ink, `${ring.selector}: --color-${ring.token} is not a theme token`);
    for (const ground of ['paper', 'sun-pale']) {
      const ratio = contrastRatio(ink, theme.tokens[ground]);
      if (ratio < 3) short.push(`${theme.id}: ${ring.token} on ${ground} ${ratio.toFixed(2)}:1  (${ring.selector.slice(0, 60)})`);
    }
  }
}

// Every bracket key wears the ring too (R1130-59 B): PREFERENCES' THEME and BACKGROUND rows and the top bar's module keys are
// plain `.key`, and they wore the browser's own ring because no house rule drew one.
const keyRing = rings.find((ring) => ring.selector.split(',').some((part) => /^\.key:focus-visible$/.test(part.trim())));
assert.ok(keyRing, 'no `.key:focus-visible` rule draws the house ring: a key the keyboard is on wears the browser\'s ring');
assert.equal(keyRing.token, 'focus-ring', '`.key:focus-visible` rings in focus-ring');

console.log(`rings read from globals.css: ${HOUSE.length} (${[...new Set(HOUSE.map((ring) => ring.token))].join(', ')}), themes: ${THEMES.length}`);
if (short.length) {
  console.log(short.join('\n'));
  assert.fail(`${short.length} ring(s) under 3:1`);
}
console.log('focus-ring: PASS - every keyboard ring stands off the window and the pale panel 3:1 in every theme');
