// Card 1: the drive keeps a picture of the strip as SANDBOX opens (1 HOUR/S), and one at x1K, for the coordinator.
const fs = require('fs');
const f = require('path').join(__dirname, '..', '..', '..', 'scripts', 'drive-cyclical.cjs');
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const a = "      assert.equal(now.speed, '1 HOUR/S', 'from the moment shown, on your own clock at 1 HOUR/S (card 1)');\n";
const b = "      assert.ok(now.paused === 'false' && now.speed === 'x1K', `[ > ] runs on, x1K sets the speed (${JSON.stringify(now)})`);\n";
if (s.split(a).length !== 2 || s.split(b).length !== 2) throw new Error('anchor');
if (s.includes('cyclical-sandbox-pace.png')) { console.log('already'); process.exit(0); }
s = s.replace(a, a + "      if (keepShots) {\n        await sleep(2000);\n        await page.screenshot({ path: path.join(SHOTS, 'cyclical-sandbox-pace.png') });\n      }\n");
s = s.replace(b, b + "      if (keepShots) {\n        await sleep(2000);\n        await page.screenshot({ path: path.join(SHOTS, 'cyclical-sandbox-x1k.png') });\n      }\n");
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok');
