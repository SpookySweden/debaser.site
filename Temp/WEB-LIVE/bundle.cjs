/* The live web's two workers as two plain files, made from app/lib as it stands (for a bench, a check, the laptop: no build). bundle(typescript, root) gives { draw, post }. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const FILES = ['cloth-file', 'cloth-laws', 'cloth-hand', 'cloth-sight', 'cloth-card', 'cloth-compute', 'cloth-kernel-code', 'cloth-kernel', 'cloth-post', 'cloth-pace', 'cloth-live', 'cloth.worker', 'cloth-post.worker'];
function modules(ts, root, change = (name, text) => text) {
  const out = {};
  for (const name of FILES) out[name] = ts.transpileModule(change(name, fs.readFileSync(path.join(root, 'app/lib/backdrops/cyclical', `${name}.ts`), 'utf8')), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  return out;
}
function bundle(ts, root, change) {
  const mods = `const MODS = ${JSON.stringify(modules(ts, root, change))}; const HELD = {}; const load = (name) => { if (HELD[name]) return HELD[name].exports; const m = (HELD[name] = { exports: {} }); new Function('module', 'exports', 'require', MODS[name])(m, m.exports, (n) => load(n.replace('./', ''))); return m.exports; };\n`;
  return { draw: `${mods}load('cloth.worker');`, post: `${mods}load('cloth-post.worker');` };
}
const PAGE = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#000;overflow:hidden}canvas{width:100vw;height:100vh;image-rendering:pixelated;display:block}</style><canvas id="c"></canvas><script>
window.begin = (cells, high, by) => new Promise((done, no) => {
  const c = document.getElementById('c'); c.width = cells; c.height = high; const off = c.transferControlToOffscreen(); const pipe = new MessageChannel(); const draw = new Worker('/draw.js'), post = new Worker('/post.js');
  post.postMessage({ port: pipe.port2 }, [pipe.port2]); let heard = null; window.draw = draw;
  draw.onerror = (e) => no(new Error(e.message)); draw.onmessage = (e) => { if (heard) heard(e.data); };
  window.ask = (msg, kind) => new Promise((ok, bad) => { heard = (d) => { if (d.kind === 'failed') bad(new Error(d.why)); else if (d.kind === kind) ok(d); }; draw.postMessage(msg); });
  heard = (d) => (d.kind === 'open' ? done(d) : d.kind === 'failed' ? no(new Error(d.why)) : null);
  draw.postMessage({ kind: 'open', canvas: off, base: location.origin + '/cloth', post: pipe.port1, cells, high, by, after: null }, [off, pipe.port1]);
});
window.still = async (second, round) => { const s = await window.ask({ kind: 'still', second, round }, 'still'); let text = ''; for (let n = 0; n < s.px.length; n += 30000) text += String.fromCharCode(...s.px.subarray(n, n + 30000)); return { px: btoa(text), cells: s.cells, high: s.high, pieces: s.pieces, parts: s.parts, galaxies: s.galaxies }; };
</script>`;
/** Serves the page, its workers and the cloth, on this computer only. */
function serve(ts, root, cloth, change) {
  const { draw, post } = bundle(ts, root, change); const http = require('node:http');
  const server = http.createServer((ask, give) => {
    const url = ask.url.split('?')[0]; const say = (type, body) => { give.writeHead(200, { 'content-type': type }); give.end(body); };
    if (url === '/') say('text/html', PAGE); else if (url === '/draw.js') say('text/javascript', draw); else if (url === '/post.js') say('text/javascript', post);
    else if (/^\/cloth\/[\w.-]+$/.test(url) && fs.existsSync(path.join(cloth, url.slice(7)))) say(url.endsWith('.json') ? 'application/json' : 'application/octet-stream', fs.readFileSync(path.join(cloth, url.slice(7))));
    else { give.writeHead(404); give.end(); }
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done({ server, at: `http://127.0.0.1:${server.address().port}/` })));
}
module.exports = { bundle, modules, serve, PAGE };
