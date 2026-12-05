/*
 * THE LOADING SCREEN, drawn (R1201-14 step 4; app/lib/ui/gate.ts, SPEC-backgrounds.md "Step 4").
 *   npx tsc app/components/LoadingGate.tsx app/components/GateSky.tsx --rootDir app --outDir Temp/gate-render --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-gate-render.cjs
 *
 * The gate is drawn on the server for every page and hidden by its own stylesheet until the boot script marks <html>; the
 * sky's part (GateSky) draws nothing. What it does in a browser (who meets it, each way in, nothing reaching the page under
 * it) is proven by scripts/drive-starfield-default.cjs; this holds that both draw without throwing, say what they should,
 * and that the boot script is one piece of valid script.
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const LoadingGate = require('./gate-render/components/LoadingGate.js').default;
const GateSky = require('./gate-render/components/GateSky.js').default;
const gate = require('./gate-render/lib/ui/gate.js');

const html = renderToStaticMarkup(React.createElement(LoadingGate));
const words = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.match(words, /DEBASER/);
assert.match(words, /\[ ENTER \]/);
assert.match(words, /OR PRESS ANY KEY/);
assert.match(html, new RegExp(`id="${gate.GATE_BUTTON_ID}"`), 'the button carries the id the boot script focuses');
assert.match(html, /data-explain="[^"]{20,}"/, 'the button is explained on hover');
assert.match(html, /\.debaser-gate\{display:none\}/, 'hidden unless <html data-gate="up">');
assert.match(html, /html\[data-gate='up'\] \.debaser-gate\{display:flex/, 'shown while the gate is up');
assert.match(html, /prefers-reduced-motion:reduce/, 'no fade under reduced motion');

assert.equal(renderToStaticMarkup(React.createElement(GateSky)), '', 'the sky part draws nothing');

const boot = gate.gateBootScript();
assert.doesNotThrow(() => new Function(boot), 'the boot script parses');
assert.match(boot, /starfieldplus/, 'only for STARFIELDPLUS');
assert.match(boot, /webdriver/, 'test browsers skip it unless they ask');

console.log('gate render: the plate, its words and explanation, hidden until marked; the sky part draws nothing; the boot script parses');
