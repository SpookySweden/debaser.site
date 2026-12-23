/** After a build whose page would not load: the first file of it that is no JavaScript, and what stands there. node Temp/SUNS-LIVES/chunk.cjs */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : [])) : [];
for (const f of walk('.next/server/chunks')) {
  const code = fs.readFileSync(f, 'utf8');
  try { new vm.Script(`(function(){${code}\n})`, { filename: f }); } catch (e) {
    const lines = String(e.stack).split('\n'), at = lines.findIndex((l) => /^\s*\^+/.test(l)), col = lines[at]?.indexOf('^') ?? 0, no = Number(lines[0].split(':').pop());
    const line = (`(function(){${code}`).split('\n')[no - 1] ?? '';
    console.log(`BAD ${f} line ${no} column ${col}: ${e.message}\n${line.slice(Math.max(0, col - 500), col + 200)}`);
  }
}
