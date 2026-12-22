/*
 * SPLIT OMEGA, the move: starfieldplus/sim.ts into the pieces plan.cjs names. The code is carried over as it is written; the only
 * things added are `export`, imports, each stage's first line (what it reads) and last (what it hands on), and `.is` on the few
 * variables that two files now write. Run it on any later sim.ts: node Temp/SPLIT-OMEGA/split.cjs [--write [--to DIR]]  (without --write: a report; --to: into a copy).
 */
const fs = require('fs');
const path = require('path');
const { ts, sf, checker, decls, isWrite, line } = require('./graph.cjs');
const { NAMES, HEADS, STAGES, INNER } = require('./plan.cjs');
const to = process.argv.indexOf('--to');
const DIR = path.resolve(to > 0 ? process.argv[to + 1] : 'app/lib/backdrops/starfieldplus');
const text = sf.text;
const fail = (why) => { throw new Error('SPLIT OMEGA: ' + why); };
const symOf = (id) => {
  const p = id.parent;
  if (ts.isShorthandPropertyAssignment(p) && p.name === id) return checker.getShorthandAssignmentValueSymbol(p);
  if (ts.isBindingElement(p) && p.propertyName === id) return undefined;
  return checker.getSymbolAtLocation(id);
};
const eachId = (node, f) => { const go = (n) => { if (ts.isIdentifier(n)) f(n); ts.forEachChild(n, go); }; go(node); };

// 1. Names to files.
const starts = new Map(NAMES);
const known = new Set(NAMES.map(([n]) => n));
let cur = null;
for (const d of decls) { for (const n of d.names) if (starts.has(n)) { cur = starts.get(n); known.delete(n); } if (cur === null) fail('the first name is not in the plan'); d.file = cur; }
if (known.size) fail('names the plan starts a file at are gone from sim.ts: ' + [...known].join(' '));
const topSym = new Map(); // symbol -> decl
for (const d of decls) { const add = (n) => { if (ts.isIdentifier(n)) topSym.set(checker.getSymbolAtLocation(n), d); else n.elements.forEach((e) => e.name && add(e.name)); }; if (ts.isVariableStatement(d.s)) d.s.declarationList.declarations.forEach((v) => add(v.name)); else add(d.s.name); }
const importSym = new Map(); // symbol -> { from, spec, typeOnly }
for (const s of sf.statements) if (ts.isImportDeclaration(s)) for (const e of s.importClause.namedBindings.elements) importSym.set(checker.getSymbolAtLocation(e.name), { from: s.moduleSpecifier.text, spec: e.getText().replace(/^type /, ''), typeOnly: e.isTypeOnly || s.importClause.isTypeOnly, name: e.name.text });

// 2. drawStars into stages, and the pieces inside them.
const draw = decls.find((d) => d.names[0] === 'drawStars').s;
const body = draw.body;
const has = (s, t) => s.getText().startsWith(t);
const ranges = [];
{
  let from = 0;
  STAGES.forEach(([file, fn, start, note, called], i) => {
    const at = body.statements.findIndex((s, k) => k >= from && has(s, start));
    if (at < 0) fail(`stage ${fn}: no statement of drawStars starts "${start}"`);
    if (i === 0 && at !== 0) fail('something stands before the first stage');
    if (i > 0) ranges[i - 1].list = body.statements.slice(ranges[i - 1].at, at);
    ranges.push({ file, fn, note, called, at, top: true });
    from = at + 1;
  });
  ranges.at(-1).list = body.statements.slice(ranges.at(-1).at);
}
for (const [file, fn, start, end, note] of INNER) {
  const hits = [];
  const go = (n) => { if (ts.isBlock(n)) { const a = n.statements.findIndex((s) => has(s, start)); if (a >= 0) { const b = n.statements.findIndex((s, k) => k >= a && has(s, end)); if (b >= 0) hits.push(n.statements.slice(a, b + 1)); } } ts.forEachChild(n, go); };
  go(body);
  if (hits.length !== 1) fail(`piece ${fn}: found ${hits.length} times`);
  ranges.push({ file, fn, note, list: hits[0], top: false });
}
const inside = (r, pos) => pos >= r.list[0].getFullStart() && pos < r.list.at(-1).end;
for (const r of ranges) { r.kids = ranges.filter((q) => q !== r && !q.top && inside(r, q.list[0].getStart())); }
for (const r of ranges) r.kids = r.kids.filter((q) => !r.kids.some((o) => o !== q && o.kids.includes(q)));
/** Which file a place in sim.ts ends up in. */
const homeOf = (pos) => { const inner = ranges.filter((r) => inside(r, pos)).at(-1); if (inner) return inner.file; return decls.find((d) => pos >= d.s.getFullStart() && pos < d.s.end)?.file; };

