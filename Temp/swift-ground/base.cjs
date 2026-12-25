// A page of our own round the ground's kept land and things: takes them out of Temp/round-ground/measure.html (made by measure.cjs there), so nothing has to be grown anew. base.cjs gives page(name, script, plants).
const fs = require('node:fs'), path = require('node:path'); const { bundle } = require('../round-ground/build.cjs'), { UNPACK, UNTHINGS } = require('../round-ground/pack.cjs');
const OUT = path.join(__dirname, 'out');
function kept() { const t = fs.readFileSync(path.join(__dirname, '..', 'round-ground', 'measure.html'), 'utf8'); const a = t.indexOf('<script type="text/plain" id="land">'), b = t.indexOf('<script>', a), c = t.lastIndexOf('const PLACE ='), d = t.indexOf('\n', c); if (a < 0 || b < 0 || c < 0) throw new Error('measure.html is not as it was'); return { land: t.slice(a, b), data: t.slice(c, d) }; }
function page(name, script, plants = []) {
  const K = kept(), common = fs.readFileSync(path.join(__dirname, 'common.js'), 'utf8'), esc = (s) => s.replace(/<\/script/gi, '<\\/script'); fs.mkdirSync(OUT, { recursive: true });
  const html = `<!doctype html><meta charset="utf-8"><title>${name}</title><body style="margin:0;background:#11131a;color:#e9e6dc;font:14px system-ui"><p id="say">Unpacking</p><canvas id="c" width="600" height="323" style="image-rendering:pixelated;width:1200px;display:block"></canvas><textarea id="out" style="width:1180px;height:300px"></textarea>${K.land}<script>${esc(bundle(plants))}\n${UNPACK}\n${UNTHINGS}</script><script>${K.data}\n${esc(common)}\n(async () => {${esc(script)}\n})().catch((e) => { put('IT STOPPED: ' + (e && e.stack)); say('finished, badly'); });</script></body>`;
  const file = path.join(OUT, `${name}.html`); fs.writeFileSync(file, html); return file;
}
module.exports = { page, OUT };
