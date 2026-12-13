const fs = require('fs');
const f = 'scripts/drive-cyclical.cjs';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const a = `        await sky('=');
        await sleep(2000);
        at = await meter();
        other = inside(at) ? (/\\bAT ([A-Z][A-Z0-9'-]*)/.exec(at) ?? [null, null])[1] : null;
        if (other !== null && other !== sun) break;
        if (inside(at)) {
          await sky('-');
          await sleep(2500);
        }`;
if (s.split(a).length !== 2) throw new Error('another');
s = s.replace(a, `        // (= pressed on until it dives: the arrows moved the nearest dot, and the key's zoom is read from that one's galaxy.)
        at = await meter();
        for (let p = 0; p < 30 && !inside(at); p += 1) {
          await sky('=');
          await sleep(1500);
          at = await meter();
        }
        other = inside(at) ? (/\\bAT ([A-Z][A-Z0-9'-]*)/.exec(at) ?? [null, null])[1] : null;
        if (other !== null && other !== sun) break;
        for (let p = 0; p < 12 && inside(at); p += 1) {
          await sky('-');
          await sleep(2500);
          at = await meter();
        }`);
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
