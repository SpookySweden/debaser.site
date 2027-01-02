/* The bench's clouds and gaps (`within.cjs`), by itself. */
'use strict';
const path = require('node:path'), { loader } = require('../no-hitch/kit.cjs');
const flat = (F, u, v, slice) => { const n = 96, X = u * n, Y = v * n, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, w = (k) => ((k % n) + n) % n, S = slice * n * n, p = F[S + w(j) * n + w(i)], q = F[S + w(j) * n + w(i + 1)], r = F[S + w(j + 1) * n + w(i)], s = F[S + w(j + 1) * n + w(i + 1)]; return (p + (q - p) * a + (r + (s - r) * a - p - (q - p) * a) * b) / 255; };
let F = null; const folds = () => (F ??= loader(path.join(__dirname, '..', '..'))('starfieldplus/nebula/folds.ts').foldsTable());
const clumpOf = () => { const T = folds(), blob = (x, z, s, k) => flat(T, x * s + 0.37, z * s + 0.61, k); return (x, z) => Math.min(7, 0.05 + 0.95 * (blob(x, z, 2.6, 11) / 0.5) ** 3.6 * (0.2 + 0.8 * (blob(x, z, 9, 47) / 0.5) ** 4)); };
module.exports = { clumpOf, folds };
