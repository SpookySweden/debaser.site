#!/usr/bin/env node
/*
 * The DEBASER catalogue (REUSE-FIRST, Luke 2026-11-30: "Avoid rediscovering the same solutions repeatedly"). Two halves,
 * one search, all in `docs/catalogue/` (its README says what each field means):
 *   INSIDE   what DEBASER already has that another area could share. Worked out on each `find` and `show`, so it is
 *            never behind: each group's files and their summaries come from FREE MODELS' code map (or, for a file the map
 *            hasn't reached yet, the file's own opening comment, marked), and who uses them from an import scan of the
 *            code. `seed` keeps a copy in `inside/*.json` for where the map can't be reached.
 *   OUTSIDE  libraries, projects, feeds and services found while researching (`outside/*.json`): licence, upkeep, fit
 *            with the stack, how to bring it in, whether it is tested or in use here, which areas could use it.
 *            The installed dependencies are seeded too (`dep-*.json`, from package.json and node_modules).
 *
 *   npm run catalogue -- find <words>          both halves, then the code map's best files
 *   npm run catalogue -- show <id>             one entry in full
 *   npm run catalogue -- add <id> field=value ...   add or change an outside entry (arrays: comma-separated)
 *   npm run catalogue -- seed                  rewrite the committed copy (inside/) and the dep-* entries
 *   npm run catalogue -- look npm|repos|code|docs <words>   search outside, live, no sign-in needed
 *   npm run catalogue -- check                 every entry well-formed (the check runs this)
 *
 * `look` sends only the words given, to the public search of npm, GitHub (anonymous, or `gh` when it is installed and
 * signed in), grep.app (its own public MCP endpoint) or Context7. `gh` is used here for `gh auth status` and one
 * read-only `gh api` GET search only; never repo changes, writes, issues, PRs, gists, secrets or settings (Luke,
 * 2026-11-30: his sign-in is for searching and reading public code). Words only: anything that looks like a key is refused.
 * Reuse never brings in artwork (core.md, art.md): an entry of an icon pack, sprites, illustrations or emoji is refused.
 */
'use strict';
const { spawnSync } = require('node:child_process');
const { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { dirname, join, posix } = require('node:path');

const ROOT = join(__dirname, '..');
const HOME = process.env.CATALOGUE_HOME || join(ROOT, 'docs', 'catalogue');
const OUTSIDE = join(HOME, 'outside');
const INSIDE = join(HOME, 'inside');

const ID = /^[a-z0-9][a-z0-9-]{1,60}$/;
const KINDS = ['library', 'component', 'project', 'feed', 'service', 'tool', 'algorithm', 'docs'];
const STATUSES = ['candidate', 'tested', 'integrated', 'rejected'];
const FIELDS = ['id', 'name', 'kind', 'url', 'repo', 'what', 'licence', 'maintenance', 'stackFit', 'dependencies', 'integrate', 'status', 'usedIn', 'areas', 'notes', 'checked', 'lukeOk'];
const ARRAYS = new Set(['dependencies', 'usedIn', 'areas']);
const REQUIRED = ['id', 'name', 'kind', 'url', 'what', 'licence', 'status', 'checked'];
/** Licences that may be used with the notice kept (SPDX ids). Anything else comes to Luke as a question before use. */
const PERMISSIVE = new Set(['MIT', 'MIT-0', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', 'ISC', '0BSD', 'Unlicense', 'CC0-1.0', 'Zlib', 'BlueOak-1.0.0', 'CC-BY-4.0', 'Python-2.0', 'BSL-1.0']);
/** The asset rule: no artwork of any kind comes in through reuse. */
const ARTWORK = /\b(icons?|iconify|heroicons|react-icons|lucide|phosphor|feather ?icons|font ?awesome|material ?symbols|sprites?(heets?)?|illustrations?|emoji|emojis|twemoji|openmoji|clip ?art|stock (art|images?|photos?)|ai[- ]?(art|generated images?))\b/i;

// --- small helpers -------------------------------------------------------------------------------------------------

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};
const writeJson = (file, value) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
};
const git = (args) => {
  const out = spawnSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  return out.status === 0 ? out.stdout : '';
};
const today = () => new Date().toISOString().slice(0, 10);

/** `permissive` (use it, keep the notice) or `ask` (copyleft, unclear or none: a question for Luke before use). */
function licenceClass(licence) {
  // A service or tool we only call, never copy code from (grep.app, a CLI): `n/a`, allowed for those kinds alone.
  if (String(licence ?? '').trim() === 'n/a') return 'n/a';
  const parts = String(licence ?? '')
    .split(/\s+(?:OR|AND)\s+|[(),/]/i)
    .map((p) => p.trim())
    .filter(Boolean);
  // "MIT OR GPL-3.0" lets us pick MIT; "MIT AND GPL-3.0" does not. Keep it simple: every part must be permissive,
  // except an OR, where one is enough.
  if (/\sOR\s/i.test(String(licence)) && /\sAND\s/i.test(String(licence))) return 'ask';
  if (/\sOR\s/i.test(String(licence))) return parts.some((p) => PERMISSIVE.has(p)) ? 'permissive' : 'ask';
  return parts.length > 0 && parts.every((p) => PERMISSIVE.has(p)) ? 'permissive' : 'ask';
}

const words = (text) =>
  [...new Set(String(text).toLowerCase().match(/[a-z0-9][a-z0-9.+-]{1,}/g) ?? [])].filter(
    (w) => w.length >= 3 && !/^(the|and|for|how|does|what|where|which|with|that|this|are|from|when|file|files|code|into|has|have|its|our|any)$/.test(w),
  );

function listEntries(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => n.endsWith('.json'))
    .map((n) => ({ file: join(dir, n), entry: readJson(join(dir, n)) }))
    .filter((e) => e.entry);
}

