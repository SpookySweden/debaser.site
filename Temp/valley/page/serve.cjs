// THE VALLEY'S PAGE on this machine alone: node Temp/valley/page/serve.cjs [--port 4173]   then open http://localhost:4173
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { build } = require('./build.cjs');
function serve(port = 0, html = build()) {
  return new Promise((done) => { const s = http.createServer((q, r) => {
    const head = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cache-Control': 'no-store' }, file = q.url.split('?')[0]; // (with these two the browser lets all helpers share one memory)
    if (file === '/') { r.writeHead(200, { ...head, 'Content-Type': 'text/html; charset=utf-8' }); r.end(html); return; }
    if (file === '/kept.bin') { const { keptFile } = require('../make.cjs'); const KN = require('../worlds.cjs'), k = new URL(q.url, 'http://x').searchParams.get('place'), W = KN.world(KN.PLACES[k] ?? KN.PLACES.wet), f = keptFile(W.number, W); r.writeHead(200, { ...head, 'Content-Type': 'application/octet-stream', 'Content-Length': fs.statSync(f).size }); fs.createReadStream(f).pipe(r); return; }
    r.writeHead(404, head); r.end(); }); s.listen(port, '127.0.0.1', () => done({ port: s.address().port, close: () => s.close() })); void path; });
}
module.exports = { serve };
if (require.main === module) { const i = process.argv.indexOf('--port'); serve(i < 0 ? 4173 : Number(process.argv[i + 1])).then((s) => console.log(`http://localhost:${s.port}`)); }
