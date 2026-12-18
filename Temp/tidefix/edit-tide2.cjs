const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/tide.ts';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
rep("function planKeys(sep: (f: number) => number, fold: number, mean: number): { M: number; a: number; units: number[] } {",
    "function* planKeys(sep: (f: number) => number, fold: number, mean: number): Generator<number, { M: number; a: number; units: number[] }, void> {");
rep("  let M = 4;\n  for (let m = 400; m >= 4; m -= 1) {\n    if (build(m).units.length <= TIDE.keys) { M = m; break; }\n  }",
    "  let M = 4;\n  for (let m = 400; m >= 4; m -= 1) {\n    if (build(m).units.length <= TIDE.keys) { M = m; break; }\n    // the search is some 300 walks of the path (30 ms in one go, the worst slice of GL7b's first make): hand the turn back every few\n    if (m % PLAN_SLICE === 0) yield 0;\n  }");
rep("const STEP_UNIT = 74;", "const PLAN_SLICE = 8; // walks of the path in the key plan's search between two hand-backs (about 1 ms each time)\nconst STEP_UNIT = 74;");
rep("const plan = planKeys(sepOf, fold, mean);", "const plan = yield* planKeys(sepOf, fold, mean);");
rep("  const sepOf = (f: number): number => {\n    const q = new Float64Array(6);\n    path(f, q);", "  const q = new Float64Array(6);\n  const sepOf = (f: number): number => {\n    path(f, q);");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
