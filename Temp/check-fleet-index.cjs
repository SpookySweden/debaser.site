/**
 * What a fleet send is made of (scripts/fleet-index.cjs) is the same by the quick way, from a copy of the worktree's own index, as by the old one, which read every file: the very same tree,
 * in small repositories made for it, one for each case. And the quick way reads only what was touched, says why where it must read all, and leaves the own index as it was, byte for byte.
 *
 *   node Temp/check-fleet-index.cjs [--plants]    each planted fault must turn it red
 *
 * Steps: none to compile.
 */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const Module = require('node:module');
const os = require('node:os');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'scripts', 'fleet-index.cjs');
/** name: [what is there, what is put there] */
const PLANTS = {
  // (Now, not left out: on Windows a copy has the time of what it was copied from.)
  time: ['    utimesSync(index, at, at);\n', '    utimesSync(index, new Date(), new Date());\n'],
  marks: ["return 'files marked skip-worktree or assume-unchanged';", "return '';"],
  attributes: ["return whole('.gitattributes is changed');", 'void 0;'],
  staged: ["    git(['read-tree', '--reset', 'HEAD'], { env });\n", ''],
  untouched: ['copyFileSync(own, index);', 'copyFileSync(own, index); git([\'update-index\', \'--really-refresh\', \'-q\']); fs_touch(own);'],
  always: ["    if (why) return whole(why);\n", "    return whole('');\n"],
};
function load(plant) {
  let text = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
  if (plant) {
    const [from, to] = PLANTS[plant];
    if (text.split(from).length !== 2) throw new Error(`the plant ${plant} finds no place`);
    text = text.replace(from, () => to).replace('module.exports', "const fs_touch = (f) => require('node:fs').appendFileSync(f, '');\nmodule.exports");
    if (plant === 'untouched') text = text.replace("appendFileSync(f, '')", 'utimesSync(f, 1, 1)');
  }
  const m = new Module(FILE, null);
  m.filename = FILE;
  m.paths = Module._nodeModulePaths(path.dirname(FILE));
  m._compile(text, FILE);
  return m.exports.fill;
}

const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fleet-index-'));
let n = 0;
/** A repository of ten files, committed a minute ago. */
function repo({ crlf = false } = {}) {
  const dir = path.join(base, `r${(n += 1)}`);
  fs.mkdirSync(path.join(dir, 'sub'), { recursive: true });
  const git = (list, extra = {}) => execFileSync('git', list, { cwd: dir, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...extra }).trim();
  const put = (f, text, at = Date.now() / 1000 - 60) => { fs.writeFileSync(path.join(dir, f), text); fs.utimesSync(path.join(dir, f), at, at); };
  git(['init', '-q', '-b', 'main']);
  for (const [k, v] of [['user.name', 'x'], ['user.email', 'x@example.invalid'], ['core.autocrlf', crlf ? 'true' : 'false'], ['commit.gpgsign', 'false']]) git(['config', k, v]);
  for (let k = 0; k < 10; k += 1) put(k < 5 ? `f${k}.txt` : `sub/f${k}.txt`, `file ${k}\nline two\n`);
  put('.gitattributes', '*.sh eol=lf\n');
  git(['add', '-A']);
  git(['commit', '-q', '-m', 'one']);
  return { dir, git, put, index: path.join(dir, '.git', 'index') };
}

