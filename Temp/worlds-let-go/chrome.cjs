// For the fleet: whatever asks for `playwright` (gas-way/page-open.cjs) gets `playwright-core` with the machine's own Chrome, so nothing is installed.
//   node -r ./Temp/worlds-let-go/chrome.cjs Temp/worlds-let-go/page.cjs ...
'use strict';
const Module = require('node:module'), was = Module._load;
Module._load = function load(name, ...rest) {
  if (name !== 'playwright') return was.call(this, name, ...rest);
  const { chromium } = require('playwright-core'), executablePath = require('../../scripts/browser.cjs').findChrome();
  return { chromium: { launch: (o) => chromium.launch({ executablePath, ...o }), launchServer: (o) => chromium.launchServer({ executablePath, ...o }), connect: (...a) => chromium.connect(...a) } };
};
