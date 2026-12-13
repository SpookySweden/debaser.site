const fs = require('fs');
const f = 'scripts/drive-cyclical.cjs';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const a = "      assert.ok(air.count !== skyline.count, `DESCENT: the picture changed on the way down (${skyline.count} lit squares at the planet, ${air.count} in its air)`);";
if (s.split(a).length !== 2) throw new Error('descent');
s = s.replace(a, "      // (Close to a world every square can be lit both times: then its colours, `sum`, tell the pictures apart.)\n      assert.ok(air.count !== skyline.count || air.sum !== skyline.sum, `DESCENT: the picture changed on the way down (${skyline.count} lit squares at the planet, ${air.count} in its air; colours ${skyline.sum} and ${air.sum})`);");
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