// 3. drawStars' own locals: where each is made, read and written.
const locals = new Map();
eachId(draw, (id) => {
  const sym = symOf(id);
  const decl = sym?.valueDeclaration;
  if (!decl || topSym.has(sym) || importSym.has(sym) || decl.getSourceFile() !== sf || decl.pos < draw.pos || decl.end > draw.end) return;
  if (!ts.isVariableDeclaration(decl) && !ts.isBindingElement(decl) && !ts.isParameter(decl)) return;
  if (ts.isParameter(decl) && decl.parent !== draw) return;
  const l = locals.get(sym) ?? { name: id.text, decl, uses: [], writes: [] };
  locals.set(sym, l);
  if (decl.name === id) return;
  l.uses.push(id);
  if (isWrite(id)) l.writes.push(id);
});
const loopsAndFns = (id, upTo) => { let n = id.parent; while (n && n !== upTo) { if (ts.isFunctionLike(n)) return n; n = n.parent; } return null; };
for (const r of ranges) {
  const made = (l) => inside(r, l.decl.getStart());
  // (Named by hand-over: `drawn` in `drawn += 1` is both read and written.)
  r.reads = [...locals.values()].filter((l) => !made(l) && l.uses.some((u) => inside(r, u.pos)));
  r.wrote = r.reads.filter((l) => l.writes.some((u) => inside(r, u.pos)));
  r.makes = [...locals.values()].filter((l) => made(l) && l.uses.some((u) => !inside(r, u.pos)));
}
// (What drawStars is given, the first stage hands on.)
ranges[0].makes.unshift(...[...locals.values()].filter((l) => ts.isParameter(l.decl) && l.uses.some((u) => !inside(ranges[0], u.pos))));
// A local written after a closure that outlives its stage has caught it: it goes in a box, so every stage has the same one.
const boxed = new Set();
for (const l of locals.values()) {
  if (l.writes.length === 0) continue;
  const caught = l.uses.some((u) => { const fn = loopsAndFns(u, draw); if (!fn) return false; const v = fn.parent; if (!ts.isVariableDeclaration(v)) return false; const c = locals.get(checker.getSymbolAtLocation(v.name)); return c && l.writes.some((x) => x.pos >= fn.pos) && ranges.some((r) => r.makes.includes(c)); });
  if (caught) boxed.add(l);
}
for (const r of ranges) r.wrote = r.wrote.filter((l) => !boxed.has(l));
// A top-level `let` written from another file: the same.
const boxTop = new Set();
for (const d of decls) if (d.isLet) eachId(sf, (id) => { if (topSym.get(symOf(id)) === d && isWrite(id) && homeOf(id.getStart()) !== d.file) boxTop.add(d); });
const isBoxed = (id) => { const sym = symOf(id); const l = locals.get(sym); return (l && boxed.has(l)) || (topSym.has(sym) && boxTop.has(topSym.get(sym))); };

