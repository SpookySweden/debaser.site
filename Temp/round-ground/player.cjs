/* The browser the land's benches and checks draw in: Playwright where a lane has it by itself, or else what this repository has (playwright-core and the Chrome that is on the computer: scripts/browser.cjs).
 * (SHIPPER, 2026-12-25: on main, and on every one of the fleet's computers, there is no `playwright`, and four checks tested nothing.) */
module.exports = (() => {
  try { return require('playwright'); } catch { /* not here */ }
  const core = require('playwright-core'), { findChrome } = require('../../scripts/browser.cjs');
  return { ...core, chromium: { launch: (options = {}) => core.chromium.launch({ executablePath: findChrome(), ...options }) } };
})();
