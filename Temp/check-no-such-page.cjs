/*
 * What a wrong address shows (app/not-found.tsx), offline:
 *   npx tsc app/components/NoSuchPage.tsx --rootDir app --outDir Temp/no-such-page-out --module commonjs --target es2022 --lib es2022,dom,dom.iterable --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-no-such-page.cjs
 * It says nothing is there, in words, and has the two ways on. (The address itself, the 404 and the presses: scripts/drive-not-found.cjs.)
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { default: NoSuchPage } = require('./no-such-page-out/components/NoSuchPage.js');

const drawn = renderToStaticMarkup(React.createElement(NoSuchPage));
assert.match(drawn, /NOTHING IS AT THIS ADDRESS\./);
assert.match(drawn, /<a [^>]*href="\/forum"[^>]*>\s*\[ THE BOARD \]/);
assert.match(drawn, /<button [^>]*>\s*\[ SEARCH \]/);
console.log('check-no-such-page: what a wrong address says, and the two ways on');