// 4. Writing it out.
const usesOf = (nodes, skip = []) => { // module-level names a chunk reads: decls and imports
  const out = new Set();
  for (const n of nodes) eachId(n, (id) => { if (skip.some((r) => inside(r, id.pos))) return; const sym = symOf(id); if (topSym.has(sym) || importSym.has(sym)) out.add(sym); });
  return out;
};
const out = {}; // file -> { chunks, syms, types:Set<text> }
const file = (f) => (out[f] ??= { chunks: [], syms: new Set(), more: new Map(), decls: [] });
const wrap = (names, indent, open, close) => { const one = `${open} ${names.join(', ')} ${close}`; if (one.length + indent.length <= 150) return indent + one; const rows = []; let row = ''; for (const n of names) { if ((row + n).length > 140 - indent.length) { rows.push(row.trimEnd()); row = ''; } row += n + ', '; } rows.push(row.trimEnd()); return `${indent}${open}\n${rows.map((x) => `${indent}  ${x}`).join('\n')}\n${indent}${close}`; };
/** The text from a to b, with the boxes opened and the inner pieces replaced by their calls. */
const slice = (a, b, kids = []) => {
  const edits = kids.map((k) => ({ a: k.list[0].getStart(), b: k.list.at(-1).end, t: callOf(k) }));
  const go = (n) => {
    if (n.end <= a || n.getFullStart() >= b) return;
    if (ts.isVariableDeclarationList(n) && n.flags & ts.NodeFlags.Let && n.getStart() >= a && !kids.some((k) => inside(k, n.getStart()))) {
      const mine = [...locals.values()].filter((l) => l.decl.pos >= n.pos && l.decl.end <= n.end);
      if (mine.length && mine.some((l) => l.writes.length) && !mine.some((l) => boxed.has(l)) && mine.every((l) => l.decl.initializer || ts.isBindingElement(l.decl)) && !mine.some((l) => l.writes.some((w) => w.pos >= a && w.pos < b))) edits.push({ a: n.getStart(), b: n.getStart() + 3, t: 'const' });
    }
    if (ts.isIdentifier(n) && n.getStart() >= a && !kids.some((k) => inside(k, n.getStart())) && isBoxed(n)) {
      const p = n.parent;
      if (ts.isVariableDeclaration(p) && p.name === n) {
        const st = p.parent;
        if (st.declarations.length !== 1) fail(`${n.text} is made in a list`);
        edits.push({ a: st.getStart(), b: p.end, t: `const ${n.text}${p.type ? `: { is: ${p.type.getText()} }` : ''} = { is: ${p.initializer.getText()} }` });
      } else edits.push({ a: n.getStart(), b: n.end, t: ts.isShorthandPropertyAssignment(p) ? `${n.text}: ${n.text}.is` : `${n.text}.is` });
      return;
    }
    ts.forEachChild(n, go);
  };
  go(sf);
  edits.sort((x, y) => x.a - y.a);
  let t = ''; let at = a;
  for (const e of edits) { if (e.a < at) fail('two edits overlap at line ' + line(e.a)); t += text.slice(at, e.a) + e.t; at = e.b; }
  return t + text.slice(at, b);
};
const isAlias = (l) => ts.isVariableDeclaration(l.decl) && l.decl.initializer && ts.isIdentifier(l.decl.initializer) && topSym.has(symOf(l.decl.initializer)) && l.writes.length === 0; // `const s = scratch;`
function callOf(r) {
  const give = r.reads.filter((l) => !isAlias(l)).map((l) => l.name);
  const pad = ' '.repeat(sf.getLineAndCharacterOfPosition(r.list[0].getStart()).character);
  const call = wrap(give, pad, `${r.fn}({`, '})').trimStart();
  if (!r.wrote.length && !r.makes.length) return `${call};`;
  if (!r.wrote.length) return `const { ${r.makes.map((l) => l.name).join(', ')} } = ${call};`;
  if (!r.makes.length) return `({ ${r.wrote.map((l) => l.name).join(', ')} } = ${call});`;
  return fail(`${r.fn} both makes and changes locals: cut it elsewhere`);
}
const trail = (s) => { const c = ts.getTrailingCommentRanges(text, s.end); return c ? c.at(-1).end : s.end; };
const usedFrom = new Map(); // decl -> true when another file reads it
const note = (f, syms) => { for (const s of syms) { file(f).syms.add(s); const d = topSym.get(s); if (d && d.file !== f) usedFrom.set(d, true); } };
const first = decls[0];
const headEnd = text.lastIndexOf('*/', first.s.getStart()) + 2;
const headDoc = text.slice(first.s.getFullStart(), first.s.getStart()).trim();
for (const d of decls) { if (d.s === draw) continue; file(d.file).decls.push(d); note(d.file, usesOf([d.s])); }
const byName = (name) => { for (const [s, i] of importSym) if (i.name === name) return s; for (const [s, d] of topSym) if (d.names.includes(name)) return s; return null; };
let prev = null;
const chain = [];
for (const r of ranges) {
  note(r.file, usesOf(r.list, r.kids));
  const last = r.list.at(-1);
  const lead = text.slice(r.list[0].getFullStart(), r.list[0].getStart());
  const inner = slice(r.list[0].getStart(), trail(last), r.kids);
  for (const k of r.kids) (file(r.file).more.get(k.file) ?? file(r.file).more.set(k.file, new Set()).get(k.file)).add(k.fn);
  const aliases = r.reads.filter(isAlias);
  const taken = r.reads.filter((l) => !isAlias(l));
  for (const l of aliases) note(r.file, [symOf(l.decl.initializer)]);
  const aliasText = aliases.map((l) => `  const ${l.name} = ${l.decl.initializer.getText()};\n`).join('');
  const fixed = taken.filter((l) => !r.wrote.includes(l)).map((l) => l.name);
  const moved = r.wrote.map((l) => l.name);
  const give = [...r.wrote, ...r.makes].map((l) => l.name);
  let head; let tail = '';
  let code;
  if (r.top) {
    for (const l of [...taken, ...r.wrote, ...r.makes]) if (l.name === 'f') fail('a local is called f');
    if (prev === null) head = `/** ${r.note} */\nexport function ${r.fn}(${draw.parameters.map((p) => p.getText()).join(', ')}) {\n`;
    else head = `/** ${r.note} */\nexport function ${r.fn}(f: ${prev.type})${give.length ? '' : ': void'} {\n` + (fixed.length ? wrap(fixed, '  ', 'const {', '} = f;') + '\n' : '') + (moved.length ? wrap(moved, '  ', 'let {', '} = f;') + '\n' : '');
    if (prev === null) for (const p of draw.parameters) note(r.file, usesOf([p]));
    else { const m = file(r.file).more; (m.get(prev.file) ?? m.set(prev.file, new Set()).get(prev.file)).add(`type ${prev.type}`); }
    if (give.length) tail = `\n${wrap(give, '  ', 'return {', '};')}`;
    const type = r.fn[0].toUpperCase() + r.fn.slice(1);
    code = `${head}${aliasText}${lead.replace(/^\s*\n/, '')}${lead.endsWith(' ') ? '' : ''}${inner}${tail}\n}`;
    if (give.length) code += `\n/** What the picture has so far: everything the stages up to this one hand on. */\nexport type ${type} = ${prev === null ? '' : `${prev.type} & `}ReturnType<typeof ${r.fn}>;`;
    chain.push({ r, prev });
    if (give.length) prev = { type, file: r.file };
  } else {
    const typed = taken.map((l) => { const t = checker.typeToString(checker.getTypeOfSymbolAtLocation(checker.getSymbolAtLocation(l.decl.name), l.decl), draw, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope); for (const w of t.match(/\b[A-Z]\w+/g) ?? []) { const s = byName(w); if (s) note(r.file, [s]); } return `${l.name}: ${t}`; });
    const pad = sf.getLineAndCharacterOfPosition(r.list[0].getStart()).character;
    head = `/** ${r.note} */\nexport function ${r.fn}({\n${wrap(taken.map((l) => l.name), '', '{', '}').replace(/^\{ (.*) \}$/, '{\n  $1,\n}').split('\n').slice(1, -1).join('\n')}\n}: {\n${typed.map((t) => `  ${t};`).join('\n')}\n})${give.length ? '' : ': void'} {\n`;
    if (give.length) tail = `\n${wrap(give, '  ', 'return {', '};')}`;
    const lines = (' '.repeat(pad) + inner).split('\n').map((x) => (x.startsWith(' '.repeat(pad)) ? x.slice(pad - 2) : x)).join('\n');
    const leadIn = lead.replace(/^\s*\n/, '').split('\n').map((x) => x.trim()).filter(Boolean).map((x) => `  ${x}\n`).join('');
    code = `${head}${aliasText}${leadIn}${lines}${tail}\n}`;
  }
  file(r.file).chunks.push(code);
}
// The inner pieces' comments before their first statement move with them; so does nothing else.
// 5. sim.ts keeps the conductor.
{
  const lines = []; let have = null;
  for (const { r, prev: p } of chain) {
    const gives = r.wrote.length + r.makes.length > 0;
    const { called } = r;
    if (p === null) { lines.push(`  const ${called} = ${r.fn}(${draw.parameters.map((x) => x.name.getText()).join(', ')});`); have = called; } else if (gives) { lines.push(`  const ${called} = { ...${have}, ...${r.fn}(${have}) };`); have = called; } else lines.push(`  ${r.fn}(${have});`);
    const m = file('sim').more; (m.get(r.file) ?? m.set(r.file, new Set()).get(r.file)).add(r.fn);
  }
  for (const p of draw.parameters) note('sim', usesOf([p]));
  const lead = text.slice(draw.getFullStart(), draw.getStart()).trim();
  file('sim').conductor = `${lead ? lead + '\n' : ''}/** One picture, stage by stage: each reads what those before it made, and hands on what it makes (docs/omega-files.md). */\nfunction drawStars(${draw.parameters.map((p) => p.getText()).join(', ')}): void {\n${lines.join('\n')}\n}`;
}
const wasExported = (d) => ts.canHaveModifiers(d.s) && ts.getModifiers(d.s)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
const isType = (d) => ts.isTypeAliasDeclaration(d.s) || ts.isInterfaceDeclaration(d.s);
const result = {};
for (const [f, o] of Object.entries(out)) {
  const from = new Map();
  const add = (m, what) => (from.get(m) ?? from.set(m, new Set()).get(m)).add(what);
  const localNames = new Set();
  for (const s of o.syms) {
    const i = importSym.get(s);
    if (i) add(i.from, (i.typeOnly ? 'type ' : '') + i.spec);
    else { const d = topSym.get(s); if (d.file !== f) add('./' + d.file, (isType(d) ? 'type ' : '') + s.name); else localNames.add(s.name); }
  }
  for (const [m, set] of o.more) if (m !== f) for (const n of set) add('./' + m, n);
  const order = [...new Set(sf.statements.filter(ts.isImportDeclaration).map((s) => s.moduleSpecifier.text))];
  const mods = [...from.keys()].sort((a, b) => ((order.indexOf(a) + 1) || 999) - ((order.indexOf(b) + 1) || 999) || (a < b ? -1 : 1));
  const plain = (x) => x.replace(/^type /, '');
  let t = '';
  if (f !== 'sim') t += `/* ${HEADS[f] ?? fail('no head for ' + f)} (Cut from \`sim.ts\`, 2026-12-22; which file for what: docs/omega-files.md.) */\n`;
  for (const m of mods) {
    let names = [...from.get(m)].sort((a, b) => (plain(a) < plain(b) ? -1 : 1));
    const allTypes = names.every((n) => n.startsWith('type '));
    if (allTypes) names = names.map(plain);
    t += wrap(names, '', `import ${allTypes ? 'type ' : ''}{`, `} from '${m}';`) + '\n';
  }
  if (f === 'sim') {
    t += '\n' + headDoc.slice(0, headDoc.lastIndexOf('*/') + 2) + '\n\n// What the rest of the site reads from here, wherever it now lives.\n';
    const gone = new Map();
    for (const d of decls) if (d.file !== 'sim' && wasExported(d)) for (const n of d.names) { const k = (isType(d) ? 'export type {' : 'export {') + '|' + d.file; (gone.get(k) ?? gone.set(k, []).get(k)).push(n); }
    for (const [k, names] of gone) { const [open, m] = k.split('|'); t += wrap(names, '', open, `} from './${m}';`) + '\n'; }
  }
  const parts = [];
  for (const d of o.decls) {
    let lead = text.slice(d.s.getFullStart(), d.s.getStart());
    const before = decls[decls.indexOf(d) - 1];
    if (before) lead = text.slice(Math.max(d.s.getFullStart(), trail(before.s)), d.s.getStart());
    if (d === first) lead = '\n';
    const code = slice(d.s.getStart(), trail(d.s));
    parts.push((/^\s*\n\s*\n/.test(lead) || parts.length === 0 ? '\n' : '') + lead.replace(/^\s*\n/, '').replace(/^\s*\n/, '') + (usedFrom.get(d) && !wasExported(d) ? 'export ' : '') + code);
  }
  t += parts.join('\n');
  if (o.conductor) { const i = t.indexOf('export const starfieldplusEngine'); const at = t.lastIndexOf('\n\n', i); t = t.slice(0, at) + '\n\n' + o.conductor + t.slice(at); }
  for (const c of o.chunks) t += '\n\n' + c;
  result[f] = t.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}
