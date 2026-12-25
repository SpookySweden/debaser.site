/**
 * A step of the build (next.config.ts, `turbopack.rules`) for app/lib/backdrops/cyclical/block-fields.ts alone: `a ** b` handed to `Math.pow`, by a call the minifier
 * leaves alone (it writes `Math.pow(a, b)` back as `a ** b`: seen in the built file). In one browser the two are the same
 * number; between browsers `**` differs in its last digit, and THE WEB IN DEPTH's helper can put one sum for everybody in the place of `Math.pow` (web-same.ts) but not of `**`.
 * Seen 24 December 2026: without this Firefox made another web than Chrome.
 */
const ts = require('typescript');
module.exports = function samePower(source) {
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2015 } }).outputText;
  return `${code.replace(/\bMath\.pow\(/g, 'samePower(')}\nfunction samePower(a, b) { return Reflect.apply(Math.pow, Math, [a, b]); }\n`;
};
