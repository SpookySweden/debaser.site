// The fleet's computers have Chrome and playwright-core, not playwright itself: the bench asks for the second and gets the first.
const M = require('node:module'), was = M._load;
M._load = function (name, ...rest) {
  if (name !== 'playwright') return was.call(this, name, ...rest);
  const p = was.call(this, 'playwright-core', ...rest);
  return { ...p, chromium: { launch: (o = {}) => p.chromium.launch({ ...o, executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: [...(o.args ?? []), '--no-sandbox'] }) } };
};