/** Each: what is done to the repository, and why all of it is read ('': only what was touched). */
const CASES = {
  'nothing changed': [() => {}, ''],
  'a changed file': [({ put }) => put('f1.txt', 'other\n', Date.now() / 1000), ''],
  'a changed file, staged': [({ put, git }) => { put('f1.txt', 'other\n'); git(['add', 'f1.txt']); }, ''],
  'staged, then changed again': [({ put, git }) => { put('f1.txt', 'other\n'); git(['add', 'f1.txt']); put('f1.txt', 'a third thing\n', Date.now() / 1000); }, ''],
  'staged, then put back as it was': [({ put, git }) => { put('f1.txt', 'other\n'); git(['add', 'f1.txt']); put('f1.txt', 'file 1\nline two\n'); }, ''],
  'a deleted file': [({ dir }) => fs.rmSync(path.join(dir, 'sub/f7.txt')), ''],
  'deleted from the index alone': [({ git }) => git(['rm', '-q', '--cached', 'f2.txt']), ''],
  'a new file, staged (it does not go)': [({ put, git }) => { put('new.txt', 'new\n'); git(['add', 'new.txt']); }, ''],
  'a new file, not staged (nor does it)': [({ put }) => put('new.txt', 'new\n'), ''],
  'a renamed file': [({ git }) => git(['mv', 'f3.txt', 'moved.txt']), ''],
  'a file become a folder': [({ dir, put }) => { fs.rmSync(path.join(dir, 'f4.txt')); fs.mkdirSync(path.join(dir, 'f4.txt')); put('f4.txt/in.txt', 'in\n'); }, ''],
  'only its time is another': [({ put }) => put('f0.txt', 'file 0\nline two\n', Date.now() / 1000), ''],
  'changed in the very moment the index was written, as long as before': [({ dir, put, git, index }) => {
    const at = Math.floor(Date.now() / 1000) - 30;
    put('f1.txt', 'aaaa\n', at); git(['add', 'f1.txt']); git(['commit', '-q', '-m', 'two']);
    put('f1.txt', 'bbbb\n', at); fs.utimesSync(index, at, at); void dir;
  }, ''],
  'marked skip-worktree, and changed': [({ put, git }) => { git(['update-index', '--skip-worktree', 'f1.txt']); put('f1.txt', 'other\n', Date.now() / 1000); }, 'marked'],
  'marked skip-worktree, and not there': [({ dir, git }) => { git(['update-index', '--skip-worktree', 'f1.txt']); fs.rmSync(path.join(dir, 'f1.txt')); }, 'marked'],
  'marked assume-unchanged, and changed': [({ put, git }) => { git(['update-index', '--assume-unchanged', 'f1.txt']); put('f1.txt', 'other\n', Date.now() / 1000); }, 'marked'],
  'a merge half done, with a clash': [({ put, git }) => {
    git(['checkout', '-q', '-b', 'b']); put('f1.txt', 'theirs\n'); git(['commit', '-q', '-am', 'b']);
    git(['checkout', '-q', 'main']); put('f1.txt', 'ours\n', Date.now() / 1000 - 20); git(['commit', '-q', '-am', 'm']);
    try { git(['merge', 'b']); throw new Error('no clash'); } catch (e) { if (e.message === 'no clash') throw e; }
  }, ''],
  'another branch gone to': [({ put, git }) => { git(['checkout', '-q', '-b', 'b']); put('f1.txt', 'theirs\n'); git(['commit', '-q', '-am', 'b']); git(['checkout', '-q', 'main']); }, ''],
  '.gitattributes changed': [({ put }) => put('.gitattributes', '* text eol=lf\n', Date.now() / 1000), '.gitattributes'],
  '.gitattributes changed, and a file stored with CRLF': [({ put, git }) => { put('f1.txt', 'one\r\ntwo\r\n'); git(['commit', '-q', '-am', 'crlf']); put('.gitattributes', '* text\n', Date.now() / 1000); }, '.gitattributes'],
  'a split index': [({ git }) => git(['update-index', '--split-index']), 'split'],
  'no index at all': [({ index }) => fs.rmSync(index), 'no index'],
  'a broken index': [({ index }) => fs.writeFileSync(index, 'broken'), 'failed'],
};
const CRLF = {
  'CRLF in the worktree, LF stored': [({ put }) => put('f1.txt', 'file 1\r\nline two\r\n', Date.now() / 1000), ''],
  'CRLF stored, and nothing changed': [({ put, git }) => { git(['config', 'core.autocrlf', 'false']); put('f1.txt', 'one\r\ntwo\r\n'); git(['commit', '-q', '-am', 'crlf']); git(['config', 'core.autocrlf', 'true']); }, ''],
};

function judge(fill) {
  const reds = [];
  const each = (name, crlf, [does, reads]) => {
    const r = repo({ crlf });
    does(r);
    const was = fs.existsSync(r.index) ? [fs.readFileSync(r.index), fs.statSync(r.index).mtimeMs] : null;
    const tree = (slow) => {
      const at = path.join(r.dir, '.git', `fleet-${slow ? 'slow' : 'quick'}`);
      const { env, why } = fill(r.git, at, { slow });
      return { tree: r.git(['write-tree'], { env }), why };
    };
    try {
      const [quick, slow] = [tree(false), tree(true)];
      assert.equal(quick.tree, slow.tree, 'another tree than by reading every file');
      if (reads) assert.ok(quick.why.includes(reads), `it says "${quick.why}", not why all is read (${reads})`);
      else assert.equal(quick.why, '', `all is read: ${quick.why}`);
      if (was) assert.ok(was[0].equals(fs.readFileSync(r.index)) && was[1] === fs.statSync(r.index).mtimeMs, 'the own index is another after it');
      else assert.ok(!fs.existsSync(r.index), 'it made an index');
    } catch (e) { reds.push(`${name}: ${String(e.message).split('\n')[0]}`); }
  };
  for (const [name, how] of Object.entries(CASES)) each(name, false, how);
  for (const [name, how] of Object.entries(CRLF)) each(name, true, how);
  // Untouched files are not read: one changed with its time and its size put back is not seen (nor is it by `git status`).
  const r = repo(), f = path.join(r.dir, 'f1.txt'), { mtime } = fs.statSync(f);
  fs.writeFileSync(f, 'FILE 1\nLINE TWO\n');
  fs.utimesSync(f, mtime, mtime);
  const { env, why } = fill(r.git, path.join(r.dir, '.git', 'fleet-read'));
  if (why !== '' || r.git(['write-tree'], { env }) !== r.git(['rev-parse', 'HEAD^{tree}'])) reds.push('an untouched file is read');
  return reds;
}

let bad = 0;
try {
  const reds = judge(load(null)), many = Object.keys(CASES).length + Object.keys(CRLF).length + 1;
  for (const red of reds) console.log(`RED  ${red}`);
  bad += reds.length;
  if (process.argv.includes('--plants')) for (const plant of Object.keys(PLANTS)) {
    const seen = judge(load(plant));
    if (seen.length === 0) bad += 1;
    console.log(`${seen.length ? 'caught' : 'MISSED'} ${plant}: ${seen[0] ?? 'nothing red'}`);
  }
  if (bad === 0) console.log(`ok: what a fleet send is made of is the same tree, read quickly or whole (${many} cases)`);
} finally {
  fs.rmSync(base, { recursive: true, force: true, maxRetries: 5 });
}
process.exitCode = bad ? 1 : 0;
