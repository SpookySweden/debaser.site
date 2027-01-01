// The TypeScript of the kits is turned into JavaScript once, and kept in the temp folder by what it says: a second kit in one process, and the next run, have it at hand. Asked for before the kit is.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto'), ts = require('typescript');
const KEPT = path.join(os.tmpdir(), 'gas-way-js'), known = new Map();
function transpileModule(code, options) {
  const key = crypto.createHash('sha1').update(`${ts.version} ${JSON.stringify(options)}\n`).update(code).digest('hex'), file = path.join(KEPT, key);
  if (known.has(key)) return { outputText: known.get(key) };
  let js;
  if (fs.existsSync(file)) js = fs.readFileSync(file, 'utf8');
  // (Written beside and moved into place: several runs may do it at once.)
  else { js = ts.transpileModule(code, options).outputText; fs.mkdirSync(KEPT, { recursive: true }); fs.writeFileSync(`${file}.${process.pid}`, js); fs.renameSync(`${file}.${process.pid}`, file); }
  known.set(key, js); return { outputText: js };
}
// (Its own names can't be written over: the module handed out is one that has this name before them.)
require.cache[require.resolve('typescript')].exports = Object.create(ts, { transpileModule: { value: transpileModule, enumerable: true } });
/** `file` loaded anew with all it needs of ours: a second kit that shares nothing with the first (each has its own ring of near clouds). */
function anew(file) { for (const f of Object.keys(require.cache)) if (!f.includes(`${path.sep}node_modules${path.sep}`) && f !== __filename) delete require.cache[f]; return require(file); }
module.exports = { anew };
