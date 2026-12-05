/*
 * TEST DRAFTS FROM A MODULE'S EXPORTS (lever E 5, 2026-12-05):
 *   npm run fm:drafts -- tests app/lib/x/some-pure-module.ts [--out Temp/check-some-draft.cjs]
 * Finds what the module exports and queues a `test` draft (drafts.mjs) asking a free model for a plain node check in this
 * repository's own style, one case at least per export, the riskiest first. A DRAFT: Claude reads it, runs it, and proves it
 * can fail (revert the code under test, watch it go red) before it is kept. Free models never commit.
 */
import { basename, extname } from 'node:path';

/** The names a module exports (ES `export`, CommonJS `module.exports` / `exports.x`), in order, without repeats. */
export function exportsOf(source) {
  const text = String(source ?? '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const names = [];
  const add = (name) => {
    if (name && /^(?:type )?[A-Za-z_$][\w$]*$/.test(name) && !names.includes(name)) names.push(name);
  };
  for (const m of text.matchAll(/^\s*export\s+(?:async\s+)?(?:function\*?|class|const|let|var|enum)\s+([A-Za-z_$][\w$]*)/gm)) add(m[1]);
  for (const m of text.matchAll(/^\s*export\s+(?:type|interface)\s+([A-Za-z_$][\w$]*)/gm)) add(`type ${m[1]}`);
  for (const m of text.matchAll(/^\s*export\s*\{([^}]*)\}/gm)) {
    for (const part of m[1].split(',')) add(part.trim().split(/\s+as\s+/i).pop().trim());
  }
  if (/^\s*export\s+default\b/m.test(text)) add('default');
  for (const m of text.matchAll(/\bexports\.([A-Za-z_$][\w$]*)\s*=/g)) add(m[1]);
  for (const m of text.matchAll(/\bmodule\.exports\s*=\s*\{([^}]*)\}/g)) {
    for (const part of m[1].split(',')) add(part.trim().split(':')[0].trim());
  }
  return names;
}

/** Why this is not a pure module (a draft would need mocks of the browser, the framework or the database), or null. */
export function notPure(source) {
  const text = String(source ?? '');
  if (/from\s+['"](?:react|react-dom|next|next\/[^'"]*|@supabase\/[^'"]*|@react-three\/[^'"]*|three)['"]|require\(\s*['"](?:react|next|@supabase\/[^'"]*)['"]\s*\)/.test(text)) return 'it imports React, Next, three.js or Supabase: a draft would need mocks of them';
  if (/^\s*['"]use client['"]/m.test(text)) return 'it is a browser component file';
  if (/\b(?:window|document|localStorage)\./.test(text)) return 'it touches the browser (window, document or localStorage)';
  return null;
}

const STYLE = [
  'The check is a plain node script (CommonJS, .cjs), no test framework, in this shape:',
  '  const ok = (label, good, detail = "") => { if (good) passed += 1; else { failed += 1; console.log("FAIL " + label + (detail ? ": " + detail : "")); } };',
  '  ... cases calling ok("what must be true, in plain words", <boolean>, <what it did get, for a failure>) ...',
  '  console.log("<name>: " + passed + " passed, " + failed + " failed"); process.exit(failed ? 1 : 0);',
  'A TypeScript module is loaded as the neighbouring checks do it:',
  '  const ts = require("typescript"); const source = require("fs").readFileSync(PATH, "utf8");',
  '  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } });',
  '  const mod = { exports: {} }; new Function("module", "exports", "require", outputText)(mod, mod.exports, require);',
  'A .js, .mjs or .cjs module is loaded with require or a dynamic import. No network, no database, no files outside a temp folder, no new packages.',
].join('\n');

/** The question a free model is asked for a module and its exports. */
export function testAsk({ path, names }) {
  const shown = names.filter((n) => !n.startsWith('type ')).join(', ') || '(none found: read the file)';
  return [
    `Write a check for the module ${path}, which exports: ${shown}.`,
    'For each export: its ordinary case, then the riskiest edge cases (empty or missing input, the boundaries of any number or length, the odd shapes the code itself special-cases), saying in the label what must be true.',
    'Test what the code DOES, not strings near it. Each case must be able to fail: a check that cannot fail is worth nothing. Do not invent behaviour the code does not have; when unsure what it should do, leave the case out and say so in the NOTE.',
    STYLE,
  ].join('\n\n');
}

/** A default place for the draft: Temp/check-<name>-draft.cjs. */
export function defaultOut(path) {
  const stem = basename(path, extname(path)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'module';
  return `Temp/check-${stem}-draft.cjs`;
}
