// @serial: measures speed. Writes measure.html: what a picture of the way into a gas world costs on the machine it is opened on, beside today's, in turns. One file; it opens by a double click, needs no server and sends nothing anywhere.
//   node Temp/gas-way/measure.cjs [--try: the smallest window here, for a few seconds: does it run] [--run 600x323: that window here, whole]
setTimeout(() => process.exit(3), 170_000).unref();
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('../hearth/pack.cjs'), OUT = path.join(__dirname, 'measure.html'), safe = (s) => s.replace(/<\/script/gi, '<\\/script');
// (Without a comment in it: they are for this house, and half its size.)
const ts = require('typescript'), bare = (text) => ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, removeComments: true } }).outputText;
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>INTO A GAS WORLD: what a picture costs</title><style>body{margin:0;background:#11131a;color:#e9e6dc;font:16px/1.45 system-ui,sans-serif;padding:20px 24px}canvas{display:block;width:900px;max-width:100%;image-rendering:pixelated}textarea{width:1180px;max-width:100%;height:520px;background:#1b1e28;color:#e9e6dc;border:1px solid #444;font:13px/1.4 ui-monospace,monospace}</style><body><p id="say">Starting...</p><canvas id="c" width="600" height="323"></canvas><p>Leave this window in front, some two minutes. At the end the numbers stand below; please copy all of them.</p><textarea id="out" readonly></textarea><script id="code">${safe(bare(pack(ROOT, '__new')))}</script><script>const DYES = ${JSON.stringify(dyes)};\n${safe(bare(fs.readFileSync(path.join(__dirname, 'measure.js'), 'utf8')))}</script></body></html>`;
fs.writeFileSync(OUT, html); console.log(`${OUT}: ${(html.length / 1e6).toFixed(1)} MB`);
if (process.argv.includes('--try') || process.argv.includes('--run')) (async () => {
  const b = await require('playwright').chromium.launch(), p = await b.newPage({ viewport: { width: 1240, height: 1300 } }); p.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 600)));
  await p.goto(`file://${OUT}?${process.argv.includes('--try') ? 'quick' : `size=${process.argv[process.argv.indexOf('--run') + 1] ?? '600x323'}`}`); await p.waitForFunction(() => window.DONE, null, { timeout: 165_000 });
  console.log(await p.evaluate(() => window.DONE)); await p.screenshot({ path: path.join(require('node:os').tmpdir(), 'gas-measure.png') }); await b.close();
})();
