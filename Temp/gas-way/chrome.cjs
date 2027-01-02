// The browser these tools open: the project's own `playwright-core` with the Chrome (or Edge) that is here, as `scripts/browser.cjs` finds it. (They were written where the whole `playwright` was.)
'use strict';
const { chromium } = require('playwright-core'), { findChrome } = require('../../scripts/browser.cjs');
const at = (how = {}) => ({ executablePath: findChrome(), ...how });
exports.chromium = { launch: (how) => chromium.launch(at(how)), launchServer: (how) => chromium.launchServer(at(how)), connect: (...a) => chromium.connect(...a) };
