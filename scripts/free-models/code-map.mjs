/*
 * FREE MODELS: the code map. A short plain-English entry for every code file, written by the free models, kept on SERVER
 * outside the repo and keyed by the file's content (git's hash), so an entry is out of date the moment the file changes.
 * What imports what is read from the code itself, never guessed by a model.
 *   node scripts/free-models/code-map.mjs status          how much is mapped
 *   node scripts/free-models/code-map.mjs show <file>     one entry
 *   node scripts/free-models/code-map.mjs find "words"    which files are about this
 *   node scripts/free-models/code-map.mjs build [n]       map the next n files by hand (the filler does it by itself)
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, posix, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { otherWorktree } from './guard.mjs';
import { makeSwitchboard, Refused, ROOT } from './switchboard.mjs';

const CODE = /\.(ts|tsx|js|mjs|cjs|sql)$/;
const FOLDERS = ['app/lib/', 'app/components/', 'app/', 'scripts/', 'supabase/', 'extension/', 'engine/'];
const PART = 26_000;
const QUESTION = 'Write the map entry for this file: 3 to 6 short plain-English lines. First line: what it is for, in one sentence. Then the main things it exports or does, what data or outside things it touches (tables, storage, network, browser APIs), and anything surprising. No code, no line-by-line.';

const git = (root, args, input) => {
  const out = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', timeout: 30_000, windowsHide: true, maxBuffer: 64 * 1024 * 1024, input });
  return out.status === 0 ? out.stdout : null;
};

/** `{ path, hash }` for every code file of `ref` (the pushed main unless said otherwise). */
export function codeFiles(root = ROOT, ref) {
  const from = ref ?? (git(root, ['rev-parse', '--verify', '-q', 'origin/main']) ? 'origin/main' : 'HEAD');
  const rank = (path) => FOLDERS.findIndex((folder) => path.startsWith(folder));
  return (git(root, ['ls-tree', '-r', '--full-tree', from]) ?? '')
    .split('\n')
    .map((line) => /^\d+ blob ([0-9a-f]+)\t(.+)$/.exec(line))
    .filter((m) => m && CODE.test(m[2]) && rank(m[2]) >= 0 && !/\.min\.|\/vendor\//.test(m[2]))
    .map((m) => ({ path: m[2], hash: m[1] }))
    .sort((a, b) => rank(a.path) - rank(b.path) || a.path.localeCompare(b.path));
}

const folder = (state) => join(state.dir, 'code-map');
const entryFile = (state, hash) => join(folder(state), `${hash}.json`);

function readEntry(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/** Every entry, newest first for each path. */
function allEntries(state) {
  if (!existsSync(folder(state))) return new Map();
  const byPath = new Map();
  for (const name of readdirSync(folder(state))) {
    const entry = name.endsWith('.json') ? readEntry(join(folder(state), name)) : null;
    if (entry && (!byPath.has(entry.path) || byPath.get(entry.path).at < entry.at)) byPath.set(entry.path, entry);
  }
  return byPath;
}

export const staleFiles = (state, root = ROOT, ref) => codeFiles(root, ref).filter((file) => !existsSync(entryFile(state, file.hash)));

/** A long file is given in part: its start, then the lines that say what it offers. */
function readable(content) {
  const numbered = content.split('\n').map((line, i) => `${i + 1}\t${line}`);
  const whole = numbered.join('\n');
  if (whole.length <= PART) return { text: whole, part: false };
  const offers = numbered.filter((line) => /\t\s*(export\s|create\s+(or\s+replace\s+)?(table|function|policy|view|trigger)|module\.exports)/i.test(line)).join('\n');
  return { text: `${whole.slice(0, PART - 6000)}\n...(cut)...\nWhat the whole file offers:\n${offers.slice(0, 6000)}`, part: true };
}

/** Maps one file. Returns 'done', 'skipped' (the guard will not have it, remembered) or 'no model'. */
export async function mapOne(board, file, root = ROOT) {
  const content = git(root, ['cat-file', 'blob', file.hash]);
  if (content === null) return 'no model';
  mkdirSync(folder(board.state), { recursive: true });
  const keep = (more) => writeFileSync(entryFile(board.state, file.hash), JSON.stringify({ path: file.path, hash: file.hash, at: new Date().toISOString(), ...more }));
  const { text, part } = readable(content);
  let answer;
  try {
    answer = await board.ask('explain', { question: `${QUESTION}\n\nFile: ${file.path}`, text, privacy: 'outside-ok' });
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    keep({ summary: '(not mapped: the guard keeps this file from every model)', model: '' });
    return 'skipped';
  }
  if (!answer.ok) return 'no model';
  keep({ summary: answer.text, model: answer.model, ...(part ? { part: true } : {}) });
  return 'done';
}

const SPEC = /(?:\bfrom\s+|\bimport\s+|\bimport\(\s*|\brequire\(\s*)['"]([^'"\n]+)['"]/g;

/** What `path` imports and which files import it, read from the working copy. */
export function links(path, root = ROOT) {
  const tracked = (git(root, ['ls-files']) ?? '').split('\n').filter((p) => /\.(ts|tsx|js|mjs|cjs)$/.test(p) && !p.startsWith('vendor/') && !p.startsWith('public/'));
  const known = new Set(tracked);
  const resolveSpec = (from, spec) => {
    const base = spec.startsWith('@/') ? spec.slice(2) : spec.startsWith('.') ? posix.join(posix.dirname(from), spec) : null;
    if (base === null) return null;
    return ['', '.ts', '.tsx', '.js', '.mjs', '.cjs', '/index.ts', '/index.tsx'].map((end) => base + end).find((p) => known.has(p)) ?? null;
  };
  const imports = new Set();
  const usedBy = new Set();
  for (const file of tracked) {
    let text;
    try {
      text = readFileSync(join(root, file), 'utf8');
    } catch {
      continue;
    }
    for (const match of text.matchAll(SPEC)) {
      const target = resolveSpec(file, match[1]);
      if (!target) continue;
      if (file === path) imports.add(target);
      if (target === path) usedBy.add(file);
    }
  }
  return { imports: [...imports], usedBy: [...usedBy] };
}

export const repoPath = (given, root = ROOT) => relative(root, isAbsolute(given) ? given : resolve(root, given)).split('\\').join('/');

/** The entry for a file as it is now, or the last one (marked), with what imports what. */
export function describe(state, given, root = ROOT) {
  // An absolute path in a session's own worktree is read there (R1130-32: this runs from the main checkout).
  root = otherWorktree(given, root) ?? root;
  const path = repoPath(given, root);
  if (!existsSync(join(root, path))) return `No such file: ${path}`;
  const hash = git(root, ['hash-object', path])?.trim();
  const now = hash ? readEntry(entryFile(state, hash)) : null;
  const entry = now ?? allEntries(state).get(path) ?? null;
  const { imports, usedBy } = links(path, root);
  const list = (items) => (items.length ? `${items.slice(0, 15).join(', ')}${items.length > 15 ? ` and ${items.length - 15} more` : ''}` : 'nothing');
  const summary = entry ? `${entry.summary}${now ? '' : '\n(OUT OF DATE: the file changed since this was written)'}${entry.part ? '\n(written from part of a long file)' : ''}` : 'Not mapped yet (fm_explain can read it now).';
  return `${path} (${readFileSync(join(root, path), 'utf8').split('\n').length} lines)\n${summary}\nImports: ${list(imports)}\nUsed by: ${list(usedBy)}`;
}

/** The files whose path or entry say most about these words. No model is asked. */
export function find(state, question, root = ROOT, limit = 8) {
  const words = [...new Set(question.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [])].filter((w) => !/^(the|and|for|how|does|what|where|which|with|that|this|are|from|when|file|files|code)$/.test(w));
  const entries = allEntries(state);
  const scored = codeFiles(root, 'HEAD').map(({ path }) => {
    const summary = entries.get(path)?.summary ?? '';
    const lowPath = path.toLowerCase();
    const lowSummary = summary.toLowerCase();
    const score = words.reduce((sum, w) => sum + (lowPath.includes(w) ? 3 : 0) + (lowSummary.includes(w) ? 2 : 0), 0);
    return { path, score, line: summary.split('\n').find((l) => l.trim()) ?? '(not mapped yet)' };
  });
  const best = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score || a.path.length - b.path.length).slice(0, limit);
  return best.length ? best.map((s) => `${s.path}: ${s.line.trim().slice(0, 160)}`).join('\n') : 'Nothing in the code map matches those words.';
}

async function main() {
  const [command, argument] = process.argv.slice(2);
  const board = makeSwitchboard();
  if (command === 'status') {
    const all = codeFiles();
    return console.log(`${all.length - staleFiles(board.state).length} of ${all.length} code files mapped (${folder(board.state)})`);
  }
  if (command === 'show') return console.log(describe(board.state, argument));
  if (command === 'find') return console.log(find(board.state, argument ?? ''));
  if (command === 'build') {
    for (const file of staleFiles(board.state).slice(0, Number(argument) || 5)) {
      const started = Date.now();
      const result = await mapOne(board, file);
      console.log(`${result.padEnd(8)} ${Math.round((Date.now() - started) / 1000)} s  ${file.path}`);
      if (result === 'no model') break;
    }
    return;
  }
  console.log('status | show <file> | find "words" | build [n]');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
