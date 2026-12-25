// The card's own ball as it draws it, big and at 40 cells: node Temp/world-afar/peek.cjs <kept cards>
const fs = require('node:fs'), path = require('node:path'), L = require('./lib.cjs'); const card = JSON.parse(fs.readFileSync(process.argv[2]), (k, v) => (v && v.b64 ? new Uint8Array(Buffer.from(v.b64, 'base64')) : v));
console.log(L.sheet(Object.values(card).slice(0, 2).map((c) => [{ px: c.as40.px, w: 340, h: 340, k: 2 }, { px: c[40].px, w: 88, h: 88, k: 7 }]), path.join(L.OUT, 'peek.png'))); process.exit(0);
