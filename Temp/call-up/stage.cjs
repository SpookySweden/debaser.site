// A stage for the call-up: the near things whole (Temp/round-ground/out/things.*, made in a minute and a half where they aren't there), the drawer as it is now (ROUND) and near.ts as it was before the call-up (OLD, kept word for word in old/), side by side on one page.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), ts = require('typescript'), { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'), ROUND = path.join(ROOT, 'app/lib/backdrops/starfieldplus/terrain/round'), G = path.join(__dirname, '..', 'round-ground'), THINGS = path.join(G, 'out', 'things'), LAND = path.join(ROOT, 'Temp/shots/down-land.html');
/** Files as one script, `name` its name. `plants`: [file, from, to], each found once; `old`: near.ts and near-words.ts out of old/. */
function bundle(name, files, plants = [], old = false) {
  const ids = new Map(), out = [], add = (file) => { if (ids.has(file)) return ids.get(file); const id = ids.size, base = path.basename(file); ids.set(file, id); const kept = path.join(__dirname, 'old', base); let text = fs.readFileSync(old && fs.existsSync(kept) ? kept : file, 'utf8');
    for (const [f, a, b] of plants) if (file.endsWith(f)) { if (text.split(a).length !== 2) throw new Error(`not once in ${f}: ${a}`); text = text.replace(a, () => b); }
    const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, removeComments: true } }).outputText.replace(/require\("([^"]+)"\)/g, (_, s) => `require(${add(path.join(path.dirname(file), `${s}.ts`))})`); out[id] = `function (module, exports, require) {\n${js}\n}`; return id; };
  const main = files.map((n) => add(path.join(ROUND, `${n}.ts`))); return `const ${name} = (() => { const M = {}, F = [${out.join(',\n')}]; const require = (id) => { if (!M[id]) { M[id] = { exports: {} }; F[id](M[id], M[id].exports, require); } return M[id].exports; }; return Object.assign({}, ${main.map((k) => `require(${k})`).join(', ')}); })();`;
}
const NEW = ['squares', 'bed', 'finer', 'words', 'round', 'near-words', 'near', 'call-up'];
/** The old way as it was, but that how far apart it joins squares into one call can be told (`GAP`). */
const both = (plants = []) => `${bundle('ROUND', NEW, plants)}\n${bundle('OLD', ['near-words', 'near'], [['near.ts', '<= 400) {', '<= (globalThis.GAP ?? 400)) {']], true)}`;
/** Its own land and its own pages' numbers, for eyes from 4 km down: made once by Temp/swift-ground/down-land.cjs. */
function land() { const t = fs.readFileSync(LAND, 'utf8'), c = t.lastIndexOf('const PLACE ='), a = t.indexOf('id="land">') + 10; return { body: t.slice(a, t.indexOf('</script>', a)), data: t.slice(c, t.indexOf('\n', c)) }; }
function ready(withLand = false) { const say = { stdio: 'inherit', cwd: ROOT }; if (!fs.existsSync(`${THINGS}.bin`)) execFileSync(process.execPath, [path.join(G, 'things.cjs')], say); if (withLand && !fs.existsSync(LAND)) execFileSync(process.execPath, [path.join(__dirname, '..', 'swift-ground', 'down-land.cjs')], say); }
/** The page, open and standing: `run(f, ...args)` calls one of page.js' functions in it. */
async function stage({ plants = [], withLand = false } = {}) {
  ready(withLand); const { chromium } = require('playwright'), { UNPACK } = require(`${G}/pack.cjs`), W = require(`${G}/world.cjs`), { hour } = require(`${G}/hour.cjs`), { lookText } = require(`${G}/build.cjs`), q = W.river(), L = withLand ? land() : null, head = fs.readFileSync(`${THINGS}.json`, 'utf8');
  const data = L ? L.data : `const PLACE = ${JSON.stringify(q)}, LOOK = ${lookText(hour(q.at, { yaw: q.yaw, high: 32, az: 120 }).look)};`, html = `<!doctype html><meta charset="utf-8"><canvas id="c" width="600" height="323"></canvas><script src="/code.js"></script>`;
  const code = `${both(plants)}\n${UNPACK}\n${data}\n${fs.readFileSync(path.join(__dirname, 'page.js'), 'utf8')}`;
  const server = http.createServer((r, a) => { const u = r.url; if (u === '/') a.end(html); else if (u === '/code.js') { a.setHeader('content-type', 'text/javascript'); a.end(code); } else if (u === '/head') a.end(head); else if (u === '/land') a.end(L?.body ?? ''); else if (u === '/bin' || u === '/water') fs.createReadStream(`${THINGS}.${u.slice(1)}`).pipe(a); else { a.statusCode = 404; a.end(); } });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 1220, height: 700 } }), wrong = [];
  if (process.env.CALL_SHOTS) page.setDefaultTimeout(0);
  page.on('pageerror', (e) => wrong.push(String(e).slice(0, 600))); page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) wrong.push(m.text().slice(0, 600)); else if (process.env.CALL_SAY) console.log(m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/`); if (wrong.length) throw new Error(wrong[0]); await page.evaluate(() => begin());
  return { page, wrong, run: (f, ...a) => page.evaluate(([n, args]) => window[n](...args), [f, a]), close: async () => { await browser.close(); server.close(); } };
}
module.exports = { stage, bundle, both, land, ready, NEW, THINGS, ROOT, ROUND };
