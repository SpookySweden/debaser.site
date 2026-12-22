/* SPLIT OMEGA: the graph of sim.ts's top-level names, read by the TypeScript compiler. Usage: node graph.cjs [locals] */
const ts = require('typescript');
const path = require('path');
const FILE = path.resolve('app/lib/backdrops/starfieldplus/sim.ts').replace(/\\/g, '/');
const program = ts.createProgram([FILE], { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, strict: true, noEmit: true, skipLibCheck: true });
const checker = program.getTypeChecker();
const sf = program.getSourceFile(FILE);
const line = (p) => sf.getLineAndCharacterOfPosition(p).line + 1;
const names = new Map();
const decls = [];
for (const s of sf.statements) {
  if (ts.isImportDeclaration(s)) continue;
  const own = [];
  const add = (n) => { if (ts.isIdentifier(n)) own.push(n); else n.elements.forEach((e) => e.name && add(e.name)); };
  if (ts.isVariableStatement(s)) s.declarationList.declarations.forEach((d) => add(d.name)); else if (s.name) add(s.name);
  const d = { s, names: own.map((n) => n.text), from: line(s.getStart()), to: line(s.end), isLet: ts.isVariableStatement(s) && !(s.declarationList.flags & ts.NodeFlags.Const), uses: new Set(), writes: new Set() };
  decls.push(d);
  own.forEach((n) => names.set(checker.getSymbolAtLocation(n), d));
}
const isWrite = (id) => {
  let n = id;
  while (n.parent && (ts.isArrayLiteralExpression(n.parent) || ts.isParenthesizedExpression(n.parent) || ts.isSpreadElement(n.parent))) n = n.parent;
  const p = n.parent;
  if (ts.isBinaryExpression(p) && p.left === n && p.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && p.operatorToken.kind <= ts.SyntaxKind.LastAssignment) return true;
  return (ts.isPrefixUnaryExpression(p) || ts.isPostfixUnaryExpression(p)) && (p.operator === ts.SyntaxKind.PlusPlusToken || p.operator === ts.SyntaxKind.MinusMinusToken);
};
for (const d of decls) {
  const walk = (n) => {
    if (ts.isIdentifier(n)) {
      let sym = checker.getSymbolAtLocation(n);
      if (n.parent && ts.isShorthandPropertyAssignment(n.parent)) sym = checker.getShorthandAssignmentValueSymbol(n.parent);
      const o = names.get(sym);
      if (o && o !== d) { d.uses.add(n.text); if (isWrite(n)) d.writes.add(n.text); }
    }
    ts.forEachChild(n, walk);
  };
  walk(d.s);
}
module.exports = { ts, sf, program, checker, decls, names, line, isWrite };
if (require.main === module) {
  if (process.argv[2] === 'lets') for (const d of decls.filter((x) => x.isLet)) console.log(d.names.join(), d.from, 'written by', decls.filter((e) => d.names.some((n) => e.writes.has(n))).map((e) => e.names[0]).join(' '), '| read by', decls.filter((e) => d.names.some((n) => e.uses.has(n) && !e.writes.has(n))).map((e) => e.names[0]).join(' '));
  else for (const d of decls) if (d.to - d.from > 8 || process.argv[2] === 'all') console.log(`${d.names.join()} ${d.from}-${d.to}: ${[...d.uses].join(' ')}`);
}
