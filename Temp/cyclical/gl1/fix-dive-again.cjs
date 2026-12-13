const fs = require('fs');
const f = 'scripts/drive-cyclical.cjs';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const a = `      await sleep(500);
      at = await meter();
      assert.ok(inside(at), \`= at the deepest zoom over the same dot dives again (\${at.slice(0, 100)})\`);`;
if (s.split(a).length !== 2) throw new Error('again');
s = s.replace(a, `      await sleep(500);
      at = await meter();
      // (Climbed out, the zoom is the web's again: = presses on until it dives, as on the way in.)
      let again = 1;
      for (; again < 30 && !inside(at); again += 1) {
        await sky('=');
        await sleep(1500);
        at = await meter();
      }
      assert.ok(inside(at), \`= presses over the same dot dive again (\${again} presses; \${at.slice(0, 100)})\`);`);
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
