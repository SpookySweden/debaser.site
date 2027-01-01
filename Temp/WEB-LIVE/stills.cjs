/* The live web's own pictures, by the card (Chrome's own, in plain sums where there is none) and by the floor: node stills.cjs <cloth folder> <out> <cells>x<high> card,kernel second[:round] ...   NEAR=1.5 */
'use strict';
const fs = require('node:fs'); const path = require('node:path'); const ROOT = path.join(__dirname, '../..');
const { serve } = require('./bundle.cjs'); const { write } = require('./png.cjs');
const CHROME = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find((f) => f && fs.existsSync(f));
/** WebGPU reckoned in software, where there is no card. */
const SUMS = ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'];
async function pictures(cloth, out, size, bys, seconds, near = 1.5, change) {
  const { chromium } = require('playwright-core'); const { server, at } = await serve(require('typescript'), ROOT, cloth, (name, text) => { let t = change ? change(name, text) : text; /* (GitHub's WebGPU in software dies when it shows a picture on a worker's canvas: a still needs none shown.) */ if (name === 'cloth-compute' && process.platform === 'linux') t = t.replace('if (show && this.paper !== null)', 'if (show && this.paper === undefined)'); for (const [file, a, b] of process.env.SWAPS ? JSON.parse(process.env.SWAPS) : []) if (file === name) { if (!t.includes(a)) throw new Error(`nothing to swap: ${a}`); t = t.split(a).join(b); } return t; }); const [cells, high] = size.split('x').map(Number); fs.mkdirSync(out, { recursive: true }); const made = {};
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--ignore-gpu-blocklist', '--no-sandbox', '--enable-unsafe-swiftshader', ...(process.env.FLAGS ? process.env.FLAGS.split(' ') : bys.includes('compute') ? SUMS : ['--use-angle=swiftshader'])] });
  try { for (const by of bys) {
    const page = await browser.newPage(); page.on('console', (m) => console.log('   page:', m.text().slice(0, 400))); page.on('pageerror', (e) => console.log('   page error:', String(e).slice(0, 400))); await page.goto(at);
    const t0 = Date.now(); const open = await page.evaluate(([c, h, b]) => window.begin(c, h, b), [cells, high, by]); await page.evaluate((n) => window.draw.postMessage({ kind: 'near', near: n }), near); console.log(`OPEN by ${open.by} ${open.why} in ${Date.now() - t0} ms`);
    for (const at2 of seconds) { const [second, round] = String(at2).split(':').map(Number); const t = Date.now(); const s = await page.evaluate(([a, b]) => window.still(a, b), [second, round || 0]); const px = Buffer.from(s.px, 'base64'); const name = `${second}${round ? `r${round}` : ''}-${by}-${cells}${near === 1.5 ? '' : `-n${near}`}`; write(path.join(out, `${name}.png`), px, s.cells, s.high); made[name] = { px, w: s.cells, h: s.high }; console.log(`STILL ${name}: ${(s.pieces / 1e6).toFixed(2)} M pieces in ${s.parts} parts, ${s.galaxies} galaxies, ${Date.now() - t} ms`); }
    await page.close();
  } } finally { await browser.close(); server.close(); }
  return made;
}
module.exports = { pictures, CHROME };
if (require.main === module) { const [cloth, out, size, bys, ...seconds] = process.argv.slice(2); pictures(cloth, out, size, bys.split(','), seconds, Number(process.env.NEAR) || 1.5).catch((e) => { console.error('FAILED', e.message); process.exit(1); }); }
