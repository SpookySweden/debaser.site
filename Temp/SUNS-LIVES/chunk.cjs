/** After a build whose page would not load: each file of it that is no JavaScript, and what stands there. node Temp/SUNS-LIVES/chunk.cjs */
const fs = require('node:fs'), path = require('node:path'), acorn = require('acorn');
const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : [])) : [];
let bad = 0;
for (const f of [...walk('.next/server/chunks'), ...walk('.next/static')]) {
  const code = fs.readFileSync(f, 'utf8');
  try { acorn.parse(code, { ecmaVersion: 'latest', allowReturnOutsideFunction: true }); } catch (e) {
    try { acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }); } catch { bad += 1; console.log(`BAD ${f}: ${e.message}\nHERE ${code.slice(Math.max(0, (e.pos ?? 0) - 700), (e.pos ?? 0) + 160).replace(/\n/g, ' ')}`); }
  }
}
console.log(`${bad} files that are no JavaScript`);
process.exitCode = bad ? 1 : 0;
