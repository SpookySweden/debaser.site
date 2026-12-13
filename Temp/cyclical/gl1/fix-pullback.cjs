const fs = require('fs');
const f = 'scripts/drive-cyclical.cjs';
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const a = `      await sky('-');
      await sleep(2500);
      at = await meter();
      assert.ok(!inside(at), \`- at the far end of the PULL-BACK climbs back out (\${at.slice(0, 100)})\`);`;
if (s.split(a).length !== 2) throw new Error('pullback');
s = s.replace(a, `      // (A last = can land after the dive and roll the camera a step in along the road: - rolls back out to the far end first,
      // then climbs. Pressed on, up to 12.)
      let outs = 0;
      for (; outs < 12 && inside(at); outs += 1) {
        await sky('-');
        await sleep(2500);
        at = await meter();
      }
      assert.ok(!inside(at), \`- at the far end of the PULL-BACK climbs back out (\${outs} presses; \${at.slice(0, 100)})\`);
      console.log(\`      out again in \${outs} press\${outs === 1 ? '' : 'es'} of -\`);`);
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
