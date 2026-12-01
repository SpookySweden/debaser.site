/*
 * FREE MODELS: the privacy and secret guard. Every call goes through it; the switchboard obeys it whatever the caller says.
 *
 *   REFUSED (no model at all, the gaming PC's included): any .env* file, anything holding a key, token, password or private
 *   key, and any value found in this machine's env files.
 *   LOCAL-ONLY (the gaming PC may read it, nothing hosted may): anything that is not repository code or docs (outside the
 *   repo, git-ignored, Temp/ logs, database dumps, Luke's notes), and anything with an email or public internet address.
 *   OUTSIDE-OK: repository code and docs that pass both of the above.
 *
 * Proof: Temp/check-free-models.cjs.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

const MAX_FILE_BYTES = 400_000;

const SECRET_PATTERNS = [
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['a signed token (JWT)', /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/],
  ['an API key (sk-)', /\bsk-[A-Za-z0-9_-]{20,}/],
  ['a Groq key', /\bgsk_[A-Za-z0-9]{20,}/],
  ['a Google key', /\bAIza[0-9A-Za-z_-]{30,}|\bAQ\.[A-Za-z0-9_-]{30,}/],
  ['an AWS key', /\bAKIA[0-9A-Z]{16}\b/],
  ['a GitHub token', /\b(ghp|gho|ghs)_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}/],
  ['a Supabase key', /\bsbp_[a-f0-9]{30,}|\bsb_secret_[A-Za-z0-9_-]{16,}/],
  ['a Slack token', /\bxox[abprs]-[A-Za-z0-9-]{20,}/],
  ['a mail service key', /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/],
  ['an address with a password in it', /\b(postgres(ql)?|mysql|mongodb(\+srv)?|redis|amqp|smtps?):\/\/[^\s:/@'"`]+:[^\s@'"`$<{[]{3,}@/i],
  ['a written-out password or key', /\b(password|passwd|secret|api[_-]?key|access[_-]?token|service[_-]?role[_-]?key)\b['"]?\s*[:=]\s*(['"`])(?=[^'"`\n]*\d)[^'"`\s$<>{}]{12,}\2/i],
];

const PLACEHOLDER_EMAIL = /@(example\.(com|org|net)|[\w-]+\.(test|example|invalid|localhost)|anthropic\.com|users\.noreply\.github\.com)$/i;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const IPV4 = /(?<![\d.])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?![\d.])/g;
/** A file name like `logo@2x.png` reads as an email to a pattern. */
const NOT_A_DOMAIN = /\.(png|jpe?g|gif|webp|avif|svg|css|js|mjs|cjs|ts|tsx)$/i;

function personalIn(text) {
  for (const match of text.matchAll(EMAIL)) {
    if (!PLACEHOLDER_EMAIL.test(match[0]) && !NOT_A_DOMAIN.test(match[0])) return 'an email address';
  }
  for (const match of text.matchAll(IPV4)) {
    const [a, b] = [Number(match[1]), Number(match[2])];
    if (match.slice(1).some((part) => Number(part) > 255)) continue;
    const homeOrExample = a === 0 || a === 10 || a === 127 || a >= 224 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 1 && b === 1) || (a === 8 && b === 8) || (a === 203 && b === 0) || (a === 198 && b === 51);
    if (!homeOrExample) return 'a public internet address';
  }
  return null;
}

