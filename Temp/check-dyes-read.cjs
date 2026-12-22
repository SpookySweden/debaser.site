// THE MISSING WHITE (2026-12-22): the build shortens `#ffffff` to `#fff` and `#000000` to `#000` in the stylesheet it serves, and the
// backgrounds' reader took six digits only, so no background ever got a white or a black. Files it reads: app/theme/tokens.css,
// app/lib/backdrops/engine.ts (DYES, pixelFromHex), app/components/backdrops/CanvasBackdrop.tsx (readPalette), app/lib/ui/themes.ts (DYES).
//   SHORTENED  the build's own minifier does shorten a dye the backgrounds use (else the claims below prove nothing)
//   READ       every dye in engine.ts's DYES, read by the page's own readPalette from that stylesheet, is the pixel themes.ts says
//   REFUSED    a value that is no colour is still no colour
//   PLANT      with the reader put back to six digits only, white and black go missing (READ would be red)
// Run: npm run checks -- --names check-dyes-read.cjs
//      node Temp/check-dyes-read.cjs --built [folder]   the same from a real build's stylesheets (.next, after `npm run build`)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { transform } = require('lightningcss');
const { makeLoader, ROOT } = require('./terrain-bake2/loader.cjs');
const { claim, done } = require('./claims.cjs').claims('the dyes the backgrounds read');

const ENGINE = path.join(ROOT, 'app', 'lib', 'backdrops', 'engine.ts');
const E = makeLoader({})(ENGINE);
const themes = makeLoader({})(path.join(ROOT, 'app', 'lib', 'ui', 'themes.ts'));

/** The stylesheet as a visitor's browser gets it. */
function served() {
  const flag = process.argv.indexOf('--built');
  if (flag < 0) return transform({ filename: 'tokens.css', code: fs.readFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css')), minify: true }).code.toString();
  const from = path.resolve(process.argv[flag + 1] ?? path.join(ROOT, '.next'), 'static');
  const sheets = fs.readdirSync(from, { recursive: true }).filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(path.join(from, f), 'utf8'));
  return sheets.find((css) => css.includes('--dye-white:')) ?? assert.fail(`no stylesheet with the dyes under ${from}`);
}
const css = served();
/** A variable's value as the browser gives it: the first in the sheet, `:root`'s (none: the empty string). */
const valueOf = (name) => new RegExp(`${name}:([^;}]*)`).exec(css)?.[1] ?? '';

/** The page's own readPalette (CanvasBackdrop.tsx), run on that stylesheet with this reader of a value. */
function readPalette(pixelFromHex) {
  const page = fs.readFileSync(path.join(ROOT, 'app', 'components', 'backdrops', 'CanvasBackdrop.tsx'), 'utf8').replace(/\r\n/g, '\n');
  const source = /\nfunction readPalette\(\): Palette \{\n[\s\S]*?\n\}\n/.exec(page)?.[0];
  assert.ok(source, 'readPalette is in CanvasBackdrop.tsx');
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  const getComputedStyle = () => ({ getPropertyValue: valueOf });
  return new Function('getComputedStyle', 'document', 'DYES', 'pixelFromHex', `${js}\nreturn readPalette();`)(getComputedStyle, { documentElement: null }, E.DYES, pixelFromHex);
}

/** What themes.ts says each dye is, worked out here (never by the reader under test). */
const meant = {};
for (const [name, hex] of Object.entries(themes.DYES)) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  meant[name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
const wrong = (palette) => E.DYES.filter((name) => palette[name] === undefined || palette[name] !== meant[name]);

claim('SHORTENED: the build writes a dye the backgrounds use in three digits', () => assert.ok(E.DYES.some((name) => /^#[0-9a-f]{3}$/i.test(valueOf(`--dye-${name}`)))));
claim(`READ: all ${E.DYES.length} dyes come through the build as themes.ts has them`, () => assert.deepEqual(wrong(readPalette(E.pixelFromHex)), []));
claim('REFUSED: a value that is no colour is null', () => {
  for (const value of ['', '#', '#ff', '#ffff', '#fffff', '#fffffff', 'white', 'var(--dye-white)', '#ggg']) assert.equal(E.pixelFromHex(value), null, value);
});
claim('PLANT: a reader of six digits only loses black and white', () => {
  const six = (value) => (/^#?[0-9a-f]{3}$/i.test(value.trim()) ? null : E.pixelFromHex(value));
  assert.deepEqual(wrong(readPalette(six)), ['black', 'white']);
});
done();
