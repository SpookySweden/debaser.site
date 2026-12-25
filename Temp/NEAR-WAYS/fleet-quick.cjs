/** scripts/fleet.cjs as it is, but for one line: its index begins as a copy of this folder's own (which knows what has not changed), not from nothing, so nothing is read again. Commit first: what goes is the same. */
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module');
const file = path.join(__dirname, '..', '..', 'scripts', 'fleet.cjs');
const was = "  git(['read-tree', 'HEAD'], { env });\n";
const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
if (text.split(was).length !== 2) throw new Error('fleet.cjs has changed: use it as it is');
if (require('node:child_process').execFileSync('git', ['diff', '--cached', '--name-only', 'HEAD'], { encoding: 'utf8' }).trim() !== '') throw new Error('something is staged and not committed: commit first');
const m = new Module(file, module);
m.filename = file;
m.paths = Module._nodeModulePaths(path.dirname(file));
m._compile(text.replace(/^#!.*\n/, '').replace(was, () => "  require('node:fs').copyFileSync(join(git(['rev-parse', '--absolute-git-dir']), 'index'), index);\n"), file);
