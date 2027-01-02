/*
 * What stands at /universe before the sky is there, drawn on the server from the real component:
 *   npx tsc app/components/UniverseDoor.tsx --rootDir app --outDir Temp/universe-door-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-universe-door.cjs
 * It says what this is, how to go in and how to come back; both keys are there. What the page does in a browser: scripts/drive-universe-door.cjs.
 */
'use strict';
const assert = require('node:assert/strict');
const { createElement } = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const UniverseDoor = require('./universe-door-out/components/UniverseDoor.js').default;
const holds = (html) => {
  assert.match(html, /One universe on the real clock/);
  assert.match(html, /ESC brings this window back/);
  assert.match(html, /<button[^>]*data-universe-show[^>]*>\[ SHOW THE UNIVERSE \]/);
  assert.match(html, /<a[^>]*href="\/"[^>]*>\[ FRONT PAGE \]/);
};
const html = renderToStaticMarkup(createElement(UniverseDoor));
holds(html);
assert.throws(() => holds(html.replace('href="/"', 'href="/x"')), 'the check does not see a missing way back');
console.log('ok   universe door: its words, and both keys');
