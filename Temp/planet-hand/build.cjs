// Puts the page together: node Temp/planet-hand/build.cjs [out.html]
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { join, dirname } = require('node:path');
const at = (f) => readFileSync(join(__dirname, f), 'utf8');
const bare = (s) => s.replace(/\nif \(typeof module[^\n]*\n/, '\n');
const out = process.argv[2] || join(__dirname, 'out', 'planet-hand.html');
const font = readFileSync(join(__dirname, '../../app/theme/faces/ibm-plex-mono-600-latin.woff2')).toString('base64');
const html = at('page.html').replace('/*FONT*/', () => font).replace('/*LAND*/', () => bare(at('land.js')) + bare(at('air.js'))).replace('/*DRAW*/', () => bare(at('draw.js')));
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`${out}: ${Math.round(html.length / 1024)} KB`);
