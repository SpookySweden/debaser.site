const fs = require('fs');
const f = 'Temp/check-cyclical-tide.cjs';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 50)); s = s.replace(a, () => b); };
rep("let SW_FOLD = 1;\nconst make = (a, b, path_, length, riders = [], per = 1e9, fold = SW_FOLD) => {\n  const it = T.makeTide(a, b, path_, length, per, riders, fold);",
    "let SW_FOLD = 1;\nlet SW_MEAN = R;\n// the check's own defaults: the real make has none (both fold and the mean radius are required arguments)\nconst make = (a, b, path_, length, riders = [], per = 1e9, fold = SW_FOLD, mean = SW_MEAN) => {\n  const it = T.makeTide(a, b, path_, length, per, riders, fold, mean);");
rep("SW_FOLD = SW.moments.fold;\n", "SW_FOLD = SW.moments.fold;\nSW_MEAN = SW.mean;\nassert.equal(SW.mean, R, \"swingPath returns the mean radius it was built with\");\n");
rep("const fineOf = (a, b, path_, length, fold) => { const k0 = T.TIDE.refine; T.TIDE.refine = 2; try { return make(a, b, path_, length, [], 1e9, fold); }",
    "const fineOf = (a, b, path_, length, fold, mean) => { const k0 = T.TIDE.refine; T.TIDE.refine = 2; try { return make(a, b, path_, length, [], 1e9, fold, mean); }");
rep("const fine = fineOf(A1, B1, SW.path, SW.length, SW.moments.fold);", "const fine = fineOf(A1, B1, SW.path, SW.length, SW.moments.fold, SW.mean);");
rep("const base = make(A1, small, sw.path, sw.length, [], 1e9, sw.moments.fold);\n  const fine = fineOf(A1, small, sw.path, sw.length, sw.moments.fold);",
    "const base = make(A1, small, sw.path, sw.length, [], 1e9, sw.moments.fold, sw.mean);\n  const fine = fineOf(A1, small, sw.path, sw.length, sw.moments.fold, sw.mean);");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok', crlf);
