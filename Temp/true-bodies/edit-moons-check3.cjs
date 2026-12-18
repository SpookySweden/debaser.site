const fs = require('node:fs');
const file = require('node:path').join(__dirname, '..', 'check-omega-true-moons.cjs');
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const a = "      const grew = twin[5] / apart;";
if (s.split(a).length !== 2) throw new Error('anchor');
s = s.replace(a, "      assert.ok(twin[3] >= 0 && twin[3] < W && twin[4] >= 0 && twin[4] < H, `${name}: moon ${moonNo} is on the screen (${twin[3].toFixed(0)}, ${twin[4].toFixed(0)}): the camera frames the widened moons`);\n" + a);
fs.writeFileSync(file, s);