// --- the code map (FREE MODELS, SPEC-free-models.md) ---------------------------------------------------------------

function codeMapDir() {
  if (process.env.CATALOGUE_CODE_MAP) return process.env.CATALOGUE_CODE_MAP;
  const home = process.env.FM_HOME || (existsSync('I:\\DEBASER') ? 'I:\\DEBASER\\free-models' : existsSync('G:\\DEBASER-HOST') ? 'G:\\DEBASER-HOST\\logs\\free-models' : null);
  return home ? join(home, 'code-map') : null;
}

/** path -> { summary, hash, at } (newest per path; marked stale when the file has changed since). */
function codeMap() {
  const dir = codeMapDir();
  const byPath = new Map();
  if (!dir || !existsSync(dir)) return byPath;
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    const entry = readJson(join(dir, name));
    if (entry && entry.path && (!byPath.has(entry.path) || byPath.get(entry.path).at < entry.at)) byPath.set(entry.path, entry);
  }
  return byPath;
}

/** Tracked code files with their current blob hash. */
function trackedCode() {
  return git(['ls-files', '-s'])
    .split('\n')
    .map((line) => /^\d+ ([0-9a-f]+) \d\t(.+)$/.exec(line))
    .filter((m) => m && /\.(ts|tsx|js|mjs|cjs)$/.test(m[2]) && !/^(vendor|public|node_modules)\//.test(m[2]) && !/\.min\./.test(m[2]))
    .map((m) => ({ path: m[2], hash: m[1] }));
}

/** The first sentence of a file's opening comment: the file's own words, used until the code map reaches it. */
function headerLine(path) {
  let text;
  try {
    text = readFileSync(join(ROOT, path), 'utf8').slice(0, 8000);
  } catch {
    return '';
  }
  // The first real comment block, before or after the imports (many files here open with their imports).
  const blocks = [...text.matchAll(/\/\*\*?([\s\S]*?)\*\/|((?:^[ \t]*\/\/[^\n]*\n){2,})/gm)].map((m) => m[1] ?? m[2]);
  const block = blocks.find((b) => b.replace(/[\s*/]/g, '').length > 40 && !/eslint-disable|@ts-/.test(b));
  if (!block) return '';
  const flat = block.replace(/^\s*(\*|\/\/)\s?/gm, '').replace(/\s+/g, ' ').trim();
  const sentence = /^(.{20,240}?\.)(\s|$)/.exec(flat);
  return (sentence ? sentence[1] : flat.slice(0, 200)).trim();
}

// --- what imports what (read from the code itself, as the code map does) -------------------------------------------

const SPEC = /(?:\bfrom\s+|\bimport\s+|\bimport\(\s*|\brequire\(\s*)['"]([^'"\n]+)['"]/g;

function importGraph(files) {
  const known = new Set(files.map((f) => f.path));
  const resolveSpec = (from, spec) => {
    const base = spec.startsWith('@/') ? spec.slice(2) : spec.startsWith('.') ? posix.join(posix.dirname(from), spec) : null;
    if (base === null) return null;
    return ['', '.ts', '.tsx', '.js', '.mjs', '.cjs', '/index.ts', '/index.tsx'].map((end) => base + end).find((p) => known.has(p)) ?? null;
  };
  const usedBy = new Map();
  const packages = new Map();
  const contents = new Map();
  for (const { path } of files) {
    let text;
    try {
      text = readFileSync(join(ROOT, path), 'utf8');
    } catch {
      continue;
    }
    contents.set(path, text);
    for (const match of text.matchAll(SPEC)) {
      const spec = match[1];
      const target = resolveSpec(path, spec);
      if (target) {
        if (!usedBy.has(target)) usedBy.set(target, new Set());
        usedBy.get(target).add(path);
      } else if (!spec.startsWith('.') && !spec.startsWith('@/') && !spec.startsWith('node:')) {
        const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
        if (!packages.has(name)) packages.set(name, new Set());
        packages.get(name).add(path);
      }
    }
  }
  return { usedBy, packages, contents };
}

/** Which part of the site a file belongs to, for "used by". */
function areaOf(path) {
  let m;
  if ((m = /^app\/lib\/([^/]+)\//.exec(path))) return `lib/${m[1]}`;
  if ((m = /^app\/lib\/([^/.]+)\.[a-z]+$/.exec(path))) return `lib/${m[1]}`;
  if ((m = /^app\/components\/([^/]+)\//.exec(path))) return `components/${m[1]}`;
  if ((m = /^app\/components\/([^/.]+)\.tsx?$/.exec(path))) return `components/${m[1]}`;
  if ((m = /^app\/api\/([^/]+)\//.exec(path))) return `api/${m[1]}`;
  if ((m = /^app\/features\/([^/]+)\//.exec(path))) return `features/${m[1]}`;
  if ((m = /^app\/\(?([^/)]+)\)?\//.exec(path))) return `page/${m[1]}`;
  if ((m = /^scripts\/([^/]+)\//.exec(path))) return `scripts/${m[1]}`;
  return path.split('/')[0];
}

// --- the inside half: which groups of DEBASER are shared infrastructure --------------------------------------------
// Only the grouping is written here (which files make up "the audio side" etc.); every description comes from the code
// map or the files themselves. A group takes files by path prefix and/or by what their code does (`content`).

const GROUPS = [
  { id: 'web-audio', name: 'Sound in the browser (Web Audio)', paths: ['app/lib/audio/sound-graph.ts', 'app/lib/watch/audio-tap.ts'], content: /\b(?:webkit)?AudioContext\b|\bAudioWorklet\b|\bcreateAnalyser\(|\bdecodeAudioData\(|\bcreateMedia(?:Element|Stream)Source\(/ },
  { id: 'music-player', name: 'The music player, queue and library', paths: ['app/lib/audio/', 'app/components/MusicPlayer'] },
  { id: 'windows', name: 'Windows: dragging, layouts, floating frames, saved positions', paths: ['app/lib/windows/', 'app/lib/ui/window-', 'app/lib/ui/use-window-drag', 'app/lib/ui/use-float-frame', 'app/lib/ui/float-geometry', 'app/lib/ui/extension-window', 'app/lib/ui/floating-player'] },
  { id: 'realtime-presence', name: 'Realtime channels and who is here (presence)', paths: ['app/lib/profile/presence.ts'], content: /\.channel\(\s*['"`]|\bpresenceState\(|\.track\(\s*\{/ },
  { id: 'accounts-permissions', name: 'Accounts, sign-in, hidden accounts and moderation', paths: ['app/lib/auth/', 'app/lib/moderation/', 'app/lib/settings/account-settings'] },
  { id: 'storage-uploads', name: 'Files in storage: uploads and buckets', paths: ['app/lib/media/upload.ts'], content: /\.storage\s*\.from\(/ },
  { id: 'data-source-switch', name: 'The mock / Supabase switch every feature uses', content: /NEXT_PUBLIC_[A-Z_]*DATA_SOURCE/ },
  { id: 'media-adapters', name: 'MEDIA sources: adapters, search providers, safe fetching', paths: ['app/lib/web/adapters/', 'app/lib/web/search/providers/', 'app/lib/web/safe-fetch.ts', 'app/lib/web/sanitise.ts', 'app/lib/web/urls.ts', 'app/lib/web/hosts.ts'] },
  { id: 'books-reader', name: 'Books and the reader (EPUB/PDF, sources, editions)', paths: ['app/lib/books/', 'app/lib/web/books.ts', 'app/lib/web/book-editions.ts', 'app/lib/web/ipfs-pass.ts', 'app/components/reader/', 'app/api/web/book/'] },
  { id: 'collaborative-docs', name: 'Live shared editing (Tiptap + Yjs)', paths: ['app/lib/docs/'], content: /from ['"]yjs['"]|from ['"]y-protocols/ },
  { id: 'notifications', name: 'Notifications and their settings', paths: ['app/lib/notifications/'] },
  { id: 'animation', name: 'The animator: frames, sound, export', paths: ['app/lib/animate/'] },
  { id: 'three-d', name: '3D (three.js, the character workbench)', paths: ['app/lib/character/'], content: /from ['"](?:three|@react-three\/fiber|@react-three\/drei)['"]/ },
  { id: 'site-search', name: 'Search across the site', paths: ['app/lib/search/'] },
  { id: 'speech-voice', name: 'Speech and voices', paths: ['app/lib/speech/'] },
  { id: 'theming-ui', name: 'Themes, tokens, art slots and shared controls', paths: ['app/lib/ui/themes', 'app/lib/ui/theme-slot', 'app/lib/ui/colour', 'app/lib/ui/controls', 'app/lib/ui/art/', 'app/lib/ui/icons', 'app/lib/ui/window-slot', 'app/lib/ui/cursor-slot', 'app/lib/ui/backdrop-slot'] },
];

function insideEntries(files, graph, map) {
  let mapped = 0;
  let total = 0;
  const entries = GROUPS.map((group) => {
    const chosen = files.filter(
      ({ path }) =>
        /^app\//.test(path) &&
        ((group.paths ?? []).some((p) => path.startsWith(p)) || (group.content && group.content.test(graph.contents.get(path) ?? ''))),
    );
    const own = new Set(chosen.map((f) => f.path));
    const usedBy = new Set();
    const described = chosen.map(({ path, hash }) => {
      const fromMap = map.get(path);
      let summary;
      let source;
      if (fromMap && !/^\(not mapped/.test(fromMap.summary)) {
        summary = fromMap.summary.split('\n').find((l) => l.trim())?.trim() ?? '';
        source = fromMap.hash === hash ? 'code-map' : 'code-map (file changed since)';
        mapped += 1;
      } else {
        summary = headerLine(path);
        source = summary ? 'file header (code map not there yet)' : 'none yet';
      }
      total += 1;
      for (const user of graph.usedBy.get(path) ?? []) if (!own.has(user)) usedBy.add(areaOf(user));
      return { path, summary, source };
    });
    const areas = [...new Set(chosen.map((f) => areaOf(f.path)))].sort();
    for (const area of areas) usedBy.delete(area);
    return {
      id: group.id,
      half: 'inside',
      name: group.name,
      areas,
      usedBy: [...usedBy].sort().slice(0, 40),
      ...(usedBy.size > 40 ? { usedByMore: usedBy.size - 40 } : {}),
      shared: `${areas.length} area(s) hold it, ${usedBy.size} other area(s) use it`,
      files: described,
    };
  });
  return { entries, mapped, total };
}

function seedInside(files, graph, map) {
  const { entries, mapped, total } = insideEntries(files, graph, map);
  rmSync(INSIDE, { recursive: true, force: true });
  for (const entry of entries) writeJson(join(INSIDE, `${entry.id}.json`), entry);
  return { groups: entries.length, mapped, total };
}

/**
 * The inside half as the code and the code map stand now, worked out on each read and written nowhere, so it fills as the
 * map does and nobody has to run `seed` (R1130-22; the free models never commit). Where the map can't be reached (or in a
 * scratch catalogue) the committed files answer.
 */
function insideNow(map = codeMap()) {
  if (map.size === 0 || process.env.CATALOGUE_HOME) return listEntries(INSIDE).map(({ entry }) => entry);
  const files = trackedCode();
  return insideEntries(files, importGraph(files), map).entries;
}

/** The installed dependencies as outside entries (`dep-<name>.json`): licence and description from node_modules. */
function seedDependencies(graph) {
  const pkg = readJson(join(ROOT, 'package.json')) ?? {};
  const roots = [ROOT, join(git(['rev-parse', '--path-format=absolute', '--git-common-dir']).trim(), '..')];
  const deps = { ...(pkg.dependencies ?? {}) };
  const dev = pkg.devDependencies ?? {};
  for (const name of Object.keys(dev)) deps[name] = dev[name];
  // A package taken out of package.json takes its entry with it.
  for (const { file, entry } of listEntries(OUTSIDE)) if (entry.seeded === 'package.json' && !(entry.name in deps)) rmSync(file);
  let written = 0;
  const asks = [];
  for (const [name, range] of Object.entries(deps)) {
    const installed = roots.map((r) => readJson(join(r, 'node_modules', name, 'package.json'))).find(Boolean) ?? {};
    const repo = typeof installed.repository === 'string' ? installed.repository : installed.repository?.url ?? '';
    const licence = typeof installed.license === 'string' ? installed.license : installed.license?.type ?? 'unknown';
    const id = `dep-${name.replace(/^@/, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`.slice(0, 60);
    const file = join(OUTSIDE, `${id}.json`);
    const before = readJson(file) ?? {};
    const usedIn = [...(graph.packages.get(name) ?? [])].sort();
    writeJson(file, {
      id,
      name,
      kind: 'library',
      url: `https://www.npmjs.com/package/${name}`,
      repo: repo.replace(/^git\+/, '').replace(/\.git$/, '').replace(/^git:\/\//, 'https://'),
      what: installed.description ?? before.what ?? '',
      licence,
      licenceClass: licenceClass(licence),
      maintenance: installed.version ? `installed ${installed.version} (package.json ${range})` : `package.json ${range}`,
      stackFit: dev[name] ? 'already installed (tooling, not shipped to the browser)' : 'already installed',
      dependencies: Object.keys(installed.dependencies ?? {}),
      integrate: 'already in package.json: import it; see usedIn for working examples here',
      status: 'integrated',
      usedIn: usedIn.slice(0, 25),
      areas: [...new Set(usedIn.map(areaOf))].sort(),
      notes: before.notes ?? '',
      checked: today(),
      seeded: 'package.json',
    });
    if (licenceClass(licence) === 'ask') asks.push(`${name} (${licence})`);
    written += 1;
  }
  if (asks.length) console.log(`installed with a licence Luke has not OK'd here (check each, ask him if it is copyleft): ${asks.join(', ')}`);
  return written;
}

// --- check ---------------------------------------------------------------------------------------------------------

function problems() {
  const out = [];
  for (const { file, entry } of listEntries(OUTSIDE)) {
    const name = file.split(/[\\/]/).pop();
    for (const field of REQUIRED) if (entry[field] === undefined || entry[field] === '') out.push(`${name}: no ${field}`);
    if (!ID.test(entry.id ?? '') || `${entry.id}.json` !== name) out.push(`${name}: id must be the file name (${ID})`);
    if (entry.kind && !KINDS.includes(entry.kind)) out.push(`${name}: kind "${entry.kind}" is not one of ${KINDS.join(', ')}`);
    if (entry.status && !STATUSES.includes(entry.status)) out.push(`${name}: status "${entry.status}" is not one of ${STATUSES.join(', ')}`);
    for (const field of ARRAYS) if (entry[field] !== undefined && !Array.isArray(entry[field])) out.push(`${name}: ${field} must be a list`);
    if (entry.licence && entry.licenceClass !== licenceClass(entry.licence)) out.push(`${name}: licenceClass must be "${licenceClass(entry.licence)}" for "${entry.licence}"`);
    if (entry.licenceClass === 'n/a' && !['service', 'tool', 'docs'].includes(entry.kind)) out.push(`${name}: licence n/a is only for a service, tool or docs we call, never for code we bring in`);
    // An installed dependency is in package.json already: its licence is reported by `seed`, not blocked here.
    const installed = entry.seeded === 'package.json' && String(entry.id).startsWith('dep-');
    if (entry.licenceClass === 'ask' && ['tested', 'integrated'].includes(entry.status) && !entry.lukeOk && !installed) out.push(`${name}: a ${entry.licence} entry is ${entry.status} without Luke's OK (lukeOk)`);
    if (ARTWORK.test(`${entry.name} ${entry.what} ${entry.notes ?? ''}`) && !installed) out.push(`${name}: artwork never comes in through reuse (asset rule)`);
  }
  for (const { file, entry } of listEntries(INSIDE)) {
    const name = file.split(/[\\/]/).pop();
    if (entry.half !== 'inside' || !Array.isArray(entry.files) || !entry.name) out.push(`${name}: not an inside entry (run seed)`);
  }
  return out;
}

// --- find ----------------------------------------------------------------------------------------------------------

function score(entry, asked, weights) {
  let total = 0;
  for (const [field, weight] of weights) {
    const value = entry[field];
    const text = (Array.isArray(value) ? value.map((v) => (typeof v === 'string' ? v : `${v.path} ${v.summary}`)).join(' ') : String(value ?? '')).toLowerCase();
    for (const w of asked) if (text.includes(w)) total += weight;
  }
  return total;
}

function find(question, limit = 6) {
  const asked = words(question);
  if (asked.length === 0) return 'Give some words: npm run catalogue -- find <words>';
  const map = codeMap();
  const inside = insideNow(map)
    .map((entry) => ({ entry, s: score(entry, asked, [['name', 5], ['id', 4], ['areas', 2], ['usedBy', 1], ['files', 1]]) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit);
  const outside = listEntries(OUTSIDE)
    .map(({ entry }) => ({ entry, s: score(entry, asked, [['name', 5], ['id', 4], ['what', 3], ['areas', 2], ['notes', 1], ['integrate', 1]]) }))
    // An installed dependency counts only when its own name or description matches, not merely the areas using it.
    .filter((x) => x.s > 0 && (!x.entry.seeded || score(x.entry, asked, [['name', 1], ['what', 1]]) > 0))
    .sort((a, b) => b.s - a.s || (a.entry.seeded ? 1 : 0) - (b.entry.seeded ? 1 : 0))
    .slice(0, limit);
  const filesHit = trackedCode()
    .map(({ path }) => {
      const summary = map.get(path)?.summary ?? '';
      const low = `${path} ${summary}`.toLowerCase();
      return { path, s: asked.reduce((n, w) => n + (path.toLowerCase().includes(w) ? 3 : 0) + (summary.toLowerCase().includes(w) ? 2 : 0), 0) - (low ? 0 : 0), line: summary.split('\n').find((l) => l.trim()) ?? '' };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.path.length - b.path.length)
    .slice(0, limit);
  const lines = [`ALREADY IN DEBASER (inside, ${inside.length})`];
  for (const { entry } of inside) {
    lines.push(`  ${entry.id}: ${entry.name}  [${entry.shared}]`);
    const best = entry.files.map((f) => ({ f, s: asked.reduce((n, w) => n + (`${f.path} ${f.summary}`.toLowerCase().includes(w) ? 1 : 0), 0) })).sort((a, b) => b.s - a.s).slice(0, 3);
    for (const { f } of best) lines.push(`      ${f.path}${f.summary ? `: ${f.summary.slice(0, 140)}` : ''}`);
  }
  lines.push(`FOUND BEFORE (outside, ${outside.length})`);
  for (const { entry } of outside) lines.push(`  ${entry.id}: ${entry.name} [${entry.status}, ${entry.licence}${entry.licenceClass === 'ask' ? ' -> ask Luke' : ''}] ${String(entry.what).slice(0, 120)}`);
  lines.push(`FILES (code map${map.size ? `, ${map.size} mapped` : ': not reachable here'})`);
  for (const f of filesHit) {
    const line = f.line.trim() || headerLine(f.path);
    lines.push(`  ${f.path}${line ? `: ${line.slice(0, 140)}` : ''}`);
  }
  return lines.join('\n');
}

// --- look: live outside searches -----------------------------------------------------------------------------------

/** Words only; never a key, a path or an address with something private in it. */
function safeWords(text) {
  const t = String(text ?? '').trim();
  if (!t || t.length > 120) throw new Error('give 1-120 characters of search words');
  if (/[A-Za-z0-9_-]{32,}/.test(t) || /(sk-|ghp_|gho_|AIza|AQ\.|eyJ)[A-Za-z0-9]/.test(t)) throw new Error('that looks like a key: refused');
  return t;
}

async function getJson(url, init = {}, again = true) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'debaser-catalogue', ...(init.headers ?? {}) } });
  const text = await res.text();
  // grep.app's endpoint answers a passing 504 now and then (seen 2026-11-30): one more try, then say so.
  if (res.status >= 502 && res.status <= 504 && again) return getJson(url, init, false);
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status} (a search service, not us: try again in a minute)`);
  return text;
}

/** `gh` on PATH, or where winget puts it (shells opened before the install don't have it on PATH). */
const GH = (() => {
  const where = 'C:\\Program Files\\GitHub CLI\\gh.exe';
  return spawnSync('gh', ['--version'], { windowsHide: true }).status === 0 ? 'gh' : existsSync(where) ? where : null;
})();
// Only `auth status` and read-only searches: never `auth token`, `--show-token`, writes, repos, issues, PRs or gists.
const gh = (args) => spawnSync(GH, args, { encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
const ghReady = () => GH !== null && gh(['auth', 'status']).status === 0;

async function look(where, rest) {
  const q = safeWords(rest);
  if (where === 'npm') {
    const body = JSON.parse(await getJson(`https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(q)}&size=8`));
    return body.objects
      .map((o) => `${o.package.name}@${o.package.version}  ${o.package.license ?? 'licence?'} (${licenceClass(o.package.license)})  last ${String(o.package.date).slice(0, 10)}  ${o.downloads?.weekly ?? '?'}/week\n    ${String(o.package.description ?? '').slice(0, 140)}\n    ${o.package.links?.repository ?? o.package.links?.npm ?? ''}`)
      .join('\n');
  }
  if (where === 'repos') {
    const path = `search/repositories?q=${encodeURIComponent(q)}&sort=stars&per_page=8`;
    let body;
    const viaGh = ghReady() ? gh(['api', '--method', 'GET', path]) : null;
    if (viaGh && viaGh.status === 0) body = JSON.parse(viaGh.stdout);
    else body = JSON.parse(await getJson(`https://api.github.com/${path}`, { headers: { Accept: 'application/vnd.github+json' } }));
    return body.items
      .map((r) => `${r.full_name}  ${r.license?.spdx_id ?? 'no licence'} (${licenceClass(r.license?.spdx_id)})  ${r.stargazers_count} stars  pushed ${String(r.pushed_at).slice(0, 10)}${r.archived ? '  ARCHIVED' : ''}\n    ${String(r.description ?? '').slice(0, 140)}\n    ${r.html_url}`)
      .join('\n');
  }
  if (where === 'code') {
    // GitHub's own code search when Luke's `gh` sign-in is there (Luke, 2026-11-30: "Standard sign-in"); else, or if it
    // fails, grep.app's own public MCP endpoint (its web API turns scripts away). Literal code, not questions.
    const viaGh = ghReady() ? gh(['search', 'code', q, '--limit', '8', '--json', 'repository,path,url']) : null;
    if (viaGh && viaGh.status === 0) {
      const hits = JSON.parse(viaGh.stdout || '[]');
      if (hits.length) return `GitHub code search (gh):\n${hits.map((h) => `${h.repository?.nameWithOwner ?? '?'}  ${h.path}\n    ${h.url}`).join('\n')}`;
    }
    const call = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'searchGitHub', arguments: { query: q } } };
    const text = await getJson('https://mcp.grep.app', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }, body: JSON.stringify(call) });
    const data = text.split('\n').filter((l) => l.startsWith('data:')).map((l) => JSON.parse(l.slice(5)));
    const content = (data.find((d) => d.result)?.result?.content ?? []).map((c) => c.text ?? '').join('\n');
    return content ? `grep.app:\n${content.slice(0, 6000)}` : 'grep.app found nothing (it matches literal code, e.g. "createAnalyser(")';
  }
  if (where === 'docs') {
    // Context7's public REST (no key): `docs <library> [topic words]`.
    const [library, ...topic] = q.split(/\s+/);
    const found = JSON.parse(await getJson(`https://context7.com/api/v1/search?query=${encodeURIComponent(library)}`));
    const best = found.results?.[0];
    if (!best) return `Context7 has nothing for "${library}"`;
    const docs = await getJson(`https://context7.com/api/v1${best.id}?type=txt&tokens=2500${topic.length ? `&topic=${encodeURIComponent(topic.join(' '))}` : ''}`);
    return `${best.title} (${best.id}, updated ${String(best.lastUpdateDate).slice(0, 10)})\n\n${docs.slice(0, 9000)}`;
  }
  throw new Error('look npm|repos|code|docs <words>');
}

// --- add / show ----------------------------------------------------------------------------------------------------

function add(id, pairs) {
  if (!ID.test(id ?? '')) throw new Error(`an id is lower-case letters, digits and dashes (${ID})`);
  const file = join(OUTSIDE, `${id}.json`);
  const entry = readJson(file) ?? { id, status: 'candidate', checked: today() };
  for (const pair of pairs) {
    const at = pair.indexOf('=');
    if (at < 1) throw new Error(`"${pair}" is not field=value`);
    const field = pair.slice(0, at);
    const value = pair.slice(at + 1);
    if (!FIELDS.includes(field)) throw new Error(`unknown field "${field}" (${FIELDS.join(', ')})`);
    entry[field] = ARRAYS.has(field) ? value.split(',').map((v) => v.trim()).filter(Boolean) : value;
  }
  entry.checked = today();
  if (entry.licence) entry.licenceClass = licenceClass(entry.licence);
  const ordered = Object.fromEntries([...FIELDS, 'licenceClass'].filter((f) => entry[f] !== undefined).map((f) => [f, entry[f]]));
  writeJson(file, ordered);
  const bad = problems().filter((p) => p.startsWith(`${id}.json`));
  return bad.length ? `saved, but:\n  ${bad.join('\n  ')}` : `saved docs/catalogue/outside/${id}.json${ordered.licenceClass === 'ask' ? '  (licence needs Luke\'s OK before use)' : ''}`;
}

function show(id) {
  const entry = readJson(join(OUTSIDE, `${id}.json`)) ?? insideNow().find((one) => one.id === id);
  return entry ? JSON.stringify(entry, null, 2) : `No entry "${id}". Try: npm run catalogue -- find <words>`;
}

// --- main ----------------------------------------------------------------------------------------------------------

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (command === 'find') return console.log(find(rest.join(' ')));
  if (command === 'show') return console.log(show(rest[0]));
  if (command === 'add') return console.log(add(rest[0], rest.slice(1)));
  if (command === 'look') return console.log(await look(rest[0], rest.slice(1).join(' ')));
  if (command === 'seed') {
    const files = trackedCode();
    const graph = importGraph(files);
    const inside = seedInside(files, graph, codeMap());
    const deps = seedDependencies(graph);
    return console.log(`inside: ${inside.groups} groups, ${inside.total} files (${inside.mapped} described by the code map, the rest by their own header until it gets there)\noutside: ${deps} installed dependencies`);
  }
  if (command === 'check') {
    const bad = problems();
    console.log(bad.length ? bad.join('\n') : `catalogue OK: ${listEntries(INSIDE).length} inside, ${listEntries(OUTSIDE).length} outside`);
    process.exitCode = bad.length ? 1 : 0;
    return;
  }
  console.log('find <words> | show <id> | add <id> field=value ... | seed | look npm|repos|code|docs <words> | check');
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`catalogue: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { licenceClass, find, show, problems, safeWords, areaOf, headerLine, GROUPS, ARTWORK };