// 6. No ring of files that read each other: which is ready first would then hang on who is asked first. (Types don't count.)
{
  const reads = Object.fromEntries(Object.entries(result).map(([f, t]) => [f, [...t.matchAll(/^(?:import|export) (?!type )([^;]*?) from '\.\/([\w-]+)';/gms)].filter(([, names, g]) => result[g] && !names.replace(/[{}]/g, '').split(',').map((n) => n.trim()).filter(Boolean).every((n) => n.startsWith('type '))).map((m) => m[2])]));
  const walk = (f, road) => { if (road.includes(f)) fail(`a ring of files: ${[...road.slice(road.indexOf(f)), f].join(' -> ')}: give one name another home in plan.cjs`); if (!walk.done.has(f)) { for (const g of reads[f]) walk(g, [...road, f]); walk.done.add(f); } };
  walk.done = new Set();
  for (const f of Object.keys(result)) walk(f, []);
}
module.exports = { result };
if (require.main === module) {
  // Names that were not in sim.ts when the plan was last looked over: each went with its neighbour above. Read them, then --known to say so.
  const list = path.join(__dirname, 'names.txt');
  const all = decls.flatMap((d) => d.names.map((n) => [n, d.file]));
  if (process.argv.includes('--known')) fs.writeFileSync(list, all.map(([n]) => n).join('\n') + '\n');
  const had = new Set(fs.existsSync(list) ? fs.readFileSync(list, 'utf8').split(/\r?\n/) : []);
  const fresh = all.filter(([n]) => !had.has(n));
  console.log('new to the plan:', fresh.map(([n, f]) => `${n} (${f})`).join(', ') || 'none');
  console.log('boxed:', [...boxed].map((l) => l.name).join(' ') || 'none', '| top:', [...boxTop].map((d) => d.names[0]).join(' ') || 'none');
  for (const r of ranges) console.log(`${r.fn.padEnd(12)} ${r.file.padEnd(13)} reads ${r.reads.length}, changes [${r.wrote.map((l) => l.name).join(' ')}], makes ${r.makes.length}`);
  for (const [f, t] of Object.entries(result)) console.log(f.padEnd(13), String(t.split('\n').length - 1).padStart(5), 'lines');
  if (process.argv.includes('--write')) { for (const [f, t] of Object.entries(result)) { const p = path.join(DIR, f + '.ts'); if (f !== 'sim' && fs.existsSync(p) && !fs.readFileSync(p, 'utf8').includes('Cut from `sim.ts`')) fail(p + ' is already something else'); fs.writeFileSync(p, t); } console.log('written'); }
}
