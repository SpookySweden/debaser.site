/* The site's dyes, by name. */
'use strict';
const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../app/theme/tokens.css'), 'utf8');
exports.hex = (name) => { const m = new RegExp(`--dye-${name}:\\s*#([0-9a-fA-F]{6})`).exec(css)[1]; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
