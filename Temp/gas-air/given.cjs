// THE FIRST BUFFER GIVEN AWAY: which kind makes Chromium throw its quick code over arrays away (V8's own word for it, its trace). `node Temp/gas-air/given.cjs`      Ten seconds.
//   Found 26 December with Chromium of playwright 1243: a buffer no array looks into, or one: no. Two arrays or more: yes, once in a page's life.
const { spawnSync } = require('node:child_process'), { chromium } = require('playwright');
const HOW = { 'no view': [], 'one view': [0], 'two views': [0, 8] };
if (process.argv[2] === '--one') (async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--js-flags=--trace-protector-invalidation --trace-opt'] }), page = await browser.newPage(); await page.goto('about:blank');
  await page.evaluate((views) => { let z = 0; const b = new ArrayBuffer(64); window.V = views.map((at) => new Uint8Array(b, at)); structuredClone(b, { transfer: [b] });
    // (Its output is only flushed when there is enough of it: the optimiser's own words fill it up.)
    for (let k = 0; k < 400; k += 1) { const f = new Function('a', `let s=${k};for(let i=0;i<200;i+=1)s+=a[i&7]*i;return s`); for (let n = 0; n < 1500; n += 1) z += f([1, 2, 3, 4, 5, 6, 7, 8]); } window.Z = z; }, HOW[process.argv[3]]);
  await browser.close();
})();
else for (const how of Object.keys(HOW)) { const r = spawnSync(process.execPath, [__filename, '--one', how], { env: { ...process.env, DEBUG: 'pw:browser' }, encoding: 'utf8', maxBuffer: 1e9 }), said = r.stdout + r.stderr; console.log(`${how.padEnd(10)} ${/Invalidating protector cell ArrayBufferDetaching/.test(said) ? 'thrown away' : /completed optimizing/.test(said) ? 'kept' : 'SAID NOTHING: proves nothing'}`); }
