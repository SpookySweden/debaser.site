// The looks written down by look-dump.cjs, read again.
const fs = require('node:fs'), path = require('node:path'); const OUT = path.join(__dirname, 'out');
const floats = (f) => { const b = fs.readFileSync(f); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); };
exports.read = (shot) => { const at = path.join(OUT, shot), info = JSON.parse(fs.readFileSync(`${at}.json`, 'utf8')); if (info.ground) info.ground.at = floats(`${at}.ground`); if (info.map) info.map.at = floats(`${at}.map`); return info; };
exports.OUT = OUT;