/** The secret values in this machine's env files: kept in memory only, so they can be recognised if they turn up anywhere. */
export function knownSecrets(files) {
  const out = new Set();
  for (const file of files) {
    let text;
    try {
      text = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    for (const line of text.split(/\r?\n/)) {
      const match = /^\s*(?:export\s+)?([A-Za-z0-9_]+)\s*=\s*(.*)$/.exec(line);
      if (!match) continue;
      const [, key, raw] = match;
      if (key.startsWith('NEXT_PUBLIC_') || /ANON/i.test(key)) continue;
      if (!/(KEY|TOKEN|SECRET|PASS|JWT|CREDENTIAL|PRIVATE|SALT)/i.test(key)) continue;
      const value = raw.trim().replace(/^(['"])(.*)\1$/, '$2');
      if (value.length >= 8 && !/^(true|false|\d+)$/i.test(value) && !value.startsWith('${')) out.add(value);
    }
  }
  return [...out];
}

/** Why this text may not be given to any model, or null. Never returns the secret itself. */
export function secretIn(text, secrets = []) {
  if (secrets.some((value) => text.includes(value))) return 'a value from an env file';
  for (const [what, pattern] of SECRET_PATTERNS) {
    if (pattern.test(text)) return what;
  }
  return null;
}

const real = (path) => {
  try {
    return realpathSync.native(path);
  } catch {
    return resolve(path);
  }
};

const isEnvFile = (path) => path.split(/[\\/]/).some((part) => /^\.env($|\.)/i.test(part) || /\.env$/i.test(part)) && !/\.env\.example$/i.test(basename(path));

/** Repository code or docs: inside the repo, not ignored by git, not a log or scratch folder. */
/** git's shared folder for a checkout or worktree, or null. */
function commonDir(dir) {
  const out = spawnSync('git', ['-C', dir, 'rev-parse', '--path-format=absolute', '--show-toplevel', '--git-common-dir'], { encoding: 'utf8', windowsHide: true, timeout: 10_000 });
  if (out.status !== 0) return null;
  const [top, common] = out.stdout.trim().split(/\r?\n/);
  return top && common ? { top, common: real(common) } : null;
}

/**
 * The other worktree of this same repository that holds `path` (a session's own, R1130-32: the tools server runs from
 * the main checkout), or null. Not a worktree of another repository, and not `root` itself.
 */
export function otherWorktree(path, root) {
  if (!isAbsolute(path) || !existsSync(dirname(path))) return null;
  const mine = commonDir(root);
  const theirs = commonDir(dirname(path));
  return mine && theirs && theirs.common === mine.common && real(theirs.top) !== real(root) ? theirs.top : null;
}

function repoFile(path, root) {
  const tree = otherWorktree(path, root);
  // The same rules then apply inside that worktree: its .git, Temp, logs and git-ignored files stay home.
  if (tree) return repoFile(path, tree);
  const rel = relative(real(root), real(path));
  if (rel === '' || rel.startsWith('..') || isAbsolute(rel)) return { outside: 'it is outside the repository' };
  const parts = rel.split(sep);
  if (parts[0] === '.git') return { outside: "it is git's own folder" };
  if (parts[0] === 'Temp' && !/^check-[\w-]+\.cjs$/.test(parts[parts.length - 1])) return { outside: 'it is a scratch file or log' };
  if (/\.(log|jsonl|dump|sqlite|db|csv|bak)$/i.test(rel)) return { outside: 'it is a log or data file' };
  const ignored = spawnSync('git', ['-C', root, 'check-ignore', '-q', '--', rel], { windowsHide: true, timeout: 10_000 });
  // 1 = not ignored. Anything else (ignored, or git could not say) stays home.
  if (ignored.status !== 1) return { outside: 'git ignores it' };
  return { rel: parts.join('/') };
}

export class Refused extends Error {
  constructor(why) {
    super(why);
    this.name = 'Refused';
  }
}

/**
 * Reads the files and settles the privacy. `wanted` is the caller's wish ('outside-ok' | 'local-only' | undefined); it can
 * only be made stricter. Free text with no files stays home unless the caller says outside-ok.
 */
export function inspect({ files = [], text = '', question = '', wanted, root, cwd = process.cwd(), secrets = [] }) {
  const reasons = [];
  const read = [];

  for (const given of files) {
    const path = resolve(cwd, given);
    if (isEnvFile(path) || isEnvFile(real(path))) throw new Refused(`${basename(path)} is an env file: it is never given to a model`);
    if (!existsSync(path) || !statSync(path).isFile()) throw new Refused(`${given} is not a file`);
    if (statSync(path).size > MAX_FILE_BYTES) throw new Refused(`${given} is over ${MAX_FILE_BYTES / 1000} KB: give a smaller part`);
    const content = readFileSync(path, 'utf8');
    if (content.includes('\u0000')) throw new Refused(`${given} is not a text file`);
    const found = secretIn(content, secrets);
    if (found) throw new Refused(`${given} holds ${found}: it is never given to a model`);
    const where = repoFile(path, root);
    if (where.outside) reasons.push(`${basename(path)}: ${where.outside}`);
    const personal = personalIn(content);
    if (personal) reasons.push(`${basename(path)} holds ${personal}`);
    read.push({ name: where.rel ?? basename(path), content });
  }

  for (const [label, value] of [['the text', text], ['the question', question]]) {
    const found = secretIn(value, secrets);
    if (found) throw new Refused(`${label} holds ${found}: it is never given to a model`);
    const personal = personalIn(value);
    if (personal) reasons.push(`${label} holds ${personal}`);
  }

  if (wanted === 'local-only') reasons.push('the caller said local-only');
  else if (wanted !== 'outside-ok') {
    if (text !== '') reasons.push('free text is local-only unless the caller says it is outside-ok');
    else if (files.length === 0) reasons.push('a bare question is local-only unless the caller says it is outside-ok');
  }

  return { privacy: reasons.length > 0 ? 'local-only' : 'outside-ok', reasons, files: read };
}

/** The env files whose values must never be sent anywhere: this checkout's, the main checkout's and the host's. */
export function envFiles(root, mainRoot) {
  const names = ['.env.local', '.env.test', '.env'];
  const files = [...new Set([root, mainRoot].filter(Boolean))].flatMap((dir) => names.map((name) => join(dir, name)));
  return [...files, 'G:\\DEBASER-HOST\\site.env', 'G:\\DEBASER-HOST\\rdp.env', 'G:\\DEBASER-HOST\\supabase\\.env'];
}
